import React, {useEffect, useState} from 'react';
import {
  CheckCircle2,
  Eye,
  EyeOff,
  Info,
  Lock,
  LogOut,
  Megaphone,
  RotateCcw,
  Save,
  ShieldCheck,
  X,
} from 'lucide-react';
import {
  AdminAdOverrides,
  GOOGLE_ADMOB_TEST_IDS,
  hasValidAdSenseConfig,
} from '../config/adsConfig';
import {
  applyAdminAdOverrides,
  getActiveAdsConfig,
  getStoredAdminAdOverrides,
  isNativeAdMobAvailable,
  resetAdminAdOverrides,
} from '../services/adMobService';

interface AdminAdSettingsProps {
  isOpen: boolean;
  onClose: () => void;
  onPreviewAppOpen?: () => void;
  onPreviewInterstitial?: () => void;
}

interface AuthStatus {
  loading: boolean;
  configured: boolean;
  usingEnvPasscode: boolean;
}

export const AdminAdSettings: React.FC<AdminAdSettingsProps> = ({
  isOpen,
  onClose,
  onPreviewAppOpen,
  onPreviewInterstitial,
}) => {
  // Admin bearer token kept strictly in React memory (never persisted to localStorage)
  const [adminToken, setAdminToken] = useState<string | null>(null);
  const [authStatus, setAuthStatus] = useState<AuthStatus>({
    loading: true,
    configured: true,
    usingEnvPasscode: false,
  });
  const [passcode, setPasscode] = useState('');
  const [confirmPasscode, setConfirmPasscode] = useState('');
  const [showPasscode, setShowPasscode] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [submittingAuth, setSubmittingAuth] = useState(false);

  // Editable form state
  const [enabled, setEnabled] = useState(true);
  const [useTestIds, setUseTestIds] = useState(true);
  const [enableWebFallbackCreative, setEnableWebFallbackCreative] = useState(false);

  const [adMobAppId, setAdMobAppId] = useState('');
  const [adMobBannerId, setAdMobBannerId] = useState('');
  const [adMobInterstitialId, setAdMobInterstitialId] = useState('');
  const [adMobAppOpenId, setAdMobAppOpenId] = useState('');
  const [adMobRewardedId, setAdMobRewardedId] = useState('');

  const [adSenseClientId, setAdSenseClientId] = useState('');
  const [adSenseBannerSlotId, setAdSenseBannerSlotId] = useState('');
  const [adSenseSidebarSlotId, setAdSenseSidebarSlotId] = useState('');
  const [adSenseInlineSlotId, setAdSenseInlineSlotId] = useState('');
  const [adSenseInterstitialSlotId, setAdSenseInterstitialSlotId] = useState('');
  const [adSenseAppOpenSlotId, setAdSenseAppOpenSlotId] = useState('');

  const [showAppOpenAd, setShowAppOpenAd] = useState(true);
  const [showBottomBanner, setShowBottomBanner] = useState(true);
  const [showDashboardInlineBanner, setShowDashboardInlineBanner] = useState(true);
  const [showSidebarBanner, setShowSidebarBanner] = useState(true);
  const [showInterstitial, setShowInterstitial] = useState(true);
  const [interstitialEveryTabSwitches, setInterstitialEveryTabSwitches] = useState(4);
  const [interstitialCooldownSeconds, setInterstitialCooldownSeconds] = useState(75);

  // Custom fallback creative (only shown when enableWebFallbackCreative is enabled & AdSense is unset)
  const [fallbackSponsorName, setFallbackSponsorName] = useState('');
  const [fallbackHeadline, setFallbackHeadline] = useState('');
  const [fallbackDescription, setFallbackDescription] = useState('');
  const [fallbackCtaLabel, setFallbackCtaLabel] = useState('');
  const [fallbackTargetUrl, setFallbackTargetUrl] = useState('');

  const [saveMessage, setSaveMessage] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);
  const [saving, setSaving] = useState(false);

  const loadFormFromActiveConfig = () => {
    const active = getActiveAdsConfig();
    const stored = getStoredAdminAdOverrides();

    setEnabled(stored?.enabled ?? active.enabled);
    setUseTestIds(stored?.useTestIds ?? active.useTestIds);
    setEnableWebFallbackCreative(active.enableWebFallbackCreative);

    setAdMobAppId(stored?.adMob?.appId ?? (active.useTestIds ? '' : active.adMob.appId));
    setAdMobBannerId(
      stored?.adMob?.bannerUnitId ?? (active.useTestIds ? '' : active.adMob.bannerUnitId)
    );
    setAdMobInterstitialId(
      stored?.adMob?.interstitialUnitId ??
        (active.useTestIds ? '' : active.adMob.interstitialUnitId)
    );
    setAdMobAppOpenId(
      stored?.adMob?.appOpenUnitId ?? (active.useTestIds ? '' : active.adMob.appOpenUnitId)
    );
    setAdMobRewardedId(
      stored?.adMob?.rewardedUnitId ?? (active.useTestIds ? '' : active.adMob.rewardedUnitId)
    );

    setAdSenseClientId(stored?.adSense?.clientId ?? active.adSense.clientId);
    setAdSenseBannerSlotId(stored?.adSense?.bannerSlotId ?? active.adSense.bannerSlotId);
    setAdSenseSidebarSlotId(stored?.adSense?.sidebarSlotId ?? active.adSense.sidebarSlotId);
    setAdSenseInlineSlotId(stored?.adSense?.inlineSlotId ?? active.adSense.inlineSlotId);
    setAdSenseInterstitialSlotId(
      stored?.adSense?.interstitialSlotId ?? active.adSense.interstitialSlotId
    );
    setAdSenseAppOpenSlotId(stored?.adSense?.appOpenSlotId ?? active.adSense.appOpenSlotId);

    setShowAppOpenAd(active.placements.showAppOpenAd);
    setShowBottomBanner(active.placements.showBottomBanner);
    setShowDashboardInlineBanner(active.placements.showDashboardInlineBanner);
    setShowSidebarBanner(active.placements.showSidebarBanner);
    setShowInterstitial(active.placements.showInterstitial);
    setInterstitialEveryTabSwitches(active.placements.interstitialEveryTabSwitches);
    setInterstitialCooldownSeconds(active.placements.interstitialCooldownSeconds);

    const creative = active.fallbackCreatives[0];
    setFallbackSponsorName(stored?.fallbackCreative?.sponsorName ?? creative?.sponsorName ?? '');
    setFallbackHeadline(stored?.fallbackCreative?.headline ?? creative?.headline ?? '');
    setFallbackDescription(stored?.fallbackCreative?.description ?? creative?.description ?? '');
    setFallbackCtaLabel(stored?.fallbackCreative?.ctaLabel ?? creative?.ctaLabel ?? '');
    setFallbackTargetUrl(stored?.fallbackCreative?.targetUrl ?? creative?.targetUrl ?? '');
  };

  useEffect(() => {
    if (!isOpen) return;
    setAuthError(null);
    setSaveMessage(null);
    loadFormFromActiveConfig();

    let cancelled = false;
    setAuthStatus((prev) => ({...prev, loading: true}));
    fetch('/api/admin/auth/status')
      .then((res) => (res.ok ? res.json() : Promise.reject(new Error('Status failed'))))
      .then((data: {configured?: boolean; usingEnvPasscode?: boolean}) => {
        if (cancelled) return;
        setAuthStatus({
          loading: false,
          configured: Boolean(data.configured),
          usingEnvPasscode: Boolean(data.usingEnvPasscode),
        });
      })
      .catch(() => {
        if (cancelled) return;
        setAuthStatus({
          loading: false,
          configured: true,
          usingEnvPasscode: false,
        });
        setAuthError('অ্যাডমিন সার্ভারের সাথে সংযোগ পাওয়া যায়নি।');
      });

    return () => {
      cancelled = true;
    };
  }, [isOpen]);

  if (!isOpen) return null;

  const handleAdMobFieldChange = (
    setter: React.Dispatch<React.SetStateAction<string>>,
    val: string
  ) => {
    setter(val);
    const trimmed = val.trim();
    if (
      trimmed &&
      !Object.values(GOOGLE_ADMOB_TEST_IDS).includes(trimmed) &&
      trimmed.startsWith('ca-app-pub-')
    ) {
      setUseTestIds(false);
    }
  };

  const handleAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);

    if (!authStatus.configured) {
      if (passcode.trim().length < 6) {
        setAuthError('কমপক্ষে ৬ অক্ষরের অ্যাডমিন পাসওয়ার্ড দিন।');
        return;
      }
      if (passcode !== confirmPasscode) {
        setAuthError('দুটি পাসওয়ার্ড মেলেনি।');
        return;
      }
    } else if (!passcode.trim()) {
      setAuthError('অ্যাডমিন পাসওয়ার্ড লিখুন।');
      return;
    }

    setSubmittingAuth(true);
    try {
      const endpoint = authStatus.configured
        ? '/api/admin/auth/login'
        : '/api/admin/auth/claim';
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({passcode: passcode.trim()}),
      });
      const data = (await res.json()) as {
        token?: string;
        error?: string;
        needsSetup?: boolean;
      };

      if (!res.ok || !data.token) {
        if (data.needsSetup) {
          setAuthStatus((prev) => ({...prev, configured: false}));
        }
        setAuthError(data.error || 'পাসওয়ার্ড যাচাই করা যায়নি।');
        return;
      }

      setAdminToken(data.token);
      setAuthStatus((prev) => ({...prev, configured: true}));
      setPasscode('');
      setConfirmPasscode('');
      loadFormFromActiveConfig();
    } catch {
      setAuthError('সার্ভারে সংযোগ ব্যর্থ হয়েছে।');
    } finally {
      setSubmittingAuth(false);
    }
  };

  const validateAdIds = (): string | null => {
    const check = (val: string, regex: RegExp, label: string) => {
      const t = val.trim();
      if (t && !regex.test(t)) {
        return `${label} ফরম্যাট সঠিক নয়`;
      }
      return null;
    };

    const urlTrimmed = fallbackTargetUrl.trim();
    if (
      enableWebFallbackCreative &&
      urlTrimmed &&
      !urlTrimmed.startsWith('https://') &&
      !urlTrimmed.startsWith('http://')
    ) {
      return 'কাস্টম ব্যানার লিংক অবশ্যই http:// বা https:// দিয়ে শুরু হতে হবে';
    }

    return (
      check(adMobAppId, /^ca-app-pub-\d{10,20}~\d{6,16}$/, 'AdMob App ID') ||
      check(adMobBannerId, /^ca-app-pub-\d{10,20}\/\d{6,16}$/, 'AdMob Banner Unit ID') ||
      check(
        adMobInterstitialId,
        /^ca-app-pub-\d{10,20}\/\d{6,16}$/,
        'AdMob Interstitial Unit ID'
      ) ||
      check(adMobAppOpenId, /^ca-app-pub-\d{10,20}\/\d{6,16}$/, 'AdMob App Open Unit ID') ||
      check(adMobRewardedId, /^ca-app-pub-\d{10,20}\/\d{6,16}$/, 'AdMob Rewarded Unit ID') ||
      check(adSenseClientId, /^ca-pub-\d{10,20}$/, 'AdSense Publisher ID') ||
      check(adSenseBannerSlotId, /^\d{6,16}$/, 'AdSense Banner Slot ID') ||
      check(adSenseSidebarSlotId, /^\d{6,16}$/, 'AdSense Sidebar Slot ID') ||
      check(adSenseInlineSlotId, /^\d{6,16}$/, 'AdSense Inline Slot ID') ||
      check(adSenseInterstitialSlotId, /^\d{6,16}$/, 'AdSense Interstitial Slot ID') ||
      check(adSenseAppOpenSlotId, /^\d{6,16}$/, 'AdSense App Open Slot ID')
    );
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!adminToken) return;
    setSaveMessage(null);

    const validationError = validateAdIds();
    if (validationError) {
      setSaveMessage({type: 'error', text: validationError});
      return;
    }

    const overrides: AdminAdOverrides = {
      enabled,
      useTestIds,
      enableWebFallbackCreative,
      adMob: {
        appId: adMobAppId.trim(),
        bannerUnitId: adMobBannerId.trim(),
        interstitialUnitId: adMobInterstitialId.trim(),
        appOpenUnitId: adMobAppOpenId.trim(),
        rewardedUnitId: adMobRewardedId.trim(),
      },
      adSense: {
        clientId: adSenseClientId.trim(),
        bannerSlotId: adSenseBannerSlotId.trim(),
        sidebarSlotId: adSenseSidebarSlotId.trim(),
        inlineSlotId: adSenseInlineSlotId.trim(),
        interstitialSlotId: adSenseInterstitialSlotId.trim(),
        appOpenSlotId: adSenseAppOpenSlotId.trim(),
      },
      placements: {
        showAppOpenAd,
        showBottomBanner,
        showDashboardInlineBanner,
        showSidebarBanner,
        showInterstitial,
        interstitialEveryTabSwitches,
        interstitialCooldownSeconds,
      },
      fallbackCreative: {
        sponsorName: fallbackSponsorName.trim(),
        headline: fallbackHeadline.trim(),
        description: fallbackDescription.trim(),
        ctaLabel: fallbackCtaLabel.trim(),
        targetUrl: fallbackTargetUrl.trim(),
      },
    };

    setSaving(true);
    try {
      const res = await fetch('/api/admin/ad-settings', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify({overrides}),
      });
      const data = (await res.json()) as {overrides?: AdminAdOverrides; error?: string};

      if (res.status === 401) {
        setAdminToken(null);
        setAuthError(data.error || 'সেশনের মেয়াদ শেষ হয়েছে। আবার পাসওয়ার্ড দিন।');
        return;
      }
      if (!res.ok) {
        setSaveMessage({type: 'error', text: data.error || 'সংরক্ষণ করা যায়নি।'});
        return;
      }

      await applyAdminAdOverrides(data.overrides || overrides);
      setSaveMessage({
        type: 'success',
        text: 'আপনার AdMob / AdSense আইডি সফলভাবে সংরক্ষণ করা হয়েছে।',
      });
    } catch {
      setSaveMessage({type: 'error', text: 'সংরক্ষণে সমস্যা হয়েছে।'});
    } finally {
      setSaving(false);
    }
  };

  const handleResetDefaults = async () => {
    if (!adminToken) return;
    setSaving(true);
    setSaveMessage(null);
    try {
      const res = await fetch('/api/admin/ad-settings', {
        method: 'DELETE',
        headers: {Authorization: `Bearer ${adminToken}`},
      });
      if (res.status === 401) {
        setAdminToken(null);
        setAuthError('সেশনের মেয়াদ শেষ হয়েছে। আবার পাসওয়ার্ড দিন।');
        return;
      }
      await resetAdminAdOverrides();
      loadFormFromActiveConfig();
      setSaveMessage({type: 'success', text: 'ডিফল্ট কোড কনফিগারেশনে ফেরত নেওয়া হয়েছে।'});
    } catch {
      setSaveMessage({type: 'error', text: 'রিসেট করা যায়নি।'});
    } finally {
      setSaving(false);
    }
  };

  const nativeAvailable = isNativeAdMobAvailable();
  const hasProdAdMob = Boolean(
    !useTestIds && (adMobAppId.trim() || adMobBannerId.trim() || adMobInterstitialId.trim())
  );
  const hasWebAdSense = hasValidAdSenseConfig(adSenseClientId, adSenseBannerSlotId);

  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center bg-black/65 backdrop-blur-sm p-4"
      role="dialog"
      aria-modal="true"
      aria-label="অ্যাডমিন বিজ্ঞাপন কনফিগারেশন"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-3xl border border-stone-200 dark:border-emerald-900 bg-white dark:bg-[#121C19] text-stone-900 dark:text-stone-100 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="sticky top-0 z-10 flex items-center justify-between px-6 py-4 bg-white/95 dark:bg-[#121C19]/95 backdrop-blur-md border-b border-stone-100 dark:border-emerald-950/70">
          <div className="flex items-center gap-2.5">
            <ShieldCheck className="w-5 h-5 text-emerald-700 dark:text-emerald-400" />
            <div>
              <h2 className="text-base sm:text-lg font-bold">
                মালিক ও অ্যাডমিন বিজ্ঞাপন প্যানেল
              </h2>
              <p className="text-[11px] text-stone-500 dark:text-stone-400">
                AdMob ও AdSense আইডি ম্যানেজমেন্ট (শুধুমাত্র অ্যাডমিন)
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            {adminToken && (
              <button
                type="button"
                onClick={() => {
                  setAdminToken(null);
                  setSaveMessage(null);
                }}
                className="min-h-[36px] inline-flex items-center gap-1.5 px-3 rounded-xl border border-stone-200 dark:border-emerald-900 text-xs font-medium text-stone-600 dark:text-stone-300 hover:bg-stone-100 dark:hover:bg-emerald-950/50"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>লক</span>
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="min-h-[38px] min-w-[38px] flex items-center justify-center rounded-xl text-stone-500 hover:bg-stone-100 dark:hover:bg-emerald-950/50"
              aria-label="বন্ধ করুন"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {!adminToken ? (
          <form onSubmit={handleAuthSubmit} className="p-6 space-y-4">
            <div className="rounded-2xl border border-stone-200/80 dark:border-emerald-950/60 bg-stone-50 dark:bg-[#0F1815] p-5 space-y-4">
              <div className="flex items-center gap-3">
                <span className="w-10 h-10 rounded-xl bg-emerald-700/10 text-emerald-700 dark:text-emerald-400 flex items-center justify-center shrink-0">
                  <Lock className="w-5 h-5" />
                </span>
                <div>
                  <h3 className="text-sm font-bold">
                    {authStatus.loading
                      ? 'যাচাই করা হচ্ছে...'
                      : authStatus.configured
                        ? 'অ্যাডমিন পাসওয়ার্ড দিয়ে আনলক করুন'
                        : 'প্রথমবার অ্যাডমিন পাসওয়ার্ড সেট করুন'}
                  </h3>
                  <p className="text-xs text-stone-500 dark:text-stone-400 mt-0.5">
                    {authStatus.configured
                      ? 'সাধারণ ব্যবহারকারীরা এই অংশে প্রবেশ করতে পারবেন না।'
                      : 'অ্যাপের মালিক হিসেবে একটি গোপন পাসওয়ার্ড নির্ধারণ করুন (কমপক্ষে ৬ অক্ষর)।'}
                  </p>
                </div>
              </div>

              {!authStatus.loading && (
                <>
                  <div>
                    <label className="block text-xs font-medium text-stone-600 dark:text-stone-300 mb-1.5">
                      অ্যাডমিন পাসওয়ার্ড
                    </label>
                    <div className="relative">
                      <input
                        type={showPasscode ? 'text' : 'password'}
                        value={passcode}
                        onChange={(e) => setPasscode(e.target.value)}
                        autoComplete="current-password"
                        placeholder="পাসওয়ার্ড লিখুন"
                        className="w-full min-h-[44px] pl-3.5 pr-11 rounded-xl border border-stone-200 dark:border-emerald-900/70 bg-white dark:bg-[#121C19] text-sm"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPasscode((v) => !v)}
                        className="absolute right-2 top-1/2 -translate-y-1/2 p-2 text-stone-400 hover:text-stone-600"
                        aria-label="পাসওয়ার্ড দেখুন বা লুকান"
                      >
                        {showPasscode ? (
                          <EyeOff className="w-4 h-4" />
                        ) : (
                          <Eye className="w-4 h-4" />
                        )}
                      </button>
                    </div>
                  </div>

                  {!authStatus.configured && (
                    <div>
                      <label className="block text-xs font-medium text-stone-600 dark:text-stone-300 mb-1.5">
                        পাসওয়ার্ড নিশ্চিত করুন
                      </label>
                      <input
                        type={showPasscode ? 'text' : 'password'}
                        value={confirmPasscode}
                        onChange={(e) => setConfirmPasscode(e.target.value)}
                        autoComplete="new-password"
                        placeholder="পুনরায় পাসওয়ার্ড লিখুন"
                        className="w-full min-h-[44px] px-3.5 rounded-xl border border-stone-200 dark:border-emerald-900/70 bg-white dark:bg-[#121C19] text-sm"
                      />
                    </div>
                  )}

                  {authError && (
                    <p className="text-xs font-medium text-rose-600 dark:text-rose-400">
                      {authError}
                    </p>
                  )}

                  <button
                    type="submit"
                    disabled={submittingAuth}
                    className="w-full min-h-[44px] rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-sm font-semibold disabled:opacity-60 transition-colors"
                  >
                    {submittingAuth
                      ? 'যাচাই হচ্ছে...'
                      : authStatus.configured
                        ? 'আনলক করুন'
                        : 'পাসওয়ার্ড সেট ও আনলক করুন'}
                  </button>
                </>
              )}
            </div>
          </form>
        ) : (
          <form onSubmit={handleSaveSettings} className="p-6 space-y-5">
            {saveMessage && (
              <div
                className={`rounded-xl px-4 py-3 text-xs font-medium flex items-center gap-2 ${
                  saveMessage.type === 'success'
                    ? 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-200 border border-emerald-200 dark:border-emerald-800'
                    : 'bg-rose-50 dark:bg-rose-950/50 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-800'
                }`}
              >
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>{saveMessage.text}</span>
              </div>
            )}

            {/* Owner-only Runtime & Platform Explanation */}
            <div className="rounded-2xl border border-amber-200 dark:border-amber-900/70 bg-amber-50/70 dark:bg-amber-950/25 p-4 space-y-2 text-xs text-amber-950 dark:text-amber-100">
              <div className="flex items-start gap-2.5">
                <Info className="w-4 h-4 text-amber-700 dark:text-amber-300 shrink-0 mt-0.5" />
                <div className="space-y-1">
                  <p className="font-bold">
                    {nativeAvailable
                      ? 'নেটিভ Android / Play Store পরিবেশ শনাক্ত হয়েছে'
                      : 'বর্তমানে ওয়েব ব্রাউজার প্রিভিউ মোডে চলছে'}
                  </p>
                  <p className="leading-relaxed text-amber-900 dark:text-amber-200/90">
                    Google AdMob (`ca-app-pub-...`) শুধুমাত্র Android / Play Store অ্যাপ (Capacitor বা WebView APK) বিল্ডের ভেতরে লাইভ বিজ্ঞাপন দেখায়। ওয়েব ব্রাউজারে লাইভ বিজ্ঞাপন দেখাতে চাইলে নিচের **Google AdSense** ঘরে আপনার `ca-pub-...` ও Slot ID দিন।
                  </p>
                  <div className="flex flex-wrap gap-2 pt-1 text-[11px] font-medium">
                    <span
                      className={`px-2 py-0.5 rounded-md ${
                        hasProdAdMob
                          ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/70 dark:text-emerald-200'
                          : 'bg-white/80 text-stone-600 dark:bg-black/30 dark:text-stone-300'
                      }`}
                    >
                      AdMob: {hasProdAdMob ? 'লাইভ আইডি সংরক্ষিত ✓' : 'টেস্ট আইডি সক্রিয়'}
                    </span>
                    <span
                      className={`px-2 py-0.5 rounded-md ${
                        hasWebAdSense
                          ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/70 dark:text-emerald-200'
                          : 'bg-white/80 text-stone-600 dark:bg-black/30 dark:text-stone-300'
                      }`}
                    >
                      Web AdSense: {hasWebAdSense ? 'সক্রিয় ✓' : 'সেট করা হয়নি'}
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* Master & Mode Controls */}
            <div className="rounded-2xl border border-stone-200/80 dark:border-emerald-950/60 bg-stone-50 dark:bg-[#0F1815] p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <label className="inline-flex items-center gap-2.5 text-sm font-semibold cursor-pointer">
                  <input
                    type="checkbox"
                    checked={enabled}
                    onChange={(e) => setEnabled(e.target.checked)}
                    className="w-4 h-4 accent-emerald-700"
                  />
                  <span>অ্যাপে বিজ্ঞাপন সিস্টেম চালু রাখুন</span>
                </label>

                <label className="inline-flex items-center gap-2 text-xs font-medium cursor-pointer text-amber-800 dark:text-amber-300">
                  <input
                    type="checkbox"
                    checked={useTestIds}
                    onChange={(e) => setUseTestIds(e.target.checked)}
                    className="w-4 h-4 accent-amber-600"
                  />
                  <span>Google AdMob টেস্ট মোড</span>
                </label>
              </div>
            </div>

            {/* Google AdMob IDs */}
            <section className="space-y-3">
              <h3 className="text-sm font-bold flex items-center gap-2">
                <Megaphone className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                <span>Google AdMob আইডি (Android / Play Store)</span>
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="sm:col-span-2">
                  <label className="block text-[11px] font-medium text-stone-500 mb-1">
                    AdMob App ID
                  </label>
                  <input
                    type="text"
                    placeholder="ca-app-pub-xxxxxxxxxxxxxxxx~yyyyyyyyyy"
                    value={adMobAppId}
                    onChange={(e) => handleAdMobFieldChange(setAdMobAppId, e.target.value)}
                    className="w-full min-h-[40px] px-3 rounded-xl border border-stone-200 dark:border-emerald-900/70 bg-stone-50 dark:bg-[#0F1815] text-xs font-mono"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-stone-500 mb-1">
                    Banner Ad Unit ID
                  </label>
                  <input
                    type="text"
                    placeholder="ca-app-pub-xxxxxxxxxxxxxxxx/yyyyyyyyyy"
                    value={adMobBannerId}
                    onChange={(e) => handleAdMobFieldChange(setAdMobBannerId, e.target.value)}
                    className="w-full min-h-[40px] px-3 rounded-xl border border-stone-200 dark:border-emerald-900/70 bg-stone-50 dark:bg-[#0F1815] text-xs font-mono"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-stone-500 mb-1">
                    Interstitial Ad Unit ID
                  </label>
                  <input
                    type="text"
                    placeholder="ca-app-pub-xxxxxxxxxxxxxxxx/yyyyyyyyyy"
                    value={adMobInterstitialId}
                    onChange={(e) =>
                      handleAdMobFieldChange(setAdMobInterstitialId, e.target.value)
                    }
                    className="w-full min-h-[40px] px-3 rounded-xl border border-stone-200 dark:border-emerald-900/70 bg-stone-50 dark:bg-[#0F1815] text-xs font-mono"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-stone-500 mb-1">
                    App Open Ad Unit ID
                  </label>
                  <input
                    type="text"
                    placeholder="ca-app-pub-xxxxxxxxxxxxxxxx/yyyyyyyyyy"
                    value={adMobAppOpenId}
                    onChange={(e) => handleAdMobFieldChange(setAdMobAppOpenId, e.target.value)}
                    className="w-full min-h-[40px] px-3 rounded-xl border border-stone-200 dark:border-emerald-900/70 bg-stone-50 dark:bg-[#0F1815] text-xs font-mono"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-stone-500 mb-1">
                    Rewarded Ad Unit ID (ঐচ্ছিক)
                  </label>
                  <input
                    type="text"
                    placeholder="ca-app-pub-xxxxxxxxxxxxxxxx/yyyyyyyyyy"
                    value={adMobRewardedId}
                    onChange={(e) => handleAdMobFieldChange(setAdMobRewardedId, e.target.value)}
                    className="w-full min-h-[40px] px-3 rounded-xl border border-stone-200 dark:border-emerald-900/70 bg-stone-50 dark:bg-[#0F1815] text-xs font-mono"
                  />
                </div>
              </div>
            </section>

            {/* Google AdSense IDs */}
            <section className="space-y-3 pt-2 border-t border-stone-100 dark:border-emerald-950/70">
              <h3 className="text-sm font-bold">Google AdSense আইডি (ওয়েব ব্রাউজারের জন্য)</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="sm:col-span-2">
                  <label className="block text-[11px] font-medium text-stone-500 mb-1">
                    AdSense Publisher ID
                  </label>
                  <input
                    type="text"
                    placeholder="ca-pub-xxxxxxxxxxxxxxxx"
                    value={adSenseClientId}
                    onChange={(e) => setAdSenseClientId(e.target.value)}
                    className="w-full min-h-[40px] px-3 rounded-xl border border-stone-200 dark:border-emerald-900/70 bg-stone-50 dark:bg-[#0F1815] text-xs font-mono"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-stone-500 mb-1">
                    Bottom Banner Slot ID
                  </label>
                  <input
                    type="text"
                    placeholder="1234567890"
                    value={adSenseBannerSlotId}
                    onChange={(e) => setAdSenseBannerSlotId(e.target.value)}
                    className="w-full min-h-[40px] px-3 rounded-xl border border-stone-200 dark:border-emerald-900/70 bg-stone-50 dark:bg-[#0F1815] text-xs font-mono"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-stone-500 mb-1">
                    Inline / Dashboard Slot ID
                  </label>
                  <input
                    type="text"
                    placeholder="1234567890"
                    value={adSenseInlineSlotId}
                    onChange={(e) => setAdSenseInlineSlotId(e.target.value)}
                    className="w-full min-h-[40px] px-3 rounded-xl border border-stone-200 dark:border-emerald-900/70 bg-stone-50 dark:bg-[#0F1815] text-xs font-mono"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-stone-500 mb-1">
                    Sidebar Slot ID
                  </label>
                  <input
                    type="text"
                    placeholder="1234567890"
                    value={adSenseSidebarSlotId}
                    onChange={(e) => setAdSenseSidebarSlotId(e.target.value)}
                    className="w-full min-h-[40px] px-3 rounded-xl border border-stone-200 dark:border-emerald-900/70 bg-stone-50 dark:bg-[#0F1815] text-xs font-mono"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-stone-500 mb-1">
                    Interstitial / App Open Slot ID
                  </label>
                  <input
                    type="text"
                    placeholder="1234567890"
                    value={adSenseInterstitialSlotId}
                    onChange={(e) => {
                      setAdSenseInterstitialSlotId(e.target.value);
                      setAdSenseAppOpenSlotId(e.target.value);
                    }}
                    className="w-full min-h-[40px] px-3 rounded-xl border border-stone-200 dark:border-emerald-900/70 bg-stone-50 dark:bg-[#0F1815] text-xs font-mono"
                  />
                </div>
              </div>
            </section>

            {/* Optional Web Fallback Promo Banner */}
            <section className="space-y-3 pt-2 border-t border-stone-100 dark:border-emerald-950/70">
              <label className="inline-flex items-center gap-2.5 text-xs font-semibold cursor-pointer">
                <input
                  type="checkbox"
                  checked={enableWebFallbackCreative}
                  onChange={(e) => setEnableWebFallbackCreative(e.target.checked)}
                  className="w-4 h-4 accent-emerald-700"
                />
                <span>ওয়েব ব্রাউজারে নিজস্ব প্রোমো ব্যানার দেখান (AdSense সেট না থাকলে)</span>
              </label>

              {enableWebFallbackCreative && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 rounded-2xl bg-stone-50 dark:bg-[#0F1815] p-3.5 border border-stone-200/70 dark:border-emerald-950/60">
                  <div>
                    <label className="block text-[11px] font-medium text-stone-500 mb-1">
                      স্পনসর নাম
                    </label>
                    <input
                      type="text"
                      value={fallbackSponsorName}
                      onChange={(e) => setFallbackSponsorName(e.target.value)}
                      className="w-full min-h-[38px] px-3 rounded-lg border border-stone-200 dark:border-emerald-900/70 bg-white dark:bg-[#121C19] text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-medium text-stone-500 mb-1">
                      শিরোনাম
                    </label>
                    <input
                      type="text"
                      value={fallbackHeadline}
                      onChange={(e) => setFallbackHeadline(e.target.value)}
                      className="w-full min-h-[38px] px-3 rounded-lg border border-stone-200 dark:border-emerald-900/70 bg-white dark:bg-[#121C19] text-xs"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block text-[11px] font-medium text-stone-500 mb-1">
                      বিবরণ
                    </label>
                    <input
                      type="text"
                      value={fallbackDescription}
                      onChange={(e) => setFallbackDescription(e.target.value)}
                      className="w-full min-h-[38px] px-3 rounded-lg border border-stone-200 dark:border-emerald-900/70 bg-white dark:bg-[#121C19] text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-medium text-stone-500 mb-1">
                      বাটন টেক্সট
                    </label>
                    <input
                      type="text"
                      value={fallbackCtaLabel}
                      onChange={(e) => setFallbackCtaLabel(e.target.value)}
                      className="w-full min-h-[38px] px-3 rounded-lg border border-stone-200 dark:border-emerald-900/70 bg-white dark:bg-[#121C19] text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-medium text-stone-500 mb-1">
                      লিংক (URL)
                    </label>
                    <input
                      type="url"
                      value={fallbackTargetUrl}
                      onChange={(e) => setFallbackTargetUrl(e.target.value)}
                      className="w-full min-h-[38px] px-3 rounded-lg border border-stone-200 dark:border-emerald-900/70 bg-white dark:bg-[#121C19] text-xs"
                    />
                  </div>
                </div>
              )}
            </section>

            {/* Placements & Frequency */}
            <section className="space-y-3 pt-2 border-t border-stone-100 dark:border-emerald-950/70">
              <h3 className="text-sm font-bold">বিজ্ঞাপনের স্থান ও সময় নিয়ন্ত্রণ</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
                <label className="flex items-center gap-2.5 p-2.5 rounded-xl bg-stone-50 dark:bg-[#0F1815] border border-stone-200/70 dark:border-emerald-950/60 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={showAppOpenAd}
                    onChange={(e) => setShowAppOpenAd(e.target.checked)}
                    className="w-4 h-4 accent-emerald-700"
                  />
                  <span>App Open Ad (অ্যাপ চালুর সময়)</span>
                </label>
                <label className="flex items-center gap-2.5 p-2.5 rounded-xl bg-stone-50 dark:bg-[#0F1815] border border-stone-200/70 dark:border-emerald-950/60 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={showInterstitial}
                    onChange={(e) => setShowInterstitial(e.target.checked)}
                    className="w-4 h-4 accent-emerald-700"
                  />
                  <span>Interstitial Ad (পূর্ণ-স্ক্রিন)</span>
                </label>
                <label className="flex items-center gap-2.5 p-2.5 rounded-xl bg-stone-50 dark:bg-[#0F1815] border border-stone-200/70 dark:border-emerald-950/60 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={showBottomBanner}
                    onChange={(e) => setShowBottomBanner(e.target.checked)}
                    className="w-4 h-4 accent-emerald-700"
                  />
                  <span>বটম ব্যানার (সব পেজের নিচে)</span>
                </label>
                <label className="flex items-center gap-2.5 p-2.5 rounded-xl bg-stone-50 dark:bg-[#0F1815] border border-stone-200/70 dark:border-emerald-950/60 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={showDashboardInlineBanner}
                    onChange={(e) => setShowDashboardInlineBanner(e.target.checked)}
                    className="w-4 h-4 accent-emerald-700"
                  />
                  <span>ড্যাশবোর্ড ইনলাইন ব্যানার</span>
                </label>
                <label className="flex items-center gap-2.5 p-2.5 rounded-xl bg-stone-50 dark:bg-[#0F1815] border border-stone-200/70 dark:border-emerald-950/60 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={showSidebarBanner}
                    onChange={(e) => setShowSidebarBanner(e.target.checked)}
                    className="w-4 h-4 accent-emerald-700"
                  />
                  <span>ডেস্কটপ সাইডবার ব্যানার</span>
                </label>
              </div>

              <div className="grid grid-cols-2 gap-3 pt-1">
                <div>
                  <label className="block text-[11px] font-medium text-stone-500 mb-1">
                    কত ট্যাব পরিবর্তনে ইন্টারস্টিশিয়াল
                  </label>
                  <input
                    type="number"
                    min={2}
                    max={20}
                    value={interstitialEveryTabSwitches}
                    onChange={(e) =>
                      setInterstitialEveryTabSwitches(
                        Math.min(20, Math.max(2, Number(e.target.value) || 4))
                      )
                    }
                    className="w-full min-h-[38px] px-3 rounded-xl border border-stone-200 dark:border-emerald-900/70 bg-stone-50 dark:bg-[#0F1815] text-xs"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-stone-500 mb-1">
                    ইন্টারস্টিশিয়াল বিরতি (সেকেন্ড)
                  </label>
                  <input
                    type="number"
                    min={15}
                    max={600}
                    value={interstitialCooldownSeconds}
                    onChange={(e) =>
                      setInterstitialCooldownSeconds(
                        Math.min(600, Math.max(15, Number(e.target.value) || 75))
                      )
                    }
                    className="w-full min-h-[38px] px-3 rounded-xl border border-stone-200 dark:border-emerald-900/70 bg-stone-50 dark:bg-[#0F1815] text-xs"
                  />
                </div>
              </div>

              {(onPreviewAppOpen || onPreviewInterstitial) && (
                <div className="flex flex-wrap gap-2 pt-1">
                  {onPreviewAppOpen && (
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        onPreviewAppOpen();
                      }}
                      className="min-h-[34px] px-3 rounded-lg border border-amber-300 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/30 text-amber-800 dark:text-amber-300 text-xs font-medium"
                    >
                      App Open অ্যাড প্রিভিউ
                    </button>
                  )}
                  {onPreviewInterstitial && (
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        onPreviewInterstitial();
                      }}
                      className="min-h-[34px] px-3 rounded-lg border border-amber-300 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/30 text-amber-800 dark:text-amber-300 text-xs font-medium"
                    >
                      Interstitial অ্যাড প্রিভিউ
                    </button>
                  )}
                </div>
              )}
            </section>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-stone-100 dark:border-emerald-950/70">
              <button
                type="button"
                disabled={saving}
                onClick={handleResetDefaults}
                className="min-h-[42px] inline-flex items-center gap-1.5 px-4 rounded-xl border border-stone-200 dark:border-emerald-900 text-xs font-medium text-stone-600 dark:text-stone-300 hover:bg-stone-100 dark:hover:bg-emerald-950/50"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>রিসেট</span>
              </button>

              <button
                type="submit"
                disabled={saving}
                className="min-h-[42px] inline-flex items-center gap-2 px-5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-sm font-semibold disabled:opacity-60 transition-colors"
              >
                <Save className="w-4 h-4" />
                <span>{saving ? 'সংরক্ষণ হচ্ছে...' : 'সংরক্ষণ ও সক্রিয় করুন'}</span>
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};
