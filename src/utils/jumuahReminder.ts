import {
  CalculationMethodKey,
  CityLocation,
  JumuahReminderConfig,
  MazhabType,
  PrayerAlarmConfig,
  RamadanAlarmConfig,
} from '../types/islamic';
import {buildDateInTimeZone, getDatePartsInTimeZone, toBengaliDigits} from './bengali';
import {
  SmartScheduleContext,
  formatReminderTimeBn,
  getDateKeyForTimeZone,
  getReminderPermissionStatus,
  getScheduledItemForDate,
  isNativeNotificationPluginAvailable,
  loadDailyReminderConfig,
  requestDailyReminderPermission,
  showImmediateNotification,
} from './dailyAmalReminder';
import {PRESET_CITIES, calculatePrayerSchedule} from './prayerTimes';
import {
  SMART_NOTIF_UPDATED_EVENT,
  addCalendarDaysInTimeZone,
  getCapacitorLocalNotifPlugin,
  getJumuahAsrDuaTargetDate,
  getPaddedDateKey,
  isWithinQuietHours,
  loadSmartNotificationConfig,
  resolveSmartReminderDate,
  safeDeleteLegacyChannel,
} from './smartNotifications';

const JUMUAH_CHECKLIST_KEY = 'noor_jumuah_checklist_v1';
const JUMUAH_REMINDER_KEY = 'noor_jumuah_reminder_v1';
const JUMUAH_WEB_FIRED_KEY = 'noor_jumuah_web_fired_v1';
const JUMUAH_ASR_WEB_FIRED_KEY = 'noor_jumuah_asr_web_fired_v1';

export const JUMUAH_CHANNEL_ID = 'noor_jumuah_amal_v2';
const LEGACY_JUMUAH_CHANNEL_ID = 'noor_jumuah_amal';
const JUMUAH_CHANNEL_NAME = 'জুমুআর আমল রিমাইন্ডার';
const JUMUAH_CHANNEL_DESC = 'জুমুআর দিনে সূরা কাহফ, দরূদ ও আসরের দোয়ার রিমাইন্ডার';
const JUMUAH_TEST_NOTIFICATION_ID = 2099;
const JUMUAH_FRIDAYS_AHEAD = 8;
const inFlightJumuahWebReminders = new Set<string>();

export interface JumuahChecklistItem {
  id: string;
  labelBn: string;
  subLabelBn: string;
}

export const JUMUAH_AMAL_ITEMS: JumuahChecklistItem[] = [
  {
    id: 'kahf',
    labelBn: 'সূরা আল-কাহফ তিলাওয়াত',
    subLabelBn: 'দুই জুমুআর মধ্যবর্তী সময়ের জন্য নূর',
  },
  {
    id: 'ghusl',
    labelBn: 'গোসল, মিসওয়াক ও উত্তম পোশাক',
    subLabelBn: 'সুগন্ধি ব্যবহার ও পরিচ্ছন্নতা অর্জন',
  },
  {
    id: 'early-mosque',
    labelBn: 'আগেভাগে মসজিদে গমন',
    subLabelBn: 'প্রথম কাতারে বসা ও খুতবা মনোযোগ দিয়ে শোনা',
  },
  {
    id: 'durood',
    labelBn: 'বেশি বেশি দরূদ শরীফ পাঠ',
    subLabelBn: 'নবীজি (সা.)-এর প্রতি সালাম ও দরূদ',
  },
  {
    id: 'asr-dua',
    labelBn: 'আসরের পর বিশেষ দোয়া',
    subLabelBn: 'সূর্যাস্তের পূর্ব মুহূর্তে দোয়া কবুলের সময়',
  },
];

export const DEFAULT_JUMUAH_REMINDER_CONFIG: JumuahReminderConfig = {
  enabled: true,
  hour: 8,
  minute: 30,
  asrDuaReminder: true,
};

export function loadJumuahReminderConfig(): JumuahReminderConfig {
  try {
    const raw = localStorage.getItem(JUMUAH_REMINDER_KEY);
    if (!raw) return DEFAULT_JUMUAH_REMINDER_CONFIG;
    return {...DEFAULT_JUMUAH_REMINDER_CONFIG, ...JSON.parse(raw)};
  } catch {
    return DEFAULT_JUMUAH_REMINDER_CONFIG;
  }
}

export function saveJumuahReminderConfig(config: JumuahReminderConfig): void {
  try {
    localStorage.setItem(JUMUAH_REMINDER_KEY, JSON.stringify(config));
    window.dispatchEvent(new CustomEvent(SMART_NOTIF_UPDATED_EVENT));
  } catch {
    // ignore
  }
}

function getFallbackPrayerParams(context?: SmartScheduleContext): {
  city: CityLocation;
  mazhab: MazhabType;
  method: CalculationMethodKey;
  use24Hour: boolean;
  alarmConfig?: PrayerAlarmConfig;
  ramadanAlarmConfig?: RamadanAlarmConfig;
} {
  let cityId = 'dhaka';
  let customGpsCity: CityLocation | null = null;
  let mazhab: MazhabType = 'hanafi';
  let method: CalculationMethodKey = 'Karachi';
  let use24Hour = false;
  let alarmConfig: PrayerAlarmConfig | undefined;
  let ramadanAlarmConfig: RamadanAlarmConfig | undefined;

  try {
    const raw = localStorage.getItem('noor_user_prefs');
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed.cityId) cityId = parsed.cityId;
      if (parsed.customGpsCity) customGpsCity = parsed.customGpsCity;
      if (parsed.mazhab) mazhab = parsed.mazhab;
      if (parsed.method) method = parsed.method;
      if (typeof parsed.use24Hour === 'boolean') use24Hour = parsed.use24Hour;
      if (parsed.alarmConfig) alarmConfig = parsed.alarmConfig;
      if (parsed.ramadanAlarmConfig) ramadanAlarmConfig = parsed.ramadanAlarmConfig;
    }
  } catch {
    // ignore
  }

  const city =
    context?.city ||
    customGpsCity ||
    PRESET_CITIES.find((c) => c.id === cityId) ||
    PRESET_CITIES[0];

  return {
    city,
    mazhab: context?.mazhab || mazhab,
    method: context?.method || method,
    use24Hour: context?.use24Hour ?? use24Hour,
    alarmConfig: context?.alarmConfig || alarmConfig,
    ramadanAlarmConfig: context?.ramadanAlarmConfig || ramadanAlarmConfig,
  };
}

function buildFridayMorningBody(dateKey: string): string {
  const dailyCfg = loadDailyReminderConfig();
  const smartCfg = loadSmartNotificationConfig();
  const baseBody =
    'সূরা আল-কাহফ তিলাওয়াত করুন, গোসল ও মিসওয়াক করে আগেভাগে মসজিদে যান ও বেশি বেশি দরূদ পড়ুন।';

  if (dailyCfg.enabled && smartCfg.smartMergeEnabled) {
    const {dua, surah} = getScheduledItemForDate(dateKey);
    const amalHint =
      dailyCfg.type === 'surah'
        ? `আজকের সূরা: ${surah.nameBn}`
        : `আজকের দোয়া: ${dua.titleBn}`;
    return `${baseBody} (${amalHint})`;
  }
  return baseBody;
}

export function loadJumuahChecklistForDate(dateKey: string): Record<string, boolean> {
  try {
    const raw = localStorage.getItem(JUMUAH_CHECKLIST_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as Record<string, Record<string, boolean>>;
    return parsed[dateKey] || {};
  } catch {
    return {};
  }
}

export function toggleJumuahChecklistItem(
  dateKey: string,
  itemId: string
): Record<string, boolean> {
  try {
    const raw = localStorage.getItem(JUMUAH_CHECKLIST_KEY);
    const all = raw ? (JSON.parse(raw) as Record<string, Record<string, boolean>>) : {};
    const current = all[dateKey] || {};
    const nextForDay = {...current, [itemId]: !current[itemId]};
    const trimmedKeys = Object.keys(all).slice(-12);
    const compact: Record<string, Record<string, boolean>> = {};
    for (const k of trimmedKeys) {
      compact[k] = all[k];
    }
    compact[dateKey] = nextForDay;
    localStorage.setItem(JUMUAH_CHECKLIST_KEY, JSON.stringify(compact));
    return nextForDay;
  } catch {
    return {[itemId]: true};
  }
}

export async function syncNativeJumuahSchedule(
  config: JumuahReminderConfig,
  context?: SmartScheduleContext
): Promise<boolean> {
  const native = getCapacitorLocalNotifPlugin();
  if (!native?.schedule) return false;

  // Manage IDs 2001..2018 (up to 8 Fridays * 2 slots)
  const idsToCancel = Array.from({length: 18}, (_, idx) => ({id: 2001 + idx}));
  try {
    await native.cancel?.({notifications: idsToCancel});
  } catch {
    // ignore
  }

  if (!config.enabled) return true;

  const perm = await getReminderPermissionStatus();
  if (perm !== 'granted') return false;

  try {
    await safeDeleteLegacyChannel(native, LEGACY_JUMUAH_CHANNEL_ID);
    await native.createChannel?.({
      id: JUMUAH_CHANNEL_ID,
      name: JUMUAH_CHANNEL_NAME,
      description: JUMUAH_CHANNEL_DESC,
      importance: 4,
      visibility: 1,
      vibration: true,
      lights: true,
      lightColor: '#10B981',
      sound: 'noor_gentle_bell.wav',
    });

    const now = new Date();
    const smartConfig = loadSmartNotificationConfig();
    const fallbackCtx = getFallbackPrayerParams(context);
    const effectiveTz = fallbackCtx.city.timeZone;
    const notifications: Array<Record<string, unknown>> = [];
    let foundFridays = 0;

    for (let dayOffset = 0; dayOffset < 64 && foundFridays < JUMUAH_FRIDAYS_AHEAD; dayOffset += 1) {
      const candidate = addCalendarDaysInTimeZone(now, dayOffset, effectiveTz);
      const candidateParts = getDatePartsInTimeZone(candidate, effectiveTz);
      if (candidateParts.weekday !== 5) continue; // 5 = Friday in selected city's timezone

      const daySchedule = calculatePrayerSchedule(
        fallbackCtx.city,
        candidate,
        fallbackCtx.mazhab,
        fallbackCtx.method,
        fallbackCtx.use24Hour
      );
      const dateKey = getPaddedDateKey(candidate, effectiveTz);

      const morningDesired = buildDateInTimeZone(
        candidate,
        config.hour,
        config.minute,
        effectiveTz
      );
      const resolvedMorning = resolveSmartReminderDate(
        morningDesired,
        daySchedule,
        smartConfig,
        effectiveTz,
        fallbackCtx.alarmConfig,
        fallbackCtx.ramadanAlarmConfig,
        {fallbackAfterFajr: true}
      );

      if (resolvedMorning.date && resolvedMorning.date.getTime() > now.getTime() + 15000) {
        notifications.push({
          id: 2001 + foundFridays * 2,
          title: 'জুমুআ মোবারক! আজকের বিশেষ আমল',
          body: buildFridayMorningBody(dateKey),
          channelId: JUMUAH_CHANNEL_ID,
          sound: 'noor_gentle_bell.wav',
          smallIcon: 'ic_noor_notif',
          largeIcon: 'noor_notif_logo',
          iconColor: '#065F46',
          schedule: {at: resolvedMorning.date, allowWhileIdle: true},
          extra: {targetTab: 'quran', surahId: 18},
        });
      }

      if (config.asrDuaReminder) {
        const asrDuaDesired = getJumuahAsrDuaTargetDate(
          daySchedule.asr,
          daySchedule.maghrib
        );
        const resolvedAsr = resolveSmartReminderDate(
          asrDuaDesired,
          daySchedule,
          smartConfig,
          effectiveTz,
          fallbackCtx.alarmConfig,
          fallbackCtx.ramadanAlarmConfig
        );

        if (resolvedAsr.date && resolvedAsr.date.getTime() > now.getTime() + 15000) {
          notifications.push({
            id: 2002 + foundFridays * 2,
            title: 'জুমুআর দোয়া কবুলের মুহূর্ত',
            body: 'আসরের পর সূর্যাস্তের পূর্বে বিশেষ দোয়া ও ইস্তিগফারে মশগুল থাকুন।',
            channelId: JUMUAH_CHANNEL_ID,
            sound: 'noor_gentle_bell.wav',
            smallIcon: 'ic_noor_notif',
            largeIcon: 'noor_notif_logo',
            iconColor: '#065F46',
            schedule: {at: resolvedAsr.date, allowWhileIdle: true},
            extra: {targetTab: 'duas'},
          });
        }
      }

      foundFridays += 1;
    }

    if (notifications.length > 0) {
      await native.schedule({notifications});
    }
    return true;
  } catch (err) {
    console.warn('[NoorNotif] Failed to sync Jumuah schedule:', err);
    return false;
  }
}

export async function sendTestJumuahReminder(): Promise<boolean> {
  return showImmediateNotification(
    'জুমুআ মোবারক! সূরা আল-কাহফ ও দরূদ রিমাইন্ডার',
    'আজ পবিত্র জুমুআর দিন — সূরা কাহফ তিলাওয়াত করুন এবং বেশি বেশি দরূদ শরীফ পাঠ করুন।',
    {targetTab: 'quran', surahId: 18},
    {
      channelId: JUMUAH_CHANNEL_ID,
      channelName: JUMUAH_CHANNEL_NAME,
      channelDescription: JUMUAH_CHANNEL_DESC,
      notificationId: JUMUAH_TEST_NOTIFICATION_ID,
      sound: 'noor_gentle_bell.wav',
      tag: 'noor-jumuah-test',
    }
  );
}

export async function checkAndTriggerWebJumuahReminder(
  config: JumuahReminderConfig,
  now: Date,
  timeZone?: string,
  context?: SmartScheduleContext
): Promise<void> {
  if (!config.enabled) return;
  if (isNativeNotificationPluginAvailable()) return;
  if (typeof window === 'undefined' || !('Notification' in window)) return;
  if (Notification.permission !== 'granted') return;

  const fallbackCtx = getFallbackPrayerParams(context);
  const effectiveTz = timeZone || fallbackCtx.city.timeZone;
  const parts = getDatePartsInTimeZone(now, effectiveTz);
  if (parts.weekday !== 5) return; // Friday only

  const smartConfig = loadSmartNotificationConfig();
  const schedule =
    context?.todaySchedule ||
    calculatePrayerSchedule(
      fallbackCtx.city,
      now,
      fallbackCtx.mazhab,
      fallbackCtx.method,
      fallbackCtx.use24Hour
    );

  // Quiet Hours guard
  if (isWithinQuietHours(now, schedule.fajr, smartConfig, effectiveTz)) return;

  const todayKey = getDateKeyForTimeZone(now, effectiveTz);
  const nowMs = now.getTime();

  // 1) Friday Morning Surah Al-Kahf & Durood Reminder
  const morningDesired = buildDateInTimeZone(now, config.hour, config.minute, effectiveTz);
  const resolvedMorning = resolveSmartReminderDate(
    morningDesired,
    schedule,
    smartConfig,
    effectiveTz,
    fallbackCtx.alarmConfig,
    fallbackCtx.ramadanAlarmConfig,
    {fallbackAfterFajr: true}
  );

  if (resolvedMorning.date && nowMs >= resolvedMorning.date.getTime() && nowMs < schedule.asr.getTime()) {
    let alreadyFiredMorning = false;
    try {
      alreadyFiredMorning = localStorage.getItem(JUMUAH_WEB_FIRED_KEY) === todayKey;
    } catch {
      alreadyFiredMorning = true;
    }
    const morningLockKey = `morning:${todayKey}`;
    if (!alreadyFiredMorning && !inFlightJumuahWebReminders.has(morningLockKey)) {
      inFlightJumuahWebReminders.add(morningLockKey);
      try {
        const sent = await showImmediateNotification(
          'জুমুআ মোবারক! আজকের বিশেষ আমল',
          buildFridayMorningBody(todayKey),
          {targetTab: 'quran', surahId: 18},
          {
            channelId: JUMUAH_CHANNEL_ID,
            channelName: JUMUAH_CHANNEL_NAME,
            channelDescription: JUMUAH_CHANNEL_DESC,
            notificationId: 2098,
            tag: 'noor-jumuah-morning',
          }
        );
        if (sent) {
          try {
            localStorage.setItem(JUMUAH_WEB_FIRED_KEY, todayKey);
          } catch {
            // ignore
          }
        }
      } finally {
        inFlightJumuahWebReminders.delete(morningLockKey);
      }
    }
  }

  // 2) Friday Asr-to-Maghrib Dua Acceptance Window Reminder
  if (config.asrDuaReminder) {
    const asrDuaDesired = getJumuahAsrDuaTargetDate(schedule.asr, schedule.maghrib);
    const resolvedAsr = resolveSmartReminderDate(
      asrDuaDesired,
      schedule,
      smartConfig,
      effectiveTz,
      fallbackCtx.alarmConfig,
      fallbackCtx.ramadanAlarmConfig
    );

    if (
      resolvedAsr.date &&
      nowMs >= resolvedAsr.date.getTime() &&
      nowMs < schedule.maghrib.getTime()
    ) {
      let alreadyFiredAsr = false;
      try {
        alreadyFiredAsr = localStorage.getItem(JUMUAH_ASR_WEB_FIRED_KEY) === todayKey;
      } catch {
        alreadyFiredAsr = true;
      }
      const asrLockKey = `asr:${todayKey}`;
      if (!alreadyFiredAsr && !inFlightJumuahWebReminders.has(asrLockKey)) {
        inFlightJumuahWebReminders.add(asrLockKey);
        try {
          const sent = await showImmediateNotification(
            'জুমুআর দোয়া কবুলের মুহূর্ত',
            'আসরের পর সূর্যাস্তের পূর্বে বিশেষ দোয়া ও ইস্তিগফারে মশগুল থাকুন।',
            {targetTab: 'duas'},
            {
              channelId: JUMUAH_CHANNEL_ID,
              channelName: JUMUAH_CHANNEL_NAME,
              channelDescription: JUMUAH_CHANNEL_DESC,
              notificationId: 2097,
              tag: 'noor-jumuah-asr-dua',
            }
          );
          if (sent) {
            try {
              localStorage.setItem(JUMUAH_ASR_WEB_FIRED_KEY, todayKey);
            } catch {
              // ignore
            }
          }
        } finally {
          inFlightJumuahWebReminders.delete(asrLockKey);
        }
      }
    }
  }
}

export async function enableJumuahReminderWithPermission(
  config: JumuahReminderConfig,
  context?: SmartScheduleContext
): Promise<{ok: boolean; message: string}> {
  if (config.enabled) {
    const perm = await requestDailyReminderPermission();
    if (perm !== 'granted') {
      saveJumuahReminderConfig({...config, enabled: false});
      return {
        ok: false,
        message:
          'নোটিফিকেশন অনুমতি পাওয়া যায়নি। ব্রাউজার বা ফোনের সেটিংস থেকে অনুমতি দিন।',
      };
    }
  }
  saveJumuahReminderConfig(config);
  const isNative = isNativeNotificationPluginAvailable();
  if (isNative) {
    const synced = await syncNativeJumuahSchedule(config, context);
    if (!synced && config.enabled) {
      saveJumuahReminderConfig({...config, enabled: false});
    }
    return {
      ok: synced,
      message: config.enabled
        ? synced
          ? `প্রতি জুমুআয় ${formatReminderTimeBn(config.hour, config.minute)}-এ ফোনে রিমাইন্ডার সেট হয়েছে।`
          : 'রিমাইন্ডার শিডিউল করতে সমস্যা হয়েছে। ফোনের Exact Alarm ও ব্যাটারি সেটিংস যাচাই করুন।'
        : 'জুমুআর আমল রিমাইন্ডার বন্ধ করা হয়েছে।',
    };
  }
  return {
    ok: true,
    message: config.enabled
      ? `জুমুআর রিমাইন্ডার চালু হয়েছে (${formatReminderTimeBn(config.hour, config.minute)})।`
      : 'জুমুআর আমল রিমাইন্ডার বন্ধ করা হয়েছে।',
  };
}

export function getNextJumuahCountdownBn(now: Date, timeZone?: string): string {
  const {weekday} = getDatePartsInTimeZone(now, timeZone);
  if (weekday === 5) return 'আজ পবিত্র জুমুআর দিন';
  const daysLeft = (5 - weekday + 7) % 7;
  return `আগামী জুমুআ আর ${toBengaliDigits(daysLeft)} দিন পর`;
}
