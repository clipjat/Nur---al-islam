import React, {useMemo, useRef, useState} from 'react';
import {
  AlertTriangle,
  Bell,
  BellOff,
  CheckCircle2,
  Clock,
  LayoutGrid,
  MapPin,
  Moon,
  Music,
  Play,
  Smartphone,
  Square,
  Sun,
  Trash2,
  Upload,
  Users,
  Volume2,
} from 'lucide-react';
import {
  AlarmSoundType,
  CalculationMethodKey,
  CityLocation,
  ComputedPrayerSchedule,
  CustomAlarmSound,
  JamaatMinutesBefore,
  JamaatReminderConfig,
  MazhabType,
  PrayerAlarmConfig,
} from '../types/islamic';
import {
  formatGregorianDateBn,
  formatShortTimeBn,
  toBengaliDigits,
} from '../utils/bengali';
import {
  isNativePrayerWidgetSupported,
  requestPinAndroidHomeWidget,
  toggleNativeStatusBarNotification,
} from '../utils/nativePrayerWidget';
import {FARD_PRAYER_NAMES_BN, FardPrayerKey} from '../utils/prayerAlarm';
import {
  CALCULATION_METHODS,
  PRESET_CITIES,
  evaluateLiveMakruhStatus,
  getNextSevenDaysSchedule,
} from '../utils/prayerTimes';
import {
  getDateKeyForTimeZone,
  getReminderPermissionStatus,
  requestDailyReminderPermission,
} from '../utils/dailyAmalReminder';
import {
  SUGGESTED_JAMAAT_OFFSETS_MIN,
  computeSuggestedJamaatTime,
  formatJamaatClockBn,
  isNativePrayerAlarmSupported,
  togglePrayerOrRamadanNotificationsWithPermission,
} from '../utils/prayerNotifications';
import {LiveCountdownText} from './LiveCountdownText';
import {NativeAlarmReliabilityGuide} from './NativeAlarmReliabilityGuide';

interface PrayerTimesViewProps {
  now: Date;
  city: CityLocation;
  mazhab: MazhabType;
  method: CalculationMethodKey;
  use24Hour: boolean;
  schedule: ComputedPrayerSchedule;
  alarmConfig: PrayerAlarmConfig;
  jamaatConfig: JamaatReminderConfig;
  customSounds: CustomAlarmSound[];
  onUpdateAlarmConfig: (updater: (prev: PrayerAlarmConfig) => PrayerAlarmConfig) => void;
  onUpdateJamaatConfig: (updater: (prev: JamaatReminderConfig) => JamaatReminderConfig) => void;
  onUploadCustomSound: (file: File) => Promise<void>;
  onDeleteCustomSound: (id: string) => Promise<void>;
  onPreviewSound: (soundType: AlarmSoundType) => void;
  onStopSound: () => void;
  onTestAlarm: () => void;
  onTestJamaatAlarm: (prayerKey: FardPrayerKey) => void;
  onChangeCity: (cityId: string) => void;
  onChangeMazhab: (mazhab: MazhabType) => void;
  onChangeMethod: (method: CalculationMethodKey) => void;
  onToggle24Hour: () => void;
  onDetectGps: () => void;
  isLocating: boolean;
  statusBarPrayerEnabled: boolean;
  onToggleStatusBarPrayer: (enabled: boolean) => void;
}

export const PrayerTimesView: React.FC<PrayerTimesViewProps> = React.memo(({
  now,
  city,
  mazhab,
  method,
  use24Hour,
  schedule,
  alarmConfig,
  jamaatConfig,
  customSounds,
  onUpdateAlarmConfig,
  onUpdateJamaatConfig,
  onUploadCustomSound,
  onDeleteCustomSound,
  onPreviewSound,
  onStopSound,
  onTestAlarm,
  onTestJamaatAlarm,
  onChangeCity,
  onChangeMazhab,
  onChangeMethod,
  onToggle24Hour,
  onDetectGps,
  isLocating,
  statusBarPrayerEnabled,
  onToggleStatusBarPrayer,
}) => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [widgetNotice, setWidgetNotice] = useState<string | null>(null);
  const [alarmPermNotice, setAlarmPermNotice] = useState<string | null>(null);
  const [jamaatNotice, setJamaatNotice] = useState<string | null>(null);
  const [isPinningWidget, setIsPinningWidget] = useState(false);
  const todayDateKey = getDateKeyForTimeZone(now, city.timeZone);
  const nextSevenDays = useMemo(
    () => getNextSevenDaysSchedule(city, now, mazhab, method),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [city, todayDateKey, mazhab, method]
  );
  const isNativeAndroid = isNativePrayerWidgetSupported();
  const isNativeAlarm = isNativePrayerAlarmSupported();

  const ensureNativeAlarmPermissionOnEnable = async () => {
    const perm = await getReminderPermissionStatus();
    if (perm === 'granted') {
      onUpdateAlarmConfig((prev) =>
        prev.browserNotifications ? prev : {...prev, browserNotifications: true}
      );
      return;
    }
    if (perm === 'prompt') {
      const nextPerm = await requestDailyReminderPermission();
      if (nextPerm === 'granted') {
        onUpdateAlarmConfig((prev) => ({...prev, browserNotifications: true}));
        setAlarmPermNotice(
          isNativeAlarm
            ? '৫ ওয়াক্ত নামাজের ব্যাকগ্রাউন্ড এলার্ম শিডিউল হয়েছে (অ্যাপ বন্ধ থাকলেও বাজবে)।'
            : 'নোটিফিকেশন অনুমতি চালু হয়েছে।'
        );
      } else {
        setAlarmPermNotice(
          'অ্যাপ বন্ধ থাকলেও নামাজের এলার্ম ও আজান শুনতে নোটিফিকেশন অনুমতি দিন।'
        );
      }
    } else if (perm === 'denied') {
      setAlarmPermNotice(
        'নোটিফিকেশন অনুমতি বন্ধ আছে — অ্যাপ বন্ধ থাকলে এলার্ম পেতে ফোনের সেটিংস থেকে অনুমতি দিন।'
      );
    }
  };

  const ensureJamaatPermissionOnEnable = async () => {
    const perm = await getReminderPermissionStatus();
    if (perm === 'granted') {
      onUpdateJamaatConfig((prev) =>
        prev.browserNotifications ? prev : {...prev, browserNotifications: true}
      );
      return;
    }
    if (perm === 'prompt') {
      const nextPerm = await requestDailyReminderPermission();
      if (nextPerm === 'granted') {
        onUpdateJamaatConfig((prev) => ({...prev, browserNotifications: true}));
        setJamaatNotice(
          isNativeAlarm
            ? 'জামাতের রিমাইন্ডার আগামী ১৪ দিনের জন্য শিডিউল হয়েছে (অ্যাপ বন্ধ থাকলেও বাজবে)।'
            : 'জামাত রিমাইন্ডারের নোটিফিকেশন অনুমতি চালু হয়েছে।'
        );
      } else {
        setJamaatNotice(
          'অ্যাপ বন্ধ থাকলেও জামাত রিমাইন্ডার পেতে নোটিফিকেশন অনুমতি দিন।'
        );
      }
    } else if (perm === 'denied') {
      setJamaatNotice(
        'নোটিফিকেশন অনুমতি বন্ধ আছে — ফোনের/ব্রাউজারের সেটিংস থেকে অনুমতি দিন।'
      );
    }
  };

  const handleAutoFillJamaatTimes = () => {
    onUpdateJamaatConfig((prev) => {
      const nextPrayers = {...prev.prayers};
      (['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'] as FardPrayerKey[]).forEach((k) => {
        nextPrayers[k] = {
          ...nextPrayers[k],
          time: computeSuggestedJamaatTime(
            schedule[k],
            SUGGESTED_JAMAAT_OFFSETS_MIN[k],
            city.timeZone
          ),
        };
      });
      return {...prev, prayers: nextPrayers};
    });
    setJamaatNotice(
      'আজকের ওয়াক্ত অনুযায়ী ৫ ওয়াক্তের সম্ভাব্য জামাতের সময় (ফজর +২৫মি., যোহর +৩০মি., আসর +২০মি., মাগরিব +৫মি., ইশা +২০মি.) সেট হয়েছে।'
    );
  };

  const handleToggleStatusBar = async () => {
    const nextVal = !statusBarPrayerEnabled;
    onToggleStatusBarPrayer(nextVal);
    const res = await toggleNativeStatusBarNotification(nextVal);
    setWidgetNotice(res.message);
  };

  const handlePinHomeWidget = async () => {
    setIsPinningWidget(true);
    const res = await requestPinAndroidHomeWidget();
    setIsPinningWidget(false);
    setWidgetNotice(res.message);
  };

  const makruhStatus = useMemo(
    () => evaluateLiveMakruhStatus(schedule, now),
    [schedule, now]
  );

  const extraTimes = [
    {label: 'সাহরীর শেষ সময়', time: formatShortTimeBn(schedule.sehriEnd, use24Hour, city.timeZone), icon: Moon},
    {label: 'ইশরাক শুরু', time: formatShortTimeBn(schedule.ishraq, use24Hour, city.timeZone), icon: Sun},
    {label: 'মধ্যরাত', time: formatShortTimeBn(schedule.midnight, use24Hour, city.timeZone), icon: Clock},
    {label: 'তাহাজ্জুদ শেষ', time: formatShortTimeBn(schedule.tahajjudEnd, use24Hour, city.timeZone), icon: Moon},
  ];

  return (
    <div className="space-y-6">
      {/* Header & Controls */}
      <div className="rounded-2xl border border-stone-200/90 dark:border-emerald-950/70 bg-white dark:bg-[#121C19] p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h1 className="text-xl sm:text-2xl font-bold text-stone-900 dark:text-stone-100">
              নামাজের সময়সূচী · {city.nameBn}
            </h1>
            <p className="text-sm text-stone-500 dark:text-stone-400 mt-0.5">
              {formatGregorianDateBn(now, city.timeZone)}
            </p>
          </div>
          <button
            type="button"
            onClick={onDetectGps}
            disabled={isLocating}
            className="min-h-[44px] inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 dark:bg-emerald-600 dark:hover:bg-emerald-500 text-white text-sm font-medium transition-colors whitespace-nowrap shrink-0"
          >
            <MapPin className="w-4 h-4" />
            <span>{isLocating ? 'খোঁজা হচ্ছে...' : 'বর্তমান অবস্থান (GPS)'}</span>
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 pt-2 border-t border-stone-100 dark:border-emerald-950/60">
          <div>
            <label className="block text-xs font-medium text-stone-500 dark:text-stone-400 mb-1.5">
              শহর বা জেলা নির্বাচন
            </label>
            <select
              value={city.id}
              onChange={(e) => onChangeCity(e.target.value)}
              className="w-full min-h-[44px] rounded-xl border border-stone-200 dark:border-emerald-900/70 bg-stone-50 dark:bg-[#0F1815] px-3 text-sm text-stone-900 dark:text-stone-100 focus:outline-none focus:ring-2 focus:ring-emerald-600"
            >
              {city.isCustomGps && (
                <option value={city.id}>{city.nameBn} (GPS)</option>
              )}
              {PRESET_CITIES.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.nameBn} ({c.country})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-stone-500 dark:text-stone-400 mb-1.5">
              মাজহাব (আসরের সময়)
            </label>
            <div className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-stone-100 dark:bg-[#0F1815]">
              <button
                type="button"
                onClick={() => onChangeMazhab('hanafi')}
                className={`min-h-[36px] rounded-lg text-xs font-medium transition-colors ${
                  mazhab === 'hanafi'
                    ? 'bg-white dark:bg-emerald-700 text-stone-900 dark:text-white shadow-sm'
                    : 'text-stone-600 dark:text-stone-400'
                }`}
              >
                হানাফি
              </button>
              <button
                type="button"
                onClick={() => onChangeMazhab('shafi')}
                className={`min-h-[36px] rounded-lg text-xs font-medium transition-colors ${
                  mazhab === 'shafi'
                    ? 'bg-white dark:bg-emerald-700 text-stone-900 dark:text-white shadow-sm'
                    : 'text-stone-600 dark:text-stone-400'
                }`}
              >
                শাফেয়ী
              </button>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-stone-500 dark:text-stone-400 mb-1.5">
              গণনা পদ্ধতি
            </label>
            <select
              value={method}
              onChange={(e) => onChangeMethod(e.target.value as CalculationMethodKey)}
              className="w-full min-h-[44px] rounded-xl border border-stone-200 dark:border-emerald-900/70 bg-stone-50 dark:bg-[#0F1815] px-3 text-sm text-stone-900 dark:text-stone-100 focus:outline-none focus:ring-2 focus:ring-emerald-600"
            >
              {CALCULATION_METHODS.map((m) => (
                <option key={m.key} value={m.key}>
                  {m.labelBn}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-stone-500 dark:text-stone-400 mb-1.5">
              সময়ের ফরম্যাট
            </label>
            <button
              type="button"
              onClick={onToggle24Hour}
              className="w-full min-h-[44px] rounded-xl border border-stone-200 dark:border-emerald-900/70 bg-stone-50 dark:bg-[#0F1815] px-3 text-sm font-medium text-stone-800 dark:text-stone-200 hover:bg-stone-100 dark:hover:bg-emerald-950/50 transition-colors"
            >
              {use24Hour ? '২৪-ঘণ্টা ফরম্যাট চালু' : '১২-ঘণ্টা ফরম্যাট (AM/PM)'}
            </button>
          </div>
        </div>
      </div>

      {/* Today's 6 Times + Extra Sunnah Times */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-8 grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
          {schedule.prayers.map((p) => {
            const isActive = schedule.currentPrayerId === p.id;
            const isFardPrayer = p.id !== 'sunrise';
            const fardKey = p.id as FardPrayerKey;
            const alarmOn = isFardPrayer && alarmConfig.enabled && alarmConfig.prayers[fardKey];
            return (
              <div
                key={p.id}
                className={`rounded-2xl border p-4 transition-colors ${
                  isActive
                    ? 'bg-emerald-700 dark:bg-emerald-800 border-emerald-700 text-white'
                    : 'bg-white dark:bg-[#121C19] border-stone-200/90 dark:border-emerald-950/70 text-stone-900 dark:text-stone-100'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className={`text-sm font-semibold ${isActive ? 'text-emerald-100' : 'text-stone-600 dark:text-stone-300'}`}>
                    {p.nameBn}
                  </span>
                  <div className="flex items-center gap-2">
                    <span className={`font-arabic text-lg ${isActive ? 'text-emerald-200' : 'text-emerald-700 dark:text-emerald-400'}`}>
                      {p.nameAr}
                    </span>
                    {isFardPrayer && (
                      <button
                        type="button"
                        onClick={() => {
                          if (!alarmConfig.prayers[fardKey]) {
                            void ensureNativeAlarmPermissionOnEnable();
                          }
                          onUpdateAlarmConfig((prev) => ({
                            ...prev,
                            enabled: true,
                            prayers: {
                              ...prev.prayers,
                              [fardKey]: !prev.prayers[fardKey],
                            },
                          }));
                        }}
                        className={`w-8 h-8 rounded-lg flex items-center justify-center transition-colors ${
                          alarmOn
                            ? isActive
                              ? 'bg-white/20 text-amber-200'
                              : 'bg-emerald-50 dark:bg-emerald-950/70 text-emerald-700 dark:text-emerald-400'
                            : isActive
                              ? 'bg-white/10 text-emerald-200/60'
                              : 'bg-stone-100 dark:bg-[#0F1815] text-stone-400'
                        }`}
                        aria-label={`${p.nameBn} নামাজের এলার্ম ${alarmOn ? 'বন্ধ' : 'চালু'} করুন`}
                        title={alarmOn ? 'এলার্ম চালু আছে' : 'এলার্ম বন্ধ আছে'}
                      >
                        {alarmOn ? <Bell className="w-4 h-4" /> : <BellOff className="w-4 h-4" />}
                      </button>
                    )}
                  </div>
                </div>
                <p className="text-2xl font-bold tabular-nums mt-2">
                  {p.formattedTime}
                </p>
                <p className={`text-xs mt-1 ${isActive ? 'text-emerald-100' : 'text-stone-500 dark:text-stone-400'}`}>
                  {isActive ? 'চলমান ওয়াক্ত' : p.isPrayer ? 'ফরজ নামাজ' : 'নফল / বিরতি'}
                </p>
                {isFardPrayer && jamaatConfig.enabled && jamaatConfig.prayers[fardKey]?.enabled && (
                  <p
                    className={`text-[11px] font-medium mt-1.5 tabular-nums flex items-center gap-1 ${
                      isActive
                        ? 'text-amber-200'
                        : 'text-emerald-700 dark:text-emerald-400'
                    }`}
                  >
                    <Users className="w-3 h-3 shrink-0" />
                    <span>
                      জামাত: {formatJamaatClockBn(jamaatConfig.prayers[fardKey].time, use24Hour)}
                    </span>
                  </p>
                )}
              </div>
            );
          })}
        </div>

        <div className="lg:col-span-4 rounded-2xl border border-stone-200/90 dark:border-emerald-950/70 bg-white dark:bg-[#121C19] p-5 space-y-3">
          <h2 className="text-base font-bold text-stone-900 dark:text-stone-100">
            নফল ও বিশেষ সময়
          </h2>
          <div className="divide-y divide-stone-100 dark:divide-emerald-950/60">
            {extraTimes.map((item) => {
              const Icon = item.icon;
              return (
                <div key={item.label} className="flex items-center justify-between py-3 first:pt-1 last:pb-1">
                  <span className="flex items-center gap-2.5 text-sm text-stone-700 dark:text-stone-300">
                    <Icon className="w-4 h-4 text-emerald-700 dark:text-emerald-400" />
                    <span>{item.label}</span>
                  </span>
                  <span className="text-sm font-semibold text-stone-900 dark:text-stone-100 tabular-nums">
                    {item.time}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Live Forbidden / Makruh Prayer Windows Card */}
      <div
        className={`rounded-2xl border p-5 space-y-4 ${
          makruhStatus.activeWindow
            ? 'border-amber-400 dark:border-amber-700 bg-amber-50/75 dark:bg-amber-950/25'
            : 'border-stone-200/90 dark:border-emerald-950/70 bg-white dark:bg-[#121C19]'
        }`}
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-3">
            <span
              className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                makruhStatus.activeWindow
                  ? 'bg-amber-600 text-white'
                  : 'bg-amber-50 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300'
              }`}
            >
              {makruhStatus.activeWindow ? (
                <AlertTriangle className="w-5 h-5" />
              ) : (
                <CheckCircle2 className="w-5 h-5" />
              )}
            </span>
            <div>
              <h2 className="text-base font-bold text-stone-900 dark:text-stone-100">
                {makruhStatus.activeWindow
                  ? `সতর্কতা: এখন ${makruhStatus.activeWindow.titleBn} চলছে`
                  : 'নামাজের নিষিদ্ধ ও মাকরূহ ওয়াক্ত'}
              </h2>
              <p className="text-xs text-stone-600 dark:text-stone-300 mt-0.5">
                {makruhStatus.activeWindow
                  ? makruhStatus.activeWindow.noteBn
                  : makruhStatus.isAfterFajrMakruh
                    ? 'এখন ফজরের পর সূর্যোদয় পর্যন্ত শুধু নফল নামাজ পড়া মাকরূহ (কাযা ও ফরজ নয়)।'
                    : makruhStatus.isAfterAsrMakruh
                      ? 'এখন আসরের পর সূর্যাস্তের আগ পর্যন্ত নফল নামাজ পড়া মাকরূহ।'
                      : 'বর্তমানে কোনো নিষিদ্ধ ওয়াক্ত চলছে না — ফরজ, কাযা ও নফল পড়া বৈধ।'}
              </p>
            </div>
          </div>

          {makruhStatus.activeWindow && (
            <div className="rounded-xl bg-amber-900 text-amber-50 px-3.5 py-2 text-xs font-semibold font-mono-nums tabular-nums shrink-0">
              শেষ হতে বাকি:{' '}
              <LiveCountdownText targetTimeMs={makruhStatus.activeWindow.end.getTime()} />
            </div>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {makruhStatus.allWindows.map((win) => {
            const isNow = makruhStatus.activeWindow?.id === win.id;
            return (
              <div
                key={win.id}
                className={`rounded-xl border p-3.5 space-y-1.5 ${
                  isNow
                    ? 'border-amber-500 bg-white dark:bg-[#121C19]'
                    : 'border-stone-200/80 dark:border-emerald-950/60 bg-stone-50/75 dark:bg-[#0F1815]'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <p className="text-xs font-bold text-stone-900 dark:text-stone-100">
                    {win.titleBn}
                  </p>
                  {isNow && (
                    <span className="text-[10px] font-bold text-amber-700 dark:text-amber-300">
                      চলমান
                    </span>
                  )}
                </div>
                <p className="text-sm font-bold text-amber-800 dark:text-amber-300 tabular-nums">
                  {formatShortTimeBn(win.start, use24Hour, city.timeZone)} –{' '}
                  {formatShortTimeBn(win.end, use24Hour, city.timeZone)}
                </p>
                <p className="text-[11px] text-stone-600 dark:text-stone-400 leading-relaxed">
                  {win.noteBn}
                </p>
              </div>
            );
          })}
        </div>
      </div>

      {/* Prayer Alarm & Azan Reminder Controls */}
      <div className="rounded-2xl border border-stone-200/90 dark:border-emerald-950/70 bg-white dark:bg-[#121C19] p-5 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-stone-100 dark:border-emerald-950/60">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-50 dark:bg-emerald-950/70 text-emerald-700 dark:text-emerald-400 flex items-center justify-center shrink-0">
              <Bell className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-stone-900 dark:text-stone-100">
                নামাজের এলার্ম ও আজান রিমাইন্ডার
              </h2>
              <p className="text-xs text-stone-500 dark:text-stone-400">
                নিজের ফাইল থেকে একাধিক অডিও আপলোড করুন এবং প্রতিটি ওয়াক্তে আলাদা এলার্ম সাউন্ড সেট করুন
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onTestAlarm}
              className="min-h-[40px] inline-flex items-center gap-1.5 px-3.5 rounded-xl border border-stone-200 dark:border-emerald-900/70 bg-stone-50 dark:bg-[#0F1815] text-xs font-medium text-stone-700 dark:text-stone-200 hover:bg-stone-100 dark:hover:bg-emerald-950/50 transition-colors"
            >
              <Volume2 className="w-4 h-4 text-emerald-700 dark:text-emerald-400" />
              <span>টেস্ট এলার্ম</span>
            </button>
            <button
              type="button"
              onClick={onStopSound}
              className="min-h-[40px] inline-flex items-center gap-1.5 px-3 rounded-xl border border-stone-200 dark:border-emerald-900/70 bg-stone-50 dark:bg-[#0F1815] text-xs font-medium text-stone-700 dark:text-stone-200 hover:bg-stone-100"
            >
              <Square className="w-3.5 h-3.5 text-rose-600" />
              <span>থামান</span>
            </button>
            <button
              type="button"
              onClick={() => {
                const nextEnabled = !alarmConfig.enabled;
                if (nextEnabled) {
                  void ensureNativeAlarmPermissionOnEnable();
                }
                onUpdateAlarmConfig((prev) => ({...prev, enabled: nextEnabled}));
              }}
              className={`min-h-[40px] px-4 rounded-xl text-xs font-semibold transition-colors ${
                alarmConfig.enabled
                  ? 'bg-emerald-700 hover:bg-emerald-800 text-white'
                  : 'bg-stone-200 dark:bg-stone-800 text-stone-700 dark:text-stone-300'
              }`}
            >
              {alarmConfig.enabled ? 'এলার্ম চালু আছে' : 'এলার্ম বন্ধ'}
            </button>
          </div>
        </div>

        {(alarmPermNotice || (isNativeAlarm && alarmConfig.enabled)) && (
          <p className="rounded-xl bg-emerald-50/80 dark:bg-emerald-950/35 border border-emerald-200/80 dark:border-emerald-900/60 px-3.5 py-2 text-xs text-emerald-800 dark:text-emerald-200">
            {alarmPermNotice ||
              'অ্যান্ড্রয়েড অ্যাপে নামাজের এলার্ম আগামী ১৪ দিনের জন্য শিডিউল থাকে — অ্যাপ সম্পূর্ণ বন্ধ থাকলেও নির্ধারিত সময়ে আজান/এলার্ম নোটিফিকেশন বাজবে।'}
          </p>
        )}

        {alarmConfig.enabled && <NativeAlarmReliabilityGuide />}

        {/* Global Default Alarm Controls */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-medium text-stone-500 dark:text-stone-400 mb-1.5">
              ডিফল্ট সময় (সব ওয়াক্তের জন্য)
            </label>
            <select
              value={alarmConfig.minutesBefore}
              onChange={(e) =>
                onUpdateAlarmConfig((prev) => ({
                  ...prev,
                  minutesBefore: Number(e.target.value) as PrayerAlarmConfig['minutesBefore'],
                }))
              }
              className="w-full min-h-[42px] rounded-xl border border-stone-200 dark:border-emerald-900/70 bg-stone-50 dark:bg-[#0F1815] px-3 text-sm text-stone-900 dark:text-stone-100"
            >
              <option value={0}>ওয়াক্ত শুরুর ঠিক সময়ে</option>
              <option value={5}>{toBengaliDigits(5)} মিনিট আগে</option>
              <option value={10}>{toBengaliDigits(10)} মিনিট আগে</option>
              <option value={15}>{toBengaliDigits(15)} মিনিট আগে</option>
              <option value={30}>{toBengaliDigits(30)} মিনিট আগে</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-stone-500 dark:text-stone-400 mb-1.5">
              ডিফল্ট এলার্ম সাউন্ড
            </label>
            <select
              value={alarmConfig.soundType}
              onChange={(e) =>
                onUpdateAlarmConfig((prev) => ({
                  ...prev,
                  soundType: e.target.value as AlarmSoundType,
                }))
              }
              className="w-full min-h-[42px] rounded-xl border border-stone-200 dark:border-emerald-900/70 bg-stone-50 dark:bg-[#0F1815] px-3 text-sm text-stone-900 dark:text-stone-100"
            >
              <option value="azan-chime">আজান সুরেলা চাইম</option>
              <option value="gentle-bell">হালকা ঘণ্টা ধ্বনি</option>
              <option value="silent">নীরব (শুধু স্ক্রিন বার্তা ও ভাইব্রেশন)</option>
              {customSounds.map((snd) => (
                <option key={snd.id} value={`custom:${snd.id}`}>
                  কাস্টম: {snd.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-stone-500 dark:text-stone-400 mb-1.5">
              সিস্টেম / ব্রাউজার নোটিফিকেশন
            </label>
            <button
              type="button"
              onClick={async () => {
                setAlarmPermNotice(null);
                const {permission, nextEnabled} =
                  await togglePrayerOrRamadanNotificationsWithPermission(
                    alarmConfig.browserNotifications
                  );
                onUpdateAlarmConfig((prev) => ({
                  ...prev,
                  browserNotifications: nextEnabled,
                }));
                if (!nextEnabled && permission !== 'granted' && !alarmConfig.browserNotifications) {
                  setAlarmPermNotice(
                    permission === 'unsupported'
                      ? 'এই ব্রাউজারে সিস্টেম নোটিফিকেশন সমর্থিত নয়।'
                      : 'নোটিফিকেশন অনুমতি দেওয়া হয়নি — ফোনের/ব্রাউজারের সেটিংস থেকে চালু করুন।'
                  );
                } else if (nextEnabled && isNativeAlarm) {
                  setAlarmPermNotice(
                    'অ্যান্ড্রয়েড ব্যাকগ্রাউন্ড নামাজ এলার্ম ও নোটিফিকেশন সক্রিয় হয়েছে!'
                  );
                }
              }}
              className={`w-full min-h-[42px] rounded-xl border px-3 text-xs font-medium transition-colors ${
                alarmConfig.browserNotifications
                  ? 'bg-emerald-50 dark:bg-emerald-950/60 border-emerald-300 dark:border-emerald-800 text-emerald-800 dark:text-emerald-200'
                  : 'bg-stone-50 dark:bg-[#0F1815] border-stone-200 dark:border-emerald-900/70 text-stone-700 dark:text-stone-300'
              }`}
            >
              {alarmConfig.browserNotifications
                ? 'এলার্ম নোটিফিকেশন চালু'
                : 'এলার্ম নোটিফিকেশন চালু করুন'}
            </button>
          </div>
        </div>

        {/* Custom Audio File Upload & Multi-Sound Library */}
        <div className="rounded-xl border border-stone-200/80 dark:border-emerald-950/70 bg-stone-50/70 dark:bg-[#0F1815] p-4 space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-bold text-stone-900 dark:text-stone-100 flex items-center gap-2">
                <Music className="w-4 h-4 text-emerald-700 dark:text-emerald-400" />
                <span>নিজের ফাইল থেকে এলার্ম অডিও লাইব্রেরি</span>
              </h3>
              <p className="text-xs text-stone-500 dark:text-stone-400">
                যেকোনো MP3, WAV, M4A বা OGG আজান/রিংটোন একাধিক ফাইল হিসেবে সংরক্ষণ করুন
              </p>
            </div>
            <input
              ref={fileInputRef}
              type="file"
              accept="audio/*"
              multiple
              className="hidden"
              onChange={async (e) => {
                const files = Array.from(e.target.files || []);
                if (files.length === 0) return;
                setUploadError(null);
                setIsUploading(true);
                try {
                  for (const file of files) {
                    if (file.size > 15 * 1024 * 1024) {
                      setUploadError('ফাইলের সাইজ ১৫ মেগাবাইটের কম হতে হবে।');
                      continue;
                    }
                    await onUploadCustomSound(file);
                  }
                } catch {
                  setUploadError('অডিও ফাইল সেভ করা যায়নি। অনুগ্রহ করে অন্য অডিও ফাইল চেষ্টা করুন।');
                } finally {
                  setIsUploading(false);
                  e.target.value = '';
                }
              }}
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              disabled={isUploading}
              className="min-h-[38px] inline-flex items-center gap-2 px-3.5 py-1.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold shrink-0 transition-colors"
            >
              <Upload className="w-3.5 h-3.5" />
              <span>{isUploading ? 'সংরক্ষণ হচ্ছে...' : 'ফাইল থেকে অডিও যোগ করুন'}</span>
            </button>
          </div>

          {uploadError && (
            <p className="text-xs text-rose-600 dark:text-rose-400">{uploadError}</p>
          )}

          {customSounds.length > 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {customSounds.map((snd) => (
                <div
                  key={snd.id}
                  className="flex items-center justify-between gap-2 rounded-xl border border-stone-200 dark:border-emerald-900/70 bg-white dark:bg-[#121C19] px-3 py-2"
                >
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-stone-800 dark:text-stone-100 truncate">
                      {snd.name}
                    </p>
                    <p className="text-[11px] text-stone-500 dark:text-stone-400 tabular-nums">
                      {toBengaliDigits(Math.max(1, Math.round(snd.sizeBytes / 1024)))} কে.বি.
                    </p>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => onPreviewSound(`custom:${snd.id}`)}
                      className="w-8 h-8 rounded-lg bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-400 flex items-center justify-center hover:bg-emerald-100"
                      aria-label={`${snd.name} বাজিয়ে দেখুন`}
                      title="শুনুন"
                    >
                      <Play className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => void onDeleteCustomSound(snd.id)}
                      className="w-8 h-8 rounded-lg bg-rose-50 dark:bg-rose-950/40 text-rose-600 dark:text-rose-400 flex items-center justify-center hover:bg-rose-100"
                      aria-label={`${snd.name} মুছুন`}
                      title="মুছুন"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-xs text-stone-500 dark:text-stone-400">
              এখনো কোনো নিজস্ব অডিও ফাইল যোগ করা হয়নি। ফজরের জন্য আলাদা আজান বা অন্য ওয়াক্তের জন্য আলাদা অডিও আপলোড করতে পারেন।
            </p>
          )}

          <p className="text-[11px] text-amber-800 dark:text-amber-300/90 bg-amber-50/80 dark:bg-amber-950/25 border border-amber-200/70 dark:border-amber-900/50 rounded-lg px-3 py-2 leading-relaxed">
            <strong>কাস্টম সাউন্ড নোট:</strong> নিজস্ব আপলোড করা MP3/অডিও ফাইল অ্যাপ খোলা থাকা অবস্থায় বা প্রিভিউতে বাজবে। অ্যাপ সম্পূর্ণ বন্ধ থাকা অবস্থায় অ্যান্ড্রয়েড ব্যাকগ্রাউন্ড নোটিফিকেশন চ্যানেলে বিল্ট-ইন আজান সুরেলা চাইম (অথবা ঘণ্টা/নীরব মোড) বাজবে।
          </p>
        </div>

        {/* Independent Per-Prayer Sound & Timing Configuration */}
        <div className="space-y-2.5">
          <h3 className="text-xs font-bold text-stone-700 dark:text-stone-300">
            প্রতিটি ওয়াক্তের জন্য আলাদা সাউন্ড ও সময় সেট করুন
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-2.5">
            {(['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'] as FardPrayerKey[]).map((key) => {
              const isPrayerOn = alarmConfig.prayers[key];
              const prayerSound = alarmConfig.prayerSounds?.[key] || alarmConfig.soundType;
              const prayerOffset =
                alarmConfig.prayerMinutesBefore?.[key] ?? alarmConfig.minutesBefore;
              return (
                <div
                  key={key}
                  className={`rounded-xl border p-3 space-y-2 transition-colors ${
                    isPrayerOn
                      ? 'border-emerald-200 dark:border-emerald-900 bg-emerald-50/40 dark:bg-emerald-950/25'
                      : 'border-stone-200 dark:border-emerald-950/60 bg-stone-50/60 dark:bg-[#0F1815] opacity-75'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-stone-900 dark:text-stone-100">
                      {FARD_PRAYER_NAMES_BN[key]}
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        if (!isPrayerOn) {
                          void ensureNativeAlarmPermissionOnEnable();
                        }
                        onUpdateAlarmConfig((prev) => ({
                          ...prev,
                          enabled: true,
                          prayers: {...prev.prayers, [key]: !isPrayerOn},
                        }));
                      }}
                      className={`px-2 py-0.5 rounded-md text-[11px] font-semibold ${
                        isPrayerOn
                          ? 'bg-emerald-700 text-white'
                          : 'bg-stone-200 dark:bg-stone-800 text-stone-600 dark:text-stone-300'
                      }`}
                    >
                      {isPrayerOn ? 'চালু' : 'বন্ধ'}
                    </button>
                  </div>

                  <select
                    value={prayerSound}
                    onChange={(e) =>
                      onUpdateAlarmConfig((prev) => ({
                        ...prev,
                        prayerSounds: {
                          ...(prev.prayerSounds || {}),
                          [key]: e.target.value as AlarmSoundType,
                        },
                      }))
                    }
                    aria-label={`${FARD_PRAYER_NAMES_BN[key]} এলার্ম সাউন্ড`}
                    className="w-full min-h-[34px] rounded-lg border border-stone-200 dark:border-emerald-900/70 bg-white dark:bg-[#121C19] px-2 text-[11px]"
                  >
                    <option value="azan-chime">আজান চাইম</option>
                    <option value="gentle-bell">ঘণ্টা ধ্বনি</option>
                    <option value="silent">নীরব</option>
                    {customSounds.map((snd) => (
                      <option key={snd.id} value={`custom:${snd.id}`}>
                        {snd.name}
                      </option>
                    ))}
                  </select>

                  <select
                    value={prayerOffset}
                    onChange={(e) =>
                      onUpdateAlarmConfig((prev) => ({
                        ...prev,
                        prayerMinutesBefore: {
                          ...(prev.prayerMinutesBefore || {}),
                          [key]: Number(e.target.value) as PrayerAlarmConfig['minutesBefore'],
                        },
                      }))
                    }
                    aria-label={`${FARD_PRAYER_NAMES_BN[key]} রিমাইন্ডার সময়`}
                    className="w-full min-h-[34px] rounded-lg border border-stone-200 dark:border-emerald-900/70 bg-white dark:bg-[#121C19] px-2 text-[11px]"
                  >
                    <option value={0}>ঠিক ওয়াক্তে</option>
                    <option value={5}>{toBengaliDigits(5)} মি. আগে</option>
                    <option value={10}>{toBengaliDigits(10)} মি. আগে</option>
                    <option value={15}>{toBengaliDigits(15)} মি. আগে</option>
                    <option value={30}>{toBengaliDigits(30)} মি. আগে</option>
                  </select>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Custom Jama'at Time Reminders */}
      <div className="rounded-2xl border border-stone-200/90 dark:border-emerald-950/70 bg-white dark:bg-[#121C19] p-5 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-stone-100 dark:border-emerald-950/60">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-50 dark:bg-emerald-950/70 text-emerald-700 dark:text-emerald-400 flex items-center justify-center shrink-0">
              <Users className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-stone-900 dark:text-stone-100">
                জামাতের সময় রিমাইন্ডার
              </h2>
              <p className="text-xs text-stone-500 dark:text-stone-400">
                প্রতিটি ওয়াক্তে মসজিদের নির্ধারিত জামাতের সময়, কত মিনিট আগে জানাবে এবং আলাদা নোটিফিকেশন সাউন্ড সেট করুন
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleAutoFillJamaatTimes}
              className="min-h-[40px] inline-flex items-center gap-1.5 px-3 rounded-xl border border-stone-200 dark:border-emerald-900/70 bg-stone-50 dark:bg-[#0F1815] text-xs font-medium text-stone-700 dark:text-stone-200 hover:bg-stone-100 dark:hover:bg-emerald-950/50 transition-colors"
            >
              <Clock className="w-3.5 h-3.5 text-emerald-700 dark:text-emerald-400" />
              <span>ওয়াক্ত থেকে অটো-সেট</span>
            </button>
            <button
              type="button"
              onClick={() => {
                const nextEnabled = !jamaatConfig.enabled;
                if (nextEnabled) {
                  void ensureJamaatPermissionOnEnable();
                }
                onUpdateJamaatConfig((prev) => ({...prev, enabled: nextEnabled}));
              }}
              className={`min-h-[40px] px-4 rounded-xl text-xs font-semibold transition-colors ${
                jamaatConfig.enabled
                  ? 'bg-emerald-700 hover:bg-emerald-800 text-white'
                  : 'bg-stone-200 dark:bg-stone-800 text-stone-700 dark:text-stone-300'
              }`}
            >
              {jamaatConfig.enabled ? 'জামাত রিমাইন্ডার চালু' : 'চালু করুন'}
            </button>
          </div>
        </div>

        {(jamaatNotice || (isNativeAlarm && jamaatConfig.enabled)) && (
          <p className="rounded-xl bg-emerald-50/80 dark:bg-emerald-950/35 border border-emerald-200/80 dark:border-emerald-900/60 px-3.5 py-2 text-xs text-emerald-800 dark:text-emerald-200">
            {jamaatNotice ||
              'অ্যান্ড্রয়েড অ্যাপে জামাতের রিমাইন্ডার আগামী ১৪ দিনের জন্য শিডিউল থাকে। শুক্রবার যোহরের জায়গায় “জুমুআর জামাত” হিসেবে দেখাবে।'}
          </p>
        )}

        {jamaatConfig.enabled && !alarmConfig.enabled && <NativeAlarmReliabilityGuide compact />}

        <div className="flex flex-wrap items-center justify-between gap-2.5 text-xs">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={async () => {
                setJamaatNotice(null);
                const {permission, nextEnabled} =
                  await togglePrayerOrRamadanNotificationsWithPermission(
                    jamaatConfig.browserNotifications
                  );
                onUpdateJamaatConfig((prev) => ({
                  ...prev,
                  browserNotifications: nextEnabled,
                }));
                if (!nextEnabled && permission !== 'granted' && !jamaatConfig.browserNotifications) {
                  setJamaatNotice(
                    permission === 'unsupported'
                      ? 'এই ব্রাউজারে সিস্টেম নোটিফিকেশন সমর্থিত নয়।'
                      : 'নোটিফিকেশন অনুমতি দেওয়া হয়নি — ফোনের/ব্রাউজারের সেটিংস থেকে চালু করুন।'
                  );
                } else if (nextEnabled) {
                  setJamaatNotice('জামাতের সিস্টেম নোটিফিকেশন সক্রিয় হয়েছে।');
                }
              }}
              className={`min-h-[36px] inline-flex items-center gap-1.5 px-3 rounded-xl border font-medium transition-colors ${
                jamaatConfig.browserNotifications
                  ? 'bg-emerald-50 dark:bg-emerald-950/60 border-emerald-300 dark:border-emerald-800 text-emerald-800 dark:text-emerald-200'
                  : 'bg-stone-50 dark:bg-[#0F1815] border-stone-200 dark:border-emerald-900/70 text-stone-700 dark:text-stone-300'
              }`}
            >
              {jamaatConfig.browserNotifications ? (
                <Bell className="w-3.5 h-3.5" />
              ) : (
                <BellOff className="w-3.5 h-3.5" />
              )}
              <span>
                {jamaatConfig.browserNotifications
                  ? 'জামাত নোটিফিকেশন চালু'
                  : 'জামাত নোটিফিকেশন চালু করুন'}
              </span>
            </button>

            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="min-h-[36px] inline-flex items-center gap-1.5 px-3 rounded-xl border border-stone-200 dark:border-emerald-900/70 bg-stone-50 dark:bg-[#0F1815] text-stone-700 dark:text-stone-200 font-medium hover:bg-stone-100 dark:hover:bg-emerald-950/50 transition-colors"
            >
              <Upload className="w-3.5 h-3.5 text-emerald-700 dark:text-emerald-400" />
              <span>কাস্টম অডিও আপলোড</span>
            </button>
          </div>
          <span className="text-[11px] text-stone-500 dark:text-stone-400">
            টাইমজোন: {city.nameBn} · শুক্রবারে যোহর = জুমুআর জামাত
          </span>
        </div>

        <div className="space-y-2.5">
          {(['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'] as FardPrayerKey[]).map((key) => {
            const setting = jamaatConfig.prayers[key];
            const isRowActive = jamaatConfig.enabled && setting.enabled;
            const waqtTimeFormatted = formatShortTimeBn(
              schedule[key],
              use24Hour,
              city.timeZone
            );
            const prayerLabel =
              key === 'dhuhr' ? 'যোহর / জুমুআ' : FARD_PRAYER_NAMES_BN[key];

            return (
              <div
                key={key}
                className={`rounded-xl border p-3.5 transition-colors grid grid-cols-1 lg:grid-cols-12 gap-3 items-center ${
                  isRowActive
                    ? 'border-emerald-200 dark:border-emerald-900 bg-emerald-50/40 dark:bg-emerald-950/25'
                    : 'border-stone-200 dark:border-emerald-950/60 bg-stone-50/60 dark:bg-[#0F1815] opacity-80'
                }`}
              >
                {/* Name, Waqt & Enable Toggle */}
                <div className="lg:col-span-3 flex items-center justify-between lg:justify-start gap-3">
                  <div>
                    <p className="text-sm font-bold text-stone-900 dark:text-stone-100">
                      {prayerLabel}
                    </p>
                    <p className="text-[11px] text-stone-500 dark:text-stone-400 tabular-nums">
                      ওয়াক্ত শুরু: {waqtTimeFormatted}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      if (!setting.enabled) {
                        void ensureJamaatPermissionOnEnable();
                      }
                      onUpdateJamaatConfig((prev) => ({
                        ...prev,
                        enabled: !setting.enabled ? true : prev.enabled,
                        prayers: {
                          ...prev.prayers,
                          [key]: {...prev.prayers[key], enabled: !setting.enabled},
                        },
                      }));
                    }}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold shrink-0 transition-colors ${
                      setting.enabled
                        ? 'bg-emerald-700 text-white'
                        : 'bg-stone-200 dark:bg-stone-800 text-stone-600 dark:text-stone-300'
                    }`}
                  >
                    {setting.enabled ? 'চালু' : 'বন্ধ'}
                  </button>
                </div>

                {/* Custom Mosque Jama'at Clock Time + Quick Offset Buttons */}
                <div className="lg:col-span-3 space-y-1">
                  <div className="flex items-center gap-2">
                    <input
                      type="time"
                      value={setting.time}
                      onChange={(e) => {
                        const nextVal = e.target.value;
                        if (!nextVal) return;
                        onUpdateJamaatConfig((prev) => ({
                          ...prev,
                          prayers: {
                            ...prev.prayers,
                            [key]: {...prev.prayers[key], time: nextVal},
                          },
                        }));
                      }}
                      aria-label={`${prayerLabel} জামাতের সময়`}
                      className="min-h-[38px] rounded-lg border border-stone-200 dark:border-emerald-900/70 bg-white dark:bg-[#121C19] px-2.5 text-xs font-semibold tabular-nums text-stone-900 dark:text-stone-100"
                    />
                    <span className="text-[11px] font-medium text-emerald-800 dark:text-emerald-300 tabular-nums whitespace-nowrap">
                      {formatJamaatClockBn(setting.time, use24Hour)}
                    </span>
                  </div>
                  <div className="flex items-center gap-1">
                    {[10, 20, 30].map((offset) => (
                      <button
                        key={offset}
                        type="button"
                        onClick={() => {
                          const suggested = computeSuggestedJamaatTime(
                            schedule[key],
                            offset,
                            city.timeZone
                          );
                          onUpdateJamaatConfig((prev) => ({
                            ...prev,
                            prayers: {
                              ...prev.prayers,
                              [key]: {...prev.prayers[key], time: suggested},
                            },
                          }));
                        }}
                        className="px-1.5 py-0.5 rounded bg-white dark:bg-[#121C19] border border-stone-200 dark:border-emerald-900/60 text-[10px] font-medium text-stone-600 dark:text-stone-300 hover:bg-emerald-50 dark:hover:bg-emerald-950/50 tabular-nums"
                        title={`ওয়াক্ত শুরুর ${toBengaliDigits(offset)} মিনিট পর সেট করুন`}
                      >
                        +{toBengaliDigits(offset)}মি
                      </button>
                    ))}
                  </div>
                </div>

                {/* Lead Time Before Jama'at */}
                <div className="lg:col-span-2">
                  <select
                    value={setting.minutesBefore}
                    onChange={(e) =>
                      onUpdateJamaatConfig((prev) => ({
                        ...prev,
                        prayers: {
                          ...prev.prayers,
                          [key]: {
                            ...prev.prayers[key],
                            minutesBefore: Number(e.target.value) as JamaatMinutesBefore,
                          },
                        },
                      }))
                    }
                    aria-label={`${prayerLabel} জামাতের কত মিনিট আগে রিমাইন্ডার`}
                    className="w-full min-h-[38px] rounded-lg border border-stone-200 dark:border-emerald-900/70 bg-white dark:bg-[#121C19] px-2 text-xs text-stone-800 dark:text-stone-100"
                  >
                    <option value={0}>ঠিক জামাতে</option>
                    <option value={5}>{toBengaliDigits(5)} মি. আগে</option>
                    <option value={10}>{toBengaliDigits(10)} মি. আগে</option>
                    <option value={15}>{toBengaliDigits(15)} মি. আগে</option>
                    <option value={20}>{toBengaliDigits(20)} মি. আগে</option>
                    <option value={30}>{toBengaliDigits(30)} মি. আগে</option>
                  </select>
                </div>

                {/* Custom Sound Picker & Test Button */}
                <div className="lg:col-span-4 flex items-center gap-2">
                  <select
                    value={setting.soundType}
                    onChange={(e) =>
                      onUpdateJamaatConfig((prev) => ({
                        ...prev,
                        prayers: {
                          ...prev.prayers,
                          [key]: {
                            ...prev.prayers[key],
                            soundType: e.target.value as AlarmSoundType,
                          },
                        },
                      }))
                    }
                    aria-label={`${prayerLabel} জামাত রিমাইন্ডার সাউন্ড`}
                    className="flex-1 min-w-0 min-h-[38px] rounded-lg border border-stone-200 dark:border-emerald-900/70 bg-white dark:bg-[#121C19] px-2 text-xs text-stone-800 dark:text-stone-100"
                  >
                    <option value="azan-chime">আজান সুরেলা চাইম</option>
                    <option value="gentle-bell">হালকা ঘণ্টা ধ্বনি</option>
                    <option value="silent">নীরব (শুধু বার্তা ও ভাইব্রেশন)</option>
                    {customSounds.map((snd) => (
                      <option key={snd.id} value={`custom:${snd.id}`}>
                        কাস্টম: {snd.name}
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    onClick={() => onTestJamaatAlarm(key)}
                    className="min-h-[38px] inline-flex items-center gap-1 px-2.5 rounded-lg border border-emerald-200 dark:border-emerald-800 bg-white dark:bg-[#121C19] text-emerald-700 dark:text-emerald-300 text-xs font-medium hover:bg-emerald-50 dark:hover:bg-emerald-950/50 shrink-0 transition-colors"
                    aria-label={`${prayerLabel} জামাত রিমাইন্ডার টেস্ট করুন`}
                    title="টেস্ট ও সাউন্ড শুনুন"
                  >
                    <Play className="w-3.5 h-3.5" />
                    <span className="hidden sm:inline">টেস্ট</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Android Home-Screen Widget & Status Bar Prayer Time */}
      <div className="rounded-2xl border border-stone-200/90 dark:border-emerald-950/70 bg-white dark:bg-[#121C19] p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-bold text-stone-900 dark:text-stone-100 flex items-center gap-2">
              <Smartphone className="w-4 h-4 text-emerald-700 dark:text-emerald-400" />
              <span>অ্যান্ড্রয়েড হোম-স্ক্রিন উইজেট ও স্ট্যাটাস বার নামাজের সময়</span>
            </h2>
            <p className="text-xs text-stone-500 dark:text-stone-400 mt-0.5">
              অ্যাপ না খুলেই ফোনের হোম-স্ক্রিন উইজেট ও নোটিফিকেশন স্ট্যাটাস বারে পরবর্তী ওয়াক্ত ও ৫ ওয়াক্তের সময় দেখুন।
            </p>
          </div>
          <span className="text-[11px] font-medium text-emerald-700 dark:text-emerald-400 shrink-0">
            {isNativeAndroid ? 'অ্যান্ড্রয়েড অ্যাপ সক্রিয়' : 'Android APK ফিচার'}
          </span>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
          {/* Live Home-Screen Widget Preview */}
          <div className="lg:col-span-7 rounded-2xl bg-gradient-to-br from-[#06281E] to-[#0E4A36] text-white p-4 space-y-3 border border-emerald-800/60 shadow-sm">
            <div className="flex items-center justify-between gap-2 text-xs">
              <span className="font-semibold text-emerald-200">
                Nur - al islam · {city.nameBn}
              </span>
              <span className="text-[11px] text-amber-300 font-medium">হোম উইজেট প্রিভিউ</span>
            </div>
            <div className="flex items-baseline justify-between gap-3">
              <div>
                <p className="text-[11px] text-emerald-200/80">পরবর্তী ওয়াক্ত</p>
                <p className="text-lg font-bold">
                  {schedule.nextPrayerNameBn} ·{' '}
                  <span className="tabular-nums">
                    {formatShortTimeBn(schedule.nextPrayerTime, use24Hour, city.timeZone)}
                  </span>
                </p>
              </div>
              <p className="text-xs font-mono-nums tabular-nums text-amber-200">
                <LiveCountdownText
                  targetTimeMs={schedule.nextPrayerTime.getTime()}
                  prefix="বাকি: "
                />
              </p>
            </div>
            <div className="grid grid-cols-5 gap-1.5 pt-2 border-t border-white/15">
              {schedule.prayers
                .filter((p) => p.isPrayer)
                .map((p) => {
                  const active = schedule.currentPrayerId === p.id;
                  return (
                    <div
                      key={p.id}
                      className={`rounded-lg px-2 py-1.5 text-center ${
                        active ? 'bg-emerald-500/35 border border-emerald-300/60' : 'bg-white/10'
                      }`}
                    >
                      <p className="text-[10px] text-emerald-100">{p.nameBn}</p>
                      <p className="text-[11px] font-bold tabular-nums mt-0.5">
                        {p.formattedTime}
                      </p>
                    </div>
                  );
                })}
            </div>
          </div>

          {/* Controls */}
          <div className="lg:col-span-5 flex flex-col justify-between gap-3 rounded-2xl border border-stone-200/80 dark:border-emerald-950/60 bg-stone-50/70 dark:bg-[#0F1815] p-4">
            <div className="space-y-2.5">
              <div className="flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-xs sm:text-sm font-bold text-stone-900 dark:text-stone-100">
                    স্ট্যাটাস বার নামাজের সময়
                  </p>
                  <p className="text-[11px] text-stone-500 dark:text-stone-400">
                    উপরের স্ট্যাটাস বারে অবিরাম (Ongoing) ওয়াক্তের সময় দেখাবে
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => void handleToggleStatusBar()}
                  className={`min-h-[38px] px-3.5 rounded-xl text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                    statusBarPrayerEnabled
                      ? 'bg-emerald-700 text-white hover:bg-emerald-800'
                      : 'bg-white dark:bg-[#121C19] border border-stone-300 dark:border-emerald-800 text-stone-700 dark:text-stone-200'
                  }`}
                >
                  {statusBarPrayerEnabled ? 'চালু আছে' : 'চালু করুন'}
                </button>
              </div>
            </div>

            <div className="space-y-2">
              <button
                type="button"
                disabled={isPinningWidget}
                onClick={() => void handlePinHomeWidget()}
                className="w-full min-h-[42px] inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 dark:bg-emerald-600 dark:hover:bg-emerald-500 text-white text-xs sm:text-sm font-semibold transition-colors"
              >
                <LayoutGrid className="w-4 h-4" />
                <span>
                  {isPinningWidget
                    ? 'উইজেট যোগ হচ্ছে...'
                    : 'ফোনের হোম-স্ক্রিনে উইজেট যোগ করুন'}
                </span>
              </button>
              <p className="text-[11px] text-stone-500 dark:text-stone-400 leading-relaxed">
                অথবা ফোনের হোম-স্ক্রিনে খালি জায়গায় দীর্ঘক্ষণ চেপে ধরে “Widgets → Nur - al islam” থেকেও যুক্ত করতে পারবেন।
              </p>
            </div>
          </div>
        </div>

        {widgetNotice && (
          <p className="rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 px-3.5 py-2.5 text-xs font-medium text-emerald-800 dark:text-emerald-200">
            {widgetNotice}
          </p>
        )}
      </div>

      {/* 7-Day Timetable */}
      <div className="rounded-2xl border border-stone-200/90 dark:border-emerald-950/70 bg-white dark:bg-[#121C19] overflow-hidden">
        <div className="px-5 py-4 border-b border-stone-100 dark:border-emerald-950/60">
          <h2 className="text-base font-bold text-stone-900 dark:text-stone-100">
            আগামী ৭ দিনের সময়সূচী
          </h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-stone-100 dark:border-emerald-950/60 text-xs text-stone-500 dark:text-stone-400 bg-stone-50/70 dark:bg-[#0F1815]">
                <th className="py-3 px-4 font-semibold">তারিখ</th>
                <th className="py-3 px-4 font-semibold">ফজর</th>
                <th className="py-3 px-4 font-semibold">সূর্যোদয়</th>
                <th className="py-3 px-4 font-semibold">যোহর</th>
                <th className="py-3 px-4 font-semibold">আসর</th>
                <th className="py-3 px-4 font-semibold">মাগরিব</th>
                <th className="py-3 px-4 font-semibold">ইশা</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100 dark:divide-emerald-950/50 tabular-nums">
              {nextSevenDays.map((row, i) => (
                <tr
                  key={row.key}
                  className={i === 0 ? 'bg-emerald-50/60 dark:bg-emerald-950/35 font-medium' : 'hover:bg-stone-50/70 dark:hover:bg-emerald-950/20'}
                >
                  <td className="py-3 px-4 text-stone-900 dark:text-stone-100 whitespace-nowrap">
                    {row.dateLabelBn} {i === 0 ? '· আজ' : ''}
                  </td>
                  <td className="py-3 px-4 text-stone-700 dark:text-stone-300 whitespace-nowrap">{formatShortTimeBn(row.fajr, use24Hour, city.timeZone)}</td>
                  <td className="py-3 px-4 text-stone-500 dark:text-stone-400 whitespace-nowrap">{formatShortTimeBn(row.sunrise, use24Hour, city.timeZone)}</td>
                  <td className="py-3 px-4 text-stone-700 dark:text-stone-300 whitespace-nowrap">{formatShortTimeBn(row.dhuhr, use24Hour, city.timeZone)}</td>
                  <td className="py-3 px-4 text-stone-700 dark:text-stone-300 whitespace-nowrap">{formatShortTimeBn(row.asr, use24Hour, city.timeZone)}</td>
                  <td className="py-3 px-4 text-stone-700 dark:text-stone-300 whitespace-nowrap">{formatShortTimeBn(row.maghrib, use24Hour, city.timeZone)}</td>
                  <td className="py-3 px-4 text-stone-700 dark:text-stone-300 whitespace-nowrap">{formatShortTimeBn(row.isha, use24Hour, city.timeZone)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
});
