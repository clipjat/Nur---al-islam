const BENGALI_DIGITS = ['০', '১', '২', '৩', '৪', '৫', '৬', '৭', '৮', '৯'];
const ARABIC_DIGITS = ['٠', '١', '٢', '٣', '٤', '٥', '٦', '٧', '٨', '٩'];

export function toBengaliDigits(input: string | number): string {
  return String(input).replace(/\d/g, (d) => BENGALI_DIGITS[Number(d)] ?? d);
}

export function toArabicDigits(input: string | number): string {
  return String(input).replace(/\d/g, (d) => ARABIC_DIGITS[Number(d)] ?? d);
}

const BN_MONTHS = [
  'জানুয়ারি',
  'ফেব্রুয়ারি',
  'মার্চ',
  'এপ্রিল',
  'মে',
  'জুন',
  'জুলাই',
  'আগস্ট',
  'সেপ্টেম্বর',
  'অক্টোবর',
  'নভেম্বর',
  'ডিসেম্বর',
];

const BN_WEEKDAYS = [
  'রবিবার',
  'সোমবার',
  'মঙ্গলবার',
  'বুধবার',
  'বৃহস্পতিবার',
  'শুক্রবার',
  'শনিবার',
];

const AR_WEEKDAYS_BN = [
  'ইয়াওমুল আহাদ',
  'ইয়াওমুল ইসনাইন',
  'ইয়াওমুস সুলাসা',
  'ইয়াওমুল আরবাআ',
  'ইয়াওমুল খামীস',
  'ইয়াওমুল জুমুআহ',
  'ইয়াওমুস সাবত',
];

const BANGLA_MONTHS = [
  'বৈশাখ',
  'জ্যৈষ্ঠ',
  'আষাঢ়',
  'শ্রাবণ',
  'ভাদ্র',
  'আশ্বিন',
  'কার্তিক',
  'অগ্রহায়ণ',
  'পৌষ',
  'মাঘ',
  'ফাল্গুন',
  'চৈত্র',
];

const BANGLA_SEASONS = [
  'গ্রীষ্মকাল',
  'গ্রীষ্মকাল',
  'বর্ষাকাল',
  'বর্ষাকাল',
  'শরৎকাল',
  'শরৎকাল',
  'হেমন্তকাল',
  'হেমন্তকাল',
  'শীতকাল',
  'শীতকাল',
  'বসন্তকাল',
  'বসন্তকাল',
];

const HIJRI_MONTHS_BN = [
  'মহররম',
  'সফর',
  'রবিউল আউয়াল',
  'রবিউস সানি',
  'জুমাদাল উলা',
  'জুমাদাস সানি',
  'রজব',
  'শাবান',
  'রমজান',
  'শাওয়াল',
  'জিলকদ',
  'জিলহজ',
];

export function getDatePartsInTimeZone(
  date: Date,
  timeZone?: string
): {year: number; month: number; day: number; hour: number; minute: number; weekday: number} {
  try {
    const parts = new Intl.DateTimeFormat('en-US', {
      timeZone: timeZone || undefined,
      year: 'numeric',
      month: 'numeric',
      day: 'numeric',
      hour: 'numeric',
      minute: 'numeric',
      weekday: 'short',
      hour12: false,
    }).formatToParts(date);

    const getNum = (type: string, fallback: number) => {
      const val = parts.find((p) => p.type === type)?.value;
      const parsed = val ? Number(val) : NaN;
      return Number.isNaN(parsed) ? fallback : parsed;
    };

    const wdStr = parts.find((p) => p.type === 'weekday')?.value || 'Sun';
    const wdMap: Record<string, number> = {
      Sun: 0,
      Mon: 1,
      Tue: 2,
      Wed: 3,
      Thu: 4,
      Fri: 5,
      Sat: 6,
    };

    const rawHour = getNum('hour', date.getHours());
    return {
      year: getNum('year', date.getFullYear()),
      month: getNum('month', date.getMonth() + 1),
      day: getNum('day', date.getDate()),
      hour: rawHour === 24 ? 0 : rawHour,
      minute: getNum('minute', date.getMinutes()),
      weekday: wdMap[wdStr] ?? date.getDay(),
    };
  } catch {
    return {
      year: date.getFullYear(),
      month: date.getMonth() + 1,
      day: date.getDate(),
      hour: date.getHours(),
      minute: date.getMinutes(),
      weekday: date.getDay(),
    };
  }
}

export function buildDateInTimeZone(
  refDate: Date,
  hour: number,
  minute: number,
  timeZone?: string
): Date {
  const {year, month, day} = getDatePartsInTimeZone(refDate, timeZone);
  const targetAsUtcMs = Date.UTC(year, month - 1, day, hour, minute, 0, 0);
  if (!timeZone) {
    return new Date(year, month - 1, day, hour, minute, 0, 0);
  }
  const adjustOnce = (candidateMs: number): number => {
    const p = getDatePartsInTimeZone(new Date(candidateMs), timeZone);
    const actualAsUtcMs = Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute, 0, 0);
    return targetAsUtcMs - (actualAsUtcMs - candidateMs);
  };
  const pass1 = adjustOnce(targetAsUtcMs);
  const pass2 = adjustOnce(pass1);
  return new Date(pass2);
}

export function formatBengaliTime(date: Date, use24Hour = false, timeZone?: string): string {
  const {hour: hours24, minute: minutes} = getDatePartsInTimeZone(date, timeZone);
  const mm = toBengaliDigits(String(minutes).padStart(2, '0'));

  if (use24Hour) {
    const hh = toBengaliDigits(String(hours24).padStart(2, '0'));
    return `${hh}:${mm}`;
  }

  const period =
    hours24 < 5
      ? 'রাত'
      : hours24 < 12
        ? 'সকাল'
        : hours24 < 15
          ? 'দুপুর'
          : hours24 < 18
            ? 'বিকাল'
            : hours24 < 20
              ? 'সন্ধ্যা'
              : 'রাত';

  const hours12 = hours24 % 12 === 0 ? 12 : hours24 % 12;
  const hh = toBengaliDigits(String(hours12).padStart(2, '0'));
  return `${hh}:${mm} (${period})`;
}

export function formatShortTimeBn(date: Date, use24Hour = false, timeZone?: string): string {
  const {hour: hours24, minute: minutes} = getDatePartsInTimeZone(date, timeZone);
  const mm = toBengaliDigits(String(minutes).padStart(2, '0'));

  if (use24Hour) {
    const hh = toBengaliDigits(String(hours24).padStart(2, '0'));
    return `${hh}:${mm}`;
  }
  const hours12 = hours24 % 12 === 0 ? 12 : hours24 % 12;
  const hh = toBengaliDigits(String(hours12).padStart(2, '0'));
  const suffix = hours24 >= 12 ? 'PM' : 'AM';
  return `${hh}:${mm} ${suffix}`;
}

export function formatCountdownBn(ms: number): string {
  const safeMs = Math.max(0, ms);
  const totalSec = Math.floor(safeMs / 1000);
  const hours = Math.floor(totalSec / 3600);
  const minutes = Math.floor((totalSec % 3600) / 60);
  const seconds = totalSec % 60;

  if (hours > 0) {
    return `${toBengaliDigits(hours)} ঘণ্টা ${toBengaliDigits(minutes)} মিনিট ${toBengaliDigits(seconds)} সেকেন্ড`;
  }
  if (minutes > 0) {
    return `${toBengaliDigits(minutes)} মিনিট ${toBengaliDigits(seconds)} সেকেন্ড`;
  }
  return `${toBengaliDigits(seconds)} সেকেন্ড`;
}

export function formatGregorianDateBn(date: Date, timeZone?: string): string {
  const {year, month, day, weekday} = getDatePartsInTimeZone(date, timeZone);
  return `${BN_WEEKDAYS[weekday]}, ${toBengaliDigits(day)} ${BN_MONTHS[month - 1]} ${toBengaliDigits(year)}`;
}

export function formatShortGregorianBn(date: Date, timeZone?: string): string {
  const {month, day} = getDatePartsInTimeZone(date, timeZone);
  return `${BN_MONTHS[month - 1]} ${toBengaliDigits(day)}`;
}

// Accurate Bangla calendar (Revised Bangladesh Bangla Academy system, DST-safe UTC math)
export function getBengaliCalendarDate(
  date: Date,
  timeZone?: string
): {
  day: number;
  month: string;
  year: number;
  season: string;
  weekday: string;
  formatted: string;
} {
  const {year: gYear, month: gMonth, day: gDay, weekday: wdIdx} = getDatePartsInTimeZone(
    date,
    timeZone
  );

  const isLeap = (y: number) => (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0;

  const currentUtcMs = Date.UTC(gYear, gMonth - 1, gDay);
  const boishakhCurrentYearMs = Date.UTC(gYear, 3, 14); // April 14

  let banglaYear = gYear - 593;
  let refGregorianYear = gYear;
  let refUtcMs = boishakhCurrentYearMs;

  if (currentUtcMs < boishakhCurrentYearMs) {
    banglaYear = gYear - 594;
    refGregorianYear = gYear - 1;
    refUtcMs = Date.UTC(gYear - 1, 3, 14);
  }

  const diffDays = Math.round((currentUtcMs - refUtcMs) / (1000 * 60 * 60 * 24));

  const leapYearForFalgun = isLeap(refGregorianYear + 1);
  const monthLengths = [
    31, // Boishakh
    31, // Joishtho
    31, // Asharh
    31, // Srabon
    31, // Bhadro
    31, // Ashwin
    30, // Kartik
    30, // Agrohayon
    30, // Poush
    30, // Magh
    leapYearForFalgun ? 30 : 29, // Falgun
    30, // Chaitra
  ];

  let remaining = diffDays;
  let monthIdx = 0;
  for (let i = 0; i < monthLengths.length; i++) {
    if (remaining < monthLengths[i]) {
      monthIdx = i;
      break;
    }
    remaining -= monthLengths[i];
  }

  const day = remaining + 1;
  const month = BANGLA_MONTHS[monthIdx];
  const season = BANGLA_SEASONS[monthIdx];
  const weekday = BN_WEEKDAYS[wdIdx];

  return {
    day,
    month,
    year: banglaYear,
    season,
    weekday,
    formatted: `${weekday}, ${toBengaliDigits(day)} ${month} ${toBengaliDigits(banglaYear)} বঙ্গাব্দ · ${season}`,
  };
}

export const HIJRI_OFFSET_STORAGE_KEY = 'noor_hijri_day_offset_v1';
export const HIJRI_OFFSET_UPDATED_EVENT = 'noor:hijri-offset-updated';

export function loadHijriDayOffset(): number {
  if (typeof window === 'undefined') return 0;
  try {
    const raw = Number(localStorage.getItem(HIJRI_OFFSET_STORAGE_KEY) || 0);
    if (!Number.isFinite(raw)) return 0;
    return Math.max(-2, Math.min(2, Math.round(raw)));
  } catch {
    return 0;
  }
}

export function saveHijriDayOffset(offset: number): number {
  const clamped = Math.max(-2, Math.min(2, Math.round(offset)));
  if (typeof window !== 'undefined') {
    try {
      localStorage.setItem(HIJRI_OFFSET_STORAGE_KEY, String(clamped));
      window.dispatchEvent(new CustomEvent(HIJRI_OFFSET_UPDATED_EVENT, {detail: clamped}));
    } catch {
      // ignore storage errors
    }
  }
  return clamped;
}

// Hijri date using Intl Islamic Umm al-Qura calendar with fallback arithmetic
export function getHijriDateBn(
  date: Date,
  timeZone?: string,
  dayOffset = 0
): {
  day: number;
  monthIndex: number;
  monthName: string;
  year: number;
  arabicWeekday: string;
  formatted: string;
} {
  const {year: gYear, month: gMonth, day: gDay, weekday: wdIdx} = getDatePartsInTimeZone(
    date,
    timeZone
  );
  const arabicWeekday = AR_WEEKDAYS_BN[wdIdx];
  const safeOffset = Number.isFinite(dayOffset) ? Math.max(-2, Math.min(2, Math.round(dayOffset))) : 0;
  // Construct UTC noon for the city's calendar date (+ optional moon-sighting day offset)
  const safeDate = new Date(Date.UTC(gYear, gMonth - 1, gDay + safeOffset, 12, 0, 0));

  try {
    const parts = new Intl.DateTimeFormat('en-u-ca-islamic-umalqura', {
      timeZone: 'UTC',
      day: 'numeric',
      month: 'numeric',
      year: 'numeric',
    }).formatToParts(safeDate);

    const dayVal = Number(parts.find((p) => p.type === 'day')?.value || 1);
    const monthVal = Number(parts.find((p) => p.type === 'month')?.value || 1);
    const yearVal = Number((parts.find((p) => p.type === 'year')?.value || '1448').replace(/\D/g, ''));

    if (dayVal > 0 && monthVal >= 1 && monthVal <= 12 && yearVal > 1400) {
      const monthName = HIJRI_MONTHS_BN[monthVal - 1];
      return {
        day: dayVal,
        monthIndex: monthVal - 1,
        monthName,
        year: yearVal,
        arabicWeekday,
        formatted: `${toBengaliDigits(dayVal)} ${monthName} ${toBengaliDigits(yearVal)} হি. · ${arabicWeekday}`,
      };
    }
  } catch {
    // Fallback Kuwaiti algorithm
  }

  const jd = Math.floor(safeDate.getTime() / 86400000) + 2440588;
  const l = jd - 1948440 + 10632;
  const n = Math.floor((l - 1) / 10631);
  const l2 = l - 10631 * n + 354;
  const j =
    Math.floor((10985 - l2) / 5316) * Math.floor((50 * l2) / 17719) +
    Math.floor(l2 / 5670) * Math.floor((43 * l2) / 15238);
  const l3 =
    l2 -
    Math.floor((30 - j) / 15) * Math.floor((17719 * j) / 50) -
    Math.floor(j / 16) * Math.floor((15238 * j) / 43) +
    29;
  const monthVal = Math.floor((24 * l3) / 709);
  const dayVal = l3 - Math.floor((709 * monthVal) / 24);
  const yearVal = 30 * n + j - 30;
  const safeMonthIdx = Math.max(0, Math.min(11, monthVal - 1));
  const monthName = HIJRI_MONTHS_BN[safeMonthIdx];

  return {
    day: dayVal,
    monthIndex: safeMonthIdx,
    monthName,
    year: yearVal,
    arabicWeekday,
    formatted: `${toBengaliDigits(dayVal)} ${monthName} ${toBengaliDigits(yearVal)} হি. · ${arabicWeekday}`,
  };
}
