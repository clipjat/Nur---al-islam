import React, {useMemo, useState} from 'react';
import {
  AlertTriangle,
  Check,
  Clock,
  Moon,
  RotateCcw,
  Sparkles,
  Sun,
} from 'lucide-react';
import {CityLocation, ComputedPrayerSchedule} from '../types/islamic';
import {
  formatShortTimeBn,
  getDatePartsInTimeZone,
  toBengaliDigits,
} from '../utils/bengali';

interface SunnahRoutineViewProps {
  now: Date;
  city: CityLocation;
  schedule: ComputedPrayerSchedule;
  use24Hour: boolean;
}

interface SunnahHabitItem {
  id: string;
  titleBn: string;
  timeSlotBn: string;
  virtueBn: string;
}

const SUNNAH_HABITS: SunnahHabitItem[] = [
  {
    id: 'miswak',
    titleBn: 'প্রতি অযুর আগে ও ঘুম থেকে উঠে মিসওয়াক করা',
    timeSlotBn: 'সারাদিন',
    virtueBn: 'মুখের পবিত্রতা ও আল্লাহর সন্তুষ্টি অর্জনের অন্যতম প্রিয় সুন্নাহ।',
  },
  {
    id: 'ayatul-kursi',
    titleBn: 'প্রতি ফরজ নামাজের পর আয়াতুল কুরসি পাঠ',
    timeSlotBn: '৫ ওয়াক্ত নামাজের পর',
    virtueBn: 'জান্নাতে প্রবেশের মাঝে একমাত্র বাধা থাকে মৃত্যু (সহীহ নাসাঈ)।',
  },
  {
    id: 'ishraq-duha',
    titleBn: 'ইশরাক বা চাশতের (দুহা) কমপক্ষে ২ রাকাত নফল নামাজ',
    timeSlotBn: 'সকাল',
    virtueBn: 'শরীরের ৩৬০টি জোড়ার সদকার সমান সওয়াব আদায় হয়।',
  },
  {
    id: 'morning-evening-qul',
    titleBn: 'সকাল-সন্ধ্যায় ৩ কুল (ইখলাস, ফালাক, নাস) ৩ বার করে পড়া',
    timeSlotBn: 'ফজর ও মাগরিবের পর',
    virtueBn: 'সব ধরনের অনিষ্ট ও ক্ষতি থেকে নিরাপত্তার জন্য যথেষ্ট হয়।',
  },
  {
    id: 'tasbih-fatimi',
    titleBn: 'নামাজের পর ৩৩ সুবহানাল্লাহ, ৩৩ আলহামদুলিল্লাহ, ৩৪ আল্লাহু আকবার',
    timeSlotBn: 'ফরজ নামাজের পর',
    virtueBn: 'গুনাহ মাফ ও অন্তরের প্রশান্তি লাভের পরীক্ষিত আমল।',
  },
  {
    id: 'surah-mulk',
    titleBn: 'ঘুমানোর আগে সূরা আল-মুলক ও সূরা বাকারার শেষ ২ আয়াত পাঠ',
    timeSlotBn: 'রাত (ঘুমানোর আগে)',
    virtueBn: 'কবরের আজাব থেকে সুরক্ষা ও রাতের নিরাপত্তার বিশেষ আমল।',
  },
  {
    id: 'wudu-sleep',
    titleBn: 'অযু অবস্থায় ডান কাতে কেবলামুখী হয়ে শয়ন ও দোয়া পড়া',
    timeSlotBn: 'রাত',
    virtueBn: 'রাতে ফেরেশতা বান্দার জন্য ক্ষমা প্রার্থনা করতে থাকেন।',
  },
  {
    id: 'istighfar-100',
    titleBn: 'দৈনিক কমপক্ষে ১০০ বার ইস্তিগফার ও দরূদ শরীফ পাঠ',
    timeSlotBn: 'যেকোনো সময়',
    virtueBn: 'রিজিক প্রশস্ত হওয়া, দুশ্চিন্তা দূর হওয়া ও রাসূল (সা.)-এর শাফাআত লাভ।',
  },
];

const SUNNAH_STORAGE_KEY = 'noor_sunnah_routine_v1';

function getDateKey(d: Date, timeZone: string): string {
  const parts = getDatePartsInTimeZone(d, timeZone);
  return `${parts.year}-${String(parts.month).padStart(2, '0')}-${String(parts.day).padStart(2, '0')}`;
}

export const SunnahRoutineView: React.FC<SunnahRoutineViewProps> = ({
  now,
  city,
  schedule,
  use24Hour,
}) => {
  const todayKey = getDateKey(now, city.timeZone);
  const nowMs = now.getTime();

  const [checkedByDate, setCheckedByDate] = useState<Record<string, Record<string, boolean>>>(() => {
    try {
      const raw = localStorage.getItem(SUNNAH_STORAGE_KEY);
      return raw ? JSON.parse(raw) : {};
    } catch {
      return {};
    }
  });

  const todayChecks = checkedByDate[todayKey] || {};
  const completedCount = SUNNAH_HABITS.filter((item) => Boolean(todayChecks[item.id])).length;
  const progressPct = Math.round((completedCount / SUNNAH_HABITS.length) * 100);

  const toggleHabit = (id: string) => {
    setCheckedByDate((prev) => {
      const current = prev[todayKey] || {};
      const next = {
        ...prev,
        [todayKey]: {...current, [id]: !current[id]},
      };
      try {
        localStorage.setItem(SUNNAH_STORAGE_KEY, JSON.stringify(next));
      } catch {
        // ignore storage errors
      }
      return next;
    });
  };

  const resetTodayChecks = () => {
    setCheckedByDate((prev) => {
      const next = {...prev, [todayKey]: {}};
      try {
        localStorage.setItem(SUNNAH_STORAGE_KEY, JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });
  };

  const forbiddenWindows = useMemo(() => {
    const sunriseStart = schedule.sunrise;
    const sunriseEnd = new Date(schedule.sunrise.getTime() + 15 * 60000);

    const zawalStart = new Date(schedule.dhuhr.getTime() - 10 * 60000);
    const zawalEnd = schedule.dhuhr;

    const sunsetStart = new Date(schedule.maghrib.getTime() - 15 * 60000);
    const sunsetEnd = schedule.maghrib;

    return [
      {
        id: 'sunrise',
        titleBn: 'সূর্যোদয়ের সময়',
        start: sunriseStart,
        end: sunriseEnd,
        noteBn: 'সূর্য সম্পূর্ণ উদিত না হওয়া পর্যন্ত (প্রায় ১৫ মিনিট) কোনো নফল বা কাযা নামাজ পড়া নিষিদ্ধ।',
      },
      {
        id: 'zawal',
        titleBn: 'ঠিক দ্বিপ্রহর (যাওয়াল)',
        start: zawalStart,
        end: zawalEnd,
        noteBn: 'সূর্য মাথার ঠিক ওপরে অবস্থানকালে (যোহরের আগের প্রায় ১০ মিনিট) নামাজ পড়া মাকরূহ।',
      },
      {
        id: 'sunset',
        titleBn: 'সূর্যাস্তের সময়',
        start: sunsetStart,
        end: sunsetEnd,
        noteBn: 'সূর্য অস্ত যাওয়ার আগে হলুদ বর্ণ ধারণ করলে (তবে ওই দিনের আসর না পড়লে তা পড়া যাবে)।',
      },
    ];
  }, [schedule]);

  const nafalWindows = useMemo(() => {
    const ishraqStart = schedule.ishraq;
    const ishraqEnd = new Date(schedule.ishraq.getTime() + 45 * 60000);
    const duhaStart = ishraqEnd;
    const duhaEnd = new Date(schedule.dhuhr.getTime() - 15 * 60000);
    const awwabinStart = new Date(schedule.maghrib.getTime() + 15 * 60000);
    const awwabinEnd = new Date(schedule.isha.getTime() - 10 * 60000);
    const tahajjudStart = schedule.midnight;
    const tahajjudEnd = schedule.tahajjudEnd;

    return [
      {
        id: 'tahajjud',
        titleBn: 'তাহাজ্জুদ (রাতের শেষাংশ)',
        rakatBn: '২ থেকে ৮/১২ রাকাত',
        start: tahajjudStart,
        end: tahajjudEnd,
        virtueBn: 'ফরজের পর সর্বোত্তম নফল নামাজ; দোয়া কবুলের বিশেষ সময়।',
      },
      {
        id: 'ishraq',
        titleBn: 'ইশরাকের নামাজ',
        rakatBn: '২ বা ৪ রাকাত',
        start: ishraqStart,
        end: ishraqEnd,
        virtueBn: 'ফজরের পর জিকিরে বসে সূর্যোদয়ের ১৫–২০ মিনিট পর আদায় করলে হজ ও উমরার সমতুল্য সওয়াব।',
      },
      {
        id: 'duha',
        titleBn: 'চাশত / সালাতুদ দুহা',
        rakatBn: '২ থেকে ৮ রাকাত',
        start: duhaStart,
        end: duhaEnd,
        virtueBn: 'সদকার হক আদায় ও সারাদিনের বরকত লাভের উত্তম নফল সালাত।',
      },
      {
        id: 'awwabin',
        titleBn: 'আওয়াবীন নামাজ',
        rakatBn: '৬ রাকাত',
        start: awwabinStart,
        end: awwabinEnd,
        virtueBn: 'মাগরিবের ফরজ ও সুন্নতের পর ইশার ওয়াক্তের আগে আদায়যোগ্য নফল নামাজ।',
      },
    ];
  }, [schedule]);

  const activeForbidden = forbiddenWindows.find(
    (w) => nowMs >= w.start.getTime() && nowMs <= w.end.getTime()
  );

  return (
    <div className="space-y-6">
      {/* Header Summary */}
      <section className="rounded-2xl border border-stone-200/90 dark:border-emerald-950/70 bg-white dark:bg-[#121C19] p-5 sm:p-6 space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <p className="text-xs font-medium text-emerald-700 dark:text-emerald-400">
              সুন্নাহ জীবনযাপন · {city.nameBn}
            </p>
            <h1 className="text-xl sm:text-2xl font-bold text-stone-900 dark:text-stone-50 mt-0.5">
              নফল ও নিষিদ্ধ ওয়াক্ত এবং সুন্নাহ রুটিন
            </h1>
          </div>
          <div className="text-xs sm:text-sm font-semibold text-emerald-700 dark:text-emerald-400 tabular-nums">
            আজকের সুন্নাহ: {toBengaliDigits(completedCount)}/{toBengaliDigits(SUNNAH_HABITS.length)} ({toBengaliDigits(progressPct)}%)
          </div>
        </div>

        {activeForbidden && (
          <div className="rounded-xl border border-rose-300 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/40 px-4 py-3 flex items-start gap-3 text-xs sm:text-sm text-rose-900 dark:text-rose-200">
            <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-rose-600 dark:text-rose-400" />
            <div>
              <p className="font-bold">এখন নামাজের নিষিদ্ধ (মাকরূহ) সময় চলছে: {activeForbidden.titleBn}</p>
              <p className="text-xs opacity-90 mt-0.5">{activeForbidden.noteBn}</p>
            </div>
          </div>
        )}
      </section>

      {/* Nafal & Forbidden Prayer Windows */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Nafal Windows */}
        <section className="lg:col-span-7 rounded-2xl border border-stone-200/90 dark:border-emerald-950/70 bg-white dark:bg-[#121C19] p-5 sm:p-6 space-y-4">
          <div className="flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-emerald-700 dark:text-emerald-400" />
            <h2 className="text-lg font-bold text-stone-900 dark:text-stone-100">
              আজকের নফল নামাজের উত্তম সময়সূচি
            </h2>
          </div>

          <div className="space-y-3">
            {nafalWindows.map((win) => {
              const isActive = nowMs >= win.start.getTime() && nowMs <= win.end.getTime();
              return (
                <div
                  key={win.id}
                  className={`rounded-xl border p-4 space-y-1.5 transition-colors ${
                    isActive
                      ? 'bg-emerald-50/90 dark:bg-emerald-950/50 border-emerald-500'
                      : 'bg-stone-50/70 dark:bg-[#0F1815] border-stone-200/80 dark:border-emerald-950/60'
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      {win.id === 'tahajjud' || win.id === 'awwabin' ? (
                        <Moon className="w-4 h-4 text-emerald-700 dark:text-emerald-400 shrink-0" />
                      ) : (
                        <Sun className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />
                      )}
                      <h3 className="text-sm font-bold text-stone-900 dark:text-stone-100">
                        {win.titleBn}
                      </h3>
                    </div>
                    <span className="text-xs font-semibold text-emerald-700 dark:text-emerald-400 tabular-nums">
                      {formatShortTimeBn(win.start, use24Hour, city.timeZone)} –{' '}
                      {formatShortTimeBn(win.end, use24Hour, city.timeZone)}
                      {isActive ? ' · এখন চলমান' : ''}
                    </span>
                  </div>
                  <p className="text-xs text-stone-500 dark:text-stone-400">
                    রাকাত: {win.rakatBn}
                  </p>
                  <p className="text-xs text-stone-600 dark:text-stone-300 leading-relaxed">
                    {win.virtueBn}
                  </p>
                </div>
              );
            })}
          </div>
        </section>

        {/* 3 Forbidden (Makruh) Windows */}
        <section className="lg:col-span-5 rounded-2xl border border-stone-200/90 dark:border-emerald-950/70 bg-white dark:bg-[#121C19] p-5 sm:p-6 space-y-4">
          <div className="flex items-center gap-2">
            <Clock className="w-4 h-4 text-rose-600 dark:text-rose-400" />
            <h2 className="text-lg font-bold text-stone-900 dark:text-stone-100">
              নামাজের ৩টি নিষিদ্ধ (মাকরূহ) সময়
            </h2>
          </div>

          <div className="space-y-3">
            {forbiddenWindows.map((win) => {
              const isActive = nowMs >= win.start.getTime() && nowMs <= win.end.getTime();
              return (
                <div
                  key={win.id}
                  className={`rounded-xl border p-4 space-y-1.5 ${
                    isActive
                      ? 'bg-rose-50 dark:bg-rose-950/40 border-rose-400'
                      : 'bg-stone-50/70 dark:bg-[#0F1815] border-stone-200/80 dark:border-emerald-950/60'
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="text-sm font-bold text-stone-900 dark:text-stone-100">
                      {win.titleBn}
                    </h3>
                    <span className="text-xs font-semibold text-rose-700 dark:text-rose-400 tabular-nums">
                      {formatShortTimeBn(win.start, use24Hour, city.timeZone)} –{' '}
                      {formatShortTimeBn(win.end, use24Hour, city.timeZone)}
                    </span>
                  </div>
                  <p className="text-xs text-stone-600 dark:text-stone-300 leading-relaxed">
                    {win.noteBn}
                  </p>
                </div>
              );
            })}
          </div>
        </section>
      </div>

      {/* Daily Masnoon Sunnah Routine Checklist */}
      <section className="rounded-2xl border border-stone-200/90 dark:border-emerald-950/70 bg-white dark:bg-[#121C19] p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold text-stone-900 dark:text-stone-100">
              দৈনিক মাসনূন সুন্নাহ চেকলিস্ট
            </h2>
            <p className="text-xs text-stone-500 dark:text-stone-400 mt-0.5">
              প্রতিদিন রাসূলুল্লাহ (সা.)-এর এই সহজ সুন্নাহগুলো চর্চা করুন।
            </p>
          </div>
          {completedCount > 0 && (
            <button
              type="button"
              onClick={resetTodayChecks}
              className="min-h-[38px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-stone-200 dark:border-emerald-900/70 text-xs font-medium text-stone-600 dark:text-stone-300 hover:bg-stone-100 dark:hover:bg-emerald-950/50 transition-colors"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>আজকের তালিকা রিসেট</span>
            </button>
          )}
        </div>

        <div className="h-2 w-full rounded-full bg-stone-100 dark:bg-emerald-950 overflow-hidden">
          <div
            className="h-full rounded-full bg-emerald-600 dark:bg-emerald-400 transition-all duration-300"
            style={{width: `${progressPct}%`}}
          />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {SUNNAH_HABITS.map((item) => {
            const done = Boolean(todayChecks[item.id]);
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => toggleHabit(item.id)}
                className={`min-h-[76px] p-4 rounded-xl border text-left flex items-start justify-between gap-3 transition-colors ${
                  done
                    ? 'bg-emerald-50/80 dark:bg-emerald-950/50 border-emerald-300 dark:border-emerald-800'
                    : 'bg-stone-50/70 dark:bg-[#0F1815] border-stone-200/80 dark:border-emerald-950/60 hover:border-emerald-500/60'
                }`}
              >
                <div className="space-y-1 min-w-0">
                  <p className="text-xs font-medium text-emerald-700 dark:text-emerald-400">
                    {item.timeSlotBn}
                  </p>
                  <p className="text-sm font-semibold text-stone-900 dark:text-stone-100 leading-snug">
                    {item.titleBn}
                  </p>
                  <p className="text-xs text-stone-500 dark:text-stone-400 leading-relaxed">
                    {item.virtueBn}
                  </p>
                </div>
                <span
                  className={`w-6 h-6 rounded-lg flex items-center justify-center shrink-0 mt-0.5 border ${
                    done
                      ? 'bg-emerald-600 border-emerald-600 text-white'
                      : 'border-stone-300 dark:border-stone-600 bg-white dark:bg-transparent'
                  }`}
                >
                  {done && <Check className="w-4 h-4" />}
                </span>
              </button>
            );
          })}
        </div>
      </section>
    </div>
  );
};
