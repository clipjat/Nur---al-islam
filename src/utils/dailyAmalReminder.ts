import {DAILY_DUAS} from '../data/duasAndZikr';
import {QURAN_SURAHS} from '../data/quranData';
import {
  DailyAmalReminderConfig,
  DailyAmalReminderType,
  DuaItem,
  SurahInfo,
} from '../types/islamic';
import {getDatePartsInTimeZone, toBengaliDigits} from './bengali';

const DUA_FAVORITES_KEY = 'noor_dua_favorites';
export const DUA_FAVORITES_EVENT = 'noor-dua-favorites-updated';

const DAILY_PICK_STORAGE_KEY = 'noor_dua_of_the_day_v1';
const REMINDER_CONFIG_STORAGE_KEY = 'noor_daily_amal_reminder_v1';
const WEB_FIRED_STORAGE_KEY = 'noor_daily_amal_web_fired_date';

const DEFAULT_FAVORITES = ['morning-2', 'forgiveness-1', 'salah-4'];

export const DEFAULT_REMINDER_CONFIG: DailyAmalReminderConfig = {
  enabled: false,
  hour: 8,
  minute: 30,
  type: 'both',
};

interface CapacitorLocalNotificationsPlugin {
  checkPermissions?: () => Promise<{display?: string}>;
  requestPermissions?: () => Promise<{display?: string}>;
  createChannel?: (channel: Record<string, unknown>) => Promise<void>;
  getPending?: () => Promise<{notifications?: Array<{id: number}>}>;
  cancel?: (options: {notifications: Array<{id: number}>}) => Promise<void>;
  schedule?: (options: {notifications: Array<Record<string, unknown>>}) => Promise<void>;
  addListener?: (
    eventName: string,
    listenerFunc: (event: {notification?: {extra?: Record<string, unknown>}}) => void
  ) => Promise<{remove: () => Promise<void>}>;
}

function getCapacitorLocalNotifications(): CapacitorLocalNotificationsPlugin | null {
  if (typeof window === 'undefined') return null;
  const cap = window.Capacitor;
  if (!cap?.isNativePlatform?.()) return null;
  const plugins = cap.Plugins as Record<string, unknown> | undefined;
  const plugin = plugins?.LocalNotifications as CapacitorLocalNotificationsPlugin | undefined;
  if (plugin && typeof plugin.schedule === 'function') {
    return plugin;
  }
  const hasHeader = cap.PluginHeaders?.some((h) => h.name === 'LocalNotifications');
  if (hasHeader && typeof cap.registerPlugin === 'function') {
    return cap.registerPlugin<CapacitorLocalNotificationsPlugin>('LocalNotifications');
  }
  return null;
}

export function isNativeNotificationPluginAvailable(): boolean {
  return Boolean(getCapacitorLocalNotifications());
}

export function getDateKeyForTimeZone(date: Date = new Date(), timeZone?: string): string {
  const {year, month, day} = getDatePartsInTimeZone(date, timeZone);
  return `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

function shiftDate(date: Date, deltaDays: number): Date {
  const copy = new Date(date.getTime());
  copy.setDate(copy.getDate() + deltaDays);
  return copy;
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
  } catch {
    // ignore
  }
}

export type NotificationPermissionState = 'granted' | 'denied' | 'prompt' | 'unsupported';

export async function getReminderPermissionStatus(): Promise<NotificationPermissionState> {
  const native = getCapacitorLocalNotifications();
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
  const native = getCapacitorLocalNotifications();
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
  dayIndex: number
): {title: string; body: string; targetTab: 'duas' | 'quran'; surahId: number} {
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

export async function syncNativeDailyAmalSchedule(
  config: DailyAmalReminderConfig,
  timeZone?: string
): Promise<boolean> {
  const native = getCapacitorLocalNotifications();
  if (!native?.schedule) return false;

  const idsToManage = Array.from({length: 10}, (_, i) => ({id: 1001 + i}));
  try {
    await native.cancel?.({notifications: idsToManage});
  } catch {
    // ignore cancel errors if none pending
  }

  if (!config.enabled) return true;

  const perm = await getReminderPermissionStatus();
  if (perm !== 'granted') return false;

  try {
    await native.createChannel?.({
      id: 'noor_daily_amal',
      name: 'দৈনিক দোয়া ও সূরা আমল',
      description: 'প্রতিদিন একটি দোয়া বা সূরা আমলের রিমাইন্ডার',
      importance: 4,
      visibility: 1,
      vibration: true,
    });

    const now = new Date();
    const notifications: Array<Record<string, unknown>> = [];

    for (let i = 0; i < 7; i++) {
      const targetDate = shiftDate(now, i);
      targetDate.setHours(config.hour, config.minute, 0, 0);
      if (targetDate.getTime() <= now.getTime() + 15000) {
        continue;
      }
      const dateKey = getDateKeyForTimeZone(targetDate, timeZone);
      const {dua, surah} =
        i === 0 ? getDailyFeaturedContent(dateKey) : getScheduledItemForDate(dateKey);
      const payload = buildNotificationPayload(dua, surah, config.type, i);

      notifications.push({
        id: 1001 + i,
        title: payload.title,
        body: payload.body,
        channelId: 'noor_daily_amal',
        schedule: {at: targetDate, allowWhileIdle: true},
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
  } catch {
    return false;
  }
}

export async function showImmediateNotification(
  title: string,
  body: string,
  extra?: {targetTab?: 'duas' | 'quran'; surahId?: number}
): Promise<boolean> {
  const native = getCapacitorLocalNotifications();
  if (native?.schedule) {
    try {
      const perm = await requestDailyReminderPermission();
      if (perm !== 'granted') return false;
      await native.createChannel?.({
        id: 'noor_daily_amal',
        name: 'দৈনিক দোয়া ও সূরা আমল',
        description: 'প্রতিদিন একটি দোয়া বা সূরা আমলের রিমাইন্ডার',
        importance: 4,
        visibility: 1,
        vibration: true,
      });
      await native.schedule({
        notifications: [
          {
            id: 1099,
            title,
            body,
            channelId: 'noor_daily_amal',
            schedule: {at: new Date(Date.now() + 1500)},
            extra: extra || {targetTab: 'duas'},
          },
        ],
      });
      return true;
    } catch {
      return false;
    }
  }

  if (typeof window === 'undefined' || !('Notification' in window)) return false;
  const perm = await requestDailyReminderPermission();
  if (perm !== 'granted') return false;

  try {
    if ('serviceWorker' in navigator) {
      const reg = await navigator.serviceWorker.getRegistration();
      if (reg?.showNotification) {
        await reg.showNotification(title, {
          body,
          icon: '/pwa-192x192.png',
          badge: '/pwa-192x192.png',
          tag: 'noor-daily-amal',
        });
        return true;
      }
    }
    new Notification(title, {
      body,
      icon: '/pwa-192x192.png',
    });
    return true;
  } catch {
    return false;
  }
}

export async function sendTestDailyAmalNotification(
  dua: DuaItem,
  surah: SurahInfo,
  type: DailyAmalReminderType
): Promise<boolean> {
  const payload = buildNotificationPayload(dua, surah, type, 0);
  return showImmediateNotification(payload.title, payload.body, {
    targetTab: payload.targetTab,
    surahId: payload.surahId,
  });
}

export async function checkAndTriggerWebDailyReminder(
  config: DailyAmalReminderConfig,
  now: Date,
  timeZone?: string
): Promise<void> {
  if (!config.enabled) return;
  if (isNativeNotificationPluginAvailable()) return;
  if (typeof window === 'undefined' || !('Notification' in window)) return;
  if (Notification.permission !== 'granted') return;

  const todayKey = getDateKeyForTimeZone(now, timeZone);
  try {
    if (localStorage.getItem(WEB_FIRED_STORAGE_KEY) === todayKey) return;
  } catch {
    return;
  }

  const {hour, minute} = getDatePartsInTimeZone(now, timeZone);
  const nowMinutes = hour * 60 + minute;
  const targetMinutes = config.hour * 60 + config.minute;

  if (nowMinutes >= targetMinutes) {
    try {
      localStorage.setItem(WEB_FIRED_STORAGE_KEY, todayKey);
    } catch {
      // ignore
    }
    const {dua, surah} = getDailyFeaturedContent(todayKey);
    const dayNum = Number(todayKey.slice(-2)) || 0;
    const payload = buildNotificationPayload(dua, surah, config.type, dayNum);
    await showImmediateNotification(payload.title, payload.body, {
      targetTab: payload.targetTab,
      surahId: payload.surahId,
    });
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

export async function registerNativeNotificationTapListener(
  onNavigate: (tab: 'duas' | 'quran', surahId?: number) => void
): Promise<() => void> {
  const native = getCapacitorLocalNotifications();
  if (!native?.addListener) return () => {};
  try {
    const handle = await native.addListener('localNotificationActionPerformed', (event) => {
      const extra = event?.notification?.extra;
      const targetTab = extra?.targetTab === 'quran' ? 'quran' : 'duas';
      const surahId = typeof extra?.surahId === 'number' ? extra.surahId : undefined;
      onNavigate(targetTab, surahId);
    });
    return () => {
      void handle.remove();
    };
  } catch {
    return () => {};
  }
}
