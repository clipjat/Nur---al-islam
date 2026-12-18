import {
  AlarmSoundType,
  AppTab,
  CalculationMethodKey,
  CityLocation,
  MazhabType,
  PrayerAlarmConfig,
  RamadanAlarmConfig,
  RamadanEventKey,
} from '../types/islamic';
import {toBengaliDigits} from './bengali';
import {
  NotificationPermissionState,
  getReminderPermissionStatus,
  requestDailyReminderPermission,
} from './dailyAmalReminder';
import {FARD_PRAYER_POSSESSIVE_BN, FardPrayerKey} from './prayerAlarm';
import {calculatePrayerSchedule} from './prayerTimes';

export const PRAYER_CHANNEL_AZAN = 'noor_prayer_alarm_azan_v1';
export const PRAYER_CHANNEL_BELL = 'noor_prayer_alarm_bell_v1';
export const PRAYER_CHANNEL_SILENT = 'noor_prayer_alarm_silent_v1';

// Notification ID range reserved exclusively for 7-day Prayer + Sehri/Iftar alarms: 5000..5199
const PRAYER_NOTIFICATION_BASE_ID = 5000;
const PRAYER_NOTIFICATION_MAX_MANAGED_OFFSET = 99;
const PRAYER_TEST_NOTIFICATION_ID = 5198;
const RAMADAN_TEST_NOTIFICATION_ID = 5199;

interface CapacitorLocalNotificationsPlugin {
  checkPermissions?: () => Promise<{display?: string}>;
  requestPermissions?: () => Promise<{display?: string}>;
  createChannel?: (channel: Record<string, unknown>) => Promise<void>;
  cancel?: (options: {notifications: Array<{id: number}>}) => Promise<void>;
  schedule?: (options: {notifications: Array<Record<string, unknown>>}) => Promise<void>;
}

function getNativeLocalNotifications(): CapacitorLocalNotificationsPlugin | null {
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

export function isNativePrayerAlarmSupported(): boolean {
  return Boolean(getNativeLocalNotifications());
}

function resolveChannelAndSound(soundType: AlarmSoundType): {
  channelId: string;
  sound?: string;
} {
  if (soundType === 'silent') {
    return {channelId: PRAYER_CHANNEL_SILENT};
  }
  if (soundType === 'gentle-bell') {
    return {channelId: PRAYER_CHANNEL_BELL, sound: 'noor_gentle_bell.wav'};
  }
  return {channelId: PRAYER_CHANNEL_AZAN, sound: 'noor_azan_chime.wav'};
}

async function ensurePrayerNotificationChannels(
  native: CapacitorLocalNotificationsPlugin
): Promise<void> {
  if (!native.createChannel) return;
  const channels: Array<Record<string, unknown>> = [
    {
      id: PRAYER_CHANNEL_AZAN,
      name: 'নামাজ ও সাহরী-ইফতার আজান এলার্ম',
      description: 'অ্যাপ বন্ধ থাকলেও নির্ধারিত ওয়াক্ত, সাহরী ও ইফতারে আজান ধ্বনিসহ এলার্ম',
      importance: 5,
      visibility: 1,
      vibration: true,
      lights: true,
      lightColor: '#10B981',
      sound: 'noor_azan_chime.wav',
    },
    {
      id: PRAYER_CHANNEL_BELL,
      name: 'নামাজ ও সাহরী-ইফতার ঘণ্টা এলার্ম',
      description: 'অ্যাপ বন্ধ থাকলেও নির্ধারিত ওয়াক্ত, সাহরী ও ইফতারে মৃদু ঘণ্টা ধ্বনির এলার্ম',
      importance: 5,
      visibility: 1,
      vibration: true,
      lights: true,
      lightColor: '#F59E0B',
      sound: 'noor_gentle_bell.wav',
    },
    {
      id: PRAYER_CHANNEL_SILENT,
      name: 'নামাজ ও সাহরী-ইফতার নীরব সতর্কতা',
      description: 'শব্দ ছাড়া নামাজ, সাহরী ও ইফতারের নোটিফিকেশন ও ভাইব্রেশন',
      importance: 4,
      visibility: 1,
      vibration: true,
    },
  ];

  for (const ch of channels) {
    try {
      await native.createChannel(ch);
    } catch {
      // ignore individual channel creation errors on older Android
    }
  }
}

export async function togglePrayerOrRamadanNotificationsWithPermission(
  currentlyEnabled: boolean
): Promise<{permission: NotificationPermissionState; nextEnabled: boolean}> {
  if (currentlyEnabled) {
    const permission = await getReminderPermissionStatus();
    return {permission, nextEnabled: false};
  }
  const permission = await requestDailyReminderPermission();
  return {
    permission,
    nextEnabled: permission === 'granted',
  };
}

export interface SyncPrayerAndRamadanAlarmsParams {
  city: CityLocation;
  mazhab: MazhabType;
  method: CalculationMethodKey;
  use24Hour: boolean;
  alarmConfig: PrayerAlarmConfig;
  ramadanAlarmConfig: RamadanAlarmConfig;
}

export interface PrayerAlarmSyncResult {
  supported: boolean;
  permissionGranted: boolean;
  scheduledCount: number;
}

export async function syncNativePrayerAndRamadanAlarms({
  city,
  mazhab,
  method,
  use24Hour,
  alarmConfig,
  ramadanAlarmConfig,
}: SyncPrayerAndRamadanAlarmsParams): Promise<PrayerAlarmSyncResult> {
  const native = getNativeLocalNotifications();
  if (!native?.schedule) {
    return {supported: false, permissionGranted: false, scheduledCount: 0};
  }

  // Cancel all previously scheduled IDs in 5000..5099 before rescheduling cleanly
  const idsToClear = Array.from(
    {length: PRAYER_NOTIFICATION_MAX_MANAGED_OFFSET + 1},
    (_, idx) => ({id: PRAYER_NOTIFICATION_BASE_ID + idx})
  );
  try {
    await native.cancel?.({notifications: idsToClear});
  } catch {
    // ignore cancel errors if none pending
  }

  const anyPrayerEnabled =
    alarmConfig.enabled &&
    (['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'] as FardPrayerKey[]).some(
      (k) => alarmConfig.prayers[k]
    );
  const anyRamadanEnabled =
    ramadanAlarmConfig.enabled &&
    (ramadanAlarmConfig.sehri.enabled || ramadanAlarmConfig.iftar.enabled);

  if (!anyPrayerEnabled && !anyRamadanEnabled) {
    return {supported: true, permissionGranted: true, scheduledCount: 0};
  }

  const perm = await getReminderPermissionStatus();
  if (perm !== 'granted') {
    return {supported: true, permissionGranted: false, scheduledCount: 0};
  }

  try {
    await ensurePrayerNotificationChannels(native);

    const nowMs = Date.now();
    const minFutureMs = nowMs + 5000;
    const fardKeys: FardPrayerKey[] = ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'];
    const notifications: Array<Record<string, unknown>> = [];

    // Schedule next 7 days (49 slots max: 7 days * 7 slots)
    for (let dayIdx = 0; dayIdx < 7; dayIdx++) {
      const refDate = new Date(nowMs + dayIdx * 86400000);
      const daySchedule = calculatePrayerSchedule(
        city,
        refDate,
        mazhab,
        method,
        use24Hour
      );

      // 1) Five Fard Prayer Alarms (slotIdx 0..4)
      if (anyPrayerEnabled) {
        fardKeys.forEach((key, slotIdx) => {
          if (!alarmConfig.prayers[key]) return;
          const minutesBefore =
            alarmConfig.prayerMinutesBefore?.[key] ?? alarmConfig.minutesBefore;
          const soundType =
            alarmConfig.prayerSounds?.[key] || alarmConfig.soundType;
          const triggerAt = new Date(
            daySchedule[key].getTime() - minutesBefore * 60000
          );

          if (triggerAt.getTime() <= minFutureMs) return;

          const prayerPossessive = FARD_PRAYER_POSSESSIVE_BN[key];
          const title =
            minutesBefore === 0
              ? `${prayerPossessive} ওয়াক্ত হয়েছে · ${city.nameBn}`
              : `${prayerPossessive} ওয়াক্ত হতে ${toBengaliDigits(minutesBefore)} মিনিট বাকি`;
          const body = `${city.nameBn} — আজকের ${prayerPossessive} সময় ${daySchedule.prayers.find((p) => p.id === key)?.formattedTime || ''}। নামাজের জন্য প্রস্তুত হোন।`;

          const channelInfo = resolveChannelAndSound(soundType);
          notifications.push({
            id: PRAYER_NOTIFICATION_BASE_ID + dayIdx * 10 + slotIdx,
            title,
            body,
            channelId: channelInfo.channelId,
            ...(channelInfo.sound ? {sound: channelInfo.sound} : {}),
            smallIcon: 'ic_noor_notif',
            largeIcon: 'noor_notif_logo',
            iconColor: '#065F46',
            schedule: {at: triggerAt, allowWhileIdle: true},
            extra: {
              targetTab: 'prayers' satisfies AppTab,
              alarmKind: 'prayer',
              prayerKey: key,
            },
          });
        });
      }

      // 2) Sehri (slotIdx 5) & Iftar (slotIdx 6) Independent Alarms
      if (anyRamadanEnabled) {
        const ramadanSlots: Array<{
          key: RamadanEventKey;
          slotIdx: number;
          eventDate: Date;
        }> = [
          {key: 'sehri', slotIdx: 5, eventDate: daySchedule.sehriEnd},
          {key: 'iftar', slotIdx: 6, eventDate: daySchedule.iftar},
        ];

        for (const item of ramadanSlots) {
          const cfg = ramadanAlarmConfig[item.key];
          if (!cfg.enabled) continue;
          const triggerAt = new Date(
            item.eventDate.getTime() - cfg.minutesBefore * 60000
          );
          if (triggerAt.getTime() <= minFutureMs) continue;

          const title =
            item.key === 'sehri'
              ? cfg.minutesBefore === 0
                ? `সাহরীর শেষ সময় হয়েছে · ${city.nameBn}`
                : `সাহরী শেষ হতে ${toBengaliDigits(cfg.minutesBefore)} মিনিট বাকি`
              : cfg.minutesBefore === 0
                ? `ইফতারের সময় হয়েছে · ${city.nameBn}`
                : `ইফতার হতে ${toBengaliDigits(cfg.minutesBefore)} মিনিট বাকি`;

          const body =
            item.key === 'sehri'
              ? `${city.nameBn} — সাহরী সম্পন্ন করে রোজার নিয়ত করুন ও ফজরের প্রস্তুতি নিন।`
              : `${city.nameBn} — ইফতারের দোয়া পড়ে রোজা ভঙ্গ করুন এবং মাগরিব আদায় করুন।`;

          const channelInfo = resolveChannelAndSound(cfg.soundType);
          notifications.push({
            id: PRAYER_NOTIFICATION_BASE_ID + dayIdx * 10 + item.slotIdx,
            title,
            body,
            channelId: channelInfo.channelId,
            ...(channelInfo.sound ? {sound: channelInfo.sound} : {}),
            smallIcon: 'ic_noor_notif',
            largeIcon: 'noor_notif_logo',
            iconColor: '#065F46',
            schedule: {at: triggerAt, allowWhileIdle: true},
            extra: {
              targetTab: 'ramadan' satisfies AppTab,
              alarmKind: item.key,
            },
          });
        }
      }
    }

    if (notifications.length > 0) {
      await native.schedule({notifications});
    }

    return {
      supported: true,
      permissionGranted: true,
      scheduledCount: notifications.length,
    };
  } catch {
    return {supported: true, permissionGranted: false, scheduledCount: 0};
  }
}

export async function sendTestNativePrayerAlarmNotification({
  title,
  body,
  soundType,
  targetTab,
}: {
  title: string;
  body: string;
  soundType: AlarmSoundType;
  targetTab: Extract<AppTab, 'prayers' | 'ramadan'>;
}): Promise<boolean> {
  const native = getNativeLocalNotifications();
  if (!native?.schedule) return false;
  try {
    const perm = await requestDailyReminderPermission();
    if (perm !== 'granted') return false;
    await ensurePrayerNotificationChannels(native);
    const channelInfo = resolveChannelAndSound(soundType);
    await native.schedule({
      notifications: [
        {
          id:
            targetTab === 'ramadan'
              ? RAMADAN_TEST_NOTIFICATION_ID
              : PRAYER_TEST_NOTIFICATION_ID,
          title,
          body,
          channelId: channelInfo.channelId,
          ...(channelInfo.sound ? {sound: channelInfo.sound} : {}),
          smallIcon: 'ic_noor_notif',
          largeIcon: 'noor_notif_logo',
          iconColor: '#065F46',
          schedule: {at: new Date(Date.now() + 1500), allowWhileIdle: true},
          extra: {targetTab},
        },
      ],
    });
    return true;
  } catch {
    return false;
  }
}
