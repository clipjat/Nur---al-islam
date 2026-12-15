import React, {useEffect, useMemo, useState} from 'react';
import {
  Calendar,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Moon,
  Sparkles,
  Sun,
} from 'lucide-react';
import {CityLocation} from '../types/islamic';
import {
  HIJRI_OFFSET_UPDATED_EVENT,
  formatGregorianDateBn,
  getBengaliCalendarDate,
  getDatePartsInTimeZone,
  getHijriDateBn,
  loadHijriDayOffset,
  saveHijriDayOffset,
  toBengaliDigits,
} from '../utils/bengali';

interface IslamicCalendarViewProps {
  now: Date;
  city: CityLocation;
}

interface IslamicEventDef {
  monthIndex: number; // 0 = Muharram, 11 = Dhul Hijjah
  day: number;
  titleBn: string;
  significanceBn: string;
}

const ISLAMIC_EVENTS: IslamicEventDef[] = [
  {
    monthIndex: 0,
    day: 1,
    titleBn: 'হিজরি নববর্ষ',
    significanceBn: 'ইসলামিক হিজরি বর্ষের সূচনা ও নতুন বছরে নেক আমলের সংকল্প।',
  },
  {
    monthIndex: 0,
    day: 10,
    titleBn: 'পবিত্র আশুরা',
    significanceBn: '৯ ও ১০ অথবা ১০ ও ১১ মহররম নফল রোজা রাখা সুন্নাহ ও অত্যন্ত ফজিলতপূর্ণ।',
  },
  {
    monthIndex: 2,
    day: 12,
    titleBn: 'ঈদে মিলাদুন্নবী / সীরাত স্মরণ',
    significanceBn: 'রাসূলুল্লাহ (সা.)-এর জীবনাদর্শ, সুন্নাহ ও বেশি বেশি দরূদ শরীফ পাঠের দিন।',
  },
  {
    monthIndex: 6,
    day: 27,
    titleBn: 'শবে মেরাজ স্মরণ',
    significanceBn: 'পাঁচ ওয়াক্ত সালাতের ফরজিয়াত ও আল্লাহর নৈকট্য লাভের তাৎপর্যপূর্ণ রাত।',
  },
  {
    monthIndex: 7,
    day: 15,
    titleBn: 'শবে বরাত (মধ্য শাবান)',
    significanceBn: 'ক্ষমা প্রার্থনা, নফল ইবাদত এবং আইয়ামে বীজের রোজা পালনের ফজিলত।',
  },
  {
    monthIndex: 8,
    day: 1,
    titleBn: 'পবিত্র রমজান শুরু',
    significanceBn: 'ফরজ সিয়াম, তারাবীহ ও কুরআন তিলাওয়াতের বরকতময় মাসের সূচনা।',
  },
  {
    monthIndex: 8,
    day: 27,
    titleBn: 'লাইলাতুল কদর (সম্ভাব্য)',
    significanceBn: 'রমজানের শেষ দশকের বিজোড় রাত্রিগুলোতে হাজার মাসের চেয়ে উত্তম রজনী অন্বেষণ।',
  },
  {
    monthIndex: 9,
    day: 1,
    titleBn: 'ঈদুল ফিতর',
    significanceBn: 'সাদাকাতুল ফিতর আদায়, ঈদের নামাজ ও মুসলিম উম্মাহর আনন্দ উৎসব।',
  },
  {
    monthIndex: 11,
    day: 9,
    titleBn: 'ইয়াওমে আরাফাহ',
    significanceBn: 'হজের মূল দিন; হাজী নন এমন ব্যক্তিদের জন্য এদিনের রোজা দুই বছরের গুনাহ মাফের উসিলা।',
  },
  {
    monthIndex: 11,
    day: 10,
    titleBn: 'ঈদুল আজহা',
    significanceBn: 'ঈদের সালাত ও ত্যাগের মহিমায় সামর্থ্যবানদের কুরবানি আদায়ের দিন।',
  },
];

const BN_MONTH_NAMES = [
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

const WEEKDAY_HEADERS_BN = ['রবি', 'সোম', 'মঙ্গল', 'বুধ', 'বৃহঃ', 'শুক্র', 'শনি'];

function formatDateInputValue(y: number, m: number, d: number): string {
  return `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
}

export const IslamicCalendarView: React.FC<IslamicCalendarViewProps> = ({now, city}) => {
  const todayParts = getDatePartsInTimeZone(now, city.timeZone);
  const [viewYear, setViewYear] = useState(todayParts.year);
  const [viewMonth, setViewMonth] = useState(todayParts.month); // 1-12
  const [selectedDay, setSelectedDay] = useState(todayParts.day);
  const [converterDateStr, setConverterDateStr] = useState(() =>
    formatDateInputValue(todayParts.year, todayParts.month, todayParts.day)
  );
  const [hijriOffset, setHijriOffset] = useState<number>(() => loadHijriDayOffset());

  useEffect(() => {
    const syncOffset = () => setHijriOffset(loadHijriDayOffset());
    window.addEventListener(HIJRI_OFFSET_UPDATED_EVENT, syncOffset);
    window.addEventListener('storage', syncOffset);
    return () => {
      window.removeEventListener(HIJRI_OFFSET_UPDATED_EVENT, syncOffset);
      window.removeEventListener('storage', syncOffset);
    };
  }, []);

  const adjustHijriOffset = (delta: number) => {
    const next = saveHijriDayOffset(hijriOffset + delta);
    setHijriOffset(next);
  };

  const todayHijri = useMemo(
    () => getHijriDateBn(now, city.timeZone, hijriOffset),
    [now, city.timeZone, hijriOffset]
  );
  const todayBangla = useMemo(() => getBengaliCalendarDate(now, city.timeZone), [now, city.timeZone]);

  const monthCells = useMemo(() => {
    const firstWeekday = new Date(Date.UTC(viewYear, viewMonth - 1, 1, 12, 0, 0)).getUTCDay();
    const daysInMonth = new Date(Date.UTC(viewYear, viewMonth, 0, 12, 0, 0)).getUTCDate();

    const cells: Array<{
      day: number;
      weekday: number;
      dateObj: Date;
      hijri: ReturnType<typeof getHijriDateBn>;
      bangla: ReturnType<typeof getBengaliCalendarDate>;
      specialEvent?: IslamicEventDef;
      isAyyamAlBeed: boolean;
      isSunnahFastDay: boolean;
      isFriday: boolean;
      isToday: boolean;
    } | null> = [];

    for (let i = 0; i < firstWeekday; i += 1) {
      cells.push(null);
    }

    for (let d = 1; d <= daysInMonth; d += 1) {
      const dateObj = new Date(Date.UTC(viewYear, viewMonth - 1, d, 12, 0, 0));
      const weekday = dateObj.getUTCDay();
      const hijri = getHijriDateBn(dateObj, 'UTC', hijriOffset);
      const bangla = getBengaliCalendarDate(dateObj, 'UTC');
      const specialEvent = ISLAMIC_EVENTS.find(
        (evt) => evt.monthIndex === hijri.monthIndex && evt.day === hijri.day
      );
      const isAyyamAlBeed = hijri.day === 13 || hijri.day === 14 || hijri.day === 15;
      const isSunnahFastDay = weekday === 1 || weekday === 4; // Monday / Thursday
      const isFriday = weekday === 5;
      const isToday =
        viewYear === todayParts.year && viewMonth === todayParts.month && d === todayParts.day;

      cells.push({
        day: d,
        weekday,
        dateObj,
        hijri,
        bangla,
        specialEvent,
        isAyyamAlBeed,
        isSunnahFastDay,
        isFriday,
        isToday,
      });
    }

    return cells;
  }, [viewYear, viewMonth, todayParts.year, todayParts.month, todayParts.day, hijriOffset]);

  const monthHijriSpan = useMemo(() => {
    const dayCells = monthCells.filter((c): c is NonNullable<typeof c> => c !== null);
    if (dayCells.length === 0) return '';
    const first = dayCells[0].hijri;
    const last = dayCells[dayCells.length - 1].hijri;
    if (first.monthIndex === last.monthIndex && first.year === last.year) {
      return `${first.monthName} ${toBengaliDigits(first.year)} হিজরি`;
    }
    if (first.year === last.year) {
      return `${first.monthName} – ${last.monthName} ${toBengaliDigits(first.year)} হিজরি`;
    }
    return `${first.monthName} ${toBengaliDigits(first.year)} – ${last.monthName} ${toBengaliDigits(last.year)} হিজরি`;
  }, [monthCells]);

  const selectedCell = useMemo(() => {
    const found = monthCells.find((c) => c && c.day === selectedDay);
    if (found) return found;
    return monthCells.find((c) => c !== null) || null;
  }, [monthCells, selectedDay]);

  const upcomingEvents = useMemo(() => {
    const baseUtc = Date.UTC(todayParts.year, todayParts.month - 1, todayParts.day, 12, 0, 0);
    const items: Array<{
      event: IslamicEventDef;
      daysLeft: number;
      gregorianStr: string;
      hijriStr: string;
    }> = [];
    const seen = new Set<string>();

    for (let offset = 0; offset <= 360; offset += 1) {
      const targetDate = new Date(baseUtc + offset * 86400000);
      const hijri = getHijriDateBn(targetDate, 'UTC', hijriOffset);
      const match = ISLAMIC_EVENTS.find(
        (evt) => evt.monthIndex === hijri.monthIndex && evt.day === hijri.day
      );
      if (match) {
        const key = `${match.monthIndex}-${match.day}`;
        if (!seen.has(key)) {
          seen.add(key);
          items.push({
            event: match,
            daysLeft: offset,
            gregorianStr: formatGregorianDateBn(targetDate, 'UTC'),
            hijriStr: `${toBengaliDigits(hijri.day)} ${hijri.monthName} ${toBengaliDigits(hijri.year)} হি.`,
          });
        }
      }
      if (items.length >= 6) break;
    }

    return items;
  }, [todayParts.year, todayParts.month, todayParts.day, hijriOffset]);

  const convertedDateInfo = useMemo(() => {
    const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(converterDateStr);
    if (!match) return null;
    const y = Number(match[1]);
    const m = Number(match[2]);
    const d = Number(match[3]);
    const target = new Date(Date.UTC(y, m - 1, d, 12, 0, 0));
    if (Number.isNaN(target.getTime())) return null;
    return {
      gregorian: formatGregorianDateBn(target, 'UTC'),
      hijri: getHijriDateBn(target, 'UTC', hijriOffset),
      bangla: getBengaliCalendarDate(target, 'UTC'),
    };
  }, [converterDateStr, hijriOffset]);

  const goPrevMonth = () => {
    if (viewMonth === 1) {
      setViewYear((y) => y - 1);
      setViewMonth(12);
    } else {
      setViewMonth((m) => m - 1);
    }
    setSelectedDay(1);
  };

  const goNextMonth = () => {
    if (viewMonth === 12) {
      setViewYear((y) => y + 1);
      setViewMonth(1);
    } else {
      setViewMonth((m) => m + 1);
    }
    setSelectedDay(1);
  };

  const goToday = () => {
    setViewYear(todayParts.year);
    setViewMonth(todayParts.month);
    setSelectedDay(todayParts.day);
  };

  return (
    <div className="space-y-6">
      {/* Today Header */}
      <section className="rounded-2xl border border-stone-200/90 dark:border-emerald-950/70 bg-white dark:bg-[#121C19] p-5 sm:p-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <p className="text-xs font-medium text-emerald-700 dark:text-emerald-400">
              হিজরি, বাংলা ও ইংরেজি দিনপঞ্জি · {city.nameBn}
            </p>
            <h1 className="text-xl sm:text-2xl font-bold text-stone-900 dark:text-stone-50">
              {todayHijri.formatted}
            </h1>
            <p className="text-xs sm:text-sm text-stone-600 dark:text-stone-300">
              {formatGregorianDateBn(now, city.timeZone)} · {todayBangla.formatted}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <div className="inline-flex items-center gap-1 rounded-xl border border-stone-200 dark:border-emerald-900/70 bg-stone-50 dark:bg-[#0F1815] p-1">
              <button
                type="button"
                onClick={() => adjustHijriOffset(-1)}
                disabled={hijriOffset <= -2}
                className="min-h-[34px] px-2.5 rounded-lg text-xs font-semibold text-stone-700 dark:text-stone-200 hover:bg-white dark:hover:bg-[#121C19] disabled:opacity-40"
                title="হিজরি তারিখ ১ দিন কমান"
              >
                -১ দিন
              </button>
              <span className="px-2 text-[11px] font-semibold text-emerald-700 dark:text-emerald-300 tabular-nums">
                {hijriOffset === 0
                  ? 'হিজরি সঠিক'
                  : `${hijriOffset > 0 ? '+' : ''}${toBengaliDigits(hijriOffset)} দিন`}
              </span>
              <button
                type="button"
                onClick={() => adjustHijriOffset(1)}
                disabled={hijriOffset >= 2}
                className="min-h-[34px] px-2.5 rounded-lg text-xs font-semibold text-stone-700 dark:text-stone-200 hover:bg-white dark:hover:bg-[#121C19] disabled:opacity-40"
                title="হিজরি তারিখ ১ দিন বাড়ান"
              >
                +১ দিন
              </button>
            </div>

            <button
              type="button"
              onClick={goToday}
              className="min-h-[44px] inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 dark:bg-emerald-600 dark:hover:bg-emerald-500 text-white text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap shrink-0"
            >
              <Calendar className="w-4 h-4" />
              <span>আজকের তারিখে ফিরুন</span>
            </button>
          </div>
        </div>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Monthly Hijri + Gregorian Calendar Grid */}
        <section className="lg:col-span-8 rounded-2xl border border-stone-200/90 dark:border-emerald-950/70 bg-white dark:bg-[#121C19] p-4 sm:p-6 space-y-4">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h2 className="text-lg sm:text-xl font-bold text-stone-900 dark:text-stone-100 tabular-nums">
                {BN_MONTH_NAMES[viewMonth - 1]} {toBengaliDigits(viewYear)}
              </h2>
              <p className="text-xs text-emerald-700 dark:text-emerald-400 font-medium">
                {monthHijriSpan}
              </p>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={goPrevMonth}
                aria-label="পূর্ববর্তী মাস"
                className="min-h-[44px] min-w-[44px] rounded-xl border border-stone-200 dark:border-emerald-900/70 bg-stone-50 dark:bg-[#0F1815] flex items-center justify-center text-stone-700 dark:text-stone-200 hover:border-emerald-600 transition-colors"
              >
                <ChevronLeft className="w-5 h-5" />
              </button>
              <button
                type="button"
                onClick={goNextMonth}
                aria-label="পরবর্তী মাস"
                className="min-h-[44px] min-w-[44px] rounded-xl border border-stone-200 dark:border-emerald-900/70 bg-stone-50 dark:bg-[#0F1815] flex items-center justify-center text-stone-700 dark:text-stone-200 hover:border-emerald-600 transition-colors"
              >
                <ChevronRight className="w-5 h-5" />
              </button>
            </div>
          </div>

          <div className="grid grid-cols-7 gap-1.5 text-center">
            {WEEKDAY_HEADERS_BN.map((wd, idx) => (
              <div
                key={wd}
                className={`py-2 text-xs font-semibold ${
                  idx === 5
                    ? 'text-emerald-700 dark:text-emerald-400'
                    : 'text-stone-500 dark:text-stone-400'
                }`}
              >
                {wd}
              </div>
            ))}

            {monthCells.map((cell, idx) => {
              if (!cell) {
                return <div key={`empty-${idx}`} className="min-h-[58px] sm:min-h-[68px]" />;
              }

              const isSelected = selectedCell?.day === cell.day;
              return (
                <button
                  key={cell.day}
                  type="button"
                  onClick={() => setSelectedDay(cell.day)}
                  className={`min-h-[58px] sm:min-h-[68px] p-1.5 sm:p-2 rounded-xl border flex flex-col items-center justify-between transition-colors text-center tabular-nums ${
                    isSelected
                      ? 'bg-emerald-700 border-emerald-700 text-white shadow-sm'
                      : cell.isToday
                        ? 'bg-emerald-50 dark:bg-emerald-950/60 border-emerald-500 text-emerald-950 dark:text-emerald-100'
                        : cell.specialEvent
                          ? 'bg-amber-50/80 dark:bg-amber-950/30 border-amber-300 dark:border-amber-800 text-stone-900 dark:text-stone-100'
                          : cell.isAyyamAlBeed
                            ? 'bg-sky-50/70 dark:bg-sky-950/25 border-sky-200 dark:border-sky-900/60 text-stone-900 dark:text-stone-100'
                            : 'bg-stone-50/70 dark:bg-[#0F1815] border-stone-200/80 dark:border-emerald-950/60 text-stone-800 dark:text-stone-200 hover:border-emerald-500/60'
                  }`}
                >
                  <span className="text-sm sm:text-base font-bold leading-none">
                    {toBengaliDigits(cell.day)}
                  </span>
                  <span
                    className={`text-[10px] leading-tight truncate max-w-full ${
                      isSelected
                        ? 'text-emerald-100'
                        : cell.specialEvent
                          ? 'text-amber-700 dark:text-amber-300 font-semibold'
                          : 'text-stone-500 dark:text-stone-400'
                    }`}
                  >
                    {toBengaliDigits(cell.hijri.day)} হি.
                  </span>
                </button>
              );
            })}
          </div>

          {/* Clean Legend */}
          <div className="pt-3 border-t border-stone-100 dark:border-emerald-950/60 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-stone-600 dark:text-stone-300">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-3 h-3 rounded bg-emerald-50 dark:bg-emerald-950/70 border border-emerald-500" />
              আজ
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-3 h-3 rounded bg-amber-100 dark:bg-amber-950/60 border border-amber-400" />
              বিশেষ ইসলামিক দিবস
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-3 h-3 rounded bg-sky-100 dark:bg-sky-950/50 border border-sky-300" />
              আইয়ামে বীজ (১৩-১৫ হি. সুন্নাহ রোজা)
            </span>
          </div>
        </section>

        {/* Right Side: Selected Day Details + Date Converter */}
        <div className="lg:col-span-4 space-y-5">
          {selectedCell && (
            <section className="rounded-2xl border border-stone-200/90 dark:border-emerald-950/70 bg-white dark:bg-[#121C19] p-5 space-y-3">
              <p className="text-xs font-medium text-emerald-700 dark:text-emerald-400">
                নির্বাচিত দিনের তথ্য
              </p>
              <h3 className="text-lg font-bold text-stone-900 dark:text-stone-100">
                {toBengaliDigits(selectedCell.hijri.day)} {selectedCell.hijri.monthName}{' '}
                {toBengaliDigits(selectedCell.hijri.year)} হিজরি
              </h3>
              <p className="text-xs sm:text-sm text-stone-600 dark:text-stone-300 leading-relaxed">
                {formatGregorianDateBn(selectedCell.dateObj, 'UTC')}
                <br />
                {selectedCell.bangla.formatted}
              </p>

              {(selectedCell.specialEvent ||
                selectedCell.isAyyamAlBeed ||
                selectedCell.isSunnahFastDay ||
                selectedCell.isFriday) && (
                <div className="pt-3 border-t border-stone-100 dark:border-emerald-950/60 space-y-2 text-xs text-stone-700 dark:text-stone-200">
                  {selectedCell.specialEvent && (
                    <div className="rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200/80 dark:border-amber-800/60 p-3 space-y-1">
                      <p className="font-bold text-amber-900 dark:text-amber-300 flex items-center gap-1.5">
                        <Sparkles className="w-3.5 h-3.5" />
                        <span>{selectedCell.specialEvent.titleBn}</span>
                      </p>
                      <p className="text-stone-700 dark:text-stone-300 leading-relaxed">
                        {selectedCell.specialEvent.significanceBn}
                      </p>
                    </div>
                  )}
                  {selectedCell.isAyyamAlBeed && (
                    <p className="flex items-center gap-2 text-sky-800 dark:text-sky-300">
                      <Moon className="w-3.5 h-3.5 shrink-0" />
                      <span>আইয়ামে বীজ (মাসের {toBengaliDigits(selectedCell.hijri.day)}তম দিন) — নফল রোজার সুন্নাহ দিন।</span>
                    </p>
                  )}
                  {selectedCell.isSunnahFastDay && (
                    <p className="flex items-center gap-2 text-emerald-700 dark:text-emerald-300">
                      <Sun className="w-3.5 h-3.5 shrink-0" />
                      <span>সোম/বৃহস্পতিবার — আমল পেশ হওয়ার দিন ও সুন্নাহ রোজা।</span>
                    </p>
                  )}
                  {selectedCell.isFriday && (
                    <p className="flex items-center gap-2 text-emerald-700 dark:text-emerald-300">
                      <CalendarDays className="w-3.5 h-3.5 shrink-0" />
                      <span>ইয়াওমুল জুমুআহ — সূরা কাহফ তিলাওয়াত ও বেশি দরূদ পড়ার দিন।</span>
                    </p>
                  )}
                </div>
              )}
            </section>
          )}

          {/* Gregorian <-> Hijri Quick Converter */}
          <section className="rounded-2xl border border-stone-200/90 dark:border-emerald-950/70 bg-white dark:bg-[#121C19] p-5 space-y-3">
            <h3 className="text-base font-bold text-stone-900 dark:text-stone-100">
              তারিখ রূপান্তরকারী
            </h3>
            <p className="text-xs text-stone-500 dark:text-stone-400">
              যেকোনো ইংরেজি তারিখ নির্বাচন করে হিজরি ও বাংলা তারিখ দেখুন।
            </p>
            <input
              type="date"
              value={converterDateStr}
              onChange={(e) => setConverterDateStr(e.target.value)}
              className="w-full min-h-[44px] px-3 rounded-xl border border-stone-200 dark:border-emerald-900/70 bg-stone-50 dark:bg-[#0F1815] text-sm text-stone-900 dark:text-stone-100"
            />
            {convertedDateInfo && (
              <div className="rounded-xl bg-stone-50 dark:bg-[#0F1815] border border-stone-200/70 dark:border-emerald-950/60 p-3.5 space-y-1 text-xs">
                <p className="font-bold text-emerald-800 dark:text-emerald-300">
                  {convertedDateInfo.hijri.formatted}
                </p>
                <p className="text-stone-600 dark:text-stone-300">{convertedDateInfo.gregorian}</p>
                <p className="text-stone-500 dark:text-stone-400">{convertedDateInfo.bangla.formatted}</p>
              </div>
            )}
          </section>
        </div>
      </div>

      {/* Upcoming Islamic Observances */}
      <section className="rounded-2xl border border-stone-200/90 dark:border-emerald-950/70 bg-white dark:bg-[#121C19] p-5 sm:p-6 space-y-4">
        <div>
          <h2 className="text-lg font-bold text-stone-900 dark:text-stone-100">
            আসন্ন গুরুত্বপূর্ণ ইসলামিক দিবসসমূহ
          </h2>
          <p className="text-xs text-stone-500 dark:text-stone-400 mt-0.5">
            চাঁদ দেখার ওপর ভিত্তি করে হিজরি তারিখ ১ দিন কম-বেশি হতে পারে।
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
          {upcomingEvents.map((item) => (
            <div
              key={`${item.event.monthIndex}-${item.event.day}`}
              className="rounded-xl border border-stone-200/80 dark:border-emerald-950/60 bg-stone-50/70 dark:bg-[#0F1815] p-4 space-y-1.5"
            >
              <div className="flex items-center justify-between gap-2 text-xs tabular-nums">
                <span className="font-semibold text-emerald-700 dark:text-emerald-400">
                  {item.hijriStr}
                </span>
                <span className="text-stone-500 dark:text-stone-400">
                  {item.daysLeft === 0 ? 'আজ' : `${toBengaliDigits(item.daysLeft)} দিন পর`}
                </span>
              </div>
              <h3 className="text-sm font-bold text-stone-900 dark:text-stone-100">
                {item.event.titleBn}
              </h3>
              <p className="text-xs text-stone-500 dark:text-stone-400">{item.gregorianStr}</p>
              <p className="text-xs text-stone-600 dark:text-stone-300 leading-relaxed pt-0.5">
                {item.event.significanceBn}
              </p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
};
