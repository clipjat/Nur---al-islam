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
  prepareInterstitial?: (options: Record<string, unknown>) => Promise<void>;
  showInterstitial?: () => Promise<void>;
  prepareRewardVideoAd?: (options: Record<string, unknown>) => Promise<void>;
  showRewardVideoAd?: () => Promise<void>;
}

interface AndroidAdMobBridge {
  initialize?: (appId: string) => void;
  showBanner?: (unitId: string) => void;
  hideBanner?: () => void;
  showInterstitial?: (unitId: string) => boolean | void;
  showAppOpenAd?: (unitId: string) => boolean | void;
}

declare global {
  interface Window {
    Capacitor?: {
      isNativePlatform?: () => boolean;
      Plugins?: {
        AdMob?: CapacitorAdMobPlugin;
      };
    };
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

const APP_OPEN_LAST_SHOWN_KEY = 'noor_admob_app_open_last_ts';
const INTERSTITIAL_LAST_SHOWN_KEY = 'noor_admob_interstitial_last_ts';
export const ADS_CONFIG_UPDATED_EVENT = 'noor:ads-config-updated';

let initialized = false;
let nativeBannerRendered = false;

function getCapacitorAdMob(): CapacitorAdMobPlugin | null {
  if (typeof window === 'undefined') return null;
  const isNative = window.Capacitor?.isNativePlatform?.() ?? false;
  const plugin = window.Capacitor?.Plugins?.AdMob;
  return isNative && plugin ? plugin : null;
}

function getAndroidBridge(): AndroidAdMobBridge | null {
  if (typeof window === 'undefined') return null;
  return window.AndroidAdMob || null;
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
    } catch {
      // ignore storage quota errors
    }
  }
  initialized = false;
  await initializePublisherAds();
  await refreshNativeBanner();
  notifyAdsConfigUpdated();
  return getEffectiveAdsConfig();
}

export async function resetAdminAdOverrides(): Promise<PublisherAdsConfig> {
  if (typeof window !== 'undefined') {
    try {
      localStorage.removeItem(ADMIN_AD_STORAGE_KEY);
    } catch {
      // ignore
    }
  }
  initialized = false;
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
    // Offline or standalone static build without backend server
  }
}

export function isNativeAdMobAvailable(): boolean {
  return Boolean(getCapacitorAdMob() || getAndroidBridge());
}

export function isNativeBannerActive(): boolean {
  return nativeBannerRendered;
}

export async function initializePublisherAds(): Promise<void> {
  const config = getEffectiveAdsConfig();
  if (typeof window === 'undefined') return;

  syncWindowAdMobGlobals(config);
  if (!config.enabled) return;

  if (initialized) return;
  initialized = true;

  const capAdMob = getCapacitorAdMob();
  if (capAdMob?.initialize) {
    try {
      await capAdMob.initialize({
        initializeForTesting: config.useTestIds,
      });
      if (config.placements.showInterstitial && capAdMob.prepareInterstitial) {
        await capAdMob.prepareInterstitial({
          adId: config.adMob.interstitialUnitId,
          isTesting: config.useTestIds,
        });
      }
    } catch {
      // Ignore native bridge initialization errors when running on web
    }
  }

  const androidBridge = getAndroidBridge();
  if (androidBridge?.initialize) {
    try {
      androidBridge.initialize(config.adMob.appId);
    } catch {
      // Ignore
    }
  }
}

export async function refreshNativeBanner(): Promise<boolean> {
  const config = getEffectiveAdsConfig();
  const capAdMob = getCapacitorAdMob();
  const androidBridge = getAndroidBridge();

  if (!config.enabled || !config.placements.showBottomBanner) {
    try {
      await capAdMob?.hideBanner?.();
      androidBridge?.hideBanner?.();
    } catch {
      // ignore
    }
    nativeBannerRendered = false;
    return false;
  }

  return mountNativeBannerIfSupported();
}

export async function mountNativeBannerIfSupported(): Promise<boolean> {
  const config = getEffectiveAdsConfig();
  if (!config.enabled || !config.placements.showBottomBanner) {
    return false;
  }

  const capAdMob = getCapacitorAdMob();
  if (capAdMob?.showBanner) {
    try {
      await capAdMob.showBanner({
        adId: config.adMob.bannerUnitId,
        adSize: 'ADAPTIVE_BANNER',
        position: 'BOTTOM_CENTER',
        margin: 0,
        isTesting: config.useTestIds,
      });
      nativeBannerRendered = true;
      return true;
    } catch {
      nativeBannerRendered = false;
      return false;
    }
  }

  const androidBridge = getAndroidBridge();
  if (androidBridge?.showBanner) {
    try {
      androidBridge.showBanner(config.adMob.bannerUnitId);
      nativeBannerRendered = true;
      return true;
    } catch {
      nativeBannerRendered = false;
      return false;
    }
  }

  return false;
}

export function canShowAppOpenAd(): boolean {
  const config = getEffectiveAdsConfig();
  if (!config.enabled || !config.placements.showAppOpenAd) {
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
      // fall through to web overlay
    }
  }

  markAppOpenAdShown();
  onWebFallback();
}

export function canShowInterstitialAd(): boolean {
  const config = getEffectiveAdsConfig();
  if (!config.enabled || !config.placements.showInterstitial) {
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

export async function triggerInterstitialAd(onWebFallback: () => void): Promise<void> {
  if (!canShowInterstitialAd()) return;
  const config = getEffectiveAdsConfig();

  const capAdMob = getCapacitorAdMob();
  if (capAdMob?.showInterstitial) {
    try {
      await capAdMob.showInterstitial();
      markInterstitialAdShown();
      if (capAdMob.prepareInterstitial) {
        void capAdMob.prepareInterstitial({
          adId: config.adMob.interstitialUnitId,
          isTesting: config.useTestIds,
        });
      }
      return;
    } catch {
      // fallback to web interstitial modal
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
