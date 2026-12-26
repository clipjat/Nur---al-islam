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
  requestConsentInfo?: (options?: Record<string, unknown>) => Promise<{
    status?: string;
    isConsentFormAvailable?: boolean;
    privacyOptionsRequirementStatus?: string;
  }>;
  showConsentForm?: () => Promise<{status?: string}>;
  showPrivacyOptionsForm?: () => Promise<void>;
  resetConsentInfo?: () => Promise<void>;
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

interface NoorAppOpenAdPlugin {
  loadAppOpen?: (options: {adId: string}) => Promise<{loaded?: boolean; adUnitId?: string}>;
  isAppOpenLoaded?: () => Promise<{value?: boolean}>;
  showAppOpen?: () => Promise<{shown?: boolean; dismissed?: boolean}>;
}

interface NoorConsentPluginResult {
  canRequestAds?: boolean;
  privacyOptionsRequired?: boolean;
  consentStatus?: number;
  error?: string;
}

interface NoorConsentPlugin {
  gatherConsent?: (options?: {tagForUnderAgeOfConsent?: boolean}) => Promise<NoorConsentPluginResult>;
  getConsentStatus?: () => Promise<NoorConsentPluginResult>;
  showPrivacyOptionsForm?: () => Promise<NoorConsentPluginResult>;
  resetConsent?: () => Promise<void>;
}

interface CapacitorRuntime {
  isNativePlatform?: () => boolean;
  getPlatform?: () => string;
  Plugins?: Record<string, unknown> & {
    AdMob?: CapacitorAdMobPlugin;
    NoorAppOpenAd?: NoorAppOpenAdPlugin;
    NoorConsent?: NoorConsentPlugin;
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
  appOpenPrepared: boolean;
  rewardedPrepared: boolean;
  lastError: string | null;
}

export interface AdConsentDiagnostics {
  checked: boolean;
  canRequestAds: boolean;
  privacyOptionsRequired: boolean;
  consentStatus: number;
  source: 'native-ump' | 'cap-admob' | 'web';
  fallbackApplied?: boolean;
  lastError: string | null;
}

export type TrackedAdFormat = 'banner' | 'interstitial' | 'appOpen' | 'rewarded';

export type TrackedAdSource = 'native' | 'adsense' | 'fallback';

export interface AdFormatMetrics {
  requests: number;
  impressions: number;
  failures: number;
  lastError: string | null;
  lastRequestAt: number | null;
  lastImpressionAt: number | null;
  lastSource: TrackedAdSource | null;
}

export interface AdFormatDebugRow extends AdFormatMetrics {
  format: TrackedAdFormat;
  labelBn: string;
  enabled: boolean;
  unitId: string;
  isTestUnitId: boolean;
  fillRatePct: number;
  readyState: 'serving' | 'ready' | 'cooldown' | 'blocked' | 'no-fill' | 'web-only';
  statusBadgeBn: string;
  diagnosticNotesBn: string[];
  cooldownRemainingSeconds: number;
}

export interface AdAnalyticsDashboardSnapshot {
  startedAt: number;
  updatedAt: number;
  isNative: boolean;
  initialized: boolean;
  masterEnabled: boolean;
  useTestIds: boolean;
  adFreeRemainingMinutes: number;
  tabSwitchesSinceReset: number;
  interstitialEveryTabSwitches: number;
  totalRequests: number;
  totalImpressions: number;
  totalFailures: number;
  overallFillRatePct: number;
  formats: AdFormatDebugRow[];
  nonBannerSummaryReasonsBn: string[];
}

const APP_OPEN_LAST_SHOWN_KEY = 'noor_admob_app_open_last_ts';
const INTERSTITIAL_LAST_SHOWN_KEY = 'noor_admob_interstitial_last_ts';
const AD_FREE_UNTIL_KEY = 'noor_admob_adfree_until_ts';
const AD_FREE_SUPPORT_STATS_KEY = 'noor_adfree_support_stats_v1';
const AD_ANALYTICS_STORAGE_KEY = 'noor_ad_analytics_v1';
export const ADS_CONFIG_UPDATED_EVENT = 'noor:ads-config-updated';
export const ADS_ANALYTICS_UPDATED_EVENT = 'noor:ads-analytics-updated';

let initialized = false;
let nativeBannerRendered = false;
let nativeBannerHiddenForModal = false;
let modalSuppressionCount = 0;
let interstitialPrepared = false;
let appOpenPrepared = false;
let rewardedPrepared = false;
let lastNativeError: string | null = null;
let cachedNativePromiseProxy: CapacitorAdMobPlugin | null = null;
let cachedAppOpenPluginProxy: NoorAppOpenAdPlugin | null = null;
let cachedConsentPluginProxy: NoorConsentPlugin | null = null;
let consentGatherInFlight: Promise<boolean> | null = null;
let consentDiagnostics: AdConsentDiagnostics = {
  checked: false,
  canRequestAds: true,
  privacyOptionsRequired: false,
  consentStatus: 0,
  source: 'web',
  fallbackApplied: false,
  lastError: null,
};
let listenersAttached = false;
let lastRewardedImpressionTs = 0;
let lastRewardGrantTs = 0;
let adFreeExpiryTimer: number | null = null;
let initInFlight: Promise<void> | null = null;
let bannerMountInFlight: Promise<boolean> | null = null;
let appOpenLoadInFlight: Promise<boolean> | null = null;
let nativeFullscreenAdDepth = 0;
let lastNativeFullscreenAdEndedAt = 0;
let networkRecoveryListenersAttached = false;
let lastVisibilityRecoveryTs = 0;
let bannerDesiredMounted = false;
let bannerRetryTimer: number | null = null;
let interstitialRetryTimer: number | null = null;
let appOpenRetryTimer: number | null = null;
let rewardedRetryTimer: number | null = null;
let onlineRecoveryTimer: number | null = null;
let bannerRetryAttempts = 0;
let interstitialRetryAttempts = 0;
let appOpenRetryAttempts = 0;
let rewardedRetryAttempts = 0;

const RETRY_DELAYS_MS = [30_000, 45_000, 60_000] as const;
const MAX_RETRY_ATTEMPTS_PER_CYCLE = 5;
const APP_OPEN_COLD_START_WAIT_MS = 4500;

function isDeviceOffline(): boolean {
  return typeof navigator !== 'undefined' && navigator.onLine === false;
}

function getRetryDelayMs(attemptIndex: number): number {
  const clamped = Math.max(0, Math.min(RETRY_DELAYS_MS.length - 1, attemptIndex));
  return RETRY_DELAYS_MS[clamped];
}

function clearAdRetryTimer(format: TrackedAdFormat): void {
  if (typeof window === 'undefined') return;
  if (format === 'banner' && bannerRetryTimer !== null) {
    window.clearTimeout(bannerRetryTimer);
    bannerRetryTimer = null;
  } else if (format === 'interstitial' && interstitialRetryTimer !== null) {
    window.clearTimeout(interstitialRetryTimer);
    interstitialRetryTimer = null;
  } else if (format === 'appOpen' && appOpenRetryTimer !== null) {
    window.clearTimeout(appOpenRetryTimer);
    appOpenRetryTimer = null;
  } else if (format === 'rewarded' && rewardedRetryTimer !== null) {
    window.clearTimeout(rewardedRetryTimer);
    rewardedRetryTimer = null;
  }
}

function clearAllRetryTimers(): void {
  clearAdRetryTimer('banner');
  clearAdRetryTimer('interstitial');
  clearAdRetryTimer('appOpen');
  clearAdRetryTimer('rewarded');
  if (typeof window !== 'undefined' && onlineRecoveryTimer !== null) {
    window.clearTimeout(onlineRecoveryTimer);
    onlineRecoveryTimer = null;
  }
}

function resetRetryAttemptCounters(): void {
  bannerRetryAttempts = 0;
  interstitialRetryAttempts = 0;
  appOpenRetryAttempts = 0;
  rewardedRetryAttempts = 0;
}

export function resolveAdsApiUrl(apiPath: string): string {
  const base = (import.meta.env.VITE_PUBLIC_API_BASE_URL || '').trim().replace(/\/+$/, '');
  if (base && /^https?:\/\//i.test(base)) {
    return `${base}${apiPath.startsWith('/') ? apiPath : `/${apiPath}`}`;
  }
  return apiPath;
}

export function canReachAdsServerApi(): boolean {
  if (typeof window === 'undefined') return false;
  const base = (import.meta.env.VITE_PUBLIC_API_BASE_URL || '').trim();
  if (base && /^https?:\/\//i.test(base)) return true;
  return !isNativeAdMobAvailable();
}

interface StoredAdAnalytics {
  version: number;
  startedAt: number;
  updatedAt: number;
  tabSwitchesSinceReset: number;
  formats: Record<TrackedAdFormat, AdFormatMetrics>;
}

function createEmptyFormatMetrics(): AdFormatMetrics {
  return {
    requests: 0,
    impressions: 0,
    failures: 0,
    lastError: null,
    lastRequestAt: null,
    lastImpressionAt: null,
    lastSource: null,
  };
}

function createEmptyAnalyticsStore(): StoredAdAnalytics {
  const now = Date.now();
  return {
    version: 1,
    startedAt: now,
    updatedAt: now,
    tabSwitchesSinceReset: 0,
    formats: {
      banner: createEmptyFormatMetrics(),
      interstitial: createEmptyFormatMetrics(),
      appOpen: createEmptyFormatMetrics(),
      rewarded: createEmptyFormatMetrics(),
    },
  };
}

function sanitizeMetrics(raw: unknown): AdFormatMetrics {
  if (!raw || typeof raw !== 'object') return createEmptyFormatMetrics();
  const obj = raw as Record<string, unknown>;
  const num = (v: unknown) =>
    typeof v === 'number' && Number.isFinite(v) && v >= 0 ? Math.floor(v) : 0;
  const ts = (v: unknown) =>
    typeof v === 'number' && Number.isFinite(v) && v > 0 ? v : null;
  const source =
    obj.lastSource === 'native' || obj.lastSource === 'adsense' || obj.lastSource === 'fallback'
      ? obj.lastSource
      : null;
  return {
    requests: num(obj.requests),
    impressions: num(obj.impressions),
    failures: num(obj.failures),
    lastError: typeof obj.lastError === 'string' && obj.lastError ? obj.lastError.slice(0, 240) : null,
    lastRequestAt: ts(obj.lastRequestAt),
    lastImpressionAt: ts(obj.lastImpressionAt),
    lastSource: source,
  };
}

function readAnalyticsStore(): StoredAdAnalytics {
  if (typeof window === 'undefined') return createEmptyAnalyticsStore();
  try {
    const raw = localStorage.getItem(AD_ANALYTICS_STORAGE_KEY);
    if (!raw) return createEmptyAnalyticsStore();
    const parsed = JSON.parse(raw) as Partial<StoredAdAnalytics>;
    const empty = createEmptyAnalyticsStore();
    return {
      version: 1,
      startedAt: typeof parsed.startedAt === 'number' ? parsed.startedAt : empty.startedAt,
      updatedAt: typeof parsed.updatedAt === 'number' ? parsed.updatedAt : empty.updatedAt,
      tabSwitchesSinceReset:
        typeof parsed.tabSwitchesSinceReset === 'number' &&
        Number.isFinite(parsed.tabSwitchesSinceReset) &&
        parsed.tabSwitchesSinceReset >= 0
          ? Math.floor(parsed.tabSwitchesSinceReset)
          : 0,
      formats: {
        banner: sanitizeMetrics(parsed.formats?.banner),
        interstitial: sanitizeMetrics(parsed.formats?.interstitial),
        appOpen: sanitizeMetrics(parsed.formats?.appOpen),
        rewarded: sanitizeMetrics(parsed.formats?.rewarded),
      },
    };
  } catch {
    return createEmptyAnalyticsStore();
  }
}

function writeAnalyticsStore(store: StoredAdAnalytics): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(AD_ANALYTICS_STORAGE_KEY, JSON.stringify(store));
    window.dispatchEvent(new CustomEvent(ADS_ANALYTICS_UPDATED_EVENT));
  } catch {
    // ignore storage quota errors
  }
}

function recordAdEvent(
  format: TrackedAdFormat,
  kind: 'request' | 'impression' | 'failure',
  options?: {source?: TrackedAdSource; error?: string}
): void {
  const store = readAnalyticsStore();
  const entry = store.formats[format];
  const now = Date.now();
  if (kind === 'request') {
    entry.requests += 1;
    entry.lastRequestAt = now;
  } else if (kind === 'impression') {
    if (entry.requests === 0) {
      entry.requests = 1;
      entry.lastRequestAt = now;
    }
    entry.impressions += 1;
    entry.lastImpressionAt = now;
    entry.lastError = null;
  } else {
    if (entry.requests === 0) {
      entry.requests = 1;
      entry.lastRequestAt = now;
    }
    entry.failures += 1;
    if (options?.error) {
      entry.lastError = options.error.slice(0, 240);
    }
  }
  if (options?.source) {
    entry.lastSource = options.source;
  }
  store.updatedAt = now;
  writeAnalyticsStore(store);
}

export function recordWebAdDisplay(
  format: 'banner' | 'interstitial' | 'appOpen',
  source: 'adsense' | 'fallback'
): void {
  recordAdEvent(format, 'request', {source});
  recordAdEvent(format, 'impression', {source});
}

export function recordTabSwitchForAds(): void {
  const store = readAnalyticsStore();
  store.tabSwitchesSinceReset += 1;
  store.updatedAt = Date.now();
  writeAnalyticsStore(store);
}

export function resetAdAnalytics(): AdAnalyticsDashboardSnapshot {
  const fresh = createEmptyAnalyticsStore();
  writeAnalyticsStore(fresh);
  return getAdAnalyticsSnapshot();
}

export function subscribeToAdAnalytics(listener: () => void): () => void {
  if (typeof window === 'undefined') return () => {};
  const handler = () => listener();
  window.addEventListener(ADS_ANALYTICS_UPDATED_EVENT, handler);
  window.addEventListener(ADS_CONFIG_UPDATED_EVENT, handler);
  return () => {
    window.removeEventListener(ADS_ANALYTICS_UPDATED_EVENT, handler);
    window.removeEventListener(ADS_CONFIG_UPDATED_EVENT, handler);
  };
}

function getAppOpenCooldownRemainingSeconds(config: PublisherAdsConfig): number {
  if (typeof window === 'undefined') return 0;
  try {
    const raw = localStorage.getItem(APP_OPEN_LAST_SHOWN_KEY);
    if (!raw) return 0;
    const elapsedMs = Date.now() - Number(raw);
    const cooldownMs = config.placements.appOpenCooldownMinutes * 60 * 1000;
    return elapsedMs < cooldownMs ? Math.ceil((cooldownMs - elapsedMs) / 1000) : 0;
  } catch {
    return 0;
  }
}

function getInterstitialCooldownRemainingSeconds(
  config: PublisherAdsConfig,
  minCooldownSeconds?: number
): number {
  if (typeof window === 'undefined') return 0;
  try {
    const raw = sessionStorage.getItem(INTERSTITIAL_LAST_SHOWN_KEY);
    if (!raw) return 0;
    const elapsedMs = Date.now() - Number(raw);
    const effectiveCooldownSeconds =
      typeof minCooldownSeconds === 'number' && Number.isFinite(minCooldownSeconds)
        ? Math.max(config.placements.interstitialCooldownSeconds, minCooldownSeconds)
        : config.placements.interstitialCooldownSeconds;
    const cooldownMs = effectiveCooldownSeconds * 1000;
    return elapsedMs < cooldownMs ? Math.ceil((cooldownMs - elapsedMs) / 1000) : 0;
  } catch {
    return 0;
  }
}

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

function getNoorAppOpenAdPlugin(): NoorAppOpenAdPlugin | null {
  if (typeof window === 'undefined') return null;
  const cap = window.Capacitor;
  if (!cap || !isCapacitorNative()) return null;

  const headers = Array.isArray(cap.PluginHeaders) ? cap.PluginHeaders : null;
  const headerExists = headers ? headers.some((h) => h?.name === 'NoorAppOpenAd') : false;

  const existing = cap.Plugins?.NoorAppOpenAd;
  if (existing && typeof existing.loadAppOpen === 'function') {
    return existing;
  }

  if (cachedAppOpenPluginProxy) {
    return cachedAppOpenPluginProxy;
  }

  if (headerExists && typeof cap.registerPlugin === 'function') {
    try {
      const registered = cap.registerPlugin<NoorAppOpenAdPlugin>('NoorAppOpenAd');
      if (registered && typeof registered.loadAppOpen === 'function') {
        cap.Plugins = cap.Plugins || {};
        cap.Plugins.NoorAppOpenAd = registered;
        cachedAppOpenPluginProxy = registered;
        return registered;
      }
    } catch {
      // fall through
    }
  }

  if (headerExists && typeof cap.nativePromise === 'function') {
    const invoke = cap.nativePromise.bind(cap);
    const proxy: NoorAppOpenAdPlugin = {
      loadAppOpen: (options) => invoke('NoorAppOpenAd', 'loadAppOpen', options),
      isAppOpenLoaded: () => invoke('NoorAppOpenAd', 'isAppOpenLoaded', {}),
      showAppOpen: () => invoke('NoorAppOpenAd', 'showAppOpen', {}),
    };
    cap.Plugins = cap.Plugins || {};
    cap.Plugins.NoorAppOpenAd = proxy;
    cachedAppOpenPluginProxy = proxy;
    return proxy;
  }

  return null;
}

function getNoorConsentPlugin(): NoorConsentPlugin | null {
  if (typeof window === 'undefined') return null;
  const cap = window.Capacitor;
  if (!cap || !isCapacitorNative()) return null;

  const headers = Array.isArray(cap.PluginHeaders) ? cap.PluginHeaders : null;
  const headerExists = headers ? headers.some((h) => h?.name === 'NoorConsent') : false;

  const existing = cap.Plugins?.NoorConsent;
  if (existing && typeof existing.gatherConsent === 'function') {
    return existing;
  }

  if (cachedConsentPluginProxy) {
    return cachedConsentPluginProxy;
  }

  if (headerExists && typeof cap.registerPlugin === 'function') {
    try {
      const registered = cap.registerPlugin<NoorConsentPlugin>('NoorConsent');
      if (registered && typeof registered.gatherConsent === 'function') {
        cap.Plugins = cap.Plugins || {};
        cap.Plugins.NoorConsent = registered;
        cachedConsentPluginProxy = registered;
        return registered;
      }
    } catch {
      // fall through
    }
  }

  if (headerExists && typeof cap.nativePromise === 'function') {
    const invoke = cap.nativePromise.bind(cap);
    const proxy: NoorConsentPlugin = {
      gatherConsent: (options) => invoke('NoorConsent', 'gatherConsent', options || {}),
      getConsentStatus: () => invoke('NoorConsent', 'getConsentStatus', {}),
      showPrivacyOptionsForm: () => invoke('NoorConsent', 'showPrivacyOptionsForm', {}),
      resetConsent: () => invoke('NoorConsent', 'resetConsent', {}),
    };
    cap.Plugins = cap.Plugins || {};
    cap.Plugins.NoorConsent = proxy;
    cachedConsentPluginProxy = proxy;
    return proxy;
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

export interface AdFreeSupportStats {
  supportCount: number;
  totalMinutesEarned: number;
  lastSupportedAt: number | null;
}

export function getAdFreeSupportStats(): AdFreeSupportStats {
  if (typeof window === 'undefined') {
    return {supportCount: 0, totalMinutesEarned: 0, lastSupportedAt: null};
  }
  try {
    const raw = localStorage.getItem(AD_FREE_SUPPORT_STATS_KEY);
    if (!raw) return {supportCount: 0, totalMinutesEarned: 0, lastSupportedAt: null};
    const parsed = JSON.parse(raw) as Partial<AdFreeSupportStats>;
    return {
      supportCount:
        typeof parsed.supportCount === 'number' && Number.isFinite(parsed.supportCount)
          ? Math.max(0, Math.floor(parsed.supportCount))
          : 0,
      totalMinutesEarned:
        typeof parsed.totalMinutesEarned === 'number' &&
        Number.isFinite(parsed.totalMinutesEarned)
          ? Math.max(0, Math.floor(parsed.totalMinutesEarned))
          : 0,
      lastSupportedAt:
        typeof parsed.lastSupportedAt === 'number' && Number.isFinite(parsed.lastSupportedAt)
          ? parsed.lastSupportedAt
          : null,
    };
  } catch {
    return {supportCount: 0, totalMinutesEarned: 0, lastSupportedAt: null};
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

export function getAdFreeRemainingSeconds(): number {
  if (typeof window === 'undefined') return 0;
  try {
    const raw = localStorage.getItem(AD_FREE_UNTIL_KEY);
    if (!raw) return 0;
    const diffMs = Number(raw) - Date.now();
    return diffMs > 0 ? Math.ceil(diffMs / 1000) : 0;
  } catch {
    return 0;
  }
}

export function getAdFreeRemainingMinutes(): number {
  const secs = getAdFreeRemainingSeconds();
  return secs > 0 ? Math.ceil(secs / 60) : 0;
}

export function scheduleAdFreeExpiryRefresh(): void {
  if (typeof window === 'undefined') return;
  if (adFreeExpiryTimer !== null) {
    window.clearTimeout(adFreeExpiryTimer);
    adFreeExpiryTimer = null;
  }
  const remainingSec = getAdFreeRemainingSeconds();
  if (remainingSec <= 0) return;
  const waitMs = Math.min(remainingSec * 1000 + 350, 2147483000);
  adFreeExpiryTimer = window.setTimeout(() => {
    adFreeExpiryTimer = null;
    resetRetryAttemptCounters();
    void refreshNativeBanner();
    void recoverPendingNativeAds();
    notifyAdsConfigUpdated();
  }, waitMs);
}

export function grantAdFreeRewardMinutes(minutes = 15): void {
  if (typeof window === 'undefined') return;
  const now = Date.now();
  if (now - lastRewardGrantTs < 2500) return;
  lastRewardGrantTs = now;

  try {
    const existingRaw = Number(localStorage.getItem(AD_FREE_UNTIL_KEY) || 0);
    const baseMs = Number.isFinite(existingRaw) && existingRaw > now ? existingRaw : now;
    const maxCapMs = now + 120 * 60 * 1000;
    const nextUntil = Math.min(maxCapMs, baseMs + minutes * 60 * 1000);
    localStorage.setItem(AD_FREE_UNTIL_KEY, String(nextUntil));

    const prevStats = getAdFreeSupportStats();
    const nextStats: AdFreeSupportStats = {
      supportCount: prevStats.supportCount + 1,
      totalMinutesEarned: prevStats.totalMinutesEarned + minutes,
      lastSupportedAt: now,
    };
    localStorage.setItem(AD_FREE_SUPPORT_STATS_KEY, JSON.stringify(nextStats));
  } catch {
    // ignore
  }
  scheduleAdFreeExpiryRefresh();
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
    appOpenPrepared,
    rewardedPrepared,
    lastError: lastNativeError,
  };
}

export function getAdConsentDiagnostics(): AdConsentDiagnostics {
  return {...consentDiagnostics};
}

async function ensureNativeAdConsentBeforeInit(): Promise<boolean> {
  if (consentDiagnostics.checked && consentDiagnostics.canRequestAds) {
    return true;
  }
  if (consentGatherInFlight) {
    return consentGatherInFlight;
  }

  consentGatherInFlight = (async () => {
    const consentPlugin = getNoorConsentPlugin();
    if (consentPlugin?.gatherConsent) {
      try {
        const result = await Promise.race<NoorConsentPluginResult | null>([
          consentPlugin.gatherConsent({tagForUnderAgeOfConsent: false}),
          new Promise<null>((resolve) => {
            window.setTimeout(() => resolve(null), 8000);
          }),
        ]);
        if (result) {
          const rawCanRequest = result.canRequestAds !== false;
          const statusCode =
            typeof result.consentStatus === 'number' ? result.consentStatus : 0;
          const rawError = result.error ? String(result.error) : null;
          // In Google UMP SDK, ConsentStatus.UNKNOWN (0) indicates UMP could not fetch
          // status/form (e.g., no GDPR message published in AdMob Console yet, network blip,
          // or App ID mismatch). Do not permanently block ads globally when UNKNOWN.
          const fallbackApplied = !rawCanRequest && statusCode === 0;
          consentDiagnostics = {
            checked: true,
            canRequestAds: rawCanRequest || fallbackApplied,
            privacyOptionsRequired: Boolean(result.privacyOptionsRequired),
            consentStatus: statusCode,
            source: 'native-ump',
            fallbackApplied,
            lastError: rawError,
          };
        } else {
          const fallbackStatus = await consentPlugin.getConsentStatus?.().catch(() => null);
          const fbCanRequest = fallbackStatus ? fallbackStatus.canRequestAds !== false : true;
          const fbStatus =
            typeof fallbackStatus?.consentStatus === 'number'
              ? fallbackStatus.consentStatus
              : 0;
          const fbFallbackApplied = !fbCanRequest && fbStatus === 0;
          consentDiagnostics = {
            checked: true,
            canRequestAds: fbCanRequest || fbFallbackApplied,
            privacyOptionsRequired: Boolean(fallbackStatus?.privacyOptionsRequired),
            consentStatus: fbStatus,
            source: 'native-ump',
            fallbackApplied: fbFallbackApplied || !fallbackStatus,
            lastError: 'UMP consent check timed out; using safe default',
          };
        }
        window.dispatchEvent(new CustomEvent(ADS_ANALYTICS_UPDATED_EVENT));
        return consentDiagnostics.canRequestAds;
      } catch (err) {
        consentDiagnostics = {
          checked: true,
          canRequestAds: true,
          privacyOptionsRequired: false,
          consentStatus: 0,
          source: 'native-ump',
          lastError: formatAdError(err),
        };
        window.dispatchEvent(new CustomEvent(ADS_ANALYTICS_UPDATED_EVENT));
        return true;
      }
    }

    const capAdMob = getCapacitorAdMob();
    if (capAdMob?.requestConsentInfo) {
      try {
        const info = await Promise.race([
          capAdMob.requestConsentInfo({tagForUnderAgeOfConsent: false}),
          new Promise<null>((resolve) => {
            window.setTimeout(() => resolve(null), 7000);
          }),
        ]);
        if (info?.status === 'REQUIRED' && info?.isConsentFormAvailable && capAdMob.showConsentForm) {
          await capAdMob.showConsentForm().catch(() => {});
        }
        consentDiagnostics = {
          checked: true,
          canRequestAds: true,
          privacyOptionsRequired:
            info?.privacyOptionsRequirementStatus === 'REQUIRED',
          consentStatus: 0,
          source: 'cap-admob',
          lastError: null,
        };
        window.dispatchEvent(new CustomEvent(ADS_ANALYTICS_UPDATED_EVENT));
        return true;
      } catch (err) {
        consentDiagnostics = {
          checked: true,
          canRequestAds: true,
          privacyOptionsRequired: false,
          consentStatus: 0,
          source: 'cap-admob',
          lastError: formatAdError(err),
        };
        window.dispatchEvent(new CustomEvent(ADS_ANALYTICS_UPDATED_EVENT));
        return true;
      }
    }

    consentDiagnostics = {
      checked: true,
      canRequestAds: true,
      privacyOptionsRequired: false,
      consentStatus: 0,
      source: 'web',
      lastError: null,
    };
    window.dispatchEvent(new CustomEvent(ADS_ANALYTICS_UPDATED_EVENT));
    return true;
  })().finally(() => {
    consentGatherInFlight = null;
  });

  return consentGatherInFlight;
}

export async function openAdPrivacyOptionsForm(): Promise<{
  ok: boolean;
  message: string;
}> {
  const consentPlugin = getNoorConsentPlugin();
  if (consentPlugin?.showPrivacyOptionsForm) {
    try {
      const res = await consentPlugin.showPrivacyOptionsForm();
      const rawCanRequest = res?.canRequestAds !== false;
      const statusCode = typeof res?.consentStatus === 'number' ? res.consentStatus : 0;
      const fallbackApplied = !rawCanRequest && statusCode === 0;
      consentDiagnostics = {
        checked: true,
        canRequestAds: rawCanRequest || fallbackApplied,
        privacyOptionsRequired: Boolean(res?.privacyOptionsRequired),
        consentStatus: statusCode,
        source: 'native-ump',
        fallbackApplied,
        lastError: res?.error ? String(res.error) : null,
      };
      window.dispatchEvent(new CustomEvent(ADS_ANALYTICS_UPDATED_EVENT));
      if (consentDiagnostics.canRequestAds && !initialized) {
        await initializePublisherAds();
      } else {
        await refreshNativeBanner();
      }
      return {
        ok: !res?.error,
        message: res?.error
          ? `প্রাইভেসি ফর্ম ত্রুটি: ${res.error}`
          : 'আপনার বিজ্ঞাপন প্রাইভেসি পছন্দ হালনাগাদ হয়েছে।',
      };
    } catch (err) {
      return {
        ok: false,
        message: `প্রাইভেসি পছন্দ খোলা যায়নি: ${formatAdError(err)}`,
      };
    }
  }

  const capAdMob = getCapacitorAdMob();
  if (capAdMob?.showPrivacyOptionsForm) {
    try {
      await capAdMob.showPrivacyOptionsForm();
      return {ok: true, message: 'আপনার বিজ্ঞাপন প্রাইভেসি পছন্দ হালনাগাদ হয়েছে।'};
    } catch (err) {
      return {ok: false, message: formatAdError(err)};
    }
  }

  return {
    ok: false,
    message:
      'আপনার অঞ্চলে বর্তমানে আলাদা GDPR/UMP প্রাইভেসি ফর্ম প্রযোজ্য নয় অথবা Android অ্যাপে উপলব্ধ।',
  };
}

export async function resetAdConsentForTesting(): Promise<{
  ok: boolean;
  message: string;
}> {
  const consentPlugin = getNoorConsentPlugin();
  if (consentPlugin?.resetConsent) {
    try {
      await consentPlugin.resetConsent();
      consentDiagnostics = {
        checked: false,
        canRequestAds: true,
        privacyOptionsRequired: false,
        consentStatus: 0,
        source: 'native-ump',
        fallbackApplied: false,
        lastError: null,
      };
      initialized = false;
      await initializePublisherAds();
      return {ok: true, message: 'UMP Consent রিসেট করে পুনরায় যাচাই করা হয়েছে।'};
    } catch (err) {
      return {ok: false, message: formatAdError(err)};
    }
  }
  const capAdMob = getCapacitorAdMob();
  if (capAdMob?.resetConsentInfo) {
    await capAdMob.resetConsentInfo();
    initialized = false;
    await initializePublisherAds();
    return {ok: true, message: 'Consent info রিসেট করা হয়েছে।'};
  }
  return {ok: false, message: 'UMP Consent রিসেট কেবল Android APK-তে সাপোর্টেড।'};
}

function computeFillRate(requests: number, impressions: number): number {
  if (requests <= 0) return 0;
  const pct = (impressions / requests) * 100;
  return Math.min(100, Math.round(pct * 10) / 10);
}

function isOfficialTestUnitId(unitId: string): boolean {
  return unitId.startsWith('ca-app-pub-3940256099942544');
}

export function getAdAnalyticsSnapshot(): AdAnalyticsDashboardSnapshot {
  const config = getEffectiveAdsConfig();
  const store = readAnalyticsStore();
  const isNative = isNativeAdMobAvailable();
  const adFreeMin = getAdFreeRemainingMinutes();
  const hasWebFallback = config.enableWebFallbackCreative && config.fallbackCreatives.length > 0;
  const hasAdSenseClient = /^ca-pub-\d{10,20}$/.test(config.adSense.clientId.trim());

  const appOpenCooldown = getAppOpenCooldownRemainingSeconds(config);
  const interstitialCooldown = getInterstitialCooldownRemainingSeconds(config);
  const everyTabs = Math.max(1, config.placements.interstitialEveryTabSwitches);
  const modTabs = store.tabSwitchesSinceReset % everyTabs;
  const tabsRemaining = modTabs === 0 && store.tabSwitchesSinceReset > 0 ? 0 : everyTabs - modTabs;

  const buildRow = (
    format: TrackedAdFormat,
    labelBn: string,
    enabled: boolean,
    unitId: string,
    cooldownRemainingSeconds: number
  ): AdFormatDebugRow => {
    const m = store.formats[format];
    const fillRatePct = computeFillRate(m.requests, m.impressions);
    const notes: string[] = [];
    let readyState: AdFormatDebugRow['readyState'] = 'ready';
    let statusBadgeBn = 'প্রস্তুত';

    if (!config.enabled) {
      readyState = 'blocked';
      statusBadgeBn = 'বন্ধ (মাস্টার)';
      notes.push('মূল বিজ্ঞাপন সুইচ বন্ধ রয়েছে।');
    } else if (!enabled) {
      readyState = 'blocked';
      statusBadgeBn = 'প্লেসমেন্ট বন্ধ';
      notes.push('এই বিজ্ঞাপনের প্লেসমেন্ট চেকবক্স বন্ধ আছে।');
    } else if (adFreeMin > 0 && format !== 'rewarded') {
      readyState = 'blocked';
      statusBadgeBn = 'অ্যাড-ফ্রি মোড';
      notes.push(`রিওয়ার্ডেড অ্যাড-ফ্রি মোড চালু (আর ${adFreeMin} মি. বাকি)।`);
    } else if (!unitId) {
      readyState = 'blocked';
      statusBadgeBn = 'আইডি সেট নেই';
      notes.push('AdMob Unit ID খালি রয়েছে।');
    }

    if (m.lastError && /code\s*3|no\s*fill/i.test(m.lastError)) {
      if (readyState === 'ready') {
        readyState = 'no-fill';
        statusBadgeBn = 'No Fill (Code 3)';
      }
      notes.push(
        'Google AdMob থেকে Code 3 (No fill) এসেছে — নতুন/অননুমোদিত AdMob অ্যাপে বা কম ইনভেন্টরিতে লাইভ অ্যাড নাও আসতে পারে।'
      );
    } else if (m.lastError) {
      notes.push(`সর্বশেষ SDK ত্রুটি: ${m.lastError}`);
    }

    if (format === 'banner') {
      if (isNative) {
        if (nativeBannerRendered && readyState === 'ready') {
          readyState = 'serving';
          statusBadgeBn = 'চালু ✓';
        }
      } else {
        const hasAdSenseBanner =
          hasAdSenseClient && /^\d{6,16}$/.test(config.adSense.bannerSlotId.trim());
        if (!hasAdSenseBanner && !hasWebFallback) {
          readyState = 'web-only';
          statusBadgeBn = 'ওয়েব প্রিভিউ';
          notes.push('ওয়েবে AdSense বা প্রোমো ব্যানার না থাকলে কেবল Android APK-তে ব্যানার দেখাবে।');
        } else if (readyState === 'ready') {
          readyState = 'serving';
          statusBadgeBn = hasAdSenseBanner ? 'AdSense প্রস্তুত' : 'ওয়েব ব্যানার চালু';
        }
      }
    }

    if (format === 'interstitial') {
      if (isNative) {
        if (interstitialPrepared && readyState === 'ready') {
          statusBadgeBn = 'লোড ও প্রস্তুত ✓';
        } else if (!interstitialPrepared && readyState === 'ready') {
          statusBadgeBn = 'লোড অপেক্ষমাণ';
          notes.push('নেটিভ Interstitial এখনো প্রি-লোড হয়নি বা রিলোড হচ্ছে।');
        }
      } else {
        const hasAdSenseInt =
          hasAdSenseClient && /^\d{6,16}$/.test(config.adSense.interstitialSlotId.trim());
        if (!hasAdSenseInt && !hasWebFallback) {
          readyState = 'web-only';
          statusBadgeBn = 'APK প্রয়োজন';
          notes.push(
            'ওয়েব মোডে AdSense Interstitial Slot বা প্রোমো ব্যানার চালু নেই; AdMob শুধু Android APK-তে চলে।'
          );
        }
      }
      if (cooldownRemainingSeconds > 0 && readyState !== 'blocked') {
        readyState = 'cooldown';
        statusBadgeBn = `বিরতি ${cooldownRemainingSeconds} সে.`;
        notes.push(`কুলডাউন সক্রিয়: আর ${cooldownRemainingSeconds} সেকেন্ড পর আবার দেখানো যাবে।`);
      }
      notes.push(
        `ট্যাব পরিবর্তন অগ্রগতি: প্রতি ${everyTabs} ট্যাবে একবার (এখন পর্যন্ত ${store.tabSwitchesSinceReset} বার, পরবর্তী ট্রিগারে ${tabsRemaining} ট্যাব বাকি)।`
      );
    }

    if (format === 'appOpen') {
      if (cooldownRemainingSeconds > 0 && readyState !== 'blocked') {
        readyState = 'cooldown';
        statusBadgeBn = `বিরতি ${Math.ceil(cooldownRemainingSeconds / 60)} মি.`;
        notes.push(
          `App Open বিরতি: আর ${cooldownRemainingSeconds} সেকেন্ড (প্রতি ${config.placements.appOpenCooldownMinutes} মিনিটে ১ বার)।`
        );
      }
      if (isNative) {
        const hasDedicatedAppOpen = Boolean(getNoorAppOpenAdPlugin());
        if (hasDedicatedAppOpen) {
          if (appOpenPrepared && readyState === 'ready') {
            statusBadgeBn = 'প্রস্তুত ✓';
          } else if (readyState === 'ready') {
            statusBadgeBn = 'লোড অপেক্ষমাণ';
          }
          notes.push(
            'নেটিভ Google AdMob AppOpenAd প্লাগইন (NoorAppOpenAd) সক্রিয় রয়েছে — প্রকৃত App Open বিজ্ঞাপন দেখাবে।'
          );
        } else {
          notes.push(
            'বর্তমান APK-তে আলাদা AppOpenAd প্লাগইন না থাকলে Interstitial ইঞ্জিন দিয়ে App Open দেখানো হয়।'
          );
        }
      } else {
        const hasAdSenseOpen =
          hasAdSenseClient && /^\d{6,16}$/.test(config.adSense.appOpenSlotId.trim());
        if (!hasAdSenseOpen && !hasWebFallback) {
          readyState = 'web-only';
          statusBadgeBn = 'APK প্রয়োজন';
          notes.push('ওয়েব প্রিভিউতে App Open AdSense/প্রোমো সক্রিয় নয়।');
        }
      }
    }

    if (format === 'rewarded') {
      if (isNative) {
        if (rewardedPrepared && readyState === 'ready') {
          readyState = 'serving';
          statusBadgeBn = 'প্রস্তুত ✓';
        } else if (readyState === 'ready') {
          statusBadgeBn = 'লোড অপেক্ষমাণ';
          notes.push('Rewarded ভিডিও ব্যবহারকারী ড্যাশবোর্ডের বাটনে ক্লিক করলে চলে; এখনো প্রিলোড হয়নি।');
        }
      } else {
        readyState = 'web-only';
        statusBadgeBn = 'ওয়েবে অটো-রিওয়ার্ড';
        notes.push(
          'ওয়েব ব্রাউজারে Google Rewarded ভিডিও SDK চলে না — শুধু বাটনে ক্লিক করলে ১৫ মিনিট অ্যাড-ফ্রি মোড চালু হয়।'
        );
      }
    }

    return {
      format,
      labelBn,
      enabled,
      unitId,
      isTestUnitId: isOfficialTestUnitId(unitId),
      fillRatePct,
      readyState,
      statusBadgeBn,
      diagnosticNotesBn: notes,
      cooldownRemainingSeconds,
      ...m,
    };
  };

  const rows: AdFormatDebugRow[] = [
    buildRow('banner', 'Banner (ব্যানার)', config.placements.showBottomBanner, config.adMob.bannerUnitId, 0),
    buildRow(
      'interstitial',
      'Interstitial (পূর্ণ-স্ক্রিন)',
      config.placements.showInterstitial,
      config.adMob.interstitialUnitId,
      interstitialCooldown
    ),
    buildRow(
      'appOpen',
      'App Open (অ্যাপ শুরুতে)',
      config.placements.showAppOpenAd,
      config.adMob.appOpenUnitId,
      appOpenCooldown
    ),
    buildRow(
      'rewarded',
      'Rewarded (রিওয়ার্ড ভিডিও)',
      Boolean(config.adMob.rewardedUnitId),
      config.adMob.rewardedUnitId,
      0
    ),
  ];

  const totalRequests = rows.reduce((sum, r) => sum + r.requests, 0);
  const totalImpressions = rows.reduce((sum, r) => sum + r.impressions, 0);
  const totalFailures = rows.reduce((sum, r) => sum + r.failures, 0);

  const nonBannerSummaryReasonsBn: string[] = [];
  if (!config.enabled) {
    nonBannerSummaryReasonsBn.push('সম্পূর্ণ বিজ্ঞাপন সিস্টেম বন্ধ করা আছে।');
  } else {
    if (adFreeMin > 0) {
      nonBannerSummaryReasonsBn.push(
        `বর্তমানে রিওয়ার্ডেড অ্যাড-ফ্রি মোড চালু (${adFreeMin} মিনিট বাকি), তাই Interstitial ও App Open সাময়িকভাবে বন্ধ।`
      );
    }
    if (!isNative) {
      nonBannerSummaryReasonsBn.push(
        'আপনি ওয়েব ব্রাউজার প্রিভিউতে আছেন — Google AdMob-এর Interstitial/AppOpen/Rewarded বিজ্ঞাপন কেবল Android APK বিল্ডের ভেতরেই চলে।'
      );
    } else {
      const nonBannerNoFill = rows
        .slice(1)
        .some((r) => r.lastError && /code\s*3|no\s*fill/i.test(r.lastError));
      if (nonBannerNoFill) {
        nonBannerSummaryReasonsBn.push(
          'লাইভ AdMob ইউনিট থেকে "Code 3: No fill" আসছে — নতুন AdMob অ্যাকাউন্ট অনুমোদন/অ্যাপ-ads.txt বাকি থাকলে টেস্ট মোড চালু করে যাচাই করুন।'
        );
      }
      if (!interstitialPrepared && config.placements.showInterstitial) {
        nonBannerSummaryReasonsBn.push(
          'Interstitial ইউনিট এখনো প্রি-লোড হয়নি (অথবা আগের রিকোয়েস্ট ব্যর্থ হয়েছে)। নিচের "নেটিভ ইন্টারস্টিশিয়াল টেস্ট" বাটন চাপুন।'
        );
      }
      if (interstitialCooldown > 0) {
        nonBannerSummaryReasonsBn.push(
          `Interstitial কুলডাউন চলছে — আর ${interstitialCooldown} সেকেন্ড বাকি।`
        );
      }
      if (appOpenCooldown > 0) {
        nonBannerSummaryReasonsBn.push(
          `App Open কুলডাউন চলছে — প্রতি ${config.placements.appOpenCooldownMinutes} মিনিটে ১ বার দেখানো হয়।`
        );
      }
    }
  }

  return {
    startedAt: store.startedAt,
    updatedAt: store.updatedAt,
    isNative,
    initialized,
    masterEnabled: config.enabled,
    useTestIds: config.useTestIds,
    adFreeRemainingMinutes: adFreeMin,
    tabSwitchesSinceReset: store.tabSwitchesSinceReset,
    interstitialEveryTabSwitches: everyTabs,
    totalRequests,
    totalImpressions,
    totalFailures,
    overallFillRatePct: computeFillRate(totalRequests, totalImpressions),
    formats: rows,
    nonBannerSummaryReasonsBn,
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
  clearAllRetryTimers();
  resetRetryAttemptCounters();
  initialized = false;
  interstitialPrepared = false;
  appOpenPrepared = false;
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
  clearAllRetryTimers();
  resetRetryAttemptCounters();
  initialized = false;
  interstitialPrepared = false;
  appOpenPrepared = false;
  rewardedPrepared = false;
  lastNativeError = null;
  await initializePublisherAds();
  await refreshNativeBanner();
  notifyAdsConfigUpdated();
  return getEffectiveAdsConfig();
}

function stableSerializeJson(value: unknown): string {
  if (value === null || typeof value !== 'object') {
    return JSON.stringify(value);
  }
  if (Array.isArray(value)) {
    return `[${value.map((item) => stableSerializeJson(item)).join(',')}]`;
  }
  const obj = value as Record<string, unknown>;
  const sortedKeys = Object.keys(obj)
    .filter((key) => obj[key] !== undefined)
    .sort();
  return `{${sortedKeys
    .map((key) => `${JSON.stringify(key)}:${stableSerializeJson(obj[key])}`)
    .join(',')}}`;
}

export async function syncAdminAdOverridesFromServer(): Promise<void> {
  if (typeof window === 'undefined') return;
  if (!canReachAdsServerApi()) return;
  try {
    const res = await fetch(resolveAdsApiUrl('/api/ad-settings'));
    if (!res.ok) return;
    const contentType = res.headers.get('content-type') || '';
    if (!contentType.includes('application/json')) return;
    const data = (await res.json()) as {overrides?: unknown};
    if (data.overrides) {
      const sanitized = sanitizeAdminAdOverrides(data.overrides);
      if (sanitized) {
        const prevOverrides = readStoredAdminAdOverrides();
        const prevSerialized = prevOverrides ? stableSerializeJson(prevOverrides) : '';
        const nextSerialized = stableSerializeJson(sanitized);
        if (prevSerialized === nextSerialized) {
          syncWindowAdMobGlobals(getEffectiveAdsConfig());
          return;
        }
        const nextPayload = JSON.stringify({
          version: 1,
          updatedAt: Date.now(),
          settings: sanitized,
        });
        localStorage.setItem(ADMIN_AD_STORAGE_KEY, nextPayload);
        initialized = false;
        initInFlight = null;
        interstitialPrepared = false;
        appOpenPrepared = false;
        rewardedPrepared = false;
        notifyAdsConfigUpdated();
        await initializePublisherAds();
        void refreshNativeBanner();
      }
    }
  } catch {
    // Offline or standalone static/APK build without reachable backend server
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
    bannerRetryAttempts = 0;
    clearAdRetryTimer('banner');
    lastNativeError = null;
    recordAdEvent('banner', 'impression', {source: 'native'});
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
    recordAdEvent('banner', 'failure', {source: 'native', error: lastNativeError});
    scheduleAdRetry('banner');
    notifyAdsConfigUpdated();
  });

  listen('interstitialAdLoaded', () => {
    interstitialPrepared = true;
    interstitialRetryAttempts = 0;
    clearAdRetryTimer('interstitial');
    lastNativeError = null;
    window.dispatchEvent(new CustomEvent(ADS_ANALYTICS_UPDATED_EVENT));
  });

  listen('interstitialAdFailedToLoad', (data) => {
    interstitialPrepared = false;
    const code = data?.code !== undefined ? ` (Code ${String(data.code)})` : '';
    const msg =
      typeof data?.message === 'string' && data.message
        ? data.message
        : 'Interstitial failed to load';
    lastNativeError = `Interstitial${code}: ${msg}`;
    recordAdEvent('interstitial', 'failure', {source: 'native', error: lastNativeError});
    scheduleAdRetry('interstitial');
  });

  listen('onRewardedVideoAdLoaded', () => {
    rewardedPrepared = true;
    rewardedRetryAttempts = 0;
    clearAdRetryTimer('rewarded');
    lastNativeError = null;
    window.dispatchEvent(new CustomEvent(ADS_ANALYTICS_UPDATED_EVENT));
  });

  listen('onRewardedVideoAdFailedToLoad', (data) => {
    rewardedPrepared = false;
    const code = data?.code !== undefined ? ` (Code ${String(data.code)})` : '';
    const msg =
      typeof data?.message === 'string' && data.message
        ? data.message
        : 'Rewarded failed to load';
    lastNativeError = `Rewarded${code}: ${msg}`;
    recordAdEvent('rewarded', 'failure', {source: 'native', error: lastNativeError});
    scheduleAdRetry('rewarded');
  });

  listen('onRewardedVideoAdReward', () => {
    const now = Date.now();
    if (now - lastRewardedImpressionTs > 3000) {
      lastRewardedImpressionTs = now;
      recordAdEvent('rewarded', 'impression', {source: 'native'});
    }
    grantAdFreeRewardMinutes(15);
  });
}

async function prepareNativeInterstitialOnly(
  capAdMob: CapacitorAdMobPlugin,
  config: PublisherAdsConfig
): Promise<boolean> {
  if (
    !config.enabled ||
    !config.placements.showInterstitial ||
    !config.adMob.interstitialUnitId ||
    !capAdMob.prepareInterstitial
  ) {
    return false;
  }
  if (isAdFreeRewardActive() || isDeviceOffline()) return false;
  try {
    await capAdMob.prepareInterstitial({
      adId: config.adMob.interstitialUnitId,
      isTesting: config.useTestIds,
    });
    interstitialPrepared = true;
    interstitialRetryAttempts = 0;
    clearAdRetryTimer('interstitial');
    return true;
  } catch (err) {
    interstitialPrepared = false;
    lastNativeError = `Interstitial: ${formatAdError(err)}`;
    recordAdEvent('interstitial', 'failure', {source: 'native', error: lastNativeError});
    scheduleAdRetry('interstitial');
    return false;
  }
}

async function prepareNativeRewardedOnly(
  capAdMob: CapacitorAdMobPlugin,
  config: PublisherAdsConfig
): Promise<boolean> {
  if (!config.enabled || !config.adMob.rewardedUnitId || !capAdMob.prepareRewardVideoAd) {
    return false;
  }
  if (isDeviceOffline()) return false;
  try {
    await capAdMob.prepareRewardVideoAd({
      adId: config.adMob.rewardedUnitId,
      isTesting: config.useTestIds,
    });
    rewardedPrepared = true;
    rewardedRetryAttempts = 0;
    clearAdRetryTimer('rewarded');
    return true;
  } catch (err) {
    rewardedPrepared = false;
    lastNativeError = `Rewarded: ${formatAdError(err)}`;
    recordAdEvent('rewarded', 'failure', {source: 'native', error: lastNativeError});
    scheduleAdRetry('rewarded');
    return false;
  }
}

function scheduleAdRetry(format: TrackedAdFormat): void {
  if (typeof window === 'undefined' || !isNativeAdMobAvailable()) return;
  const config = getEffectiveAdsConfig();
  if (!config.enabled) return;
  if (format !== 'rewarded' && isAdFreeRewardActive()) return;
  if (isDeviceOffline()) return;

  if (format === 'banner') {
    if (
      !config.placements.showBottomBanner ||
      !config.adMob.bannerUnitId ||
      !bannerDesiredMounted ||
      nativeBannerRendered
    ) {
      return;
    }
    if (bannerRetryTimer !== null || bannerRetryAttempts >= MAX_RETRY_ATTEMPTS_PER_CYCLE) return;
    const delayMs = getRetryDelayMs(bannerRetryAttempts);
    bannerRetryAttempts += 1;
    bannerRetryTimer = window.setTimeout(() => {
      bannerRetryTimer = null;
      if (isDeviceOffline()) return;
      const latest = getEffectiveAdsConfig();
      if (
        !latest.enabled ||
        !latest.placements.showBottomBanner ||
        !latest.adMob.bannerUnitId ||
        isAdFreeRewardActive()
      ) {
        return;
      }
      if (!nativeBannerRendered && bannerDesiredMounted) {
        void mountNativeBannerIfSupported();
      }
    }, delayMs);
    return;
  }

  if (format === 'interstitial') {
    if (
      !config.placements.showInterstitial ||
      !config.adMob.interstitialUnitId ||
      interstitialPrepared
    ) {
      return;
    }
    if (interstitialRetryTimer !== null || interstitialRetryAttempts >= MAX_RETRY_ATTEMPTS_PER_CYCLE) {
      return;
    }
    const delayMs = getRetryDelayMs(interstitialRetryAttempts);
    interstitialRetryAttempts += 1;
    interstitialRetryTimer = window.setTimeout(() => {
      interstitialRetryTimer = null;
      if (isDeviceOffline()) return;
      const capAdMob = getCapacitorAdMob();
      const latest = getEffectiveAdsConfig();
      if (capAdMob && !interstitialPrepared) {
        void prepareNativeInterstitialOnly(capAdMob, latest);
      }
    }, delayMs);
    return;
  }

  if (format === 'appOpen') {
    if (!config.placements.showAppOpenAd || !config.adMob.appOpenUnitId || appOpenPrepared) return;
    if (appOpenRetryTimer !== null || appOpenRetryAttempts >= MAX_RETRY_ATTEMPTS_PER_CYCLE) return;
    const delayMs = getRetryDelayMs(appOpenRetryAttempts);
    appOpenRetryAttempts += 1;
    appOpenRetryTimer = window.setTimeout(() => {
      appOpenRetryTimer = null;
      if (isDeviceOffline()) return;
      if (!appOpenPrepared) {
        void prepareNativeAppOpenAd();
      }
    }, delayMs);
    return;
  }

  if (format === 'rewarded') {
    if (!config.adMob.rewardedUnitId || rewardedPrepared) return;
    if (rewardedRetryTimer !== null || rewardedRetryAttempts >= MAX_RETRY_ATTEMPTS_PER_CYCLE) return;
    const delayMs = getRetryDelayMs(rewardedRetryAttempts);
    rewardedRetryAttempts += 1;
    rewardedRetryTimer = window.setTimeout(() => {
      rewardedRetryTimer = null;
      if (isDeviceOffline()) return;
      const capAdMob = getCapacitorAdMob();
      const latest = getEffectiveAdsConfig();
      if (capAdMob && !rewardedPrepared) {
        void prepareNativeRewardedOnly(capAdMob, latest);
      }
    }, delayMs);
  }
}

export async function recoverPendingNativeAds(): Promise<void> {
  if (typeof window === 'undefined' || !isNativeAdMobAvailable()) return;
  if (isDeviceOffline()) return;
  const config = getEffectiveAdsConfig();
  if (!config.enabled) return;

  if (!initialized) {
    await initializePublisherAds();
  }
  if (!consentDiagnostics.canRequestAds && !config.useTestIds) return;

  const capAdMob = getCapacitorAdMob();
  const tasks: Array<Promise<unknown>> = [];
  if (!isAdFreeRewardActive()) {
    if (config.placements.showBottomBanner && !nativeBannerRendered) {
      tasks.push(mountNativeBannerIfSupported());
    }
    if (capAdMob && config.placements.showInterstitial && !interstitialPrepared) {
      tasks.push(prepareNativeInterstitialOnly(capAdMob, config));
    }
    if (config.placements.showAppOpenAd && !appOpenPrepared) {
      tasks.push(prepareNativeAppOpenAd());
    }
  }
  if (capAdMob && config.adMob.rewardedUnitId && !rewardedPrepared) {
    tasks.push(prepareNativeRewardedOnly(capAdMob, config));
  }
  if (tasks.length > 0) {
    await Promise.allSettled(tasks);
  }
}

function attachNetworkRecoveryListeners(): void {
  if (networkRecoveryListenersAttached || typeof window === 'undefined') return;
  networkRecoveryListenersAttached = true;

  const handleOnline = () => {
    resetRetryAttemptCounters();
    clearAllRetryTimers();
    onlineRecoveryTimer = window.setTimeout(() => {
      onlineRecoveryTimer = null;
      void recoverPendingNativeAds();
    }, 1200);
  };

  const handleVisibility = () => {
    if (document.hidden || isDeviceOffline()) return;
    const now = Date.now();
    if (now - lastVisibilityRecoveryTs < 15_000) return;
    lastVisibilityRecoveryTs = now;
    void recoverPendingNativeAds();
  };

  window.addEventListener('online', handleOnline);
  document.addEventListener('visibilitychange', handleVisibility);
}

function loadAppOpenDeduped(adId: string): Promise<boolean> {
  const cleanAdId = adId.trim();
  if (!cleanAdId) return Promise.resolve(false);
  if (appOpenLoadInFlight) return appOpenLoadInFlight;

  const appOpenPlugin = getNoorAppOpenAdPlugin();
  if (!appOpenPlugin?.loadAppOpen) return Promise.resolve(false);

  appOpenLoadInFlight = (async () => {
    try {
      const loadedCheck = await appOpenPlugin.isAppOpenLoaded?.().catch(() => ({value: false}));
      if (loadedCheck?.value) {
        appOpenPrepared = true;
        appOpenRetryAttempts = 0;
        clearAdRetryTimer('appOpen');
        window.dispatchEvent(new CustomEvent(ADS_ANALYTICS_UPDATED_EVENT));
        return true;
      }
      if (isDeviceOffline()) {
        appOpenPrepared = false;
        return false;
      }
      await appOpenPlugin.loadAppOpen!({adId: cleanAdId});
      appOpenPrepared = true;
      appOpenRetryAttempts = 0;
      clearAdRetryTimer('appOpen');
      window.dispatchEvent(new CustomEvent(ADS_ANALYTICS_UPDATED_EVENT));
      return true;
    } catch (err) {
      appOpenPrepared = false;
      lastNativeError = `AppOpen: ${formatAdError(err)}`;
      recordAdEvent('appOpen', 'failure', {source: 'native', error: lastNativeError});
      scheduleAdRetry('appOpen');
      return false;
    } finally {
      appOpenLoadInFlight = null;
    }
  })();

  return appOpenLoadInFlight;
}

export async function prepareNativeAppOpenAd(): Promise<boolean> {
  const config = getEffectiveAdsConfig();
  if (
    !config.enabled ||
    !config.placements.showAppOpenAd ||
    !config.adMob.appOpenUnitId ||
    isAdFreeRewardActive() ||
    (!config.useTestIds && consentDiagnostics.checked && !consentDiagnostics.canRequestAds)
  ) {
    return false;
  }
  return loadAppOpenDeduped(config.adMob.appOpenUnitId);
}

export async function initializePublisherAds(): Promise<void> {
  const config = getEffectiveAdsConfig();
  if (typeof window === 'undefined') return;

  scheduleAdFreeExpiryRefresh();
  attachNetworkRecoveryListeners();
  syncWindowAdMobGlobals(config);
  if (!config.enabled) return;
  if (initialized) return;
  if (initInFlight) return initInFlight;

  initInFlight = (async () => {
    const canRequestAds = await ensureNativeAdConsentBeforeInit();
    if (!canRequestAds && !config.useTestIds) {
      lastNativeError =
        consentDiagnostics.lastError ||
        'Google UMP Consent সম্মতি না থাকায় বিজ্ঞাপন অনুরোধ স্থগিত রয়েছে।';
      notifyAdsConfigUpdated();
      return;
    }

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
        scheduleAdRetry('banner');
        scheduleAdRetry('interstitial');
        scheduleAdRetry('appOpen');
        scheduleAdRetry('rewarded');
        return;
      }

      // Preload all 4 ad formats simultaneously right on app launch
      void Promise.allSettled([
        config.placements.appOpenOnColdStart ? prepareNativeAppOpenAd() : Promise.resolve(false),
        prepareNativeInterstitialOnly(capAdMob, config),
        prepareNativeRewardedOnly(capAdMob, config),
        mountNativeBannerIfSupported(),
      ]);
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
  })().finally(() => {
    initInFlight = null;
  });

  return initInFlight;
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
    bannerDesiredMounted = false;
    clearAdRetryTimer('banner');
    try {
      await (capAdMob?.removeBanner?.() ?? capAdMob?.hideBanner?.());
      androidBridge?.hideBanner?.();
    } catch {
      // ignore
    }
    nativeBannerRendered = false;
    nativeBannerHiddenForModal = false;
    notifyAdsConfigUpdated();
    return false;
  }

  const mounted = await mountNativeBannerIfSupported();
  notifyAdsConfigUpdated();
  return mounted;
}

export async function mountNativeBannerIfSupported(): Promise<boolean> {
  const config = getEffectiveAdsConfig();
  if (
    !config.enabled ||
    !config.placements.showBottomBanner ||
    !config.adMob.bannerUnitId ||
    isAdFreeRewardActive()
  ) {
    bannerDesiredMounted = false;
    clearAdRetryTimer('banner');
    return false;
  }

  bannerDesiredMounted = true;
  attachNetworkRecoveryListeners();

  if (isDeviceOffline()) {
    return false;
  }

  if (bannerMountInFlight) {
    return bannerMountInFlight;
  }

  bannerMountInFlight = (async () => {
    if (!initialized) {
      await initializePublisherAds();
    }
    if (!consentDiagnostics.canRequestAds && !config.useTestIds) {
      return false;
    }

    const capAdMob = getCapacitorAdMob();
    if (capAdMob?.showBanner) {
      recordAdEvent('banner', 'request', {source: 'native'});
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
        bannerRetryAttempts = 0;
        clearAdRetryTimer('banner');
        lastNativeError = null;
        if (modalSuppressionCount > 0) {
          await capAdMob.hideBanner?.()?.catch?.(() => {});
          nativeBannerHiddenForModal = true;
        } else {
          nativeBannerHiddenForModal = false;
        }
        notifyAdsConfigUpdated();
        return true;
      } catch (err) {
        nativeBannerRendered = false;
        lastNativeError = `Banner: ${formatAdError(err)}`;
        recordAdEvent('banner', 'failure', {source: 'native', error: lastNativeError});
        scheduleAdRetry('banner');
        return false;
      }
    }

    const androidBridge = getAndroidBridge();
    if (androidBridge?.showBanner) {
      recordAdEvent('banner', 'request', {source: 'native'});
      try {
        androidBridge.showBanner(config.adMob.bannerUnitId);
        nativeBannerRendered = true;
        bannerRetryAttempts = 0;
        clearAdRetryTimer('banner');
        lastNativeError = null;
        recordAdEvent('banner', 'impression', {source: 'native'});
        notifyAdsConfigUpdated();
        return true;
      } catch (err) {
        nativeBannerRendered = false;
        lastNativeError = `BridgeBanner: ${formatAdError(err)}`;
        recordAdEvent('banner', 'failure', {source: 'native', error: lastNativeError});
        scheduleAdRetry('banner');
        return false;
      }
    }

    return false;
  })().finally(() => {
    bannerMountInFlight = null;
  });

  return bannerMountInFlight;
}

export function isNativeFullscreenAdActiveOrRecent(): boolean {
  return nativeFullscreenAdDepth > 0 || Date.now() - lastNativeFullscreenAdEndedAt < 2000;
}

async function runWithNativeFullscreenAd<T>(fn: () => Promise<T>): Promise<T> {
  nativeFullscreenAdDepth += 1;
  await setNativeBannerSuppressedForModal(true);
  try {
    return await fn();
  } finally {
    nativeFullscreenAdDepth = Math.max(0, nativeFullscreenAdDepth - 1);
    lastNativeFullscreenAdEndedAt = Date.now();
    await setNativeBannerSuppressedForModal(false);
  }
}

export function canShowAppOpenAd(): boolean {
  const config = getEffectiveAdsConfig();
  if (!config.enabled || !config.placements.showAppOpenAd || isAdFreeRewardActive()) {
    return false;
  }
  return getAppOpenCooldownRemainingSeconds(config) === 0;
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
  if (!initialized) {
    await initializePublisherAds();
  }
  const config = getEffectiveAdsConfig();
  if (!consentDiagnostics.canRequestAds && !config.useTestIds) return;

  const androidBridge = getAndroidBridge();
  if (androidBridge?.showAppOpenAd) {
    recordAdEvent('appOpen', 'request', {source: 'native'});
    try {
      const handled = androidBridge.showAppOpenAd(config.adMob.appOpenUnitId);
      if (handled !== false) {
        markAppOpenAdShown();
        recordAdEvent('appOpen', 'impression', {source: 'native'});
        return;
      }
    } catch (err) {
      recordAdEvent('appOpen', 'failure', {
        source: 'native',
        error: `AppOpenBridge: ${formatAdError(err)}`,
      });
    }
  }

  const appOpenPlugin = getNoorAppOpenAdPlugin();
  const hasNativeAppOpenPlugin = Boolean(
    appOpenPlugin?.loadAppOpen && appOpenPlugin?.showAppOpen && config.adMob.appOpenUnitId
  );
  if (hasNativeAppOpenPlugin && appOpenPlugin?.showAppOpen) {
    recordAdEvent('appOpen', 'request', {source: 'native'});
    try {
      const loadedCheck = await appOpenPlugin.isAppOpenLoaded?.().catch(() => ({value: false}));
      let readyToShow = Boolean(loadedCheck?.value);
      if (!readyToShow) {
        const loadPromise = loadAppOpenDeduped(config.adMob.appOpenUnitId);
        readyToShow = await Promise.race([
          loadPromise,
          new Promise<boolean>((resolve) => {
            window.setTimeout(() => resolve(false), APP_OPEN_COLD_START_WAIT_MS);
          }),
        ]);
      }
      if (!readyToShow) {
        // Timed out waiting or failed cleanly: keep background load warm for resume without triggering Interstitial
        return;
      }
      await runWithNativeFullscreenAd(() => appOpenPlugin.showAppOpen!());
      appOpenPrepared = false;
      appOpenRetryAttempts = 0;
      clearAdRetryTimer('appOpen');
      markAppOpenAdShown();
      recordAdEvent('appOpen', 'impression', {source: 'native'});
      void prepareNativeAppOpenAd();
      return;
    } catch (err) {
      appOpenPrepared = false;
      lastNativeError = `AppOpen: ${formatAdError(err)}`;
      recordAdEvent('appOpen', 'failure', {source: 'native', error: lastNativeError});
      scheduleAdRetry('appOpen');
      return;
    }
  }

  const capAdMob = getCapacitorAdMob();
  if (!hasNativeAppOpenPlugin && capAdMob?.showInterstitial && config.adMob.interstitialUnitId) {
    recordAdEvent('appOpen', 'request', {source: 'native'});
    try {
      if (!interstitialPrepared && capAdMob.prepareInterstitial) {
        await capAdMob.prepareInterstitial({
          adId: config.adMob.interstitialUnitId,
          isTesting: config.useTestIds,
        });
        interstitialPrepared = true;
      }
      await runWithNativeFullscreenAd(() => capAdMob.showInterstitial!());
      interstitialPrepared = false;
      markAppOpenAdShown();
      recordAdEvent('appOpen', 'impression', {source: 'native'});
      void capAdMob
        .prepareInterstitial?.({
          adId: config.adMob.interstitialUnitId,
          isTesting: config.useTestIds,
        })
        .then(() => {
          interstitialPrepared = true;
        })
        .catch(() => {
          scheduleAdRetry('interstitial');
        });
      return;
    } catch (err) {
      interstitialPrepared = false;
      lastNativeError = `AppOpen: ${formatAdError(err)}`;
      recordAdEvent('appOpen', 'failure', {source: 'native', error: lastNativeError});
      scheduleAdRetry('interstitial');
    }
  }

  if (!isNativeAdMobAvailable()) {
    markAppOpenAdShown();
    onWebFallback();
  }
}

export async function testNativeAppOpenNow(): Promise<{ok: boolean; message: string}> {
  const config = getEffectiveAdsConfig();
  if (!config.adMob.appOpenUnitId) {
    return {ok: false, message: 'App Open Unit ID সেট করা নেই।'};
  }
  const appOpenPlugin = getNoorAppOpenAdPlugin();
  if (!appOpenPlugin?.loadAppOpen || !appOpenPlugin?.showAppOpen) {
    return {
      ok: false,
      message: 'নতুন APK বিল্ডে NoorAppOpenAd নেটিভ প্লাগইন যুক্ত হলে আসল App Open অ্যাড টেস্ট করা যাবে।',
    };
  }
  recordAdEvent('appOpen', 'request', {source: 'native'});
  try {
    if (!initialized) {
      await initializePublisherAds();
    }
    if (!consentDiagnostics.canRequestAds && !config.useTestIds) {
      return {
        ok: false,
        message: 'Google UMP Consent সম্মতি না থাকায় App Open বিজ্ঞাপন স্থগিত আছে। গোপনীয়তা পাতা থেকে প্রাইভেসি পছন্দ অনুমোদন করুন।',
      };
    }
    const ready = await loadAppOpenDeduped(config.adMob.appOpenUnitId);
    if (!ready) {
      return {
        ok: false,
        message: lastNativeError || 'App Open বিজ্ঞাপন লোড হয়নি। ইন্টারনেট যাচাই করে আবার চেষ্টা করুন।',
      };
    }
    await runWithNativeFullscreenAd(() => appOpenPlugin.showAppOpen!());
    appOpenPrepared = false;
    lastNativeError = null;
    recordAdEvent('appOpen', 'impression', {source: 'native'});
    void prepareNativeAppOpenAd();
    return {ok: true, message: 'নেটিভ Google App Open বিজ্ঞাপন দেখানো হয়েছে।'};
  } catch (err) {
    appOpenPrepared = false;
    const msg = formatAdError(err);
    lastNativeError = `TestAppOpen: ${msg}`;
    recordAdEvent('appOpen', 'failure', {source: 'native', error: lastNativeError});
    return {ok: false, message: msg};
  }
}

export function canShowInterstitialAd(minCooldownSeconds?: number): boolean {
  const config = getEffectiveAdsConfig();
  if (!config.enabled || !config.placements.showInterstitial || isAdFreeRewardActive()) {
    return false;
  }
  return getInterstitialCooldownRemainingSeconds(config, minCooldownSeconds) === 0;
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
  if (!config.adMob.interstitialUnitId) {
    return {ok: false, message: 'Interstitial Unit ID সেট করা নেই।'};
  }
  const capAdMob = getCapacitorAdMob();
  if (!capAdMob) {
    return {ok: false, message: 'নেটিভ AdMob প্লাগইন পাওয়া যায়নি।'};
  }
  recordAdEvent('interstitial', 'request', {source: 'native'});
  try {
    if (!initialized) {
      await initializePublisherAds();
    }
    if (!consentDiagnostics.canRequestAds && !config.useTestIds) {
      return {
        ok: false,
        message: 'Google UMP Consent সম্মতি না থাকায় Interstitial বিজ্ঞাপন স্থগিত আছে। গোপনীয়তা পাতা থেকে প্রাইভেসি পছন্দ অনুমোদন করুন।',
      };
    }
    if (!interstitialPrepared && capAdMob.prepareInterstitial) {
      await capAdMob.prepareInterstitial({
        adId: config.adMob.interstitialUnitId,
        isTesting: config.useTestIds,
      });
      interstitialPrepared = true;
    }
    if (capAdMob.showInterstitial) {
      await runWithNativeFullscreenAd(() => capAdMob.showInterstitial!());
      interstitialPrepared = false;
      recordAdEvent('interstitial', 'impression', {source: 'native'});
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
    recordAdEvent('interstitial', 'failure', {
      source: 'native',
      error: 'Interstitial method unavailable',
    });
    return {ok: false, message: 'Interstitial মেথড অনুপলব্ধ।'};
  } catch (err) {
    const msg = formatAdError(err);
    lastNativeError = `TestInterstitial: ${msg}`;
    recordAdEvent('interstitial', 'failure', {source: 'native', error: lastNativeError});
    return {ok: false, message: msg};
  }
}

export async function triggerRewardedAd(
  rewardMinutes = 15
): Promise<{ok: boolean; message: string}> {
  const config = getEffectiveAdsConfig();
  if (!config.enabled) {
    return {ok: false, message: 'বিজ্ঞাপন সিস্টেম বন্ধ আছে।'};
  }

  const safeMinutes = Math.max(5, Math.min(60, Math.round(rewardMinutes)));
  const capAdMob = getCapacitorAdMob();
  if (
    !capAdMob?.showRewardVideoAd ||
    !capAdMob?.prepareRewardVideoAd ||
    !config.adMob.rewardedUnitId
  ) {
    recordAdEvent('rewarded', 'request', {source: 'fallback'});
    recordAdEvent('rewarded', 'impression', {source: 'fallback'});
    grantAdFreeRewardMinutes(safeMinutes);
    return {
      ok: true,
      message: `জাযাকাল্লাহু খাইরান! ${safeMinutes} মিনিটের অ্যাড-ফ্রি রিডিং মোড চালু হয়েছে।`,
    };
  }

  recordAdEvent('rewarded', 'request', {source: 'native'});
  try {
    if (!initialized) {
      await initializePublisherAds();
    }
    if (!consentDiagnostics.canRequestAds && !config.useTestIds) {
      return {
        ok: false,
        message: 'বিজ্ঞাপন প্রাইভেসি সম্মতি (UMP Consent) না থাকায় রিওয়ার্ডেড ভিডিও দেখানো যাচ্ছে না। গোপনীয়তা নীতিমালা থেকে প্রাইভেসি পছন্দ অনুমোদন করুন।',
      };
    }
    if (!rewardedPrepared) {
      await capAdMob.prepareRewardVideoAd({
        adId: config.adMob.rewardedUnitId,
        isTesting: config.useTestIds,
      });
      rewardedPrepared = true;
    }
    await runWithNativeFullscreenAd(() => capAdMob.showRewardVideoAd!());
    rewardedPrepared = false;
    const now = Date.now();
    if (now - lastRewardedImpressionTs > 3000) {
      lastRewardedImpressionTs = now;
      recordAdEvent('rewarded', 'impression', {source: 'native'});
    }
    grantAdFreeRewardMinutes(safeMinutes);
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
      message: `জাযাকাল্লাহু খাইরান! ${safeMinutes} মিনিটের অ্যাড-ফ্রি রিডিং মোড চালু হয়েছে।`,
    };
  } catch (err) {
    rewardedPrepared = false;
    const msg = formatAdError(err);
    lastNativeError = `Rewarded: ${msg}`;
    recordAdEvent('rewarded', 'failure', {source: 'native', error: lastNativeError});
    return {ok: false, message: msg};
  }
}

export async function testNativeRewardedNow(): Promise<{ok: boolean; message: string}> {
  const config = getEffectiveAdsConfig();
  if (!config.adMob.rewardedUnitId) {
    return {ok: false, message: 'Rewarded Unit ID সেট করা নেই।'};
  }
  const capAdMob = getCapacitorAdMob();
  if (!capAdMob?.prepareRewardVideoAd || !capAdMob?.showRewardVideoAd) {
    return {ok: false, message: 'নেটিভ Rewarded Ad প্লাগইন পাওয়া যায়নি।'};
  }
  recordAdEvent('rewarded', 'request', {source: 'native'});
  try {
    if (!initialized) {
      await initializePublisherAds();
    }
    if (!consentDiagnostics.canRequestAds && !config.useTestIds) {
      return {
        ok: false,
        message: 'Google UMP Consent সম্মতি না থাকায় Rewarded ভিডিও স্থগিত আছে। গোপনীয়তা পাতা থেকে প্রাইভেসি পছন্দ অনুমোদন করুন।',
      };
    }
    if (!rewardedPrepared) {
      await capAdMob.prepareRewardVideoAd({
        adId: config.adMob.rewardedUnitId,
        isTesting: config.useTestIds,
      });
      rewardedPrepared = true;
    }
    await runWithNativeFullscreenAd(() => capAdMob.showRewardVideoAd!());
    rewardedPrepared = false;
    const now = Date.now();
    if (now - lastRewardedImpressionTs > 3000) {
      lastRewardedImpressionTs = now;
      recordAdEvent('rewarded', 'impression', {source: 'native'});
    }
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
    recordAdEvent('rewarded', 'failure', {source: 'native', error: lastNativeError});
    return {ok: false, message: msg};
  }
}

export async function triggerInterstitialAd(
  onWebFallback: () => void,
  options?: {minCooldownSeconds?: number}
): Promise<void> {
  if (!canShowInterstitialAd(options?.minCooldownSeconds)) return;
  const config = getEffectiveAdsConfig();

  const capAdMob = getCapacitorAdMob();
  if (capAdMob?.showInterstitial && config.adMob.interstitialUnitId) {
    if (!initialized) {
      await initializePublisherAds();
    }
    if (!consentDiagnostics.canRequestAds && !config.useTestIds) {
      return;
    }
    recordAdEvent('interstitial', 'request', {source: 'native'});
    try {
      if (!interstitialPrepared && capAdMob.prepareInterstitial) {
        await capAdMob.prepareInterstitial({
          adId: config.adMob.interstitialUnitId,
          isTesting: config.useTestIds,
        });
        interstitialPrepared = true;
      }
      await runWithNativeFullscreenAd(() => capAdMob.showInterstitial!());
      interstitialPrepared = false;
      markInterstitialAdShown();
      recordAdEvent('interstitial', 'impression', {source: 'native'});
      if (capAdMob.prepareInterstitial) {
        void capAdMob
          .prepareInterstitial({
            adId: config.adMob.interstitialUnitId,
            isTesting: config.useTestIds,
          })
          .then(() => {
            interstitialPrepared = true;
            interstitialRetryAttempts = 0;
            clearAdRetryTimer('interstitial');
          })
          .catch(() => {
            scheduleAdRetry('interstitial');
          });
      }
      return;
    } catch (err) {
      interstitialPrepared = false;
      lastNativeError = `InterstitialShow: ${formatAdError(err)}`;
      recordAdEvent('interstitial', 'failure', {source: 'native', error: lastNativeError});
      scheduleAdRetry('interstitial');
    }
  }

  const androidBridge = getAndroidBridge();
  if (androidBridge?.showInterstitial) {
    if (!initialized) {
      await initializePublisherAds();
    }
    if (!consentDiagnostics.canRequestAds && !config.useTestIds) {
      return;
    }
    recordAdEvent('interstitial', 'request', {source: 'native'});
    try {
      const handled = androidBridge.showInterstitial(config.adMob.interstitialUnitId);
      if (handled !== false) {
        markInterstitialAdShown();
        recordAdEvent('interstitial', 'impression', {source: 'native'});
        return;
      }
    } catch (err) {
      recordAdEvent('interstitial', 'failure', {
        source: 'native',
        error: `BridgeInterstitial: ${formatAdError(err)}`,
      });
    }
  }

  if (!isNativeAdMobAvailable()) {
    markInterstitialAdShown();
    onWebFallback();
  }
}
