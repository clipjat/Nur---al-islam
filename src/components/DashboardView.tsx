import React from 'react';
import {
  ArrowRight,
  Bell,
  BellOff,
  BookOpen,
  BookOpenCheck,
  CalendarDays,
  Check,
  Clock,
  Coins,
  Compass,
  HandHeart,
  HelpCircle,
  ListChecks,
  MapPin,
  Moon,
  RotateCw,
  SlidersHorizontal,
  Sparkles,
  Sun,
  Tent,
  Video,
} from 'lucide-react';
import {DAILY_HADITHS} from '../data/duasAndZikr';
import {
  AmalDayRecord,
  AppTab,
  CityLocation,
  ComputedPrayerSchedule,
  DashboardWidgetsConfig,
  TasbihDayLog,
} from '../types/islamic';
import {
  getTasbihSummaryStats,
  loadTasbihHistory,
  TASBIH_HISTORY_EVENT,
} from '../utils/tasbihHistory';
import {
  formatCountdownBn,
  formatShortTimeBn,
  getBengaliCalendarDate,
  getDatePartsInTimeZone,
  getHijriDateBn,
  toBengaliDigits,
} from '../utils/bengali';
import {
  getActiveAdsConfig,
  getAdFreeRemainingMinutes,
  isNativeAdMobAvailable,
  subscribeToAdsConfig,
  triggerRewardedAd,
} from '../services/adMobService';
import {AdBanner} from './AdBanner';
import {DuaOfTheDayCard} from './DuaOfTheDayCard';

interface DashboardViewProps {
  now: Date;
  userName: string;
  city: CityLocation;
  schedule: ComputedPrayerSchedule;
  use24Hour: boolean;
  amalRecord: AmalDayRecord;
  onToggleAmal: (key: keyof AmalDayRecord) => void;
  widgets: DashboardWidgetsConfig;
  alarmEnabled: boolean;
  onNavigate: (tab: AppTab, options?: {surahId?: number}) => void;
  onOpenSettings: () => void;
  onDetectGps: () => void;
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

export const DashboardView: React.FC<DashboardViewProps> = ({
  now,
  userName,
  city,
  schedule,
  use24Hour,
  amalRecord,
  onToggleAmal,
  widgets,
  alarmEnabled,
  onNavigate,
  onOpenSettings,
  onDetectGps,
  isLocating,
}) => {
  const hijri = getHijriDateBn(now, city.timeZone);
  const banglaCal = getBengaliCalendarDate(now, city.timeZone);

  const [rewardLoading, setRewardLoading] = React.useState(false);
  const [rewardStatusMsg, setRewardStatusMsg] = React.useState<string | null>(null);
  const [adFreeMins, setAdFreeMins] = React.useState<number>(() => getAdFreeRemainingMinutes());
  const [adsEnabled, setAdsEnabled] = React.useState<boolean>(() => getActiveAdsConfig().enabled);
  const [tasbihHistory, setTasbihHistory] = React.useState<Record<string, TasbihDayLog>>(() =>
    loadTasbihHistory()
  );
  const nativeAdMob = isNativeAdMobAvailable();

  React.useEffect(() => {
    const sync = () => {
      setAdsEnabled(getActiveAdsConfig().enabled);
      setAdFreeMins(getAdFreeRemainingMinutes());
    };
    const syncTasbih = () => {
      setTasbihHistory(loadTasbihHistory());
    };
    sync();
    syncTasbih();
    const unsub = subscribeToAdsConfig(sync);
    window.addEventListener(TASBIH_HISTORY_EVENT, syncTasbih);
    window.addEventListener('storage', syncTasbih);
    const timer = window.setInterval(sync, 30000);
    return () => {
      unsub();
      window.removeEventListener(TASBIH_HISTORY_EVENT, syncTasbih);
      window.removeEventListener('storage', syncTasbih);
      window.clearInterval(timer);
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

  const handleWatchRewardedAd = async () => {
    setRewardLoading(true);
    setRewardStatusMsg(null);
    const res = await triggerRewardedAd();
    setRewardLoading(false);
    setAdFreeMins(getAdFreeRemainingMinutes());
    setRewardStatusMsg(res.message);
  };

  const completedAmals = Object.values(amalRecord).filter(Boolean).length;
  const totalAmals = AMAL_ITEMS.length;
  const amalPercent = Math.round((completedAmals / totalAmals) * 100);

  const cityParts = getDatePartsInTimeZone(now, city.timeZone);
  const dayOfYear = Math.round(
    (Date.UTC(cityParts.year, cityParts.month - 1, cityParts.day) - Date.UTC(cityParts.year, 0, 0)) /
      (1000 * 60 * 60 * 24)
  );
  const dailyHadith = DAILY_HADITHS[dayOfYear % DAILY_HADITHS.length];
  const isFriday = cityParts.weekday === 5;

  // Arc math for SVG semi-circle
  const arcAngle = Math.PI * (1 - schedule.arcProgress);
  const markerX = 160 + 120 * Math.cos(arcAngle);
  const markerY = 128 - 104 * Math.sin(arcAngle);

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
      subtitle: 'তিলাওয়াত ও অনুবাদ',
      icon: <BookOpen className="w-5 h-5" />,
      accentClass: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/80 dark:text-emerald-300',
    },
    {
      id: 'prayers',
      title: 'নামাজের সময়',
      subtitle: 'দৈনিক ও মাসিক সূচি',
      icon: <Clock className="w-5 h-5" />,
      accentClass: 'bg-teal-50 text-teal-700 dark:bg-teal-950/80 dark:text-teal-300',
    },
    {
      id: 'qibla',
      title: 'কিবলা নির্দেশনা',
      subtitle: `${toBengaliDigits(Math.round(schedule.qiblaBearing))}° কাবার দিক`,
      icon: <Compass className="w-5 h-5" />,
      accentClass: 'bg-amber-50 text-amber-700 dark:bg-amber-950/70 dark:text-amber-300',
    },
    {
      id: 'tasbih',
      title: 'জিকির ও তাসবিহ',
      subtitle: 'ডিজিটাল কাউন্টার',
      icon: <RotateCw className="w-5 h-5" />,
      accentClass: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/80 dark:text-emerald-300',
    },
    {
      id: 'duas',
      title: 'প্রতিদিনের দোয়া',
      subtitle: 'মাসনূন দোয়া ও যিকর',
      icon: <HandHeart className="w-5 h-5" />,
      accentClass: 'bg-sky-50 text-sky-700 dark:bg-sky-950/70 dark:text-sky-300',
    },
    {
      id: 'ramadan',
      title: 'রমজান ক্যালেন্ডার',
      subtitle: 'সাহরী ও ইফতারের সময়',
      icon: <CalendarDays className="w-5 h-5" />,
      accentClass: 'bg-amber-50 text-amber-700 dark:bg-amber-950/70 dark:text-amber-300',
    },
    {
      id: 'mosques',
      title: 'স্থানীয় মসজিদ',
      subtitle: 'মানচিত্র ও নিকটতম মসজিদ',
      icon: <MapPin className="w-5 h-5" />,
      accentClass: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/80 dark:text-emerald-300',
    },
    {
      id: 'zakat',
      title: 'যাকাত ক্যালকুলেটর',
      subtitle: 'নিসাব ও ২.৫% হিসাব',
      icon: <Coins className="w-5 h-5" />,
      accentClass: 'bg-amber-50 text-amber-700 dark:bg-amber-950/70 dark:text-amber-300',
    },
  ];

  return (
    <div className="space-y-6">
      {/* Personalized Greeting & Hijri/Bangla Date Strip */}
      <div className="relative overflow-hidden flex flex-col lg:flex-row lg:items-center justify-between gap-4 rounded-2xl border border-stone-200/90 dark:border-emerald-950/70 bg-gradient-to-r from-white via-white to-emerald-50/40 dark:from-[#121C19] dark:via-[#121C19] dark:to-emerald-950/30 p-4 sm:p-5">
        <div className="space-y-1">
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

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={onDetectGps}
            disabled={isLocating}
            className="min-h-[44px] inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border border-stone-200 dark:border-emerald-900/70 bg-stone-50 dark:bg-[#0F1815] text-xs sm:text-sm font-medium text-stone-700 dark:text-stone-200 hover:bg-stone-100 dark:hover:bg-emerald-950/60 transition-colors whitespace-nowrap shrink-0"
          >
            <MapPin className="w-4 h-4 text-emerald-700 dark:text-emerald-400" />
            <span>{isLocating ? 'অবস্থান নির্ণয় হচ্ছে...' : 'জিপিএস অবস্থান'}</span>
          </button>

          <button
            type="button"
            onClick={onOpenSettings}
            className="min-h-[44px] inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 dark:bg-emerald-600 dark:hover:bg-emerald-500 text-white text-xs sm:text-sm font-medium transition-colors whitespace-nowrap shrink-0 shadow-sm"
          >
            <SlidersHorizontal className="w-4 h-4" />
            <span>ড্যাশবোর্ড সাজান</span>
          </button>
        </div>
      </div>

      {/* Hero Focal Anchor: Live Prayer Arc & Countdown + 5 Daily Prayer Strip */}
      {widgets.showPrayerArc && (
        <section className="relative overflow-hidden rounded-3xl border border-emerald-900/20 dark:border-emerald-800/40 bg-[#0D2B22] text-white shadow-lg shadow-emerald-950/10">
          <img
            src="/src/assets/images/mosque_twilight_hero_1795730499725.jpg"
            alt="মসজিদের গোধূলি দৃশ্য"
            referrerPolicy="no-referrer"
            className="absolute inset-0 w-full h-full object-cover opacity-50"
          />
          <div className="absolute inset-0 bg-gradient-to-br from-[#061A14]/95 via-[#0B2D22]/85 to-[#08221A]/90" />
          <svg
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 w-full h-full opacity-[0.05]"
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

          <div className="relative z-10 p-5 sm:p-7 space-y-6">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
              {/* Left: Current & Next Prayer Info */}
              <div className="lg:col-span-7 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2 text-xs sm:text-sm text-emerald-200/90">
                    <span>বর্তমান ওয়াক্ত: {schedule.currentPrayerNameBn}</span>
                    <span aria-hidden="true">·</span>
                    <span>পরবর্তী: {schedule.nextPrayerNameBn}</span>
                    <span aria-hidden="true">·</span>
                    <span className="tabular-nums">{formatShortTimeBn(schedule.nextPrayerTime, use24Hour, city.timeZone)}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => onNavigate('prayers')}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white/10 hover:bg-white/20 border border-white/15 text-[11px] font-medium text-emerald-100 transition-colors whitespace-nowrap"
                  >
                    {alarmEnabled ? (
                      <Bell className="w-3.5 h-3.5 text-amber-300" />
                    ) : (
                      <BellOff className="w-3.5 h-3.5 text-emerald-200/70" />
                    )}
                    <span>{alarmEnabled ? 'নামাজের এলার্ম চালু' : 'এলার্ম সেট করুন'}</span>
                  </button>
                </div>

                <div>
                  <p className="text-xs text-emerald-200/80 mb-1">
                    {schedule.nextPrayerNameBn} ওয়াক্ত শুরু হতে বাকি
                  </p>
                  <p className="text-2xl sm:text-4xl font-bold tracking-tight text-white font-mono-nums tabular-nums">
                    {formatCountdownBn(schedule.remainingMs)}
                  </p>
                </div>

                {/* Progress Bar */}
                <div className="space-y-2 max-w-xl">
                  <div className="h-2 w-full rounded-full bg-white/15 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-emerald-400 transition-all duration-300"
                      style={{width: `${Math.round(schedule.arcProgress * 100)}%`}}
                    />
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

              {/* Right: Solar/Lunar Arc Visualization */}
              <div className="lg:col-span-5 flex flex-col items-center justify-center">
                <div className="w-full max-w-[320px] rounded-2xl bg-white/10 backdrop-blur-md border border-white/15 p-4">
                  <svg viewBox="0 0 320 148" className="w-full h-auto overflow-visible" aria-hidden="true">
                    <path
                      d="M 40 128 A 120 104 0 0 1 280 128"
                      fill="none"
                      stroke="rgba(255,255,255,0.22)"
                      strokeWidth="2.5"
                      strokeDasharray="5 5"
                    />
                    <path
                      d="M 40 128 A 120 104 0 0 1 280 128"
                      fill="none"
                      stroke="#34D399"
                      strokeWidth="3"
                      strokeDasharray={`${Math.round(schedule.arcProgress * 353)} 400`}
                    />
                    <circle cx={markerX} cy={markerY} r="9" fill="#FBBF24" />
                    <circle cx={markerX} cy={markerY} r="14" fill="rgba(251, 191, 36, 0.25)" />
                    <text x="160" y="76" textAnchor="middle" fill="#ECFDF5" fontSize="13" fontWeight="600">
                      {schedule.currentPrayerNameBn}
                    </text>
                    <text x="160" y="96" textAnchor="middle" fill="#A7F3D0" fontSize="11">
                      {toBengaliDigits(Math.round(schedule.arcProgress * 100))}% অতিবাহিত
                    </text>
                  </svg>
                  <div className="flex items-center justify-between text-[11px] text-emerald-100/80 pt-1 border-t border-white/10 tabular-nums">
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
                    className={`min-h-[56px] text-left rounded-xl px-3.5 py-2.5 transition-colors border ${
                      isActive
                        ? 'bg-emerald-500/25 border-emerald-300/70 text-white'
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

      {/* Special Amal Banner (Surah Al-Kahf / Daily Inspiration) */}
      {widgets.showSpecialAmal && (
        <section className="rounded-2xl border border-stone-200/90 dark:border-emerald-950/70 bg-white dark:bg-[#121C19] overflow-hidden">
          <div className="grid grid-cols-1 md:grid-cols-12 items-stretch">
            <div className="md:col-span-8 p-5 sm:p-6 flex flex-col justify-between gap-4">
              <div className="space-y-1.5">
                <p className="text-xs font-medium text-emerald-700 dark:text-emerald-400">
                  {isFriday ? "জুমু'আর দিনের বিশেষ আমল" : 'নিয়মিত কুরআনের আমল'}
                </p>
                <h2 className="text-lg sm:text-xl font-bold text-stone-900 dark:text-stone-100 text-balance">
                  সূরা আল-কাহফ তিলাওয়াত করুন ও বেশি বেশি দরূদ পড়ুন
                </h2>
                <p className="text-sm text-stone-600 dark:text-stone-300 leading-relaxed max-w-2xl">
                  রাসূলুল্লাহ (সা.) বলেছেন: যে ব্যক্তি জুমুআর দিনে সূরা কাহফ তিলাওয়াত করবে, তার জন্য দুই জুমুআর মধ্যবর্তী সময় নূর দ্বারা আলোকিত থাকবে।
                </p>
              </div>
              <div>
                <button
                  type="button"
                  onClick={() => onNavigate('quran', {surahId: 18})}
                  className="min-h-[44px] inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 dark:bg-emerald-600 dark:hover:bg-emerald-500 text-white text-sm font-medium transition-colors whitespace-nowrap"
                >
                  <span>সূরা কাহফ পড়ুন</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="md:col-span-4 relative min-h-[140px] flex items-center justify-center p-6 bg-emerald-50/70 dark:bg-[#0E1A16]">
              <img
                src="/src/assets/images/quran_emerald_banner_1795730499414.jpg"
                alt="ইসলামিক জ্যামিতিক নকশা"
                referrerPolicy="no-referrer"
                className="absolute inset-0 w-full h-full object-cover opacity-35 dark:opacity-20"
              />
              <div className="relative z-10 text-center">
                <p className="font-arabic text-3xl sm:text-4xl font-bold text-emerald-900 dark:text-emerald-200">
                  سُورَةُ الْكَهْفِ
                </p>
                <p className="text-xs font-medium text-emerald-800 dark:text-emerald-300 mt-1">
                  সূরা নং ১৮ · ১১০ আয়াত
                </p>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* Dua of the Day & Daily Amal Notification Card */}
      {widgets.showDuaOfTheDay !== false && (
        <DuaOfTheDayCard timeZone={city.timeZone} onNavigate={onNavigate} />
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
                  className="group min-h-[112px] flex flex-col items-start justify-between p-4 rounded-2xl border border-stone-200/90 dark:border-emerald-950/70 bg-white dark:bg-[#121C19] hover:border-emerald-600/50 dark:hover:border-emerald-500/50 hover:-translate-y-0.5 hover:shadow-sm transition-all duration-200 text-left"
                >
                  <span
                    className={`w-10 h-10 rounded-xl flex items-center justify-center transition-transform group-hover:scale-105 ${feat.accentClass}`}
                  >
                    {feat.icon}
                  </span>
                  <div className="mt-3 w-full">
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
          <section className={widgets.showQuickGrid ? 'lg:col-span-5' : 'lg:col-span-12'}>
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-lg font-bold text-stone-900 dark:text-stone-100">
                দৈনিক আমল ট্র্যাকার
              </h2>
              <span className="text-xs font-medium text-emerald-700 dark:text-emerald-400 tabular-nums">
                {toBengaliDigits(completedAmals)}/{toBengaliDigits(totalAmals)} সম্পন্ন ({toBengaliDigits(amalPercent)}%)
              </span>
            </div>

            <div className="rounded-2xl border border-stone-200/90 dark:border-emerald-950/70 bg-white dark:bg-[#121C19] p-4 sm:p-5 space-y-4">
              <div className="h-2 w-full rounded-full bg-stone-100 dark:bg-emerald-950 overflow-hidden">
                <div
                  className="h-full rounded-full bg-emerald-600 dark:bg-emerald-400 transition-all duration-300"
                  style={{width: `${amalPercent}%`}}
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {AMAL_ITEMS.map((item) => {
                  const checked = amalRecord[item.key];
                  return (
                    <button
                      key={item.key}
                      type="button"
                      onClick={() => onToggleAmal(item.key)}
                      className={`min-h-[44px] flex items-center justify-between gap-2 px-3 py-2 rounded-xl border text-left transition-colors ${
                        checked
                          ? 'bg-emerald-50/80 dark:bg-emerald-950/60 border-emerald-200 dark:border-emerald-800 text-emerald-900 dark:text-emerald-100'
                          : 'bg-stone-50/60 dark:bg-[#0F1815] border-stone-200/80 dark:border-emerald-950/60 text-stone-700 dark:text-stone-300 hover:bg-stone-100 dark:hover:bg-emerald-950/30'
                      }`}
                    >
                      <span className="text-xs sm:text-sm font-medium truncate">{item.labelBn}</span>
                      <span
                        className={`w-5 h-5 rounded-md flex items-center justify-center shrink-0 border ${
                          checked
                            ? 'bg-emerald-600 border-emerald-600 text-white'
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

      {/* New Islamic Knowledge & Practice Strip */}
      {widgets.showQuickGrid && (
        <section>
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-lg font-bold text-stone-900 dark:text-stone-100">
              দ্বীনি শিক্ষা ও আমল
            </h2>
            <span className="text-xs text-stone-500 dark:text-stone-400">
              গাইড, হিসাব ও জ্ঞান চর্চা
            </span>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
            {[
              {
                id: 'asmaulhusna' as AppTab,
                title: 'আল্লাহর ৯৯ নাম',
                subtitle: 'অর্থ ও অডিও উচ্চারণ',
                icon: <Sparkles className="w-5 h-5" />,
                accent: 'bg-amber-50 text-amber-700 dark:bg-amber-950/70 dark:text-amber-300',
              },
              {
                id: 'qaza' as AppTab,
                title: 'কাযা হিসাব',
                subtitle: 'নামাজ ও রোজা ট্র্যাকার',
                icon: <ListChecks className="w-5 h-5" />,
                accent: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/80 dark:text-emerald-300',
              },
              {
                id: 'salahguide' as AppTab,
                title: 'নামাজ ও ওজু শিক্ষা',
                subtitle: 'ওজু, গোসল ও রাকাত',
                icon: <BookOpenCheck className="w-5 h-5" />,
                accent: 'bg-teal-50 text-teal-700 dark:bg-teal-950/80 dark:text-teal-300',
              },
              {
                id: 'quizhadith' as AppTab,
                title: 'কুইজ ও হাদিস',
                subtitle: 'ইসলামিক প্রশ্নোত্তর',
                icon: <HelpCircle className="w-5 h-5" />,
                accent: 'bg-sky-50 text-sky-700 dark:bg-sky-950/70 dark:text-sky-300',
              },
              {
                id: 'hajjguide' as AppTab,
                title: 'হজ, উমরাহ ও ফিতরা',
                subtitle: 'মানাসিক ও কুরবানি গাইড',
                icon: <Tent className="w-5 h-5" />,
                accent: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/80 dark:text-emerald-300',
              },
            ].map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => onNavigate(item.id)}
                className="group min-h-[104px] flex flex-col items-start justify-between p-4 rounded-2xl border border-stone-200/90 dark:border-emerald-950/70 bg-white dark:bg-[#121C19] hover:border-emerald-600/50 dark:hover:border-emerald-500/50 hover:-translate-y-0.5 hover:shadow-sm transition-all duration-200 text-left"
              >
                <span
                  className={`w-10 h-10 rounded-xl flex items-center justify-center transition-transform group-hover:scale-105 ${item.accent}`}
                >
                  {item.icon}
                </span>
                <div className="mt-3 w-full">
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
        <section className="rounded-2xl border border-stone-200/90 dark:border-emerald-950/70 bg-white dark:bg-[#121C19] p-5 sm:p-6">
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
                  className="min-h-[40px] inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 dark:bg-emerald-600 dark:hover:bg-emerald-500 text-white text-xs sm:text-sm font-medium transition-colors whitespace-nowrap"
                >
                  <RotateCw className="w-3.5 h-3.5" />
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
                            className={`w-full rounded-t-md transition-all ${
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

      {/* Daily Hadith Inspiration */}
      {widgets.showDailyHadith && (
        <section className="rounded-2xl border border-stone-200/90 dark:border-emerald-950/70 bg-white dark:bg-[#121C19] p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-stone-500 dark:text-stone-400 mb-3">
            <span>আজকের হাদীস</span>
            <span>{dailyHadith.source}</span>
          </div>
          <p className="font-arabic text-xl sm:text-2xl text-emerald-900 dark:text-emerald-200 text-right mb-3">
            {dailyHadith.arabic}
          </p>
          <p className="text-sm sm:text-base text-stone-800 dark:text-stone-200 leading-relaxed font-medium">
            “{dailyHadith.textBn}”
          </p>
        </section>
      )}

      {/* Opt-in Rewarded Ad Card (Native AdMob Rewarded Video) */}
      {adsEnabled && nativeAdMob && (
        <section className="rounded-2xl border border-emerald-200/90 dark:border-emerald-900/70 bg-gradient-to-r from-emerald-50/90 to-amber-50/60 dark:from-emerald-950/40 dark:to-[#121C19] p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3.5">
          <div className="space-y-1 min-w-0">
            <div className="flex items-center gap-2 text-xs font-semibold text-emerald-800 dark:text-emerald-300">
              <Video className="w-4 h-4 shrink-0" />
              <span>অ্যাড-ফ্রি রিডিং ও অ্যাপ সাপোর্ট</span>
            </div>
            <p className="text-xs sm:text-sm text-stone-700 dark:text-stone-300 leading-relaxed">
              {adFreeMins > 0
                ? `বর্তমানে অ্যাড-ফ্রি মোড চালু আছে (আরও প্রায় ${toBengaliDigits(adFreeMins)} মিনিট বাকি)।`
                : 'একটি ছোট ভিডিও বিজ্ঞাপন দেখে ১৫ মিনিটের জন্য বিরতিহীন অ্যাড-ফ্রি মোড চালু করুন।'}
            </p>
            {rewardStatusMsg && (
              <p className="text-[11px] font-medium text-emerald-700 dark:text-emerald-400">
                {rewardStatusMsg}
              </p>
            )}
          </div>
          <button
            type="button"
            disabled={rewardLoading}
            onClick={() => void handleWatchRewardedAd()}
            className="min-h-[42px] inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs sm:text-sm font-semibold disabled:opacity-60 whitespace-nowrap shrink-0 transition-colors"
          >
            <Video className="w-4 h-4" />
            <span>{rewardLoading ? 'লোড হচ্ছে...' : 'ভিডিও বিজ্ঞাপন দেখুন'}</span>
          </button>
        </section>
      )}

      {/* Publisher Ad Placement */}
      <AdBanner variant="inline" />
    </div>
  );
};
