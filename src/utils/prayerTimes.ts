import {
  CalculationMethod,
  CalculationParameters,
  Coordinates,
  Madhab,
  Prayer,
  PrayerTimes,
  Qibla,
  SunnahTimes,
} from 'adhan';
import {
  CalculationMethodKey,
  CityLocation,
  ComputedPrayerSchedule,
  LiveMakruhStatus,
  MakruhWindowInfo,
  MazhabType,
  PrayerTimeItem,
} from '../types/islamic';
import {
  formatShortTimeBn,
  getDatePartsInTimeZone,
  getHijriDateBn,
  toBengaliDigits,
} from './bengali';

export const PRESET_CITIES: CityLocation[] = [
  {id: 'dhaka', nameBn: 'ঢাকা', nameEn: 'Dhaka', lat: 23.8103, lng: 90.4125, country: 'বাংলাদেশ', timeZone: 'Asia/Dhaka'},
  {id: 'chattogram', nameBn: 'চট্টগ্রাম', nameEn: 'Chattogram', lat: 22.3569, lng: 91.7832, country: 'বাংলাদেশ', timeZone: 'Asia/Dhaka'},
  {id: 'sylhet', nameBn: 'সিলেট', nameEn: 'Sylhet', lat: 24.8949, lng: 91.8687, country: 'বাংলাদেশ', timeZone: 'Asia/Dhaka'},
  {id: 'rajshahi', nameBn: 'রাজশাহী', nameEn: 'Rajshahi', lat: 24.3745, lng: 88.6042, country: 'বাংলাদেশ', timeZone: 'Asia/Dhaka'},
  {id: 'khulna', nameBn: 'খুলনা', nameEn: 'Khulna', lat: 22.8456, lng: 89.5403, country: 'বাংলাদেশ', timeZone: 'Asia/Dhaka'},
  {id: 'barishal', nameBn: 'বরিশাল', nameEn: 'Barishal', lat: 22.701, lng: 90.3535, country: 'বাংলাদেশ', timeZone: 'Asia/Dhaka'},
  {id: 'rangpur', nameBn: 'রংপুর', nameEn: 'Rangpur', lat: 25.7439, lng: 89.2752, country: 'বাংলাদেশ', timeZone: 'Asia/Dhaka'},
  {id: 'mymensingh', nameBn: 'ময়মনসিংহ', nameEn: 'Mymensingh', lat: 24.7471, lng: 90.4203, country: 'বাংলাদেশ', timeZone: 'Asia/Dhaka'},
  {id: 'cumilla', nameBn: 'কুমিল্লা', nameEn: 'Cumilla', lat: 23.4607, lng: 91.1809, country: 'বাংলাদেশ', timeZone: 'Asia/Dhaka'},
  {id: 'coxsbazar', nameBn: 'কক্সবাজার', nameEn: "Cox's Bazar", lat: 21.4272, lng: 92.0058, country: 'বাংলাদেশ', timeZone: 'Asia/Dhaka'},
  {id: 'bogura', nameBn: 'বগুড়া', nameEn: 'Bogura', lat: 24.8481, lng: 89.373, country: 'বাংলাদেশ', timeZone: 'Asia/Dhaka'},
  {id: 'jashore', nameBn: 'যশোর', nameEn: 'Jashore', lat: 23.1634, lng: 89.2182, country: 'বাংলাদেশ', timeZone: 'Asia/Dhaka'},
  {id: 'makkah', nameBn: 'মক্কা আল-মুকাররামাহ', nameEn: 'Makkah', lat: 21.4225, lng: 39.8262, country: 'সৌদি আরব', timeZone: 'Asia/Riyadh'},
  {id: 'madinah', nameBn: 'মদীনা আল-মুনাওয়ারাহ', nameEn: 'Madinah', lat: 24.4672, lng: 39.6112, country: 'সৌদি আরব', timeZone: 'Asia/Riyadh'},
  {id: 'london', nameBn: 'লন্ডন', nameEn: 'London', lat: 51.5072, lng: -0.1276, country: 'যুক্তরাজ্য', timeZone: 'Europe/London'},
];

export const CALCULATION_METHODS: {key: CalculationMethodKey; labelBn: string}[] = [
  {key: 'Karachi', labelBn: 'ইসলামিক ফাউন্ডেশন / করাচি (বাংলাদেশ)'},
  {key: 'MuslimWorldLeague', labelBn: 'মুসলিম ওয়ার্ল্ড লীগ (MWL)'},
  {key: 'UmmAlQura', labelBn: 'উম্মুল কুরা (মক্কা)'},
  {key: 'Egyptian', labelBn: 'মিশরীয় জেনারেল অথরিটি'},
  {key: 'Dubai', labelBn: 'দুবাই স্ট্যান্ডার্ড'},
  {key: 'NorthAmerica', labelBn: 'আইএসএনএ (উত্তর আমেরিকা)'},
];

function getAdhanParams(methodKey: CalculationMethodKey, mazhab: MazhabType): CalculationParameters {
  let params: CalculationParameters;
  switch (methodKey) {
    case 'MuslimWorldLeague':
      params = CalculationMethod.MuslimWorldLeague();
      break;
    case 'UmmAlQura':
      params = CalculationMethod.UmmAlQura();
      break;
    case 'Egyptian':
      params = CalculationMethod.Egyptian();
      break;
    case 'Dubai':
      params = CalculationMethod.Dubai();
      break;
    case 'NorthAmerica':
      params = CalculationMethod.NorthAmerica();
      break;
    case 'Karachi':
    default:
      params = CalculationMethod.Karachi();
      break;
  }
  params.madhab = mazhab === 'hanafi' ? Madhab.Hanafi : Madhab.Shafi;
  return params;
}

export const KAABA_LAT = 21.422487;
export const KAABA_LNG = 39.826206;

export function calculateDistanceKm(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLng = ((lng2 - lng1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLng / 2) *
      Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

export function calculatePrayerSchedule(
  city: CityLocation,
  now: Date,
  mazhab: MazhabType,
  methodKey: CalculationMethodKey,
  use24Hour = false
): ComputedPrayerSchedule {
  const coords = new Coordinates(city.lat, city.lng);
  const params = getAdhanParams(methodKey, mazhab);
  const tz = city.timeZone;

  // Use the selected city's current calendar date (so Dhaka prayer times match Dhaka's date even if viewer is in another timezone)
  const {year, month, day, weekday} = getDatePartsInTimeZone(now, tz);
  const cityTodayDate = new Date(year, month - 1, day);
  const pt = new PrayerTimes(coords, cityTodayDate, params);
  const sunnah = new SunnahTimes(pt);

  const tomorrowDate = new Date(year, month - 1, day + 1);
  const tomorrowPt = new PrayerTimes(coords, tomorrowDate, params);

  const yesterdayDate = new Date(year, month - 1, day - 1);
  const yesterdayPt = new PrayerTimes(coords, yesterdayDate, params);
  const yesterdaySunnah = new SunnahTimes(yesterdayPt);

  const ishraq = new Date(pt.sunrise.getTime() + 15 * 60 * 1000);
  const sehriEnd = new Date(pt.fajr.getTime() - 2 * 60 * 1000);

  const prayers: PrayerTimeItem[] = [
    {
      id: 'fajr',
      nameBn: 'ফজর',
      nameAr: 'الفجر',
      time: pt.fajr,
      formattedTime: formatShortTimeBn(pt.fajr, use24Hour, tz),
      isPrayer: true,
    },
    {
      id: 'sunrise',
      nameBn: 'সূর্যোদয়',
      nameAr: 'الشروق',
      time: pt.sunrise,
      formattedTime: formatShortTimeBn(pt.sunrise, use24Hour, tz),
      isPrayer: false,
    },
    {
      id: 'dhuhr',
      nameBn: 'যোহর',
      nameAr: 'الظهر',
      time: pt.dhuhr,
      formattedTime: formatShortTimeBn(pt.dhuhr, use24Hour, tz),
      isPrayer: true,
    },
    {
      id: 'asr',
      nameBn: 'আসর',
      nameAr: 'العصر',
      time: pt.asr,
      formattedTime: formatShortTimeBn(pt.asr, use24Hour, tz),
      isPrayer: true,
    },
    {
      id: 'maghrib',
      nameBn: 'মাগরিব',
      nameAr: 'المغرب',
      time: pt.maghrib,
      formattedTime: formatShortTimeBn(pt.maghrib, use24Hour, tz),
      isPrayer: true,
    },
    {
      id: 'isha',
      nameBn: 'ইশা',
      nameAr: 'العشاء',
      time: pt.isha,
      formattedTime: formatShortTimeBn(pt.isha, use24Hour, tz),
      isPrayer: true,
    },
  ];

  const current = pt.currentPrayer(now);
  let currentPrayerId: ComputedPrayerSchedule['currentPrayerId'] = 'isha';
  let currentPrayerNameBn = 'ইশা';
  let nextPrayerNameBn = 'ফজর';
  let nextPrayerTime = tomorrowPt.fajr;
  let windowStart = pt.isha;
  let windowEnd = tomorrowPt.fajr;

  if (now < pt.fajr) {
    currentPrayerId = 'tahajjud';
    currentPrayerNameBn = 'তাহাজ্জুদ ও ইশা';
    nextPrayerNameBn = 'ফজর';
    nextPrayerTime = pt.fajr;
    windowStart = yesterdayPt.isha;
    windowEnd = pt.fajr;
  } else if (current === Prayer.Fajr) {
    currentPrayerId = 'fajr';
    currentPrayerNameBn = 'ফজর';
    nextPrayerNameBn = 'সূর্যোদয়';
    nextPrayerTime = pt.sunrise;
    windowStart = pt.fajr;
    windowEnd = pt.sunrise;
  } else if (current === Prayer.Sunrise) {
    currentPrayerId = 'sunrise';
    currentPrayerNameBn = 'ইশরাক ও চাশত';
    nextPrayerNameBn = 'যোহর';
    nextPrayerTime = pt.dhuhr;
    windowStart = pt.sunrise;
    windowEnd = pt.dhuhr;
  } else if (current === Prayer.Dhuhr) {
    currentPrayerId = 'dhuhr';
    currentPrayerNameBn = weekday === 5 ? "যোহর / জুমু'আ" : 'যোহর';
    nextPrayerNameBn = 'আসর';
    nextPrayerTime = pt.asr;
    windowStart = pt.dhuhr;
    windowEnd = pt.asr;
  } else if (current === Prayer.Asr) {
    currentPrayerId = 'asr';
    currentPrayerNameBn = 'আসর';
    nextPrayerNameBn = 'মাগরিব';
    nextPrayerTime = pt.maghrib;
    windowStart = pt.asr;
    windowEnd = pt.maghrib;
  } else if (current === Prayer.Maghrib) {
    currentPrayerId = 'maghrib';
    currentPrayerNameBn = 'মাগরিব';
    nextPrayerNameBn = 'ইশা';
    nextPrayerTime = pt.isha;
    windowStart = pt.maghrib;
    windowEnd = pt.isha;
  } else {
    currentPrayerId = 'isha';
    currentPrayerNameBn = 'ইশা';
    nextPrayerNameBn = 'ফজর';
    nextPrayerTime = tomorrowPt.fajr;
    windowStart = pt.isha;
    windowEnd = tomorrowPt.fajr;
  }

  const totalWindow = Math.max(1, windowEnd.getTime() - windowStart.getTime());
  const elapsed = Math.max(0, now.getTime() - windowStart.getTime());
  const arcProgress = Math.min(1, Math.max(0, elapsed / totalWindow));
  const remainingMs = Math.max(0, nextPrayerTime.getTime() - now.getTime());

  const tahajjudEnd = now < pt.fajr ? yesterdaySunnah.lastThirdOfTheNight : sunnah.lastThirdOfTheNight;

  return {
    date: now,
    prayers,
    fajr: pt.fajr,
    sunrise: pt.sunrise,
    dhuhr: pt.dhuhr,
    asr: pt.asr,
    maghrib: pt.maghrib,
    isha: pt.isha,
    tahajjudEnd,
    midnight: sunnah.middleOfTheNight,
    ishraq,
    sehriEnd,
    iftar: pt.maghrib,
    currentPrayerId,
    currentPrayerNameBn,
    nextPrayerNameBn,
    nextPrayerTime,
    remainingMs,
    arcProgress,
    qiblaBearing: Qibla(coords),
    distanceToKaabaKm: Math.round(calculateDistanceKm(city.lat, city.lng, KAABA_LAT, KAABA_LNG)),
  };
}

export interface DayPrayerRow {
  key: string;
  dateLabelBn: string;
  fajr: Date;
  sunrise: Date;
  dhuhr: Date;
  asr: Date;
  maghrib: Date;
  isha: Date;
}

export function getNextSevenDaysSchedule(
  city: CityLocation,
  now: Date,
  mazhab: MazhabType,
  methodKey: CalculationMethodKey
): DayPrayerRow[] {
  const coords = new Coordinates(city.lat, city.lng);
  const params = getAdhanParams(methodKey, mazhab);
  const {year, month, day} = getDatePartsInTimeZone(now, city.timeZone);

  return Array.from({length: 7}, (_, idx) => {
    const utcDay = new Date(Date.UTC(year, month - 1, day + idx));
    const y = utcDay.getUTCFullYear();
    const m = utcDay.getUTCMonth() + 1;
    const d = utcDay.getUTCDate();
    const pt = new PrayerTimes(coords, new Date(y, m - 1, d), params);
    return {
      key: `${y}-${m}-${d}`,
      dateLabelBn: `${toBengaliDigits(d)}/${toBengaliDigits(m)}`,
      fajr: pt.fajr,
      sunrise: pt.sunrise,
      dhuhr: pt.dhuhr,
      asr: pt.asr,
      maghrib: pt.maghrib,
      isha: pt.isha,
    };
  });
}

const BN_SHORT_MONTHS = [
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

export interface RamadanDayRow {
  ramadanDay: number;
  ashra: 'রহমত' | 'মাগফিরাত' | 'নাজাত';
  date: Date;
  gregorianKey: string;
  dateLabelBn: string;
  sehriEnd: string;
  fajr: string;
  iftar: string;
  isToday?: boolean;
}

export interface RamadanScheduleResult {
  hijriYear: number;
  isCurrentlyRamadan: boolean;
  currentRamadanDay: number | null;
  daysUntilRamadan: number;
  ramadanStartDateLabelBn: string;
  rows: RamadanDayRow[];
}

export interface RamadanStatusSummary {
  hijriYear: number;
  isCurrentlyRamadan: boolean;
  currentRamadanDay: number | null;
  daysUntilRamadan: number;
  expectedStartDateLabelBn: string;
}

function resolveRamadanWindow(
  now: Date,
  timeZone?: string,
  hijriDayOffset = 0
): {
  todayParts: ReturnType<typeof getDatePartsInTimeZone>;
  todayKey: string;
  todayUtcNoonMs: number;
  todayHijri: ReturnType<typeof getHijriDateBn>;
  ramadanStartUtcMs: number;
  hijriYear: number;
  isCurrentlyRamadan: boolean;
  currentRamadanDay: number | null;
  daysUntilRamadan: number;
  ramadanStartDateLabelBn: string;
} {
  const todayParts = getDatePartsInTimeZone(now, timeZone);
  const todayKey = `${todayParts.year}-${String(todayParts.month).padStart(2, '0')}-${String(
    todayParts.day
  ).padStart(2, '0')}`;
  const todayUtcNoonMs = Date.UTC(todayParts.year, todayParts.month - 1, todayParts.day, 12, 0, 0);
  const todayHijri = getHijriDateBn(new Date(todayUtcNoonMs), 'UTC', hijriDayOffset);

  let ramadanStartUtcMs = todayUtcNoonMs;
  if (todayHijri.monthIndex === 8) {
    // Currently in Ramadan: walk backwards to locate 1 Ramadan of this active year
    for (let k = 1; k <= 31; k += 1) {
      const candidateMs = todayUtcNoonMs - k * 86400000;
      const candidateHijri = getHijriDateBn(new Date(candidateMs), 'UTC', hijriDayOffset);
      if (candidateHijri.monthIndex !== 8) {
        ramadanStartUtcMs = todayUtcNoonMs - (k - 1) * 86400000;
        break;
      }
    }
  } else {
    // Otherwise scan forward up to ~13 lunar months to find the next 1 Ramadan
    let found = false;
    for (let k = 0; k <= 385; k += 1) {
      const candidateMs = todayUtcNoonMs + k * 86400000;
      const candidateHijri = getHijriDateBn(new Date(candidateMs), 'UTC', hijriDayOffset);
      if (candidateHijri.monthIndex === 8 && candidateHijri.day === 1) {
        ramadanStartUtcMs = candidateMs;
        found = true;
        break;
      }
    }
    if (!found) {
      for (let k = 0; k <= 385; k += 1) {
        const candidateMs = todayUtcNoonMs + k * 86400000;
        const candidateHijri = getHijriDateBn(new Date(candidateMs), 'UTC', hijriDayOffset);
        if (candidateHijri.monthIndex === 8) {
          ramadanStartUtcMs = candidateMs;
          break;
        }
      }
    }
  }

  const startHijri = getHijriDateBn(new Date(ramadanStartUtcMs), 'UTC', hijriDayOffset);
  const hijriYear = startHijri.year;
  const startUtc = new Date(ramadanStartUtcMs);
  const startYear = startUtc.getUTCFullYear();
  const startMonth = startUtc.getUTCMonth() + 1;
  const startDay = startUtc.getUTCDate();
  const ramadanStartDateLabelBn = `${toBengaliDigits(startDay)} ${
    BN_SHORT_MONTHS[startMonth - 1] || ''
  } ${toBengaliDigits(startYear)}`;

  const isCurrentlyRamadan = todayHijri.monthIndex === 8;
  const diffDays = Math.round((ramadanStartUtcMs - todayUtcNoonMs) / 86400000);
  const currentRamadanDay = isCurrentlyRamadan
    ? Math.min(30, Math.max(1, Math.round((todayUtcNoonMs - ramadanStartUtcMs) / 86400000) + 1))
    : null;
  const daysUntilRamadan = isCurrentlyRamadan ? 0 : Math.max(1, diffDays);

  return {
    todayParts,
    todayKey,
    todayUtcNoonMs,
    todayHijri,
    ramadanStartUtcMs,
    hijriYear,
    isCurrentlyRamadan,
    currentRamadanDay,
    daysUntilRamadan,
    ramadanStartDateLabelBn,
  };
}

export function getRamadanStatusSummary(
  now: Date = new Date(),
  timeZone?: string,
  hijriDayOffset = 0
): RamadanStatusSummary {
  const info = resolveRamadanWindow(now, timeZone, hijriDayOffset);
  return {
    hijriYear: info.hijriYear,
    isCurrentlyRamadan: info.isCurrentlyRamadan,
    currentRamadanDay: info.currentRamadanDay,
    daysUntilRamadan: info.daysUntilRamadan,
    expectedStartDateLabelBn: info.ramadanStartDateLabelBn,
  };
}

export function generateDynamicRamadanSchedule(
  city: CityLocation,
  mazhab: MazhabType,
  methodKey: CalculationMethodKey,
  use24Hour = false,
  now: Date = new Date(),
  hijriDayOffset = 0
): RamadanScheduleResult {
  const coords = new Coordinates(city.lat, city.lng);
  const params = getAdhanParams(methodKey, mazhab);
  const tz = city.timeZone;

  const {
    todayKey,
    todayHijri,
    ramadanStartUtcMs,
    hijriYear,
    daysUntilRamadan,
    ramadanStartDateLabelBn,
  } = resolveRamadanWindow(now, tz, hijriDayOffset);

  const rows: RamadanDayRow[] = [];
  let currentRamadanDay: number | null = null;

  for (let i = 0; i < 30; i += 1) {
    const utcDay = new Date(ramadanStartUtcMs + i * 86400000);
    const y = utcDay.getUTCFullYear();
    const m = utcDay.getUTCMonth() + 1;
    const d = utcDay.getUTCDate();
    const localDate = new Date(y, m - 1, d);
    const pt = new PrayerTimes(coords, localDate, params);
    const sehri = new Date(pt.fajr.getTime() - 2 * 60 * 1000);
    const dayNum = i + 1;
    const ashra: RamadanDayRow['ashra'] =
      dayNum <= 10 ? 'রহমত' : dayNum <= 20 ? 'মাগফিরাত' : 'নাজাত';
    const gregorianKey = `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
    const isToday = gregorianKey === todayKey;
    if (isToday) {
      currentRamadanDay = dayNum;
    }

    const dateLabelBn = `${toBengaliDigits(d)} ${BN_SHORT_MONTHS[m - 1] || ''}`;

    rows.push({
      ramadanDay: dayNum,
      ashra,
      date: localDate,
      gregorianKey,
      dateLabelBn,
      sehriEnd: formatShortTimeBn(sehri, use24Hour, tz),
      fajr: formatShortTimeBn(pt.fajr, use24Hour, tz),
      iftar: formatShortTimeBn(pt.maghrib, use24Hour, tz),
      isToday,
    });
  }

  return {
    hijriYear,
    isCurrentlyRamadan: todayHijri.monthIndex === 8 || currentRamadanDay !== null,
    currentRamadanDay,
    daysUntilRamadan,
    ramadanStartDateLabelBn,
    rows,
  };
}

export function generateRamadanSchedule(
  city: CityLocation,
  mazhab: MazhabType,
  methodKey: CalculationMethodKey,
  use24Hour = false,
  now: Date = new Date(),
  hijriDayOffset = 0
): RamadanDayRow[] {
  return generateDynamicRamadanSchedule(
    city,
    mazhab,
    methodKey,
    use24Hour,
    now,
    hijriDayOffset
  ).rows;
}

export function getForbiddenPrayerWindows(
  schedule: ComputedPrayerSchedule
): MakruhWindowInfo[] {
  const sunriseStart = schedule.sunrise;
  const sunriseEnd = new Date(schedule.sunrise.getTime() + 15 * 60000);

  const zawalStart = new Date(schedule.dhuhr.getTime() - 10 * 60000);
  const zawalEnd = schedule.dhuhr;

  const sunsetStart = new Date(schedule.maghrib.getTime() - 15 * 60000);
  const sunsetEnd = schedule.maghrib;

  return [
    {
      id: 'sunrise',
      titleBn: 'সূর্যোদয়ের নিষিদ্ধ ওয়াক্ত',
      start: sunriseStart,
      end: sunriseEnd,
      noteBn:
        'সূর্য সম্পূর্ণ উদিত না হওয়া পর্যন্ত (প্রায় ১৫ মিনিট) সব ধরনের নফল ও কাযা নামাজ পড়া হারাম/নিষিদ্ধ।',
    },
    {
      id: 'zawal',
      titleBn: 'ঠিক দ্বিপ্রহর (যাওয়াল)',
      start: zawalStart,
      end: zawalEnd,
      noteBn:
        'যোহরের ঠিক আগে সূর্য মধ্যাকাশে স্থির থাকা অবস্থায় (~১০ মিনিট) যেকোনো নামাজ পড়া নিষিদ্ধ।',
    },
    {
      id: 'sunset',
      titleBn: 'সূর্যাস্তের পূর্বের মাকরূহ-তাহরীমি ওয়াক্ত',
      start: sunsetStart,
      end: sunsetEnd,
      noteBn:
        'সূর্য হলুদ ও ম্লান হয়ে ডোবার আগমুহূর্তে (মাগরিবের পূর্বের ১৫ মিনিট) নফল বা কাযা নিষিদ্ধ। তবে শুধু ঐ দিনের আসরের ফরজ বাকি থাকলে তা পড়া যাবে।',
    },
  ];
}

export function evaluateLiveMakruhStatus(
  schedule: ComputedPrayerSchedule,
  now: Date
): LiveMakruhStatus {
  const allWindows = getForbiddenPrayerWindows(schedule);
  const nowMs = now.getTime();

  const activeWindow =
    allWindows.find((w) => nowMs >= w.start.getTime() && nowMs < w.end.getTime()) || null;

  const activeRemainingMs = activeWindow
    ? Math.max(0, activeWindow.end.getTime() - nowMs)
    : 0;

  const isAfterFajrMakruh =
    !activeWindow && nowMs >= schedule.fajr.getTime() && nowMs < schedule.sunrise.getTime();

  const sunsetWindowStartMs = schedule.maghrib.getTime() - 15 * 60000;
  const isAfterAsrMakruh =
    !activeWindow && nowMs >= schedule.asr.getTime() && nowMs < sunsetWindowStartMs;

  const nextForbiddenWindow =
    allWindows.find((w) => w.start.getTime() > nowMs) || null;

  const minutesUntilNextForbidden = nextForbiddenWindow
    ? Math.max(1, Math.ceil((nextForbiddenWindow.start.getTime() - nowMs) / 60000))
    : null;

  return {
    activeWindow,
    activeRemainingMs,
    isAfterFajrMakruh,
    isAfterAsrMakruh,
    nextForbiddenWindow,
    minutesUntilNextForbidden,
    allWindows,
  };
}

