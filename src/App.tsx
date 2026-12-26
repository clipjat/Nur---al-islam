import React, {Suspense, lazy, useCallback, useEffect, useMemo, useRef, useState} from 'react';
import {APIProvider} from '@vis.gl/react-google-maps';
import {
  Award,
  Baby,
  Bell,
  BookMarked,
  BookOpen,
  BookOpenCheck,
  Calendar,
  CalendarDays,
  Clock,
  Coins,
  Compass,
  GraduationCap,
  HandHeart,
  HeartHandshake,
  HeartPulse,
  HelpCircle,
  Image as ImageIcon,
  LayoutDashboard,
  ListChecks,
  Loader2,
  LogOut,
  Luggage,
  MapPin,
  Menu,
  Milestone,
  Moon,
  NotebookPen,
  RotateCw,
  Scale,
  Search,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  Sun,
  SunMedium,
  Sunrise,
  Tent,
  Users,
  X,
} from 'lucide-react';
import {AdBanner, AppOpenAdModal, InterstitialAdModal} from './components/AdBanner';
import {AppLaunchSplash} from './components/AppLaunchSplash';
import {DashboardView} from './components/DashboardView';
import {GlobalSearchModal} from './components/GlobalSearchModal';
import {MobileAllFeaturesSheet} from './components/MobileAllFeaturesSheet';
import {OfflineIndicator, PWAInstallButton} from './components/PWAInstallButton';
import {PersonalizationModal} from './components/PersonalizationModal';
import {QuickShareCardModal} from './components/QuickShareCardModal';

const AdhkarView = lazy(() =>
  import('./components/AdhkarView').then((m) => ({default: m.AdhkarView}))
);
const AsmaUlHusnaView = lazy(() =>
  import('./components/AsmaUlHusnaView').then((m) => ({default: m.AsmaUlHusnaView}))
);
const DuasView = lazy(() =>
  import('./components/DuasView').then((m) => ({default: m.DuasView}))
);
const FaraidCalculatorView = lazy(() =>
  import('./components/FaraidCalculatorView').then((m) => ({default: m.FaraidCalculatorView}))
);
const HajjFitraGuideView = lazy(() =>
  import('./components/HajjFitraGuideView').then((m) => ({default: m.HajjFitraGuideView}))
);
const IslamicCalendarView = lazy(() =>
  import('./components/IslamicCalendarView').then((m) => ({default: m.IslamicCalendarView}))
);
const IslamicCardMakerView = lazy(() =>
  import('./components/IslamicCardMakerView').then((m) => ({default: m.IslamicCardMakerView}))
);
const MasailView = lazy(() =>
  import('./components/MasailView').then((m) => ({default: m.MasailView}))
);
const MosqueFinderView = lazy(() =>
  import('./components/MosqueFinderView').then((m) => ({default: m.MosqueFinderView}))
);
const NooraniQaidaView = lazy(() =>
  import('./components/NooraniQaidaView').then((m) => ({default: m.NooraniQaidaView}))
);
const PrayerTimesView = lazy(() =>
  import('./components/PrayerTimesView').then((m) => ({default: m.PrayerTimesView}))
);
const PrivacyAndTermsView = lazy(() =>
  import('./components/PrivacyAndTermsView').then((m) => ({default: m.PrivacyAndTermsView}))
);
const QazaTrackerView = lazy(() =>
  import('./components/QazaTrackerView').then((m) => ({default: m.QazaTrackerView}))
);
const QiblaView = lazy(() =>
  import('./components/QiblaView').then((m) => ({default: m.QiblaView}))
);
const QuizAndHadithView = lazy(() =>
  import('./components/QuizAndHadithView').then((m) => ({default: m.QuizAndHadithView}))
);
const QuranView = lazy(() =>
  import('./components/QuranView').then((m) => ({default: m.QuranView}))
);
const RamadanView = lazy(() =>
  import('./components/RamadanView').then((m) => ({default: m.RamadanView}))
);
const SalahGuideView = lazy(() =>
  import('./components/SalahGuideView').then((m) => ({default: m.SalahGuideView}))
);
const SeerahAndProphetsView = lazy(() =>
  import('./components/SeerahAndProphetsView').then((m) => ({default: m.SeerahAndProphetsView}))
);
const SunnahRoutineView = lazy(() =>
  import('./components/SunnahRoutineView').then((m) => ({default: m.SunnahRoutineView}))
);
const TasbihView = lazy(() =>
  import('./components/TasbihView').then((m) => ({default: m.TasbihView}))
);
const ZakatView = lazy(() =>
  import('./components/ZakatView').then((m) => ({default: m.ZakatView}))
);
const PersonalDuaAndSadaqahView = lazy(() =>
  import('./components/PersonalDuaAndSadaqahView').then((m) => ({
    default: m.PersonalDuaAndSadaqahView,
  }))
);
const SafarPrayerView = lazy(() =>
  import('./components/SafarPrayerView').then((m) => ({
    default: m.SafarPrayerView,
  }))
);
const BabyNamesView = lazy(() =>
  import('./components/BabyNamesView').then((m) => ({
    default: m.BabyNamesView,
  }))
);
const MaritalHarmonyView = lazy(() =>
  import('./components/MaritalHarmonyView').then((m) => ({
    default: m.MaritalHarmonyView,
  }))
);
const RuqyahAndPeaceView = lazy(() =>
  import('./components/RuqyahAndPeaceView').then((m) => ({
    default: m.RuqyahAndPeaceView,
  }))
);
const FamilyTarbiyahView = lazy(() =>
  import('./components/FamilyTarbiyahView').then((m) => ({
    default: m.FamilyTarbiyahView,
  }))
);
const KidsIslamicView = lazy(() =>
  import('./components/KidsIslamicView').then((m) => ({
    default: m.KidsIslamicView,
  }))
);
import {
  AlarmSoundType,
  AmalDayRecord,
  AppTab,
  CityLocation,
  CustomAlarmSound,
  RamadanEventKey,
  ShareCardPayload,
  UserPreferences,
  isDarkThemePreset,
} from './types/islamic';
import {
  deleteCustomAlarmSound,
  listCustomAlarmSounds,
  saveCustomAlarmSound,
} from './utils/alarmAudioStore';
import {
  HIJRI_OFFSET_UPDATED_EVENT,
  buildDateInTimeZone,
  formatShortGregorianBn,
  getDatePartsInTimeZone,
  loadHijriDayOffset,
  toBengaliDigits,
} from './utils/bengali';
import {reverseGeocodeArea} from './utils/locationSearch';
import {
  FARD_PRAYER_POSSESSIVE_BN,
  FardPrayerKey,
  playPrayerAlarmSound,
  showBrowserPrayerNotification,
  stopPrayerAlarmSound,
  unlockAlarmAudio,
} from './utils/prayerAlarm';
import {
  checkAndTriggerWebDailyReminder,
  isNativeNotificationPluginAvailable,
  loadDailyReminderConfig,
  registerNativeNotificationTapListener,
  requestDailyReminderPermission,
  syncNativeDailyAmalSchedule,
} from './utils/dailyAmalReminder';
import {
  DEFAULT_JAMAAT_CONFIG,
  buildJamaatNotificationText,
  parseJamaatTimeHHMM,
  sendTestNativeJamaatNotification,
  sendTestNativePrayerAlarmNotification,
  syncNativePrayerAndRamadanAlarms,
} from './utils/prayerNotifications';
import {
  checkAndTriggerWebJumuahReminder,
  loadJumuahReminderConfig,
  syncNativeJumuahSchedule,
} from './utils/jumuahReminder';
import {
  SMART_NOTIF_UPDATED_EVENT,
  WEB_NOTIF_NAV_EVENT,
  cancelTodayNightCheckInIfRecorded,
  checkAndTriggerSmartWebReminders,
  loadSmartNotificationConfig,
  syncSmartSupplementalSchedules,
  tryMergeDailyAmalIntoPrayerAlert,
} from './utils/smartNotifications';
import {KIDS_ACHIEVEMENT_EVENT} from './utils/kidsAchievements';
import {
  KIDS_NOTIFICATION_NAV_EVENT,
  cancelTodayKidsReminderIfCompleted,
  checkAndTriggerWebKidsReminder,
  loadKidsDailyReminderConfig,
  syncNativeKidsDailySchedule,
} from './utils/kidsDailyReminder';
import {
  NOOR_ALARM_RESYNC_EVENT,
  NOOR_ALARM_STATUS_UPDATED_EVENT,
  buildPrayerWidgetPayload,
  loadStatusBarPrayerEnabled,
  saveStatusBarPrayerEnabled,
  syncNativePrayerWidgetAndStatusBar,
} from './utils/nativePrayerWidget';
import {
  exitApplicationCleanly,
  isNativeCapacitorRuntime,
  registerNativeAppStateListener,
  registerNativeBackButtonListener,
} from './utils/appBackHandler';
import {PRESET_CITIES, calculatePrayerSchedule} from './utils/prayerTimes';
import {QURAN_RESUME_EVENT} from './utils/quranResume';
import {TASBIH_HISTORY_EVENT} from './utils/tasbihHistory';
import {PublisherAdsConfig} from './config/adsConfig';
import {
  ADS_ANALYTICS_UPDATED_EVENT,
  canShowInterstitialAd,
  getActiveAdsConfig,
  initializePublisherAds,
  isAdFreeRewardActive,
  isNativeBannerActive,
  isNativeFullscreenAdActiveOrRecent,
  mountNativeBannerIfSupported,
  recordTabSwitchForAds,
  recoverPendingNativeAds,
  setNativeBannerSuppressedForModal,
  subscribeToAdsConfig,
  syncAdminAdOverridesFromServer,
  triggerAppOpenAd,
  triggerInterstitialAd,
} from './services/adMobService';

const MAPS_LIBRARIES: ('maps' | 'marker')[] = ['maps', 'marker'];

const DEFAULT_PREFS: UserPreferences = {
  userName: 'নাবিল',
  isDark: false,
  themePreset: 'madina-green',
  waqtAmbienceEnabled: true,
  cityId: 'dhaka',
  customGpsCity: null,
  mazhab: 'hanafi',
  method: 'Karachi',
  use24Hour: false,
  widgets: {
    showPrayerArc: true,
    showMiniCalendar: true,
    showSpecialAmal: true,
    showDuaOfTheDay: true,
    showAdFreeSupport: true,
    showQuickGrid: true,
    showAmalTracker: true,
    showAmalAnalytics: true,
    showTasbihSummary: true,
    showDailyHadith: true,
  },
  alarmConfig: {
    enabled: true,
    minutesBefore: 0,
    soundType: 'azan-chime',
    browserNotifications: false,
    prayers: {
      fajr: true,
      dhuhr: true,
      asr: true,
      maghrib: true,
      isha: true,
    },
    prayerSounds: {},
    prayerMinutesBefore: {},
  },
  jamaatConfig: DEFAULT_JAMAAT_CONFIG,
  ramadanAlarmConfig: {
    enabled: true,
    browserNotifications: false,
    sehri: {
      enabled: true,
      minutesBefore: 30,
      soundType: 'gentle-bell',
    },
    iftar: {
      enabled: true,
      minutesBefore: 5,
      soundType: 'azan-chime',
    },
  },
};

const EMPTY_AMAL: AmalDayRecord = {
  fajr: false,
  dhuhr: false,
  asr: false,
  maghrib: false,
  isha: false,
  quran: false,
  zikr: false,
  sadaqah: false,
};

function getTodayKey(d: Date, timeZone?: string): string {
  const {year, month, day} = getDatePartsInTimeZone(d, timeZone);
  return `${year}-${month}-${day}`;
}

type NavSubTab =
  | 'quiz'
  | 'quiz-seerah'
  | 'hadith'
  | 'salah-duas'
  | 'salah-rules'
  | 'salah-special'
  | 'salah-quiz';

interface TabHistoryEntry {
  tab: AppTab;
  surahId?: number;
  ayah?: number;
  searchQuery?: string;
  subTab?: NavSubTab;
}

const MAX_BACK_HISTORY_PAGES = 2;

export default function App() {
  const [activeTab, setActiveTab] = useState<AppTab>('dashboard');
  const [quranInitialSurah, setQuranInitialSurah] = useState<number | undefined>(undefined);
  const [quranInitialAyah, setQuranInitialAyah] = useState<number | undefined>(undefined);
  const [tabInitialSearchQuery, setTabInitialSearchQuery] = useState<string | undefined>(
    undefined
  );
  const [tabInitialSubTab, setTabInitialSubTab] = useState<NavSubTab | undefined>(undefined);
  const [globalSearchOpen, setGlobalSearchOpen] = useState(false);
  const [now, setNow] = useState<Date>(() => new Date());
  const [isLocating, setIsLocating] = useState(false);
  const [locationAccuracyM, setLocationAccuracyM] = useState<number | null>(null);
  const [locationNotice, setLocationNotice] = useState<string | null>(null);
  const [customSounds, setCustomSounds] = useState<CustomAlarmSound[]>([]);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [nativeBannerTakenOver, setNativeBannerTakenOver] = useState(false);
  const [interstitialOpen, setInterstitialOpen] = useState(false);
  const [interstitialForcePreview, setInterstitialForcePreview] = useState(false);
  const [appOpenAdOpen, setAppOpenAdOpen] = useState(false);
  const [appOpenForcePreview, setAppOpenForcePreview] = useState(false);
  const [adsConfig, setAdsConfig] = useState<PublisherAdsConfig>(() => getActiveAdsConfig());
  const [adFreeActive, setAdFreeActive] = useState<boolean>(() => isAdFreeRewardActive());
  const [mapsQuotaExceeded, setMapsQuotaExceeded] = useState(false);
  const [hasEnteredApp, setHasEnteredApp] = useState(false);
  const [exitConfirmOpen, setExitConfirmOpen] = useState(false);
  const [exitNotice, setExitNotice] = useState<string | null>(null);
  const [shareCardPayload, setShareCardPayload] = useState<ShareCardPayload | null>(null);
  const [cardMakerInitialPayload, setCardMakerInitialPayload] = useState<ShareCardPayload | null>(
    null
  );
  const [statusBarPrayerEnabled, setStatusBarPrayerEnabled] = useState<boolean>(() =>
    loadStatusBarPrayerEnabled()
  );
  const hasEnteredAppRef = useRef(false);
  hasEnteredAppRef.current = hasEnteredApp;
  const bypassExitPromptRef = useRef(false);
  const backActionRef = useRef<() => void>(() => {});
  const tabHistoryRef = useRef<TabHistoryEntry[]>([]);
  const activeTabRef = useRef<AppTab>(activeTab);
  activeTabRef.current = activeTab;
  const quranInitialSurahRef = useRef<number | undefined>(quranInitialSurah);
  quranInitialSurahRef.current = quranInitialSurah;
  const quranInitialAyahRef = useRef<number | undefined>(quranInitialAyah);
  quranInitialAyahRef.current = quranInitialAyah;
  const tabInitialSearchQueryRef = useRef<string | undefined>(tabInitialSearchQuery);
  tabInitialSearchQueryRef.current = tabInitialSearchQuery;
  const tabInitialSubTabRef = useRef<NavSubTab | undefined>(tabInitialSubTab);
  tabInitialSubTabRef.current = tabInitialSubTab;
  const [activeAlarmBanner, setActiveAlarmBanner] = useState<{
    title: string;
    message: string;
  } | null>(null);
  const triggeredAlarmsRef = useRef<Set<string>>(new Set());
  const nativeAlarmPermGrantedRef = useRef<boolean>(false);
  const tabSwitchCountRef = useRef<number>(0);
  const kidsSectionSwitchCountRef = useRef<number>(0);
  const backgroundHiddenAtRef = useRef<number | null>(null);

  const mapsApiKey =
    import.meta.env.VITE_GOOGLE_MAPS_API_KEY ||
    (typeof process !== 'undefined' ? process.env.GOOGLE_MAPS_API_KEY : '') ||
    '';

  const [prefs, setPrefs] = useState<UserPreferences>(() => {
    try {
      const saved = localStorage.getItem('noor_user_prefs');
      if (saved) {
        const parsed = JSON.parse(saved);
        const {adConfig: _ignoredLegacyAdConfig, ...safeParsed} = parsed;
        return {
          ...DEFAULT_PREFS,
          ...safeParsed,
          widgets: {...DEFAULT_PREFS.widgets, ...(safeParsed.widgets || {})},
          alarmConfig: {
            ...DEFAULT_PREFS.alarmConfig,
            ...(safeParsed.alarmConfig || {}),
            prayers: {
              ...DEFAULT_PREFS.alarmConfig.prayers,
              ...(safeParsed.alarmConfig?.prayers || {}),
            },
            prayerSounds: {
              ...(DEFAULT_PREFS.alarmConfig.prayerSounds || {}),
              ...(safeParsed.alarmConfig?.prayerSounds || {}),
            },
            prayerMinutesBefore: {
              ...(DEFAULT_PREFS.alarmConfig.prayerMinutesBefore || {}),
              ...(safeParsed.alarmConfig?.prayerMinutesBefore || {}),
            },
          },
          jamaatConfig: {
            ...DEFAULT_JAMAAT_CONFIG,
            ...(safeParsed.jamaatConfig || {}),
            prayers: {
              fajr: {
                ...DEFAULT_JAMAAT_CONFIG.prayers.fajr,
                ...(safeParsed.jamaatConfig?.prayers?.fajr || {}),
              },
              dhuhr: {
                ...DEFAULT_JAMAAT_CONFIG.prayers.dhuhr,
                ...(safeParsed.jamaatConfig?.prayers?.dhuhr || {}),
              },
              asr: {
                ...DEFAULT_JAMAAT_CONFIG.prayers.asr,
                ...(safeParsed.jamaatConfig?.prayers?.asr || {}),
              },
              maghrib: {
                ...DEFAULT_JAMAAT_CONFIG.prayers.maghrib,
                ...(safeParsed.jamaatConfig?.prayers?.maghrib || {}),
              },
              isha: {
                ...DEFAULT_JAMAAT_CONFIG.prayers.isha,
                ...(safeParsed.jamaatConfig?.prayers?.isha || {}),
              },
            },
          },
          ramadanAlarmConfig: {
            ...DEFAULT_PREFS.ramadanAlarmConfig,
            ...(safeParsed.ramadanAlarmConfig || {}),
            sehri: {
              ...DEFAULT_PREFS.ramadanAlarmConfig.sehri,
              ...(safeParsed.ramadanAlarmConfig?.sehri || {}),
            },
            iftar: {
              ...DEFAULT_PREFS.ramadanAlarmConfig.iftar,
              ...(safeParsed.ramadanAlarmConfig?.iftar || {}),
            },
          },
        };
      }
    } catch {
      // ignore storage errors
    }
    return DEFAULT_PREFS;
  });

  const [amalByDate, setAmalByDate] = useState<Record<string, AmalDayRecord>>(() => {
    try {
      const saved = localStorage.getItem('noor_amal_tracker');
      return saved ? JSON.parse(saved) : {};
    } catch {
      return {};
    }
  });

  // Periodic 30-second clock sync (1-second countdowns run locally in isolated components)
  useEffect(() => {
    const syncClock = () => setNow(new Date());
    const timer = window.setInterval(syncClock, 30000);
    const onVisibility = () => {
      if (!document.hidden) syncClock();
    };
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, []);

  // Sync dark mode class & theme preset on <html>
  useEffect(() => {
    const resolvedPreset = prefs.isDark
      ? isDarkThemePreset(prefs.themePreset)
        ? prefs.themePreset!
        : 'midnight-dark'
      : prefs.themePreset && !isDarkThemePreset(prefs.themePreset)
        ? prefs.themePreset
        : 'madina-green';
    document.documentElement.classList.toggle('dark', prefs.isDark);
    document.documentElement.setAttribute('data-theme-preset', resolvedPreset);
    try {
      localStorage.setItem('noor_user_prefs', JSON.stringify(prefs));
    } catch {
      // ignore
    }
  }, [prefs]);

  // Hydrate custom uploaded alarm sounds from IndexedDB
  useEffect(() => {
    void listCustomAlarmSounds().then(setCustomSounds);
  }, []);

  // Unlock Web Audio API on first user interaction so scheduled background alarms ring reliably
  useEffect(() => {
    const unlockOnce = () => {
      void unlockAlarmAudio();
    };
    window.addEventListener('pointerdown', unlockOnce, {passive: true, once: true});
    window.addEventListener('keydown', unlockOnce, {passive: true, once: true});
    return () => {
      window.removeEventListener('pointerdown', unlockOnce);
      window.removeEventListener('keydown', unlockOnce);
    };
  }, []);

  // Global Search keyboard shortcut (Ctrl+K / Cmd+K)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setGlobalSearchOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  // Listen for Google Maps quota exceeded event
  useEffect(() => {
    const handler = () => setMapsQuotaExceeded(true);
    window.addEventListener('gmp-quota-exceeded', handler);
    return () => window.removeEventListener('gmp-quota-exceeded', handler);
  }, []);

  // Subscribe to dynamic Admin Ad Settings & Ad-Free reward updates
  useEffect(() => {
    const syncAdState = () => {
      const nextConfig = getActiveAdsConfig();
      const nextAdFree = isAdFreeRewardActive();
      setAdsConfig(nextConfig);
      setAdFreeActive(nextAdFree);
      if (!nextConfig.enabled || !nextConfig.placements.showBottomBanner || nextAdFree) {
        setNativeBannerTakenOver(false);
      } else {
        setNativeBannerTakenOver(isNativeBannerActive());
      }
    };
    syncAdState();
    const unsubscribe = subscribeToAdsConfig(syncAdState);
    window.addEventListener(ADS_ANALYTICS_UPDATED_EVENT, syncAdState);
    return () => {
      unsubscribe();
      window.removeEventListener(ADS_ANALYTICS_UPDATED_EVENT, syncAdState);
    };
  }, []);

  // Initialize publisher-controlled AdMob / AdSense lifecycle & App Open Ad immediately at launch
  useEffect(() => {
    let active = true;
    let cleanupNativeAppState: (() => void) | null = null;

    const cap = window.Capacitor;
    if (cap?.isNativePlatform?.() && cap.getPlatform?.() === 'android') {
      document.documentElement.classList.add('noor-native-android');
    }

    const latest = getActiveAdsConfig();
    setAdsConfig(latest);
    if (latest.enabled) {
      void initializePublisherAds();
    }
    void syncAdminAdOverridesFromServer().then(() => {
      if (!active) return;
      setAdsConfig(getActiveAdsConfig());
    });

    const markBackgrounded = () => {
      if (isNativeFullscreenAdActiveOrRecent()) {
        backgroundHiddenAtRef.current = null;
        return;
      }
      if (backgroundHiddenAtRef.current === null) {
        backgroundHiddenAtRef.current = Date.now();
      }
    };

    const handleForegroundReturn = () => {
      if (isNativeFullscreenAdActiveOrRecent()) {
        backgroundHiddenAtRef.current = null;
        return;
      }
      if (backgroundHiddenAtRef.current === null) return;
      const awayMs = Date.now() - backgroundHiddenAtRef.current;
      backgroundHiddenAtRef.current = null;
      if (!hasEnteredAppRef.current) return;
      void recoverPendingNativeAds();
      const currentConfig = getActiveAdsConfig();
      if (awayMs >= currentConfig.placements.appOpenOnResumeSeconds * 1000) {
        void triggerAppOpenAd(() => setAppOpenAdOpen(true));
      }
    };

    const handleVisibilityChange = () => {
      if (document.hidden) {
        markBackgrounded();
        return;
      }
      handleForegroundReturn();
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    void registerNativeAppStateListener((isActive) => {
      if (!active) return;
      if (!isActive) {
        markBackgrounded();
      } else {
        handleForegroundReturn();
      }
    }).then((unsub) => {
      if (active) {
        cleanupNativeAppState = unsub;
      } else {
        unsub();
      }
    });

    return () => {
      active = false;
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      if (cleanupNativeAppState) cleanupNativeAppState();
    };
  }, []);

  // Ensure native bottom banner is marked active / mounted once the user enters the main app
  useEffect(() => {
    if (!hasEnteredApp) return;
    let active = true;
    const config = getActiveAdsConfig();
    if (!config.enabled || !config.placements.showBottomBanner) return;
    if (isNativeBannerActive()) {
      setNativeBannerTakenOver(true);
      return;
    }
    void mountNativeBannerIfSupported().then((takenOver) => {
      if (active) setNativeBannerTakenOver(takenOver);
    });
    return () => {
      active = false;
    };
  }, [hasEnteredApp]);

  const overlayActive =
    !hasEnteredApp ||
    mobileMenuOpen ||
    interstitialOpen ||
    appOpenAdOpen ||
    globalSearchOpen ||
    settingsOpen ||
    exitConfirmOpen ||
    Boolean(shareCardPayload);
  useEffect(() => {
    if (!overlayActive) return;
    void setNativeBannerSuppressedForModal(true);
    return () => {
      void setNativeBannerSuppressedForModal(false);
    };
  }, [overlayActive]);

  // Keep back-button handler synced with latest UI state
  backActionRef.current = () => {
    if (exitConfirmOpen) {
      setExitConfirmOpen(false);
      return;
    }
    if (shareCardPayload) {
      setShareCardPayload(null);
      return;
    }
    if (globalSearchOpen) {
      setGlobalSearchOpen(false);
      return;
    }
    if (settingsOpen) {
      setSettingsOpen(false);
      return;
    }
    if (mobileMenuOpen) {
      setMobileMenuOpen(false);
      return;
    }
    if (interstitialOpen || appOpenAdOpen) {
      setInterstitialOpen(false);
      setInterstitialForcePreview(false);
      setAppOpenAdOpen(false);
      setAppOpenForcePreview(false);
      return;
    }
    if (!hasEnteredApp) {
      setExitConfirmOpen(true);
      return;
    }
    if (activeTab !== 'dashboard') {
      const previousPage = tabHistoryRef.current.pop();
      if (previousPage && previousPage.tab !== 'dashboard') {
        setQuranInitialSurah(previousPage.surahId);
        setQuranInitialAyah(previousPage.ayah);
        setTabInitialSearchQuery(previousPage.searchQuery);
        setTabInitialSubTab(previousPage.subTab);
        setActiveTab(previousPage.tab);
      } else {
        setActiveTab('dashboard');
        setQuranInitialAyah(undefined);
        setTabInitialSearchQuery(undefined);
        setTabInitialSubTab(undefined);
      }
      setMobileMenuOpen(false);
      window.scrollTo({top: 0, behavior: 'smooth'});
      return;
    }
    setExitConfirmOpen(true);
  };

  // Register hardware/gesture phone Back button handler (Capacitor Android + Browser/PWA)
  useEffect(() => {
    let cleanupNative: (() => void) | undefined;
    void registerNativeBackButtonListener(() => {
      backActionRef.current();
    }).then((fn) => {
      cleanupNative = fn;
    });

    if (isNativeCapacitorRuntime()) {
      return () => {
        cleanupNative?.();
      };
    }

    if (!window.history.state?.noorBackGuard) {
      window.history.pushState({noorBackGuard: true}, '');
    }
    const handlePopState = () => {
      if (bypassExitPromptRef.current) return;
      backActionRef.current();
      window.history.pushState({noorBackGuard: true}, '');
    };
    window.addEventListener('popstate', handlePopState);
    return () => {
      cleanupNative?.();
      window.removeEventListener('popstate', handlePopState);
    };
  }, []);

  const currentCity: CityLocation = useMemo(() => {
    if (prefs.customGpsCity) return prefs.customGpsCity;
    return PRESET_CITIES.find((c) => c.id === prefs.cityId) || PRESET_CITIES[0];
  }, [prefs.cityId, prefs.customGpsCity]);

  const schedule = useMemo(
    () =>
      calculatePrayerSchedule(
        currentCity,
        now,
        prefs.mazhab,
        prefs.method,
        prefs.use24Hour
      ),
    [currentCity, now, prefs.mazhab, prefs.method, prefs.use24Hour]
  );

  useEffect(() => {
    const waqtAttr =
      prefs.waqtAmbienceEnabled !== false ? schedule.currentPrayerId : 'off';
    document.documentElement.setAttribute('data-waqt', waqtAttr);
  }, [schedule.currentPrayerId, prefs.waqtAmbienceEnabled]);

  const todayKey = getTodayKey(now, currentCity.timeZone);
  const todayKeyRef = useRef(todayKey);
  todayKeyRef.current = todayKey;
  const todayAmal = amalByDate[todayKey] || EMPTY_AMAL;

  const activeJamaatConfig = prefs.jamaatConfig || DEFAULT_JAMAAT_CONFIG;
  const alarmRuntimeRef = useRef({
    schedule,
    todayKey,
    cityNameBn: currentCity.nameBn,
    timeZone: currentCity.timeZone,
    use24Hour: prefs.use24Hour,
    alarmConfig: prefs.alarmConfig,
    jamaatConfig: activeJamaatConfig,
    ramadanAlarmConfig: prefs.ramadanAlarmConfig,
  });
  alarmRuntimeRef.current = {
    schedule,
    todayKey,
    cityNameBn: currentCity.nameBn,
    timeZone: currentCity.timeZone,
    use24Hour: prefs.use24Hour,
    alarmConfig: prefs.alarmConfig,
    jamaatConfig: activeJamaatConfig,
    ramadanAlarmConfig: prefs.ramadanAlarmConfig,
  };

  // Ref-backed 2-second foreground alarm & waqt-transition watcher (avoids 1s root re-renders)
  useEffect(() => {
    const evaluateAlarmsAndWaqt = () => {
      const state = alarmRuntimeRef.current;
      const nowDate = new Date();
      const nowMs = nowDate.getTime();

      if (nowMs >= state.schedule.nextPrayerTime.getTime()) {
        setNow(nowDate);
      }

      if (state.alarmConfig.enabled) {
        const fardKeys: FardPrayerKey[] = ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'];
        for (const key of fardKeys) {
          if (!state.alarmConfig.prayers[key]) continue;
          const minutesBefore =
            state.alarmConfig.prayerMinutesBefore?.[key] ?? state.alarmConfig.minutesBefore;
          const soundType =
            state.alarmConfig.prayerSounds?.[key] || state.alarmConfig.soundType;

          const targetMs = state.schedule[key].getTime() - minutesBefore * 60000;
          const alarmId = `${state.todayKey}-${key}-${minutesBefore}`;

          if (
            nowMs >= targetMs &&
            nowMs < targetMs + 180000 &&
            !triggeredAlarmsRef.current.has(alarmId)
          ) {
            triggeredAlarmsRef.current.add(alarmId);
            const prayerPossessive = FARD_PRAYER_POSSESSIVE_BN[key];
            const title =
              minutesBefore === 0
                ? `${prayerPossessive} ওয়াক্ত হয়েছে`
                : `${prayerPossessive} ওয়াক্ত হতে ${toBengaliDigits(minutesBefore)} মিনিট বাকি`;

            const mergedDailyNote = tryMergeDailyAmalIntoPrayerAlert(
              targetMs,
              nowDate,
              loadDailyReminderConfig(),
              loadSmartNotificationConfig(),
              state.timeZone
            );
            const message = mergedDailyNote
              ? `${state.cityNameBn} — নামাজের জন্য প্রস্তুত হোন। ${mergedDailyNote}`
              : `${state.cityNameBn} — নামাজের জন্য প্রস্তুত হোন।`;

            const isNativePlatform = isNativeNotificationPluginAvailable();
            if (
              !isNativePlatform ||
              !nativeAlarmPermGrantedRef.current ||
              soundType.startsWith('custom:')
            ) {
              void playPrayerAlarmSound(soundType);
            }
            setActiveAlarmBanner({title, message});

            if (state.alarmConfig.browserNotifications && !isNativePlatform) {
              showBrowserPrayerNotification(title, message);
            }
          }
        }
      }

      if (state.ramadanAlarmConfig.enabled) {
        const events: {key: RamadanEventKey; targetDate: Date}[] = [
          {key: 'sehri', targetDate: state.schedule.sehriEnd},
          {key: 'iftar', targetDate: state.schedule.iftar},
        ];

        for (const evt of events) {
          const cfg = state.ramadanAlarmConfig[evt.key];
          if (!cfg.enabled) continue;

          const targetMs = evt.targetDate.getTime() - cfg.minutesBefore * 60000;
          const alarmId = `ramadan-${state.todayKey}-${evt.key}-${cfg.minutesBefore}`;

          if (
            nowMs >= targetMs &&
            nowMs < targetMs + 180000 &&
            !triggeredAlarmsRef.current.has(alarmId)
          ) {
            triggeredAlarmsRef.current.add(alarmId);
            const title =
              evt.key === 'sehri'
                ? cfg.minutesBefore === 0
                  ? 'সাহরীর শেষ সময় হয়েছে'
                  : `সাহরী শেষ হতে ${toBengaliDigits(cfg.minutesBefore)} মিনিট বাকি`
                : cfg.minutesBefore === 0
                  ? 'ইফতারের সময় হয়েছে'
                  : `ইফতার হতে ${toBengaliDigits(cfg.minutesBefore)} মিনিট বাকি`;
            const message =
              evt.key === 'sehri'
                ? `${state.cityNameBn} — সাহরী সম্পন্ন করে রোজার নিয়ত করুন।`
                : `${state.cityNameBn} — ইফতারের জন্য প্রস্তুত হোন ও দোয়া পড়ুন।`;

            const isNativePlatform = isNativeNotificationPluginAvailable();
            if (
              !isNativePlatform ||
              !nativeAlarmPermGrantedRef.current ||
              cfg.soundType.startsWith('custom:')
            ) {
              void playPrayerAlarmSound(cfg.soundType);
            }
            setActiveAlarmBanner({title, message});

            if (state.ramadanAlarmConfig.browserNotifications && !isNativePlatform) {
              showBrowserPrayerNotification(title, message, 'ramadan');
            }
          }
        }
      }

      if (state.jamaatConfig?.enabled) {
        const fardKeys: FardPrayerKey[] = ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'];
        const isFriday = getDatePartsInTimeZone(nowDate, state.timeZone).weekday === 5;
        for (const key of fardKeys) {
          const jSetting = state.jamaatConfig.prayers[key];
          if (!jSetting?.enabled) continue;
          const parsedTime = parseJamaatTimeHHMM(jSetting.time);
          if (!parsedTime) continue;

          const jamaatAt = buildDateInTimeZone(
            nowDate,
            parsedTime.hour,
            parsedTime.minute,
            state.timeZone
          );
          const targetMs = jamaatAt.getTime() - jSetting.minutesBefore * 60000;
          const alarmId = `jamaat-${state.todayKey}-${key}-${jSetting.time}-${jSetting.minutesBefore}`;

          if (
            nowMs >= targetMs &&
            nowMs < targetMs + 180000 &&
            !triggeredAlarmsRef.current.has(alarmId)
          ) {
            triggeredAlarmsRef.current.add(alarmId);
            const {title, body: message} = buildJamaatNotificationText({
              prayerKey: key,
              cityNameBn: state.cityNameBn,
              timeStr: jSetting.time,
              minutesBefore: jSetting.minutesBefore,
              use24Hour: state.use24Hour,
              isFriday,
            });
            const isNativePlatform = isNativeNotificationPluginAvailable();
            if (
              !isNativePlatform ||
              !nativeAlarmPermGrantedRef.current ||
              jSetting.soundType.startsWith('custom:')
            ) {
              void playPrayerAlarmSound(jSetting.soundType);
            }
            setActiveAlarmBanner({title, message});

            if (state.jamaatConfig.browserNotifications && !isNativePlatform) {
              showBrowserPrayerNotification(title, message, 'prayers');
            }
          }
        }
      }
    };

    evaluateAlarmsAndWaqt();
    const timer = window.setInterval(evaluateAlarmsAndWaqt, 2000);
    return () => window.clearInterval(timer);
  }, []);

  // Keep native 7-day Prayer, Ramadan, Daily Amal, Jumu'ah, Night Check-in & optional Adhkar schedules synchronized
  useEffect(() => {
    let lastResyncAt = 0;

    const syncAllNativeSchedules = () => {
      lastResyncAt = Date.now();
      const smartContext = {
        city: currentCity,
        mazhab: prefs.mazhab,
        method: prefs.method,
        use24Hour: prefs.use24Hour,
        alarmConfig: prefs.alarmConfig,
        ramadanAlarmConfig: prefs.ramadanAlarmConfig,
      };
      const prayerSyncPromise = syncNativePrayerAndRamadanAlarms({
        city: currentCity,
        mazhab: prefs.mazhab,
        method: prefs.method,
        use24Hour: prefs.use24Hour,
        alarmConfig: prefs.alarmConfig,
        ramadanAlarmConfig: prefs.ramadanAlarmConfig,
        jamaatConfig: prefs.jamaatConfig || DEFAULT_JAMAAT_CONFIG,
      }).then((res) => {
        nativeAlarmPermGrantedRef.current = res.supported && res.permissionGranted;
      });
      const cfg = loadDailyReminderConfig();
      void syncNativeDailyAmalSchedule(cfg, currentCity.timeZone, smartContext);
      const jumuahCfg = loadJumuahReminderConfig();
      void syncNativeJumuahSchedule(jumuahCfg, smartContext);
      void syncSmartSupplementalSchedules({
        ...smartContext,
        jumuahConfig: jumuahCfg,
      });
      const kidsCfg = loadKidsDailyReminderConfig();
      void syncNativeKidsDailySchedule(kidsCfg, currentCity.timeZone, smartContext);

      void prayerSyncPromise.finally(() => {
        window.dispatchEvent(new CustomEvent(NOOR_ALARM_STATUS_UPDATED_EVENT));
      });
    };

    const allowedNotifTabs = new Set<AppTab>([
      'duas',
      'quran',
      'adhkar',
      'dashboard',
      'prayers',
      'ramadan',
      'kids',
    ]);
    const navigateFromNotification = (
      rawTab?: string,
      surahId?: number,
      kidsQuery?: string
    ) => {
      const candidate = (rawTab || 'dashboard') as AppTab;
      const targetTab = allowedNotifTabs.has(candidate) ? candidate : 'dashboard';
      tabHistoryRef.current = [];
      if (typeof surahId === 'number' && Number.isFinite(surahId) && surahId > 0) {
        setQuranInitialSurah(surahId);
      }
      if (kidsQuery) {
        setTabInitialSearchQuery(kidsQuery);
      }
      setActiveTab(targetTab);
      setHasEnteredApp(true);
    };

    // Handle deep link opened directly from PWA notification click (cold start)
    try {
      const params = new URLSearchParams(window.location.search);
      const urlTab = params.get('tab');
      if (urlTab && allowedNotifTabs.has(urlTab as AppTab)) {
        const surahParam = Number(params.get('surahId') || 0);
        const kidsParam = params.get('kidsQuery') || undefined;
        navigateFromNotification(
          urlTab,
          surahParam > 0 ? surahParam : undefined,
          kidsParam
        );
        params.delete('tab');
        params.delete('surahId');
        params.delete('kidsQuery');
        const nextSearch = params.toString();
        const nextUrl = `${window.location.pathname}${nextSearch ? `?${nextSearch}` : ''}${window.location.hash}`;
        window.history.replaceState({}, '', nextUrl);
      }
    } catch {
      // ignore URL parsing errors
    }

    syncAllNativeSchedules();
    const onSmartConfigChanged = () => syncAllNativeSchedules();
    const onManualResync = () => syncAllNativeSchedules();
    const onReturnAutoResync = () => {
      if (Date.now() - lastResyncAt < 2500) return;
      syncAllNativeSchedules();
    };
    const onVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        onReturnAutoResync();
      }
    };
    const onTasbihUpdated = () => {
      void cancelTodayNightCheckInIfRecorded(new Date(), currentCity.timeZone);
    };
    const onKidsAchievementUpdated = () => {
      void cancelTodayKidsReminderIfCompleted();
    };
    const onKidsWebNotifClick = (e: Event) => {
      const detail = (e as CustomEvent<{kidsQuery?: string}>).detail;
      navigateFromNotification('kids', undefined, detail?.kidsQuery || 'কুইজ');
    };
    const onWebNotifNavigate = (e: Event) => {
      const detail = (
        e as CustomEvent<{targetTab?: string; surahId?: number; kidsQuery?: string}>
      ).detail;
      navigateFromNotification(detail?.targetTab, detail?.surahId, detail?.kidsQuery);
    };
    const onServiceWorkerMessage = (event: MessageEvent) => {
      const msg = event.data as
        | {type?: string; targetTab?: string; surahId?: number; kidsQuery?: string}
        | undefined;
      if (msg?.type === 'NOOR_NOTIF_CLICK') {
        navigateFromNotification(msg.targetTab, msg.surahId, msg.kidsQuery);
      }
    };

    window.addEventListener(SMART_NOTIF_UPDATED_EVENT, onSmartConfigChanged);
    window.addEventListener(NOOR_ALARM_RESYNC_EVENT, onManualResync);
    window.addEventListener(TASBIH_HISTORY_EVENT, onTasbihUpdated);
    window.addEventListener(KIDS_ACHIEVEMENT_EVENT, onKidsAchievementUpdated);
    window.addEventListener(KIDS_NOTIFICATION_NAV_EVENT, onKidsWebNotifClick);
    window.addEventListener(WEB_NOTIF_NAV_EVENT, onWebNotifNavigate);
    document.addEventListener('visibilitychange', onVisibilityChange);
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.addEventListener('message', onServiceWorkerMessage);
    }

    let cleanupTap: (() => void) | undefined;
    void registerNativeNotificationTapListener((tab, surahId, kidsQuery) => {
      navigateFromNotification(tab, surahId, kidsQuery);
    }).then((fn) => {
      cleanupTap = fn;
    });

    let cleanupAppState: (() => void) | undefined;
    void registerNativeAppStateListener((isActive) => {
      if (isActive) {
        onReturnAutoResync();
      }
    }).then((fn) => {
      cleanupAppState = fn;
    });

    return () => {
      window.removeEventListener(SMART_NOTIF_UPDATED_EVENT, onSmartConfigChanged);
      window.removeEventListener(NOOR_ALARM_RESYNC_EVENT, onManualResync);
      window.removeEventListener(TASBIH_HISTORY_EVENT, onTasbihUpdated);
      window.removeEventListener(KIDS_ACHIEVEMENT_EVENT, onKidsAchievementUpdated);
      window.removeEventListener(KIDS_NOTIFICATION_NAV_EVENT, onKidsWebNotifClick);
      window.removeEventListener(WEB_NOTIF_NAV_EVENT, onWebNotifNavigate);
      document.removeEventListener('visibilitychange', onVisibilityChange);
      if ('serviceWorker' in navigator) {
        navigator.serviceWorker.removeEventListener('message', onServiceWorkerMessage);
      }
      cleanupTap?.();
      cleanupAppState?.();
    };
  }, [
    currentCity,
    prefs.mazhab,
    prefs.method,
    prefs.use24Hour,
    prefs.alarmConfig,
    prefs.jamaatConfig,
    prefs.ramadanAlarmConfig,
  ]);

  // Web/PWA fallback daily Dua/Surah, Jumu'ah (morning + Asr dua), Night Amal Check-in, Adhkar & Kids checks
  // Runs immediately, every 30s (so reminders fire at their exact scheduled minute), and on visibility/config changes.
  useEffect(() => {
    const runWebReminderChecks = () => {
      const currentNow = new Date();
      const smartContext = {
        city: currentCity,
        mazhab: prefs.mazhab,
        method: prefs.method,
        use24Hour: prefs.use24Hour,
        alarmConfig: prefs.alarmConfig,
        ramadanAlarmConfig: prefs.ramadanAlarmConfig,
        todaySchedule: alarmRuntimeRef.current.schedule,
      };
      const cfg = loadDailyReminderConfig();
      if (cfg.enabled) {
        void checkAndTriggerWebDailyReminder(cfg, currentNow, currentCity.timeZone, smartContext);
      }
      const jumuahCfg = loadJumuahReminderConfig();
      if (jumuahCfg.enabled) {
        void checkAndTriggerWebJumuahReminder(
          jumuahCfg,
          currentNow,
          currentCity.timeZone,
          smartContext
        );
      }
      void checkAndTriggerSmartWebReminders({
        now: currentNow,
        schedule: alarmRuntimeRef.current.schedule,
        timeZone: currentCity.timeZone,
        alarmConfig: prefs.alarmConfig,
        ramadanAlarmConfig: prefs.ramadanAlarmConfig,
      });
      const kidsCfg = loadKidsDailyReminderConfig();
      if (kidsCfg.enabled) {
        void checkAndTriggerWebKidsReminder(
          kidsCfg,
          currentNow,
          currentCity.timeZone,
          smartContext
        );
      }
    };

    runWebReminderChecks();
    const timer = window.setInterval(runWebReminderChecks, 30000);
    const onVisibility = () => {
      if (document.visibilityState === 'visible') {
        runWebReminderChecks();
      }
    };
    window.addEventListener(SMART_NOTIF_UPDATED_EVENT, runWebReminderChecks);
    document.addEventListener('visibilitychange', onVisibility);

    return () => {
      window.clearInterval(timer);
      window.removeEventListener(SMART_NOTIF_UPDATED_EVENT, runWebReminderChecks);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [
    now,
    currentCity,
    schedule,
    prefs.mazhab,
    prefs.method,
    prefs.use24Hour,
    prefs.alarmConfig,
    prefs.ramadanAlarmConfig,
  ]);

  // Keep Android Home-Screen Widget & Status Bar Prayer Time synchronized
  const [hijriOffsetVersion, setHijriOffsetVersion] = useState(() => loadHijriDayOffset());
  useEffect(() => {
    const onHijriChanged = () => setHijriOffsetVersion(loadHijriDayOffset());
    window.addEventListener(HIJRI_OFFSET_UPDATED_EVENT, onHijriChanged);
    window.addEventListener('storage', onHijriChanged);
    return () => {
      window.removeEventListener(HIJRI_OFFSET_UPDATED_EVENT, onHijriChanged);
      window.removeEventListener('storage', onHijriChanged);
    };
  }, []);

  const widgetSyncMinuteKey = `${currentCity.id}-${prefs.mazhab}-${prefs.method}-${prefs.use24Hour}-${statusBarPrayerEnabled}-${schedule.currentPrayerId}-${schedule.nextPrayerTime.getTime()}-${hijriOffsetVersion}`;
  useEffect(() => {
    const payload = buildPrayerWidgetPayload(
      currentCity,
      schedule,
      now,
      prefs.use24Hour,
      statusBarPrayerEnabled
    );
    void syncNativePrayerWidgetAndStatusBar(payload);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [widgetSyncMinuteKey]);

  const handleEnterFromSplash = useCallback(() => {
    setHasEnteredApp(true);
    const latest = getActiveAdsConfig();
    if (
      latest.enabled &&
      latest.placements.showAppOpenAd &&
      latest.placements.appOpenOnColdStart
    ) {
      window.setTimeout(() => {
        void triggerAppOpenAd(() => setAppOpenAdOpen(true));
      }, 220);
    }
  }, []);

  const handleTestAlarm = useCallback(async () => {
    await unlockAlarmAudio();
    const title = 'টেস্ট নামাজের এলার্ম';
    const message = `${currentCity.nameBn} · এলার্ম সিস্টেম সঠিকভাবে কাজ করছে`;
    const soundType = prefs.alarmConfig.soundType;
    setActiveAlarmBanner({title, message});
    if (isNativeNotificationPluginAvailable()) {
      const nativeSound = soundType.startsWith('custom:')
        ? ('silent' as const)
        : soundType;
      const sent = await sendTestNativePrayerAlarmNotification({
        title,
        body: message,
        soundType: nativeSound,
        targetTab: 'prayers',
      });
      if (!sent || soundType.startsWith('custom:')) {
        void playPrayerAlarmSound(soundType);
      }
    } else {
      void playPrayerAlarmSound(soundType);
      if (prefs.alarmConfig.browserNotifications) {
        showBrowserPrayerNotification(title, message);
      }
    }
  }, [currentCity.nameBn, prefs.alarmConfig.soundType, prefs.alarmConfig.browserNotifications]);

  const handleTestJamaatAlarm = useCallback(
    async (prayerKey: FardPrayerKey) => {
      await unlockAlarmAudio();
      const jCfg = prefs.jamaatConfig || DEFAULT_JAMAAT_CONFIG;
      const setting = jCfg.prayers[prayerKey];
      const isFriday = getDatePartsInTimeZone(new Date(), currentCity.timeZone).weekday === 5;
      const {title, body: message} = buildJamaatNotificationText({
        prayerKey,
        cityNameBn: currentCity.nameBn,
        timeStr: setting.time,
        minutesBefore: setting.minutesBefore,
        use24Hour: prefs.use24Hour,
        isFriday,
      });
      setActiveAlarmBanner({title, message});
      if (isNativeNotificationPluginAvailable()) {
        const nativeSound = setting.soundType.startsWith('custom:')
          ? ('silent' as const)
          : setting.soundType;
        const sent = await sendTestNativeJamaatNotification({
          title,
          body: message,
          soundType: nativeSound,
          prayerKey,
        });
        if (!sent || setting.soundType.startsWith('custom:')) {
          void playPrayerAlarmSound(setting.soundType);
        }
      } else {
        void playPrayerAlarmSound(setting.soundType);
        if (jCfg.browserNotifications) {
          showBrowserPrayerNotification(title, message, 'prayers');
        }
      }
    },
    [currentCity.nameBn, currentCity.timeZone, prefs.jamaatConfig, prefs.use24Hour]
  );

  const handleTestRamadanAlarm = useCallback(
    async (event: RamadanEventKey) => {
      await unlockAlarmAudio();
      const cfg = prefs.ramadanAlarmConfig[event];
      const title =
        event === 'sehri' ? 'টেস্ট সাহরী এলার্ম' : 'টেস্ট ইফতার এলার্ম';
      const message =
        event === 'sehri'
          ? `${currentCity.nameBn} · সাহরীর স্বতন্ত্র এলার্ম সঠিকভাবে কাজ করছে`
          : `${currentCity.nameBn} · ইফতারের স্বতন্ত্র এলার্ম সঠিকভাবে কাজ করছে`;
      setActiveAlarmBanner({title, message});
      if (isNativeNotificationPluginAvailable()) {
        const nativeSound = cfg.soundType.startsWith('custom:')
          ? ('silent' as const)
          : cfg.soundType;
        const sent = await sendTestNativePrayerAlarmNotification({
          title,
          body: message,
          soundType: nativeSound,
          targetTab: 'ramadan',
        });
        if (!sent || cfg.soundType.startsWith('custom:')) {
          void playPrayerAlarmSound(cfg.soundType);
        }
      } else {
        void playPrayerAlarmSound(cfg.soundType);
        if (prefs.ramadanAlarmConfig.browserNotifications) {
          showBrowserPrayerNotification(title, message);
        }
      }
    },
    [currentCity.nameBn, prefs.ramadanAlarmConfig]
  );

  const handleUploadCustomSound = useCallback(async (file: File) => {
    await unlockAlarmAudio();
    const saved = await saveCustomAlarmSound(file);
    setCustomSounds((prev) => [saved, ...prev]);
  }, []);

  const handleDeleteCustomSound = useCallback(async (id: string) => {
    await deleteCustomAlarmSound(id);
    setCustomSounds((prev) => prev.filter((item) => item.id !== id));
    const targetVal = `custom:${id}` as AlarmSoundType;
    setPrefs((prev) => {
      const nextPrayerSounds = {...(prev.alarmConfig.prayerSounds || {})};
      (Object.keys(nextPrayerSounds) as FardPrayerKey[]).forEach((k) => {
        if (nextPrayerSounds[k] === targetVal) {
          delete nextPrayerSounds[k];
        }
      });
      const currentJamaat = prev.jamaatConfig || DEFAULT_JAMAAT_CONFIG;
      const nextJamaatPrayers = {...currentJamaat.prayers};
      (Object.keys(nextJamaatPrayers) as FardPrayerKey[]).forEach((k) => {
        if (nextJamaatPrayers[k].soundType === targetVal) {
          nextJamaatPrayers[k] = {
            ...nextJamaatPrayers[k],
            soundType: k === 'maghrib' ? 'azan-chime' : 'gentle-bell',
          };
        }
      });
      return {
        ...prev,
        alarmConfig: {
          ...prev.alarmConfig,
          soundType:
            prev.alarmConfig.soundType === targetVal
              ? 'azan-chime'
              : prev.alarmConfig.soundType,
          prayerSounds: nextPrayerSounds,
        },
        jamaatConfig: {
          ...currentJamaat,
          prayers: nextJamaatPrayers,
        },
        ramadanAlarmConfig: {
          ...prev.ramadanAlarmConfig,
          sehri: {
            ...prev.ramadanAlarmConfig.sehri,
            soundType:
              prev.ramadanAlarmConfig.sehri.soundType === targetVal
                ? 'gentle-bell'
                : prev.ramadanAlarmConfig.sehri.soundType,
          },
          iftar: {
            ...prev.ramadanAlarmConfig.iftar,
            soundType:
              prev.ramadanAlarmConfig.iftar.soundType === targetVal
                ? 'azan-chime'
                : prev.ramadanAlarmConfig.iftar.soundType,
          },
        },
      };
    });
  }, []);

  const handlePreviewSound = useCallback((soundType: AlarmSoundType) => {
    void unlockAlarmAudio().then(() => playPrayerAlarmSound(soundType));
  }, []);

  const handleSelectCustomCity = useCallback((customCity: CityLocation) => {
    setPrefs((prev) => ({
      ...prev,
      cityId: customCity.id,
      customGpsCity: customCity,
    }));
    setLocationAccuracyM(null);
    setLocationNotice(`${customCity.nameBn} অবস্থান হিসেবে সেট করা হয়েছে।`);
    setTimeout(() => setLocationNotice(null), 4000);
  }, []);

  const handleBackupRestored = useCallback(() => {
    try {
      const savedPrefs = localStorage.getItem('noor_user_prefs');
      if (savedPrefs) {
        const parsed = JSON.parse(savedPrefs);
        const {adConfig: _ignoredLegacyAdConfig, ...safeParsed} = parsed;
        setPrefs({
          ...DEFAULT_PREFS,
          ...safeParsed,
          widgets: {...DEFAULT_PREFS.widgets, ...(safeParsed.widgets || {})},
          alarmConfig: {
            ...DEFAULT_PREFS.alarmConfig,
            ...(safeParsed.alarmConfig || {}),
            prayers: {
              ...DEFAULT_PREFS.alarmConfig.prayers,
              ...(safeParsed.alarmConfig?.prayers || {}),
            },
            prayerSounds: {
              ...(DEFAULT_PREFS.alarmConfig.prayerSounds || {}),
              ...(safeParsed.alarmConfig?.prayerSounds || {}),
            },
            prayerMinutesBefore: {
              ...(DEFAULT_PREFS.alarmConfig.prayerMinutesBefore || {}),
              ...(safeParsed.alarmConfig?.prayerMinutesBefore || {}),
            },
          },
          ramadanAlarmConfig: {
            ...DEFAULT_PREFS.ramadanAlarmConfig,
            ...(safeParsed.ramadanAlarmConfig || {}),
            sehri: {
              ...DEFAULT_PREFS.ramadanAlarmConfig.sehri,
              ...(safeParsed.ramadanAlarmConfig?.sehri || {}),
            },
            iftar: {
              ...DEFAULT_PREFS.ramadanAlarmConfig.iftar,
              ...(safeParsed.ramadanAlarmConfig?.iftar || {}),
            },
          },
        });
      }
      const savedAmal = localStorage.getItem('noor_amal_tracker');
      if (savedAmal) {
        setAmalByDate(JSON.parse(savedAmal));
      }
    } catch {
      // ignore parse errors
    }
    window.dispatchEvent(new Event(TASBIH_HISTORY_EVENT));
    window.dispatchEvent(new Event(QURAN_RESUME_EVENT));
    window.dispatchEvent(
      new CustomEvent(HIJRI_OFFSET_UPDATED_EVENT, {detail: loadHijriDayOffset()})
    );
    window.dispatchEvent(new Event('storage'));
  }, []);

  const handleToggleAmal = useCallback((key: keyof AmalDayRecord) => {
    const activeDayKey = todayKeyRef.current;
    setAmalByDate((prev) => {
      const current = prev[activeDayKey] || EMPTY_AMAL;
      const next = {
        ...prev,
        [activeDayKey]: {...current, [key]: !current[key]},
      };
      try {
        localStorage.setItem('noor_amal_tracker', JSON.stringify(next));
        void cancelTodayNightCheckInIfRecorded(new Date(), alarmRuntimeRef.current.timeZone);
      } catch {
        // ignore
      }
      return next;
    });
  }, []);

  const handleOpenSettings = useCallback(() => setSettingsOpen(true), []);
  const handleOpenGlobalSearch = useCallback(() => setGlobalSearchOpen(true), []);
  const handleShareCard = useCallback((payload: ShareCardPayload) => {
    setShareCardPayload(payload);
  }, []);

  const handleDetectGps = useCallback(() => {
    if (!navigator.geolocation) {
      setLocationNotice('আপনার ব্রাউজারে জিপিএস সুবিধা পাওয়া যায়নি।');
      return;
    }
    setIsLocating(true);
    setLocationNotice(null);

    let bestPos: GeolocationPosition | null = null;
    let settled = false;
    let watchId: number | null = null;
    let settleTimer: number | null = null;

    const finalizeGps = async (pos: GeolocationPosition) => {
      if (settled) return;
      settled = true;
      if (watchId !== null) navigator.geolocation.clearWatch(watchId);
      if (settleTimer !== null) window.clearTimeout(settleTimer);

      const {latitude, longitude, accuracy} = pos.coords;
      const localTz = Intl.DateTimeFormat().resolvedOptions().timeZone || 'Asia/Dhaka';
      const areaName = await reverseGeocodeArea(latitude, longitude);
      const gpsCity: CityLocation = {
        id: 'gps-current',
        nameBn: areaName ? `${areaName} (GPS)` : 'বর্তমান অবস্থান (GPS)',
        nameEn: areaName || 'Current GPS',
        lat: latitude,
        lng: longitude,
        country: 'লাইভ লোকেশন',
        timeZone: localTz,
        isCustomGps: true,
      };
      setPrefs((prev) => ({
        ...prev,
        cityId: gpsCity.id,
        customGpsCity: gpsCity,
      }));
      setLocationAccuracyM(accuracy);
      setIsLocating(false);

      if (accuracy > 2000) {
        const kmErr = (accuracy / 1000).toFixed(1);
        setLocationNotice(
          `সতর্কতা: ব্রাউজার/আইএসপি নেটওয়ার্কের কারণে অবস্থানে প্রায় ${toBengaliDigits(
            kmErr
          )} কি.মি. ত্রুটি রয়েছে (${areaName || 'অজানা এলাকা'})। সঠিক এলাকার জন্য "এলাকা খুঁজুন" (যেমন: মোহাম্মদপুর, ঢাকা) বা ম্যাপে "পিন সেট করুন" ব্যবহার করুন।`
        );
      } else {
        setLocationNotice(
          `সঠিক অবস্থান নির্ণয় হয়েছে: ${areaName || 'বর্তমান জিপিএস'} (±${toBengaliDigits(
            Math.round(accuracy)
          )} মি.)`
        );
        setTimeout(() => setLocationNotice(null), 4500);
      }
    };

    watchId = navigator.geolocation.watchPosition(
      (pos) => {
        if (!bestPos || pos.coords.accuracy < bestPos.coords.accuracy) {
          bestPos = pos;
        }
        if (pos.coords.accuracy <= 80) {
          void finalizeGps(pos);
        }
      },
      () => {
        if (bestPos) {
          void finalizeGps(bestPos);
          return;
        }
        if (settled) return;
        settled = true;
        if (watchId !== null) navigator.geolocation.clearWatch(watchId);
        if (settleTimer !== null) window.clearTimeout(settleTimer);
        setIsLocating(false);
        setLocationNotice(
          'অবস্থানের অনুমতি পাওয়া যায়নি। অনুগ্রহ করে "এলাকা খুঁজুন" বা শহরের তালিকা থেকে এলাকা বেছে নিন।'
        );
        setTimeout(() => setLocationNotice(null), 4500);
      },
      {enableHighAccuracy: true, maximumAge: 0, timeout: 12000}
    );

    settleTimer = window.setTimeout(() => {
      if (bestPos) {
        void finalizeGps(bestPos);
      } else if (!settled) {
        settled = true;
        if (watchId !== null) navigator.geolocation.clearWatch(watchId);
        setIsLocating(false);
        setLocationNotice('জিপিএস সিগন্যাল পেতে সময় লাগছে। "এলাকা খুঁজুন" থেকে সঠিক এলাকা বেছে নিন।');
        setTimeout(() => setLocationNotice(null), 4500);
      }
    }, 4500);
  }, []);

  const handleNavigate = useCallback(
    (
      tab: AppTab,
      options?: {
        surahId?: number;
        ayah?: number;
        searchQuery?: string;
        subTab?: NavSubTab;
      }
    ) => {
      const currentTab = activeTabRef.current;
      if (tab === 'dashboard') {
        tabHistoryRef.current = [];
      } else if (tab !== currentTab) {
        if (currentTab !== 'dashboard') {
          const prevEntry: TabHistoryEntry = {
            tab: currentTab,
            surahId: quranInitialSurahRef.current,
            ayah: quranInitialAyahRef.current,
            searchQuery: tabInitialSearchQueryRef.current,
            subTab: tabInitialSubTabRef.current,
          };
          tabHistoryRef.current = [
            ...tabHistoryRef.current.filter(
              (item) => item.tab !== currentTab && item.tab !== tab
            ),
            prevEntry,
          ].slice(-MAX_BACK_HISTORY_PAGES);
        }
      }

      if (options?.surahId !== undefined) {
        setQuranInitialSurah(options.surahId);
        setQuranInitialAyah(options.ayah);
      } else if (tab !== 'quran') {
        setQuranInitialAyah(undefined);
      }
      setTabInitialSearchQuery(options?.searchQuery);
      setTabInitialSubTab(options?.subTab);
      if (tab !== currentTab) {
        tabSwitchCountRef.current += 1;
        recordTabSwitchForAds();
        const currentConfig = getActiveAdsConfig();
        if (
          currentConfig.enabled &&
          currentConfig.placements.showInterstitial &&
          tabSwitchCountRef.current %
            currentConfig.placements.interstitialEveryTabSwitches ===
            0
        ) {
          void triggerInterstitialAd(() => setInterstitialOpen(true));
        }
      }
      setActiveTab(tab);
      setMobileMenuOpen(false);
      window.scrollTo({top: 0, behavior: 'smooth'});
    },
    []
  );

  const handleKidsSectionSwitch = useCallback(() => {
    kidsSectionSwitchCountRef.current += 1;
    recordTabSwitchForAds();
    const currentConfig = getActiveAdsConfig();
    if (
      currentConfig.enabled &&
      currentConfig.placements.showInterstitial &&
      kidsSectionSwitchCountRef.current >= 3 &&
      canShowInterstitialAd(60)
    ) {
      kidsSectionSwitchCountRef.current = 0;
      void triggerInterstitialAd(() => setInterstitialOpen(true), {
        minCooldownSeconds: 60,
      });
    }
  }, []);

  const handleConfirmExit = useCallback(async () => {
    setExitConfirmOpen(false);
    const exitedNative = await exitApplicationCleanly();
    if (exitedNative) return;
    bypassExitPromptRef.current = true;
    window.close();
    window.history.go(-2);
    window.setTimeout(() => {
      bypassExitPromptRef.current = false;
      setExitNotice(
        'বের হতে অনুগ্রহ করে ফোনের হোম বোতাম চাপুন অথবা ব্রাউজার ট্যাবটি বন্ধ করুন।'
      );
      window.setTimeout(() => setExitNotice(null), 4000);
    }, 350);
  }, []);

  const exitConfirmDialog = exitConfirmOpen ? (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="exit-app-dialog-title"
      className="fixed inset-0 z-[70] bg-black/55 backdrop-blur-sm flex items-center justify-center p-4"
      onClick={() => setExitConfirmOpen(false)}
    >
      <div
        className="w-full max-w-sm rounded-2xl border border-stone-200 dark:border-emerald-900/80 bg-white dark:bg-[#121C19] p-6 shadow-2xl space-y-5"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start gap-3.5">
          <span className="w-11 h-11 rounded-2xl bg-amber-50 dark:bg-amber-950/50 border border-amber-200 dark:border-amber-900/60 text-amber-700 dark:text-amber-400 flex items-center justify-center shrink-0">
            <LogOut className="w-5 h-5" />
          </span>
          <div className="space-y-1">
            <h2
              id="exit-app-dialog-title"
              className="text-base sm:text-lg font-bold text-stone-900 dark:text-stone-100"
            >
              অ্যাপ থেকে বের হতে চান?
            </h2>
            <p className="text-xs sm:text-sm text-stone-600 dark:text-stone-300 leading-relaxed">
              আপনি কি নিশ্চিত যে <span className="font-semibold">Nur - al islam</span> থেকে বের হয়ে যেতে চান? আপনার সকল আমল, তাসবিহ ও কুরআন রিজিউম তথ্য সংরক্ষিত থাকবে।
            </p>
          </div>
        </div>

        <div className="flex items-center justify-end gap-2.5 pt-1">
          <button
            type="button"
            onClick={() => setExitConfirmOpen(false)}
            className="min-h-[42px] px-4 py-2 rounded-xl border border-stone-200 dark:border-emerald-900/70 bg-stone-50 dark:bg-[#0F1815] text-stone-700 dark:text-stone-200 hover:bg-stone-100 dark:hover:bg-emerald-950/60 text-xs sm:text-sm font-semibold transition-colors"
          >
            না, থাকুন
          </button>
          <button
            type="button"
            onClick={() => void handleConfirmExit()}
            className="min-h-[42px] px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs sm:text-sm font-semibold transition-colors shadow-sm"
          >
            হ্যাঁ, বের হোন
          </button>
        </div>
      </div>
    </div>
  ) : null;

  if (!hasEnteredApp) {
    return (
      <>
        <AppLaunchSplash
          city={currentCity}
          schedule={schedule}
          use24Hour={prefs.use24Hour}
          onEnter={handleEnterFromSplash}
        />
        {exitConfirmDialog}
      </>
    );
  }

  const navItems: {id: AppTab; label: string; icon: React.ReactNode}[] = [
    {id: 'dashboard', label: 'ড্যাশবোর্ড', icon: <LayoutDashboard className="w-4 h-4" />},
    {id: 'prayers', label: 'নামাজের সময়', icon: <Clock className="w-4 h-4" />},
    {id: 'qibla', label: 'কিবলা কম্পাস', icon: <Compass className="w-4 h-4" />},
    {id: 'quran', label: 'কুরআন তিলাওয়াত', icon: <BookOpen className="w-4 h-4" />},
    {id: 'qaida', label: 'নূরানি ক্বায়দা ও মাখরাজ', icon: <GraduationCap className="w-4 h-4" />},
    {id: 'tasbih', label: 'জিকির ও তাসবিহ', icon: <RotateCw className="w-4 h-4" />},
    {id: 'adhkar', label: 'সকাল-সন্ধ্যার আযকার', icon: <Sunrise className="w-4 h-4" />},
    {id: 'duas', label: 'প্রতিদিনের দোয়া', icon: <HandHeart className="w-4 h-4" />},
    {id: 'asmaulhusna', label: 'আল্লাহর ৯৯ নাম', icon: <Sparkles className="w-4 h-4" />},
    {id: 'qaza', label: 'কাযা হিসাব', icon: <ListChecks className="w-4 h-4" />},
    {id: 'salahguide', label: 'নামাজ ও জানাযা গাইড', icon: <BookOpenCheck className="w-4 h-4" />},
    {id: 'quizhadith', label: 'কুইজ ও হাদিস', icon: <HelpCircle className="w-4 h-4" />},
    {id: 'hajjguide', label: 'হজ, উমরাহ ও ফিতরা', icon: <Tent className="w-4 h-4" />},
    {id: 'calendar', label: 'হিজরি ক্যালেন্ডার', icon: <Calendar className="w-4 h-4" />},
    {id: 'sunnah', label: 'সুন্নাহ ও নফল ওয়াক্ত', icon: <SunMedium className="w-4 h-4" />},
    {id: 'faraid', label: 'উত্তরাধিকার (ফারায়েজ)', icon: <Scale className="w-4 h-4" />},
    {id: 'seerah', label: 'সীরাত ও নবীগণের জীবনী', icon: <Milestone className="w-4 h-4" />},
    {id: 'masail', label: 'মাসআলা ও ফতোয়া', icon: <BookMarked className="w-4 h-4" />},
    {id: 'cardmaker', label: 'ইসলামিক কার্ড মেকার', icon: <ImageIcon className="w-4 h-4" />},
    {id: 'ramadan', label: 'রমজান ক্যালেন্ডার', icon: <CalendarDays className="w-4 h-4" />},
    {id: 'zakat', label: 'যাকাত ক্যালকুলেটর', icon: <Coins className="w-4 h-4" />},
    {id: 'mosques', label: 'স্থানীয় মসজিদ', icon: <MapPin className="w-4 h-4" />},
    {id: 'journal', label: 'দোয়ার ডায়েরি ও সদকা', icon: <NotebookPen className="w-4 h-4" />},
    {id: 'safar', label: 'সফর ও অসুস্থের নামাজ', icon: <Luggage className="w-4 h-4" />},
    {id: 'babynames', label: 'ইসলামি শিশুদের নাম', icon: <Baby className="w-4 h-4" />},
    {id: 'marital', label: 'আদর্শ দাম্পত্য ও সম্পর্ক', icon: <HeartHandshake className="w-4 h-4" />},
    {id: 'ruqyah', label: 'রুকইয়াহ ও মানসিক প্রশান্তি', icon: <HeartPulse className="w-4 h-4" />},
    {id: 'family', label: 'পারিবারিক তরবিয়ত ও মা-বাবা', icon: <Users className="w-4 h-4" />},
    {id: 'kids', label: 'ছোটদের ইসলামি শিক্ষা', icon: <Award className="w-4 h-4" />},
    {id: 'privacy', label: 'গোপনীয়তা ও শর্তাবলি', icon: <ShieldCheck className="w-4 h-4" />},
  ];

  const topNavLinks: {id: AppTab; label: string}[] = [
    {id: 'dashboard', label: 'ড্যাশবোর্ড'},
    {id: 'prayers', label: 'নামাজ'},
    {id: 'quran', label: 'কুরআন'},
    {id: 'ramadan', label: 'রমজান'},
    {id: 'mosques', label: 'মসজিদ'},
  ];

  const mobileTabs: {id: AppTab; label: string; icon: React.ReactNode}[] = [
    {id: 'dashboard', label: 'হোম', icon: <LayoutDashboard className="w-5 h-5" />},
    {id: 'prayers', label: 'নামাজ', icon: <Clock className="w-5 h-5" />},
    {id: 'quran', label: 'কুরআন', icon: <BookOpen className="w-5 h-5" />},
    {id: 'mosques', label: 'মসজিদ', icon: <MapPin className="w-5 h-5" />},
  ];

  const appContent = (
    <div className="noor-app-shell min-h-screen flex flex-col text-stone-900 dark:text-stone-100 transition-colors duration-500">
      {/* Clean 3-Zone Top Bar */}
      <header className="noor-header-bar sticky top-0 z-30 h-12 lg:h-16 border-b border-stone-200/90 dark:border-emerald-950/70 lg:backdrop-blur-md">
        <div className="max-w-[1440px] mx-auto h-full px-4 sm:px-6 flex items-center justify-between gap-8">
          {/* Zone 1: Brand Logo & Wordmark */}
          <button
            type="button"
            onClick={() => handleNavigate('dashboard')}
            className="inline-flex items-center gap-2.5 text-lg sm:text-xl font-bold tracking-tight text-emerald-800 dark:text-emerald-300 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <img
              src="/pwa-192x192.png"
              alt="Nur - al islam"
              referrerPolicy="no-referrer"
              className="w-8 h-8 lg:w-9 lg:h-9 rounded-xl object-cover border border-emerald-700/20 shadow-sm shrink-0"
            />
            <span>Nur - al islam</span>
          </button>

          {/* Zone 2: 5 concise single-line text nav links */}
          <nav className="hidden lg:flex items-center gap-6 text-sm font-medium text-stone-600 dark:text-stone-300">
            {topNavLinks.map((link) => (
              <button
                key={link.id}
                type="button"
                onClick={() => handleNavigate(link.id)}
                className={`whitespace-nowrap shrink-0 py-1 transition-colors border-b-2 ${
                  activeTab === link.id
                    ? 'text-emerald-700 dark:text-emerald-400 border-emerald-700 dark:border-emerald-400 font-semibold'
                    : 'border-transparent hover:text-stone-900 dark:hover:text-white'
                }`}
              >
                {link.label}
              </button>
            ))}
          </nav>

          {/* Zone 3: Global Search & Theme Action */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setGlobalSearchOpen(true)}
              className="min-h-[36px] lg:min-h-[40px] inline-flex items-center gap-2 px-3 py-1.5 rounded-xl border border-stone-200 dark:border-emerald-900/70 bg-stone-50 dark:bg-[#121C19] hover:bg-stone-100 dark:hover:bg-emerald-950/60 text-stone-700 dark:text-stone-200 text-xs sm:text-sm font-medium transition-colors whitespace-nowrap shrink-0"
              aria-label="পার্সোনাল গ্লোবাল সার্চ খুলুন"
            >
              <Search className="w-4 h-4 text-emerald-700 dark:text-emerald-400" />
              <span className="hidden sm:inline">সার্চ</span>
              <kbd className="hidden xl:inline-block text-[10px] px-1.5 py-0.5 rounded bg-stone-200/80 dark:bg-emerald-950 text-stone-500 dark:text-stone-400 font-sans">
                Ctrl+K
              </kbd>
            </button>

            <button
              type="button"
              onClick={() =>
                setPrefs((p) => {
                  const nextDark = !p.isDark;
                  return {
                    ...p,
                    isDark: nextDark,
                    themePreset: nextDark
                      ? isDarkThemePreset(p.themePreset)
                        ? p.themePreset
                        : 'midnight-dark'
                      : p.themePreset && !isDarkThemePreset(p.themePreset)
                        ? p.themePreset
                        : 'madina-green',
                  };
                })
              }
              className="min-h-[36px] lg:min-h-[40px] inline-flex items-center gap-2 px-3.5 py-1.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 dark:bg-emerald-600 dark:hover:bg-emerald-500 text-white text-xs sm:text-sm font-medium transition-colors whitespace-nowrap shrink-0"
            >
              {prefs.isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
              <span>{prefs.isDark ? 'লাইট মোড' : 'ডার্ক মোড'}</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Workspace */}
      <div className="flex-1 max-w-[1440px] w-full mx-auto flex gap-6 px-4 sm:px-6 py-5 pb-20 lg:pb-8">
        {/* Desktop Sidebar */}
        <aside className="hidden lg:flex flex-col justify-between w-64 shrink-0 sticky top-22 self-start max-h-[calc(100vh-6rem)] overflow-y-auto space-y-5">
          <div className="space-y-4">
            {/* Compact User & Location Control */}
            <div className="rounded-2xl border border-stone-200/90 dark:border-emerald-950/70 bg-white dark:bg-[#121C19] p-4 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5 min-w-0">
                  <span className="w-9 h-9 rounded-full bg-emerald-700 text-white font-bold text-sm flex items-center justify-center shrink-0">
                    {prefs.userName.slice(0, 1) || 'ন'}
                  </span>
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-stone-900 dark:text-stone-100 truncate">
                      {prefs.userName}
                    </p>
                    <p className="text-xs text-stone-500 dark:text-stone-400 truncate">
                      {formatShortGregorianBn(now, currentCity.timeZone)}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setSettingsOpen(true)}
                  className="p-2 rounded-lg text-stone-500 hover:bg-stone-100 dark:hover:bg-emerald-950/50 transition-colors"
                  aria-label="সেটিংস খুলুন"
                >
                  <SlidersHorizontal className="w-4 h-4" />
                </button>
              </div>

              <select
                value={currentCity.id}
                onChange={(e) => {
                  setLocationAccuracyM(null);
                  setPrefs((p) => ({
                    ...p,
                    cityId: e.target.value,
                    customGpsCity: null,
                  }));
                }}
                aria-label="শহর নির্বাচন করুন"
                className="w-full min-h-[38px] px-2.5 rounded-xl border border-stone-200 dark:border-emerald-900/70 bg-stone-50 dark:bg-[#0F1815] text-xs font-medium text-stone-800 dark:text-stone-200"
              >
                {currentCity.isCustomGps && (
                  <option value={currentCity.id}>{currentCity.nameBn}</option>
                )}
                {PRESET_CITIES.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.nameBn}
                  </option>
                ))}
              </select>

              <PWAInstallButton compact />
            </div>

            {/* Full 8-Module Navigation */}
            <nav className="rounded-2xl border border-stone-200/90 dark:border-emerald-950/70 bg-white dark:bg-[#121C19] p-2 space-y-1">
              {navItems.map((item) => {
                const active = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleNavigate(item.id)}
                    className={`w-full min-h-[42px] flex items-center gap-3 px-3.5 py-2 rounded-xl text-sm font-medium transition-colors whitespace-nowrap ${
                      active
                        ? 'bg-emerald-700 dark:bg-emerald-600 text-white'
                        : 'text-stone-700 dark:text-stone-300 hover:bg-stone-100 dark:hover:bg-emerald-950/50'
                    }`}
                  >
                    {item.icon}
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </nav>
          </div>

          {/* Sidebar Ad Placement */}
          <AdBanner variant="sidebar" />
        </aside>

        {/* Main Content Viewport */}
        <main
          className={`flex-1 min-w-0 space-y-4 ${
            nativeBannerTakenOver ? 'pb-20 lg:pb-16' : ''
          }`}
        >
          {activeAlarmBanner && (
            <div className="rounded-2xl border border-emerald-300 dark:border-emerald-700 bg-emerald-700 text-white px-4 py-3 shadow-md flex items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <span className="w-9 h-9 rounded-xl bg-white/15 flex items-center justify-center shrink-0">
                  <Bell className="w-5 h-5" />
                </span>
                <div className="min-w-0">
                  <p className="text-sm font-bold truncate">{activeAlarmBanner.title}</p>
                  <p className="text-xs text-emerald-100 truncate">{activeAlarmBanner.message}</p>
                </div>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    stopPrayerAlarmSound();
                    setActiveAlarmBanner(null);
                  }}
                  className="min-h-[36px] px-3 rounded-xl bg-white/20 hover:bg-white/30 text-xs font-semibold transition-colors whitespace-nowrap"
                >
                  সাউন্ড থামান
                </button>
                <button
                  type="button"
                  onClick={() => {
                    stopPrayerAlarmSound();
                    setActiveAlarmBanner(null);
                  }}
                  aria-label="এলার্ম বন্ধ করুন"
                  className="min-h-[36px] min-w-[36px] rounded-xl bg-white/15 hover:bg-white/25 flex items-center justify-center shrink-0 transition-colors"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}

          {locationNotice && (
            <div className="rounded-xl border border-emerald-200 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/60 px-4 py-2.5 text-xs sm:text-sm text-emerald-900 dark:text-emerald-200">
              {locationNotice}
            </div>
          )}

          {activeTab === 'dashboard' && (
            <DashboardView
              now={now}
              userName={prefs.userName}
              city={currentCity}
              schedule={schedule}
              use24Hour={prefs.use24Hour}
              amalRecord={todayAmal}
              amalByDate={amalByDate}
              onToggleAmal={handleToggleAmal}
              widgets={prefs.widgets}
              alarmEnabled={prefs.alarmConfig.enabled}
              waqtAmbienceEnabled={prefs.waqtAmbienceEnabled !== false}
              themePreset={prefs.themePreset}
              onNavigate={handleNavigate}
              onOpenSettings={handleOpenSettings}
              onOpenGlobalSearch={handleOpenGlobalSearch}
              onDetectGps={handleDetectGps}
              onShareCard={handleShareCard}
              isLocating={isLocating}
            />
          )}

          {activeTab !== 'dashboard' && (
            <Suspense
              fallback={
                <div className="min-h-[320px] rounded-2xl border border-stone-200/80 dark:border-emerald-950/60 bg-white/90 dark:bg-[#121C19] flex flex-col items-center justify-center gap-3 p-8 text-center">
                  <Loader2 className="w-7 h-7 animate-spin text-emerald-700 dark:text-emerald-400" />
                  <p className="text-xs sm:text-sm font-medium text-stone-600 dark:text-stone-300">
                    পৃষ্ঠা লোড হচ্ছে...
                  </p>
                </div>
              }
            >
              {activeTab === 'prayers' && (
                <PrayerTimesView
                  now={now}
                  city={currentCity}
                  mazhab={prefs.mazhab}
                  method={prefs.method}
                  use24Hour={prefs.use24Hour}
                  schedule={schedule}
                  alarmConfig={prefs.alarmConfig}
                  jamaatConfig={activeJamaatConfig}
                  customSounds={customSounds}
                  onUpdateAlarmConfig={(updater) =>
                    setPrefs((p) => ({...p, alarmConfig: updater(p.alarmConfig)}))
                  }
                  onUpdateJamaatConfig={(updater) =>
                    setPrefs((p) => ({
                      ...p,
                      jamaatConfig: updater(p.jamaatConfig || DEFAULT_JAMAAT_CONFIG),
                    }))
                  }
                  onUploadCustomSound={handleUploadCustomSound}
                  onDeleteCustomSound={handleDeleteCustomSound}
                  onPreviewSound={handlePreviewSound}
                  onStopSound={stopPrayerAlarmSound}
                  onTestAlarm={handleTestAlarm}
                  onTestJamaatAlarm={(prayerKey) => void handleTestJamaatAlarm(prayerKey)}
                  onChangeCity={(cityId) => {
                    setLocationAccuracyM(null);
                    setPrefs((p) => ({...p, cityId, customGpsCity: null}));
                  }}
                  onChangeMazhab={(mazhab) => setPrefs((p) => ({...p, mazhab}))}
                  onChangeMethod={(method) => setPrefs((p) => ({...p, method}))}
                  onToggle24Hour={() =>
                    setPrefs((p) => ({...p, use24Hour: !p.use24Hour}))
                  }
                  onDetectGps={handleDetectGps}
                  isLocating={isLocating}
                  statusBarPrayerEnabled={statusBarPrayerEnabled}
                  onToggleStatusBarPrayer={(enabled) => {
                    saveStatusBarPrayerEnabled(enabled);
                    setStatusBarPrayerEnabled(enabled);
                  }}
                />
              )}

              {activeTab === 'qibla' && (
                <QiblaView
                  city={currentCity}
                  qiblaBearing={schedule.qiblaBearing}
                  distanceToKaabaKm={schedule.distanceToKaabaKm}
                  isDark={prefs.isDark}
                  hasMapsApiKey={Boolean(mapsApiKey)}
                  mapsQuotaExceeded={mapsQuotaExceeded}
                  onDetectGps={handleDetectGps}
                  onSelectCustomCity={handleSelectCustomCity}
                  isLocating={isLocating}
                  locationAccuracyM={locationAccuracyM}
                />
              )}

              {activeTab === 'quran' && (
                <QuranView
                  initialSurahId={quranInitialSurah}
                  initialAyah={quranInitialAyah}
                  onShareCard={handleShareCard}
                />
              )}

              {activeTab === 'qaida' && <NooraniQaidaView />}

              {activeTab === 'tasbih' && <TasbihView timeZone={currentCity.timeZone} />}

              {activeTab === 'adhkar' && (
                <AdhkarView now={now} timeZone={currentCity.timeZone} />
              )}

              {activeTab === 'duas' && (
                <DuasView
                  initialSearchQuery={tabInitialSearchQuery}
                  onShareCard={handleShareCard}
                />
              )}

              {activeTab === 'ramadan' && (
                <RamadanView
                  now={now}
                  city={currentCity}
                  mazhab={prefs.mazhab}
                  method={prefs.method}
                  use24Hour={prefs.use24Hour}
                  todaySchedule={schedule}
                  ramadanAlarmConfig={prefs.ramadanAlarmConfig}
                  customSounds={customSounds}
                  onUpdateRamadanAlarmConfig={(updater) =>
                    setPrefs((p) => ({
                      ...p,
                      ramadanAlarmConfig: updater(p.ramadanAlarmConfig),
                    }))
                  }
                  onPreviewSound={handlePreviewSound}
                  onStopSound={stopPrayerAlarmSound}
                  onTestRamadanAlarm={handleTestRamadanAlarm}
                />
              )}

              {activeTab === 'zakat' && <ZakatView />}

              {activeTab === 'asmaulhusna' && (
                <AsmaUlHusnaView initialSearchQuery={tabInitialSearchQuery} />
              )}

              {activeTab === 'qaza' && <QazaTrackerView />}

              {activeTab === 'salahguide' && (
                <SalahGuideView
                  initialSection={
                    tabInitialSubTab?.startsWith('salah-') ? 'salah' : undefined
                  }
                  initialSalahSubTab={
                    tabInitialSubTab === 'salah-duas'
                      ? 'duas'
                      : tabInitialSubTab === 'salah-rules'
                        ? 'rules'
                        : tabInitialSubTab === 'salah-special'
                          ? 'special'
                          : tabInitialSubTab === 'salah-quiz'
                            ? 'quiz'
                            : undefined
                  }
                  initialDuaSearch={tabInitialSearchQuery}
                  onOpenSurah={(surahId) => handleNavigate('quran', {surahId})}
                />
              )}

              {activeTab === 'quizhadith' && (
                <QuizAndHadithView
                  initialSubTab={tabInitialSubTab === 'hadith' ? 'hadith' : undefined}
                  initialQuizCategory={
                    tabInitialSubTab === 'quiz-seerah' ? 'সীরাত ও নবীগণ' : undefined
                  }
                  initialHadithQuery={tabInitialSearchQuery}
                  onShareCard={handleShareCard}
                />
              )}

              {activeTab === 'hajjguide' && <HajjFitraGuideView />}

              {activeTab === 'calendar' && (
                <IslamicCalendarView now={now} city={currentCity} />
              )}

              {activeTab === 'sunnah' && (
                <SunnahRoutineView
                  now={now}
                  city={currentCity}
                  schedule={schedule}
                  use24Hour={prefs.use24Hour}
                />
              )}

              {activeTab === 'faraid' && <FaraidCalculatorView />}

              {activeTab === 'seerah' && (
                <SeerahAndProphetsView
                  onOpenSurah={(surahId) => handleNavigate('quran', {surahId})}
                  onOpenSeerahQuiz={() => handleNavigate('quizhadith', {subTab: 'quiz-seerah'})}
                  onShareCard={handleShareCard}
                />
              )}

              {activeTab === 'masail' && (
                <MasailView initialSearchQuery={tabInitialSearchQuery} />
              )}

              {activeTab === 'cardmaker' && (
                <IslamicCardMakerView initialPayload={cardMakerInitialPayload} />
              )}

              {activeTab === 'mosques' && (
                <MosqueFinderView
                  city={currentCity}
                  isDark={prefs.isDark}
                  hasMapsApiKey={Boolean(mapsApiKey)}
                  mapsQuotaExceeded={mapsQuotaExceeded}
                  onDetectGps={handleDetectGps}
                  onSelectCustomCity={handleSelectCustomCity}
                  isLocating={isLocating}
                  locationAccuracyM={locationAccuracyM}
                />
              )}

              {activeTab === 'journal' && (
                <PersonalDuaAndSadaqahView timeZone={currentCity.timeZone} />
              )}

              {activeTab === 'safar' && (
                <SafarPrayerView initialMazhab={prefs.mazhab} />
              )}

              {activeTab === 'babynames' && (
                <BabyNamesView
                  initialSearchQuery={tabInitialSearchQuery}
                  onShareCard={handleShareCard}
                />
              )}

              {activeTab === 'marital' && (
                <MaritalHarmonyView
                  initialSearchQuery={tabInitialSearchQuery}
                  onShareCard={handleShareCard}
                  onOpenMasail={() => handleNavigate('masail')}
                />
              )}

              {activeTab === 'ruqyah' && (
                <RuqyahAndPeaceView
                  initialSearchQuery={tabInitialSearchQuery}
                  onShareCard={handleShareCard}
                />
              )}

              {activeTab === 'family' && (
                <FamilyTarbiyahView
                  initialSearchQuery={tabInitialSearchQuery}
                  onShareCard={handleShareCard}
                  onOpenMarital={() => handleNavigate('marital')}
                />
              )}

              {activeTab === 'kids' && (
                <KidsIslamicView
                  initialSearchQuery={tabInitialSearchQuery}
                  onShareCard={handleShareCard}
                  onSectionSwitch={handleKidsSectionSwitch}
                />
              )}

              {activeTab === 'privacy' && <PrivacyAndTermsView />}
            </Suspense>
          )}

          {activeTab !== 'dashboard' && activeTab !== 'marital' && activeTab !== 'kids' && (
            <AdBanner variant="inline" />
          )}

          {adsConfig.enabled &&
            adsConfig.placements.showBottomBanner &&
            !adFreeActive &&
            !nativeBannerTakenOver && (
              <div className="pt-2">
                <AdBanner
                  variant="bottom-sticky"
                  nativeBannerTakenOver={nativeBannerTakenOver}
                />
              </div>
            )}
        </main>
      </div>

      {/* Mobile Bottom Thumb Navigation (<= 15% combined sticky height with 48px header) */}
      <nav
        aria-label="মোবাইল নেভিগেশন"
        className="noor-mobile-bottom-nav lg:hidden fixed bottom-0 left-0 right-0 z-40 h-14 bg-white/95 dark:bg-[#0E1714]/95 lg:backdrop-blur-md border-t border-stone-200 dark:border-emerald-950/70 grid grid-cols-5 items-center"
      >
        {mobileTabs.map((tab) => {
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => handleNavigate(tab.id)}
              className={`h-full flex flex-col items-center justify-center gap-0.5 text-[10px] font-medium transition-colors ${
                active
                  ? 'text-emerald-700 dark:text-emerald-400 font-semibold'
                  : 'text-stone-500 dark:text-stone-400'
              }`}
            >
              {tab.icon}
              <span>{tab.label}</span>
            </button>
          );
        })}
        <button
          type="button"
          onClick={() => setMobileMenuOpen(true)}
          className="h-full flex flex-col items-center justify-center gap-0.5 text-[10px] font-medium text-stone-500 dark:text-stone-400"
        >
          <Menu className="w-5 h-5" />
          <span>আরও</span>
        </button>
      </nav>

      {/* Enhanced Mobile "More / All Features" Bottom Sheet Drawer */}
      <MobileAllFeaturesSheet
        isOpen={mobileMenuOpen}
        onClose={() => setMobileMenuOpen(false)}
        navItems={navItems}
        activeTab={activeTab}
        onNavigate={handleNavigate}
        onOpenSettings={() => setSettingsOpen(true)}
        city={currentCity}
        now={now}
        isDark={prefs.isDark}
        onToggleDark={() => setPrefs((p) => ({...p, isDark: !p.isDark}))}
        alarmEnabled={prefs.alarmConfig.enabled}
        onToggleAlarm={() => {
          const nextEnabled = !prefs.alarmConfig.enabled;
          if (nextEnabled) {
            void requestDailyReminderPermission().then((perm) => {
              if (perm === 'granted') {
                setPrefs((curr) => ({
                  ...curr,
                  alarmConfig: {
                    ...curr.alarmConfig,
                    enabled: true,
                    browserNotifications: true,
                  },
                }));
              }
            });
          }
          setPrefs((p) => ({
            ...p,
            alarmConfig: {
              ...p.alarmConfig,
              enabled: nextEnabled,
            },
          }));
        }}
      />

      <GlobalSearchModal
        isOpen={globalSearchOpen}
        onClose={() => setGlobalSearchOpen(false)}
        onNavigate={handleNavigate}
        timeZone={currentCity.timeZone}
      />

      {/* Personalization & Alarm Settings Modal */}
      <PersonalizationModal
        isOpen={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        prefs={prefs}
        onUpdatePrefs={setPrefs}
        customSounds={customSounds}
        onPreviewAppOpen={() => {
          setAppOpenForcePreview(true);
          setAppOpenAdOpen(true);
        }}
        onPreviewInterstitial={() => {
          setInterstitialForcePreview(true);
          setInterstitialOpen(true);
        }}
        onBackupRestored={handleBackupRestored}
        onOpenPrivacy={() => {
          setSettingsOpen(false);
          handleNavigate('privacy');
        }}
      />

      {/* Publisher Full-Screen Interstitial Ad Slot */}
      <InterstitialAdModal
        isOpen={interstitialOpen}
        forcePreview={interstitialForcePreview}
        onClose={() => {
          setInterstitialOpen(false);
          setInterstitialForcePreview(false);
        }}
      />

      {/* Publisher App Open Ad Slot */}
      <AppOpenAdModal
        isOpen={appOpenAdOpen}
        forcePreview={appOpenForcePreview}
        onClose={() => {
          setAppOpenAdOpen(false);
          setAppOpenForcePreview(false);
        }}
      />

      <QuickShareCardModal
        payload={shareCardPayload}
        onClose={() => setShareCardPayload(null)}
        onCustomizeInCardMaker={(payload) => {
          setCardMakerInitialPayload(payload);
          handleNavigate('cardmaker');
        }}
      />

      <OfflineIndicator />

      {exitNotice && (
        <div
          role="status"
          className="fixed bottom-16 lg:bottom-6 left-1/2 -translate-x-1/2 z-[65] max-w-sm w-[calc(100%-2rem)] rounded-xl border border-emerald-700/40 bg-stone-900/95 text-white px-4 py-2.5 text-xs text-center shadow-lg"
        >
          {exitNotice}
        </div>
      )}

      {exitConfirmDialog}
    </div>
  );

  if (!mapsApiKey) {
    return appContent;
  }

  return (
    <APIProvider
      apiKey={mapsApiKey}
      libraries={MAPS_LIBRARIES}
      language="bn"
      region="BD"
    >
      {appContent}
    </APIProvider>
  );
}
