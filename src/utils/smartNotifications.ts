import {
  AmalDayRecord,
  AppTab,
  CityLocation,
  ComputedPrayerSchedule,
  DailyAmalReminderConfig,
  JumuahReminderConfig,
  MazhabType,
  CalculationMethodKey,
  PrayerAlarmConfig,
  RamadanAlarmConfig,
  SmartNotificationConfig,
} from '../types/islamic';
import {buildDateInTimeZone, getDatePartsInTimeZone, toBengaliDigits} from './bengali';
import {calculatePrayerSchedule} from './prayerTimes';
import {loadTasbihHistory} from './tasbihHistory';

export const SMART_NOTIF_CONFIG_KEY = 'noor_smart_notif_config_v1';
export const SMART_NOTIF_UPDATED_EVENT = 'noor-smart-notif-updated';
export const DAILY_AMAL_WEB_FIRED_KEY = 'noor_daily_amal_web_fired_date';
export const WEB_NOTIF_NAV_EVENT = 'noor-web-notif-navigate';

export const GENTLE_SMART_CHANNEL_ID = 'noor_gentle_silent_v2';
const LEGACY_GENTLE_SMART_CHANNEL_ID = 'noor_gentle_silent';
const SCHEDULE_HORIZON_DAYS = 14;

const NIGHT_CHECKIN_WEB_FIRED_KEY = 'noor_night_checkin_web_fired_v1';
const MORNING_ADHKAR_WEB_FIRED_KEY = 'noor_morning_adhkar_web_fired_v1';
const EVENING_ADHKAR_WEB_FIRED_KEY = 'noor_evening_adhkar_web_fired_v1';
const inFlightSmartWebReminders = new Set<string>();

/**
 * Computes the Jumu'ah Asr-to-Maghrib dua acceptance reminder time strictly
 * inside the selected city's [Asr, Maghrib) window (25 min before Maghrib
 * when the window allows, or midpoint for very short gaps).
 */
export function getJumuahAsrDuaTargetDate(asrDate: Date, maghribDate: Date): Date {
  const asrMs = asrDate.getTime();
  const maghribMs = maghribDate.getTime();
  const gapMs = maghribMs - asrMs;
  if (gapMs <= 0) {
    return new Date(asrMs);
  }
  if (gapMs <= 40 * 60 * 1000) {
    return new Date(asrMs + Math.round(gapMs * 0.5));
  }
  const twentyFiveBeforeMaghrib = maghribMs - 25 * 60 * 1000;
  return new Date(Math.max(asrMs + 15 * 60 * 1000, twentyFiveBeforeMaghrib));
}

const AMAL_TRACKER_STORAGE_KEY = 'noor_amal_tracker';
const ADHKAR_PROGRESS_STORAGE_KEY = 'noor_adhkar_progress_v1';

export const DEFAULT_SMART_NOTIFICATION_CONFIG: SmartNotificationConfig = {
  quietHoursEnabled: true,
  quietStartHour: 22,
  quietStartMinute: 30,
  smartMergeEnabled: true,
  nightAmalCheckInEnabled: true,
  nightAmalCheckInHour: 20,
  nightAmalCheckInMinute: 45,
  morningAdhkarEnabled: false,
  eveningAdhkarEnabled: false,
};

export interface CapacitorLocalNotifPluginLike {
  checkPermissions?: () => Promise<{display?: string}>;
  requestPermissions?: () => Promise<{display?: string}>;
  checkExactNotificationSetting?: () => Promise<{exact_alarm?: string}>;
  createChannel?: (channel: Record<string, unknown>) => Promise<void>;
  deleteChannel?: (channel: {id: string}) => Promise<void>;
  getPending?: () => Promise<{notifications?: Array<{id: number}>}>;
  cancel?: (options: {notifications: Array<{id: number}>}) => Promise<void>;
  schedule?: (options: {notifications: Array<Record<string, unknown>>}) => Promise<void>;
  addListener?: (
    eventName: string,
    listenerFunc: (event: {notification?: {extra?: Record<string, unknown>}}) => void
  ) => Promise<{remove: () => Promise<void>}>;
}

export function getCapacitorLocalNotifPlugin(): CapacitorLocalNotifPluginLike | null {
  if (typeof window === 'undefined') return null;
  const cap = window.Capacitor;
  if (!cap?.isNativePlatform?.()) return null;
  const plugins = cap.Plugins as Record<string, unknown> | undefined;
  const plugin = plugins?.LocalNotifications as CapacitorLocalNotifPluginLike | undefined;
  if (plugin && typeof plugin.schedule === 'function') return plugin;
  const hasHeader = cap.PluginHeaders?.some((h) => h.name === 'LocalNotifications');
  if (hasHeader && typeof cap.registerPlugin === 'function') {
    return cap.registerPlugin<CapacitorLocalNotifPluginLike>('LocalNotifications');
  }
  return null;
}

/**
 * Adds deltaDays in the target city's calendar using UTC noon arithmetic
 * so DST transitions never duplicate or skip a calendar date.
 */
export function addCalendarDaysInTimeZone(
  baseDate: Date,
  deltaDays: number,
  timeZone?: string
): Date {
  const {year, month, day} = getDatePartsInTimeZone(baseDate, timeZone);
  return new Date(Date.UTC(year, month - 1, day + deltaDays, 12, 0, 0));
}

export async function safeDeleteLegacyChannel(
  native: CapacitorLocalNotifPluginLike,
  legacyChannelId: string
): Promise<void> {
  if (!native.deleteChannel) return;
  try {
    await native.deleteChannel({id: legacyChannelId});
  } catch {
    // ignore if channel does not exist or unsupported
  }
}

export function loadSmartNotificationConfig(): SmartNotificationConfig {
  try {
    const raw = localStorage.getItem(SMART_NOTIF_CONFIG_KEY);
    if (!raw) return DEFAULT_SMART_NOTIFICATION_CONFIG;
    return {...DEFAULT_SMART_NOTIFICATION_CONFIG, ...JSON.parse(raw)};
  } catch {
    return DEFAULT_SMART_NOTIFICATION_CONFIG;
  }
}

export function saveSmartNotificationConfig(config: SmartNotificationConfig): void {
  try {
    localStorage.setItem(SMART_NOTIF_CONFIG_KEY, JSON.stringify(config));
    window.dispatchEvent(new CustomEvent(SMART_NOTIF_UPDATED_EVENT));
  } catch {
    // ignore storage errors
  }
}

export function getPaddedDateKey(date: Date = new Date(), timeZone?: string): string {
  const {year, month, day} = getDatePartsInTimeZone(date, timeZone);
  return `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

export function getUnpaddedDateKey(date: Date = new Date(), timeZone?: string): string {
  const {year, month, day} = getDatePartsInTimeZone(date, timeZone);
  return `${year}-${month}-${day}`;
}

/**
 * Quiet Hours: Default 22:30 until Fajr (or 05:00 fallback).
 * Prayer/Sahari alarms ignore Quiet Hours; gentle reminders pause during Quiet Hours.
 */
export function isWithinQuietHours(
  date: Date,
  fajrDate: Date | null | undefined,
  config: SmartNotificationConfig,
  timeZone?: string
): boolean {
  if (!config.quietHoursEnabled) return false;
  const {hour, minute} = getDatePartsInTimeZone(date, timeZone);
  const nowMinutes = hour * 60 + minute;
  const quietStartMinutes = config.quietStartHour * 60 + config.quietStartMinute;

  let quietEndMinutes = 5 * 60;
  if (fajrDate) {
    const fajrParts = getDatePartsInTimeZone(fajrDate, timeZone);
    quietEndMinutes = fajrParts.hour * 60 + fajrParts.minute;
  }

  if (quietStartMinutes > quietEndMinutes) {
    return nowMinutes >= quietStartMinutes || nowMinutes < quietEndMinutes;
  }
  return nowMinutes >= quietStartMinutes && nowMinutes < quietEndMinutes;
}

/**
 * Checks whether the user has already recorded ANY prayer, amal, tasbih, or adhkar today.
 */
export function hasAnyAmalOrTasbihToday(date: Date = new Date(), timeZone?: string): boolean {
  const paddedKey = getPaddedDateKey(date, timeZone);
  const unpaddedKey = getUnpaddedDateKey(date, timeZone);

  try {
    const rawAmal = localStorage.getItem(AMAL_TRACKER_STORAGE_KEY);
    if (rawAmal) {
      const parsed = JSON.parse(rawAmal) as Record<string, Partial<AmalDayRecord>>;
      const rec = parsed[unpaddedKey] || parsed[paddedKey];
      if (rec && Object.values(rec).some(Boolean)) {
        return true;
      }
    }
  } catch {
    // ignore
  }

  try {
    const tasbihHistory = loadTasbihHistory();
    const todayTasbih = tasbihHistory[paddedKey] || tasbihHistory[unpaddedKey];
    if (todayTasbih && todayTasbih.totalCount > 0) {
      return true;
    }
  } catch {
    // ignore
  }

  try {
    const rawAdhkar = localStorage.getItem(ADHKAR_PROGRESS_STORAGE_KEY);
    if (rawAdhkar) {
      const parsed = JSON.parse(rawAdhkar) as Record<string, Record<string, number>>;
      const todayAdhkar = parsed[paddedKey] || parsed[unpaddedKey];
      if (todayAdhkar && Object.values(todayAdhkar).some((count) => Number(count) > 0)) {
        return true;
      }
    }
  } catch {
    // ignore
  }

  return false;
}

const NIGHT_AMAL_MESSAGES: Array<{title: string; body: string}> = [
  {
    title: 'আজকের আমলগুলো মিলিয়ে নিয়েছেন কি?',
    body: 'সারাদিনের নামাজ, তিলাওয়াত বা যিকরের আমলগুলো ট্র্যাকারে টিক দিয়ে রাখুন।',
  },
  {
    title: 'দিনের শেষে একটু আত্মপর্যালোচনা',
    body: 'ঘুমানোর আগে আজকের ফরজ নামাজ ও তাসবিহগুলো আমল ট্র্যাকারে সংরক্ষণ করুন।',
  },
  {
    title: 'আমলের ধারাবাহিকতা ধরে রাখুন',
    body: 'আজ এখনো কোনো আমল বা তাসবিহ রেকর্ড হয়নি—সময় থাকলে ১টি নেক আমল সম্পন্ন করে টিক দিন।',
  },
  {
    title: 'ঘুমানোর আগে আমল খোঁজ',
    body: 'আজকের ৫ ওয়াক্ত নামাজ, কুরআন তিলাওয়াত ও সদকার হিসাব একনজর দেখে নিন।',
  },
];

export function getNightAmalCheckInMessage(dateKey: string): {title: string; body: string} {
  let hash = 0;
  for (let i = 0; i < dateKey.length; i += 1) {
    hash = (hash * 31 + dateKey.charCodeAt(i)) >>> 0;
  }
  return NIGHT_AMAL_MESSAGES[hash % NIGHT_AMAL_MESSAGES.length];
}

export function getActiveAlarmTimesMs(
  schedule: ComputedPrayerSchedule,
  alarmConfig?: PrayerAlarmConfig | null,
  ramadanAlarmConfig?: RamadanAlarmConfig | null
): number[] {
  const times: number[] = [];
  const fardKeys: Array<'fajr' | 'dhuhr' | 'asr' | 'maghrib' | 'isha'> = [
    'fajr',
    'dhuhr',
    'asr',
    'maghrib',
    'isha',
  ];

  if (!alarmConfig || alarmConfig.enabled) {
    for (const key of fardKeys) {
      if (alarmConfig && !alarmConfig.prayers[key]) continue;
      const minBefore =
        alarmConfig?.prayerMinutesBefore?.[key] ?? alarmConfig?.minutesBefore ?? 0;
      times.push(schedule[key].getTime() - minBefore * 60000);
    }
  }

  if (ramadanAlarmConfig?.enabled) {
    if (ramadanAlarmConfig.sehri.enabled) {
      times.push(
        schedule.sehriEnd.getTime() - ramadanAlarmConfig.sehri.minutesBefore * 60000
      );
    }
    if (ramadanAlarmConfig.iftar.enabled) {
      times.push(
        schedule.iftar.getTime() - ramadanAlarmConfig.iftar.minutesBefore * 60000
      );
    }
  }

  return times;
}

const THIRTY_MIN_MS = 30 * 60 * 1000;
const SPACING_AFTER_PRAYER_MS = 25 * 60 * 1000;

/**
 * Ensures gentle reminders don't collide within ±30 min of any active Prayer/Sahari/Iftar alarm,
 * and avoids Quiet Hours (22:30 -> Fajr).
 */
export function resolveSmartReminderDate(
  desiredDate: Date,
  schedule: ComputedPrayerSchedule,
  smartConfig: SmartNotificationConfig,
  timeZone?: string,
  alarmConfig?: PrayerAlarmConfig | null,
  ramadanAlarmConfig?: RamadanAlarmConfig | null,
  options?: {fallbackAfterFajr?: boolean}
): {date: Date | null; spacedForPrayer: boolean; skippedQuietHours: boolean} {
  let candidateMs = desiredDate.getTime();
  let spacedForPrayer = false;

  if (smartConfig.smartMergeEnabled) {
    const alarmTimes = getActiveAlarmTimesMs(schedule, alarmConfig, ramadanAlarmConfig);
    const conflictingAlarm = alarmTimes.find(
      (alarmMs) => Math.abs(candidateMs - alarmMs) <= THIRTY_MIN_MS
    );
    if (conflictingAlarm !== undefined) {
      candidateMs = conflictingAlarm + SPACING_AFTER_PRAYER_MS;
      spacedForPrayer = true;
    }
  }

  let candidateDate = new Date(candidateMs);
  if (isWithinQuietHours(candidateDate, schedule.fajr, smartConfig, timeZone)) {
    if (options?.fallbackAfterFajr) {
      // Shift gently to 35 min after Fajr (or 08:30 if still early) so quiet hours remain silent
      const afterFajrMs = schedule.fajr.getTime() + 35 * 60 * 1000;
      const fallback = new Date(afterFajrMs);
      if (isWithinQuietHours(fallback, schedule.fajr, smartConfig, timeZone)) {
        candidateDate = buildDateInTimeZone(candidateDate, 8, 30, timeZone);
      } else {
        candidateDate = fallback;
      }
      return {date: candidateDate, spacedForPrayer, skippedQuietHours: false};
    }
    return {date: null, spacedForPrayer, skippedQuietHours: true};
  }

  return {date: candidateDate, spacedForPrayer, skippedQuietHours: false};
}

/**
 * Checks in foreground whether an active Prayer alarm within ±30 min can gently absorb
 * today's pending Daily Amal reminder so the user gets 1 calm alert instead of 2 back-to-back.
 */
export function tryMergeDailyAmalIntoPrayerAlert(
  alarmTimestampMs: number,
  now: Date,
  dailyConfig: DailyAmalReminderConfig,
  smartConfig: SmartNotificationConfig,
  timeZone?: string
): string | null {
  if (!smartConfig.smartMergeEnabled || !dailyConfig.enabled) return null;

  const todayKey = getPaddedDateKey(now, timeZone);
  try {
    if (localStorage.getItem(DAILY_AMAL_WEB_FIRED_KEY) === todayKey) {
      return null;
    }
  } catch {
    return null;
  }

  const parts = getDatePartsInTimeZone(now, timeZone);
  if (parts.weekday === 5) {
    // On Friday, keep Jumu'ah reminder distinct so it never swallows Jumu'ah silently
    return null;
  }

  const desiredToday = buildDateInTimeZone(
    now,
    dailyConfig.hour,
    dailyConfig.minute,
    timeZone
  );
  if (Math.abs(desiredToday.getTime() - alarmTimestampMs) > THIRTY_MIN_MS) {
    return null;
  }

  try {
    localStorage.setItem(DAILY_AMAL_WEB_FIRED_KEY, todayKey);
  } catch {
    // ignore
  }

  return 'সাথে আজকের দোয়া ও আমল রিমাইন্ডারও দেখুন।';
}

export function getNearbyUpcomingPrayerAlarmMs(
  nowMs: number,
  schedule: ComputedPrayerSchedule,
  alarmConfig?: PrayerAlarmConfig | null,
  ramadanAlarmConfig?: RamadanAlarmConfig | null
): number | null {
  const alarms = getActiveAlarmTimesMs(schedule, alarmConfig, ramadanAlarmConfig);
  const upcoming = alarms.find(
    (alarmMs) => alarmMs >= nowMs && alarmMs - nowMs <= THIRTY_MIN_MS
  );
  return upcoming ?? null;
}

export function getNearbyRecentPrayerAlarmMs(
  nowMs: number,
  schedule: ComputedPrayerSchedule,
  alarmConfig?: PrayerAlarmConfig | null,
  ramadanAlarmConfig?: RamadanAlarmConfig | null
): number | null {
  const alarms = getActiveAlarmTimesMs(schedule, alarmConfig, ramadanAlarmConfig);
  const recent = alarms.find(
    (alarmMs) => nowMs >= alarmMs && nowMs - alarmMs < SPACING_AFTER_PRAYER_MS
  );
  return recent ?? null;
}

async function ensureGentleReminderChannel(native: CapacitorLocalNotifPluginLike): Promise<void> {
  try {
    await safeDeleteLegacyChannel(native, LEGACY_GENTLE_SMART_CHANNEL_ID);
    await native.createChannel?.({
      id: GENTLE_SMART_CHANNEL_ID,
      name: 'স্মার্ট আমল ও আযকার রিমাইন্ডার',
      description: 'রাতের আমল চেক-ইন ও সকাল-সন্ধ্যার আযকার রিমাইন্ডার',
      importance: 4,
      visibility: 1,
      vibration: true,
      lights: true,
      lightColor: '#10B981',
    });
  } catch {
    // ignore channel errors on unsupported versions
  }
}

async function showGentleWebNotification(
  title: string,
  body: string,
  tag: string,
  targetTab: AppTab = 'dashboard'
): Promise<boolean> {
  if (typeof window === 'undefined' || !('Notification' in window)) return false;
  if (Notification.permission !== 'granted') return false;
  try {
    if ('serviceWorker' in navigator) {
      const reg = await navigator.serviceWorker.getRegistration();
      if (reg?.showNotification) {
        await reg.showNotification(title, {
          body,
          icon: '/pwa-192x192.png',
          badge: '/pwa-notif-badge.png',
          tag,
          data: {targetTab},
        });
        return true;
      }
    }
    const notif = new Notification(title, {
      body,
      icon: '/pwa-192x192.png',
      badge: '/pwa-notif-badge.png',
      tag,
    });
    notif.onclick = () => {
      try {
        window.focus();
        window.dispatchEvent(
          new CustomEvent(WEB_NOTIF_NAV_EVENT, {detail: {targetTab}})
        );
        notif.close();
      } catch {
        // ignore
      }
    };
    return true;
  } catch {
    return false;
  }
}

/**
 * Cancels today's pending native Night Amal Check-in (id: 3001) immediately
 * once the user records any prayer, amal, tasbih, or adhkar for today.
 */
export async function cancelTodayNightCheckInIfRecorded(
  now: Date = new Date(),
  timeZone?: string
): Promise<void> {
  if (!hasAnyAmalOrTasbihToday(now, timeZone)) return;
  const native = getCapacitorLocalNotifPlugin();
  if (!native?.cancel) return;
  try {
    await native.cancel({notifications: [{id: 3001}]});
  } catch {
    // ignore
  }
}

/**
 * Schedules native supplemental notifications for the next 14 days:
 * - Night Amal Check-In: IDs 3001..3014 (today skipped if amal/tasbih already recorded)
 * - Morning Adhkar (optional): IDs 3101..3114 (25 min after Fajr)
 * - Evening Adhkar (optional): IDs 3201..3214 (25 min after Asr)
 */
export async function syncSmartSupplementalSchedules(params: {
  city: CityLocation;
  mazhab: MazhabType;
  method: CalculationMethodKey;
  use24Hour: boolean;
  alarmConfig: PrayerAlarmConfig;
  ramadanAlarmConfig: RamadanAlarmConfig;
  jumuahConfig?: JumuahReminderConfig;
}): Promise<boolean> {
  const native = getCapacitorLocalNotifPlugin();
  if (!native?.schedule) return false;

  const idsToManage: Array<{id: number}> = [];
  for (let i = 0; i < SCHEDULE_HORIZON_DAYS; i += 1) {
    idsToManage.push({id: 3001 + i}, {id: 3101 + i}, {id: 3201 + i});
  }
  try {
    await native.cancel?.({notifications: idsToManage});
  } catch {
    // ignore
  }

  const smartConfig = loadSmartNotificationConfig();
  if (
    !smartConfig.nightAmalCheckInEnabled &&
    !smartConfig.morningAdhkarEnabled &&
    !smartConfig.eveningAdhkarEnabled
  ) {
    return true;
  }

  try {
    const perm = await native.checkPermissions?.();
    if (perm?.display && perm.display !== 'granted') return false;
  } catch {
    return false;
  }

  try {
    await ensureGentleReminderChannel(native);
    const now = new Date();
    const notifications: Array<Record<string, unknown>> = [];

    for (let dayOffset = 0; dayOffset < SCHEDULE_HORIZON_DAYS; dayOffset += 1) {
      const targetDay = addCalendarDaysInTimeZone(now, dayOffset, params.city.timeZone);
      const daySchedule = calculatePrayerSchedule(
        params.city,
        targetDay,
        params.mazhab,
        params.method,
        params.use24Hour
      );
      const dayKey = getPaddedDateKey(targetDay, params.city.timeZone);

      // 1) Conditional Night Amal Check-In (today skipped if already active)
      if (smartConfig.nightAmalCheckInEnabled) {
        const shouldSkipToday =
          dayOffset === 0 && hasAnyAmalOrTasbihToday(now, params.city.timeZone);
        if (!shouldSkipToday) {
          const checkInDesired = buildDateInTimeZone(
            targetDay,
            smartConfig.nightAmalCheckInHour,
            smartConfig.nightAmalCheckInMinute,
            params.city.timeZone
          );
          const resolved = resolveSmartReminderDate(
            checkInDesired,
            daySchedule,
            smartConfig,
            params.city.timeZone,
            params.alarmConfig,
            params.ramadanAlarmConfig
          );
          if (resolved.date && resolved.date.getTime() > now.getTime() + 15000) {
            const msg = getNightAmalCheckInMessage(dayKey);
            notifications.push({
              id: 3001 + dayOffset,
              title: msg.title,
              body: msg.body,
              channelId: GENTLE_SMART_CHANNEL_ID,
              smallIcon: 'ic_noor_notif',
              largeIcon: 'noor_notif_logo',
              iconColor: '#065F46',
              schedule: {at: resolved.date, allowWhileIdle: true},
              extra: {targetTab: 'dashboard' as AppTab},
            });
          }
        }
      }

      // 2) Optional Morning Adhkar (25 min after Fajr, naturally outside Quiet Hours)
      if (smartConfig.morningAdhkarEnabled) {
        const morningAt = new Date(daySchedule.fajr.getTime() + 25 * 60 * 1000);
        if (
          morningAt.getTime() > now.getTime() + 15000 &&
          !isWithinQuietHours(morningAt, daySchedule.fajr, smartConfig, params.city.timeZone)
        ) {
          notifications.push({
            id: 3101 + dayOffset,
            title: 'সকালের আযকারের সময়',
            body: 'দিনব্যাপী সুরক্ষা ও বরকতের জন্য সকালের মাসনূন যিকর ও দোয়াগুলো পাঠ করুন।',
            channelId: GENTLE_SMART_CHANNEL_ID,
            smallIcon: 'ic_noor_notif',
            largeIcon: 'noor_notif_logo',
            iconColor: '#065F46',
            schedule: {at: morningAt, allowWhileIdle: true},
            extra: {targetTab: 'adhkar' as AppTab},
          });
        }
      }

      // 3) Optional Evening Adhkar (25 min after Asr; spaced from Friday Asr dua if enabled)
      if (smartConfig.eveningAdhkarEnabled) {
        let eveningAtMs = daySchedule.asr.getTime() + 25 * 60 * 1000;
        const isFriday =
          getDatePartsInTimeZone(targetDay, params.city.timeZone).weekday === 5;
        if (
          isFriday &&
          smartConfig.smartMergeEnabled &&
          params.jumuahConfig?.enabled &&
          params.jumuahConfig?.asrDuaReminder
        ) {
          const jumuahAsr = getJumuahAsrDuaTargetDate(daySchedule.asr, daySchedule.maghrib);
          if (Math.abs(eveningAtMs - jumuahAsr.getTime()) <= THIRTY_MIN_MS) {
            eveningAtMs = Math.max(daySchedule.asr.getTime() + 5 * 60 * 1000, jumuahAsr.getTime() - 25 * 60 * 1000);
          }
        }
        const eveningAt = new Date(eveningAtMs);
        if (
          eveningAt.getTime() > now.getTime() + 15000 &&
          !isWithinQuietHours(eveningAt, daySchedule.fajr, smartConfig, params.city.timeZone)
        ) {
          notifications.push({
            id: 3201 + dayOffset,
            title: 'সন্ধ্যার আযকারের সময়',
            body: 'প্রশান্তি ও নিরাপত্তার জন্য আসরের পর সন্ধ্যার মাসনূন আযকারগুলো পড়ে নিন।',
            channelId: GENTLE_SMART_CHANNEL_ID,
            smallIcon: 'ic_noor_notif',
            largeIcon: 'noor_notif_logo',
            iconColor: '#065F46',
            schedule: {at: eveningAt, allowWhileIdle: true},
            extra: {targetTab: 'adhkar' as AppTab},
          });
        }
      }
    }

    if (notifications.length > 0) {
      await native.schedule({notifications});
    }
    return true;
  } catch (err) {
    console.warn('[NoorNotif] Failed to sync smart supplemental schedules:', err);
    return false;
  }
}

/**
 * Web/PWA fallback check for Night Amal Check-In + Optional Morning/Evening Adhkar.
 * Strictly honors Quiet Hours, 30-min Smart Spacing, and single-fire-per-day guards.
 */
export async function checkAndTriggerSmartWebReminders(params: {
  now: Date;
  schedule: ComputedPrayerSchedule;
  timeZone?: string;
  alarmConfig: PrayerAlarmConfig;
  ramadanAlarmConfig: RamadanAlarmConfig;
}): Promise<void> {
  if (getCapacitorLocalNotifPlugin()) return;
  if (typeof window === 'undefined' || !('Notification' in window)) return;
  if (Notification.permission !== 'granted') return;

  const smartConfig = loadSmartNotificationConfig();
  const {now, schedule, timeZone, alarmConfig, ramadanAlarmConfig} = params;

  // Never fire general gentle reminders during Quiet Hours
  if (isWithinQuietHours(now, schedule.fajr, smartConfig, timeZone)) {
    return;
  }

  const nowMs = now.getTime();
  const todayKey = getPaddedDateKey(now, timeZone);

  // Avoid firing right on top of a prayer alarm if Smart Merge/Spacing is enabled
  if (smartConfig.smartMergeEnabled) {
    const upcomingAlarm = getNearbyUpcomingPrayerAlarmMs(
      nowMs,
      schedule,
      alarmConfig,
      ramadanAlarmConfig
    );
    const recentAlarm = getNearbyRecentPrayerAlarmMs(
      nowMs,
      schedule,
      alarmConfig,
      ramadanAlarmConfig
    );
    if (upcomingAlarm !== null || recentAlarm !== null) {
      return;
    }
  }

  // 1) Conditional Night Amal Check-In (between configured time and quiet hours, ONLY if no amal/tasbih recorded today)
  if (smartConfig.nightAmalCheckInEnabled && !hasAnyAmalOrTasbihToday(now, timeZone)) {
    const checkInDesired = buildDateInTimeZone(
      now,
      smartConfig.nightAmalCheckInHour,
      smartConfig.nightAmalCheckInMinute,
      timeZone
    );
    const resolvedCheckIn = resolveSmartReminderDate(
      checkInDesired,
      schedule,
      smartConfig,
      timeZone,
      alarmConfig,
      ramadanAlarmConfig
    );
    if (resolvedCheckIn.date && nowMs >= resolvedCheckIn.date.getTime()) {
      let alreadyFired = false;
      try {
        alreadyFired = localStorage.getItem(NIGHT_CHECKIN_WEB_FIRED_KEY) === todayKey;
      } catch {
        alreadyFired = true;
      }
      const lockKey = `night:${todayKey}`;
      if (!alreadyFired && !inFlightSmartWebReminders.has(lockKey)) {
        inFlightSmartWebReminders.add(lockKey);
        try {
          const msg = getNightAmalCheckInMessage(todayKey);
          const sent = await showGentleWebNotification(
            msg.title,
            msg.body,
            'noor-night-amal-checkin',
            'dashboard'
          );
          if (sent) {
            try {
              localStorage.setItem(NIGHT_CHECKIN_WEB_FIRED_KEY, todayKey);
            } catch {
              // ignore
            }
          }
        } finally {
          inFlightSmartWebReminders.delete(lockKey);
        }
      }
    }
  }

  // 2) Optional Morning Adhkar (window: 25m after Fajr until 11:30 AM in city timezone)
  if (smartConfig.morningAdhkarEnabled) {
    const morningStartMs = schedule.fajr.getTime() + 25 * 60 * 1000;
    const morningCutoff = buildDateInTimeZone(now, 11, 30, timeZone);
    if (nowMs >= morningStartMs && nowMs <= morningCutoff.getTime()) {
      let alreadyFired = false;
      try {
        alreadyFired = localStorage.getItem(MORNING_ADHKAR_WEB_FIRED_KEY) === todayKey;
      } catch {
        alreadyFired = true;
      }
      const lockKey = `morning-adhkar:${todayKey}`;
      if (!alreadyFired && !inFlightSmartWebReminders.has(lockKey)) {
        inFlightSmartWebReminders.add(lockKey);
        try {
          const sent = await showGentleWebNotification(
            'সকালের আযকারের সময়',
            'দিনব্যাপী বরকতের জন্য সকালের মাসনূন যিকর ও দোয়াগুলো পড়ে নিন।',
            'noor-morning-adhkar',
            'adhkar'
          );
          if (sent) {
            try {
              localStorage.setItem(MORNING_ADHKAR_WEB_FIRED_KEY, todayKey);
            } catch {
              // ignore
            }
          }
        } finally {
          inFlightSmartWebReminders.delete(lockKey);
        }
      }
    }
  }

  // 3) Optional Evening Adhkar (window: 25m after Asr until 60m after Maghrib)
  if (smartConfig.eveningAdhkarEnabled) {
    const eveningStartMs = schedule.asr.getTime() + 25 * 60 * 1000;
    const eveningCutoffMs = schedule.maghrib.getTime() + 60 * 60 * 1000;
    if (nowMs >= eveningStartMs && nowMs <= eveningCutoffMs) {
      let alreadyFired = false;
      try {
        alreadyFired = localStorage.getItem(EVENING_ADHKAR_WEB_FIRED_KEY) === todayKey;
      } catch {
        alreadyFired = true;
      }
      const lockKey = `evening-adhkar:${todayKey}`;
      if (!alreadyFired && !inFlightSmartWebReminders.has(lockKey)) {
        inFlightSmartWebReminders.add(lockKey);
        try {
          const sent = await showGentleWebNotification(
            'সন্ধ্যার আযকারের সময়',
            'আসরের পর প্রশান্তির জন্য সন্ধ্যার মাসনূন আযকারগুলো পাঠ করুন।',
            'noor-evening-adhkar',
            'adhkar'
          );
          if (sent) {
            try {
              localStorage.setItem(EVENING_ADHKAR_WEB_FIRED_KEY, todayKey);
            } catch {
              // ignore
            }
          }
        } finally {
          inFlightSmartWebReminders.delete(lockKey);
        }
      }
    }
  }
}

export function formatQuietHoursSummaryBn(
  config: SmartNotificationConfig,
  fajrTime?: Date,
  timeZone?: string
): string {
  const startH = config.quietStartHour % 12 === 0 ? 12 : config.quietStartHour % 12;
  const startM = String(config.quietStartMinute).padStart(2, '0');
  if (!fajrTime) {
    return `রাত ${toBengaliDigits(startH)}:${toBengaliDigits(startM)} – ফজর`;
  }
  const fp = getDatePartsInTimeZone(fajrTime, timeZone);
  const fH = fp.hour % 12 === 0 ? 12 : fp.hour % 12;
  const fM = String(fp.minute).padStart(2, '0');
  return `রাত ${toBengaliDigits(startH)}:${toBengaliDigits(startM)} – ফজর (${toBengaliDigits(
    fH
  )}:${toBengaliDigits(fM)})`;
}
