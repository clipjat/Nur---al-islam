import {JumuahReminderConfig} from '../types/islamic';
import {getDatePartsInTimeZone, toBengaliDigits} from './bengali';
import {
  formatReminderTimeBn,
  getDateKeyForTimeZone,
  getReminderPermissionStatus,
  isNativeNotificationPluginAvailable,
  requestDailyReminderPermission,
  showImmediateNotification,
} from './dailyAmalReminder';

const JUMUAH_CHECKLIST_KEY = 'noor_jumuah_checklist_v1';
const JUMUAH_REMINDER_KEY = 'noor_jumuah_reminder_v1';
const JUMUAH_WEB_FIRED_KEY = 'noor_jumuah_web_fired_v1';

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
  } catch {
    // ignore
  }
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

interface CapacitorLocalNotifLike {
  createChannel?: (channel: Record<string, unknown>) => Promise<void>;
  cancel?: (options: {notifications: Array<{id: number}>}) => Promise<void>;
  schedule?: (options: {notifications: Array<Record<string, unknown>>}) => Promise<void>;
}

function getLocalNotifPlugin(): CapacitorLocalNotifLike | null {
  if (typeof window === 'undefined') return null;
  const cap = window.Capacitor;
  if (!cap?.isNativePlatform?.()) return null;
  const plugins = cap.Plugins as Record<string, unknown> | undefined;
  const plugin = plugins?.LocalNotifications as CapacitorLocalNotifLike | undefined;
  if (plugin && typeof plugin.schedule === 'function') return plugin;
  const hasHeader = cap.PluginHeaders?.some((h) => h.name === 'LocalNotifications');
  if (hasHeader && typeof cap.registerPlugin === 'function') {
    return cap.registerPlugin<CapacitorLocalNotifLike>('LocalNotifications');
  }
  return null;
}

export async function syncNativeJumuahSchedule(
  config: JumuahReminderConfig
): Promise<boolean> {
  const native = getLocalNotifPlugin();
  if (!native?.schedule) return false;

  const idsToCancel = Array.from({length: 8}, (_, idx) => ({id: 2001 + idx}));
  try {
    await native.cancel?.({notifications: idsToCancel});
  } catch {
    // ignore
  }

  if (!config.enabled) return true;

  const perm = await getReminderPermissionStatus();
  if (perm !== 'granted') return false;

  try {
    await native.createChannel?.({
      id: 'noor_jumuah_amal',
      name: 'জুমুআর আমল রিমাইন্ডার',
      description: 'জুমুআর দিনে সূরা কাহফ, দরূদ ও আসরের দোয়ার রিমাইন্ডার',
      importance: 4,
      visibility: 1,
      vibration: true,
    });

    const now = new Date();
    const notifications: Array<Record<string, unknown>> = [];
    let foundFridays = 0;

    for (let dayOffset = 0; dayOffset < 35 && foundFridays < 4; dayOffset += 1) {
      const candidate = new Date(now.getTime() + dayOffset * 86400000);
      if (candidate.getDay() !== 5) continue; // 5 = Friday

      const morningDate = new Date(candidate.getTime());
      morningDate.setHours(config.hour, config.minute, 0, 0);
      if (morningDate.getTime() > now.getTime() + 15000) {
        notifications.push({
          id: 2001 + foundFridays * 2,
          title: 'জুমুআ মোবারক! আজকের বিশেষ আমল',
          body: 'সূরা আল-কাহফ তিলাওয়াত করুন, গোসল ও মিসওয়াক করে আগেভাগে মসজিদে যান এবং বেশি বেশি দরূদ পড়ুন।',
          channelId: 'noor_jumuah_amal',
          schedule: {at: morningDate, allowWhileIdle: true},
          extra: {targetTab: 'quran', surahId: 18},
        });
      }

      if (config.asrDuaReminder) {
        const asrDuaDate = new Date(candidate.getTime());
        asrDuaDate.setHours(16, 45, 0, 0);
        if (asrDuaDate.getTime() > now.getTime() + 15000) {
          notifications.push({
            id: 2002 + foundFridays * 2,
            title: 'জুমুআর দোয়া কবুলের মুহূর্ত',
            body: 'আসরের পর সূর্যাস্তের পূর্বে বিশেষ দোয়া ও ইস্তিগফারে মশগুল থাকুন।',
            channelId: 'noor_jumuah_amal',
            schedule: {at: asrDuaDate, allowWhileIdle: true},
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
  } catch {
    return false;
  }
}

export async function sendTestJumuahReminder(): Promise<boolean> {
  return showImmediateNotification(
    'জুমুআ মোবারক! সূরা আল-কাহফ ও দরূদ রিমাইন্ডার',
    'আজ পবিত্র জুমুআর দিন — সূরা কাহফ তিলাওয়াত করুন এবং বেশি বেশি দরূদ শরীফ পাঠ করুন।',
    {targetTab: 'quran', surahId: 18}
  );
}

export async function checkAndTriggerWebJumuahReminder(
  config: JumuahReminderConfig,
  now: Date,
  timeZone?: string
): Promise<void> {
  if (!config.enabled) return;
  if (isNativeNotificationPluginAvailable()) return;
  if (typeof window === 'undefined' || !('Notification' in window)) return;
  if (Notification.permission !== 'granted') return;

  const parts = getDatePartsInTimeZone(now, timeZone);
  if (parts.weekday !== 5) return; // Friday only

  const todayKey = getDateKeyForTimeZone(now, timeZone);
  const nowMinutes = parts.hour * 60 + parts.minute;
  const targetMinutes = config.hour * 60 + config.minute;

  if (nowMinutes < targetMinutes) return;

  try {
    if (localStorage.getItem(JUMUAH_WEB_FIRED_KEY) === todayKey) return;
    localStorage.setItem(JUMUAH_WEB_FIRED_KEY, todayKey);
  } catch {
    return;
  }

  await showImmediateNotification(
    'জুমুআ মোবারক! আজকের বিশেষ আমল',
    'সূরা আল-কাহফ তিলাওয়াত করুন, পরিচ্ছন্ন হয়ে আগেভাগে মসজিদে যান ও বেশি বেশি দরূদ পড়ুন।',
    {targetTab: 'quran', surahId: 18}
  );
}

export async function enableJumuahReminderWithPermission(
  config: JumuahReminderConfig
): Promise<{ok: boolean; message: string}> {
  if (config.enabled) {
    const perm = await requestDailyReminderPermission();
    if (perm !== 'granted') {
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
    const synced = await syncNativeJumuahSchedule(config);
    return {
      ok: synced,
      message: config.enabled
        ? synced
          ? `প্রতি জুমুআয় ${formatReminderTimeBn(config.hour, config.minute)}-এ ফোনে রিমাইন্ডার সেট হয়েছে।`
          : 'রিমাইন্ডার শিডিউল করতে সমস্যা হয়েছে।'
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
