import {CityLocation, ComputedPrayerSchedule} from '../types/islamic';
import {formatShortTimeBn, getHijriDateBn, loadHijriDayOffset} from './bengali';

const WIDGET_PREFS_KEY = 'noor_prayer_widget_prefs_v1';

export interface PrayerWidgetSyncPayload {
  cityName: string;
  hijriDate: string;
  currentPrayerNameBn: string;
  nextPrayerNameBn: string;
  nextPrayerTimeFormatted: string;
  nextPrayerTimestampMs: number;
  statusBarEnabled: boolean;
  prayers: Array<{
    id: string;
    nameBn: string;
    timeFormatted: string;
    timestampMs: number;
    isCurrent: boolean;
    isNext: boolean;
  }>;
}

interface NoorPrayerWidgetPlugin {
  syncPrayerData?: (payload: PrayerWidgetSyncPayload) => Promise<{ok: boolean}>;
  setStatusBarEnabled?: (options: {enabled: boolean}) => Promise<{enabled: boolean; permissionGranted?: boolean}>;
  requestPinWidget?: () => Promise<{requested: boolean; supported: boolean; message?: string}>;
  hasActiveWidgets?: () => Promise<{count: number}>;
}

function getNativeWidgetPlugin(): NoorPrayerWidgetPlugin | null {
  if (typeof window === 'undefined') return null;
  const cap = window.Capacitor;
  if (!cap?.isNativePlatform?.()) return null;
  const plugins = cap.Plugins as Record<string, unknown> | undefined;
  const plugin = plugins?.NoorPrayerWidget as NoorPrayerWidgetPlugin | undefined;
  if (plugin && typeof plugin.syncPrayerData === 'function') return plugin;
  const hasHeader = cap.PluginHeaders?.some((h) => h.name === 'NoorPrayerWidget');
  if (hasHeader && typeof cap.registerPlugin === 'function') {
    return cap.registerPlugin<NoorPrayerWidgetPlugin>('NoorPrayerWidget');
  }
  return null;
}

export function isNativePrayerWidgetSupported(): boolean {
  return Boolean(getNativeWidgetPlugin());
}

export function loadStatusBarPrayerEnabled(): boolean {
  try {
    const raw = localStorage.getItem(WIDGET_PREFS_KEY);
    if (!raw) return false;
    const parsed = JSON.parse(raw) as {statusBarEnabled?: boolean};
    return Boolean(parsed.statusBarEnabled);
  } catch {
    return false;
  }
}

export function saveStatusBarPrayerEnabled(enabled: boolean): void {
  try {
    localStorage.setItem(WIDGET_PREFS_KEY, JSON.stringify({statusBarEnabled: enabled}));
  } catch {
    // ignore
  }
}

export function buildPrayerWidgetPayload(
  city: CityLocation,
  schedule: ComputedPrayerSchedule,
  now: Date,
  use24Hour: boolean,
  statusBarEnabled: boolean
): PrayerWidgetSyncPayload {
  const hijri = getHijriDateBn(now, city.timeZone, loadHijriDayOffset());
  const nextMs = schedule.nextPrayerTime.getTime();
  const fardList = schedule.prayers.filter((p) => p.isPrayer);

  return {
    cityName: city.nameBn,
    hijriDate: hijri.formatted,
    currentPrayerNameBn: schedule.currentPrayerNameBn,
    nextPrayerNameBn: schedule.nextPrayerNameBn,
    nextPrayerTimeFormatted: formatShortTimeBn(schedule.nextPrayerTime, use24Hour, city.timeZone),
    nextPrayerTimestampMs: nextMs,
    statusBarEnabled,
    prayers: fardList.map((p) => ({
      id: p.id,
      nameBn: p.nameBn,
      timeFormatted: p.formattedTime,
      timestampMs: p.time.getTime(),
      isCurrent: schedule.currentPrayerId === p.id,
      isNext: Math.abs(p.time.getTime() - nextMs) < 60000,
    })),
  };
}

export async function syncNativePrayerWidgetAndStatusBar(
  payload: PrayerWidgetSyncPayload
): Promise<boolean> {
  const plugin = getNativeWidgetPlugin();
  if (!plugin?.syncPrayerData) return false;
  try {
    const res = await plugin.syncPrayerData(payload);
    return Boolean(res?.ok);
  } catch {
    return false;
  }
}

export async function toggleNativeStatusBarNotification(
  enabled: boolean
): Promise<{ok: boolean; nativeSupported: boolean; message: string}> {
  saveStatusBarPrayerEnabled(enabled);
  const plugin = getNativeWidgetPlugin();
  if (!plugin?.setStatusBarEnabled) {
    return {
      ok: true,
      nativeSupported: false,
      message: enabled
        ? 'ব্রাউজার প্রিভিউতে সেটিংস সংরক্ষিত হয়েছে। অ্যান্ড্রয়েড অ্যাপ (APK)-এ স্ট্যাটাস বারে লাইভ নামাজের সময় দেখাবে।'
        : 'স্ট্যাটাস বার নামাজের সময় প্রদর্শন বন্ধ করা হয়েছে।',
    };
  }
  try {
    const res = await plugin.setStatusBarEnabled({enabled});
    if (enabled && res?.permissionGranted === false) {
      return {
        ok: false,
        nativeSupported: true,
        message: 'স্ট্যাটাস বারে দেখাতে ফোনের সেটিংস থেকে নোটিফিকেশন অনুমতি দিন।',
      };
    }
    return {
      ok: true,
      nativeSupported: true,
      message: enabled
        ? 'স্ট্যাটাস বারে নামাজের সময় ও পরবর্তী ওয়াক্ত চালু হয়েছে!'
        : 'স্ট্যাটাস বার নোটিফিকেশন বন্ধ করা হয়েছে।',
    };
  } catch {
    return {
      ok: false,
      nativeSupported: true,
      message: 'স্ট্যাটাস বার আপডেট করতে সমস্যা হয়েছে।',
    };
  }
}

export async function requestPinAndroidHomeWidget(): Promise<{
  requested: boolean;
  supported: boolean;
  message: string;
}> {
  const plugin = getNativeWidgetPlugin();
  if (!plugin?.requestPinWidget) {
    return {
      requested: false,
      supported: false,
      message:
        'হোম-স্ক্রিন উইজেটটি অ্যান্ড্রয়েড ফোনের অ্যাপে কাজ করে। APK ইনস্টল করে হোম-স্ক্রিনে দীর্ঘক্ষণ চেপে ধরে "Widgets → Nur - al islam" বেছে নিন।',
    };
  }
  try {
    const res = await plugin.requestPinWidget();
    if (res?.requested) {
      return {
        requested: true,
        supported: true,
        message: 'হোম-স্ক্রিন উইজেট যোগ করার পপ-আপ পাঠানো হয়েছে! অনুগ্রহ করে কনফার্ম করুন।',
      };
    }
    return {
      requested: false,
      supported: Boolean(res?.supported),
      message:
        res?.message ||
        'আপনার লঞ্চার থেকে সরাসরি পিন করা যায়নি। ফোনের হোম-স্ক্রিনে খালি জায়গায় চেপে ধরে "Widgets" থেকে Nur - al islam যোগ করুন।',
    };
  } catch {
    return {
      requested: false,
      supported: false,
      message:
        'ফোনের হোম-স্ক্রিনে খালি জায়গায় চেপে ধরে "Widgets" থেকে Nur - al islam উইজেট যোগ করুন।',
    };
  }
}
