import React, {useEffect, useMemo, useState} from 'react';
import {ExternalLink, Megaphone} from 'lucide-react';
import {
  PublisherAdCreative,
  PublisherAdsConfig,
  hasValidAdSenseConfig,
} from '../config/adsConfig';
import {
  ADS_ANALYTICS_UPDATED_EVENT,
  getActiveAdsConfig,
  getAdFreeRemainingSeconds,
  isAdFreeRewardActive,
  isNativeAdMobAvailable,
  recordWebAdDisplay,
  subscribeToAdsConfig,
} from '../services/adMobService';
import {toBengaliDigits} from '../utils/bengali';

interface AdBannerProps {
  variant?: 'inline' | 'sidebar' | 'bottom-sticky';
  nativeBannerTakenOver?: boolean;
}

declare global {
  interface Window {
    adsbygoogle?: Array<Record<string, unknown>>;
  }
}

function useActiveAdsConfig(): PublisherAdsConfig {
  const [config, setConfig] = useState<PublisherAdsConfig>(() => getActiveAdsConfig());
  useEffect(() => {
    setConfig(getActiveAdsConfig());
    return subscribeToAdsConfig(setConfig);
  }, []);
  return config;
}

function useAdFreeActive(): boolean {
  const [adFree, setAdFree] = useState<boolean>(() => isAdFreeRewardActive());
  useEffect(() => {
    let expiryTimer: number | undefined;
    const sync = () => {
      if (expiryTimer !== undefined) {
        window.clearTimeout(expiryTimer);
        expiryTimer = undefined;
      }
      const remainingSec = getAdFreeRemainingSeconds();
      const active = remainingSec > 0;
      setAdFree(active);
      if (active) {
        expiryTimer = window.setTimeout(
          () => setAdFree(isAdFreeRewardActive()),
          Math.min(remainingSec * 1000 + 250, 2147483000)
        );
      }
    };
    sync();
    const unsubConfig = subscribeToAdsConfig(sync);
    window.addEventListener(ADS_ANALYTICS_UPDATED_EVENT, sync);
    return () => {
      if (expiryTimer !== undefined) window.clearTimeout(expiryTimer);
      unsubConfig();
      window.removeEventListener(ADS_ANALYTICS_UPDATED_EVENT, sync);
    };
  }, []);
  return adFree;
}

function sanitizeSafeHref(url?: string): string {
  if (!url) return '#';
  const trimmed = url.trim();
  if (trimmed.startsWith('https://') || trimmed.startsWith('http://')) {
    return trimmed;
  }
  return '#';
}

function sanitizeSafeImageSrc(url?: string): string | null {
  if (!url) return null;
  const trimmed = url.trim();
  if (
    trimmed.startsWith('https://') ||
    trimmed.startsWith('http://') ||
    trimmed.startsWith('/src/') ||
    trimmed.startsWith('/assets/') ||
    trimmed.startsWith('data:image/')
  ) {
    return trimmed;
  }
  return null;
}

function pickCreative(config: PublisherAdsConfig): PublisherAdCreative | null {
  const list = config.fallbackCreatives;
  if (!list.length) return null;
  return list[0];
}

const AdSenseUnit: React.FC<{
  clientId: string;
  slotId: string;
  format: 'auto' | 'horizontal' | 'rectangle';
  compact?: boolean;
}> = ({clientId, slotId, format, compact = false}) => {
  const valid = hasValidAdSenseConfig(clientId, slotId);

  useEffect(() => {
    if (!valid) return;
    const existing = document.querySelector<HTMLScriptElement>(
      'script[data-noor-adsense="true"]'
    );
    if (!existing) {
      const script = document.createElement('script');
      script.async = true;
      script.src = `https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${encodeURIComponent(
        clientId.trim()
      )}`;
      script.crossOrigin = 'anonymous';
      script.setAttribute('data-noor-adsense', 'true');
      document.head.appendChild(script);
    }
    try {
      window.adsbygoogle = window.adsbygoogle || [];
      window.adsbygoogle.push({});
    } catch {
      // AdSense script unavailable or ad-blocker active
    }
  }, [clientId, slotId, valid]);

  if (!valid) return null;

  return (
    <div className={compact ? 'min-h-[52px] overflow-hidden' : 'min-h-[90px] overflow-hidden'}>
      <ins
        key={`${clientId}-${slotId}`}
        className="adsbygoogle block w-full"
        data-ad-client={clientId.trim()}
        data-ad-slot={slotId.trim()}
        data-ad-format={format}
        data-full-width-responsive="true"
      />
    </div>
  );
};

export const AdBanner: React.FC<AdBannerProps> = ({
  variant = 'inline',
  nativeBannerTakenOver = false,
}) => {
  const config = useActiveAdsConfig();
  const adFreeActive = useAdFreeActive();
  const creative = useMemo(() => pickCreative(config), [config]);
  const isNativeApp = isNativeAdMobAvailable();

  const slotId =
    variant === 'bottom-sticky'
      ? config.adSense.bannerSlotId
      : variant === 'sidebar'
        ? config.adSense.sidebarSlotId
        : config.adSense.inlineSlotId;

  const canRenderAdSense =
    !isNativeApp && hasValidAdSenseConfig(config.adSense.clientId, slotId);
  const placementEnabled =
    !isNativeApp &&
    config.enabled &&
    !adFreeActive &&
    (variant === 'bottom-sticky'
      ? config.placements.showBottomBanner && !nativeBannerTakenOver
      : variant === 'sidebar'
        ? config.placements.showSidebarBanner
        : config.placements.showDashboardInlineBanner);
  const willRenderWebBanner =
    placementEnabled &&
    (canRenderAdSense || (config.enableWebFallbackCreative && Boolean(creative)));

  useEffect(() => {
    if (!willRenderWebBanner) return;
    recordWebAdDisplay('banner', canRenderAdSense ? 'adsense' : 'fallback');
  }, [willRenderWebBanner, canRenderAdSense, slotId, variant]);

  if (!placementEnabled) return null;

  if (!canRenderAdSense && (!config.enableWebFallbackCreative || !creative)) {
    return null;
  }

  const safeHref = sanitizeSafeHref(creative?.targetUrl);
  const safeImage = sanitizeSafeImageSrc(creative?.bannerImageUrl);

  if (variant === 'bottom-sticky') {
    return (
      <div
        aria-label="স্পনসরড ব্যানার"
        className="rounded-xl border border-stone-200/95 dark:border-emerald-900/80 bg-white/95 dark:bg-[#101916]/95 backdrop-blur-md shadow-sm px-3 py-2 transition-colors"
      >
        {canRenderAdSense ? (
          <div className="space-y-1">
            <p className="text-[10px] text-stone-400">বিজ্ঞাপন</p>
            <AdSenseUnit
              clientId={config.adSense.clientId}
              slotId={slotId}
              format="horizontal"
              compact
            />
          </div>
        ) : (
          creative && (
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5 min-w-0">
                {safeImage ? (
                  <img
                    src={safeImage}
                    alt={creative.sponsorName}
                    className="w-10 h-10 rounded-lg object-cover border border-stone-200 dark:border-emerald-900 shrink-0"
                  />
                ) : (
                  <span className="w-8 h-8 rounded-lg bg-amber-100 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300 flex items-center justify-center shrink-0">
                    <Megaphone className="w-4 h-4" />
                  </span>
                )}
                <div className="min-w-0">
                  <p className="text-[10px] text-stone-500 dark:text-stone-400 truncate">
                    বিজ্ঞাপন · {creative.sponsorName}
                  </p>
                  <p className="text-xs font-semibold text-stone-900 dark:text-stone-100 truncate">
                    {creative.headline}
                  </p>
                </div>
              </div>

              <a
                href={safeHref}
                target="_blank"
                rel="noopener noreferrer"
                className="min-h-[34px] inline-flex items-center gap-1 px-3 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-medium whitespace-nowrap shrink-0 transition-colors"
              >
                <span>{creative.ctaLabel}</span>
                <ExternalLink className="w-3 h-3" />
              </a>
            </div>
          )
        )}
      </div>
    );
  }

  if (variant === 'sidebar') {
    return (
      <div className="rounded-xl border border-stone-200/90 dark:border-emerald-950/70 bg-stone-50/90 dark:bg-[#0F1815] p-3.5 transition-colors">
        <div className="flex items-center gap-1.5 text-[11px] text-stone-500 dark:text-stone-400 mb-2 font-medium">
          <Megaphone className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400 shrink-0" />
          <span>বিজ্ঞাপন</span>
        </div>

        {canRenderAdSense ? (
          <AdSenseUnit
            clientId={config.adSense.clientId}
            slotId={slotId}
            format="rectangle"
            compact
          />
        ) : (
          creative && (
            <>
              {safeImage && (
                <a href={safeHref} target="_blank" rel="noopener noreferrer" className="block mb-2.5">
                  <img
                    src={safeImage}
                    alt={creative.sponsorName}
                    className="w-full h-24 object-cover rounded-lg border border-stone-200 dark:border-emerald-900/60"
                  />
                </a>
              )}
              <p className="text-xs font-semibold text-stone-900 dark:text-stone-100 leading-snug mb-1">
                {creative.headline}
              </p>
              <p className="text-[11px] text-stone-600 dark:text-stone-400 leading-relaxed mb-3 line-clamp-2">
                {creative.description}
              </p>
              <a
                href={safeHref}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-1.5 w-full py-2 px-3 rounded-lg bg-emerald-700 hover:bg-emerald-800 dark:bg-emerald-600 dark:hover:bg-emerald-500 text-white text-xs font-medium transition-colors whitespace-nowrap"
              >
                <span>{creative.ctaLabel}</span>
                <ExternalLink className="w-3 h-3" />
              </a>
            </>
          )
        )}
      </div>
    );
  }

  return (
    <section
      aria-label="স্পনসরড বিজ্ঞাপন"
      className="rounded-2xl border border-stone-200/90 dark:border-emerald-950/70 bg-white dark:bg-[#121C19] p-4 sm:p-5 transition-colors space-y-3"
    >
      <div className="flex items-center gap-2 text-xs text-stone-500 dark:text-stone-400 min-w-0">
        <Megaphone className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400 shrink-0" />
        <span className="font-medium">বিজ্ঞাপন · Sponsored</span>
        {!canRenderAdSense && creative && (
          <>
            <span aria-hidden="true">·</span>
            <span className="truncate">{creative.sponsorName}</span>
          </>
        )}
      </div>

      {canRenderAdSense ? (
        <AdSenseUnit
          clientId={config.adSense.clientId}
          slotId={slotId}
          format="auto"
        />
      ) : (
        creative && (
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex flex-col sm:flex-row items-start sm:items-center gap-3.5 min-w-0">
              {safeImage && (
                <a
                  href={safeHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full sm:w-36 h-24 rounded-xl overflow-hidden border border-stone-200 dark:border-emerald-900/60 shrink-0"
                >
                  <img
                    src={safeImage}
                    alt={creative.sponsorName}
                    className="w-full h-full object-cover"
                  />
                </a>
              )}
              <div className="space-y-1 min-w-0">
                <h3 className="text-base font-semibold text-stone-900 dark:text-stone-100 text-balance">
                  {creative.headline}
                </h3>
                <p className="text-sm text-stone-600 dark:text-stone-300 leading-relaxed">
                  {creative.description}
                </p>
              </div>
            </div>

            <a
              href={safeHref}
              target="_blank"
              rel="noopener noreferrer"
              className="min-h-[44px] inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 dark:bg-emerald-600 dark:hover:bg-emerald-500 text-white text-sm font-medium transition-colors whitespace-nowrap shrink-0"
            >
              <span>{creative.ctaLabel}</span>
              <ExternalLink className="w-4 h-4" />
            </a>
          </div>
        )
      )}
    </section>
  );
};

export const InterstitialAdModal: React.FC<{
  isOpen: boolean;
  onClose: () => void;
  forcePreview?: boolean;
}> = ({isOpen, onClose, forcePreview = false}) => {
  const config = useActiveAdsConfig();
  const adFreeActive = useAdFreeActive();
  const delaySec = config.placements.interstitialCloseDelaySeconds;
  const [countdown, setCountdown] = useState(delaySec);
  const creative = useMemo(() => pickCreative(config), [config]);

  useEffect(() => {
    if (!isOpen) return;
    setCountdown(delaySec);
    const timer = window.setInterval(() => {
      setCountdown((c) => (c <= 1 ? 0 : c - 1));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [isOpen, delaySec]);

  const isNativeApp = isNativeAdMobAvailable();
  const canRenderAdSense =
    !isNativeApp &&
    hasValidAdSenseConfig(config.adSense.clientId, config.adSense.interstitialSlotId);
  const canRenderModal =
    isOpen &&
    ((config.enabled && !adFreeActive && !isNativeApp) || forcePreview) &&
    (canRenderAdSense || forcePreview || (config.enableWebFallbackCreative && Boolean(creative)));

  useEffect(() => {
    if (!canRenderModal) return;
    recordWebAdDisplay('interstitial', canRenderAdSense ? 'adsense' : 'fallback');
  }, [canRenderModal, canRenderAdSense]);

  if (!isOpen || ((!config.enabled || adFreeActive || isNativeApp) && !forcePreview)) return null;

  if (
    !canRenderAdSense &&
    !forcePreview &&
    (!config.enableWebFallbackCreative || !creative)
  ) {
    return null;
  }

  const safeHref = sanitizeSafeHref(creative?.targetUrl);
  const safeImage = sanitizeSafeImageSrc(creative?.bannerImageUrl);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4"
      role="dialog"
      aria-modal="true"
      aria-label="পূর্ণ-স্ক্রিন বিজ্ঞাপন"
    >
      <div className="w-full max-w-md rounded-3xl border border-stone-200 dark:border-emerald-900 bg-white dark:bg-[#121C19] p-5 shadow-2xl space-y-4">
        <div className="flex items-center justify-between text-xs text-stone-500 dark:text-stone-400">
          <span className="inline-flex items-center gap-1.5 font-medium">
            <Megaphone className="w-3.5 h-3.5 text-amber-600" />
            <span>বিজ্ঞাপন</span>
          </span>
          <button
            type="button"
            disabled={countdown > 0}
            onClick={onClose}
            className="min-h-[34px] px-3.5 rounded-lg bg-stone-100 dark:bg-[#0F1815] text-stone-700 dark:text-stone-200 font-semibold disabled:opacity-55 transition-opacity"
          >
            {countdown > 0 ? `বন্ধ করুন (${toBengaliDigits(countdown)})` : 'বন্ধ করুন ✕'}
          </button>
        </div>

        {canRenderAdSense ? (
          <AdSenseUnit
            clientId={config.adSense.clientId}
            slotId={config.adSense.interstitialSlotId}
            format="rectangle"
          />
        ) : (
          creative && (
            <div className="space-y-3.5">
              {safeImage && (
                <img
                  src={safeImage}
                  alt={creative.sponsorName}
                  className="w-full h-44 object-cover rounded-2xl border border-stone-200 dark:border-emerald-900/60"
                />
              )}
              <div className="space-y-1.5">
                <p className="text-xs font-medium text-emerald-700 dark:text-emerald-400">
                  {creative.sponsorName}
                </p>
                <h3 className="text-lg font-bold text-stone-900 dark:text-stone-100">
                  {creative.headline}
                </h3>
                <p className="text-sm text-stone-600 dark:text-stone-300 leading-relaxed">
                  {creative.description}
                </p>
              </div>
              <a
                href={safeHref}
                target="_blank"
                rel="noopener noreferrer"
                onClick={onClose}
                className="min-h-[44px] w-full inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-sm font-semibold transition-colors"
              >
                <span>{creative.ctaLabel}</span>
                <ExternalLink className="w-4 h-4" />
              </a>
            </div>
          )
        )}
      </div>
    </div>
  );
};

export const AppOpenAdModal: React.FC<{
  isOpen: boolean;
  onClose: () => void;
  forcePreview?: boolean;
}> = ({isOpen, onClose, forcePreview = false}) => {
  const config = useActiveAdsConfig();
  const adFreeActive = useAdFreeActive();
  const delaySec = config.placements.appOpenCloseDelaySeconds;
  const [countdown, setCountdown] = useState(delaySec);
  const creative = useMemo(() => pickCreative(config), [config]);

  useEffect(() => {
    if (!isOpen) return;
    setCountdown(delaySec);
    const timer = window.setInterval(() => {
      setCountdown((c) => (c <= 1 ? 0 : c - 1));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [isOpen, delaySec]);

  const isNativeApp = isNativeAdMobAvailable();
  const canRenderAdSense =
    !isNativeApp &&
    hasValidAdSenseConfig(config.adSense.clientId, config.adSense.appOpenSlotId);
  const canRenderModal =
    isOpen &&
    ((config.enabled && !adFreeActive && !isNativeApp) || forcePreview) &&
    (canRenderAdSense || forcePreview || (config.enableWebFallbackCreative && Boolean(creative)));

  useEffect(() => {
    if (!canRenderModal) return;
    recordWebAdDisplay('appOpen', canRenderAdSense ? 'adsense' : 'fallback');
  }, [canRenderModal, canRenderAdSense]);

  if (!isOpen || ((!config.enabled || adFreeActive || isNativeApp) && !forcePreview)) return null;

  if (
    !canRenderAdSense &&
    !forcePreview &&
    (!config.enableWebFallbackCreative || !creative)
  ) {
    return null;
  }

  const safeHref = sanitizeSafeHref(creative?.targetUrl);
  const safeImage = sanitizeSafeImageSrc(creative?.bannerImageUrl);

  return (
    <div
      className="fixed inset-0 z-50 flex flex-col justify-between bg-[#F6F7F4] dark:bg-[#0B1210] p-4 sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-label="অ্যাপ ওপেন বিজ্ঞাপন"
    >
      <div className="max-w-lg w-full mx-auto flex items-center justify-between pt-2">
        <div className="flex items-center gap-2.5">
          <img
            src="/pwa-192x192.png"
            alt="Nur - al islam"
            referrerPolicy="no-referrer"
            className="w-9 h-9 rounded-xl object-cover shadow-sm shrink-0"
          />
          <div>
            <p className="text-sm font-bold text-emerald-900 dark:text-emerald-200">
              Nur - al islam
            </p>
            <p className="text-[11px] text-stone-500 dark:text-stone-400">বিজ্ঞাপন</p>
          </div>
        </div>

        <button
          type="button"
          disabled={countdown > 0}
          onClick={onClose}
          className="min-h-[38px] px-4 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs sm:text-sm font-semibold disabled:opacity-55 transition-all"
        >
          {countdown > 0
            ? `অ্যাপে প্রবেশ (${toBengaliDigits(countdown)})`
            : 'অ্যাপে প্রবেশ করুন →'}
        </button>
      </div>

      <div className="max-w-lg w-full mx-auto my-auto rounded-3xl border border-stone-200 dark:border-emerald-900 bg-white dark:bg-[#121C19] p-5 sm:p-6 shadow-xl space-y-4">
        {canRenderAdSense ? (
          <AdSenseUnit
            clientId={config.adSense.clientId}
            slotId={config.adSense.appOpenSlotId}
            format="rectangle"
          />
        ) : (
          creative && (
            <div className="space-y-4">
              {safeImage && (
                <img
                  src={safeImage}
                  alt={creative.sponsorName}
                  className="w-full h-52 object-cover rounded-2xl border border-stone-200 dark:border-emerald-900/60"
                />
              )}
              <div className="space-y-1.5">
                <p className="text-xs font-medium text-amber-700 dark:text-amber-300">
                  স্পনসরড · {creative.sponsorName}
                </p>
                <h2 className="text-xl font-bold text-stone-900 dark:text-stone-100 leading-snug">
                  {creative.headline}
                </h2>
                <p className="text-sm text-stone-600 dark:text-stone-300 leading-relaxed">
                  {creative.description}
                </p>
              </div>
              <a
                href={safeHref}
                target="_blank"
                rel="noopener noreferrer"
                onClick={onClose}
                className="min-h-[46px] w-full inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-sm font-semibold transition-colors"
              >
                <span>{creative.ctaLabel}</span>
                <ExternalLink className="w-4 h-4" />
              </a>
            </div>
          )
        )}
      </div>

      <p className="text-center text-[11px] text-stone-400 pb-2">
        Nur - al islam চালু হচ্ছে
      </p>
    </div>
  );
};
