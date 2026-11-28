import {
  ADMIN_AD_STORAGE_KEY,
  AdminAdOverrides,
  PublisherAdsConfig,
  getEffectiveAdsConfig,
  readStoredAdminAdOverrides,
  sanitizeAdminAdOverrides,
} from '../config/adsConfig';

interface CapacitorAdMobPlugin {
  initialize?: (options?: Record<string, unknown>) => Promise<void>;
  showBanner?: (options: Record<string, unknown>) => Promise<void>;
  hideBanner?: () => Promise<void>;
  resumeBanner?: () => Promise<void>;
  removeBanner?: () => Promise<void>;
  prepareInterstitial?: (options: Record<string, unknown>) => Promise<void>;
  showInterstitial?: () => Promise<void>;
  prepareRewardVideoAd?: (options: Record<string, unknown>) => Promise<void>;
  showRewardVideoAd?: () => Promise<unknown>;
}

interface AndroidAdMobBridge {
  initialize?: (appId: string) => void;
  showBanner?: (unitId: string) => void;
  hideBanner?: () => void;
  showInterstitial?: (unitId: string) => boolean | void;
  showAppOpenAd?: (unitId: string) => boolean | void;
}

interface CapacitorRuntime {
  isNativePlatform?: () => boolean;
  getPlatform?: () => string;
  Plugins?: Record<string, unknown> & {
    AdMob?: CapacitorAdMobPlugin;
  };
  PluginHeaders?: Array<{
    name?: string;
    methods?: Array<{name?: string; rtype?: string}>;
  }>;
  registerPlugin?: <T>(pluginName: string) => T;
  nativePromise?: <T = unknown>(
    pluginName: string,
    methodName: string,
    options?: Record<string, unknown>
  ) => Promise<T>;
}

declare global {
  interface Window {
    Capacitor?: CapacitorRuntime;
    AndroidAdMob?: AndroidAdMobBridge;
    __NOOR_ADMOB_CONFIG__?: {
      appId: string;
      bannerUnitId: string;
      interstitialUnitId: string;
      appOpenUnitId: string;
      rewardedUnitId: string;
      useTestIds: boolean;
    };
  }
}

export interface NativeAdMobDiagnostics {
  isNative: boolean;
  bridgeFound: boolean;
  initialized: boolean;
  bannerRendered: boolean;
  interstitialPrepared: boolean;
  rewardedPrepared: boolean;
  lastError: string | null;
}

const APP_OPEN_LAST_SHOWN_KEY = 'noor_admob_app_open_last_ts';
const INTERSTITIAL_LAST_SHOWN_KEY = 'noor_admob_interstitial_last_ts';
const AD_FREE_UNTIL_KEY = 'noor_admob_adfree_until_ts';
export const ADS_CONFIG_UPDATED_EVENT = 'noor:ads-config-updated';

let initialized = false;
let nativeBannerRendered = false;
let nativeBannerHiddenForModal = false;
let modalSuppressionCount = 0;
let interstitialPrepared = false;
let rewardedPrepared = false;
let lastNativeError: string | null = null;
let cachedNativePromiseProxy: CapacitorAdMobPlugin | null = null;
let listenersAttached = false;

function isCapacitorNative(): boolean {
  if (typeof window === 'undefined') return false;
  const cap = window.Capacitor;
  if (!cap) return false;
  if (typeof cap.isNativePlatform === 'function') {
    return Boolean(cap.isNativePlatform());
  }
  const platform = cap.getPlatform?.();
  return Boolean(platform && platform !== 'web');
}

function getCapacitorAdMob(): CapacitorAdMobPlugin | null {
  if (typeof window === 'undefined') return null;
  const cap = window.Capacitor;
  if (!cap || !isCapacitorNative()) return null;

  const existing = cap.Plugins?.AdMob;
  if (existing && typeof existing.initialize === 'function') {
    return existing;
  }

  if (cachedNativePromiseProxy) {
    return cachedNativePromiseProxy;
  }

  if (typeof cap.registerPlugin === 'function') {
    try {
      const registered = cap.registerPlugin<CapacitorAdMobPlugin>('AdMob');
      if (registered && typeof registered.initialize === 'function') {
        cap.Plugins = cap.Plugins || {};
        cap.Plugins.AdMob = registered;
        cachedNativePromiseProxy = registered;
        return registered;
      }
    } catch {
      // fall through to nativePromise wrapper
    }
  }

  if (typeof cap.nativePromise === 'function') {
    const headers = Array.isArray(cap.PluginHeaders) ? cap.PluginHeaders : null;
    const hasAdMobHeader = headers
      ? headers.some((h) => h?.name === 'AdMob')
      : true;

    if (hasAdMobHeader) {
      const invoke = cap.nativePromise.bind(cap);
      const proxy: CapacitorAdMobPlugin = {
        initialize: (options) => invoke('AdMob', 'initialize', options || {}),
        showBanner: (options) => invoke('AdMob', 'showBanner', options),
        hideBanner: () => invoke('AdMob', 'hideBanner', {}),
        resumeBanner: () => invoke('AdMob', 'resumeBanner', {}),
        removeBanner: () => invoke('AdMob', 'removeBanner', {}),
        prepareInterstitial: (options) =>
          invoke('AdMob', 'prepareInterstitial', options),
        showInterstitial: () => invoke('AdMob', 'showInterstitial', {}),
        prepareRewardVideoAd: (options) =>
          invoke('AdMob', 'prepareRewardVideoAd', options),
        showRewardVideoAd: () => invoke('AdMob', 'showRewardVideoAd', {}),
      };
      cap.Plugins = cap.Plugins || {};
      cap.Plugins.AdMob = proxy;
      cachedNativePromiseProxy = proxy;
      return proxy;
    }
  }

  return null;
}

function getAndroidBridge(): AndroidAdMobBridge | null {
  if (typeof window === 'undefined') return null;
  return window.AndroidAdMob || null;
}

function formatAdError(err: unknown): string {
  if (err instanceof Error) return err.message;
  if (typeof err === 'string') return err;
  try {
    return JSON.stringify(err);
  } catch {
    return 'Unknown native AdMob error';
  }
}

export function isAdFreeRewardActive(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    const raw = localStorage.getItem(AD_FREE_UNTIL_KEY);
    if (!raw) return false;
    return Number(raw) > Date.now();
  } catch {
    return false;
  }
}

export function getAdFreeRemainingMinutes(): number {
  if (typeof window === 'undefined') return 0;
  try {
    const raw = localStorage.getItem(AD_FREE_UNTIL_KEY);
    if (!raw) return 0;
    const diffMs = Number(raw) - Date.now();
    return diffMs > 0 ? Math.ceil(diffMs / 60000) : 0;
  } catch {
    return 0;
  }
}

export function grantAdFreeRewardMinutes(minutes = 15): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(AD_FREE_UNTIL_KEY, String(Date.now() + minutes * 60 * 1000));
  } catch {
    // ignore
  }
  void refreshNativeBanner();
  notifyAdsConfigUpdated();
}

export function getNativeAdMobDiagnostics(): NativeAdMobDiagnostics {
  return {
    isNative: isCapacitorNative() || Boolean(getAndroidBridge()),
    bridgeFound: isNativeAdMobAvailable(),
    initialized,
    bannerRendered: nativeBannerRendered,
    interstitialPrepared,
    rewardedPrepared,
    lastError: lastNativeError,
  };
}

export function getActiveAdsConfig(): PublisherAdsConfig {
  return getEffectiveAdsConfig();
}

export function getStoredAdminAdOverrides(): AdminAdOverrides | null {
  return readStoredAdminAdOverrides();
}

function syncWindowAdMobGlobals(config: PublisherAdsConfig): void {
  if (typeof window === 'undefined') return;
  window.__NOOR_ADMOB_CONFIG__ = {
    appId: config.adMob.appId,
    bannerUnitId: config.adMob.bannerUnitId,
    interstitialUnitId: config.adMob.interstitialUnitId,
    appOpenUnitId: config.adMob.appOpenUnitId,
    rewardedUnitId: config.adMob.rewardedUnitId,
    useTestIds: config.useTestIds,
  };
}

export function notifyAdsConfigUpdated(): void {
  if (typeof window === 'undefined') return;
  const config = getEffectiveAdsConfig();
  syncWindowAdMobGlobals(config);
  window.dispatchEvent(new CustomEvent(ADS_CONFIG_UPDATED_EVENT, {detail: config}));
}

export function subscribeToAdsConfig(
  listener: (config: PublisherAdsConfig) => void
): () => void {
  if (typeof window === 'undefined') return () => {};
  const handler = () => listener(getEffectiveAdsConfig());
  const storageHandler = (e: StorageEvent) => {
    if (e.key === ADMIN_AD_STORAGE_KEY) handler();
  };
  window.addEventListener(ADS_CONFIG_UPDATED_EVENT, handler);
  window.addEventListener('storage', storageHandler);
  return () => {
    window.removeEventListener(ADS_CONFIG_UPDATED_EVENT, handler);
    window.removeEventListener('storage', storageHandler);
  };
}

export async function applyAdminAdOverrides(
  overrides: AdminAdOverrides
): Promise<PublisherAdsConfig> {
  const sanitized = sanitizeAdminAdOverrides(overrides) || {};
  if (typeof window !== 'undefined') {
    try {
      localStorage.setItem(
        ADMIN_AD_STORAGE_KEY,
        JSON.stringify({
          version: 1,
          updatedAt: Date.now(),
          settings: sanitized,
        })
      );
      localStorage.removeItem(APP_OPEN_LAST_SHOWN_KEY);
      localStorage.removeItem(AD_FREE_UNTIL_KEY);
      sessionStorage.removeItem(INTERSTITIAL_LAST_SHOWN_KEY);
    } catch {
      // ignore storage quota errors
    }
  }
  initialized = false;
  interstitialPrepared = false;
  rewardedPrepared = false;
  lastNativeError = null;
  await initializePublisherAds();
  await refreshNativeBanner();
  notifyAdsConfigUpdated();
  return getEffectiveAdsConfig();
}

export async function resetAdminAdOverrides(): Promise<PublisherAdsConfig> {
  if (typeof window !== 'undefined') {
    try {
      localStorage.removeItem(ADMIN_AD_STORAGE_KEY);
      localStorage.removeItem(APP_OPEN_LAST_SHOWN_KEY);
      localStorage.removeItem(AD_FREE_UNTIL_KEY);
      sessionStorage.removeItem(INTERSTITIAL_LAST_SHOWN_KEY);
    } catch {
      // ignore
    }
  }
  initialized = false;
  interstitialPrepared = false;
  rewardedPrepared = false;
  lastNativeError = null;
  await initializePublisherAds();
  await refreshNativeBanner();
  notifyAdsConfigUpdated();
  return getEffectiveAdsConfig();
}

export async function syncAdminAdOverridesFromServer(): Promise<void> {
  if (typeof window === 'undefined') return;
  try {
    const res = await fetch('/api/ad-settings');
    if (!res.ok) return;
    const contentType = res.headers.get('content-type') || '';
    if (!contentType.includes('application/json')) return;
    const data = (await res.json()) as {overrides?: unknown};
    if (data.overrides) {
      const sanitized = sanitizeAdminAdOverrides(data.overrides);
      if (sanitized) {
        localStorage.setItem(
          ADMIN_AD_STORAGE_KEY,
          JSON.stringify({version: 1, updatedAt: Date.now(), settings: sanitized})
        );
        notifyAdsConfigUpdated();
      }
    }
  } catch {
    // Offline or standalone static/APK build without backend server
  }
}

export function isNativeAdMobAvailable(): boolean {
  return Boolean(getCapacitorAdMob() || getAndroidBridge());
}

export function isNativeBannerActive(): boolean {
  return nativeBannerRendered;
}

function attachNativeAdMobListeners(): void {
  if (listenersAttached || typeof window === 'undefined') return;
  const cap = window.Capacitor as
    | (CapacitorRuntime & {
        toNative?: (
          pluginName: string,
          methodName: string,
          options: Record<string, unknown>,
          storedCallback: {callback: (data: Record<string, unknown>) => void}
        ) => void;
      })
    | undefined;
  const existingPlugin = cap?.Plugins?.AdMob as
    | (CapacitorAdMobPlugin & {
        addListener?: (
          eventName: string,
          cb: (data: Record<string, unknown>) => void
        ) => void;
      })
    | undefined;

  const listen = (
    eventName: string,
    cb: (data: Record<string, unknown>) => void
  ) => {
    try {
      if (typeof existingPlugin?.addListener === 'function') {
        existingPlugin.addListener(eventName, cb);
      } else if (typeof cap?.toNative === 'function') {
        cap.toNative('AdMob', 'addListener', {eventName}, {callback: cb});
      }
    } catch {
      // ignore listener registration failure
    }
  };

  listenersAttached = true;

  listen('bannerAdLoaded', () => {
    nativeBannerRendered = true;
    lastNativeError = null;
    if (modalSuppressionCount > 0) {
      void getCapacitorAdMob()?.hideBanner?.()?.catch?.(() => {});
      nativeBannerHiddenForModal = true;
    }
    notifyAdsConfigUpdated();
  });

  listen('bannerAdFailedToLoad', (data) => {
    nativeBannerRendered = false;
    const code = data?.code !== undefined ? ` (Code ${String(data.code)})` : '';
    const msg =
      typeof data?.message === 'string' && data.message
        ? data.message
        : 'Banner failed to load';
    lastNativeError = `Banner${code}: ${msg}`;
    notifyAdsConfigUpdated();
  });

  listen('interstitialAdLoaded', () => {
    interstitialPrepared = true;
    lastNativeError = null;
  });

  listen('interstitialAdFailedToLoad', (data) => {
    interstitialPrepared = false;
    const code = data?.code !== undefined ? ` (Code ${String(data.code)})` : '';
    const msg =
      typeof data?.message === 'string' && data.message
        ? data.message
        : 'Interstitial failed to load';
    lastNativeError = `Interstitial${code}: ${msg}`;
  });

  listen('onRewardedVideoAdLoaded', () => {
    rewardedPrepared = true;
    lastNativeError = null;
  });

  listen('onRewardedVideoAdFailedToLoad', (data) => {
    rewardedPrepared = false;
    const code = data?.code !== undefined ? ` (Code ${String(data.code)})` : '';
    const msg =
      typeof data?.message === 'string' && data.message
        ? data.message
        : 'Rewarded failed to load';
    lastNativeError = `Rewarded${code}: ${msg}`;
  });

  listen('onRewardedVideoAdReward', () => {
    grantAdFreeRewardMinutes(15);
  });
}

async function prepareNativeInterstitialAndRewarded(
  capAdMob: CapacitorAdMobPlugin,
  config: PublisherAdsConfig
): Promise<void> {
  if (config.placements.showInterstitial && capAdMob.prepareInterstitial) {
    try {
      await capAdMob.prepareInterstitial({
        adId: config.adMob.interstitialUnitId,
        isTesting: config.useTestIds,
      });
      interstitialPrepared = true;
    } catch (err) {
      interstitialPrepared = false;
      lastNativeError = `Interstitial: ${formatAdError(err)}`;
    }
  }

  if (config.adMob.rewardedUnitId && capAdMob.prepareRewardVideoAd) {
    try {
      await capAdMob.prepareRewardVideoAd({
        adId: config.adMob.rewardedUnitId,
        isTesting: config.useTestIds,
      });
      rewardedPrepared = true;
    } catch (err) {
      rewardedPrepared = false;
      lastNativeError = `Rewarded: ${formatAdError(err)}`;
    }
  }
}

export async function initializePublisherAds(): Promise<void> {
  const config = getEffectiveAdsConfig();
  if (typeof window === 'undefined') return;

  syncWindowAdMobGlobals(config);
  if (!config.enabled) return;
  if (initialized) return;

  const capAdMob = getCapacitorAdMob();
  if (capAdMob?.initialize) {
    attachNativeAdMobListeners();
    try {
      await capAdMob.initialize({
        initializeForTesting: config.useTestIds,
      });
      initialized = true;
      lastNativeError = null;
    } catch (err) {
      lastNativeError = `Init: ${formatAdError(err)}`;
      return;
    }

    await prepareNativeInterstitialAndRewarded(capAdMob, config);
    return;
  }

  const androidBridge = getAndroidBridge();
  if (androidBridge?.initialize) {
    try {
      androidBridge.initialize(config.adMob.appId);
      initialized = true;
      lastNativeError = null;
    } catch (err) {
      lastNativeError = `BridgeInit: ${formatAdError(err)}`;
    }
    return;
  }

  initialized = true;
}

export async function setNativeBannerSuppressedForModal(
  suppressed: boolean
): Promise<void> {
  if (suppressed) {
    modalSuppressionCount += 1;
  } else {
    modalSuppressionCount = Math.max(0, modalSuppressionCount - 1);
  }

  const shouldHide = modalSuppressionCount > 0;
  const capAdMob = getCapacitorAdMob();
  const androidBridge = getAndroidBridge();

  if (shouldHide) {
    if (nativeBannerRendered && !nativeBannerHiddenForModal) {
      try {
        await capAdMob?.hideBanner?.();
        androidBridge?.hideBanner?.();
        nativeBannerHiddenForModal = true;
      } catch {
        // ignore
      }
    }
    return;
  }

  if (nativeBannerHiddenForModal) {
    nativeBannerHiddenForModal = false;
    const config = getEffectiveAdsConfig();
    if (!config.enabled || !config.placements.showBottomBanner || isAdFreeRewardActive()) {
      return;
    }
    try {
      if (capAdMob?.resumeBanner) {
        await capAdMob.resumeBanner();
      } else {
        await mountNativeBannerIfSupported();
      }
    } catch {
      await mountNativeBannerIfSupported();
    }
  }
}

export async function refreshNativeBanner(): Promise<boolean> {
  const config = getEffectiveAdsConfig();
  const capAdMob = getCapacitorAdMob();
  const androidBridge = getAndroidBridge();

  if (!config.enabled || !config.placements.showBottomBanner || isAdFreeRewardActive()) {
    try {
      await (capAdMob?.removeBanner?.() ?? capAdMob?.hideBanner?.());
      androidBridge?.hideBanner?.();
    } catch {
      // ignore
    }
    nativeBannerRendered = false;
    nativeBannerHiddenForModal = false;
    return false;
  }

  return mountNativeBannerIfSupported();
}

export async function mountNativeBannerIfSupported(): Promise<boolean> {
  const config = getEffectiveAdsConfig();
  if (!config.enabled || !config.placements.showBottomBanner || isAdFreeRewardActive()) {
    return false;
  }

  if (!initialized) {
    await initializePublisherAds();
  }

  const capAdMob = getCapacitorAdMob();
  if (capAdMob?.showBanner) {
    try {
      if (nativeBannerRendered) {
        await (capAdMob.removeBanner?.() ?? capAdMob.hideBanner?.())?.catch?.(() => {});
      }
      const bottomNavOffset =
        typeof window !== 'undefined' && window.innerWidth < 1024 ? 58 : 0;
      await capAdMob.showBanner({
        adId: config.adMob.bannerUnitId,
        adSize: 'ADAPTIVE_BANNER',
        position: 'BOTTOM_CENTER',
        margin: bottomNavOffset,
        isTesting: config.useTestIds,
      });
      nativeBannerRendered = true;
      lastNativeError = null;
      if (modalSuppressionCount > 0) {
        await capAdMob.hideBanner?.()?.catch?.(() => {});
        nativeBannerHiddenForModal = true;
      } else {
        nativeBannerHiddenForModal = false;
      }
      return true;
    } catch (err) {
      nativeBannerRendered = false;
      lastNativeError = `Banner: ${formatAdError(err)}`;
      return false;
    }
  }

  const androidBridge = getAndroidBridge();
  if (androidBridge?.showBanner) {
    try {
      androidBridge.showBanner(config.adMob.bannerUnitId);
      nativeBannerRendered = true;
      lastNativeError = null;
      return true;
    } catch (err) {
      nativeBannerRendered = false;
      lastNativeError = `BridgeBanner: ${formatAdError(err)}`;
      return false;
    }
  }

  return false;
}

export function canShowAppOpenAd(): boolean {
  const config = getEffectiveAdsConfig();
  if (!config.enabled || !config.placements.showAppOpenAd || isAdFreeRewardActive()) {
    return false;
  }
  try {
    const raw = localStorage.getItem(APP_OPEN_LAST_SHOWN_KEY);
    if (!raw) return true;
    const elapsedMs = Date.now() - Number(raw);
    const cooldownMs = config.placements.appOpenCooldownMinutes * 60 * 1000;
    return elapsedMs >= cooldownMs;
  } catch {
    return true;
  }
}

export function markAppOpenAdShown(): void {
  try {
    localStorage.setItem(APP_OPEN_LAST_SHOWN_KEY, String(Date.now()));
  } catch {
    // ignore storage errors
  }
}

export async function triggerAppOpenAd(onWebFallback: () => void): Promise<void> {
  if (!canShowAppOpenAd()) return;
  const config = getEffectiveAdsConfig();

  const androidBridge = getAndroidBridge();
  if (androidBridge?.showAppOpenAd) {
    try {
      const handled = androidBridge.showAppOpenAd(config.adMob.appOpenUnitId);
      if (handled !== false) {
        markAppOpenAdShown();
        return;
      }
    } catch {
      // fall through
    }
  }

  const capAdMob = getCapacitorAdMob();
  if (capAdMob?.showInterstitial) {
    try {
      if (!interstitialPrepared && capAdMob.prepareInterstitial) {
        await capAdMob.prepareInterstitial({
          adId: config.adMob.interstitialUnitId,
          isTesting: config.useTestIds,
        });
        interstitialPrepared = true;
      }
      await capAdMob.showInterstitial();
      interstitialPrepared = false;
      markAppOpenAdShown();
      void capAdMob
        .prepareInterstitial?.({
          adId: config.adMob.interstitialUnitId,
          isTesting: config.useTestIds,
        })
        .then(() => {
          interstitialPrepared = true;
        })
        .catch(() => {});
      return;
    } catch (err) {
      interstitialPrepared = false;
      lastNativeError = `AppOpen: ${formatAdError(err)}`;
    }
  }

  markAppOpenAdShown();
  onWebFallback();
}

export function canShowInterstitialAd(): boolean {
  const config = getEffectiveAdsConfig();
  if (!config.enabled || !config.placements.showInterstitial || isAdFreeRewardActive()) {
    return false;
  }
  try {
    const raw = sessionStorage.getItem(INTERSTITIAL_LAST_SHOWN_KEY);
    if (!raw) return true;
    const elapsedMs = Date.now() - Number(raw);
    return elapsedMs >= config.placements.interstitialCooldownSeconds * 1000;
  } catch {
    return true;
  }
}

export function markInterstitialAdShown(): void {
  try {
    sessionStorage.setItem(INTERSTITIAL_LAST_SHOWN_KEY, String(Date.now()));
  } catch {
    // ignore
  }
}

export async function testNativeInterstitialNow(): Promise<{ok: boolean; message: string}> {
  const config = getEffectiveAdsConfig();
  const capAdMob = getCapacitorAdMob();
  if (!capAdMob) {
    return {ok: false, message: 'নেটিভ AdMob প্লাগইন পাওয়া যায়নি।'};
  }
  try {
    if (!initialized) {
      await initializePublisherAds();
    }
    if (!interstitialPrepared && capAdMob.prepareInterstitial) {
      await capAdMob.prepareInterstitial({
        adId: config.adMob.interstitialUnitId,
        isTesting: config.useTestIds,
      });
      interstitialPrepared = true;
    }
    if (capAdMob.showInterstitial) {
      await capAdMob.showInterstitial();
      interstitialPrepared = false;
      void capAdMob
        .prepareInterstitial?.({
          adId: config.adMob.interstitialUnitId,
          isTesting: config.useTestIds,
        })
        .then(() => {
          interstitialPrepared = true;
        })
        .catch(() => {});
      return {ok: true, message: 'নেটিভ Interstitial বিজ্ঞাপন দেখানো হয়েছে।'};
    }
    return {ok: false, message: 'Interstitial মেথড অনুপলব্ধ।'};
  } catch (err) {
    const msg = formatAdError(err);
    lastNativeError = `TestInterstitial: ${msg}`;
    return {ok: false, message: msg};
  }
}

export async function triggerRewardedAd(): Promise<{ok: boolean; message: string}> {
  const config = getEffectiveAdsConfig();
  if (!config.enabled) {
    return {ok: false, message: 'বিজ্ঞাপন সিস্টেম বন্ধ আছে।'};
  }

  const capAdMob = getCapacitorAdMob();
  if (!capAdMob?.showRewardVideoAd || !capAdMob?.prepareRewardVideoAd) {
    grantAdFreeRewardMinutes(15);
    return {
      ok: true,
      message: '১৫ মিনিটের অ্যাড-ফ্রি রিডিং মোড চালু হয়েছে।',
    };
  }

  try {
    if (!initialized) {
      await initializePublisherAds();
    }
    if (!rewardedPrepared) {
      await capAdMob.prepareRewardVideoAd({
        adId: config.adMob.rewardedUnitId,
        isTesting: config.useTestIds,
      });
      rewardedPrepared = true;
    }
    await capAdMob.showRewardVideoAd();
    rewardedPrepared = false;
    grantAdFreeRewardMinutes(15);
    void capAdMob
      .prepareRewardVideoAd({
        adId: config.adMob.rewardedUnitId,
        isTesting: config.useTestIds,
      })
      .then(() => {
        rewardedPrepared = true;
      })
      .catch(() => {});
    return {
      ok: true,
      message: 'ধন্যবাদ! ১৫ মিনিটের অ্যাড-ফ্রি রিডিং মোড চালু হয়েছে।',
    };
  } catch (err) {
    rewardedPrepared = false;
    const msg = formatAdError(err);
    lastNativeError = `Rewarded: ${msg}`;
    return {ok: false, message: msg};
  }
}

export async function testNativeRewardedNow(): Promise<{ok: boolean; message: string}> {
  const config = getEffectiveAdsConfig();
  const capAdMob = getCapacitorAdMob();
  if (!capAdMob?.prepareRewardVideoAd || !capAdMob?.showRewardVideoAd) {
    return {ok: false, message: 'নেটিভ Rewarded Ad প্লাগইন পাওয়া যায়নি।'};
  }
  try {
    if (!initialized) {
      await initializePublisherAds();
    }
    if (!rewardedPrepared) {
      await capAdMob.prepareRewardVideoAd({
        adId: config.adMob.rewardedUnitId,
        isTesting: config.useTestIds,
      });
      rewardedPrepared = true;
    }
    await capAdMob.showRewardVideoAd();
    rewardedPrepared = false;
    void capAdMob
      .prepareRewardVideoAd({
        adId: config.adMob.rewardedUnitId,
        isTesting: config.useTestIds,
      })
      .then(() => {
        rewardedPrepared = true;
      })
      .catch(() => {});
    return {ok: true, message: 'নেটিভ Rewarded ভিডিও বিজ্ঞাপন দেখানো হয়েছে।'};
  } catch (err) {
    rewardedPrepared = false;
    const msg = formatAdError(err);
    lastNativeError = `TestRewarded: ${msg}`;
    return {ok: false, message: msg};
  }
}

export async function triggerInterstitialAd(onWebFallback: () => void): Promise<void> {
  if (!canShowInterstitialAd()) return;
  const config = getEffectiveAdsConfig();

  const capAdMob = getCapacitorAdMob();
  if (capAdMob?.showInterstitial) {
    try {
      if (!interstitialPrepared && capAdMob.prepareInterstitial) {
        await capAdMob.prepareInterstitial({
          adId: config.adMob.interstitialUnitId,
          isTesting: config.useTestIds,
        });
        interstitialPrepared = true;
      }
      await capAdMob.showInterstitial();
      interstitialPrepared = false;
      markInterstitialAdShown();
      if (capAdMob.prepareInterstitial) {
        void capAdMob
          .prepareInterstitial({
            adId: config.adMob.interstitialUnitId,
            isTesting: config.useTestIds,
          })
          .then(() => {
            interstitialPrepared = true;
          })
          .catch(() => {});
      }
      return;
    } catch (err) {
      interstitialPrepared = false;
      lastNativeError = `InterstitialShow: ${formatAdError(err)}`;
      if (capAdMob.prepareInterstitial) {
        void capAdMob
          .prepareInterstitial({
            adId: config.adMob.interstitialUnitId,
            isTesting: config.useTestIds,
          })
          .then(() => {
            interstitialPrepared = true;
          })
          .catch(() => {});
      }
    }
  }

  const androidBridge = getAndroidBridge();
  if (androidBridge?.showInterstitial) {
    try {
      const handled = androidBridge.showInterstitial(config.adMob.interstitialUnitId);
      if (handled !== false) {
        markInterstitialAdShown();
        return;
      }
    } catch {
      // fallback
    }
  }

  markInterstitialAdShown();
  onWebFallback();
}
