import React, {useRef, useState} from 'react';
import {
  Bell,
  Download,
  HardDrive,
  Moon,
  ShieldCheck,
  SlidersHorizontal,
  Sun,
  Upload,
  User,
  X,
} from 'lucide-react';
import {
  AlarmSoundType,
  CalculationMethodKey,
  CustomAlarmSound,
  DashboardWidgetsConfig,
  MazhabType,
  PrayerAlarmConfig,
  UserPreferences,
} from '../types/islamic';
import {downloadNoorBackupFile, restoreNoorBackupJson} from '../utils/backupRestore';
import {toBengaliDigits} from '../utils/bengali';
import {FARD_PRAYER_NAMES_BN, FardPrayerKey} from '../utils/prayerAlarm';
import {CALCULATION_METHODS, PRESET_CITIES} from '../utils/prayerTimes';
import {setNativeBannerSuppressedForModal} from '../services/adMobService';
import {AdminAdSettings} from './AdminAdSettings';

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
  const backupFileInputRef = useRef<HTMLInputElement | null>(null);
  const tapCountRef = useRef(0);
  const lastTapAtRef = useRef(0);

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
                  অ্যাপ থিম (লাইট / ডার্ক মোড)
                </label>
                <div className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-stone-100 dark:bg-[#0F1815]">
                  <button
                    type="button"
                    onClick={() => onUpdatePrefs((prev) => ({...prev, isDark: false}))}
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
                    onClick={() => onUpdatePrefs((prev) => ({...prev, isDark: true}))}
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
              </div>
            )}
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
            <section className="pt-4 border-t border-stone-100 dark:border-emerald-950/70 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="space-y-0.5">
                <h3 className="text-sm font-bold text-stone-800 dark:text-stone-200 flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4 text-emerald-700 dark:text-emerald-400" />
                  <span>গোপনীয়তা নীতিমালা ও শর্তাবলি</span>
                </h3>
                <p className="text-xs text-stone-500 dark:text-stone-400">
                  অ্যাপের Privacy Policy, ডেটা সুরক্ষা এবং ব্যবহারের শর্তাবলি দেখুন।
                </p>
              </div>
              <button
                type="button"
                onClick={onOpenPrivacy}
                className="min-h-[42px] inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xl border border-emerald-600/40 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-300 hover:bg-emerald-100 dark:hover:bg-emerald-900/50 text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap shrink-0"
              >
                <ShieldCheck className="w-4 h-4" />
                <span>বিস্তারিত দেখুন</span>
              </button>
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
