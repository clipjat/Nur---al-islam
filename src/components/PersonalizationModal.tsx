import React, {useEffect, useRef, useState} from 'react';
import {
  Bell,
  Download,
  HardDrive,
  Moon,
  Palette,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  Sun,
  Upload,
  User,
  X,
} from 'lucide-react';
import {
  AlarmSoundType,
  AppThemePreset,
  CalculationMethodKey,
  CustomAlarmSound,
  DashboardWidgetsConfig,
  KidsDailyReminderConfig,
  MazhabType,
  PrayerAlarmConfig,
  SmartNotificationConfig,
  UserPreferences,
  isDarkThemePreset,
} from '../types/islamic';
import {downloadNoorBackupFile, restoreNoorBackupJson} from '../utils/backupRestore';
import {toBengaliDigits} from '../utils/bengali';
import {requestDailyReminderPermission} from '../utils/dailyAmalReminder';
import {
  KIDS_REMINDER_UPDATED_EVENT,
  loadKidsDailyReminderConfig,
  saveKidsDailyReminderConfig,
} from '../utils/kidsDailyReminder';
import {FARD_PRAYER_NAMES_BN, FardPrayerKey} from '../utils/prayerAlarm';
import {CALCULATION_METHODS, PRESET_CITIES} from '../utils/prayerTimes';
import {
  SMART_NOTIF_UPDATED_EVENT,
  loadSmartNotificationConfig,
  saveSmartNotificationConfig,
} from '../utils/smartNotifications';
import {
  ADS_ANALYTICS_UPDATED_EVENT,
  AdConsentDiagnostics,
  getAdConsentDiagnostics,
  isNativeAdMobAvailable,
  openAdPrivacyOptionsForm,
  setNativeBannerSuppressedForModal,
} from '../services/adMobService';
import {AdminAdSettings} from './AdminAdSettings';
import {NativeAlarmReliabilityGuide} from './NativeAlarmReliabilityGuide';

interface PersonalizationModalProps {
  isOpen: boolean;
  onClose: () => void;
  prefs: UserPreferences;
  onUpdatePrefs: (updater: (prev: UserPreferences) => UserPreferences) => void;
  customSounds?: CustomAlarmSound[];
  onPreviewAppOpen?: () => void;
  onPreviewInterstitial?: () => void;
  onBackupRestored?: () => void;
  onOpenPrivacy?: () => void;
}

const WIDGET_LABELS: {key: keyof DashboardWidgetsConfig; label: string}[] = [
  {key: 'showPrayerArc', label: 'নামাজের সময় ও লাইভ কাউন্টডাউন কার্ড'},
  {key: 'showMiniCalendar', label: 'হিজরি ও বাংলা মিনি ক্যালেন্ডার উইজেট'},
  {key: 'showSpecialAmal', label: 'জুমুআ / সূরা কাহফ বিশেষ আমল কার্ড'},
  {key: 'showDuaOfTheDay', label: 'আজকের দোয়া ও দৈনিক আমল নোটিফিকেশন'},
  {key: 'showAdFreeSupport', label: 'অ্যাড-ফ্রি রিডিং ও অ্যাপ সাপোর্ট'},
  {key: 'showQuickGrid', label: 'ইলম ও আমল শর্টকাট গ্রিড'},
  {key: 'showAmalTracker', label: 'দৈনিক আমল ট্র্যাকার উইজেট'},
  {key: 'showAmalAnalytics', label: 'সাপ্তাহিক ও মাসিক আমল অ্যানালিটিক্স'},
  {key: 'showTasbihSummary', label: 'দৈনিক জিকির ও তাসবিহ লগ উইজেট'},
  {key: 'showDailyHadith', label: 'প্রতিদিনের হাদীস উইজেট'},
];

export const PersonalizationModal: React.FC<PersonalizationModalProps> = ({
  isOpen,
  onClose,
  prefs,
  onUpdatePrefs,
  customSounds = [],
  onPreviewAppOpen,
  onPreviewInterstitial,
  onBackupRestored,
  onOpenPrivacy,
}) => {
  const [adminPanelOpen, setAdminPanelOpen] = useState(false);
  const [backupNotice, setBackupNotice] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);
  const [smartConfig, setSmartConfig] = useState<SmartNotificationConfig>(() =>
    loadSmartNotificationConfig()
  );
  const [kidsReminderConfig, setKidsReminderConfig] = useState<KidsDailyReminderConfig>(() =>
    loadKidsDailyReminderConfig()
  );
  const [smartNotice, setSmartNotice] = useState<string | null>(null);
  const [consentDiag, setConsentDiag] = useState<AdConsentDiagnostics>(() =>
    getAdConsentDiagnostics()
  );
  const [privacyNotice, setPrivacyNotice] = useState<string | null>(null);
  const backupFileInputRef = useRef<HTMLInputElement | null>(null);
  const tapCountRef = useRef(0);
  const lastTapAtRef = useRef(0);

  useEffect(() => {
    const syncSmart = () => setSmartConfig(loadSmartNotificationConfig());
    const syncKids = () => setKidsReminderConfig(loadKidsDailyReminderConfig());
    const syncConsent = () => setConsentDiag(getAdConsentDiagnostics());
    window.addEventListener(SMART_NOTIF_UPDATED_EVENT, syncSmart);
    window.addEventListener(KIDS_REMINDER_UPDATED_EVENT, syncKids);
    window.addEventListener(ADS_ANALYTICS_UPDATED_EVENT, syncConsent);
    return () => {
      window.removeEventListener(SMART_NOTIF_UPDATED_EVENT, syncSmart);
      window.removeEventListener(KIDS_REMINDER_UPDATED_EVENT, syncKids);
      window.removeEventListener(ADS_ANALYTICS_UPDATED_EVENT, syncConsent);
    };
  }, []);

  const updateKidsReminderConfig = async (
    next: KidsDailyReminderConfig,
    needsPermissionPrompt = false
  ) => {
    setSmartNotice(null);
    if (needsPermissionPrompt) {
      const perm = await requestDailyReminderPermission();
      if (perm !== 'granted') {
        setSmartNotice(
          'ছোটদের রিমাইন্ডার চালু রাখতে ফোনের বা ব্রাউজারের নোটিফিকেশন অনুমতি দিন।'
        );
        return;
      }
    }
    setKidsReminderConfig(next);
    saveKidsDailyReminderConfig(next);
  };

  const updateSmartConfig = async (
    next: SmartNotificationConfig,
    needsPermissionPrompt = false
  ) => {
    setSmartNotice(null);
    if (needsPermissionPrompt) {
      const perm = await requestDailyReminderPermission();
      if (perm !== 'granted') {
        setSmartNotice(
          'রিমাইন্ডার চালু রাখতে ফোনের বা ব্রাউজারের নোটিফিকেশন অনুমতি দিন।'
        );
      }
    }
    setSmartConfig(next);
    saveSmartNotificationConfig(next);
  };

  React.useEffect(() => {
    if (!isOpen) return;
    void setNativeBannerSuppressedForModal(true);
    return () => {
      void setNativeBannerSuppressedForModal(false);
    };
  }, [isOpen]);

  React.useEffect(() => {
    if (!isOpen) {
      setAdminPanelOpen(false);
      tapCountRef.current = 0;
      return;
    }
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !adminPanelOpen) onClose();
      if ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key.toLowerCase() === 'a') {
        e.preventDefault();
        setAdminPanelOpen(true);
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, onClose, adminPanelOpen]);

  const handleHiddenVersionTap = () => {
    const now = Date.now();
    if (now - lastTapAtRef.current > 2500) {
      tapCountRef.current = 1;
    } else {
      tapCountRef.current += 1;
    }
    lastTapAtRef.current = now;
    if (tapCountRef.current >= 5) {
      tapCountRef.current = 0;
      setAdminPanelOpen(true);
    }
  };

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="settings-modal-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl max-h-[88vh] overflow-y-auto rounded-3xl border border-stone-200 dark:border-emerald-900 bg-white dark:bg-[#121C19] text-stone-900 dark:text-stone-100 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="sticky top-0 z-10 flex items-center justify-between px-6 py-4 bg-white/95 dark:bg-[#121C19]/95 backdrop-blur-md border-b border-stone-100 dark:border-emerald-950/70">
          <div className="flex items-center gap-2.5">
            <SlidersHorizontal className="w-5 h-5 text-emerald-700 dark:text-emerald-400" />
            <h2
              id="settings-modal-title"
              onClick={handleHiddenVersionTap}
              className="text-lg font-bold select-none"
            >
              পার্সোনালাইজড ড্যাশবোর্ড ও এলার্ম সেটিংস
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl text-stone-500 hover:bg-stone-100 dark:hover:bg-emerald-950/50"
            aria-label="বন্ধ করুন"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-6">
          {/* Profile & Theme */}
          <section className="space-y-4">
            <h3 className="text-sm font-bold text-stone-800 dark:text-stone-200 flex items-center gap-2">
              <User className="w-4 h-4 text-emerald-700 dark:text-emerald-400" />
              <span>ব্যক্তিগত তথ্য ও থিম</span>
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-stone-500 dark:text-stone-400 mb-1.5">
                  আপনার নাম
                </label>
                <input
                  type="text"
                  value={prefs.userName}
                  onChange={(e) =>
                    onUpdatePrefs((prev) => ({...prev, userName: e.target.value}))
                  }
                  className="w-full min-h-[44px] px-3.5 rounded-xl border border-stone-200 dark:border-emerald-900/70 bg-stone-50 dark:bg-[#0F1815] text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-stone-500 dark:text-stone-400 mb-1.5">
                  লাইট / ডার্ক দ্রুত পরিবর্তন
                </label>
                <div className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-stone-100 dark:bg-[#0F1815]">
                  <button
                    type="button"
                    onClick={() =>
                      onUpdatePrefs((prev) => ({
                        ...prev,
                        isDark: false,
                        themePreset:
                          prev.themePreset && !isDarkThemePreset(prev.themePreset)
                            ? prev.themePreset
                            : 'madina-green',
                      }))
                    }
                    className={`min-h-[36px] inline-flex items-center justify-center gap-1.5 rounded-lg text-xs font-medium ${
                      !prefs.isDark
                        ? 'bg-white text-stone-900 shadow-sm'
                        : 'text-stone-400'
                    }`}
                  >
                    <Sun className="w-3.5 h-3.5" />
                    <span>লাইট মোড</span>
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      onUpdatePrefs((prev) => ({
                        ...prev,
                        isDark: true,
                        themePreset: isDarkThemePreset(prev.themePreset)
                          ? prev.themePreset
                          : 'midnight-dark',
                      }))
                    }
                    className={`min-h-[36px] inline-flex items-center justify-center gap-1.5 rounded-lg text-xs font-medium ${
                      prefs.isDark
                        ? 'bg-emerald-700 text-white shadow-sm'
                        : 'text-stone-600'
                    }`}
                  >
                    <Moon className="w-3.5 h-3.5" />
                    <span>ডার্ক মোড</span>
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-stone-500 dark:text-stone-400 mb-1.5">
                  ডিফল্ট শহর
                </label>
                <select
                  value={prefs.cityId}
                  onChange={(e) =>
                    onUpdatePrefs((prev) => ({
                      ...prev,
                      cityId: e.target.value,
                      customGpsCity: null,
                    }))
                  }
                  className="w-full min-h-[44px] px-3 rounded-xl border border-stone-200 dark:border-emerald-900/70 bg-stone-50 dark:bg-[#0F1815] text-sm"
                >
                  {PRESET_CITIES.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.nameBn} ({c.country})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-stone-500 dark:text-stone-400 mb-1.5">
                  মাজহাব ও গণনা পদ্ধতি
                </label>
                <div className="flex gap-2">
                  <select
                    value={prefs.mazhab}
                    onChange={(e) =>
                      onUpdatePrefs((prev) => ({
                        ...prev,
                        mazhab: e.target.value as MazhabType,
                      }))
                    }
                    className="w-1/2 min-h-[44px] px-2.5 rounded-xl border border-stone-200 dark:border-emerald-900/70 bg-stone-50 dark:bg-[#0F1815] text-xs"
                  >
                    <option value="hanafi">হানাফি</option>
                    <option value="shafi">শাফেয়ী</option>
                  </select>
                  <select
                    value={prefs.method}
                    onChange={(e) =>
                      onUpdatePrefs((prev) => ({
                        ...prev,
                        method: e.target.value as CalculationMethodKey,
                      }))
                    }
                    className="w-1/2 min-h-[44px] px-2.5 rounded-xl border border-stone-200 dark:border-emerald-900/70 bg-stone-50 dark:bg-[#0F1815] text-xs"
                  >
                    {CALCULATION_METHODS.map((m) => (
                      <option key={m.key} value={m.key}>
                        {m.labelBn}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </div>

            {/* Curated Theme Presets & Real-Time Waqt Ambience */}
            <div className="rounded-2xl border border-stone-200/80 dark:border-emerald-950/60 bg-stone-50/75 dark:bg-[#0F1815] p-4 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-bold text-stone-800 dark:text-stone-100 flex items-center gap-1.5">
                  <Palette className="w-4 h-4 text-emerald-700 dark:text-emerald-400" />
                  <span>অ্যাপের রঙ ও থিম প্রিসেট</span>
                </p>
                <span className="text-[11px] text-stone-500 dark:text-stone-400">
                  ৯টি প্রশান্ত থিম
                </span>
              </div>

              {(() => {
                const activePreset: AppThemePreset = prefs.isDark
                  ? isDarkThemePreset(prefs.themePreset)
                    ? prefs.themePreset!
                    : 'midnight-dark'
                  : prefs.themePreset && !isDarkThemePreset(prefs.themePreset)
                    ? prefs.themePreset
                    : 'madina-green';

                const classicPresets: {
                  id: AppThemePreset;
                  name: string;
                  desc: string;
                  swatch: string;
                }[] = [
                  {
                    id: 'madina-green',
                    name: 'মদিনা গ্রীন',
                    desc: 'সতেজ পান্না',
                    swatch: 'linear-gradient(135deg, #FAF9F5 45%, #047857 100%)',
                  },
                  {
                    id: 'makkah-gold',
                    name: 'মক্কা গোল্ড',
                    desc: 'রাজকীয় সোনালী',
                    swatch: 'linear-gradient(135deg, #FBF7ED 45%, #B45309 100%)',
                  },
                  {
                    id: 'cream-paper',
                    name: 'ক্রিম পেপার',
                    desc: 'চোখের আরাম',
                    swatch: 'linear-gradient(135deg, #F4ECDA 45%, #92400E 100%)',
                  },
                  {
                    id: 'midnight-dark',
                    name: 'মিডনাইট ডার্ক',
                    desc: 'গভীর প্রশান্তি',
                    swatch: 'linear-gradient(135deg, #0A110F 45%, #10B981 100%)',
                  },
                ];

                const prayerTimePresets: {
                  id: AppThemePreset;
                  name: string;
                  desc: string;
                  swatch: string;
                }[] = [
                  {
                    id: 'fajr-dawn',
                    name: 'ফজর',
                    desc: 'ভোরের নীলাভ-সোনালি',
                    swatch: 'linear-gradient(135deg, #E8F4FD 35%, #38BDF8 72%, #FCD34D 100%)',
                  },
                  {
                    id: 'dhuhr-day',
                    name: 'যোহর',
                    desc: 'উজ্জ্বল পান্না-ফিরোজা',
                    swatch: 'linear-gradient(135deg, #ECFDF5 35%, #10B981 72%, #0D9488 100%)',
                  },
                  {
                    id: 'asr-golden',
                    name: 'আসর',
                    desc: 'বিকেলের সোনালি আভা',
                    swatch: 'linear-gradient(135deg, #FEF7E6 35%, #F59E0B 74%, #B45309 100%)',
                  },
                  {
                    id: 'maghrib-sunset',
                    name: 'মাগরিব',
                    desc: 'সূর্যাস্তের গোধূলি রঙ',
                    swatch: 'linear-gradient(135deg, #FFF1EA 32%, #EA580C 68%, #BE185D 100%)',
                  },
                  {
                    id: 'isha-night',
                    name: 'এশা (ডার্ক)',
                    desc: 'গভীর রাতের ইন্ডিগো',
                    swatch: 'linear-gradient(135deg, #0B1224 38%, #6366F1 75%, #38BDF8 100%)',
                  },
                ];

                const renderPresetCard = (preset: {
                  id: AppThemePreset;
                  name: string;
                  desc: string;
                  swatch: string;
                }) => {
                  const isActive = activePreset === preset.id;
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() =>
                        onUpdatePrefs((prev) => ({
                          ...prev,
                          themePreset: preset.id,
                          isDark: isDarkThemePreset(preset.id),
                        }))
                      }
                      className={`min-h-[60px] p-2.5 rounded-xl border text-left flex flex-col justify-between gap-1.5 transition-all ${
                        isActive
                          ? 'border-emerald-600 ring-2 ring-emerald-500/25 bg-white dark:bg-[#14231E]'
                          : 'border-stone-200/80 dark:border-emerald-900/60 bg-white/75 dark:bg-[#121C19]'
                      }`}
                    >
                      <span
                        className="w-6 h-6 rounded-full border border-black/10 shrink-0"
                        style={{background: preset.swatch}}
                      />
                      <div>
                        <p className="text-xs font-bold text-stone-900 dark:text-stone-100 leading-tight">
                          {preset.name}
                        </p>
                        <p className="text-[10px] text-stone-500 dark:text-stone-400">
                          {preset.desc}
                        </p>
                      </div>
                    </button>
                  );
                };

                return (
                  <div className="space-y-3">
                    <div className="space-y-1.5">
                      <p className="text-[11px] font-semibold text-stone-600 dark:text-stone-300">
                        ক্লাসিক থিম (৪টি)
                      </p>
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                        {classicPresets.map(renderPresetCard)}
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <p className="text-[11px] font-semibold text-stone-600 dark:text-stone-300">
                        নামাজের ওয়াক্ত-ভিত্তিক থিম (৫টি)
                      </p>
                      <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                        {prayerTimePresets.map(renderPresetCard)}
                      </div>
                    </div>
                  </div>
                );
              })()}

              <label className="flex items-start justify-between gap-3 pt-2 border-t border-stone-200/70 dark:border-emerald-950/60 cursor-pointer">
                <div className="space-y-0.5">
                  <span className="block text-xs font-semibold text-stone-800 dark:text-stone-100">
                    ওয়াক্ত অনুযায়ী স্বয়ংক্রিয় রঙ ও অ্যাম্বিয়েন্স
                  </span>
                  <span className="block text-[11px] text-stone-500 dark:text-stone-400 leading-relaxed">
                    ফজর (ভোরের নীলাভ-সোনালি), যোহর-আসর (পান্না), মাগরিব (গোধূলি অ্যাম্বার) ও এশা-তাহাজ্জুদে (প্রশান্ত ইন্ডিগো) অ্যাপের আভা বদলাবে।
                  </span>
                </div>
                <input
                  type="checkbox"
                  checked={prefs.waqtAmbienceEnabled !== false}
                  onChange={(e) =>
                    onUpdatePrefs((prev) => ({
                      ...prev,
                      waqtAmbienceEnabled: e.target.checked,
                    }))
                  }
                  className="mt-0.5 w-4 h-4 accent-emerald-700 shrink-0"
                />
              </label>
            </div>
          </section>

          {/* Dashboard Widget Customization */}
          <section className="space-y-3 pt-4 border-t border-stone-100 dark:border-emerald-950/70">
            <h3 className="text-sm font-bold text-stone-800 dark:text-stone-200">
              ড্যাশবোর্ড উইজেট কাস্টমাইজেশন
            </h3>
            <div className="space-y-2">
              {WIDGET_LABELS.map((w) => {
                const enabled = prefs.widgets[w.key] !== false;
                return (
                  <label
                    key={w.key}
                    className="flex items-center justify-between gap-3 p-3 rounded-xl border border-stone-200/80 dark:border-emerald-950/60 bg-stone-50/70 dark:bg-[#0F1815] cursor-pointer"
                  >
                    <span className="text-sm text-stone-800 dark:text-stone-200">{w.label}</span>
                    <input
                      type="checkbox"
                      checked={enabled}
                      onChange={(e) =>
                        onUpdatePrefs((prev) => ({
                          ...prev,
                          widgets: {...prev.widgets, [w.key]: e.target.checked},
                        }))
                      }
                      className="w-4 h-4 accent-emerald-700"
                    />
                  </label>
                );
              })}
            </div>
          </section>

          {/* Prayer Alarm Management */}
          <section className="space-y-3 pt-4 border-t border-stone-100 dark:border-emerald-950/70">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-stone-800 dark:text-stone-200 flex items-center gap-2">
                <Bell className="w-4 h-4 text-emerald-700 dark:text-emerald-400" />
                <span>নামাজের এলার্ম ও রিমাইন্ডার</span>
              </h3>
              <label className="inline-flex items-center gap-2 text-xs font-medium cursor-pointer">
                <input
                  type="checkbox"
                  checked={prefs.alarmConfig.enabled}
                  onChange={(e) =>
                    onUpdatePrefs((prev) => ({
                      ...prev,
                      alarmConfig: {...prev.alarmConfig, enabled: e.target.checked},
                    }))
                  }
                  className="w-4 h-4 accent-emerald-700"
                />
                <span>এলার্ম চালু রাখুন</span>
              </label>
            </div>

            {prefs.alarmConfig.enabled && (
              <div className="space-y-3 rounded-xl bg-stone-50 dark:bg-[#0F1815] p-4 border border-stone-200/80 dark:border-emerald-950/60">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-medium text-stone-500 mb-1">
                      কখন এলার্ম বাজবে
                    </label>
                    <select
                      value={prefs.alarmConfig.minutesBefore}
                      onChange={(e) =>
                        onUpdatePrefs((prev) => ({
                          ...prev,
                          alarmConfig: {
                            ...prev.alarmConfig,
                            minutesBefore: Number(e.target.value) as PrayerAlarmConfig['minutesBefore'],
                          },
                        }))
                      }
                      className="w-full min-h-[40px] px-3 rounded-lg border border-stone-200 dark:border-emerald-900/70 bg-white dark:bg-[#121C19] text-xs"
                    >
                      <option value={0}>ওয়াক্ত শুরুর ঠিক সময়ে</option>
                      <option value={5}>{toBengaliDigits(5)} মিনিট আগে</option>
                      <option value={10}>{toBengaliDigits(10)} মিনিট আগে</option>
                      <option value={15}>{toBengaliDigits(15)} মিনিট আগে</option>
                      <option value={30}>{toBengaliDigits(30)} মিনিট আগে</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-[11px] font-medium text-stone-500 mb-1">
                      এলার্মের শব্দ
                    </label>
                    <select
                      value={prefs.alarmConfig.soundType}
                      onChange={(e) =>
                        onUpdatePrefs((prev) => ({
                          ...prev,
                          alarmConfig: {
                            ...prev.alarmConfig,
                            soundType: e.target.value as AlarmSoundType,
                          },
                        }))
                      }
                      className="w-full min-h-[40px] px-3 rounded-lg border border-stone-200 dark:border-emerald-900/70 bg-white dark:bg-[#121C19] text-xs"
                    >
                      <option value="azan-chime">আজান সুরেলা চাইম</option>
                      <option value="gentle-bell">হালকা ঘণ্টা ধ্বনি</option>
                      <option value="silent">নীরব (স্ক্রিন সতর্কতা)</option>
                      {customSounds.map((sound) => (
                        <option key={sound.id} value={`custom:${sound.id}`}>
                          কাস্টম: {sound.name}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="flex flex-wrap gap-2">
                  {(['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'] as FardPrayerKey[]).map((key) => {
                    const active = prefs.alarmConfig.prayers[key];
                    return (
                      <button
                        key={key}
                        type="button"
                        onClick={() =>
                          onUpdatePrefs((prev) => ({
                            ...prev,
                            alarmConfig: {
                              ...prev.alarmConfig,
                              prayers: {...prev.alarmConfig.prayers, [key]: !active},
                            },
                          }))
                        }
                        className={`min-h-[34px] px-3 rounded-lg text-xs font-medium border transition-colors ${
                          active
                            ? 'bg-emerald-700 border-emerald-700 text-white'
                            : 'bg-white dark:bg-[#121C19] border-stone-200 dark:border-emerald-900/70 text-stone-600 dark:text-stone-300'
                        }`}
                      >
                        {FARD_PRAYER_NAMES_BN[key]}
                      </button>
                    );
                  })}
                </div>

                <NativeAlarmReliabilityGuide compact />

                <p className="text-[11px] text-stone-500 dark:text-stone-400 leading-relaxed">
                  <strong>নোট:</strong> নিজস্ব কাস্টম অডিও অ্যাপ খোলা থাকলে বাজবে; অ্যাপ সম্পূর্ণ বন্ধ অবস্থায় ব্যাকগ্রাউন্ড নোটিফিকেশনে বিল্ট-ইন আজান চাইম (অথবা ঘণ্টা/নীরব মোড) বাজবে।
                </p>
              </div>
            )}

            {/* Smart & Non-Intrusive Notification Rules */}
            <div className="rounded-2xl border border-emerald-200/80 dark:border-emerald-900/60 bg-emerald-50/40 dark:bg-[#0D1613] p-4 space-y-3.5">
              <div className="flex items-start justify-between gap-2">
                <div className="space-y-0.5">
                  <h4 className="text-xs sm:text-sm font-bold text-stone-900 dark:text-stone-100 flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5 text-emerald-700 dark:text-emerald-400 shrink-0" />
                    <span>স্মার্ট ও বিরক্তিমুক্ত রিমাইন্ডার নিয়ন্ত্রণ</span>
                  </h4>
                  <p className="text-[11px] text-stone-500 dark:text-stone-400 leading-relaxed">
                    অতিরিক্ত পপ-আপ এড়াতে নীরব সময়, ৩০ মিনিটের বিরতি এবং শর্তসাপেক্ষ আমল রিমাইন্ডার।
                  </p>
                </div>
              </div>

              <div className="space-y-2.5">
                {/* Smart Merge & 30-min spacing */}
                <label className="flex items-start justify-between gap-3 p-3 rounded-xl bg-white dark:bg-[#121C19] border border-stone-200/80 dark:border-emerald-950/60 cursor-pointer">
                  <div className="space-y-0.5">
                    <span className="block text-xs font-semibold text-stone-800 dark:text-stone-100">
                      কাছাকাছি নোটিফিকেশন একত্র ও বিরতি (Smart Merge)
                    </span>
                    <span className="block text-[11px] text-stone-500 dark:text-stone-400">
                      নামাজের ৩০ মি. মধ্যে রিমাইন্ডার পড়লে একত্র করবে বা ২৫ মি. বিরতি দেবে এবং শুক্রবারে জুমুআ-আমল সমন্বয় করবে।
                    </span>
                  </div>
                  <input
                    type="checkbox"
                    checked={smartConfig.smartMergeEnabled}
                    onChange={(e) =>
                      void updateSmartConfig({
                        ...smartConfig,
                        smartMergeEnabled: e.target.checked,
                      })
                    }
                    className="mt-0.5 w-4 h-4 accent-emerald-700 shrink-0"
                  />
                </label>

                {/* Quiet Hours */}
                <div className="p-3 rounded-xl bg-white dark:bg-[#121C19] border border-stone-200/80 dark:border-emerald-950/60 space-y-2">
                  <label className="flex items-start justify-between gap-3 cursor-pointer">
                    <div className="space-y-0.5">
                      <span className="block text-xs font-semibold text-stone-800 dark:text-stone-100">
                        রাতের নীরব সময় (Quiet Hours: রাত ১০:৩০ – ফজর)
                      </span>
                      <span className="block text-[11px] text-stone-500 dark:text-stone-400">
                        রাতে কোনো সাধারণ রিমাইন্ডার যাবে না; শুধু নামাজ ও সাহরীর এলার্ম সচল থাকবে।
                      </span>
                    </div>
                    <input
                      type="checkbox"
                      checked={smartConfig.quietHoursEnabled}
                      onChange={(e) =>
                        void updateSmartConfig({
                          ...smartConfig,
                          quietHoursEnabled: e.target.checked,
                        })
                      }
                      className="mt-0.5 w-4 h-4 accent-emerald-700 shrink-0"
                    />
                  </label>
                  {smartConfig.quietHoursEnabled && (
                    <div className="flex items-center justify-between gap-2 pt-1 border-t border-stone-100 dark:border-emerald-950/50">
                      <span className="text-[11px] text-stone-500 dark:text-stone-400">
                        নীরব সময় শুরু (শেষ হবে ফজরে)
                      </span>
                      <input
                        type="time"
                        value={`${String(smartConfig.quietStartHour).padStart(2, '0')}:${String(
                          smartConfig.quietStartMinute
                        ).padStart(2, '0')}`}
                        onChange={(e) => {
                          const [hh, mm] = e.target.value.split(':').map(Number);
                          if (!Number.isNaN(hh) && !Number.isNaN(mm)) {
                            void updateSmartConfig({
                              ...smartConfig,
                              quietStartHour: hh,
                              quietStartMinute: mm,
                            });
                          }
                        }}
                        className="min-h-[34px] px-2.5 rounded-lg border border-stone-200 dark:border-emerald-900/70 bg-stone-50 dark:bg-[#0F1815] text-xs tabular-nums"
                      />
                    </div>
                  )}
                </div>

                {/* Conditional Night Amal Check-in */}
                <div className="p-3 rounded-xl bg-white dark:bg-[#121C19] border border-stone-200/80 dark:border-emerald-950/60 space-y-2">
                  <label className="flex items-start justify-between gap-3 cursor-pointer">
                    <div className="space-y-0.5">
                      <span className="block text-xs font-semibold text-stone-800 dark:text-stone-100">
                        শর্তসাপেক্ষ রাতের আমল চেক-ইন (রাতে ১ বার, নীরব)
                      </span>
                      <span className="block text-[11px] text-stone-500 dark:text-stone-400">
                        সারাদিনে কোনো নামাজ, তাসবিহ বা আমল রেকর্ড না করলে কেবল তখনই ১টি মৃদু রিমাইন্ডার যাবে।
                      </span>
                    </div>
                    <input
                      type="checkbox"
                      checked={smartConfig.nightAmalCheckInEnabled}
                      onChange={(e) =>
                        void updateSmartConfig(
                          {
                            ...smartConfig,
                            nightAmalCheckInEnabled: e.target.checked,
                          },
                          e.target.checked
                        )
                      }
                      className="mt-0.5 w-4 h-4 accent-emerald-700 shrink-0"
                    />
                  </label>
                  {smartConfig.nightAmalCheckInEnabled && (
                    <div className="flex items-center justify-between gap-2 pt-1 border-t border-stone-100 dark:border-emerald-950/50">
                      <span className="text-[11px] text-stone-500 dark:text-stone-400">
                        চেক-ইন সময় (নীরব সময়ের আগে)
                      </span>
                      <input
                        type="time"
                        value={`${String(smartConfig.nightAmalCheckInHour).padStart(
                          2,
                          '0'
                        )}:${String(smartConfig.nightAmalCheckInMinute).padStart(2, '0')}`}
                        onChange={(e) => {
                          const [hh, mm] = e.target.value.split(':').map(Number);
                          if (!Number.isNaN(hh) && !Number.isNaN(mm)) {
                            void updateSmartConfig({
                              ...smartConfig,
                              nightAmalCheckInHour: hh,
                              nightAmalCheckInMinute: mm,
                            });
                          }
                        }}
                        className="min-h-[34px] px-2.5 rounded-lg border border-stone-200 dark:border-emerald-900/70 bg-stone-50 dark:bg-[#0F1815] text-xs tabular-nums"
                      />
                    </div>
                  )}
                </div>

                {/* Optional Morning & Evening Adhkar (Default OFF) */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <label className="flex items-center justify-between gap-2.5 p-3 rounded-xl bg-white dark:bg-[#121C19] border border-stone-200/80 dark:border-emerald-950/60 cursor-pointer">
                    <div className="space-y-0.5">
                      <span className="block text-xs font-semibold text-stone-800 dark:text-stone-100">
                        সকালের আযকার (নীরব)
                      </span>
                      <span className="block text-[11px] text-stone-500 dark:text-stone-400">
                        ফজরের ২৫ মি. পর
                      </span>
                    </div>
                    <input
                      type="checkbox"
                      checked={smartConfig.morningAdhkarEnabled}
                      onChange={(e) =>
                        void updateSmartConfig(
                          {
                            ...smartConfig,
                            morningAdhkarEnabled: e.target.checked,
                          },
                          e.target.checked
                        )
                      }
                      className="w-4 h-4 accent-emerald-700 shrink-0"
                    />
                  </label>

                  <label className="flex items-center justify-between gap-2.5 p-3 rounded-xl bg-white dark:bg-[#121C19] border border-stone-200/80 dark:border-emerald-950/60 cursor-pointer">
                    <div className="space-y-0.5">
                      <span className="block text-xs font-semibold text-stone-800 dark:text-stone-100">
                        সন্ধ্যার আযকার (নীরব)
                      </span>
                      <span className="block text-[11px] text-stone-500 dark:text-stone-400">
                        আসরের ২৫ মি. পর
                      </span>
                    </div>
                    <input
                      type="checkbox"
                      checked={smartConfig.eveningAdhkarEnabled}
                      onChange={(e) =>
                        void updateSmartConfig(
                          {
                            ...smartConfig,
                            eveningAdhkarEnabled: e.target.checked,
                          },
                          e.target.checked
                        )
                      }
                      className="w-4 h-4 accent-emerald-700 shrink-0"
                    />
                  </label>
                </div>

                {/* Kids Daily Islamic Quiz & Challenge Push Notification */}
                <div className="p-3 rounded-xl bg-white dark:bg-[#121C19] border border-amber-200/90 dark:border-amber-900/50 space-y-2">
                  <label className="flex items-start justify-between gap-3 cursor-pointer">
                    <div className="space-y-0.5">
                      <span className="block text-xs font-semibold text-stone-800 dark:text-stone-100">
                        ছোটদের দৈনিক কুইজ ও চ্যালেঞ্জ রিমাইন্ডার
                      </span>
                      <span className="block text-[11px] text-stone-500 dark:text-stone-400">
                        শিশুদের জন্য প্রতিদিন ১টি নতুন ইসলামি কুইজ ও চ্যালেঞ্জের পুশ নোটিফিকেশন পাঠাবে।
                      </span>
                    </div>
                    <input
                      type="checkbox"
                      checked={kidsReminderConfig.enabled}
                      onChange={(e) =>
                        void updateKidsReminderConfig(
                          {
                            ...kidsReminderConfig,
                            enabled: e.target.checked,
                          },
                          e.target.checked
                        )
                      }
                      className="mt-0.5 w-4 h-4 accent-emerald-700 shrink-0"
                    />
                  </label>
                  {kidsReminderConfig.enabled && (
                    <div className="flex items-center justify-between gap-2 pt-1 border-t border-stone-100 dark:border-emerald-950/50">
                      <span className="text-[11px] text-stone-500 dark:text-stone-400">
                        দৈনিক রিমাইন্ডার সময়
                      </span>
                      <input
                        type="time"
                        value={`${String(kidsReminderConfig.hour).padStart(2, '0')}:${String(
                          kidsReminderConfig.minute
                        ).padStart(2, '0')}`}
                        onChange={(e) => {
                          const [hh, mm] = e.target.value.split(':').map(Number);
                          if (!Number.isNaN(hh) && !Number.isNaN(mm)) {
                            void updateKidsReminderConfig({
                              ...kidsReminderConfig,
                              hour: hh,
                              minute: mm,
                            });
                          }
                        }}
                        className="min-h-[34px] px-2.5 rounded-lg border border-stone-200 dark:border-emerald-900/70 bg-stone-50 dark:bg-[#0F1815] text-xs tabular-nums"
                      />
                    </div>
                  )}
                </div>
              </div>

              {smartNotice && (
                <p className="text-[11px] font-medium text-amber-700 dark:text-amber-300">
                  {smartNotice}
                </p>
              )}
            </div>
          </section>

          {/* Data Backup & Restore */}
          <section className="space-y-3 pt-4 border-t border-stone-100 dark:border-emerald-950/70">
            <h3 className="text-sm font-bold text-stone-800 dark:text-stone-200 flex items-center gap-2">
              <HardDrive className="w-4 h-4 text-emerald-700 dark:text-emerald-400" />
              <span>ডেটা ব্যাকআপ ও রিস্টোর</span>
            </h3>
            <p className="text-xs text-stone-500 dark:text-stone-400 leading-relaxed">
              আপনার আমল, তাসবিহ, কাযা হিসাব, খতম-হিফজ অগ্রগতি ও সেটিংস একটি JSON ফাইল হিসেবে সংরক্ষণ করুন এবং প্রয়োজনে যেকোনো ডিভাইসে ফিরিয়ে আনুন।
            </p>
            <div className="flex flex-wrap gap-2.5">
              <button
                type="button"
                onClick={() => {
                  const count = downloadNoorBackupFile();
                  setBackupNotice({
                    type: 'success',
                    text: `${toBengaliDigits(count)}টি ডেটা সেট ব্যাকআপ ফাইল হিসেবে ডাউনলোড হয়েছে।`,
                  });
                }}
                className="min-h-[42px] inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs sm:text-sm font-medium transition-colors"
              >
                <Download className="w-4 h-4" />
                <span>ব্যাকআপ ডাউনলোড (JSON)</span>
              </button>

              <input
                ref={backupFileInputRef}
                type="file"
                accept=".json,application/json"
                className="hidden"
                onChange={async (e) => {
                  const file = e.target.files?.[0];
                  e.target.value = '';
                  if (!file) return;
                  try {
                    const text = await file.text();
                    const res = restoreNoorBackupJson(text);
                    if (res.ok) {
                      onBackupRestored?.();
                      setBackupNotice({
                        type: 'success',
                        text: `সফলভাবে ${toBengaliDigits(res.restoredCount)}টি ডেটা রিস্টোর করা হয়েছে।`,
                      });
                    } else {
                      setBackupNotice({
                        type: 'error',
                        text: res.error || 'ফাইল রিস্টোর করা যায়নি।',
                      });
                    }
                  } catch {
                    setBackupNotice({
                      type: 'error',
                      text: 'ব্যাকআপ ফাইলটি পড়া যায়নি।',
                    });
                  }
                }}
              />

              <button
                type="button"
                onClick={() => backupFileInputRef.current?.click()}
                className="min-h-[42px] inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-stone-200 dark:border-emerald-900/70 bg-stone-50 dark:bg-[#0F1815] text-stone-800 dark:text-stone-200 hover:bg-stone-100 dark:hover:bg-emerald-950/60 text-xs sm:text-sm font-medium transition-colors"
              >
                <Upload className="w-4 h-4" />
                <span>ব্যাকআপ রিস্টোর করুন</span>
              </button>
            </div>

            {backupNotice && (
              <div
                className={`rounded-xl px-3.5 py-2.5 text-xs font-medium border ${
                  backupNotice.type === 'success'
                    ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-200'
                    : 'bg-rose-50 dark:bg-rose-950/40 border-rose-200 dark:border-rose-900/70 text-rose-700 dark:text-rose-200'
                }`}
              >
                {backupNotice.text}
              </div>
            )}
          </section>

          {onOpenPrivacy && (
            <section className="pt-4 border-t border-stone-100 dark:border-emerald-950/70 space-y-2.5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="space-y-0.5">
                  <h3 className="text-sm font-bold text-stone-800 dark:text-stone-200 flex items-center gap-2">
                    <ShieldCheck className="w-4 h-4 text-emerald-700 dark:text-emerald-400" />
                    <span>গোপনীয়তা নীতিমালা ও শর্তাবলি</span>
                  </h3>
                  <p className="text-xs text-stone-500 dark:text-stone-400">
                    অ্যাপের Privacy Policy, বিজ্ঞাপন সম্মতি এবং ব্যবহারের শর্তাবলি দেখুন।
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  {(consentDiag.privacyOptionsRequired || isNativeAdMobAvailable()) && (
                    <button
                      type="button"
                      onClick={async () => {
                        const res = await openAdPrivacyOptionsForm();
                        setConsentDiag(getAdConsentDiagnostics());
                        setPrivacyNotice(res.message);
                      }}
                      className="min-h-[42px] inline-flex items-center justify-center gap-2 px-3.5 py-2 rounded-xl border border-stone-300 dark:border-emerald-900 bg-stone-50 dark:bg-[#0F1815] text-stone-800 dark:text-stone-200 hover:bg-stone-100 dark:hover:bg-emerald-950/50 text-xs font-semibold transition-colors whitespace-nowrap"
                    >
                      <SlidersHorizontal className="w-4 h-4" />
                      <span>বিজ্ঞাপন প্রাইভেসি পছন্দ</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={onOpenPrivacy}
                    className="min-h-[42px] inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xl border border-emerald-600/40 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-300 hover:bg-emerald-100 dark:hover:bg-emerald-900/50 text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap"
                  >
                    <ShieldCheck className="w-4 h-4" />
                    <span>বিস্তারিত দেখুন</span>
                  </button>
                </div>
              </div>
              {privacyNotice && (
                <p className="text-xs text-emerald-700 dark:text-emerald-300 font-medium">
                  {privacyNotice}
                </p>
              )}
            </section>
          )}
        </div>

        <div className="sticky bottom-0 px-6 py-4 bg-white/95 dark:bg-[#121C19]/95 backdrop-blur-md border-t border-stone-100 dark:border-emerald-950/70 flex items-center justify-between gap-4">
          <button
            type="button"
            onClick={handleHiddenVersionTap}
            className="text-[11px] text-stone-400 dark:text-stone-500 select-none cursor-default"
            tabIndex={-1}
          >
            Nur - al islam v1.0
          </button>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] px-6 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 dark:bg-emerald-600 dark:hover:bg-emerald-500 text-white text-sm font-medium transition-colors"
          >
            সম্পন্ন
          </button>
        </div>
      </div>

      <AdminAdSettings
        isOpen={adminPanelOpen}
        onClose={() => setAdminPanelOpen(false)}
        onPreviewAppOpen={() => {
          onClose();
          onPreviewAppOpen?.();
        }}
        onPreviewInterstitial={() => {
          onClose();
          onPreviewInterstitial?.();
        }}
      />
    </div>
  );
};
