import React, {useEffect, useState} from 'react';
import {
  Activity,
  AlertTriangle,
  BarChart3,
  CheckCircle2,
  Eye,
  EyeOff,
  Info,
  Lock,
  LogOut,
  Mail,
  Megaphone,
  RefreshCw,
  RotateCcw,
  Save,
  ShieldCheck,
  Trash2,
  X,
} from 'lucide-react';
import {
  AdminAdOverrides,
  GOOGLE_ADMOB_TEST_IDS,
  hasValidAdSenseConfig,
} from '../config/adsConfig';
import {
  AdAnalyticsDashboardSnapshot,
  AdConsentDiagnostics,
  NativeAdMobDiagnostics,
  applyAdminAdOverrides,
  canReachAdsServerApi,
  getActiveAdsConfig,
  getAdAnalyticsSnapshot,
  getAdConsentDiagnostics,
  getNativeAdMobDiagnostics,
  getStoredAdminAdOverrides,
  isNativeAdMobAvailable,
  openAdPrivacyOptionsForm,
  refreshNativeBanner,
  resetAdAnalytics,
  resetAdConsentForTesting,
  resetAdminAdOverrides,
  resolveAdsApiUrl,
  subscribeToAdAnalytics,
  testNativeAppOpenNow,
  testNativeInterstitialNow,
  testNativeRewardedNow,
} from '../services/adMobService';
import {toBengaliDigits} from '../utils/bengali';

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

const LOCAL_ADMIN_AUTH_KEY = 'noor_local_admin_auth_v1';

const ALLOWED_ADMIN_EMAILS = [
  'salimdis24@gmail.com',
  'salimdis25@gmail.com',
] as const;

function normalizeAdminEmail(raw: string): string {
  return raw.trim().toLowerCase();
}

function isAllowedAdminEmail(email: string): boolean {
  return (ALLOWED_ADMIN_EMAILS as readonly string[]).includes(email);
}

interface StoredLocalAuth {
  salt: string;
  hash: string;
}

async function hashLocalPasscode(passcode: string, salt: string): Promise<string> {
  const input = `${salt}:${passcode}`;
  if (typeof crypto !== 'undefined' && crypto.subtle) {
    const encoded = new TextEncoder().encode(input);
    const digest = await crypto.subtle.digest('SHA-256', encoded);
    return Array.from(new Uint8Array(digest))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
  }
  let h1 = 0x811c9dc5;
  for (let i = 0; i < input.length; i += 1) {
    h1 ^= input.charCodeAt(i);
    h1 = Math.imul(h1, 0x01000193);
  }
  return `fb-${(h1 >>> 0).toString(16)}`;
}

function createRandomSalt(): string {
  if (typeof crypto !== 'undefined' && crypto.getRandomValues) {
    const bytes = new Uint8Array(12);
    crypto.getRandomValues(bytes);
    return Array.from(bytes)
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
  }
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

function readLocalAdminAuth(): StoredLocalAuth | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = localStorage.getItem(LOCAL_ADMIN_AUTH_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<StoredLocalAuth>;
    if (typeof parsed.salt === 'string' && typeof parsed.hash === 'string') {
      return {salt: parsed.salt, hash: parsed.hash};
    }
    return null;
  } catch {
    return null;
  }
}

export const AdminAdSettings: React.FC<AdminAdSettingsProps> = ({
  isOpen,
  onClose,
  onPreviewAppOpen,
  onPreviewInterstitial,
}) => {
  // Admin bearer token kept strictly in React memory (never persisted to localStorage)
  const [adminToken, setAdminToken] = useState<string | null>(null);
  const [authenticatedEmail, setAuthenticatedEmail] = useState<string | null>(null);
  const [authMode, setAuthMode] = useState<'server' | 'local'>('server');
  const [authStatus, setAuthStatus] = useState<AuthStatus>({
    loading: true,
    configured: true,
    usingEnvPasscode: false,
  });
  const [adminEmail, setAdminEmail] = useState('');
  const [passcode, setPasscode] = useState('');
  const [confirmPasscode, setConfirmPasscode] = useState('');
  const [showPasscode, setShowPasscode] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [submittingAuth, setSubmittingAuth] = useState(false);
  const [nativeDiag, setNativeDiag] = useState<NativeAdMobDiagnostics>(() =>
    getNativeAdMobDiagnostics()
  );
  const [consentDiag, setConsentDiag] = useState<AdConsentDiagnostics>(() =>
    getAdConsentDiagnostics()
  );
  const [adAnalytics, setAdAnalytics] = useState<AdAnalyticsDashboardSnapshot>(() =>
    getAdAnalyticsSnapshot()
  );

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
  const [interstitialEveryTabSwitches, setInterstitialEveryTabSwitches] = useState(2);
  const [interstitialCooldownSeconds, setInterstitialCooldownSeconds] = useState(30);

  // Custom fallback creative (only shown when enableWebFallbackCreative is enabled & AdSense is unset)
  const [fallbackSponsorName, setFallbackSponsorName] = useState('');
  const [fallbackHeadline, setFallbackHeadline] = useState('');
  const [fallbackDescription, setFallbackDescription] = useState('');
  const [fallbackCtaLabel, setFallbackCtaLabel] = useState('');
  const [fallbackTargetUrl, setFallbackTargetUrl] = useState('');
  const [fallbackBannerImageUrl, setFallbackBannerImageUrl] = useState('');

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
    setFallbackBannerImageUrl(
      stored?.fallbackCreative?.bannerImageUrl ?? creative?.bannerImageUrl ?? ''
    );
  };

  useEffect(() => {
    if (!isOpen) return;
    setAuthError(null);
    setSaveMessage(null);
    loadFormFromActiveConfig();
    setNativeDiag(getNativeAdMobDiagnostics());
    setConsentDiag(getAdConsentDiagnostics());
    setAdAnalytics(getAdAnalyticsSnapshot());

    if (!canReachAdsServerApi()) {
      const localAuth = readLocalAdminAuth();
      setAuthMode('local');
      setAuthStatus({
        loading: false,
        configured: Boolean(localAuth),
        usingEnvPasscode: false,
      });
      return;
    }

    let cancelled = false;
    setAuthStatus((prev) => ({...prev, loading: true}));
    fetch(resolveAdsApiUrl('/api/admin/auth/status'))
      .then(async (res) => {
        const contentType = res.headers.get('content-type') || '';
        if (!res.ok || !contentType.includes('application/json')) {
          throw new Error('No backend server');
        }
        return (await res.json()) as {configured?: boolean; usingEnvPasscode?: boolean};
      })
      .then((data) => {
        if (cancelled) return;
        setAuthMode('server');
        setAuthStatus({
          loading: false,
          configured: Boolean(data.configured),
          usingEnvPasscode: Boolean(data.usingEnvPasscode),
        });
      })
      .catch(() => {
        if (cancelled) return;
        const localAuth = readLocalAdminAuth();
        setAuthMode('local');
        setAuthStatus({
          loading: false,
          configured: Boolean(localAuth),
          usingEnvPasscode: false,
        });
      });

    return () => {
      cancelled = true;
    };
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen || !adminToken) return;
    const sync = () => {
      setAdAnalytics(getAdAnalyticsSnapshot());
      setNativeDiag(getNativeAdMobDiagnostics());
      setConsentDiag(getAdConsentDiagnostics());
    };
    sync();
    const unsub = subscribeToAdAnalytics(sync);
    const timer = window.setInterval(sync, 2000);
    return () => {
      unsub();
      window.clearInterval(timer);
    };
  }, [isOpen, adminToken]);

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

    const normalizedEmail = normalizeAdminEmail(adminEmail);
    if (!normalizedEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
      setAuthError('সঠিক অ্যাডমিন ইমেইল লিখুন।');
      return;
    }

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
      if (authMode === 'local') {
        if (!isAllowedAdminEmail(normalizedEmail)) {
          setAuthError(
            'অনুমোদিত অ্যাডমিন ইমেইল নয়। শুধুমাত্র নির্ধারিত অ্যাডমিন ইমেইল ও পাসওয়ার্ড দিয়েই প্রবেশ করা যাবে।'
          );
          return;
        }
        const trimmedPass = passcode.trim();
        const existing = readLocalAdminAuth();
        if (!existing) {
          const salt = createRandomSalt();
          const hash = await hashLocalPasscode(trimmedPass, salt);
          localStorage.setItem(LOCAL_ADMIN_AUTH_KEY, JSON.stringify({salt, hash}));
        } else {
          const candidateHash = await hashLocalPasscode(trimmedPass, existing.salt);
          if (candidateHash !== existing.hash) {
            setAuthError('অ্যাডমিন পাসওয়ার্ড সঠিক নয়।');
            return;
          }
        }
        setAdminToken('local-device-admin');
        setAuthenticatedEmail(normalizedEmail);
        setAuthStatus((prev) => ({...prev, configured: true}));
        setPasscode('');
        setConfirmPasscode('');
        loadFormFromActiveConfig();
        setNativeDiag(getNativeAdMobDiagnostics());
        setAdAnalytics(getAdAnalyticsSnapshot());
        return;
      }

      const endpoint = resolveAdsApiUrl(
        authStatus.configured ? '/api/admin/auth/login' : '/api/admin/auth/claim'
      );
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({
          email: normalizedEmail,
          passcode: passcode.trim(),
        }),
      });
      const data = (await res.json()) as {
        token?: string;
        email?: string;
        error?: string;
        needsSetup?: boolean;
      };

      if (!res.ok || !data.token) {
        if (data.needsSetup) {
          setAuthStatus((prev) => ({...prev, configured: false}));
        }
        setAuthError(data.error || 'ইমেইল বা পাসওয়ার্ড যাচাই করা যায়নি।');
        return;
      }

      setAdminToken(data.token);
      setAuthenticatedEmail(data.email || normalizedEmail);
      setAuthStatus((prev) => ({...prev, configured: true}));
      setPasscode('');
      setConfirmPasscode('');
      loadFormFromActiveConfig();
      setNativeDiag(getNativeAdMobDiagnostics());
      setAdAnalytics(getAdAnalyticsSnapshot());
    } catch {
      setAuthError('যাচাইয়ে সমস্যা হয়েছে।');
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

    const imgTrimmed = fallbackBannerImageUrl.trim();
    if (
      enableWebFallbackCreative &&
      imgTrimmed &&
      !imgTrimmed.startsWith('https://') &&
      !imgTrimmed.startsWith('http://') &&
      !imgTrimmed.startsWith('/src/assets/') &&
      !imgTrimmed.startsWith('/assets/')
    ) {
      return 'ব্যানার ছবির URL অবশ্যই https://, http:// অথবা /assets/ দিয়ে শুরু হতে হবে';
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
        bannerImageUrl: fallbackBannerImageUrl.trim(),
      },
    };

    setSaving(true);
    try {
      if (authMode === 'local') {
        await applyAdminAdOverrides(overrides);
        setNativeDiag(getNativeAdMobDiagnostics());
        setSaveMessage({
          type: 'success',
          text: 'আপনার AdMob / AdSense সেটিংস অ্যাপে সংরক্ষণ ও চালু করা হয়েছে।',
        });
        return;
      }

      const res = await fetch(resolveAdsApiUrl('/api/admin/ad-settings'), {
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
      setNativeDiag(getNativeAdMobDiagnostics());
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
      if (authMode === 'local') {
        await resetAdminAdOverrides();
        loadFormFromActiveConfig();
        setNativeDiag(getNativeAdMobDiagnostics());
        setSaveMessage({type: 'success', text: 'ডিফল্ট বিল্ড কনফিগারেশনে ফেরত নেওয়া হয়েছে।'});
        return;
      }

      const res = await fetch(resolveAdsApiUrl('/api/admin/ad-settings'), {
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
      setNativeDiag(getNativeAdMobDiagnostics());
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
                  setAuthenticatedEmail(null);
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
                        ? 'অ্যাডমিন ইমেইল ও পাসওয়ার্ড দিয়ে আনলক করুন'
                        : 'অ্যাডমিন ইমেইল ও প্রথমবার পাসওয়ার্ড সেট করুন'}
                  </h3>
                  <p className="text-xs text-stone-500 dark:text-stone-400 mt-0.5">
                    {authStatus.configured
                      ? 'শুধুমাত্র অনুমোদিত অ্যাডমিন ইমেইল ও সঠিক পাসওয়ার্ড ছাড়া প্রবেশ করা যাবে না।'
                      : 'অনুমোদিত অ্যাডমিন ইমেইল যাচাই করে একটি গোপন পাসওয়ার্ড নির্ধারণ করুন (কমপক্ষে ৬ অক্ষর)।'}
                  </p>
                </div>
              </div>

              {!authStatus.loading && (
                <>
                  <div>
                    <label className="block text-xs font-medium text-stone-600 dark:text-stone-300 mb-1.5">
                      অ্যাডমিন ইমেইল
                    </label>
                    <div className="relative">
                      <Mail className="w-4 h-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <input
                        type="email"
                        required
                        value={adminEmail}
                        onChange={(e) => setAdminEmail(e.target.value)}
                        autoComplete="email"
                        placeholder="admin@example.com"
                        className="w-full min-h-[44px] pl-10 pr-3.5 rounded-xl border border-stone-200 dark:border-emerald-900/70 bg-white dark:bg-[#121C19] text-sm"
                      />
                    </div>
                  </div>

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
                    Google AdMob (<code className="font-mono">ca-app-pub-...</code>) শুধুমাত্র Android / Play Store অ্যাপ (Capacitor বা WebView APK) বিল্ডের ভেতরে লাইভ বিজ্ঞাপন দেখায়। ওয়েব ব্রাউজারে লাইভ বিজ্ঞাপন দেখাতে চাইলে নিচের{' '}
                    <strong>Google AdSense</strong> ঘরে আপনার <code className="font-mono">ca-pub-...</code> ও Slot ID দিন।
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
                    {nativeAvailable && (
                      <span
                        className={`px-2 py-0.5 rounded-md ${
                          nativeDiag.bannerRendered
                            ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/70 dark:text-emerald-200'
                            : 'bg-white/80 text-stone-600 dark:bg-black/30 dark:text-stone-300'
                        }`}
                      >
                        Native SDK: {nativeDiag.initialized ? 'চালু ✓' : 'অপেক্ষমাণ'} · ব্যানার:{' '}
                        {nativeDiag.bannerRendered ? 'সক্রিয় ✓' : 'অপেক্ষমাণ'} · অ্যাপ ওপেন:{' '}
                        {nativeDiag.appOpenPrepared ? 'প্রস্তুত ✓' : 'লোডিং'} · ইন্টারস্টিশিয়াল:{' '}
                        {nativeDiag.interstitialPrepared ? 'প্রস্তুত ✓' : 'লোডিং'} · রিওয়ার্ডেড:{' '}
                        {nativeDiag.rewardedPrepared ? 'প্রস্তুত ✓' : 'লোডিং'}
                      </span>
                    )}
                    {nativeAvailable && (
                      <span
                        className={`px-2 py-0.5 rounded-md ${
                          consentDiag.canRequestAds
                            ? consentDiag.fallbackApplied
                              ? 'bg-amber-100 text-amber-900 dark:bg-amber-900/70 dark:text-amber-200'
                              : 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/70 dark:text-emerald-200'
                            : 'bg-rose-100 text-rose-900 dark:bg-rose-900/70 dark:text-rose-200'
                        }`}
                      >
                        UMP Consent:{' '}
                        {!consentDiag.checked
                          ? 'অপেক্ষমাণ'
                          : consentDiag.fallbackApplied
                            ? 'ফলব্যাক সক্রিয় ✓'
                            : consentDiag.canRequestAds
                              ? 'সম্মত ✓'
                              : 'সীমিত'}{' '}
                        ({consentDiag.consentStatus === 1
                          ? 'NOT_REQUIRED'
                          : consentDiag.consentStatus === 2
                            ? 'REQUIRED'
                            : consentDiag.consentStatus === 3
                              ? 'OBTAINED'
                              : 'UNKNOWN'})
                        {consentDiag.privacyOptionsRequired ? ' · প্রাইভেসি ফর্ম প্রযোজ্য' : ''}
                      </span>
                    )}
                  </div>
                  {nativeAvailable && (
                    <div className="pt-2 space-y-2">
                      {nativeDiag.lastError && (
                        <p className="text-[11px] text-rose-700 dark:text-rose-300 font-mono break-all">
                          SDK বার্তা: {nativeDiag.lastError}
                        </p>
                      )}
                      {consentDiag.lastError && (
                        <p className="text-[11px] text-amber-800 dark:text-amber-300 font-mono break-all">
                          UMP বার্তা: {consentDiag.lastError}
                        </p>
                      )}
                      <div className="flex flex-wrap gap-2">
                        <button
                          type="button"
                          onClick={async () => {
                            const ok = await refreshNativeBanner();
                            const diag = getNativeAdMobDiagnostics();
                            setNativeDiag(diag);
                            setConsentDiag(getAdConsentDiagnostics());
                            setAdAnalytics(getAdAnalyticsSnapshot());
                            setSaveMessage({
                              type: ok ? 'success' : 'error',
                              text: ok
                                ? 'নেটিভ AdMob ব্যানার রিফ্রেশ করা হয়েছে।'
                                : diag.lastError || 'নেটিভ ব্যানার লোড করা যায়নি।',
                            });
                          }}
                          className="min-h-[32px] px-3 rounded-lg bg-emerald-700 text-white text-[11px] font-semibold"
                        >
                          নেটিভ ব্যানার রিফ্রেশ
                        </button>
                        <button
                          type="button"
                          onClick={async () => {
                            const res = await testNativeAppOpenNow();
                            setNativeDiag(getNativeAdMobDiagnostics());
                            setConsentDiag(getAdConsentDiagnostics());
                            setAdAnalytics(getAdAnalyticsSnapshot());
                            setSaveMessage({
                              type: res.ok ? 'success' : 'error',
                              text: res.message,
                            });
                          }}
                          className="min-h-[32px] px-3 rounded-lg border border-sky-400 dark:border-sky-700 bg-white/80 dark:bg-black/30 text-sky-900 dark:text-sky-200 text-[11px] font-semibold"
                        >
                          নেটিভ অ্যাপ ওপেন টেস্ট
                        </button>
                        <button
                          type="button"
                          onClick={async () => {
                            const res = await testNativeInterstitialNow();
                            setNativeDiag(getNativeAdMobDiagnostics());
                            setConsentDiag(getAdConsentDiagnostics());
                            setAdAnalytics(getAdAnalyticsSnapshot());
                            setSaveMessage({
                              type: res.ok ? 'success' : 'error',
                              text: res.message,
                            });
                          }}
                          className="min-h-[32px] px-3 rounded-lg border border-amber-400 dark:border-amber-700 bg-white/80 dark:bg-black/30 text-amber-900 dark:text-amber-200 text-[11px] font-semibold"
                        >
                          নেটিভ ইন্টারস্টিশিয়াল টেস্ট
                        </button>
                        <button
                          type="button"
                          onClick={async () => {
                            const res = await testNativeRewardedNow();
                            setNativeDiag(getNativeAdMobDiagnostics());
                            setConsentDiag(getAdConsentDiagnostics());
                            setAdAnalytics(getAdAnalyticsSnapshot());
                            setSaveMessage({
                              type: res.ok ? 'success' : 'error',
                              text: res.message,
                            });
                          }}
                          className="min-h-[32px] px-3 rounded-lg border border-emerald-400 dark:border-emerald-700 bg-white/80 dark:bg-black/30 text-emerald-900 dark:text-emerald-200 text-[11px] font-semibold"
                        >
                          নেটিভ রিওয়ার্ডেড টেস্ট
                        </button>
                        <button
                          type="button"
                          onClick={async () => {
                            const res = await openAdPrivacyOptionsForm();
                            setConsentDiag(getAdConsentDiagnostics());
                            setNativeDiag(getNativeAdMobDiagnostics());
                            setSaveMessage({
                              type: res.ok ? 'success' : 'error',
                              text: res.message,
                            });
                          }}
                          className="min-h-[32px] px-3 rounded-lg border border-indigo-400 dark:border-indigo-700 bg-white/80 dark:bg-black/30 text-indigo-900 dark:text-indigo-200 text-[11px] font-semibold"
                        >
                          UMP প্রাইভেসি ফর্ম
                        </button>
                        <button
                          type="button"
                          onClick={async () => {
                            const res = await resetAdConsentForTesting();
                            setConsentDiag(getAdConsentDiagnostics());
                            setNativeDiag(getNativeAdMobDiagnostics());
                            setSaveMessage({
                              type: res.ok ? 'success' : 'error',
                              text: res.message,
                            });
                          }}
                          className="min-h-[32px] px-3 rounded-lg border border-stone-300 dark:border-stone-700 bg-white/80 dark:bg-black/30 text-stone-700 dark:text-stone-200 text-[11px] font-semibold"
                        >
                          UMP Consent রিসেট
                        </button>
                      </div>
                      {saveMessage && (
                        <p
                          className={`rounded-lg px-3 py-2 text-[11px] font-medium border ${
                            saveMessage.type === 'success'
                              ? 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-200 border-emerald-200 dark:border-emerald-800'
                              : 'bg-rose-50 dark:bg-rose-950/50 text-rose-700 dark:text-rose-300 border-rose-200 dark:border-rose-800'
                          }`}
                        >
                          {saveMessage.text}
                        </p>
                      )}
                    </div>
                  )}
                  {authenticatedEmail && (
                    <p className="text-[11px] text-amber-800/90 dark:text-amber-200/80 pt-1">
                      লগইনকৃত অ্যাডমিন: <span className="font-mono font-semibold">{authenticatedEmail}</span>
                    </p>
                  )}
                </div>
              </div>
            </div>

            {/* Ad Impressions, Fill Rate & Non-Banner Debugging Dashboard */}
            <section className="rounded-2xl border border-stone-200/90 dark:border-emerald-900/80 bg-stone-50/90 dark:bg-[#0F1815] p-4 space-y-3.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <BarChart3 className="w-4 h-4 text-emerald-700 dark:text-emerald-400" />
                  <div>
                    <h3 className="text-sm font-bold">
                      বিজ্ঞাপনের বিস্তারিত, ইম্প্রেশন ও Fill Rate ডিবাগ
                    </h3>
                    <p className="text-[11px] text-stone-500 dark:text-stone-400">
                      নন-ব্যানার অ্যাড কেন চলছে বা আটকাচ্ছে তা রিয়েল-টাইমে দেখুন
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      setAdAnalytics(getAdAnalyticsSnapshot());
                      setNativeDiag(getNativeAdMobDiagnostics());
                    }}
                    className="min-h-[30px] inline-flex items-center gap-1 px-2.5 rounded-lg border border-stone-200 dark:border-emerald-900 bg-white dark:bg-[#121C19] text-[11px] font-medium text-stone-700 dark:text-stone-200 hover:bg-stone-100 dark:hover:bg-emerald-950/50"
                  >
                    <RefreshCw className="w-3 h-3" />
                    <span>রিফ্রেশ</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setAdAnalytics(resetAdAnalytics());
                    }}
                    className="min-h-[30px] inline-flex items-center gap-1 px-2.5 rounded-lg border border-stone-200 dark:border-emerald-900 bg-white dark:bg-[#121C19] text-[11px] font-medium text-rose-700 dark:text-rose-300 hover:bg-rose-50 dark:hover:bg-rose-950/30"
                  >
                    <Trash2 className="w-3 h-3" />
                    <span>স্ট্যাটস রিসেট</span>
                  </button>
                </div>
              </div>

              {/* Top KPI Summary Cards */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                <div className="rounded-xl bg-white dark:bg-[#121C19] border border-stone-200/80 dark:border-emerald-950/70 p-2.5">
                  <p className="text-[10px] text-stone-500 dark:text-stone-400">মোট রিকোয়েস্ট</p>
                  <p className="text-lg font-bold text-stone-900 dark:text-stone-100 mt-0.5">
                    {toBengaliDigits(adAnalytics.totalRequests)}
                  </p>
                </div>
                <div className="rounded-xl bg-white dark:bg-[#121C19] border border-stone-200/80 dark:border-emerald-950/70 p-2.5">
                  <p className="text-[10px] text-stone-500 dark:text-stone-400">মোট ইম্প্রেশন</p>
                  <p className="text-lg font-bold text-emerald-700 dark:text-emerald-400 mt-0.5">
                    {toBengaliDigits(adAnalytics.totalImpressions)}
                  </p>
                </div>
                <div className="rounded-xl bg-white dark:bg-[#121C19] border border-stone-200/80 dark:border-emerald-950/70 p-2.5">
                  <p className="text-[10px] text-stone-500 dark:text-stone-400">গড় Fill Rate</p>
                  <p className="text-lg font-bold text-amber-700 dark:text-amber-300 mt-0.5">
                    {toBengaliDigits(adAnalytics.overallFillRatePct)}%
                  </p>
                </div>
                <div className="rounded-xl bg-white dark:bg-[#121C19] border border-stone-200/80 dark:border-emerald-950/70 p-2.5">
                  <p className="text-[10px] text-stone-500 dark:text-stone-400">ব্যর্থতা (Failures)</p>
                  <p className="text-lg font-bold text-rose-700 dark:text-rose-400 mt-0.5">
                    {toBengaliDigits(adAnalytics.totalFailures)}
                  </p>
                </div>
              </div>

              {/* Non-Banner Serving Diagnostics Summary */}
              {adAnalytics.nonBannerSummaryReasonsBn.length > 0 && (
                <div className="rounded-xl border border-amber-200/90 dark:border-amber-900/60 bg-amber-50/70 dark:bg-amber-950/20 p-3 space-y-1.5">
                  <p className="text-xs font-bold text-amber-900 dark:text-amber-200 flex items-center gap-1.5">
                    <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                    <span>নন-ব্যানার অ্যাড (Interstitial / App Open / Rewarded) ডায়াগনস্টিকস</span>
                  </p>
                  <ul className="space-y-1 text-[11px] text-amber-900/90 dark:text-amber-100/85 list-disc pl-4">
                    {adAnalytics.nonBannerSummaryReasonsBn.map((reason, idx) => (
                      <li key={idx}>{reason}</li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Per-Format Metrics & Fill Rate Breakdown */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {adAnalytics.formats.map((row) => {
                  const badgeClass =
                    row.readyState === 'serving' || row.readyState === 'ready'
                      ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/60 dark:text-emerald-200'
                      : row.readyState === 'no-fill' || row.readyState === 'blocked'
                        ? 'bg-rose-100 text-rose-800 dark:bg-rose-900/50 dark:text-rose-200'
                        : 'bg-amber-100 text-amber-800 dark:bg-amber-900/50 dark:text-amber-200';
                  const shortUnitId = row.unitId
                    ? `...${row.unitId.slice(-14)}`
                    : 'সেট করা নেই';

                  return (
                    <div
                      key={row.format}
                      className="rounded-xl bg-white dark:bg-[#121C19] border border-stone-200/80 dark:border-emerald-950/70 p-3 space-y-2"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <p className="text-xs font-bold text-stone-900 dark:text-stone-100 flex items-center gap-1.5">
                            <Activity className="w-3.5 h-3.5 text-emerald-700 dark:text-emerald-400 shrink-0" />
                            <span className="truncate">{row.labelBn}</span>
                          </p>
                          <p className="text-[10px] font-mono text-stone-500 dark:text-stone-400 mt-0.5 truncate">
                            {row.isTestUnitId ? 'Test ID' : 'Live ID'} · {shortUnitId}
                          </p>
                        </div>
                        <span
                          className={`px-2 py-0.5 rounded-md text-[10px] font-semibold whitespace-nowrap ${badgeClass}`}
                        >
                          {row.statusBadgeBn}
                        </span>
                      </div>

                      <div className="grid grid-cols-4 gap-1 text-center rounded-lg bg-stone-50 dark:bg-[#0F1815] p-1.5 text-[10px]">
                        <div>
                          <span className="block text-stone-400">রিকোয়েস্ট</span>
                          <span className="font-bold text-stone-800 dark:text-stone-100">
                            {toBengaliDigits(row.requests)}
                          </span>
                        </div>
                        <div>
                          <span className="block text-stone-400">ইম্প্রেশন</span>
                          <span className="font-bold text-emerald-700 dark:text-emerald-400">
                            {toBengaliDigits(row.impressions)}
                          </span>
                        </div>
                        <div>
                          <span className="block text-stone-400">ব্যর্থ</span>
                          <span className="font-bold text-rose-700 dark:text-rose-400">
                            {toBengaliDigits(row.failures)}
                          </span>
                        </div>
                        <div>
                          <span className="block text-stone-400">Fill Rate</span>
                          <span className="font-bold text-amber-700 dark:text-amber-300">
                            {toBengaliDigits(row.fillRatePct)}%
                          </span>
                        </div>
                      </div>

                      <div className="h-1.5 w-full rounded-full bg-stone-100 dark:bg-emerald-950/80 overflow-hidden">
                        <div
                          className="h-full rounded-full bg-emerald-600 dark:bg-emerald-400 transition-all"
                          style={{width: `${row.fillRatePct}%`}}
                        />
                      </div>

                      {row.diagnosticNotesBn.length > 0 && (
                        <ul className="space-y-0.5 text-[10px] leading-relaxed text-stone-600 dark:text-stone-300">
                          {row.diagnosticNotesBn.map((note, idx) => (
                            <li key={idx} className="break-words">
                              • {note}
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>
                  );
                })}
              </div>
            </section>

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
                <span>ওয়েব ব্রাউজারে নিজস্ব প্রোমো ব্যানার দেখান (শুধু ওয়েবে, AdSense না থাকলে — APK-তে দেখানো হবে না)</span>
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
                  <div className="sm:col-span-2">
                    <label className="block text-[11px] font-medium text-stone-500 mb-1">
                      ব্যানার ছবির URL (ঐচ্ছিক)
                    </label>
                    <input
                      type="text"
                      value={fallbackBannerImageUrl}
                      onChange={(e) => setFallbackBannerImageUrl(e.target.value)}
                      placeholder="https://example.com/banner.jpg"
                      className="w-full min-h-[38px] px-3 rounded-lg border border-stone-200 dark:border-emerald-900/70 bg-white dark:bg-[#121C19] text-xs font-mono"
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
                  <span>ইনলাইন ব্যানার (ড্যাশবোর্ড ও সব সেকশন)</span>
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
                    min={1}
                    max={20}
                    value={interstitialEveryTabSwitches}
                    onChange={(e) =>
                      setInterstitialEveryTabSwitches(
                        Math.min(20, Math.max(1, Number(e.target.value) || 2))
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
                    min={10}
                    max={600}
                    value={interstitialCooldownSeconds}
                    onChange={(e) =>
                      setInterstitialCooldownSeconds(
                        Math.min(600, Math.max(10, Number(e.target.value) || 30))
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
