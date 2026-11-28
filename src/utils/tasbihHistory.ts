import {TasbihDayLog} from '../types/islamic';
import {getDatePartsInTimeZone, toBengaliDigits} from './bengali';

const TASBIH_HISTORY_KEY = 'noor_tasbih_daily_history';
export const TASBIH_HISTORY_EVENT = 'noor-tasbih-history-updated';

const BN_MONTHS_SHORT = [
  'জানু',
  'ফেব্রু',
  'মার্চ',
  'এপ্রিল',
  'মে',
  'জুন',
  'জুলাই',
  'আগস্ট',
  'সেপ্টে',
  'অক্টো',
  'নভে',
  'ডিসে',
];

const BN_WEEKDAYS_SHORT = ['রবি', 'সোম', 'মঙ্গল', 'বুধ', 'বৃহ', 'শুক্র', 'শনি'];

export function getTasbihDateKey(date: Date = new Date(), timeZone?: string): string {
  const {year, month, day} = getDatePartsInTimeZone(date, timeZone);
  const mm = String(month).padStart(2, '0');
  const dd = String(day).padStart(2, '0');
  return `${year}-${mm}-${dd}`;
}

function shiftDateKey(dateKey: string, deltaDays: number): string {
  const [y, m, d] = dateKey.split('-').map(Number);
  const dt = new Date(Date.UTC(y, (m || 1) - 1, (d || 1) + deltaDays));
  const yy = dt.getUTCFullYear();
  const mm = String(dt.getUTCMonth() + 1).padStart(2, '0');
  const dd = String(dt.getUTCDate()).padStart(2, '0');
  return `${yy}-${mm}-${dd}`;
}

export function formatTasbihDateLabelBn(dateKey: string, todayKey: string): string {
  if (dateKey === todayKey) {
    const [, m, d] = dateKey.split('-').map(Number);
    return `আজ · ${toBengaliDigits(d)} ${BN_MONTHS_SHORT[(m || 1) - 1]}`;
  }
  const yesterdayKey = shiftDateKey(todayKey, -1);
  if (dateKey === yesterdayKey) {
    const [, m, d] = dateKey.split('-').map(Number);
    return `গতকাল · ${toBengaliDigits(d)} ${BN_MONTHS_SHORT[(m || 1) - 1]}`;
  }
  const [y, m, d] = dateKey.split('-').map(Number);
  const dt = new Date(Date.UTC(y, (m || 1) - 1, d || 1));
  const wd = BN_WEEKDAYS_SHORT[dt.getUTCDay()] || '';
  return `${wd}, ${toBengaliDigits(d)} ${BN_MONTHS_SHORT[(m || 1) - 1]}`;
}

export function formatTasbihShortDayBn(dateKey: string): string {
  const [y, m, d] = dateKey.split('-').map(Number);
  const dt = new Date(Date.UTC(y, (m || 1) - 1, d || 1));
  return BN_WEEKDAYS_SHORT[dt.getUTCDay()] || toBengaliDigits(d);
}

export function loadTasbihHistory(): Record<string, TasbihDayLog> {
  try {
    const raw = localStorage.getItem(TASBIH_HISTORY_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return {};
    return parsed as Record<string, TasbihDayLog>;
  } catch {
    return {};
  }
}

function saveTasbihHistory(history: Record<string, TasbihDayLog>): void {
  try {
    // Keep up to 90 most recent days to keep localStorage lean
    const keys = Object.keys(history).sort().reverse().slice(0, 90);
    const trimmed: Record<string, TasbihDayLog> = {};
    for (const k of keys) {
      trimmed[k] = history[k];
    }
    localStorage.setItem(TASBIH_HISTORY_KEY, JSON.stringify(trimmed));
    window.dispatchEvent(new CustomEvent(TASBIH_HISTORY_EVENT));
  } catch {
    // ignore storage quota errors
  }
}

export function recordTasbihTap(
  zikrId: string,
  titleBn: string,
  timeZone?: string
): Record<string, TasbihDayLog> {
  const dateKey = getTasbihDateKey(new Date(), timeZone);
  const history = loadTasbihHistory();
  const existing = history[dateKey] || {
    dateKey,
    totalCount: 0,
    byZikr: {},
    updatedAt: Date.now(),
  };

  const prevZikr = existing.byZikr[zikrId] || {titleBn, count: 0};
  const nextHistory: Record<string, TasbihDayLog> = {
    ...history,
    [dateKey]: {
      dateKey,
      totalCount: existing.totalCount + 1,
      byZikr: {
        ...existing.byZikr,
        [zikrId]: {
          titleBn,
          count: prevZikr.count + 1,
        },
      },
      updatedAt: Date.now(),
    },
  };

  saveTasbihHistory(nextHistory);
  return nextHistory;
}

export function clearTasbihHistory(): Record<string, TasbihDayLog> {
  try {
    localStorage.removeItem(TASBIH_HISTORY_KEY);
    window.dispatchEvent(new CustomEvent(TASBIH_HISTORY_EVENT));
  } catch {
    // ignore
  }
  return {};
}

export interface TasbihSummaryStats {
  todayKey: string;
  todayTotal: number;
  todayTopZikrs: {id: string; titleBn: string; count: number}[];
  last7DaysTotal: number;
  last7DaysSeries: {dateKey: string; shortDay: string; count: number; isToday: boolean}[];
  streakDays: number;
  recentLogs: TasbihDayLog[];
}

export function getTasbihSummaryStats(
  history: Record<string, TasbihDayLog>,
  timeZone?: string
): TasbihSummaryStats {
  const todayKey = getTasbihDateKey(new Date(), timeZone);
  const todayLog = history[todayKey];
  const todayTotal = todayLog?.totalCount || 0;

  const todayTopZikrs = todayLog
    ? Object.entries(todayLog.byZikr)
        .map(([id, entry]) => ({id, titleBn: entry.titleBn, count: entry.count}))
        .filter((x) => x.count > 0)
        .sort((a, b) => b.count - a.count)
    : [];

  const last7DaysSeries: {
    dateKey: string;
    shortDay: string;
    count: number;
    isToday: boolean;
  }[] = [];
  let last7DaysTotal = 0;

  for (let offset = -6; offset <= 0; offset++) {
    const dk = shiftDateKey(todayKey, offset);
    const cnt = history[dk]?.totalCount || 0;
    last7DaysTotal += cnt;
    last7DaysSeries.push({
      dateKey: dk,
      shortDay: offset === 0 ? 'আজ' : formatTasbihShortDayBn(dk),
      count: cnt,
      isToday: offset === 0,
    });
  }

  // Calculate consecutive streak ending today (or yesterday if today not started yet)
  let streakDays = 0;
  const startOffset = todayTotal > 0 ? 0 : -1;
  for (let offset = startOffset; offset >= -90; offset--) {
    const dk = shiftDateKey(todayKey, offset);
    if ((history[dk]?.totalCount || 0) > 0) {
      streakDays += 1;
    } else {
      break;
    }
  }

  const recentLogs = Object.values(history)
    .filter((entry) => entry && entry.totalCount > 0)
    .sort((a, b) => b.dateKey.localeCompare(a.dateKey))
    .slice(0, 14);

  return {
    todayKey,
    todayTotal,
    todayTopZikrs,
    last7DaysTotal,
    last7DaysSeries,
    streakDays,
    recentLogs,
  };
}
