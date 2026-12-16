import React, {useEffect, useMemo, useState} from 'react';
import {
  Bell,
  BellOff,
  Check,
  Moon,
  Play,
  Square,
  Sunrise,
  Sunset,
  Volume2,
} from 'lucide-react';
import {
  AlarmSoundType,
  CalculationMethodKey,
  CityLocation,
  ComputedPrayerSchedule,
  CustomAlarmSound,
  MazhabType,
  RamadanAlarmConfig,
  RamadanEventAlarmSetting,
  RamadanEventKey,
} from '../types/islamic';
import {
  HIJRI_OFFSET_UPDATED_EVENT,
  formatShortTimeBn,
  getDatePartsInTimeZone,
  loadHijriDayOffset,
  saveHijriDayOffset,
  toBengaliDigits,
} from '../utils/bengali';
import {
  getReminderPermissionStatus,
  requestDailyReminderPermission,
} from '../utils/dailyAmalReminder';
import {
  isNativePrayerAlarmSupported,
  togglePrayerOrRamadanNotificationsWithPermission,
} from '../utils/prayerNotifications';
import {generateDynamicRamadanSchedule} from '../utils/prayerTimes';
import {LiveCountdownText} from './LiveCountdownText';
import {NativeAlarmReliabilityGuide} from './NativeAlarmReliabilityGuide';

interface RamadanViewProps {
  now: Date;
  city: CityLocation;
  mazhab: MazhabType;
  method: CalculationMethodKey;
  use24Hour: boolean;
  todaySchedule: ComputedPrayerSchedule;
  ramadanAlarmConfig: RamadanAlarmConfig;
  customSounds: CustomAlarmSound[];
  onUpdateRamadanAlarmConfig: (
    updater: (prev: RamadanAlarmConfig) => RamadanAlarmConfig
  ) => void;
  onPreviewSound: (soundType: AlarmSoundType) => void;
  onStopSound: () => void;
  onTestRamadanAlarm: (event: RamadanEventKey) => void;
}

const LEAD_MINUTES_OPTIONS: {
  value: RamadanEventAlarmSetting['minutesBefore'];
  label: string;
}[] = [
  {value: 0, label: 'ঠিক সময়ে'},
  {value: 5, label: `${toBengaliDigits(5)} মিনিট আগে`},
  {value: 10, label: `${toBengaliDigits(10)} মিনিট আগে`},
  {value: 15, label: `${toBengaliDigits(15)} মিনিট আগে`},
  {value: 30, label: `${toBengaliDigits(30)} মিনিট আগে`},
  {value: 45, label: `${toBengaliDigits(45)} মিনিট আগে`},
  {value: 60, label: `${toBengaliDigits(60)} মিনিট আগে`},
];

export const RamadanView: React.FC<RamadanViewProps> = React.memo(({
  now,
  city,
  mazhab,
  method,
  use24Hour,
  todaySchedule,
  ramadanAlarmConfig,
  customSounds,
  onUpdateRamadanAlarmConfig,
  onPreviewSound,
  onStopSound,
  onTestRamadanAlarm,
}) => {
  const [ashraFilter, setAshraFilter] = useState<'সব' | 'রহমত' | 'মাগফিরাত' | 'নাজাত'>('সব');
  const [notifNotice, setNotifNotice] = useState<string | null>(null);
  const [hijriOffset, setHijriOffset] = useState<number>(() => loadHijriDayOffset());
  const [fastedDays, setFastedDays] = useState<number[]>(() => {
    try {
      const saved = localStorage.getItem('noor_ramadan_fasts');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    const syncOffset = () => setHijriOffset(loadHijriDayOffset());
    window.addEventListener(HIJRI_OFFSET_UPDATED_EVENT, syncOffset);
    window.addEventListener('storage', syncOffset);
    return () => {
      window.removeEventListener(HIJRI_OFFSET_UPDATED_EVENT, syncOffset);
      window.removeEventListener('storage', syncOffset);
    };
  }, []);

  const todayParts = getDatePartsInTimeZone(now, city.timeZone);
  const todayDateKey = `${todayParts.year}-${todayParts.month}-${todayParts.day}`;
  const isNativeAlarm = isNativePrayerAlarmSupported();

  const ramadanSchedule = useMemo(
    () =>
      generateDynamicRamadanSchedule(
        city,
        mazhab,
        method,
        use24Hour,
        now,
        hijriOffset
      ),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [city, mazhab, method, use24Hour, todayDateKey, hijriOffset]
  );
  const rows = ramadanSchedule.rows;
  const filteredRows =
    ashraFilter === 'সব' ? rows : rows.filter((r) => r.ashra === ashraFilter);

  const toggleFastDay = (day: number) => {
    setFastedDays((prev) => {
      const next = prev.includes(day) ? prev.filter((d) => d !== day) : [...prev, day];
      localStorage.setItem('noor_ramadan_fasts', JSON.stringify(next));
      return next;
    });
  };

  const sehriTriggerDate = new Date(
    todaySchedule.sehriEnd.getTime() - ramadanAlarmConfig.sehri.minutesBefore * 60000
  );
  const iftarTriggerDate = new Date(
    todaySchedule.iftar.getTime() - ramadanAlarmConfig.iftar.minutesBefore * 60000
  );

  const ensureAlarmPermissionOnEnable = async () => {
    const perm = await getReminderPermissionStatus();
    if (perm === 'granted') {
      onUpdateRamadanAlarmConfig((prev) =>
        prev.browserNotifications ? prev : {...prev, browserNotifications: true}
      );
      return;
    }
    if (perm === 'prompt') {
      const nextPerm = await requestDailyReminderPermission();
      if (nextPerm === 'granted') {
        onUpdateRamadanAlarmConfig((prev) => ({...prev, browserNotifications: true}));
        setNotifNotice(
          isNativeAlarm
            ? 'সাহরী ও ইফতারের ব্যাকগ্রাউন্ড এলার্ম শিডিউল করা হয়েছে (অ্যাপ বন্ধ থাকলেও বাজবে)।'
            : 'নোটিফিকেশন অনুমতি সক্রিয় হয়েছে।'
        );
      } else {
        setNotifNotice(
          'অ্যাপ বন্ধ থাকলেও সাহরী-ইফতারের এলার্ম পেতে ফোনের/ব্রাউজারের নোটিফিকেশন অনুমতি দিন।'
        );
      }
    } else if (perm === 'denied') {
      setNotifNotice(
        'নোটিফিকেশন অনুমতি বন্ধ আছে — অ্যাপ বন্ধ থাকলে এলার্ম পেতে সিস্টেম সেটিংস থেকে অনুমতি দিন।'
      );
    }
  };

  const updateEventSetting = (
    key: RamadanEventKey,
    patch: Partial<RamadanEventAlarmSetting>
  ) => {
    if (patch.enabled === true) {
      void ensureAlarmPermissionOnEnable();
    }
    onUpdateRamadanAlarmConfig((prev) => ({
      ...prev,
      enabled: patch.enabled === true ? true : prev.enabled,
      [key]: {
        ...prev[key],
        ...patch,
      },
    }));
  };

  const handleToggleBrowserNotifications = async () => {
    setNotifNotice(null);
    const {permission, nextEnabled} = await togglePrayerOrRamadanNotificationsWithPermission(
      ramadanAlarmConfig.browserNotifications
    );
    onUpdateRamadanAlarmConfig((prev) => ({
      ...prev,
      browserNotifications: nextEnabled,
    }));
    if (!nextEnabled && permission !== 'granted' && !ramadanAlarmConfig.browserNotifications) {
      setNotifNotice(
        permission === 'unsupported'
          ? 'এই ব্রাউজারে সিস্টেম নোটিফিকেশন সমর্থিত নয়।'
          : 'নোটিফিকেশন অনুমতি দেওয়া হয়নি; সিস্টেম সেটিংস থেকে চালু করুন।'
      );
    } else if (nextEnabled && isNativeAlarm) {
      setNotifNotice('সাহরী ও ইফতারের ব্যাকগ্রাউন্ড এলার্ম নোটিফিকেশন সক্রিয় হয়েছে।');
    }
  };

  return (
    <div className="space-y-6">
      {/* Ramadan Hero Banner */}
      <section className="relative overflow-hidden rounded-3xl border border-stone-200/80 dark:border-emerald-950/80 bg-[#0D231D] text-white">
        <img
          src="/src/assets/images/ramadan_lantern_crescent_1795730499964.jpg"
          alt="রমজানের লণ্ঠন ও বাঁকা চাঁদ"
          referrerPolicy="no-referrer"
          className="absolute inset-0 w-full h-full object-cover opacity-55"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-[#071A14]/95 via-[#0B231B]/85 to-[#071A14]/70" />

        <div className="relative z-10 p-6 sm:p-8 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-2 max-w-xl">
            <p className="text-xs font-medium text-amber-300">
              পবিত্র রমজানুল মুবারক · {city.nameBn}
            </p>
            <h1 className="text-2xl sm:text-3xl font-bold text-white text-balance">
              রমজান ক্যালেন্ডার, সাহরী ও ইফতারের সময়সূচী
            </h1>
            <p className="text-sm text-emerald-100/85 leading-relaxed">
              প্রতিদিনের সাহরী ও ইফতারের নির্ভুল সময়সূচী, স্বতন্ত্র সাহরী-ইফতার এলার্ম, রোজা রাখার চেকলিস্ট এবং রহমত, মাগফিরাত ও নাজাতের আমল।
            </p>
            <div className="inline-flex flex-wrap items-center gap-2 rounded-xl border border-amber-300/35 bg-amber-400/15 px-3.5 py-2 text-xs font-semibold text-amber-100 tabular-nums">
              <Moon className="w-3.5 h-3.5 text-amber-300 shrink-0" />
              {ramadanSchedule.isCurrentlyRamadan ? (
                <span>
                  পবিত্র রমজান চলছে · আজ{' '}
                  {toBengaliDigits(ramadanSchedule.currentRamadanDay || 1)} রমজান (
                  {toBengaliDigits(ramadanSchedule.hijriYear)} হিজরি)
                </span>
              ) : (
                <span>
                  আসন্ন রমজান ({toBengaliDigits(ramadanSchedule.hijriYear)} হিজরি) · আর বাকি{' '}
                  {toBengaliDigits(ramadanSchedule.daysUntilRamadan)} দিন (সম্ভাব্য শুরু:{' '}
                  {ramadanSchedule.ramadanStartDateLabelBn})
                </span>
              )}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 shrink-0">
            <div className="rounded-2xl bg-white/10 backdrop-blur-md border border-white/15 p-4 min-w-[148px]">
              <div className="flex items-center justify-between gap-2 text-xs text-emerald-200">
                <span className="inline-flex items-center gap-1.5">
                  <Sunrise className="w-4 h-4 text-amber-300" />
                  <span>আজকের সাহরী শেষ</span>
                </span>
                <button
                  type="button"
                  onClick={() =>
                    updateEventSetting('sehri', {
                      enabled: !ramadanAlarmConfig.sehri.enabled,
                    })
                  }
                  className="p-1 rounded-lg bg-white/10 hover:bg-white/20 transition-colors"
                  aria-label="সাহরীর এলার্ম চালু বা বন্ধ করুন"
                  title="সাহরীর এলার্ম"
                >
                  {ramadanAlarmConfig.enabled && ramadanAlarmConfig.sehri.enabled ? (
                    <Bell className="w-3.5 h-3.5 text-amber-300" />
                  ) : (
                    <BellOff className="w-3.5 h-3.5 text-emerald-200/60" />
                  )}
                </button>
              </div>
              <p className="text-xl font-bold tabular-nums mt-1.5">
                {formatShortTimeBn(todaySchedule.sehriEnd, use24Hour, city.timeZone)}
              </p>
            </div>
            <div className="rounded-2xl bg-white/10 backdrop-blur-md border border-white/15 p-4 min-w-[148px]">
              <div className="flex items-center justify-between gap-2 text-xs text-emerald-200">
                <span className="inline-flex items-center gap-1.5">
                  <Sunset className="w-4 h-4 text-amber-300" />
                  <span>আজকের ইফতার</span>
                </span>
                <button
                  type="button"
                  onClick={() =>
                    updateEventSetting('iftar', {
                      enabled: !ramadanAlarmConfig.iftar.enabled,
                    })
                  }
                  className="p-1 rounded-lg bg-white/10 hover:bg-white/20 transition-colors"
                  aria-label="ইফতারের এলার্ম চালু বা বন্ধ করুন"
                  title="ইফতারের এলার্ম"
                >
                  {ramadanAlarmConfig.enabled && ramadanAlarmConfig.iftar.enabled ? (
                    <Bell className="w-3.5 h-3.5 text-amber-300" />
                  ) : (
                    <BellOff className="w-3.5 h-3.5 text-emerald-200/60" />
                  )}
                </button>
              </div>
              <p className="text-xl font-bold tabular-nums mt-1.5">
                {formatShortTimeBn(todaySchedule.iftar, use24Hour, city.timeZone)}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Independent Sehri & Iftar Alarm / Notification Controls */}
      <section className="rounded-2xl border border-stone-200/90 dark:border-emerald-950/70 bg-white dark:bg-[#121C19] p-5 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-stone-100 dark:border-emerald-950/60">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-50 dark:bg-amber-950/50 text-amber-700 dark:text-amber-300 flex items-center justify-center shrink-0">
              <Bell className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-stone-900 dark:text-stone-100">
                সাহরী ও ইফতারের স্বতন্ত্র এলার্ম ও নোটিফিকেশন
              </h2>
              <p className="text-xs text-stone-500 dark:text-stone-400">
                নিয়মিত নামাজের এলার্ম থেকে সম্পূর্ণ আলাদাভাবে সাহরী ও ইফতারের সময়, সাউন্ড এবং সতর্কবার্তা নিয়ন্ত্রণ করুন
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleToggleBrowserNotifications}
              className={`min-h-[38px] px-3 rounded-xl border text-xs font-medium transition-colors ${
                ramadanAlarmConfig.browserNotifications
                  ? 'bg-emerald-50 dark:bg-emerald-950/60 border-emerald-300 dark:border-emerald-800 text-emerald-800 dark:text-emerald-200'
                  : 'bg-stone-50 dark:bg-[#0F1815] border-stone-200 dark:border-emerald-900/70 text-stone-700 dark:text-stone-300'
              }`}
            >
              {ramadanAlarmConfig.browserNotifications
                ? 'নোটিফিকেশন চালু'
                : 'নোটিফিকেশন চালু করুন'}
            </button>

            <button
              type="button"
              onClick={onStopSound}
              className="min-h-[38px] inline-flex items-center gap-1.5 px-3 rounded-xl border border-stone-200 dark:border-emerald-900/70 bg-stone-50 dark:bg-[#0F1815] text-xs font-medium text-stone-700 dark:text-stone-200 hover:bg-stone-100"
            >
              <Square className="w-3.5 h-3.5 text-rose-600" />
              <span>থামান</span>
            </button>

            <button
              type="button"
              onClick={() => {
                const nextVal = !ramadanAlarmConfig.enabled;
                if (nextVal) void ensureAlarmPermissionOnEnable();
                onUpdateRamadanAlarmConfig((prev) => ({...prev, enabled: nextVal}));
              }}
              className={`min-h-[38px] px-4 rounded-xl text-xs font-semibold transition-colors ${
                ramadanAlarmConfig.enabled
                  ? 'bg-emerald-700 hover:bg-emerald-800 text-white'
                  : 'bg-stone-200 dark:bg-stone-800 text-stone-700 dark:text-stone-300'
              }`}
            >
              {ramadanAlarmConfig.enabled ? 'সাহরী-ইফতার এলার্ম চালু' : 'সাহরী-ইফতার এলার্ম বন্ধ'}
            </button>
          </div>
        </div>

        {(notifNotice || (isNativeAlarm && ramadanAlarmConfig.enabled)) && (
          <p className="rounded-xl bg-emerald-50/80 dark:bg-emerald-950/35 border border-emerald-200/80 dark:border-emerald-900/60 px-3.5 py-2 text-xs text-emerald-800 dark:text-emerald-200">
            {notifNotice ||
              'অ্যান্ড্রয়েড অ্যাপে সাহরী ও ইফতারের এলার্ম স্বয়ংক্রিয়ভাবে শিডিউল করা থাকে — অ্যাপ বন্ধ থাকলেও সময়মতো এলার্ম ও নোটিফিকেশন পৌঁছাবে।'}
          </p>
        )}

        {ramadanAlarmConfig.enabled && <NativeAlarmReliabilityGuide />}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* Sehri Independent Alarm Card */}
          {(
            [
              {
                key: 'sehri' as RamadanEventKey,
                title: 'সাহরী এলার্ম',
                subtitle: `সাহরী শেষ: ${formatShortTimeBn(
                  todaySchedule.sehriEnd,
                  use24Hour,
                  city.timeZone
                )}`,
                triggerTimeStr: formatShortTimeBn(sehriTriggerDate, use24Hour, city.timeZone),
                triggerTimeMs: sehriTriggerDate.getTime(),
                icon: <Sunrise className="w-4 h-4 text-emerald-700 dark:text-emerald-400" />,
                testLabel: 'টেস্ট সাহরী',
              },
              {
                key: 'iftar' as RamadanEventKey,
                title: 'ইফতার এলার্ম',
                subtitle: `ইফতার: ${formatShortTimeBn(
                  todaySchedule.iftar,
                  use24Hour,
                  city.timeZone
                )}`,
                triggerTimeStr: formatShortTimeBn(iftarTriggerDate, use24Hour, city.timeZone),
                triggerTimeMs: iftarTriggerDate.getTime(),
                icon: <Sunset className="w-4 h-4 text-amber-600 dark:text-amber-400" />,
                testLabel: 'টেস্ট ইফতার',
              },
            ] as const
          ).map((item) => {
            const cfg = ramadanAlarmConfig[item.key];
            const isEventActive = ramadanAlarmConfig.enabled && cfg.enabled;
            return (
              <div
                key={item.key}
                className={`rounded-2xl border p-4 space-y-3.5 transition-colors ${
                  isEventActive
                    ? 'border-emerald-200 dark:border-emerald-800/80 bg-emerald-50/40 dark:bg-emerald-950/20'
                    : 'border-stone-200/80 dark:border-emerald-950/70 bg-stone-50/70 dark:bg-[#0F1815]'
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="space-y-0.5">
                    <div className="flex items-center gap-2">
                      {item.icon}
                      <h3 className="text-sm font-bold text-stone-900 dark:text-stone-100">
                        {item.title}
                      </h3>
                    </div>
                    <p className="text-xs text-stone-500 dark:text-stone-400 tabular-nums">
                      {item.subtitle} · এলার্ম বাজবে {item.triggerTimeStr}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => updateEventSetting(item.key, {enabled: !cfg.enabled})}
                    className={`min-h-[32px] px-3 rounded-lg text-xs font-semibold transition-colors ${
                      cfg.enabled
                        ? 'bg-emerald-700 text-white'
                        : 'bg-white dark:bg-[#121C19] border border-stone-200 dark:border-emerald-900 text-stone-600 dark:text-stone-300'
                    }`}
                  >
                    {cfg.enabled ? 'চালু' : 'বন্ধ'}
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <div>
                    <label className="block text-[11px] font-medium text-stone-500 mb-1">
                      কখন সতর্ক করবে
                    </label>
                    <select
                      value={cfg.minutesBefore}
                      onChange={(e) =>
                        updateEventSetting(item.key, {
                          minutesBefore: Number(
                            e.target.value
                          ) as RamadanEventAlarmSetting['minutesBefore'],
                        })
                      }
                      className="w-full min-h-[38px] px-2.5 rounded-xl border border-stone-200 dark:border-emerald-900/70 bg-white dark:bg-[#121C19] text-xs"
                    >
                      {LEAD_MINUTES_OPTIONS.map((opt) => (
                        <option key={opt.value} value={opt.value}>
                          {opt.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-[11px] font-medium text-stone-500 mb-1">
                      এলার্মের শব্দ
                    </label>
                    <select
                      value={cfg.soundType}
                      onChange={(e) =>
                        updateEventSetting(item.key, {
                          soundType: e.target.value as AlarmSoundType,
                        })
                      }
                      className="w-full min-h-[38px] px-2.5 rounded-xl border border-stone-200 dark:border-emerald-900/70 bg-white dark:bg-[#121C19] text-xs"
                    >
                      <option value="azan-chime">আজান সুরেলা চাইম</option>
                      <option value="gentle-bell">হালকা ঘণ্টা ধ্বনি</option>
                      <option value="silent">নীরব (স্ক্রিন ও নোটিফিকেশন)</option>
                      {customSounds.map((snd) => (
                        <option key={snd.id} value={`custom:${snd.id}`}>
                          কাস্টম: {snd.name}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                  <span className="text-[11px] font-medium text-stone-500 dark:text-stone-400 tabular-nums">
                    {isEventActive ? (
                      <LiveCountdownText
                        targetTimeMs={item.triggerTimeMs}
                        prefix="বাকি: "
                        passedText="আজকের সময় অতিক্রান্ত (আগামীকাল বাজবে)"
                      />
                    ) : (
                      'এই এলার্মটি বর্তমানে বন্ধ রয়েছে'
                    )}
                  </span>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => onPreviewSound(cfg.soundType)}
                      className="min-h-[32px] inline-flex items-center gap-1 px-2.5 rounded-lg border border-stone-200 dark:border-emerald-900 bg-white dark:bg-[#121C19] text-[11px] font-medium text-stone-700 dark:text-stone-200 hover:bg-stone-100"
                    >
                      <Play className="w-3 h-3 text-emerald-700 dark:text-emerald-400" />
                      <span>শুনুন</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onTestRamadanAlarm(item.key)}
                      className="min-h-[32px] inline-flex items-center gap-1 px-2.5 rounded-lg bg-amber-500 hover:bg-amber-600 text-white text-[11px] font-semibold transition-colors"
                    >
                      <Volume2 className="w-3 h-3" />
                      <span>{item.testLabel}</span>
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        <p className="text-[11px] text-amber-800 dark:text-amber-300/90 bg-amber-50/80 dark:bg-amber-950/25 border border-amber-200/70 dark:border-amber-900/50 rounded-xl px-3 py-2 leading-relaxed">
          <strong>কাস্টম সাউন্ড নোট:</strong> নিজস্ব কাস্টম অডিও ফাইল অ্যাপ খোলা থাকা অবস্থায় বাজবে; অ্যাপ সম্পূর্ণ বন্ধ থাকা অবস্থায় অ্যান্ড্রয়েড ব্যাকগ্রাউন্ড নোটিফিকেশনে বিল্ট-ইন আজান সুরেলা চাইম (অথবা ঘণ্টা/নীরব মোড) ব্যবহৃত হয়।
        </p>
      </section>

      {/* Sehri & Iftar Duas */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="rounded-2xl border border-stone-200/90 dark:border-emerald-950/70 bg-white dark:bg-[#121C19] p-5 space-y-2.5">
          <div className="flex items-center gap-2 text-xs font-semibold text-emerald-700 dark:text-emerald-400">
            <Moon className="w-4 h-4" />
            <span>রোজার পূর্ণাঙ্গ নিয়ত (সাহরীর সময়)</span>
          </div>
          <p className="font-arabic text-xl text-right text-stone-900 dark:text-stone-100 leading-loose">
            نَوَيْتُ أَنْ أَصُومَ غَدًا مِنْ شَهْرِ رَمَضَانَ الْمُبَارَكِ فَرْضًا لَكَ يَا اللَّهُ فَتَقَبَّلْ مِنِّي إِنَّكَ أَنْتَ السَّمِيعُ الْعَلِيمُ
          </p>
          <p className="text-xs sm:text-sm text-stone-700 dark:text-stone-200 leading-relaxed">
            <strong>উচ্চারণ:</strong> নাওয়াইতু আন আসূমা গাদাম মিন শাহরি রামাদা-নাল মুবা-রাকি ফারদাল লাকা ইয়া আল্লাহু ফাতাকাব্বাল মিন্নী ইন্নাকা আনতাস সামীউল আলীম।
          </p>
          <p className="text-xs sm:text-sm text-stone-600 dark:text-stone-300 leading-relaxed">
            <strong>অর্থ:</strong> হে আল্লাহ! আগামীকাল পবিত্র রমজান মাসের ফরজ রোজা রাখার নিয়ত করলাম, আপনি আমার পক্ষ থেকে তা কবুল করুন। নিশ্চয়ই আপনি সর্বশ্রোতা ও সর্বজ্ঞ।
          </p>
          <p className="text-[11px] sm:text-xs text-stone-500 dark:text-stone-400 leading-relaxed pt-1 border-t border-stone-100 dark:border-emerald-950/60">
            <strong>নোট:</strong> রোজার জন্য অন্তরের সংকল্পই মূল নিয়ত; বাংলায় মনে মনে নিয়ত করলেও রোজা শুদ্ধ হয়। প্রচলিত সংক্ষিপ্ত আরবি: <em>বিসাওমি গাদিন নাওয়াইতু মিন শাহরি রামাদান</em> (بِصَوْمِ غَدٍ نَوَيْتُ مِنْ شَهْرِ رَمَضَانَ)।
          </p>
        </div>

        <div className="rounded-2xl border border-stone-200/90 dark:border-emerald-950/70 bg-white dark:bg-[#121C19] p-5 space-y-2.5">
          <div className="flex items-center gap-2 text-xs font-semibold text-amber-700 dark:text-amber-400">
            <Sunset className="w-4 h-4" />
            <span>ইফতারের সুন্নাহ দোয়া</span>
          </div>
          <p className="font-arabic text-xl text-right text-stone-900 dark:text-stone-100 leading-loose">
            ذَهَبَ الظَّمَأُ وَابْتَلَّتِ الْعُرُوقُ وَثَبَتَ الْأَجْرُ إِنْ شَاءَ اللَّهُ
          </p>
          <p className="text-xs sm:text-sm text-stone-700 dark:text-stone-200 leading-relaxed">
            <strong>উচ্চারণ:</strong> যাহাবায যামাউ ওয়াবতাল্লাতিল উরূকু ওয়া সাবাতাল আজরু ইন শা-আল্লাহ।
          </p>
          <p className="text-xs sm:text-sm text-stone-600 dark:text-stone-300 leading-relaxed">
            <strong>অর্থ:</strong> পিপাসা দূর হয়েছে, শিরা-উপশিরা সিক্ত হয়েছে এবং ইনশাআল্লাহ সওয়াব নির্ধারিত হয়ে গেছে। (সুনানে আবু দাউদ: ২৩৫৭)
          </p>
          <div className="pt-2 border-t border-stone-100 dark:border-emerald-950/60 space-y-1">
            <p className="text-[11px] font-semibold text-stone-600 dark:text-stone-300">
              অপর পরিচিত ইফতারের দোয়া:
            </p>
            <p className="font-arabic text-lg text-right text-stone-900 dark:text-stone-100 leading-loose">
              اللَّهُمَّ لَكَ صُمْتُ وَعَلَىٰ رِزْقِكَ أَفْطَرْتُ
            </p>
            <p className="text-[11px] sm:text-xs text-stone-600 dark:text-stone-300 leading-relaxed">
              <strong>উচ্চারণ:</strong> আল্লাহুম্মা লাকা সুমতু ওয়া আলা রিযকিকা আফতারতু। <strong>অর্থ:</strong> হে আল্লাহ! আপনারই জন্য রোজা রেখেছি এবং আপনার দেওয়া রিজিক দিয়েই ইফতার করছি।
            </p>
          </div>
        </div>
      </div>

      {/* 30-Day Ramadan Timetable */}
      <div className="rounded-2xl border border-stone-200/90 dark:border-emerald-950/70 bg-white dark:bg-[#121C19] overflow-hidden">
        <div className="p-4 sm:p-5 border-b border-stone-100 dark:border-emerald-950/60 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-base sm:text-lg font-bold text-stone-900 dark:text-stone-100">
              ৩০ দিনের পূর্ণাঙ্গ ক্যালেন্ডার ({toBengaliDigits(ramadanSchedule.hijriYear)} হিজরি)
            </h2>
            <p className="text-xs text-stone-500 dark:text-stone-400 tabular-nums mt-0.5">
              সম্পন্ন রোজা: {toBengaliDigits(fastedDays.length)} / ৩০ · চাঁদ দেখা সমন্বয়:{' '}
              {hijriOffset === 0
                ? 'সঠিক'
                : `${hijriOffset > 0 ? '+' : ''}${toBengaliDigits(hijriOffset)} দিন`}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-stone-100 dark:bg-[#0F1815]">
              <button
                type="button"
                onClick={() => setHijriOffset(saveHijriDayOffset(hijriOffset - 1))}
                disabled={hijriOffset <= -2}
                className="min-h-[32px] px-2 rounded-lg text-[11px] font-semibold text-stone-700 dark:text-stone-200 hover:bg-white dark:hover:bg-[#121C19] disabled:opacity-40"
              >
                -১ দিন
              </button>
              <button
                type="button"
                onClick={() => setHijriOffset(saveHijriDayOffset(hijriOffset + 1))}
                disabled={hijriOffset >= 2}
                className="min-h-[32px] px-2 rounded-lg text-[11px] font-semibold text-stone-700 dark:text-stone-200 hover:bg-white dark:hover:bg-[#121C19] disabled:opacity-40"
              >
                +১ দিন
              </button>
            </div>
            <div className="flex items-center gap-1 p-1 rounded-xl bg-stone-100 dark:bg-[#0F1815]">
              {(['সব', 'রহমত', 'মাগফিরাত', 'নাজাত'] as const).map((tab) => (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setAshraFilter(tab)}
                  className={`min-h-[36px] px-3 rounded-lg text-xs font-medium whitespace-nowrap transition-colors ${
                    ashraFilter === tab
                      ? 'bg-white dark:bg-emerald-700 text-stone-900 dark:text-white shadow-sm'
                      : 'text-stone-600 dark:text-stone-400'
                  }`}
                >
                  {tab === 'সব' ? '৩০ দিন' : `${tab} (১০ দিন)`}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-stone-100 dark:border-emerald-950/60 text-xs text-stone-500 dark:text-stone-400 bg-stone-50/70 dark:bg-[#0F1815]">
                <th className="py-3 px-4 font-semibold">রমজান</th>
                <th className="py-3 px-4 font-semibold">আশরা</th>
                <th className="py-3 px-4 font-semibold">তারিখ</th>
                <th className="py-3 px-4 font-semibold">সাহরী শেষ</th>
                <th className="py-3 px-4 font-semibold">ফজর</th>
                <th className="py-3 px-4 font-semibold">ইফতার</th>
                <th className="py-3 px-4 font-semibold text-right">রোজা ট্র্যাকার</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100 dark:divide-emerald-950/50 tabular-nums">
              {filteredRows.map((row) => {
                const isFasted = fastedDays.includes(row.ramadanDay);
                return (
                  <tr
                    key={row.ramadanDay}
                    className={
                      row.isToday
                        ? 'bg-amber-50/75 dark:bg-amber-950/30 font-medium'
                        : isFasted
                          ? 'bg-emerald-50/50 dark:bg-emerald-950/30'
                          : 'hover:bg-stone-50/60 dark:hover:bg-emerald-950/20'
                    }
                  >
                    <td className="py-3 px-4 font-semibold text-stone-900 dark:text-stone-100 whitespace-nowrap">
                      {toBengaliDigits(row.ramadanDay)} রমজান{row.isToday ? ' · আজ' : ''}
                    </td>
                    <td className="py-3 px-4 text-xs text-stone-600 dark:text-stone-400 whitespace-nowrap">
                      {row.ashra}
                    </td>
                    <td className="py-3 px-4 text-stone-700 dark:text-stone-300 whitespace-nowrap">
                      {row.dateLabelBn}
                    </td>
                    <td className="py-3 px-4 font-medium text-emerald-800 dark:text-emerald-300 whitespace-nowrap">
                      {row.sehriEnd}
                    </td>
                    <td className="py-3 px-4 text-stone-600 dark:text-stone-400 whitespace-nowrap">
                      {row.fajr}
                    </td>
                    <td className="py-3 px-4 font-semibold text-amber-700 dark:text-amber-400 whitespace-nowrap">
                      {row.iftar}
                    </td>
                    <td className="py-3 px-4 text-right">
                      <button
                        type="button"
                        onClick={() => toggleFastDay(row.ramadanDay)}
                        className={`inline-flex items-center justify-center w-8 h-8 rounded-lg border transition-colors ${
                          isFasted
                            ? 'bg-emerald-600 border-emerald-600 text-white'
                            : 'border-stone-300 dark:border-emerald-800 text-transparent hover:border-emerald-500'
                        }`}
                        aria-label={`${toBengaliDigits(row.ramadanDay)} রমজানের রোজা চিহ্নিত করুন`}
                      >
                        <Check className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
});
