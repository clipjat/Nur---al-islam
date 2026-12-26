import {DAILY_DUAS} from '../data/duasAndZikr';
import {QURAN_SURAHS} from '../data/quranData';
import {
  AppTab,
  CalculationMethodKey,
  CityLocation,
  ComputedPrayerSchedule,
  DailyAmalReminderConfig,
  DailyAmalReminderType,
  DuaItem,
  MazhabType,
  PrayerAlarmConfig,
  RamadanAlarmConfig,
  SurahInfo,
} from '../types/islamic';
import {buildDateInTimeZone, getDatePartsInTimeZone, toBengaliDigits} from './bengali';
import {PRESET_CITIES, calculatePrayerSchedule} from './prayerTimes';
import {
  DAILY_AMAL_WEB_FIRED_KEY,
  SMART_NOTIF_UPDATED_EVENT,
  WEB_NOTIF_NAV_EVENT,
  addCalendarDaysInTimeZone,
  getCapacitorLocalNotifPlugin,
  getPaddedDateKey,
  isWithinQuietHours,
  loadSmartNotificationConfig,
  resolveSmartReminderDate,
  safeDeleteLegacyChannel,
} from './smartNotifications';

const DUA_FAVORITES_KEY = 'noor_dua_favorites';
export const DUA_FAVORITES_EVENT = 'noor-dua-favorites-updated';

const DAILY_PICK_STORAGE_KEY = 'noor_dua_of_the_day_v1';
const REMINDER_CONFIG_STORAGE_KEY = 'noor_daily_amal_reminder_v1';
const WEB_FIRED_STORAGE_KEY = DAILY_AMAL_WEB_FIRED_KEY;
const JUMUAH_CONFIG_STORAGE_KEY = 'noor_jumuah_reminder_v1';

export const DAILY_AMAL_CHANNEL_ID = 'noor_daily_amal_v2';
const LEGACY_DAILY_AMAL_CHANNEL_ID = 'noor_daily_amal';
const DAILY_AMAL_HORIZON_DAYS = 14;
const inFlightDailyWebReminders = new Set<string>();

const DEFAULT_FAVORITES = ['morning-2', 'forgiveness-1', 'salah-4'];

export const DEFAULT_REMINDER_CONFIG: DailyAmalReminderConfig = {
  enabled: false,
  hour: 8,
  minute: 30,
  type: 'both',
};

export function isNativeNotificationPluginAvailable(): boolean {
  return Boolean(getCapacitorLocalNotifPlugin());
}

export function getDateKeyForTimeZone(date: Date = new Date(), timeZone?: string): string {
  const {year, month, day} = getDatePartsInTimeZone(date, timeZone);
  return `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

function hashString(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

// --- Shared Favorites Sync ---
export function loadDuaFavorites(): string[] {
  try {
    const saved = localStorage.getItem(DUA_FAVORITES_KEY);
    return saved ? (JSON.parse(saved) as string[]) : DEFAULT_FAVORITES;
  } catch {
    return DEFAULT_FAVORITES;
  }
}

export function toggleDuaFavoriteById(id: string): string[] {
  const current = loadDuaFavorites();
  const next = current.includes(id) ? current.filter((x) => x !== id) : [...current, id];
  try {
    localStorage.setItem(DUA_FAVORITES_KEY, JSON.stringify(next));
    window.dispatchEvent(new CustomEvent(DUA_FAVORITES_EVENT));
  } catch {
    // ignore storage errors
  }
  return next;
}

// --- Random-Per-Day "Dua of the Day" & "Surah of the Day" ---
interface StoredDailyPick {
  dateKey: string;
  duaId: string;
  surahId: number;
}

export function getDailyFeaturedContent(
  dateKey: string,
  options?: {rerollDua?: boolean}
): {dua: DuaItem; surah: SurahInfo} {
  try {
    const raw = localStorage.getItem(DAILY_PICK_STORAGE_KEY);
    const parsed = raw ? (JSON.parse(raw) as StoredDailyPick) : null;

    if (parsed && parsed.dateKey === dateKey && !options?.rerollDua) {
      const foundDua = DAILY_DUAS.find((d) => d.id === parsed.duaId);
      const foundSurah = QURAN_SURAHS.find((s) => s.id === parsed.surahId);
      if (foundDua && foundSurah) {
        return {dua: foundDua, surah: foundSurah};
      }
    }

    const prevDuaId = parsed?.duaId;
    const candidates =
      options?.rerollDua && DAILY_DUAS.length > 1
        ? DAILY_DUAS.filter((d) => d.id !== prevDuaId)
        : DAILY_DUAS;

    const duaIdx = Math.floor(Math.random() * candidates.length);
    const pickedDua = candidates[duaIdx] || DAILY_DUAS[0];

    const existingSurah =
      parsed && parsed.dateKey === dateKey
        ? QURAN_SURAHS.find((s) => s.id === parsed.surahId)
        : undefined;
    const surahIdx = hashString(`surah:${dateKey}`) % QURAN_SURAHS.length;
    const pickedSurah = existingSurah || QURAN_SURAHS[surahIdx] || QURAN_SURAHS[0];

    const record: StoredDailyPick = {
      dateKey,
      duaId: pickedDua.id,
      surahId: pickedSurah.id,
    };
    localStorage.setItem(DAILY_PICK_STORAGE_KEY, JSON.stringify(record));
    return {dua: pickedDua, surah: pickedSurah};
  } catch {
    const duaIdx = hashString(`dua:${dateKey}`) % DAILY_DUAS.length;
    const surahIdx = hashString(`surah:${dateKey}`) % QURAN_SURAHS.length;
    return {
      dua: DAILY_DUAS[duaIdx] || DAILY_DUAS[0],
      surah: QURAN_SURAHS[surahIdx] || QURAN_SURAHS[0],
    };
  }
}

export function getScheduledItemForDate(dateKey: string): {dua: DuaItem; surah: SurahInfo} {
  const duaIdx = hashString(`dua:${dateKey}`) % DAILY_DUAS.length;
  const surahIdx = hashString(`surah:${dateKey}`) % QURAN_SURAHS.length;
  return {
    dua: DAILY_DUAS[duaIdx] || DAILY_DUAS[0],
    surah: QURAN_SURAHS[surahIdx] || QURAN_SURAHS[0],
  };
}

// --- Reminder Config Persistence ---
export function loadDailyReminderConfig(): DailyAmalReminderConfig {
  try {
    const raw = localStorage.getItem(REMINDER_CONFIG_STORAGE_KEY);
    if (!raw) return DEFAULT_REMINDER_CONFIG;
    return {...DEFAULT_REMINDER_CONFIG, ...JSON.parse(raw)};
  } catch {
    return DEFAULT_REMINDER_CONFIG;
  }
}

export function saveDailyReminderConfig(config: DailyAmalReminderConfig): void {
  try {
    localStorage.setItem(REMINDER_CONFIG_STORAGE_KEY, JSON.stringify(config));
    window.dispatchEvent(new CustomEvent(SMART_NOTIF_UPDATED_EVENT));
  } catch {
    // ignore
  }
}

export interface SmartScheduleContext {
  city?: CityLocation;
  mazhab?: MazhabType;
  method?: CalculationMethodKey;
  use24Hour?: boolean;
  alarmConfig?: PrayerAlarmConfig;
  ramadanAlarmConfig?: RamadanAlarmConfig;
  todaySchedule?: ComputedPrayerSchedule;
}

function resolveFallbackContext(context?: SmartScheduleContext): {
  city: CityLocation;
  mazhab: MazhabType;
  method: CalculationMethodKey;
  use24Hour: boolean;
  alarmConfig?: PrayerAlarmConfig;
  ramadanAlarmConfig?: RamadanAlarmConfig;
} {
  let storedCityId = 'dhaka';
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
      if (parsed.cityId) storedCityId = parsed.cityId;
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
    PRESET_CITIES.find((c) => c.id === storedCityId) ||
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

function isJumuahReminderActive(): boolean {
  try {
    const raw = localStorage.getItem(JUMUAH_CONFIG_STORAGE_KEY);
    if (!raw) return true; // DEFAULT_JUMUAH_REMINDER_CONFIG.enabled is true
    const parsed = JSON.parse(raw) as {enabled?: boolean};
    return parsed.enabled !== false;
  } catch {
    return true;
  }
}

export type NotificationPermissionState = 'granted' | 'denied' | 'prompt' | 'unsupported';

export async function getReminderPermissionStatus(): Promise<NotificationPermissionState> {
  const native = getCapacitorLocalNotifPlugin();
  if (native?.checkPermissions) {
    try {
      const res = await native.checkPermissions();
      if (res.display === 'granted') return 'granted';
      if (res.display === 'denied') return 'denied';
      return 'prompt';
    } catch {
      return 'prompt';
    }
  }
  if (typeof window !== 'undefined' && 'Notification' in window) {
    if (Notification.permission === 'granted') return 'granted';
    if (Notification.permission === 'denied') return 'denied';
    return 'prompt';
  }
  return 'unsupported';
}

export async function requestDailyReminderPermission(): Promise<NotificationPermissionState> {
  const native = getCapacitorLocalNotifPlugin();
  if (native?.requestPermissions) {
    try {
      const res = await native.requestPermissions();
      if (res.display === 'granted') return 'granted';
      if (res.display === 'denied') return 'denied';
      return 'prompt';
    } catch {
      return 'denied';
    }
  }
  if (typeof window !== 'undefined' && 'Notification' in window) {
    try {
      const result = await Notification.requestPermission();
      if (result === 'granted') return 'granted';
      if (result === 'denied') return 'denied';
      return 'prompt';
    } catch {
      return 'denied';
    }
  }
  return 'unsupported';
}

function buildNotificationPayload(
  dua: DuaItem,
  surah: SurahInfo,
  type: DailyAmalReminderType,
  dayIndex: number,
  options?: {isFriday?: boolean}
): {title: string; body: string; targetTab: 'duas' | 'quran'; surahId: number} {
  if (options?.isFriday) {
    const baseText =
      type === 'surah' || (type === 'both' && dayIndex % 2 === 1)
        ? `আজকের সূরা: ${surah.nameBn}`
        : `আজকের দোয়া: ${dua.titleBn}`;
    return {
      title: 'জুমুআ মোবারক! সূরা আল-কাহফ ও আজকের আমল',
      body: `সূরা আল-কাহফ তিলাওয়াত, জুমুআর প্রস্তুতি ও দরূদ পড়ুন। (${baseText})`,
      targetTab: 'quran',
      surahId: 18,
    };
  }

  if (type === 'surah' || (type === 'both' && dayIndex % 2 === 1)) {
    return {
      title: `আজকের আমলের সূরা: সূরা ${surah.nameBn}`,
      body: `${surah.nameAr} (${toBengaliDigits(surah.totalAyahs)} আয়াত) — আজ অন্তত একবার তিলাওয়াত ও অর্থসহ অধ্যয়ন করুন।`,
      targetTab: 'quran',
      surahId: surah.id,
    };
  }
  return {
    title: `আজকের মাসনূন দোয়া: ${dua.titleBn}`,
    body: `${dua.meaningBn.slice(0, 110)}${dua.meaningBn.length > 110 ? '...' : ''} (${dua.reference})`,
    targetTab: 'duas',
    surahId: surah.id,
  };
}

async function ensureDailyAmalChannel(
  native: NonNullable<ReturnType<typeof getCapacitorLocalNotifPlugin>>
): Promise<void> {
  await safeDeleteLegacyChannel(native, LEGACY_DAILY_AMAL_CHANNEL_ID);
  await native.createChannel?.({
    id: DAILY_AMAL_CHANNEL_ID,
    name: 'দৈনিক দোয়া ও সূরা আমল',
    description: 'প্রতিদিন একটি দোয়া বা সূরা আমলের রিমাইন্ডার',
    importance: 4,
    visibility: 1,
    vibration: true,
    lights: true,
    lightColor: '#10B981',
    sound: 'noor_gentle_bell.wav',
  });
}

export async function syncNativeDailyAmalSchedule(
  config: DailyAmalReminderConfig,
  timeZone?: string,
  context?: SmartScheduleContext
): Promise<boolean> {
  const native = getCapacitorLocalNotifPlugin();
  if (!native?.schedule) return false;

  const idsToManage = Array.from({length: 16}, (_, i) => ({id: 1001 + i}));
  try {
    await native.cancel?.({notifications: idsToManage});
  } catch {
    // ignore cancel errors if none pending
  }

  if (!config.enabled) return true;

  const perm = await getReminderPermissionStatus();
  if (perm !== 'granted') return false;

  try {
    await ensureDailyAmalChannel(native);

    const now = new Date();
    const smartConfig = loadSmartNotificationConfig();
    const resolvedCtx = resolveFallbackContext(context);
    const effectiveTz = timeZone || resolvedCtx.city.timeZone;
    const jumuahActive = isJumuahReminderActive();
    const notifications: Array<Record<string, unknown>> = [];

    for (let i = 0; i < DAILY_AMAL_HORIZON_DAYS; i++) {
      const targetDay = addCalendarDaysInTimeZone(now, i, effectiveTz);
      const targetDate = buildDateInTimeZone(targetDay, config.hour, config.minute, effectiveTz);

      const dayParts = getDatePartsInTimeZone(targetDate, effectiveTz);
      const isFriday = dayParts.weekday === 5;

      // On Friday, if separate Jumu'ah reminder is enabled and Smart Merge is on,
      // Friday morning Jumu'ah notification carries both Surah Al-Kahf & Daily Amal cleanly in 1 alert.
      if (isFriday && jumuahActive && smartConfig.smartMergeEnabled) {
        continue;
      }

      const daySchedule = calculatePrayerSchedule(
        resolvedCtx.city,
        targetDate,
        resolvedCtx.mazhab,
        resolvedCtx.method,
        resolvedCtx.use24Hour
      );

      const resolvedTime = resolveSmartReminderDate(
        targetDate,
        daySchedule,
        smartConfig,
        effectiveTz,
        resolvedCtx.alarmConfig,
        resolvedCtx.ramadanAlarmConfig,
        {fallbackAfterFajr: true}
      );

      if (!resolvedTime.date || resolvedTime.date.getTime() <= now.getTime() + 15000) {
        continue;
      }

      const dateKey = getDateKeyForTimeZone(resolvedTime.date, effectiveTz);
      const {dua, surah} = getScheduledItemForDate(dateKey);
      const payload = buildNotificationPayload(dua, surah, config.type, i, {isFriday});

      notifications.push({
        id: 1001 + i,
        title: payload.title,
        body: payload.body,
        channelId: DAILY_AMAL_CHANNEL_ID,
        sound: 'noor_gentle_bell.wav',
        smallIcon: 'ic_noor_notif',
        largeIcon: 'noor_notif_logo',
        iconColor: '#065F46',
        schedule: {at: resolvedTime.date, allowWhileIdle: true},
        extra: {
          targetTab: payload.targetTab,
          surahId: payload.surahId,
          duaId: dua.id,
        },
      });
    }

    if (notifications.length > 0) {
      await native.schedule({notifications});
    }
    return true;
  } catch (err) {
    console.warn('[NoorNotif] Failed to sync daily amal schedule:', err);
    return false;
  }
}

export interface ImmediateNotificationOptions {
  channelId?: string;
  channelName?: string;
  channelDescription?: string;
  notificationId?: number;
  sound?: string;
  tag?: string;
  iconColor?: string;
}

export async function showImmediateNotification(
  title: string,
  body: string,
  extra?: {
    targetTab?: Extract<AppTab, 'duas' | 'quran' | 'adhkar' | 'dashboard' | 'prayers' | 'ramadan' | 'kids'>;
    surahId?: number;
    kidsQuery?: string;
  },
  options?: ImmediateNotificationOptions
): Promise<boolean> {
  const channelId = options?.channelId || DAILY_AMAL_CHANNEL_ID;
  const channelName = options?.channelName || 'দৈনিক দোয়া ও সূরা আমল';
  const channelDescription =
    options?.channelDescription || 'প্রতিদিন একটি দোয়া বা সূরা আমলের রিমাইন্ডার';
  const notificationId = options?.notificationId ?? 1099;
  const sound = options?.sound ?? 'noor_gentle_bell.wav';
  const tag = options?.tag || 'noor-daily-amal';
  const iconColor = options?.iconColor || '#065F46';

  const native = getCapacitorLocalNotifPlugin();
  if (native?.schedule) {
    try {
      const perm = await requestDailyReminderPermission();
      if (perm !== 'granted') return false;
      if (channelId === DAILY_AMAL_CHANNEL_ID) {
        await safeDeleteLegacyChannel(native, LEGACY_DAILY_AMAL_CHANNEL_ID);
      }
      await native.createChannel?.({
        id: channelId,
        name: channelName,
        description: channelDescription,
        importance: 4,
        visibility: 1,
        vibration: true,
        lights: true,
        lightColor: '#10B981',
        ...(sound ? {sound} : {}),
      });
      await native.schedule({
        notifications: [
          {
            id: notificationId,
            title,
            body,
            channelId,
            ...(sound ? {sound} : {}),
            smallIcon: 'ic_noor_notif',
            largeIcon: 'noor_notif_logo',
            iconColor,
            schedule: {at: new Date(Date.now() + 1500), allowWhileIdle: true},
            extra: extra || {targetTab: 'duas'},
          },
        ],
      });
      return true;
    } catch (err) {
      console.warn('[NoorNotif] Failed to show immediate native notification:', err);
      return false;
    }
  }

  if (typeof window === 'undefined' || !('Notification' in window)) return false;
  const perm = await requestDailyReminderPermission();
  if (perm !== 'granted') return false;

  const navData = extra || {targetTab: 'duas'};
  try {
    if ('serviceWorker' in navigator) {
      const reg = await navigator.serviceWorker.getRegistration();
      if (reg?.showNotification) {
        await reg.showNotification(title, {
          body,
          icon: '/pwa-192x192.png',
          badge: '/pwa-notif-badge.png',
          tag,
          data: navData,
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
        window.dispatchEvent(new CustomEvent(WEB_NOTIF_NAV_EVENT, {detail: navData}));
        notif.close();
      } catch {
        // ignore
      }
    };
    return true;
  } catch (err) {
    console.warn('[NoorNotif] Failed to show web notification:', err);
    return false;
  }
}

export async function sendTestDailyAmalNotification(
  dua: DuaItem,
  surah: SurahInfo,
  type: DailyAmalReminderType
): Promise<boolean> {
  const payload = buildNotificationPayload(dua, surah, type, 0);
  return showImmediateNotification(
    payload.title,
    payload.body,
    {
      targetTab: payload.targetTab,
      surahId: payload.surahId,
    },
    {
      channelId: DAILY_AMAL_CHANNEL_ID,
      notificationId: 1099,
      tag: 'noor-daily-amal-test',
    }
  );
}

export async function checkAndTriggerWebDailyReminder(
  config: DailyAmalReminderConfig,
  now: Date,
  timeZone?: string,
  context?: SmartScheduleContext
): Promise<void> {
  if (!config.enabled) return;
  if (isNativeNotificationPluginAvailable()) return;
  if (typeof window === 'undefined' || !('Notification' in window)) return;
  if (Notification.permission !== 'granted') return;

  const smartConfig = loadSmartNotificationConfig();
  const resolvedCtx = resolveFallbackContext(context);
  const effectiveTz = timeZone || resolvedCtx.city.timeZone;
  const todayKey = getPaddedDateKey(now, effectiveTz);

  try {
    if (localStorage.getItem(WEB_FIRED_STORAGE_KEY) === todayKey) return;
  } catch {
    return;
  }

  const parts = getDatePartsInTimeZone(now, effectiveTz);
  const isFriday = parts.weekday === 5;
  const jumuahActive = isJumuahReminderActive();

  // Friday Smart Balance: let Jumu'ah notification carry both Surah Al-Kahf + Daily Amal without double popup
  if (isFriday && jumuahActive && smartConfig.smartMergeEnabled) {
    return;
  }

  const schedule =
    context?.todaySchedule ||
    calculatePrayerSchedule(
      resolvedCtx.city,
      now,
      resolvedCtx.mazhab,
      resolvedCtx.method,
      resolvedCtx.use24Hour
    );

  // Quiet Hours guard (22:30 -> Fajr)
  if (isWithinQuietHours(now, schedule.fajr, smartConfig, effectiveTz)) {
    return;
  }

  const desiredToday = buildDateInTimeZone(now, config.hour, config.minute, effectiveTz);
  const resolved = resolveSmartReminderDate(
    desiredToday,
    schedule,
    smartConfig,
    effectiveTz,
    resolvedCtx.alarmConfig,
    resolvedCtx.ramadanAlarmConfig,
    {fallbackAfterFajr: true}
  );
  if (!resolved.date || now.getTime() < resolved.date.getTime()) return;

  const inFlightKey = `daily:${todayKey}`;
  if (inFlightDailyWebReminders.has(inFlightKey)) return;
  inFlightDailyWebReminders.add(inFlightKey);
  try {
    const {dua, surah} = getDailyFeaturedContent(todayKey);
    const dayNum = Number(todayKey.slice(-2)) || 0;
    const payload = buildNotificationPayload(dua, surah, config.type, dayNum, {isFriday});
    const sent = await showImmediateNotification(
      payload.title,
      payload.body,
      {
        targetTab: payload.targetTab,
        surahId: payload.surahId,
      },
      {
        channelId: DAILY_AMAL_CHANNEL_ID,
        notificationId: 1099,
        tag: 'noor-daily-amal',
      }
    );
    if (sent) {
      try {
        localStorage.setItem(WEB_FIRED_STORAGE_KEY, todayKey);
      } catch {
        // ignore
      }
    }
  } finally {
    inFlightDailyWebReminders.delete(inFlightKey);
  }
}

export function formatReminderTimeBn(hour: number, minute: number): string {
  const h12 = hour % 12 === 0 ? 12 : hour % 12;
  const mm = String(minute).padStart(2, '0');
  const period =
    hour < 5
      ? 'রাত'
      : hour < 12
        ? 'সকাল'
        : hour < 15
          ? 'দুপুর'
          : hour < 18
            ? 'বিকাল'
            : hour < 20
              ? 'সন্ধ্যা'
              : 'রাত';
  return `${period} ${toBengaliDigits(String(h12).padStart(2, '0'))}:${toBengaliDigits(mm)}`;
}

const ALLOWED_TAP_TABS = new Set<AppTab>([
  'duas',
  'quran',
  'adhkar',
  'dashboard',
  'prayers',
  'ramadan',
  'kids',
]);

export async function registerNativeNotificationTapListener(
  onNavigate: (tab: AppTab, surahId?: number, kidsQuery?: string) => void
): Promise<() => void> {
  const native = getCapacitorLocalNotifPlugin();
  if (!native?.addListener) return () => {};
  try {
    const handle = await native.addListener('localNotificationActionPerformed', (event) => {
      const extra = event?.notification?.extra;
      const rawTab = typeof extra?.targetTab === 'string' ? (extra.targetTab as AppTab) : 'duas';
      const targetTab = ALLOWED_TAP_TABS.has(rawTab) ? rawTab : 'duas';
      const surahId = typeof extra?.surahId === 'number' ? extra.surahId : undefined;
      const kidsQuery = typeof extra?.kidsQuery === 'string' ? extra.kidsQuery : undefined;
      onNavigate(targetTab, surahId, kidsQuery);
    });
    return () => {
      void handle.remove();
    };
  } catch {
    return () => {};
  }
}
