import React from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Award,
  Baby,
  BarChart3,
  Bell,
  BellOff,
  BookMarked,
  BookOpen,
  BookOpenCheck,
  Calendar,
  CalendarDays,
  Check,
  Clock,
  Coins,
  Compass,
  Flame,
  GraduationCap,
  HandHeart,
  HeartHandshake,
  HeartPulse,
  HelpCircle,
  History,
  Image as ImageIcon,
  ListChecks,
  Luggage,
  MapPin,
  Milestone,
  Moon,
  NotebookPen,
  RotateCw,
  Scale,
  Search,
  SlidersHorizontal,
  Sparkles,
  Sun,
  SunMedium,
  Sunrise,
  Tent,
  Trophy,
  Users,
} from 'lucide-react';
import {
  AmalDayRecord,
  AppTab,
  AppThemePreset,
  CityLocation,
  ComputedPrayerSchedule,
  DashboardWidgetsConfig,
  JumuahReminderConfig,
  ShareCardPayload,
  TasbihDayLog,
} from '../types/islamic';
import {computeAmalStreak} from '../utils/amalStreak';
import {
  enableJumuahReminderWithPermission,
  getNextJumuahCountdownBn,
  JUMUAH_AMAL_ITEMS,
  loadJumuahChecklistForDate,
  loadJumuahReminderConfig,
  sendTestJumuahReminder,
  toggleJumuahChecklistItem,
} from '../utils/jumuahReminder';
import {formatReminderTimeBn, getDateKeyForTimeZone} from '../utils/dailyAmalReminder';
import {
  getTasbihSummaryStats,
  loadTasbihHistory,
  TASBIH_HISTORY_EVENT,
} from '../utils/tasbihHistory';
import {
  loadQuranResumeState,
  QURAN_RESUME_EVENT,
  QuranResumeState,
} from '../utils/quranResume';
import {LiveCountdownText} from './LiveCountdownText';
import {
  HIJRI_OFFSET_UPDATED_EVENT,
  formatShortTimeBn,
  getBengaliCalendarDate,
  getDatePartsInTimeZone,
  getHijriDateBn,
  loadHijriDayOffset,
  toBengaliDigits,
} from '../utils/bengali';
import {evaluateLiveMakruhStatus, getRamadanStatusSummary} from '../utils/prayerTimes';
import {IslamicCornerFiligree} from './IslamicCornerFiligree';
import {AdBanner} from './AdBanner';
import {AdFreeSupportCard} from './AdFreeSupportCard';
import {DailyHadithCard} from './DailyHadithCard';
import {DuaOfTheDayCard} from './DuaOfTheDayCard';
import {JumuahSpecialCard} from './JumuahSpecialCard';
import {MiniCalendarWidget} from './MiniCalendarWidget';
import {ALL_SURAHS_META} from '../data/allSurahsMeta';
import {ASMA_UL_HUSNA} from '../data/asmaUlHusna';
import {DAILY_DUAS} from '../data/duasAndZikr';
import {MASAIL_COLLECTION} from '../data/seerahAndMasailData';

interface DashboardViewProps {
  now: Date;
  userName: string;
  city: CityLocation;
  schedule: ComputedPrayerSchedule;
  use24Hour: boolean;
  amalRecord: AmalDayRecord;
  amalByDate: Record<string, AmalDayRecord>;
  onToggleAmal: (key: keyof AmalDayRecord) => void;
  widgets: DashboardWidgetsConfig;
  alarmEnabled: boolean;
  waqtAmbienceEnabled?: boolean;
  themePreset?: AppThemePreset;
  onNavigate: (
    tab: AppTab,
    options?: {surahId?: number; ayah?: number; searchQuery?: string}
  ) => void;
  onOpenSettings: () => void;
  onOpenGlobalSearch?: () => void;
  onDetectGps: () => void;
  onShareCard?: (payload: ShareCardPayload) => void;
  isLocating: boolean;
}

const AMAL_ITEMS: {key: keyof AmalDayRecord; labelBn: string}[] = [
  {key: 'fajr', labelBn: 'ফজর নামাজ'},
  {key: 'dhuhr', labelBn: 'যোহর নামাজ'},
  {key: 'asr', labelBn: 'আসর নামাজ'},
  {key: 'maghrib', labelBn: 'মাগরিব নামাজ'},
  {key: 'isha', labelBn: 'ইশা নামাজ'},
  {key: 'quran', labelBn: 'কুরআন তিলাওয়াত'},
  {key: 'zikr', labelBn: 'সকাল-সন্ধ্যার জিকির'},
  {key: 'sadaqah', labelBn: 'সদকা / উত্তম আচরণ'},
];

interface WaqtHeroTheme {
  shellBg: string;
  overlayGradient: string;
  arcStroke: string;
  orbFill: string;
  orbHalo: string;
  barFill: string;
  barGradientClass: string;
  countdownAuraClass: string;
  tipCoreClass: string;
  tipRingClass: string;
  activeSlotClass: string;
  moodLabelBn: string;
}

const PRESET_HERO_WAQT_MAP: Partial<
  Record<AppThemePreset, ComputedPrayerSchedule['currentPrayerId']>
> = {
  'fajr-dawn': 'fajr',
  'dhuhr-day': 'dhuhr',
  'asr-golden': 'asr',
  'maghrib-sunset': 'maghrib',
  'isha-night': 'isha',
};

function getWaqtHeroTheme(prayerId: ComputedPrayerSchedule['currentPrayerId']): WaqtHeroTheme {
  switch (prayerId) {
    case 'fajr':
      return {
        shellBg: 'bg-[#0B2336]',
        overlayGradient: 'from-[#091F33]/95 via-[#133A52]/88 to-[#2C4030]/90',
        arcStroke: '#FCD34D',
        orbFill: '#FDE68A',
        orbHalo: 'rgba(253, 230, 138, 0.36)',
        barFill: 'bg-amber-300',
        barGradientClass: 'bg-gradient-to-r from-sky-300 via-amber-200 to-amber-400',
        countdownAuraClass: 'bg-amber-300/20',
        tipCoreClass: 'bg-amber-100 shadow-[0_0_12px_rgba(253,230,138,0.95)]',
        tipRingClass: 'bg-amber-300/65',
        activeSlotClass: 'bg-amber-400/20 border-amber-300/70 text-white',
        moodLabelBn: 'ভোরের স্নিগ্ধ নীলাভ-সোনালি আভা',
      };
    case 'sunrise':
      return {
        shellBg: 'bg-[#0C2E34]',
        overlayGradient: 'from-[#08242D]/95 via-[#114145]/86 to-[#23472F]/90',
        arcStroke: '#34D399',
        orbFill: '#FDE68A',
        orbHalo: 'rgba(253, 230, 138, 0.34)',
        barFill: 'bg-emerald-300',
        barGradientClass: 'bg-gradient-to-r from-teal-300 via-emerald-300 to-amber-200',
        countdownAuraClass: 'bg-emerald-300/20',
        tipCoreClass: 'bg-emerald-100 shadow-[0_0_12px_rgba(110,231,183,0.95)]',
        tipRingClass: 'bg-emerald-300/65',
        activeSlotClass: 'bg-emerald-400/25 border-emerald-200/70 text-white',
        moodLabelBn: 'প্রভাতের প্রশান্ত আলো',
      };
    case 'dhuhr':
      return {
        shellBg: 'bg-[#082A1E]',
        overlayGradient: 'from-[#052017]/95 via-[#0B3C2B]/86 to-[#0F4A34]/90',
        arcStroke: '#34D399',
        orbFill: '#FBBF24',
        orbHalo: 'rgba(251, 191, 36, 0.3)',
        barFill: 'bg-emerald-400',
        barGradientClass: 'bg-gradient-to-r from-emerald-400 via-teal-200 to-amber-300',
        countdownAuraClass: 'bg-emerald-400/20',
        tipCoreClass: 'bg-amber-100 shadow-[0_0_12px_rgba(110,231,183,0.95)]',
        tipRingClass: 'bg-emerald-300/65',
        activeSlotClass: 'bg-emerald-500/25 border-emerald-300/70 text-white',
        moodLabelBn: 'পান্না সবুজ ওয়াক্ত',
      };
    case 'asr':
      return {
        shellBg: 'bg-[#0D2B20]',
        overlayGradient: 'from-[#072319]/95 via-[#103D2D]/86 to-[#2B3D22]/90',
        arcStroke: '#FBBF24',
        orbFill: '#FDE047',
        orbHalo: 'rgba(253, 224, 71, 0.32)',
        barFill: 'bg-amber-400',
        barGradientClass: 'bg-gradient-to-r from-emerald-300 via-amber-300 to-yellow-200',
        countdownAuraClass: 'bg-amber-300/20',
        tipCoreClass: 'bg-amber-100 shadow-[0_0_12px_rgba(253,224,71,0.95)]',
        tipRingClass: 'bg-amber-300/65',
        activeSlotClass: 'bg-amber-400/20 border-amber-300/70 text-white',
        moodLabelBn: 'বিকেলের স্নিগ্ধ পান্না-সোনালি আভা',
      };
    case 'maghrib':
      return {
        shellBg: 'bg-[#281B25]',
        overlayGradient: 'from-[#1D1B2A]/95 via-[#3B2324]/88 to-[#57301C]/90',
        arcStroke: '#F59E0B',
        orbFill: '#FDBA74',
        orbHalo: 'rgba(253, 186, 116, 0.36)',
        barFill: 'bg-amber-400',
        barGradientClass: 'bg-gradient-to-r from-amber-300 via-orange-300 to-rose-300',
        countdownAuraClass: 'bg-orange-400/22',
        tipCoreClass: 'bg-amber-100 shadow-[0_0_12px_rgba(253,186,116,0.95)]',
        tipRingClass: 'bg-orange-300/65',
        activeSlotClass: 'bg-amber-500/25 border-amber-300/70 text-white',
        moodLabelBn: 'গোধূলি অ্যাম্বার আভা',
      };
    case 'isha':
    case 'tahajjud':
    default:
      return {
        shellBg: 'bg-[#0B142B]',
        overlayGradient: 'from-[#081024]/95 via-[#122042]/88 to-[#0D2736]/90',
        arcStroke: '#818CF8',
        orbFill: '#E0E7FF',
        orbHalo: 'rgba(165, 180, 252, 0.32)',
        barFill: 'bg-indigo-300',
        barGradientClass: 'bg-gradient-to-r from-indigo-300 via-sky-200 to-teal-300',
        countdownAuraClass: 'bg-indigo-300/22',
        tipCoreClass: 'bg-sky-100 shadow-[0_0_12px_rgba(165,180,252,0.95)]',
        tipRingClass: 'bg-indigo-300/65',
        activeSlotClass: 'bg-indigo-400/25 border-indigo-300/65 text-white',
        moodLabelBn: 'গভীর রাতের প্রশান্ত ইন্ডিগো',
      };
  }
}

export const DashboardView: React.FC<DashboardViewProps> = React.memo(({
  now,
  userName,
  city,
  schedule,
  use24Hour,
  amalRecord,
  amalByDate,
  onToggleAmal,
  widgets,
  alarmEnabled,
  waqtAmbienceEnabled = true,
  themePreset,
  onNavigate,
  onOpenSettings,
  onOpenGlobalSearch,
  onDetectGps,
  onShareCard,
  isLocating,
}) => {
  const [hijriOffset, setHijriOffset] = React.useState<number>(() => loadHijriDayOffset());
  const hijri = getHijriDateBn(now, city.timeZone, hijriOffset);
  const banglaCal = getBengaliCalendarDate(now, city.timeZone);
  const todayDateKey = getDateKeyForTimeZone(now, city.timeZone);

  const [analyticsRange, setAnalyticsRange] = React.useState<'7d' | '30d'>('7d');
  const [resumeState, setResumeState] = React.useState<QuranResumeState | null>(() =>
    loadQuranResumeState()
  );
  const [tasbihHistory, setTasbihHistory] = React.useState<Record<string, TasbihDayLog>>(() =>
    loadTasbihHistory()
  );
  const [jumuahConfig, setJumuahConfig] = React.useState<JumuahReminderConfig>(() =>
    loadJumuahReminderConfig()
  );
  const [jumuahChecklist, setJumuahChecklist] = React.useState<Record<string, boolean>>(() =>
    loadJumuahChecklistForDate(todayDateKey)
  );
  const [jumuahSettingsOpen, setJumuahSettingsOpen] = React.useState(false);
  const [jumuahStatusNotice, setJumuahStatusNotice] = React.useState<string | null>(null);
  const [testingJumuah, setTestingJumuah] = React.useState(false);

  React.useEffect(() => {
    const syncTasbih = () => {
      setTasbihHistory(loadTasbihHistory());
    };
    const syncResume = () => {
      setResumeState(loadQuranResumeState());
    };
    const syncHijriOffset = () => {
      setHijriOffset(loadHijriDayOffset());
    };
    syncTasbih();
    syncResume();
    syncHijriOffset();
    window.addEventListener(TASBIH_HISTORY_EVENT, syncTasbih);
    window.addEventListener(QURAN_RESUME_EVENT, syncResume);
    window.addEventListener(HIJRI_OFFSET_UPDATED_EVENT, syncHijriOffset);
    window.addEventListener('storage', syncTasbih);
    window.addEventListener('storage', syncResume);
    window.addEventListener('storage', syncHijriOffset);
    return () => {
      window.removeEventListener(TASBIH_HISTORY_EVENT, syncTasbih);
      window.removeEventListener(QURAN_RESUME_EVENT, syncResume);
      window.removeEventListener(HIJRI_OFFSET_UPDATED_EVENT, syncHijriOffset);
      window.removeEventListener('storage', syncTasbih);
      window.removeEventListener('storage', syncResume);
      window.removeEventListener('storage', syncHijriOffset);
    };
  }, []);

  const tasbihStats = React.useMemo(
    () => getTasbihSummaryStats(tasbihHistory, city.timeZone),
    [tasbihHistory, city.timeZone]
  );
  const tasbihMaxDayCount = React.useMemo(
    () => Math.max(1, ...tasbihStats.last7DaysSeries.map((d) => d.count)),
    [tasbihStats.last7DaysSeries]
  );

  const amalAnalytics = React.useMemo(() => {
    const daysCount = analyticsRange === '7d' ? 7 : 30;
    const fardKeys: (keyof AmalDayRecord)[] = ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'];
    let fardCount = 0;
    let quranDays = 0;
    let zikrDays = 0;
    let sadaqahDays = 0;
    let tasbihTotalPeriod = 0;
    let activeDays = 0;

    const series: {
      dateKey: string;
      dayNum: string;
      completedCount: number;
      isToday: boolean;
    }[] = [];

    for (let offset = daysCount - 1; offset >= 0; offset -= 1) {
      const d = new Date(Date.now() - offset * 86400000);
      const {year, month, day} = getDatePartsInTimeZone(d, city.timeZone);
      const dateKey = `${year}-${month}-${day}`;
      const rec = amalByDate[dateKey];
      const tasbihDay = tasbihHistory[dateKey]?.totalCount || 0;
      tasbihTotalPeriod += tasbihDay;

      let completedCount = 0;
      if (rec) {
        for (const k of fardKeys) {
          if (rec[k]) {
            fardCount += 1;
            completedCount += 1;
          }
        }
        if (rec.quran) {
          quranDays += 1;
          completedCount += 1;
        }
        if (rec.zikr) {
          zikrDays += 1;
          completedCount += 1;
        }
        if (rec.sadaqah) {
          sadaqahDays += 1;
          completedCount += 1;
        }
      }
      if (completedCount > 0 || tasbihDay > 0) {
        activeDays += 1;
      }

      series.push({
        dateKey,
        dayNum: toBengaliDigits(Number(day)),
        completedCount,
        isToday: offset === 0,
      });
    }

    const prayerConsistencyPct = Math.round((fardCount / (daysCount * 5)) * 100);
    return {
      daysCount,
      fardCount,
      possibleFard: daysCount * 5,
      prayerConsistencyPct,
      quranDays,
      zikrDays,
      sadaqahDays,
      tasbihTotalPeriod,
      activeDays,
      series,
    };
  }, [analyticsRange, amalByDate, tasbihHistory, todayDateKey, city.timeZone]);

  const completedAmals = Object.values(amalRecord).filter(Boolean).length;
  const totalAmals = AMAL_ITEMS.length;
  const amalPercent = Math.round((completedAmals / totalAmals) * 100);

  const cityParts = getDatePartsInTimeZone(now, city.timeZone);
  const isFriday = cityParts.weekday === 5;
  const jumuahCountdownBn = getNextJumuahCountdownBn(now, city.timeZone);

  const amalStreak = React.useMemo(
    () => computeAmalStreak(amalByDate, tasbihHistory, new Date(), city.timeZone),
    [amalByDate, tasbihHistory, todayDateKey, city.timeZone]
  );

  const weeklySummary = React.useMemo(() => {
    const weekdayShortBn = ['র', 'সো', 'ম', 'বু', 'বৃ', 'শু', 'শ'];
    let activeDays = 0;
    let totalChecks = 0;
    const days: {
      dateKey: string;
      shortLabel: string;
      active: boolean;
      completedCount: number;
      isToday: boolean;
    }[] = [];

    for (let offset = 6; offset >= 0; offset -= 1) {
      const d = new Date(Date.now() - offset * 86400000);
      const parts = getDatePartsInTimeZone(d, city.timeZone);
      const dateKey = `${parts.year}-${parts.month}-${parts.day}`;
      const rec = amalByDate[dateKey];
      const tasbihDay = tasbihHistory[dateKey]?.totalCount || 0;
      const completedCount = rec ? Object.values(rec).filter(Boolean).length : 0;
      const active = completedCount > 0 || tasbihDay > 0;
      if (active) activeDays += 1;
      totalChecks += completedCount;
      days.push({
        dateKey,
        shortLabel: weekdayShortBn[parts.weekday] || '•',
        active,
        completedCount,
        isToday: offset === 0,
      });
    }

    const weeklyPct = Math.round((activeDays / 7) * 100);
    return {activeDays, totalChecks, weeklyPct, days};
  }, [amalByDate, tasbihHistory, todayDateKey, city.timeZone]);

  React.useEffect(() => {
    setJumuahChecklist(loadJumuahChecklistForDate(todayDateKey));
  }, [todayDateKey]);

  const handleUpdateJumuahConfig = async (nextConfig: JumuahReminderConfig) => {
    setJumuahConfig(nextConfig);
    const res = await enableJumuahReminderWithPermission(nextConfig);
    if (!res.ok && nextConfig.enabled) {
      const disabled = {...nextConfig, enabled: false};
      setJumuahConfig(disabled);
    }
    setJumuahStatusNotice(res.message);
  };

  const handleTestJumuah = async () => {
    setTestingJumuah(true);
    const ok = await sendTestJumuahReminder();
    setTestingJumuah(false);
    setJumuahStatusNotice(
      ok
        ? 'জুমুআর টেস্ট রিমাইন্ডার পাঠানো হয়েছে! নোটিফিকেশন বার দেখুন।'
        : 'নোটিফিকেশন পাঠাতে অনুমতি প্রয়োজন। ফোনের/ব্রাউজারের সেটিংস থেকে অনুমতি দিন।'
    );
  };

  // Celestial Day/Night Sky-Arc calculation (Sunrise -> Maghrib for Sun; Maghrib -> Sunrise for Moon)
  const nowMs = now.getTime();
  const sunriseMs = schedule.sunrise.getTime();
  const maghribMs = schedule.maghrib.getTime();
  const isDaySky = nowMs >= sunriseMs && nowMs < maghribMs;

  let celestialProgress = schedule.arcProgress;
  if (isDaySky) {
    celestialProgress = Math.min(
      1,
      Math.max(0, (nowMs - sunriseMs) / Math.max(1, maghribMs - sunriseMs))
    );
  } else {
    const nightDurationMs = Math.max(1, 24 * 3600000 - (maghribMs - sunriseMs));
    const nightElapsedMs =
      nowMs >= maghribMs
        ? nowMs - maghribMs
        : Math.max(0, sunriseMs - nowMs <= nightDurationMs ? nightDurationMs - (sunriseMs - nowMs) : 0);
    celestialProgress = Math.min(1, Math.max(0, nightElapsedMs / nightDurationMs));
  }

  const arcAngle = Math.PI * (1 - celestialProgress);
  const markerX = 160 + 120 * Math.cos(arcAngle);
  const markerY = 126 - 98 * Math.sin(arcAngle);
  const effectiveHeroWaqt =
    (themePreset && PRESET_HERO_WAQT_MAP[themePreset]) || schedule.currentPrayerId;
  const waqtTheme = getWaqtHeroTheme(effectiveHeroWaqt);
  const waqtProgressPct = Math.min(100, Math.max(0, Math.round(schedule.arcProgress * 100)));
  const minutesToNextPrayer = Math.max(0, (schedule.nextPrayerTime.getTime() - nowMs) / 60000);
  const isNearNextPrayer = minutesToNextPrayer <= 12;
  const makruhStatus = React.useMemo(
    () => evaluateLiveMakruhStatus(schedule, now),
    [schedule, now]
  );
  const ramadanStatus = React.useMemo(
    () => getRamadanStatusSummary(now, city.timeZone, hijriOffset),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [todayDateKey, city.timeZone, hijriOffset]
  );

  const amalRingRadius = 20;
  const amalRingCirc = 2 * Math.PI * amalRingRadius;
  const amalRingOffset = amalRingCirc * (1 - amalPercent / 100);

  const quickFeatures: {
    id: AppTab;
    title: string;
    subtitle: string;
    icon: React.ReactNode;
    accentClass: string;
  }[] = [
    {
      id: 'quran',
      title: 'কুরআন মাজীদ',
      subtitle: '১১৪টি সূরা · তিলাওয়াত ও অনুবাদ',
      icon: <BookOpen className="w-5 h-5 transition-transform duration-300 group-hover:scale-110" />,
      accentClass: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/80 dark:text-emerald-300',
    },
    {
      id: 'prayers',
      title: 'নামাজের সময়',
      subtitle: 'দৈনিক ও মাসিক সূচি',
      icon: <Clock className="w-5 h-5 transition-transform duration-300 group-hover:rotate-12" />,
      accentClass: 'bg-teal-50 text-teal-700 dark:bg-teal-950/80 dark:text-teal-300',
    },
    {
      id: 'qibla',
      title: 'কিবলা নির্দেশনা',
      subtitle: `${toBengaliDigits(Math.round(schedule.qiblaBearing))}° কাবার দিক`,
      icon: <Compass className="w-5 h-5 noor-icon-compass" />,
      accentClass: 'bg-amber-50 text-amber-700 dark:bg-amber-950/70 dark:text-amber-300',
    },
    {
      id: 'tasbih',
      title: 'জিকির ও তাসবিহ',
      subtitle: 'ডিজিটাল কাউন্টার',
      icon: (
        <RotateCw className="w-5 h-5 transition-transform duration-500 group-hover:rotate-180 group-active:rotate-180" />
      ),
      accentClass: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/80 dark:text-emerald-300',
    },
    {
      id: 'duas',
      title: 'প্রতিদিনের দোয়া',
      subtitle: 'মাসনূন দোয়া ও যিকর',
      icon: <HandHeart className="w-5 h-5 transition-transform duration-300 group-hover:scale-110" />,
      accentClass: 'bg-sky-50 text-sky-700 dark:bg-sky-950/70 dark:text-sky-300',
    },
    {
      id: 'ramadan',
      title: 'রমজান ক্যালেন্ডার',
      subtitle: 'সাহরী ও ইফতারের সময়',
      icon: <CalendarDays className="w-5 h-5 transition-transform duration-300 group-hover:scale-110" />,
      accentClass: 'bg-amber-50 text-amber-700 dark:bg-amber-950/70 dark:text-amber-300',
    },
    {
      id: 'mosques',
      title: 'স্থানীয় মসজিদ',
      subtitle: 'মানচিত্র ও নিকটতম মসজিদ',
      icon: <MapPin className="w-5 h-5 transition-transform duration-300 group-hover:-translate-y-0.5" />,
      accentClass: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/80 dark:text-emerald-300',
    },
    {
      id: 'zakat',
      title: 'যাকাত ক্যালকুলেটর',
      subtitle: 'নিসাব ও ২.৫% হিসাব',
      icon: <Coins className="w-5 h-5 transition-transform duration-300 group-hover:scale-110" />,
      accentClass: 'bg-amber-50 text-amber-700 dark:bg-amber-950/70 dark:text-amber-300',
    },
  ];

  return (
    <div className="space-y-6">
      {/* Personalized Greeting & Hijri/Bangla Date Strip */}
      <div
        className="noor-dash-card noor-card-hover relative overflow-hidden flex flex-col lg:flex-row lg:items-center justify-between gap-4 rounded-2xl border border-stone-200/50 dark:border-emerald-950/50 bg-gradient-to-r from-white/95 via-white/95 to-[#F8F3E8]/80 dark:from-[#111A17] dark:via-[#111A17] dark:to-emerald-950/30 shadow-[0_2px_14px_-4px_rgba(16,38,28,0.06)] dark:shadow-[0_4px_20px_-6px_rgba(0,0,0,0.45)] p-4 sm:p-5"
        style={{animationDelay: '0ms'}}
      >
        <IslamicCornerFiligree tone="emerald" />
        <div className="relative z-10 space-y-1">
          <div className="flex flex-wrap items-center gap-2 text-xs text-emerald-700 dark:text-emerald-400 font-medium">
            <span>আসসালামু আলাইকুম, {userName}</span>
            <span aria-hidden="true" className="text-stone-400">·</span>
            <span className="text-stone-500 dark:text-stone-400 font-normal">{city.nameBn}</span>
          </div>
          <h1 className="text-xl sm:text-2xl font-bold text-stone-900 dark:text-stone-50 tracking-tight text-balance">
            {hijri.formatted}
          </h1>
          <p className="text-xs sm:text-sm text-stone-600 dark:text-stone-300">
            {banglaCal.formatted}
          </p>
        </div>

        <div className="relative z-10 flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={onDetectGps}
            disabled={isLocating}
            className="noor-tactile-press min-h-[44px] inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border border-stone-200/70 dark:border-emerald-900/60 bg-stone-50/90 dark:bg-[#0F1815] text-xs sm:text-sm font-medium text-stone-700 dark:text-stone-200 hover:bg-stone-100 dark:hover:bg-emerald-950/60 transition-colors whitespace-nowrap shrink-0"
          >
            <MapPin className="w-4 h-4 text-emerald-700 dark:text-emerald-400" />
            <span>{isLocating ? 'অবস্থান নির্ণয় হচ্ছে...' : 'জিপিএস অবস্থান'}</span>
          </button>

          <button
            type="button"
            onClick={onOpenSettings}
            className="noor-tactile-press min-h-[44px] inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 dark:bg-emerald-600 dark:hover:bg-emerald-500 text-white text-xs sm:text-sm font-medium transition-colors whitespace-nowrap shrink-0 shadow-sm"
          >
            <SlidersHorizontal className="w-4 h-4" />
            <span>ড্যাশবোর্ড সাজান</span>
          </button>
        </div>
      </div>

      {/* Personal Global Search & Quran Resume Strip */}
      {(onOpenGlobalSearch || resumeState) && (
        <div
          className={`noor-dash-card grid grid-cols-1 ${
            onOpenGlobalSearch && resumeState ? 'lg:grid-cols-12' : ''
          } gap-3`}
          style={{animationDelay: '45ms'}}
        >
          {onOpenGlobalSearch && (
            <button
              type="button"
              onClick={onOpenGlobalSearch}
              className={`${
                resumeState ? 'lg:col-span-7' : 'w-full'
              } group noor-tile-hover min-h-[52px] flex items-center justify-between gap-3 px-4 py-3 rounded-2xl border border-stone-200/50 dark:border-emerald-950/50 bg-white/95 dark:bg-[#111A17] shadow-[0_2px_12px_-4px_rgba(16,38,28,0.05)] text-left`}
            >
              <div className="flex items-center gap-3 min-w-0">
                <span className="noor-tile-icon w-9 h-9 rounded-xl bg-emerald-50 dark:bg-emerald-950/70 text-emerald-700 dark:text-emerald-300 flex items-center justify-center shrink-0">
                  <Search className="w-4 h-4" />
                </span>
                <div className="min-w-0">
                  <p className="text-xs sm:text-sm font-semibold text-stone-800 dark:text-stone-100">
                    পার্সোনাল গ্লোবাল সার্চ
                  </p>
                  <p className="text-[11px] text-stone-500 dark:text-stone-400 leading-snug">
                    {toBengaliDigits(ALL_SURAHS_META.length)} সূরা,{' '}
                    {toBengaliDigits(DAILY_DUAS.length)} দোয়া,{' '}
                    {toBengaliDigits(MASAIL_COLLECTION.length)} মাসআলা,{' '}
                    {toBengaliDigits(ASMA_UL_HUSNA.length)} আল্লাহর নাম, নামাজ শিক্ষা, হাদিস ও বুকমার্ক খুঁজুন
                  </p>
                </div>
              </div>
              <kbd className="hidden sm:inline-block px-2 py-1 rounded-lg bg-stone-100 dark:bg-[#0F1815] border border-stone-200/70 dark:border-emerald-900/60 text-[10px] font-medium text-stone-500 dark:text-stone-400 shrink-0">
                Ctrl+K
              </kbd>
            </button>
          )}

          {resumeState && (
            <button
              type="button"
              onClick={() =>
                onNavigate('quran', {
                  surahId: resumeState.lastReadSurahId,
                  ayah: resumeState.lastReadAyah,
                })
              }
              className={`${
                onOpenGlobalSearch ? 'lg:col-span-5' : 'w-full'
              } group noor-tile-hover min-h-[52px] flex items-center justify-between gap-3 px-4 py-3 rounded-2xl border border-amber-200/70 dark:border-amber-900/45 bg-gradient-to-r from-[#FDF9EF] to-[#F4F8F4] dark:from-[#161E19] dark:to-[#111C17] text-left shadow-[0_2px_12px_-4px_rgba(180,120,20,0.08)]`}
            >
              <div className="flex items-center gap-3 min-w-0">
                <span className="noor-tile-icon w-9 h-9 rounded-xl bg-amber-600 dark:bg-amber-500 text-white flex items-center justify-center shrink-0">
                  <History className="w-4 h-4" />
                </span>
                <div className="min-w-0">
                  <p className="text-[11px] font-semibold text-amber-800 dark:text-amber-300">
                    তিলাওয়াত রিজিউম করুন
                  </p>
                  <p className="text-xs sm:text-sm font-bold text-stone-900 dark:text-stone-100 truncate">
                    সূরা {resumeState.lastReadSurahNameBn} · আয়াত{' '}
                    {toBengaliDigits(resumeState.lastReadAyah)}
                  </p>
                </div>
              </div>
              <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-800 dark:text-emerald-300 shrink-0">
                <span>পড়ুন</span>
                <ArrowRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5" />
              </span>
            </button>
          )}
        </div>
      )}

      {/* Hero Focal Anchor: Waqt-Reactive Live Prayer Arc & Countdown + 5 Daily Prayer Strip */}
      {widgets.showPrayerArc && (
        <section
          className={`noor-dash-card noor-card-hover relative overflow-hidden rounded-3xl border border-white/15 ${waqtTheme.shellBg} text-white shadow-lg shadow-emerald-950/15 transition-colors duration-700`}
          style={{animationDelay: '75ms'}}
        >
          <img
            src="/src/assets/images/mosque_twilight_hero_1795730499725.jpg"
            alt="মসজিদের গোধূলি দৃশ্য"
            referrerPolicy="no-referrer"
            className="absolute inset-0 w-full h-full object-cover opacity-45"
          />
          <div className={`absolute inset-0 bg-gradient-to-br ${waqtTheme.overlayGradient} transition-colors duration-700`} />
          <svg
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 w-full h-full opacity-[0.055]"
          >
            <defs>
              <pattern
                id="hero-geometric-mesh"
                width="64"
                height="64"
                patternUnits="userSpaceOnUse"
              >
                <path
                  d="M32 6 L39 25 L58 32 L39 39 L32 58 L25 39 L6 32 L25 25 Z"
                  fill="none"
                  stroke="#FDE68A"
                  strokeWidth="1"
                />
              </pattern>
            </defs>
            <rect width="100%" height="100%" fill="url(#hero-geometric-mesh)" />
          </svg>

          <IslamicCornerFiligree tone="gold" />
          <div className="relative z-10 p-5 sm:p-7 space-y-6">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
              {/* Left: Current & Next Prayer Info + Live Makruh Warning */}
              <div className="lg:col-span-7 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2 text-xs sm:text-sm text-emerald-100/90">
                    <span>বর্তমান ওয়াক্ত: {schedule.currentPrayerNameBn}</span>
                    <span aria-hidden="true">·</span>
                    <span>পরবর্তী: {schedule.nextPrayerNameBn}</span>
                    <span aria-hidden="true">·</span>
                    <span className="tabular-nums">{formatShortTimeBn(schedule.nextPrayerTime, use24Hour, city.timeZone)}</span>
                    {waqtAmbienceEnabled && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="text-amber-200/90">{waqtTheme.moodLabelBn}</span>
                      </>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => onNavigate('prayers')}
                    className="noor-tactile-press inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white/10 hover:bg-white/20 border border-white/15 text-[11px] font-medium text-emerald-100 transition-colors whitespace-nowrap"
                  >
                    {alarmEnabled ? (
                      <Bell className="w-3.5 h-3.5 text-amber-300" />
                    ) : (
                      <BellOff className="w-3.5 h-3.5 text-emerald-200/70" />
                    )}
                    <span>{alarmEnabled ? 'নামাজের এলার্ম চালু' : 'এলার্ম সেট করুন'}</span>
                  </button>
                </div>

                <div className="relative">
                  <div
                    aria-hidden="true"
                    className={`pointer-events-none absolute -inset-x-3 -bottom-2 top-3 rounded-full blur-2xl noor-countdown-aura ${
                      isNearNextPrayer ? 'bg-amber-400/28' : waqtTheme.countdownAuraClass
                    }`}
                  />
                  <p className="relative z-10 text-xs text-emerald-100/85 mb-1">
                    {schedule.nextPrayerNameBn} ওয়াক্ত শুরু হতে বাকি
                    {isNearNextPrayer && (
                      <>
                        <span aria-hidden="true"> · </span>
                        <span className="text-amber-200 font-semibold">আসন্ন ওয়াক্ত</span>
                      </>
                    )}
                  </p>
                  <p className="relative z-10 text-2xl sm:text-4xl font-bold tracking-tight text-white font-mono-nums tabular-nums">
                    <LiveCountdownText
                      targetTimeMs={schedule.nextPrayerTime.getTime()}
                      className={
                        isNearNextPrayer
                          ? 'noor-countdown-pulse-urgent text-amber-100'
                          : 'noor-countdown-pulse'
                      }
                    />
                  </p>
                </div>

                {/* Live Forbidden / Makruh Prayer Time Warning */}
                {makruhStatus.activeWindow ? (
                  <div
                    role="status"
                    className="rounded-2xl border border-amber-300/60 bg-amber-950/55 px-3.5 py-2.5 space-y-1 max-w-xl"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-bold text-amber-200">
                      <span className="inline-flex items-center gap-1.5">
                        <AlertTriangle className="w-4 h-4 text-amber-300 shrink-0" />
                        <span>নিষিদ্ধ ওয়াক্ত চলছে: {makruhStatus.activeWindow.titleBn}</span>
                      </span>
                      <span className="font-mono-nums tabular-nums text-amber-100">
                        শেষ হতে বাকি <LiveCountdownText targetTimeMs={makruhStatus.activeWindow.end.getTime()} />
                      </span>
                    </div>
                    <p className="text-[11px] text-amber-100/90 leading-snug">
                      {makruhStatus.activeWindow.noteBn}
                    </p>
                  </div>
                ) : makruhStatus.nextForbiddenWindow &&
                  makruhStatus.minutesUntilNextForbidden !== null &&
                  makruhStatus.minutesUntilNextForbidden <= 30 ? (
                  <div className="rounded-xl border border-amber-300/35 bg-white/10 px-3 py-2 flex flex-wrap items-center justify-between gap-2 text-[11px] text-amber-100 max-w-xl">
                    <span className="inline-flex items-center gap-1.5">
                      <AlertTriangle className="w-3.5 h-3.5 text-amber-300 shrink-0" />
                      <span>
                        সতর্কতা: {toBengaliDigits(makruhStatus.minutesUntilNextForbidden)} মিনিট পর{' '}
                        {makruhStatus.nextForbiddenWindow.titleBn} শুরু হবে
                      </span>
                    </span>
                    <button
                      type="button"
                      onClick={() => onNavigate('prayers')}
                      className="underline font-semibold text-amber-200 hover:text-white whitespace-nowrap"
                    >
                      বিস্তারিত দেখুন
                    </button>
                  </div>
                ) : (makruhStatus.isAfterFajrMakruh || makruhStatus.isAfterAsrMakruh) && (
                  <p className="text-[11px] text-emerald-100/80 flex items-center gap-1.5 max-w-xl">
                    <AlertTriangle className="w-3.5 h-3.5 text-amber-300/90 shrink-0" />
                    <span>
                      {makruhStatus.isAfterFajrMakruh
                        ? 'ফজরের পর সূর্যোদয় পর্যন্ত নফল নামাজ পড়া মাকরূহ।'
                        : 'আসরের পর সূর্যাস্তের আগ পর্যন্ত নফল নামাজ পড়া মাকরূহ।'}
                    </span>
                  </p>
                )}

                {/* Animated Waqt Progress Bar */}
                <div className="space-y-2 max-w-xl">
                  <div className="flex items-center justify-between gap-2 text-[11px] text-emerald-100/80 tabular-nums">
                    <span>ওয়াক্তের অগ্রগতি · {schedule.currentPrayerNameBn}</span>
                    <span className="font-semibold text-white/95">
                      {toBengaliDigits(waqtProgressPct)}% অতিবাহিত
                    </span>
                  </div>
                  <div
                    role="progressbar"
                    aria-label="বর্তমান ওয়াক্তের অগ্রগতি"
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-valuenow={waqtProgressPct}
                    className="relative h-2.5 w-full rounded-full bg-black/25 border border-white/10 overflow-visible"
                  >
                    <div className="h-full w-full rounded-full overflow-hidden">
                      <div
                        className={`relative h-full rounded-full ${waqtTheme.barGradientClass} noor-waqt-bar-gradient transition-all duration-500 overflow-hidden`}
                        style={{width: `${waqtProgressPct}%`}}
                      >
                        <span
                          aria-hidden="true"
                          className="pointer-events-none absolute inset-y-0 left-0 w-1/3 bg-gradient-to-r from-transparent via-white/75 to-transparent noor-waqt-bar-sweep"
                        />
                      </div>
                    </div>
                    {waqtProgressPct > 2 && waqtProgressPct < 99 && (
                      <div
                        aria-hidden="true"
                        className="pointer-events-none absolute top-1/2 -translate-y-1/2 transition-all duration-500"
                        style={{left: `${waqtProgressPct}%`}}
                      >
                        <span
                          className={`absolute left-1/2 top-1/2 w-5 h-5 rounded-full ${waqtTheme.tipRingClass} noor-waqt-tip-pulse`}
                        />
                        <span
                          className={`relative block -translate-x-1/2 w-3 h-3 rounded-full ${waqtTheme.tipCoreClass}`}
                        />
                      </div>
                    )}
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-emerald-100/85 tabular-nums">
                    <span className="inline-flex items-center gap-1.5">
                      <Sun className="w-3.5 h-3.5 text-amber-300" />
                      সূর্যোদয় {formatShortTimeBn(schedule.sunrise, use24Hour, city.timeZone)}
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <Moon className="w-3.5 h-3.5 text-amber-200" />
                      তাহাজ্জুদ শেষ {formatShortTimeBn(schedule.tahajjudEnd, use24Hour, city.timeZone)}
                    </span>
                    <span>সাহরী শেষ {formatShortTimeBn(schedule.sehriEnd, use24Hour, city.timeZone)}</span>
                  </div>
                </div>
              </div>

              {/* Right: Living Celestial Sun/Moon Orbital Sky-Arc Visualization */}
              <div className="lg:col-span-5 flex flex-col items-center justify-center">
                <div className="w-full max-w-[330px] rounded-2xl bg-black/20 border border-white/15 p-4 relative overflow-hidden">
                  <svg viewBox="0 0 320 156" className="w-full h-auto overflow-visible" aria-hidden="true">
                    <defs>
                      <radialGradient id="noor-sun-corona" cx="50%" cy="50%" r="50%">
                        <stop offset="0%" stopColor="#FEF08A" stopOpacity="0.95" />
                        <stop offset="55%" stopColor="#F59E0B" stopOpacity="0.38" />
                        <stop offset="100%" stopColor="#F59E0B" stopOpacity="0" />
                      </radialGradient>
                      <linearGradient id="noor-celestial-arc" x1="0%" y1="0%" x2="100%" y2="0%">
                        <stop offset="0%" stopColor={isDaySky ? '#FDBA74' : '#7DD3FC'} stopOpacity="0.8" />
                        <stop offset="50%" stopColor={isDaySky ? '#FDE047' : '#E0F2FE'} stopOpacity="1" />
                        <stop offset="100%" stopColor={isDaySky ? '#F59E0B' : '#38BDF8'} stopOpacity="0.85" />
                      </linearGradient>
                    </defs>

                    {/* Twinkling stars during night sky */}
                    {!isDaySky && (
                      <g fill="#E0F2FE">
                        <circle cx="58" cy="40" r="1.4" className="noor-star-twinkle" />
                        <circle cx="96" cy="24" r="1.1" className="noor-star-twinkle" style={{animationDelay: '0.9s'}} />
                        <circle cx="164" cy="18" r="1.5" className="noor-star-twinkle" style={{animationDelay: '1.7s'}} />
                        <circle cx="228" cy="28" r="1.2" className="noor-star-twinkle" style={{animationDelay: '0.4s'}} />
                        <circle cx="266" cy="48" r="1.3" className="noor-star-twinkle" style={{animationDelay: '2.1s'}} />
                      </g>
                    )}

                    {/* Horizon Line & Zenith Tick */}
                    <line
                      x1="28"
                      y1="126"
                      x2="292"
                      y2="126"
                      stroke="rgba(255,255,255,0.2)"
                      strokeWidth="1"
                    />
                    <line
                      x1="160"
                      y1="22"
                      x2="160"
                      y2="34"
                      stroke="rgba(255,255,255,0.28)"
                      strokeWidth="1.2"
                      strokeDasharray="2 2"
                    />

                    {/* Full Sky Track */}
                    <path
                      d="M 40 126 A 120 98 0 0 1 280 126"
                      fill="none"
                      stroke="rgba(255,255,255,0.2)"
                      strokeWidth="2.2"
                      strokeDasharray="4 5"
                    />

                    {/* Traveled Orbital Arc */}
                    <path
                      d="M 40 126 A 120 98 0 0 1 280 126"
                      fill="none"
                      stroke="url(#noor-celestial-arc)"
                      strokeWidth="3"
                      strokeLinecap="round"
                      strokeDasharray={`${Math.round(celestialProgress * 344)} 400`}
                    />

                    {/* Horizon Anchor Dots */}
                    <circle cx="40" cy="126" r="3.2" fill={isDaySky ? '#FDBA74' : '#7DD3FC'} />
                    <circle cx="280" cy="126" r="3.2" fill={isDaySky ? '#F59E0B' : '#FDE68A'} />

                    {/* Living Sun or Crescent Moon Celestial Body */}
                    {isDaySky ? (
                      <g>
                        <circle cx={markerX} cy={markerY} r="20" fill="url(#noor-sun-corona)" />
                        <circle
                          cx={markerX}
                          cy={markerY}
                          r="13"
                          fill={waqtTheme.orbHalo}
                          className="noor-orb-pulse"
                        />
                        <circle cx={markerX} cy={markerY} r="8.5" fill="#FDE047" stroke="#FEF9C3" strokeWidth="1.5" />
                      </g>
                    ) : (
                      <g>
                        <circle
                          cx={markerX}
                          cy={markerY}
                          r="16"
                          fill="rgba(186, 230, 253, 0.25)"
                          className="noor-orb-pulse"
                        />
                        <circle cx={markerX} cy={markerY} r="9" fill="#E0F2FE" />
                        <circle cx={markerX + 3.6} cy={markerY - 2} r="7.5" fill="#0B1B2B" />
                      </g>
                    )}

                    {/* Center Sky Telemetry */}
                    <text x="160" y="76" textAnchor="middle" fill="#ECFDF5" fontSize="13" fontWeight="600">
                      {schedule.currentPrayerNameBn}
                    </text>
                    <text x="160" y="96" textAnchor="middle" fill="#D1FAE5" fontSize="11">
                      ওয়াক্ত {toBengaliDigits(Math.round(schedule.arcProgress * 100))}% অতিবাহিত
                    </text>

                    {/* Horizon Labels */}
                    <text x="40" y="144" textAnchor="middle" fill="rgba(236,253,245,0.75)" fontSize="10">
                      {isDaySky
                        ? `সূর্যোদয় ${formatShortTimeBn(schedule.sunrise, use24Hour, city.timeZone)}`
                        : `মাগরিব ${formatShortTimeBn(schedule.maghrib, use24Hour, city.timeZone)}`}
                    </text>
                    <text x="160" y="144" textAnchor="middle" fill="rgba(236,253,245,0.65)" fontSize="9.5">
                      {isDaySky ? 'দ্বিপ্রহর' : 'অর্ধরাত্রি'}
                    </text>
                    <text x="280" y="144" textAnchor="middle" fill="rgba(236,253,245,0.75)" fontSize="10">
                      {isDaySky
                        ? `সূর্যাস্ত ${formatShortTimeBn(schedule.maghrib, use24Hour, city.timeZone)}`
                        : `সূর্যোদয় ${formatShortTimeBn(schedule.sunrise, use24Hour, city.timeZone)}`}
                    </text>
                  </svg>
                  <div className="flex items-center justify-between text-[11px] text-emerald-100/80 pt-1.5 mt-1 border-t border-white/10 tabular-nums">
                    <span>ইফতার: {formatShortTimeBn(schedule.iftar, use24Hour, city.timeZone)}</span>
                    <span>কিবলা: {toBengaliDigits(Math.round(schedule.qiblaBearing))}°</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Full-Width 5-Prayer Strip */}
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5 pt-2 border-t border-white/15">
              {schedule.prayers.map((item) => {
                const isActive = schedule.currentPrayerId === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => onNavigate('prayers')}
                    className={`noor-tactile-press min-h-[56px] text-left rounded-xl px-3.5 py-2.5 transition-colors border ${
                      isActive
                        ? waqtTheme.activeSlotClass
                        : 'bg-white/10 border-white/10 text-emerald-50 hover:bg-white/15'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 text-xs opacity-85">
                      <span>{item.nameBn}</span>
                      <span className="font-arabic text-sm leading-none">{item.nameAr}</span>
                    </div>
                    <div className="text-sm sm:text-base font-semibold tabular-nums mt-0.5">
                      {item.formattedTime}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </section>
      )}

      {/* Live Ramadan Status Banner */}
      <button
        type="button"
        onClick={() => onNavigate('ramadan')}
        className="group noor-dash-card noor-tile-hover w-full text-left rounded-2xl border border-amber-200/75 dark:border-amber-900/50 bg-gradient-to-r from-[#FFFBEB] via-[#FEF9E7] to-[#F4F9F5] dark:from-[#1B1910] dark:via-[#171A14] dark:to-[#101C18] shadow-[0_2px_12px_-4px_rgba(180,120,20,0.08)] px-4 py-3.5 sm:px-5 sm:py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
        style={{animationDelay: '95ms'}}
      >
        <div className="flex items-start sm:items-center gap-3 min-w-0">
          <span className="noor-tile-icon w-10 h-10 rounded-xl bg-amber-500/15 dark:bg-amber-500/20 border border-amber-400/30 text-amber-700 dark:text-amber-300 flex items-center justify-center shrink-0">
            <Moon className="w-5 h-5" />
          </span>
          <div className="min-w-0 space-y-0.5">
            <p className="text-xs sm:text-sm font-bold text-stone-900 dark:text-stone-100 tabular-nums">
              {ramadanStatus.isCurrentlyRamadan
                ? `পবিত্র রমজানুল মুবারক চলছে · আজ ${toBengaliDigits(
                    ramadanStatus.currentRamadanDay || 1
                  )} রমজান (${toBengaliDigits(ramadanStatus.hijriYear)} হিজরি)`
                : `আসন্ন পবিত্র রমজান (${toBengaliDigits(
                    ramadanStatus.hijriYear
                  )} হিজরি) · আর বাকি ${toBengaliDigits(ramadanStatus.daysUntilRamadan)} দিন`}
            </p>
            <p className="text-[11px] sm:text-xs text-stone-600 dark:text-stone-300 tabular-nums">
              {ramadanStatus.isCurrentlyRamadan
                ? `আজকের সাহরী শেষ: ${formatShortTimeBn(
                    schedule.sehriEnd,
                    use24Hour,
                    city.timeZone
                  )} · ইফতার: ${formatShortTimeBn(schedule.iftar, use24Hour, city.timeZone)}`
                : `সম্ভাব্য শুরু: ${ramadanStatus.expectedStartDateLabelBn} · আজ সাহরী শেষ ${formatShortTimeBn(
                    schedule.sehriEnd,
                    use24Hour,
                    city.timeZone
                  )} ও ইফতার ${formatShortTimeBn(schedule.iftar, use24Hour, city.timeZone)}`}
            </p>
          </div>
        </div>
        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-800 dark:text-amber-300 shrink-0 self-end sm:self-center">
          <span>রমজান সূচি দেখুন</span>
          <ArrowRight className="w-3.5 h-3.5 transition-transform duration-200 group-hover:translate-x-1" />
        </span>
      </button>

      {/* Automatic Friday Special Jumu'ah Mode Card */}
      {isFriday && (
        <JumuahSpecialCard
          now={now}
          city={city}
          schedule={schedule}
          use24Hour={use24Hour}
          jumuahChecklist={jumuahChecklist}
          onToggleChecklistItem={(itemId) =>
            setJumuahChecklist(toggleJumuahChecklistItem(todayDateKey, itemId))
          }
          jumuahConfig={jumuahConfig}
          jumuahSettingsOpen={jumuahSettingsOpen}
          onToggleSettings={() => setJumuahSettingsOpen((v) => !v)}
          onUpdateJumuahConfig={(next) => void handleUpdateJumuahConfig(next)}
          onTestJumuah={() => void handleTestJumuah()}
          testingJumuah={testingJumuah}
          jumuahStatusNotice={jumuahStatusNotice}
          onNavigate={onNavigate}
        />
      )}

      {/* Gentle Weekly Amal Ring & Streak Encouragement Strip */}
      <section
        className="noor-dash-card noor-card-hover rounded-2xl border border-stone-200/50 dark:border-emerald-950/50 bg-white/95 dark:bg-[#111A17] shadow-[0_2px_14px_-4px_rgba(16,38,28,0.06)] dark:shadow-[0_4px_20px_-6px_rgba(0,0,0,0.45)] p-4 sm:p-5"
        style={{animationDelay: '115ms'}}
      >
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-center gap-4 min-w-0">
            <div className="relative w-16 h-16 shrink-0 flex items-center justify-center">
              <svg className="w-16 h-16 -rotate-90" viewBox="0 0 64 64" aria-hidden="true">
                <circle
                  cx="32"
                  cy="32"
                  r="26"
                  fill="none"
                  strokeWidth="5"
                  className="stroke-stone-200/75 dark:stroke-emerald-950"
                />
                <circle
                  cx="32"
                  cy="32"
                  r="26"
                  fill="none"
                  strokeWidth="5"
                  strokeLinecap="round"
                  strokeDasharray={2 * Math.PI * 26}
                  strokeDashoffset={2 * Math.PI * 26 * (1 - weeklySummary.weeklyPct / 100)}
                  className="stroke-emerald-600 dark:stroke-emerald-400 transition-[stroke-dashoffset] duration-500 ease-out"
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center leading-none">
                <span className="text-xs font-bold text-emerald-800 dark:text-emerald-300 tabular-nums">
                  {toBengaliDigits(weeklySummary.activeDays)}/৭
                </span>
                <span className="text-[9px] text-stone-500 dark:text-stone-400 mt-0.5">দিন</span>
              </div>
            </div>

            <div className="space-y-1 min-w-0">
              <div className="flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-xs">
                <span className="inline-flex items-center gap-1 font-bold text-amber-800 dark:text-amber-300 tabular-nums">
                  <Flame className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400 shrink-0" />
                  <span>ধারাবাহিকতা: {toBengaliDigits(amalStreak.currentStreak)} দিন</span>
                </span>
                <span aria-hidden="true" className="text-stone-300 dark:text-stone-700">·</span>
                <span className="text-stone-600 dark:text-stone-300 tabular-nums">
                  ৫ ওয়াক্ত: {toBengaliDigits(amalStreak.fullPrayerStreak)} দিন
                </span>
                <span aria-hidden="true" className="text-stone-300 dark:text-stone-700">·</span>
                <span className="text-stone-500 dark:text-stone-400 tabular-nums">
                  আজ: {toBengaliDigits(completedAmals)}/{toBengaliDigits(totalAmals)}
                </span>
              </div>
              <p className="text-xs sm:text-sm font-semibold text-stone-900 dark:text-stone-100 leading-snug">
                {amalStreak.statusMessageBn}
              </p>
              <p className="text-[11px] text-stone-500 dark:text-stone-400 leading-relaxed">
                নিয়মিত ফজর, তিলাওয়াত বা অল্প তাসবিহ—কোনো চাপ ছাড়াই ছোট আমলের ধারাবাহিকতাই আল্লাহর কাছে প্রিয়।
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between md:justify-end gap-3 shrink-0">
            <div className="flex items-center gap-1.5" aria-label="গত ৭ দিনের সক্রিয় আমল">
              {weeklySummary.days.map((day) => (
                <div key={day.dateKey} className="flex flex-col items-center gap-1">
                  <span
                    className={`w-7 h-7 rounded-full flex items-center justify-center text-[10px] font-semibold transition-colors ${
                      day.active
                        ? 'bg-emerald-700 dark:bg-emerald-600 text-white'
                        : day.isToday
                          ? 'border-2 border-dashed border-emerald-500/70 text-emerald-700 dark:text-emerald-300 bg-emerald-50/40 dark:bg-emerald-950/30'
                          : 'border border-stone-200 dark:border-emerald-900/70 text-stone-400 dark:text-stone-500 bg-stone-50/70 dark:bg-[#0F1815]'
                    }`}
                  >
                    {day.active ? <Check className="w-3.5 h-3.5" /> : day.shortLabel}
                  </span>
                  <span
                    className={`text-[9px] ${
                      day.isToday
                        ? 'font-bold text-emerald-700 dark:text-emerald-300'
                        : 'text-stone-400 dark:text-stone-500'
                    }`}
                  >
                    {day.shortLabel}
                  </span>
                </div>
              ))}
            </div>

            <button
              type="button"
              onClick={() => {
                const el = document.getElementById('dashboard-amal-tracker');
                if (el) {
                  el.scrollIntoView({behavior: 'smooth', block: 'start'});
                } else {
                  onNavigate('tasbih');
                }
              }}
              className="noor-tactile-press min-h-[40px] px-3.5 py-2 rounded-xl border border-emerald-600/30 bg-emerald-50/80 dark:bg-emerald-950/45 text-emerald-800 dark:text-emerald-200 hover:bg-emerald-100/80 dark:hover:bg-emerald-900/50 text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap transition-colors"
            >
              <span>আজকের আমল</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </section>

      {/* Hijri & Bangla Mini Calendar Widget */}
      {widgets.showMiniCalendar !== false && (
        <MiniCalendarWidget
          now={now}
          city={city}
          onOpenFullCalendar={() => onNavigate('calendar')}
        />
      )}

      {/* Special Jumu'ah Amal Banner, Sunnah Checklist & Reminder (Non-Friday days) */}
      {!isFriday && widgets.showSpecialAmal && (
        <section
          className="noor-dash-card noor-card-hover rounded-2xl border border-stone-200/50 dark:border-emerald-950/50 bg-white/95 dark:bg-[#111A17] shadow-[0_2px_14px_-4px_rgba(16,38,28,0.06)] dark:shadow-[0_4px_20px_-6px_rgba(0,0,0,0.45)] overflow-hidden"
          style={{animationDelay: '135ms'}}
        >
          <div className="grid grid-cols-1 md:grid-cols-12 items-stretch">
            <div className="md:col-span-8 p-5 sm:p-6 flex flex-col justify-between gap-4">
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-emerald-700 dark:text-emerald-400">
                  <span>{isFriday ? "আজ জুমু'আর বিশেষ আমল" : "জুমু'আর আমল ও রিমাইন্ডার"}</span>
                  <span aria-hidden="true" className="text-stone-400">·</span>
                  <span className="text-stone-500 dark:text-stone-400 font-normal">
                    {jumuahCountdownBn}
                  </span>
                </div>
                <h2 className="text-lg sm:text-xl font-bold text-stone-900 dark:text-stone-100 text-balance">
                  সূরা আল-কাহফ তিলাওয়াত করুন ও বেশি বেশি দরূদ পড়ুন
                </h2>
                <p className="text-sm text-stone-600 dark:text-stone-300 leading-relaxed max-w-2xl">
                  রাসূলুল্লাহ (সা.) বলেছেন: যে ব্যক্তি জুমুআর দিনে সূরা কাহফ তিলাওয়াত করবে, তার জন্য দুই জুমুআর মধ্যবর্তী সময় নূর দ্বারা আলোকিত থাকবে।
                </p>
              </div>

              {/* Jumu'ah Checklist on Fridays or when expanded */}
              {(isFriday || jumuahSettingsOpen) && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
                  {JUMUAH_AMAL_ITEMS.map((item) => {
                    const done = Boolean(jumuahChecklist[item.id]);
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() =>
                          setJumuahChecklist(toggleJumuahChecklistItem(todayDateKey, item.id))
                        }
                        className={`min-h-[44px] flex items-center justify-between gap-2 px-3 py-2 rounded-xl border text-left transition-colors ${
                          done
                            ? 'bg-emerald-50/80 dark:bg-emerald-950/60 border-emerald-200 dark:border-emerald-800 text-emerald-900 dark:text-emerald-100'
                            : 'bg-stone-50/70 dark:bg-[#0F1815] border-stone-200/80 dark:border-emerald-950/60 text-stone-700 dark:text-stone-300 hover:bg-stone-100 dark:hover:bg-emerald-950/30'
                        }`}
                      >
                        <div className="min-w-0">
                          <p className="text-xs font-semibold truncate">{item.labelBn}</p>
                          <p className="text-[10px] text-stone-500 dark:text-stone-400 truncate">
                            {item.subLabelBn}
                          </p>
                        </div>
                        <span
                          className={`w-5 h-5 rounded-md flex items-center justify-center shrink-0 border transition-colors ${
                            done
                              ? 'noor-check-pop bg-emerald-600 border-emerald-600 text-white'
                              : 'border-stone-300 dark:border-stone-600 bg-white dark:bg-transparent'
                          }`}
                        >
                          {done && <Check className="w-3.5 h-3.5" />}
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}

              {/* Reminder Controls */}
              <div className="space-y-3 pt-1">
                <div className="flex flex-wrap items-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => onNavigate('quran', {surahId: 18})}
                    className="min-h-[42px] inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 dark:bg-emerald-600 dark:hover:bg-emerald-500 text-white text-xs sm:text-sm font-medium transition-colors whitespace-nowrap"
                  >
                    <span>সূরা কাহফ পড়ুন</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      void handleUpdateJumuahConfig({
                        ...jumuahConfig,
                        enabled: !jumuahConfig.enabled,
                      })
                    }
                    className={`min-h-[42px] inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border text-xs font-semibold transition-colors whitespace-nowrap ${
                      jumuahConfig.enabled
                        ? 'bg-emerald-50 dark:bg-emerald-950/50 border-emerald-300 dark:border-emerald-800 text-emerald-800 dark:text-emerald-300'
                        : 'border-stone-200 dark:border-emerald-900/70 text-stone-700 dark:text-stone-300 hover:bg-stone-100 dark:hover:bg-emerald-950/40'
                    }`}
                  >
                    {jumuahConfig.enabled ? (
                      <Bell className="w-3.5 h-3.5" />
                    ) : (
                      <BellOff className="w-3.5 h-3.5" />
                    )}
                    <span>
                      {jumuahConfig.enabled
                        ? `রিমাইন্ডার চালু (${formatReminderTimeBn(
                            jumuahConfig.hour,
                            jumuahConfig.minute
                          )})`
                        : 'জুমুআ রিমাইন্ডার চালু করুন'}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setJumuahSettingsOpen((v) => !v)}
                    className="min-h-[42px] px-3 rounded-xl text-xs font-medium text-emerald-700 dark:text-emerald-400 hover:bg-stone-100 dark:hover:bg-emerald-950/40 transition-colors"
                  >
                    {jumuahSettingsOpen ? 'বন্ধ করুন ▲' : 'আমল তালিকা ও সময় ▼'}
                  </button>
                </div>

                {jumuahSettingsOpen && (
                  <div className="rounded-xl border border-stone-200/80 dark:border-emerald-950/60 bg-stone-50/70 dark:bg-[#0F1815] p-3.5 flex flex-wrap items-center justify-between gap-3 text-xs">
                    <div className="flex flex-wrap items-center gap-3">
                      <label className="inline-flex items-center gap-2 text-stone-700 dark:text-stone-300">
                        <span>সময়:</span>
                        <input
                          type="time"
                          value={`${String(jumuahConfig.hour).padStart(2, '0')}:${String(
                            jumuahConfig.minute
                          ).padStart(2, '0')}`}
                          onChange={(e) => {
                            const [hh, mm] = e.target.value.split(':').map(Number);
                            if (!Number.isNaN(hh) && !Number.isNaN(mm)) {
                              void handleUpdateJumuahConfig({
                                ...jumuahConfig,
                                hour: hh,
                                minute: mm,
                              });
                            }
                          }}
                          className="min-h-[34px] px-2 rounded-lg border border-stone-200 dark:border-emerald-900/70 bg-white dark:bg-[#121C19] text-xs tabular-nums"
                        />
                      </label>

                      <label className="inline-flex items-center gap-2 text-stone-700 dark:text-stone-300 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={jumuahConfig.asrDuaReminder}
                          onChange={(e) =>
                            void handleUpdateJumuahConfig({
                              ...jumuahConfig,
                              asrDuaReminder: e.target.checked,
                            })
                          }
                          className="w-4 h-4 accent-emerald-700"
                        />
                        <span>আসরের পর দোয়ার সময় রিমাইন্ডার</span>
                      </label>
                    </div>

                    <button
                      type="button"
                      disabled={testingJumuah}
                      onClick={() => void handleTestJumuah()}
                      className="min-h-[34px] inline-flex items-center gap-1.5 px-3 rounded-lg border border-stone-200 dark:border-emerald-900/70 bg-white dark:bg-[#121C19] text-[11px] font-medium text-stone-700 dark:text-stone-200 hover:bg-stone-100"
                    >
                      <Bell className="w-3 h-3" />
                      <span>{testingJumuah ? 'পাঠানো হচ্ছে...' : 'টেস্ট রিমাইন্ডার'}</span>
                    </button>
                  </div>
                )}

                {jumuahStatusNotice && (
                  <p className="text-[11px] font-medium text-emerald-700 dark:text-emerald-300">
                    {jumuahStatusNotice}
                  </p>
                )}
              </div>
            </div>

            <div className="md:col-span-4 relative min-h-[150px] flex items-center justify-center p-6 bg-emerald-100/60 dark:bg-[#0E1A16]">
              <img
                src="/src/assets/images/quran_emerald_banner_1795730499414.jpg"
                alt="ইসলামিক জ্যামিতিক নকশা"
                referrerPolicy="no-referrer"
                className="absolute inset-0 w-full h-full object-cover opacity-35 dark:opacity-25"
              />
              <div className="absolute inset-0 bg-gradient-to-b from-emerald-50/35 via-emerald-50/10 to-emerald-100/35 dark:from-[#0E1A16]/45 dark:via-[#0E1A16]/20 dark:to-[#0E1A16]/50 pointer-events-none" />
              <div className="relative z-10 text-center flex flex-col items-center gap-2.5">
                <p className="font-arabic text-3xl sm:text-4xl font-bold leading-[2] text-emerald-950 dark:text-emerald-100 pb-1">
                  سُورَةُ الْكَهْفِ
                </p>
                <p className="inline-block px-3.5 py-1 rounded-full bg-white/95 dark:bg-emerald-950/90 border border-emerald-300/70 dark:border-emerald-700/70 text-xs sm:text-[13px] font-semibold text-emerald-950 dark:text-emerald-100 tabular-nums shadow-xs">
                  সূরা নং ১৮ · ১১০ আয়াত
                </p>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* Dua of the Day & Daily Amal Notification Card */}
      {widgets.showDuaOfTheDay !== false && (
        <DuaOfTheDayCard
          timeZone={city.timeZone}
          onNavigate={onNavigate}
          onShareCard={onShareCard}
        />
      )}

      {/* Quick-Access Dashboard Ad-Free Reading & App Support Strip */}
      {widgets.showAdFreeSupport !== false && (
        <AdFreeSupportCard variant="compact" onNavigate={onNavigate} />
      )}

      {/* Middle 2-Column Personalized Grid: Ilm & Amal Shortcuts + Amal Tracker */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {widgets.showQuickGrid && (
          <section className={widgets.showAmalTracker ? 'lg:col-span-7' : 'lg:col-span-12'}>
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-lg font-bold text-stone-900 dark:text-stone-100">
                ইলম ও আমল
              </h2>
              <span className="text-xs text-stone-500 dark:text-stone-400">
                সকল দ্বীনি সেবা একত্রে
              </span>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {quickFeatures.map((feat, idx) => (
                <button
                  key={`${feat.id}-${idx}`}
                  type="button"
                  onClick={() => onNavigate(feat.id)}
                  className="group noor-dash-tile noor-tile-hover min-h-[112px] flex flex-col items-start justify-between p-4 rounded-2xl border border-stone-200/50 dark:border-emerald-950/50 bg-white/95 dark:bg-[#111A17] shadow-[0_2px_12px_-4px_rgba(16,38,28,0.05)] dark:shadow-[0_4px_16px_-6px_rgba(0,0,0,0.4)] text-left"
                  style={{animationDelay: `${130 + idx * 35}ms`}}
                >
                  <span
                    className={`noor-tile-icon w-10 h-10 rounded-xl flex items-center justify-center ${feat.accentClass}`}
                  >
                    {feat.icon}
                  </span>
                  <div className="mt-3 w-full relative z-10">
                    <p className="text-sm font-semibold text-stone-900 dark:text-stone-100 truncate">
                      {feat.title}
                    </p>
                    <p className="text-[11px] text-stone-500 dark:text-stone-400 truncate mt-0.5">
                      {feat.subtitle}
                    </p>
                  </div>
                </button>
              ))}
            </div>
          </section>
        )}

        {widgets.showAmalTracker && (
          <section
            id="dashboard-amal-tracker"
            className={`noor-dash-card ${widgets.showQuickGrid ? 'lg:col-span-5' : 'lg:col-span-12'}`}
            style={{animationDelay: '160ms'}}
          >
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-lg font-bold text-stone-900 dark:text-stone-100">
                দৈনিক আমল ট্র্যাকার
              </h2>
              <span className="text-xs font-medium text-emerald-700 dark:text-emerald-400 tabular-nums">
                {toBengaliDigits(completedAmals)}/{toBengaliDigits(totalAmals)} সম্পন্ন ({toBengaliDigits(amalPercent)}%)
              </span>
            </div>

            <div className="noor-card-hover rounded-2xl border border-stone-200/50 dark:border-emerald-950/50 bg-white/95 dark:bg-[#111A17] shadow-[0_2px_14px_-4px_rgba(16,38,28,0.06)] dark:shadow-[0_4px_20px_-6px_rgba(0,0,0,0.45)] p-4 sm:p-5 space-y-4">
              {/* Circular Progress Ring + Amal Streak Summary Strip */}
              <div className="flex items-center gap-3">
                <div className="relative w-12 h-12 shrink-0 flex items-center justify-center">
                  <svg className="w-12 h-12 -rotate-90" viewBox="0 0 48 48" aria-hidden="true">
                    <circle
                      cx="24"
                      cy="24"
                      r={amalRingRadius}
                      fill="none"
                      strokeWidth="4"
                      className="stroke-stone-200/75 dark:stroke-emerald-950"
                    />
                    <circle
                      cx="24"
                      cy="24"
                      r={amalRingRadius}
                      fill="none"
                      strokeWidth="4"
                      strokeLinecap="round"
                      strokeDasharray={amalRingCirc}
                      strokeDashoffset={amalRingOffset}
                      className="stroke-emerald-600 dark:stroke-emerald-400 transition-[stroke-dashoffset] duration-500 ease-out"
                    />
                  </svg>
                  <span className="absolute text-[10px] font-bold text-emerald-800 dark:text-emerald-300 tabular-nums">
                    {toBengaliDigits(amalPercent)}%
                  </span>
                </div>

                <div className="grid grid-cols-3 gap-2 flex-1">
                  <div className="rounded-xl bg-amber-50/75 dark:bg-amber-950/30 border border-amber-200/50 dark:border-amber-900/50 px-2.5 py-2">
                    <p className="text-[10px] text-amber-800 dark:text-amber-300 flex items-center gap-1">
                      <Flame className="w-3 h-3" />
                      <span>চলমান</span>
                    </p>
                    <p className="text-sm font-bold text-amber-900 dark:text-amber-200 tabular-nums mt-0.5">
                      {toBengaliDigits(amalStreak.currentStreak)} দিন
                    </p>
                  </div>
                  <div className="rounded-xl bg-emerald-50/75 dark:bg-emerald-950/30 border border-emerald-200/50 dark:border-emerald-900/50 px-2.5 py-2">
                    <p className="text-[10px] text-emerald-800 dark:text-emerald-300 flex items-center gap-1">
                      <Trophy className="w-3 h-3" />
                      <span>সর্বোচ্চ</span>
                    </p>
                    <p className="text-sm font-bold text-emerald-900 dark:text-emerald-200 tabular-nums mt-0.5">
                      {toBengaliDigits(amalStreak.longestStreak)} দিন
                    </p>
                  </div>
                  <div className="rounded-xl bg-stone-50/90 dark:bg-[#0F1815] border border-stone-200/60 dark:border-emerald-950/60 px-2.5 py-2">
                    <p className="text-[10px] text-stone-500 dark:text-stone-400 truncate">
                      ৫ ওয়াক্ত
                    </p>
                    <p className="text-sm font-bold text-stone-900 dark:text-stone-100 tabular-nums mt-0.5">
                      {toBengaliDigits(amalStreak.fullPrayerStreak)} দিন
                    </p>
                  </div>
                </div>
              </div>

              <div className="space-y-1.5">
                <div className="h-2 w-full rounded-full bg-stone-100 dark:bg-emerald-950 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-emerald-600 dark:bg-emerald-400 transition-all duration-500 ease-out"
                    style={{width: `${amalPercent}%`}}
                  />
                </div>
                <p className="text-[11px] text-stone-600 dark:text-stone-400">
                  {amalStreak.statusMessageBn}
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {AMAL_ITEMS.map((item) => {
                  const checked = amalRecord[item.key];
                  return (
                    <button
                      key={item.key}
                      type="button"
                      onClick={() => onToggleAmal(item.key)}
                      className={`noor-tactile-press min-h-[44px] flex items-center justify-between gap-2 px-3 py-2 rounded-xl border text-left transition-all duration-200 hover:-translate-y-0.5 ${
                        checked
                          ? 'bg-emerald-50/80 dark:bg-emerald-950/60 border-emerald-200/80 dark:border-emerald-800 text-emerald-900 dark:text-emerald-100'
                          : 'bg-stone-50/75 dark:bg-[#0F1815] border-stone-200/60 dark:border-emerald-950/60 text-stone-700 dark:text-stone-300 hover:bg-stone-100 dark:hover:bg-emerald-950/30 hover:border-emerald-500/35'
                      }`}
                    >
                      <span className="text-xs sm:text-sm font-medium truncate">{item.labelBn}</span>
                      <span
                        className={`w-5 h-5 rounded-md flex items-center justify-center shrink-0 border transition-colors ${
                          checked
                            ? 'noor-check-pop bg-emerald-600 border-emerald-600 text-white'
                            : 'border-stone-300 dark:border-stone-600 bg-white dark:bg-transparent'
                        }`}
                      >
                        {checked && <Check className="w-3.5 h-3.5" />}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </section>
        )}
      </div>

      {/* Weekly & Monthly Amal Analytics */}
      {widgets.showAmalAnalytics !== false && (
        <section
          className="noor-dash-card noor-card-hover rounded-2xl border border-stone-200/50 dark:border-emerald-950/50 bg-white/95 dark:bg-[#111A17] shadow-[0_2px_14px_-4px_rgba(16,38,28,0.06)] dark:shadow-[0_4px_20px_-6px_rgba(0,0,0,0.45)] p-5 sm:p-6 space-y-5"
          style={{animationDelay: '185ms'}}
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <p className="text-xs font-medium text-emerald-700 dark:text-emerald-400 flex items-center gap-1.5">
                <BarChart3 className="w-4 h-4" />
                <span>সাপ্তাহিক ও মাসিক আমল অ্যানালিটিক্স</span>
              </p>
              <h2 className="text-lg sm:text-xl font-bold text-stone-900 dark:text-stone-100 mt-0.5 tabular-nums">
                গত {toBengaliDigits(amalAnalytics.daysCount)} দিনের আমল ধারাবাহিকতা ({toBengaliDigits(amalAnalytics.activeDays)} দিন সক্রিয়)
              </h2>
            </div>

            <div className="inline-flex rounded-xl border border-stone-200/70 dark:border-emerald-900/70 bg-stone-50 dark:bg-[#0F1815] p-1 self-start">
              <button
                type="button"
                onClick={() => setAnalyticsRange('7d')}
                className={`min-h-[34px] px-3 rounded-lg text-xs font-semibold transition-colors ${
                  analyticsRange === '7d'
                    ? 'bg-emerald-700 text-white'
                    : 'text-stone-600 dark:text-stone-300'
                }`}
              >
                ৭ দিন
              </button>
              <button
                type="button"
                onClick={() => setAnalyticsRange('30d')}
                className={`min-h-[34px] px-3 rounded-lg text-xs font-semibold transition-colors ${
                  analyticsRange === '30d'
                    ? 'bg-emerald-700 text-white'
                    : 'text-stone-600 dark:text-stone-300'
                }`}
              >
                ৩০ দিন
              </button>
            </div>
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            <div className="rounded-xl bg-stone-50 dark:bg-[#0F1815] border border-stone-200/70 dark:border-emerald-950/60 p-3.5">
              <p className="text-[11px] text-stone-500 dark:text-stone-400">৫ ওয়াক্ত নামাজ</p>
              <p className="text-lg font-bold text-emerald-700 dark:text-emerald-400 tabular-nums mt-0.5">
                {toBengaliDigits(amalAnalytics.prayerConsistencyPct)}%
              </p>
              <p className="text-[11px] text-stone-500 dark:text-stone-400 tabular-nums">
                {toBengaliDigits(amalAnalytics.fardCount)} / {toBengaliDigits(amalAnalytics.possibleFard)} ওয়াক্ত
              </p>
            </div>
            <div className="rounded-xl bg-stone-50 dark:bg-[#0F1815] border border-stone-200/70 dark:border-emerald-950/60 p-3.5">
              <p className="text-[11px] text-stone-500 dark:text-stone-400">কুরআন তিলাওয়াত</p>
              <p className="text-lg font-bold text-stone-900 dark:text-stone-100 tabular-nums mt-0.5">
                {toBengaliDigits(amalAnalytics.quranDays)} দিন
              </p>
              <p className="text-[11px] text-stone-500 dark:text-stone-400 tabular-nums">
                জিকির: {toBengaliDigits(amalAnalytics.zikrDays)} দিন
              </p>
            </div>
            <div className="rounded-xl bg-stone-50 dark:bg-[#0F1815] border border-stone-200/70 dark:border-emerald-950/60 p-3.5">
              <p className="text-[11px] text-stone-500 dark:text-stone-400">সদকা ও উত্তম আচরণ</p>
              <p className="text-lg font-bold text-stone-900 dark:text-stone-100 tabular-nums mt-0.5">
                {toBengaliDigits(amalAnalytics.sadaqahDays)} দিন
              </p>
              <p className="text-[11px] text-stone-500 dark:text-stone-400">
                মোট {toBengaliDigits(amalAnalytics.daysCount)} দিনে
              </p>
            </div>
            <div className="rounded-xl bg-stone-50 dark:bg-[#0F1815] border border-stone-200/70 dark:border-emerald-950/60 p-3.5">
              <p className="text-[11px] text-stone-500 dark:text-stone-400">মোট তাসবিহ গণনা</p>
              <p className="text-lg font-bold text-amber-700 dark:text-amber-400 tabular-nums mt-0.5">
                {toBengaliDigits(amalAnalytics.tasbihTotalPeriod)} বার
              </p>
              <p className="text-[11px] text-stone-500 dark:text-stone-400">
                {analyticsRange === '7d' ? 'সাপ্তাহিক' : 'মাসিক'} জিকির
              </p>
            </div>
          </div>

          <div className="rounded-xl bg-stone-50/80 dark:bg-[#0F1815] border border-stone-200/70 dark:border-emerald-950/60 p-4 space-y-2">
            <div className="flex items-center justify-between text-[11px] text-stone-500 dark:text-stone-400">
              <span>দৈনিক আমল সম্পূর্ণতা (সর্বোচ্চ ৮টি)</span>
              <span className="tabular-nums">আজকের স্কোর: {toBengaliDigits(completedAmals)}/{toBengaliDigits(totalAmals)}</span>
            </div>
            <div
              className={`grid gap-1 sm:gap-1.5 items-end h-24 pt-2 ${
                analyticsRange === '7d'
                  ? 'grid-cols-7'
                  : 'grid-cols-[repeat(15,minmax(0,1fr))] sm:grid-cols-[repeat(30,minmax(0,1fr))]'
              }`}
            >
              {amalAnalytics.series.map((day) => {
                const ratio =
                  day.completedCount > 0
                    ? Math.max(15, Math.round((day.completedCount / 8) * 100))
                    : 8;
                return (
                  <div
                    key={day.dateKey}
                    title={`${day.dateKey}: ${toBengaliDigits(day.completedCount)}/${toBengaliDigits(8)}`}
                    className="flex flex-col items-center justify-end h-full gap-1"
                  >
                    <div className="w-full flex-1 flex items-end justify-center">
                      <div
                        className={`w-full max-w-[24px] rounded-t-sm transition-all ${
                          day.isToday
                            ? 'bg-emerald-600 dark:bg-emerald-400'
                            : day.completedCount >= 6
                              ? 'bg-emerald-500/85 dark:bg-emerald-500/80'
                              : day.completedCount > 0
                                ? 'bg-emerald-300 dark:bg-emerald-800'
                                : 'bg-stone-200 dark:bg-emerald-950/60'
                        }`}
                        style={{height: `${ratio}%`}}
                      />
                    </div>
                    {(analyticsRange === '7d' || day.isToday || Number(day.dayNum) % 5 === 0) && (
                      <span
                        className={`text-[9px] tabular-nums ${
                          day.isToday
                            ? 'font-bold text-emerald-700 dark:text-emerald-300'
                            : 'text-stone-400 dark:text-stone-500'
                        }`}
                      >
                        {day.dayNum}
                      </span>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </section>
      )}

      {/* New Islamic Knowledge & Practice Strip */}
      {widgets.showQuickGrid && (
        <section className="noor-dash-card" style={{animationDelay: '210ms'}}>
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-lg font-bold text-stone-900 dark:text-stone-100">
              দ্বীনি শিক্ষা ও আমল
            </h2>
            <span className="text-xs text-stone-500 dark:text-stone-400">
              গাইড, হিসাব ও জ্ঞান চর্চা
            </span>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
            {[
              {
                id: 'qaida' as AppTab,
                title: 'নূরানি ক্বায়দা ও মাখরাজ',
                subtitle: 'আরবি হরফ, হরকত ও উচ্চারণ',
                icon: <GraduationCap className="w-5 h-5 transition-transform duration-300 group-hover:scale-110" />,
                accent: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/80 dark:text-emerald-300',
              },
              {
                id: 'asmaulhusna' as AppTab,
                title: 'আল্লাহর ৯৯ নাম',
                subtitle: 'অর্থ ও অডিও উচ্চারণ',
                icon: <Sparkles className="w-5 h-5 transition-transform duration-300 group-hover:scale-110 group-hover:rotate-12" />,
                accent: 'bg-amber-50 text-amber-700 dark:bg-amber-950/70 dark:text-amber-300',
              },
              {
                id: 'qaza' as AppTab,
                title: 'কাযা হিসাব',
                subtitle: 'নামাজ ও রোজা ট্র্যাকার',
                icon: <ListChecks className="w-5 h-5 transition-transform duration-300 group-hover:scale-110" />,
                accent: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/80 dark:text-emerald-300',
              },
              {
                id: 'salahguide' as AppTab,
                title: 'নামাজ ও জানাযা গাইড',
                subtitle: 'ওজু, নামাজ ও জানাযা-কাফন',
                icon: <BookOpenCheck className="w-5 h-5 transition-transform duration-300 group-hover:scale-110" />,
                accent: 'bg-teal-50 text-teal-700 dark:bg-teal-950/80 dark:text-teal-300',
              },
              {
                id: 'quizhadith' as AppTab,
                title: 'কুইজ ও হাদিস',
                subtitle: '১৬০টি বিষয়ভিত্তিক সহীহ হাদিস ও ৩২০টি কুইজ',
                icon: <HelpCircle className="w-5 h-5 transition-transform duration-300 group-hover:scale-110" />,
                accent: 'bg-sky-50 text-sky-700 dark:bg-sky-950/70 dark:text-sky-300',
              },
              {
                id: 'hajjguide' as AppTab,
                title: 'হজ, উমরাহ ও ফিতরা',
                subtitle: 'মানাসিক ও কুরবানি গাইড',
                icon: <Tent className="w-5 h-5 transition-transform duration-300 group-hover:scale-110" />,
                accent: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/80 dark:text-emerald-300',
              },
              {
                id: 'calendar' as AppTab,
                title: 'হিজরি ক্যালেন্ডার',
                subtitle: 'মাসিক দিনপঞ্জি ও তারিখ রূপান্তর',
                icon: <Calendar className="w-5 h-5 transition-transform duration-300 group-hover:scale-110" />,
                accent: 'bg-amber-50 text-amber-700 dark:bg-amber-950/70 dark:text-amber-300',
              },
              {
                id: 'faraid' as AppTab,
                title: 'উত্তরাধিকার (ফারায়েজ)',
                subtitle: 'ইসলামী মীরাস বণ্টন ক্যালকুলেটর',
                icon: <Scale className="w-5 h-5 transition-transform duration-300 group-hover:rotate-6" />,
                accent: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/80 dark:text-emerald-300',
              },
              {
                id: 'seerah' as AppTab,
                title: 'সীরাত ও নবীগণের জীবনী',
                subtitle: 'মাক্কী ও মাদানী যুগ এবং নবীগণ',
                icon: <Milestone className="w-5 h-5 transition-transform duration-300 group-hover:scale-110" />,
                accent: 'bg-amber-50 text-amber-700 dark:bg-amber-950/70 dark:text-amber-300',
              },
              {
                id: 'masail' as AppTab,
                title: 'দৈনন্দিন মাসআলা ও ফতোয়া',
                subtitle: 'প্রশ্নোত্তর ও প্রামাণিক সমাধান',
                icon: <BookMarked className="w-5 h-5 transition-transform duration-300 group-hover:scale-110" />,
                accent: 'bg-sky-50 text-sky-700 dark:bg-sky-950/70 dark:text-sky-300',
              },
              {
                id: 'cardmaker' as AppTab,
                title: 'ইসলামিক কার্ড মেকার',
                subtitle: 'আয়াত ও হাদিস কার্ড তৈরি ও ডাউনলোড',
                icon: <ImageIcon className="w-5 h-5 transition-transform duration-300 group-hover:scale-110" />,
                accent: 'bg-teal-50 text-teal-700 dark:bg-teal-950/80 dark:text-teal-300',
              },
              {
                id: 'adhkar' as AppTab,
                title: 'সকাল-সন্ধ্যার আযকার',
                subtitle: 'অডিও প্লেব্যাক ও দৈনিক অগ্রগতি',
                icon: <Sunrise className="w-5 h-5 transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:scale-110" />,
                accent: 'bg-amber-50 text-amber-700 dark:bg-amber-950/70 dark:text-amber-300',
              },
              {
                id: 'sunnah' as AppTab,
                title: 'সুন্নাহ ও নফল ওয়াক্ত',
                subtitle: 'ইশরাক, তাহাজ্জুদ ও দৈনিক সুন্নাহ',
                icon: <SunMedium className="w-5 h-5 transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:rotate-12" />,
                accent: 'bg-teal-50 text-teal-700 dark:bg-teal-950/80 dark:text-teal-300',
              },
              {
                id: 'journal' as AppTab,
                title: 'দোয়ার ডায়েরি ও সদকা',
                subtitle: 'ব্যক্তিগত মুনাজাত ও দান ট্র্যাকার',
                icon: <NotebookPen className="w-5 h-5 transition-transform duration-300 group-hover:scale-110" />,
                accent: 'bg-amber-50 text-amber-700 dark:bg-amber-950/70 dark:text-amber-300',
              },
              {
                id: 'safar' as AppTab,
                title: 'সফর ও অসুস্থের নামাজ',
                subtitle: 'কসর-জমা ও চেয়ারে/ইশারায় নামাজ',
                icon: <Luggage className="w-5 h-5 transition-transform duration-300 group-hover:scale-110" />,
                accent: 'bg-sky-50 text-sky-700 dark:bg-sky-950/70 dark:text-sky-300',
              },
              {
                id: 'babynames' as AppTab,
                title: 'ইসলামি শিশুদের নাম',
                subtitle: 'অর্থসহ ছেলে ও মেয়েদের নামের অভিধান',
                icon: <Baby className="w-5 h-5 transition-transform duration-300 group-hover:scale-110" />,
                accent: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/80 dark:text-emerald-300',
              },
              {
                id: 'marital' as AppTab,
                title: 'স্বামী-স্ত্রী ও আদর্শ দাম্পত্য',
                subtitle: 'হক, সম্পর্ক সুরক্ষা, রাগ নিয়ন্ত্রণ ও দোয়া',
                icon: <HeartHandshake className="w-5 h-5 transition-transform duration-300 group-hover:scale-110" />,
                accent: 'bg-rose-50 text-rose-700 dark:bg-rose-950/70 dark:text-rose-300',
              },
              {
                id: 'ruqyah' as AppTab,
                title: 'রুকইয়াহ ও মানসিক প্রশান্তি',
                subtitle: 'আত্মিক সুরক্ষা, দুশ্চিন্তার দোয়া ও শ্বাস-জিকির',
                icon: <HeartPulse className="w-5 h-5 transition-transform duration-300 group-hover:scale-110" />,
                accent: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/80 dark:text-emerald-300',
              },
              {
                id: 'family' as AppTab,
                title: 'পারিবারিক তরবিয়ত ও মা-বাবা',
                subtitle: 'মা-বাবার হক, সন্তান প্রতিপালন ও পারিবারিক দোয়া',
                icon: <Users className="w-5 h-5 transition-transform duration-300 group-hover:scale-110" />,
                accent: 'bg-teal-50 text-teal-700 dark:bg-teal-950/80 dark:text-teal-300',
              },
              {
                id: 'kids' as AppTab,
                title: 'ছোটদের ইসলামি শিক্ষা',
                subtitle: 'কালেমা, দৈনন্দিন আদব, গল্প ও মজার কুইজ',
                icon: <Award className="w-5 h-5 transition-transform duration-300 group-hover:scale-110" />,
                accent: 'bg-amber-50 text-amber-700 dark:bg-amber-950/70 dark:text-amber-300',
              },
            ].map((item, idx) => (
              <button
                key={item.id}
                type="button"
                onClick={() => onNavigate(item.id)}
                className="group noor-dash-tile noor-tile-hover min-h-[104px] flex flex-col items-start justify-between p-4 rounded-2xl border border-stone-200/50 dark:border-emerald-950/50 bg-white/95 dark:bg-[#111A17] shadow-[0_2px_12px_-4px_rgba(16,38,28,0.05)] dark:shadow-[0_4px_16px_-6px_rgba(0,0,0,0.4)] text-left"
                style={{animationDelay: `${160 + Math.min(idx, 12) * 32}ms`}}
              >
                <span
                  className={`noor-tile-icon w-10 h-10 rounded-xl flex items-center justify-center ${item.accent}`}
                >
                  {item.icon}
                </span>
                <div className="mt-3 w-full relative z-10">
                  <p className="text-sm font-semibold text-stone-900 dark:text-stone-100 truncate">
                    {item.title}
                  </p>
                  <p className="text-[11px] text-stone-500 dark:text-stone-400 truncate mt-0.5">
                    {item.subtitle}
                  </p>
                </div>
              </button>
            ))}
          </div>
        </section>
      )}

      {/* Daily Tasbih & Zikr Summary Section */}
      {widgets.showTasbihSummary !== false && (
        <section
          className="noor-dash-card noor-card-hover rounded-2xl border border-stone-200/50 dark:border-emerald-950/50 bg-white/95 dark:bg-[#111A17] shadow-[0_2px_14px_-4px_rgba(16,38,28,0.06)] dark:shadow-[0_4px_20px_-6px_rgba(0,0,0,0.45)] p-5 sm:p-6"
          style={{animationDelay: '220ms'}}
        >
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-center">
            <div className="lg:col-span-6 space-y-2.5">
              <div className="flex flex-wrap items-center gap-2 text-xs text-stone-500 dark:text-stone-400 tabular-nums">
                <span>দৈনিক জিকির ও তাসবিহ লগ</span>
                <span aria-hidden="true">·</span>
                <span>৭ দিনে {toBengaliDigits(tasbihStats.last7DaysTotal)} বার</span>
                <span aria-hidden="true">·</span>
                <span>ধারাবাহিকতা {toBengaliDigits(tasbihStats.streakDays)} দিন</span>
              </div>
              <div className="flex items-baseline gap-2.5">
                <span className="text-2xl sm:text-3xl font-bold text-stone-900 dark:text-stone-50 font-mono-nums tabular-nums">
                  {toBengaliDigits(tasbihStats.todayTotal)} বার
                </span>
                <span className="text-xs font-medium text-emerald-700 dark:text-emerald-400">
                  আজকের মোট জিকির
                </span>
              </div>
              <p className="text-xs text-stone-600 dark:text-stone-300 leading-relaxed tabular-nums">
                {tasbihStats.todayTopZikrs.length > 0
                  ? tasbihStats.todayTopZikrs
                      .slice(0, 4)
                      .map((z) => `${z.titleBn} (${toBengaliDigits(z.count)})`)
                      .join(' · ')
                  : 'আজ এখনো তাসবিহ গণনা শুরু হয়নি। জিকির শুরু করলে প্রতিদিনের হিসাব এখানে দেখাবে।'}
              </p>
              <div className="pt-1">
                <button
                  type="button"
                  onClick={() => onNavigate('tasbih')}
                  className="group min-h-[40px] inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 dark:bg-emerald-600 dark:hover:bg-emerald-500 text-white text-xs sm:text-sm font-medium transition-colors whitespace-nowrap"
                >
                  <RotateCw className="w-3.5 h-3.5 transition-transform duration-500 group-hover:rotate-180" />
                  <span>তাসবিহ গণনা করুন</span>
                </button>
              </div>
            </div>

            {/* 7-Day Activity Strip */}
            <div className="lg:col-span-6">
              <div className="rounded-xl bg-stone-50/80 dark:bg-[#0F1815] border border-stone-200/70 dark:border-emerald-950/60 p-4">
                <div className="grid grid-cols-7 gap-2 items-end h-24">
                  {tasbihStats.last7DaysSeries.map((day) => {
                    const ratio = day.count > 0 ? Math.max(14, Math.round((day.count / tasbihMaxDayCount) * 100)) : 6;
                    return (
                      <div key={day.dateKey} className="flex flex-col items-center justify-end h-full gap-1.5">
                        <span className="text-[10px] font-medium text-stone-500 dark:text-stone-400 tabular-nums">
                          {day.count > 0 ? toBengaliDigits(day.count) : '০'}
                        </span>
                        <div className="w-full max-w-[26px] flex-1 flex items-end justify-center">
                          <div
                            className={`w-full rounded-t-md origin-bottom transition-all duration-300 hover:scale-y-105 hover:brightness-110 ${
                              day.isToday
                                ? 'bg-emerald-600 dark:bg-emerald-400'
                                : day.count > 0
                                  ? 'bg-emerald-200 dark:bg-emerald-800'
                                  : 'bg-stone-200 dark:bg-emerald-950/60'
                            }`}
                            style={{height: `${ratio}%`}}
                          />
                        </div>
                        <span
                          className={`text-[10px] whitespace-nowrap ${
                            day.isToday
                              ? 'font-bold text-emerald-700 dark:text-emerald-300'
                              : 'text-stone-500 dark:text-stone-400'
                          }`}
                        >
                          {day.shortDay}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* Daily Sahih Hadith Inspiration with Refresh & Share */}
      {widgets.showDailyHadith && (
        <DailyHadithCard onNavigate={onNavigate} onShareCard={onShareCard} />
      )}

      {/* Enhanced Bottom Ad-Free Reading & App Support Section */}
      {widgets.showAdFreeSupport !== false && (
        <AdFreeSupportCard variant="full" onNavigate={onNavigate} />
      )}

      {/* Publisher Ad Placement */}
      <AdBanner variant="inline" />
    </div>
  );
});
