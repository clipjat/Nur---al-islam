export type PublisherAdNetwork = 'admob' | 'adsense' | 'custom';

export interface PublisherAdCreative {
  id: string;
  sponsorName: string;
  headline: string;
  description: string;
  ctaLabel: string;
  targetUrl: string;
  bannerImageUrl?: string;
}

export interface PublisherAdsConfig {
  /** সম্পূর্ণ বিজ্ঞাপন সিস্টেম চালু বা বন্ধ রাখতে */
  enabled: boolean;
  /** true থাকলে ডেভেলপমেন্ট/টেস্টিংয়ের জন্য Google AdMob Official Test Unit ID ব্যবহৃত হবে */
  useTestIds: boolean;
  /** প্রাইমারি বিজ্ঞাপন মোড: Play Store অ্যাপের জন্য 'admob', ওয়েবসাইটের জন্য 'adsense' */
  primaryNetwork: PublisherAdNetwork;
  /** ওয়েব ব্রাউজারে AdMob/AdSense লোড না হলে পাবলিশার ব্যানার কার্ড দেখাবে কিনা */
  enableWebFallbackCreative: boolean;

  adMob: {
    appId: string;
    bannerUnitId: string;
    interstitialUnitId: string;
    appOpenUnitId: string;
    rewardedUnitId: string;
  };

  adSense: {
    clientId: string;
    bannerSlotId: string;
    sidebarSlotId: string;
    inlineSlotId: string;
    interstitialSlotId: string;
    appOpenSlotId: string;
  };

  placements: {
    showAppOpenAd: boolean;
    appOpenOnColdStart: boolean;
    appOpenOnResumeSeconds: number;
    appOpenCooldownMinutes: number;
    appOpenCloseDelaySeconds: number;

    showBottomBanner: boolean;
    showDashboardInlineBanner: boolean;
    showSidebarBanner: boolean;

    showInterstitial: boolean;
    interstitialEveryTabSwitches: number;
    interstitialCooldownSeconds: number;
    interstitialCloseDelaySeconds: number;
  };

  fallbackCreatives: PublisherAdCreative[];
}

export interface AdminAdOverrides {
  enabled?: boolean;
  useTestIds?: boolean;
  enableWebFallbackCreative?: boolean;
  adMob?: {
    appId?: string;
    bannerUnitId?: string;
    interstitialUnitId?: string;
    appOpenUnitId?: string;
    rewardedUnitId?: string;
  };
  adSense?: {
    clientId?: string;
    bannerSlotId?: string;
    sidebarSlotId?: string;
    inlineSlotId?: string;
    interstitialSlotId?: string;
    appOpenSlotId?: string;
  };
  placements?: {
    showAppOpenAd?: boolean;
    showBottomBanner?: boolean;
    showDashboardInlineBanner?: boolean;
    showSidebarBanner?: boolean;
    showInterstitial?: boolean;
    interstitialEveryTabSwitches?: number;
    interstitialCooldownSeconds?: number;
  };
  fallbackCreative?: {
    sponsorName?: string;
    headline?: string;
    description?: string;
    ctaLabel?: string;
    targetUrl?: string;
    bannerImageUrl?: string;
  };
}

export const ADMIN_AD_STORAGE_KEY = 'noor_admin_ad_settings_v1';

/**
 * Google AdMob Official Android Test Unit IDs
 */
export const GOOGLE_ADMOB_TEST_IDS = {
  appId: 'ca-app-pub-3940256099942544~3347511713',
  bannerUnitId: 'ca-app-pub-3940256099942544/6300978111',
  interstitialUnitId: 'ca-app-pub-3940256099942544/1033173712',
  appOpenUnitId: 'ca-app-pub-3940256099942544/9257395921',
  rewardedUnitId: 'ca-app-pub-3940256099942544/5224354917',
};

const PRODUCTION_ADMOB_IDS = {
  appId: (import.meta.env.VITE_ADMOB_APP_ID || '').trim(),
  bannerUnitId: (import.meta.env.VITE_ADMOB_BANNER_ID || '').trim(),
  interstitialUnitId: (import.meta.env.VITE_ADMOB_INTERSTITIAL_ID || '').trim(),
  appOpenUnitId: (import.meta.env.VITE_ADMOB_APP_OPEN_ID || '').trim(),
  rewardedUnitId: (import.meta.env.VITE_ADMOB_REWARDED_ID || '').trim(),
};

const HAS_PROD_ADMOB = Boolean(
  PRODUCTION_ADMOB_IDS.appId &&
    (PRODUCTION_ADMOB_IDS.bannerUnitId ||
      PRODUCTION_ADMOB_IDS.interstitialUnitId ||
      PRODUCTION_ADMOB_IDS.appOpenUnitId)
);

export const PUBLISHER_ADS_CONFIG: PublisherAdsConfig = {
  enabled: true,
  useTestIds: !HAS_PROD_ADMOB,
  primaryNetwork: 'admob',
  enableWebFallbackCreative: true,

  adMob: {
    appId: HAS_PROD_ADMOB ? PRODUCTION_ADMOB_IDS.appId : GOOGLE_ADMOB_TEST_IDS.appId,
    bannerUnitId:
      PRODUCTION_ADMOB_IDS.bannerUnitId || GOOGLE_ADMOB_TEST_IDS.bannerUnitId,
    interstitialUnitId:
      PRODUCTION_ADMOB_IDS.interstitialUnitId || GOOGLE_ADMOB_TEST_IDS.interstitialUnitId,
    appOpenUnitId:
      PRODUCTION_ADMOB_IDS.appOpenUnitId || GOOGLE_ADMOB_TEST_IDS.appOpenUnitId,
    rewardedUnitId:
      PRODUCTION_ADMOB_IDS.rewardedUnitId || GOOGLE_ADMOB_TEST_IDS.rewardedUnitId,
  },

  adSense: {
    clientId: (import.meta.env.VITE_ADSENSE_CLIENT_ID || '').trim(),
    bannerSlotId: (import.meta.env.VITE_ADSENSE_BANNER_SLOT_ID || '').trim(),
    sidebarSlotId:
      (import.meta.env.VITE_ADSENSE_SIDEBAR_SLOT_ID || '').trim() ||
      (import.meta.env.VITE_ADSENSE_BANNER_SLOT_ID || '').trim() ||
      '',
    inlineSlotId:
      (import.meta.env.VITE_ADSENSE_INLINE_SLOT_ID || '').trim() ||
      (import.meta.env.VITE_ADSENSE_BANNER_SLOT_ID || '').trim() ||
      '',
    interstitialSlotId:
      (import.meta.env.VITE_ADSENSE_INTERSTITIAL_SLOT_ID || '').trim() ||
      (import.meta.env.VITE_ADSENSE_BANNER_SLOT_ID || '').trim() ||
      '',
    appOpenSlotId:
      (import.meta.env.VITE_ADSENSE_APP_OPEN_SLOT_ID || '').trim() ||
      (import.meta.env.VITE_ADSENSE_BANNER_SLOT_ID || '').trim() ||
      '',
  },

  placements: {
    showAppOpenAd: true,
    appOpenOnColdStart: true,
    appOpenOnResumeSeconds: 45,
    appOpenCooldownMinutes: 5,
    appOpenCloseDelaySeconds: 3,

    showBottomBanner: true,
    showDashboardInlineBanner: true,
    showSidebarBanner: true,

    showInterstitial: true,
    interstitialEveryTabSwitches: 2,
    interstitialCooldownSeconds: 30,
    interstitialCloseDelaySeconds: 4,
  },

  fallbackCreatives: [
    {
      id: 'noor-promo-1',
      sponsorName: 'নূর পাবলিকেশনস ও সাদাকা ফাউন্ডেশন',
      headline: 'বিশুদ্ধ বাংলা অনুবাদসহ কুরআন ও সীরাত গ্রন্থ সংগ্রহ করুন',
      description:
        'দৈনন্দিন মাসনূন দোয়া, সীরাতুন্নবী (সা.) এবং এতিম ও অসহায় শিশুদের শিক্ষা সহায়তায় অংশগ্রহণ করুন।',
      ctaLabel: 'বিস্তারিত জানুন',
      targetUrl: 'https://quran.com',
      bannerImageUrl: '/src/assets/images/quran_emerald_banner_1795730499414.jpg',
    },
  ],
};

function sanitizeAdId(value: unknown, pattern: RegExp): string | undefined {
  if (typeof value !== 'string') return undefined;
  const trimmed = value.trim();
  if (!trimmed) return '';
  return pattern.test(trimmed) ? trimmed : undefined;
}

function sanitizeSafeText(value: unknown, maxLen: number): string | undefined {
  if (typeof value !== 'string') return undefined;
  return value.trim().slice(0, maxLen);
}

function sanitizeSafeUrl(value: unknown): string | undefined {
  if (typeof value !== 'string') return undefined;
  const trimmed = value.trim();
  if (!trimmed) return '';
  if (trimmed.startsWith('https://') || trimmed.startsWith('http://')) {
    return trimmed.slice(0, 500);
  }
  return undefined;
}

function sanitizeSafeImageUrl(value: unknown): string | undefined {
  if (typeof value !== 'string') return undefined;
  const trimmed = value.trim();
  if (!trimmed) return '';
  if (
    trimmed.startsWith('https://') ||
    trimmed.startsWith('http://') ||
    trimmed.startsWith('/src/assets/') ||
    trimmed.startsWith('/assets/')
  ) {
    return trimmed.slice(0, 500);
  }
  return undefined;
}

export function sanitizeAdminAdOverrides(raw: unknown): AdminAdOverrides | null {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  const obj = raw as Record<string, unknown>;
  const cleaned: AdminAdOverrides = {};

  if (typeof obj.enabled === 'boolean') cleaned.enabled = obj.enabled;
  if (typeof obj.useTestIds === 'boolean') cleaned.useTestIds = obj.useTestIds;
  if (typeof obj.enableWebFallbackCreative === 'boolean') {
    cleaned.enableWebFallbackCreative = obj.enableWebFallbackCreative;
  }

  if (obj.adMob && typeof obj.adMob === 'object' && !Array.isArray(obj.adMob)) {
    const am = obj.adMob as Record<string, unknown>;
    const appId = sanitizeAdId(am.appId, /^ca-app-pub-\d{10,20}~\d{6,16}$/);
    const bannerUnitId = sanitizeAdId(am.bannerUnitId, /^ca-app-pub-\d{10,20}\/\d{6,16}$/);
    const interstitialUnitId = sanitizeAdId(
      am.interstitialUnitId,
      /^ca-app-pub-\d{10,20}\/\d{6,16}$/
    );
    const appOpenUnitId = sanitizeAdId(am.appOpenUnitId, /^ca-app-pub-\d{10,20}\/\d{6,16}$/);
    const rewardedUnitId = sanitizeAdId(am.rewardedUnitId, /^ca-app-pub-\d{10,20}\/\d{6,16}$/);
    cleaned.adMob = {
      ...(appId !== undefined ? {appId} : {}),
      ...(bannerUnitId !== undefined ? {bannerUnitId} : {}),
      ...(interstitialUnitId !== undefined ? {interstitialUnitId} : {}),
      ...(appOpenUnitId !== undefined ? {appOpenUnitId} : {}),
      ...(rewardedUnitId !== undefined ? {rewardedUnitId} : {}),
    };
  }

  if (obj.adSense && typeof obj.adSense === 'object' && !Array.isArray(obj.adSense)) {
    const as = obj.adSense as Record<string, unknown>;
    const clientId = sanitizeAdId(as.clientId, /^ca-pub-\d{10,20}$/);
    const bannerSlotId = sanitizeAdId(as.bannerSlotId, /^\d{6,16}$/);
    const sidebarSlotId = sanitizeAdId(as.sidebarSlotId, /^\d{6,16}$/);
    const inlineSlotId = sanitizeAdId(as.inlineSlotId, /^\d{6,16}$/);
    const interstitialSlotId = sanitizeAdId(as.interstitialSlotId, /^\d{6,16}$/);
    const appOpenSlotId = sanitizeAdId(as.appOpenSlotId, /^\d{6,16}$/);
    cleaned.adSense = {
      ...(clientId !== undefined ? {clientId} : {}),
      ...(bannerSlotId !== undefined ? {bannerSlotId} : {}),
      ...(sidebarSlotId !== undefined ? {sidebarSlotId} : {}),
      ...(inlineSlotId !== undefined ? {inlineSlotId} : {}),
      ...(interstitialSlotId !== undefined ? {interstitialSlotId} : {}),
      ...(appOpenSlotId !== undefined ? {appOpenSlotId} : {}),
    };
  }

  if (obj.placements && typeof obj.placements === 'object' && !Array.isArray(obj.placements)) {
    const pl = obj.placements as Record<string, unknown>;
    const nextPlacements: NonNullable<AdminAdOverrides['placements']> = {};
    if (typeof pl.showAppOpenAd === 'boolean') nextPlacements.showAppOpenAd = pl.showAppOpenAd;
    if (typeof pl.showBottomBanner === 'boolean') {
      nextPlacements.showBottomBanner = pl.showBottomBanner;
    }
    if (typeof pl.showDashboardInlineBanner === 'boolean') {
      nextPlacements.showDashboardInlineBanner = pl.showDashboardInlineBanner;
    }
    if (typeof pl.showSidebarBanner === 'boolean') {
      nextPlacements.showSidebarBanner = pl.showSidebarBanner;
    }
    if (typeof pl.showInterstitial === 'boolean') {
      nextPlacements.showInterstitial = pl.showInterstitial;
    }
    if (
      typeof pl.interstitialEveryTabSwitches === 'number' &&
      Number.isFinite(pl.interstitialEveryTabSwitches)
    ) {
      nextPlacements.interstitialEveryTabSwitches = Math.min(
        20,
        Math.max(1, Math.round(pl.interstitialEveryTabSwitches))
      );
    }
    if (
      typeof pl.interstitialCooldownSeconds === 'number' &&
      Number.isFinite(pl.interstitialCooldownSeconds)
    ) {
      nextPlacements.interstitialCooldownSeconds = Math.min(
        600,
        Math.max(10, Math.round(pl.interstitialCooldownSeconds))
      );
    }
    cleaned.placements = nextPlacements;
  }

  if (
    obj.fallbackCreative &&
    typeof obj.fallbackCreative === 'object' &&
    !Array.isArray(obj.fallbackCreative)
  ) {
    const fc = obj.fallbackCreative as Record<string, unknown>;
    const sponsorName = sanitizeSafeText(fc.sponsorName, 80);
    const headline = sanitizeSafeText(fc.headline, 140);
    const description = sanitizeSafeText(fc.description, 260);
    const ctaLabel = sanitizeSafeText(fc.ctaLabel, 40);
    const targetUrl = sanitizeSafeUrl(fc.targetUrl);
    const bannerImageUrl = sanitizeSafeImageUrl(fc.bannerImageUrl);
    cleaned.fallbackCreative = {
      ...(sponsorName !== undefined ? {sponsorName} : {}),
      ...(headline !== undefined ? {headline} : {}),
      ...(description !== undefined ? {description} : {}),
      ...(ctaLabel !== undefined ? {ctaLabel} : {}),
      ...(targetUrl !== undefined ? {targetUrl} : {}),
      ...(bannerImageUrl !== undefined ? {bannerImageUrl} : {}),
    };
  }

  return cleaned;
}

export function readStoredAdminAdOverrides(): AdminAdOverrides | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = localStorage.getItem(ADMIN_AD_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as {version?: number; settings?: unknown} | unknown;
    if (
      parsed &&
      typeof parsed === 'object' &&
      !Array.isArray(parsed) &&
      'settings' in parsed
    ) {
      return sanitizeAdminAdOverrides((parsed as {settings?: unknown}).settings);
    }
    return sanitizeAdminAdOverrides(parsed);
  } catch {
    return null;
  }
}

export function getEffectiveAdsConfig(): PublisherAdsConfig {
  const overrides = readStoredAdminAdOverrides();
  if (!overrides) return PUBLISHER_ADS_CONFIG;

  const useTestIds =
    typeof overrides.useTestIds === 'boolean'
      ? overrides.useTestIds
      : PUBLISHER_ADS_CONFIG.useTestIds;

  const mergedAdMob = useTestIds
    ? {...GOOGLE_ADMOB_TEST_IDS}
    : {
        appId: overrides.adMob?.appId || PUBLISHER_ADS_CONFIG.adMob.appId,
        bannerUnitId:
          overrides.adMob?.bannerUnitId || PUBLISHER_ADS_CONFIG.adMob.bannerUnitId,
        interstitialUnitId:
          overrides.adMob?.interstitialUnitId ||
          PUBLISHER_ADS_CONFIG.adMob.interstitialUnitId,
        appOpenUnitId:
          overrides.adMob?.appOpenUnitId || PUBLISHER_ADS_CONFIG.adMob.appOpenUnitId,
        rewardedUnitId:
          overrides.adMob?.rewardedUnitId || PUBLISHER_ADS_CONFIG.adMob.rewardedUnitId,
      };

  const enableWebFallbackCreative =
    typeof overrides.enableWebFallbackCreative === 'boolean'
      ? overrides.enableWebFallbackCreative
      : PUBLISHER_ADS_CONFIG.enableWebFallbackCreative;

  const baseCreative = PUBLISHER_ADS_CONFIG.fallbackCreatives[0];
  const mergedCreative: PublisherAdCreative = {
    ...baseCreative,
    ...(overrides.fallbackCreative?.sponsorName
      ? {sponsorName: overrides.fallbackCreative.sponsorName}
      : {}),
    ...(overrides.fallbackCreative?.headline
      ? {headline: overrides.fallbackCreative.headline}
      : {}),
    ...(overrides.fallbackCreative?.description
      ? {description: overrides.fallbackCreative.description}
      : {}),
    ...(overrides.fallbackCreative?.ctaLabel
      ? {ctaLabel: overrides.fallbackCreative.ctaLabel}
      : {}),
    ...(overrides.fallbackCreative?.targetUrl
      ? {targetUrl: overrides.fallbackCreative.targetUrl}
      : {}),
    ...(overrides.fallbackCreative?.bannerImageUrl !== undefined
      ? {bannerImageUrl: overrides.fallbackCreative.bannerImageUrl || undefined}
      : {}),
  };

  return {
    ...PUBLISHER_ADS_CONFIG,
    enabled:
      typeof overrides.enabled === 'boolean'
        ? overrides.enabled
        : PUBLISHER_ADS_CONFIG.enabled,
    useTestIds,
    enableWebFallbackCreative,
    adMob: mergedAdMob,
    adSense: {
      clientId: overrides.adSense?.clientId ?? PUBLISHER_ADS_CONFIG.adSense.clientId,
      bannerSlotId:
        overrides.adSense?.bannerSlotId ?? PUBLISHER_ADS_CONFIG.adSense.bannerSlotId,
      sidebarSlotId:
        overrides.adSense?.sidebarSlotId ||
        overrides.adSense?.bannerSlotId ||
        PUBLISHER_ADS_CONFIG.adSense.sidebarSlotId,
      inlineSlotId:
        overrides.adSense?.inlineSlotId ||
        overrides.adSense?.bannerSlotId ||
        PUBLISHER_ADS_CONFIG.adSense.inlineSlotId,
      interstitialSlotId:
        overrides.adSense?.interstitialSlotId ||
        overrides.adSense?.bannerSlotId ||
        PUBLISHER_ADS_CONFIG.adSense.interstitialSlotId,
      appOpenSlotId:
        overrides.adSense?.appOpenSlotId ||
        overrides.adSense?.bannerSlotId ||
        PUBLISHER_ADS_CONFIG.adSense.appOpenSlotId,
    },
    placements: {
      ...PUBLISHER_ADS_CONFIG.placements,
      ...(overrides.placements || {}),
    },
    fallbackCreatives: [mergedCreative],
  };
}

export function hasValidAdSenseConfig(clientId?: string, slotId?: string): boolean {
  if (!clientId || !slotId) return false;
  return /^ca-pub-\d{10,20}$/.test(clientId.trim()) && /^\d{6,16}$/.test(slotId.trim());
}
