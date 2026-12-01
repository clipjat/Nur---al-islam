import {AmalDayRecord, TasbihDayLog} from '../types/islamic';
import {getDatePartsInTimeZone, toBengaliDigits} from './bengali';

export interface AmalStreakSummary {
  currentStreak: number;
  longestStreak: number;
  fullPrayerStreak: number;
  todayCompletedCount: number;
  totalActiveDays: number;
  statusMessageBn: string;
}

const ALL_AMAL_KEYS: (keyof AmalDayRecord)[] = [
  'fajr',
  'dhuhr',
  'asr',
  'maghrib',
  'isha',
  'quran',
  'zikr',
  'sadaqah',
];

const FARD_KEYS: (keyof AmalDayRecord)[] = ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'];

function toDateKey(date: Date, timeZone?: string): string {
  const {year, month, day} = getDatePartsInTimeZone(date, timeZone);
  return `${year}-${month}-${day}`;
}

function parseDateKeyToUtcNoon(key: string): number | null {
  const parts = key.split('-').map(Number);
  if (parts.length !== 3 || parts.some((n) => !Number.isFinite(n))) return null;
  return Date.UTC(parts[0], parts[1] - 1, parts[2], 12, 0, 0);
}

function countRecordDone(rec?: AmalDayRecord): number {
  if (!rec) return 0;
  let count = 0;
  for (const k of ALL_AMAL_KEYS) {
    if (rec[k]) count += 1;
  }
  return count;
}

function hasAllFivePrayers(rec?: AmalDayRecord): boolean {
  if (!rec) return false;
  return FARD_KEYS.every((k) => Boolean(rec[k]));
}

export function computeAmalStreak(
  amalByDate: Record<string, AmalDayRecord>,
  tasbihHistory: Record<string, TasbihDayLog>,
  now: Date,
  timeZone?: string
): AmalStreakSummary {
  const isDayActive = (dateKey: string): boolean => {
    const amalCount = countRecordDone(amalByDate[dateKey]);
    const tasbihCount = tasbihHistory[dateKey]?.totalCount || 0;
    return amalCount > 0 || tasbihCount > 0;
  };

  const todayKey = toDateKey(now, timeZone);
  const todayCompletedCount = countRecordDone(amalByDate[todayKey]);

  // Current streak: counts today if active; otherwise checks from yesterday so morning hours don't zero out an active streak.
  let currentStreak = 0;
  const startOffset = isDayActive(todayKey) ? 0 : 1;
  for (let offset = startOffset; offset < 730; offset += 1) {
    const key = toDateKey(new Date(now.getTime() - offset * 86400000), timeZone);
    if (isDayActive(key)) {
      currentStreak += 1;
    } else {
      break;
    }
  }

  // 5-waqt full prayer streak
  let fullPrayerStreak = 0;
  const prayerStartOffset = hasAllFivePrayers(amalByDate[todayKey]) ? 0 : 1;
  for (let offset = prayerStartOffset; offset < 730; offset += 1) {
    const key = toDateKey(new Date(now.getTime() - offset * 86400000), timeZone);
    if (hasAllFivePrayers(amalByDate[key])) {
      fullPrayerStreak += 1;
    } else {
      break;
    }
  }

  // Longest streak & total active days across all recorded dates
  const activeKeySet = new Set<string>();
  for (const k of Object.keys(amalByDate)) {
    if (countRecordDone(amalByDate[k]) > 0) activeKeySet.add(k);
  }
  for (const k of Object.keys(tasbihHistory)) {
    if ((tasbihHistory[k]?.totalCount || 0) > 0) activeKeySet.add(k);
  }

  const sortedUtcDays = Array.from(activeKeySet)
    .map(parseDateKeyToUtcNoon)
    .filter((v): v is number => v !== null)
    .sort((a, b) => a - b);

  let longestStreak = 0;
  let run = 0;
  let prevDay: number | null = null;
  for (const dayMs of sortedUtcDays) {
    if (prevDay !== null && Math.round((dayMs - prevDay) / 86400000) === 1) {
      run += 1;
    } else {
      run = 1;
    }
    if (run > longestStreak) longestStreak = run;
    prevDay = dayMs;
  }
  longestStreak = Math.max(longestStreak, currentStreak);

  let statusMessageBn = 'আজ একটি আমল সম্পন্ন করে আপনার ধারাবাহিকতা শুরু করুন।';
  if (currentStreak >= 30) {
    statusMessageBn = `মাশাআল্লাহ! টানা ${toBengaliDigits(currentStreak)} দিনের অসাধারণ আমল ধারাবাহিকতা।`;
  } else if (currentStreak >= 7) {
    statusMessageBn = `সুবহানাল্লাহ! টানা ${toBengaliDigits(currentStreak)} দিন ধরে নিয়মিত আমল চলছে।`;
  } else if (currentStreak >= 1) {
    statusMessageBn = `আলহামদুলিল্লাহ! ${toBengaliDigits(currentStreak)} দিনের আমলের ধারাবাহিকতা বজায় আছে।`;
  }

  return {
    currentStreak,
    longestStreak,
    fullPrayerStreak,
    todayCompletedCount,
    totalActiveDays: activeKeySet.size,
    statusMessageBn,
  };
}
