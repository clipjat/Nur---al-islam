import React, {useEffect, useMemo, useState} from 'react';
import {ArrowRight, CalendarDays, Moon, Sun} from 'lucide-react';
import {CityLocation} from '../types/islamic';
import {
  HIJRI_OFFSET_UPDATED_EVENT,
  formatGregorianDateBn,
  getBengaliCalendarDate,
  getDatePartsInTimeZone,
  getHijriDateBn,
  loadHijriDayOffset,
  saveHijriDayOffset,
  toArabicDigits,
  toBengaliDigits,
} from '../utils/bengali';
import {IslamicCornerFiligree} from './IslamicCornerFiligree';

interface MiniCalendarWidgetProps {
  now: Date;
  city: CityLocation;
  onOpenFullCalendar: () => void;
}

const WEEKDAY_SHORT_BN = ['রবি', 'সোম', 'মঙ্গল', 'বুধ', 'বৃহঃ', 'শুক্র', 'শনি'];

const KEY_ISLAMIC_DAYS: Array<{monthIndex: number; day: number; labelBn: string}> = [
  {monthIndex: 0, day: 1, labelBn: 'হিজরি নববর্ষ · মহররমের সূচনা'},
  {monthIndex: 0, day: 10, labelBn: 'পবিত্র আশুরা · নফল রোজার ফজিলত'},
  {monthIndex: 2, day: 12, labelBn: 'সীরাত ও দরূদ শরীফ স্মরণের দিন'},
  {monthIndex: 6, day: 27, labelBn: 'শবে মেরাজ · সালাত ও ইবাদতের স্মরণ'},
  {monthIndex: 7, day: 15, labelBn: 'শবে বরাত · মাগফিরাত কামনার রাত'},
  {monthIndex: 8, day: 1, labelBn: 'পবিত্র রমজানুল মুবারকের সূচনা'},
  {monthIndex: 8, day: 27, labelBn: 'রমজানের শেষ দশক · লাইলাতুল কদর অন্বেষণ'},
  {monthIndex: 9, day: 1, labelBn: 'পবিত্র ঈদুল ফিতর · আনন্দ ও শুকরিয়া'},
  {monthIndex: 11, day: 9, labelBn: 'ইয়াওমে আরাফাহ · বিশেষ রোজা ও দোয়ার দিন'},
  {monthIndex: 11, day: 10, labelBn: 'পবিত্র ঈদুল আজহা · ত্যাগ ও কুরবানি'},
];

function getSpecialNoteBn(monthIndex: number, day: number, weekday: number): string {
  const matched = KEY_ISLAMIC_DAYS.find((item) => item.monthIndex === monthIndex && item.day === day);
  if (matched) return matched.labelBn;
  if (day === 13 || day === 14 || day === 15) {
    return 'আইয়ামে বীজ · সুন্নাহ নফল রোজার দিন';
  }
  if (weekday === 5) {
    return 'ইয়াওমুল জুমুআহ · সূরা কাহফ ও দরূদের দিন';
  }
  if (weekday === 1 || weekday === 4) {
    return `${weekday === 1 ? 'সোমবার' : 'বৃহস্পতিবার'} · সুন্নাহ নফল রোজার দিন`;
  }
  return 'দৈনিক আমল ও ইবাদতের নিয়মিত সূচি';
}

export const MiniCalendarWidget: React.FC<MiniCalendarWidgetProps> = React.memo(
  ({now, city, onOpenFullCalendar}) => {
    const [hijriOffset, setHijriOffset] = useState<number>(() => loadHijriDayOffset());
    const [selectedDayOffset, setSelectedDayOffset] = useState<number>(0);

    useEffect(() => {
      const syncOffset = () => setHijriOffset(loadHijriDayOffset());
      window.addEventListener(HIJRI_OFFSET_UPDATED_EVENT, syncOffset);
      window.addEventListener('storage', syncOffset);
      return () => {
        window.removeEventListener(HIJRI_OFFSET_UPDATED_EVENT, syncOffset);
        window.removeEventListener('storage', syncOffset);
      };
    }, []);

    const cityParts = getDatePartsInTimeZone(now, city.timeZone);
    const todayKey = `${cityParts.year}-${cityParts.month}-${cityParts.day}`;

    useEffect(() => {
      setSelectedDayOffset(0);
    }, [todayKey]);

    const weekDays = useMemo(() => {
      const items: Array<{
        offset: number;
        shortDayBn: string;
        weekday: number;
        isToday: boolean;
        hijri: ReturnType<typeof getHijriDateBn>;
        bangla: ReturnType<typeof getBengaliCalendarDate>;
        gregorianText: string;
        hasHighlight: boolean;
      }> = [];

      for (let idx = 0; idx < 7; idx += 1) {
        const offset = idx - cityParts.weekday;
        const utcDate = new Date(
          Date.UTC(cityParts.year, cityParts.month - 1, cityParts.day + offset, 12, 0, 0)
        );
        const hijri = getHijriDateBn(utcDate, 'UTC', hijriOffset);
        const bangla = getBengaliCalendarDate(utcDate, 'UTC');
        const gregorianText = formatGregorianDateBn(utcDate, 'UTC');
        const isSpecialEvent = KEY_ISLAMIC_DAYS.some(
          (evt) => evt.monthIndex === hijri.monthIndex && evt.day === hijri.day
        );
        const isAyyamAlBeed = hijri.day === 13 || hijri.day === 14 || hijri.day === 15;
        items.push({
          offset,
          shortDayBn: WEEKDAY_SHORT_BN[idx] || '•',
          weekday: idx,
          isToday: offset === 0,
          hijri,
          bangla,
          gregorianText,
          hasHighlight: isSpecialEvent || isAyyamAlBeed || idx === 5,
        });
      }
      return items;
    }, [cityParts.year, cityParts.month, cityParts.day, cityParts.weekday, hijriOffset]);

    const activeDay =
      weekDays.find((d) => d.offset === selectedDayOffset) ||
      weekDays.find((d) => d.isToday) ||
      weekDays[0];

    const specialNoteBn = getSpecialNoteBn(
      activeDay.hijri.monthIndex,
      activeDay.hijri.day,
      activeDay.weekday
    );

    const handleAdjustOffset = (nextOffset: number) => {
      const saved = saveHijriDayOffset(nextOffset);
      setHijriOffset(saved);
    };

    return (
      <section
        aria-label="হিজরি ও বাংলা মিনি ক্যালেন্ডার"
        className="noor-dash-card relative overflow-hidden rounded-2xl border border-stone-200/50 dark:border-emerald-950/50 bg-white/95 dark:bg-[#111A17] shadow-[0_2px_14px_-4px_rgba(16,38,28,0.06)] dark:shadow-[0_4px_20px_-6px_rgba(0,0,0,0.45)] p-4 sm:p-5 space-y-4"
        style={{animationDelay: '95ms'}}
      >
        <IslamicCornerFiligree tone="emerald" />

        {/* Header Row */}
        <div className="relative z-10 flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="w-9 h-9 rounded-xl bg-emerald-50 dark:bg-emerald-950/75 text-emerald-700 dark:text-emerald-300 flex items-center justify-center shrink-0">
              <CalendarDays className="w-4 h-4" />
            </span>
            <div className="min-w-0">
              <h2 className="text-sm sm:text-base font-bold text-stone-900 dark:text-stone-100 leading-tight">
                {activeDay.isToday
                  ? 'আজকের হিজরি ও বাংলা ক্যালেন্ডার'
                  : `${activeDay.bangla.weekday}-এর হিজরি ও বাংলা ক্যালেন্ডার`}
              </h2>
              <p className="text-[11px] text-stone-500 dark:text-stone-400 truncate">
                {city.nameBn} · {activeDay.gregorianText}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {!activeDay.isToday && (
              <button
                type="button"
                onClick={() => setSelectedDayOffset(0)}
                className="min-h-[34px] px-2.5 rounded-lg text-[11px] font-semibold text-emerald-700 dark:text-emerald-300 hover:bg-emerald-50 dark:hover:bg-emerald-950/50 transition-colors whitespace-nowrap"
              >
                আজকে ফিরুন
              </button>
            )}

            <div
              className="inline-flex items-center gap-0.5 p-0.5 rounded-lg bg-stone-100 dark:bg-[#0F1815] border border-stone-200/70 dark:border-emerald-900/60"
              role="group"
              aria-label="হিজরি তারিখ সমন্বয়"
            >
              {([-1, 0, 1] as const).map((val) => {
                const isSelected = hijriOffset === val;
                const label =
                  val === 0
                    ? 'স্বাভাবিক'
                    : val > 0
                      ? `+${toBengaliDigits(val)} দিন`
                      : `-${toBengaliDigits(Math.abs(val))} দিন`;
                return (
                  <button
                    key={val}
                    type="button"
                    onClick={() => handleAdjustOffset(val)}
                    className={`min-h-[30px] px-2 rounded-md text-[11px] font-medium transition-colors whitespace-nowrap ${
                      isSelected
                        ? 'bg-white dark:bg-emerald-800 text-emerald-800 dark:text-white shadow-sm'
                        : 'text-stone-600 dark:text-stone-400 hover:text-stone-900 dark:hover:text-stone-200'
                    }`}
                  >
                    {label}
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              onClick={onOpenFullCalendar}
              className="noor-tactile-press min-h-[36px] inline-flex items-center gap-1.5 px-3 rounded-xl border border-emerald-600/30 bg-emerald-50/80 dark:bg-emerald-950/50 text-emerald-800 dark:text-emerald-200 hover:bg-emerald-100/80 dark:hover:bg-emerald-900/50 text-xs font-semibold transition-colors whitespace-nowrap shrink-0"
            >
              <span>পূর্ণ ক্যালেন্ডার</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Dual Hijri & Bangla Showcase Split */}
        <div className="relative z-10 grid grid-cols-1 md:grid-cols-2 divide-y md:divide-y-0 md:divide-x divide-stone-200/70 dark:divide-emerald-950/70 border-y border-stone-200/60 dark:border-emerald-950/60 py-3.5 gap-y-4 md:gap-y-0">
          {/* Hijri Side */}
          <div className="md:pr-5 flex flex-col justify-between gap-2">
            <div className="flex items-center justify-between gap-2 text-xs text-emerald-700 dark:text-emerald-400 font-medium">
              <span className="inline-flex items-center gap-1.5">
                <Moon className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400 shrink-0" />
                <span>হিজরি তারিখ</span>
              </span>
              <span className="text-stone-500 dark:text-stone-400 font-normal">
                {activeDay.hijri.arabicWeekday}
              </span>
            </div>

            <div className="flex items-baseline gap-3">
              <span className="text-3xl sm:text-4xl font-bold tracking-tight text-stone-900 dark:text-stone-50 tabular-nums">
                {toBengaliDigits(activeDay.hijri.day)}
              </span>
              <div className="min-w-0">
                <p className="text-base sm:text-lg font-bold text-emerald-800 dark:text-emerald-300 leading-snug">
                  {activeDay.hijri.monthName} {toBengaliDigits(activeDay.hijri.year)} হিজরি
                </p>
                <p className="text-xs font-arabic text-amber-700 dark:text-amber-300/90 leading-snug">
                  {toArabicDigits(activeDay.hijri.day)} · {toArabicDigits(activeDay.hijri.year)} هـ
                </p>
              </div>
            </div>

            <p className="text-[11px] text-stone-600 dark:text-stone-300 leading-relaxed">
              {specialNoteBn}
            </p>
          </div>

          {/* Bangla & Gregorian Side */}
          <div className="pt-3.5 md:pt-0 md:pl-5 flex flex-col justify-between gap-2">
            <div className="flex items-center justify-between gap-2 text-xs text-amber-800 dark:text-amber-300 font-medium">
              <span className="inline-flex items-center gap-1.5">
                <Sun className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400 shrink-0" />
                <span>বাংলা সন ও ঋতু</span>
              </span>
              <span className="text-stone-500 dark:text-stone-400 font-normal">
                {activeDay.bangla.season}
              </span>
            </div>

            <div className="flex items-baseline gap-3">
              <span className="text-3xl sm:text-4xl font-bold tracking-tight text-stone-900 dark:text-stone-50 tabular-nums">
                {toBengaliDigits(activeDay.bangla.day)}
              </span>
              <div className="min-w-0">
                <p className="text-base sm:text-lg font-bold text-stone-800 dark:text-stone-100 leading-snug">
                  {activeDay.bangla.month} {toBengaliDigits(activeDay.bangla.year)} বঙ্গাব্দ
                </p>
                <p className="text-xs text-stone-500 dark:text-stone-400 tabular-nums">
                  {activeDay.bangla.weekday}
                </p>
              </div>
            </div>

            <p className="text-[11px] text-stone-600 dark:text-stone-300 tabular-nums leading-relaxed">
              ইংরেজি তারিখ: {activeDay.gregorianText}
            </p>
          </div>
        </div>

        {/* Interactive 7-Day Mini Week Strip */}
        <div className="relative z-10 space-y-2">
          <div className="flex items-center justify-between text-[11px] text-stone-500 dark:text-stone-400">
            <span>চলতি সপ্তাহের হিজরি ও বাংলা তারিখ</span>
            <span>যেকোনো দিন দেখতে ট্যাপ করুন</span>
          </div>
          <div className="grid grid-cols-7 gap-1 sm:gap-2">
            {weekDays.map((day) => {
              const isSelected = day.offset === activeDay.offset;
              return (
                <button
                  key={day.offset}
                  type="button"
                  onClick={() => setSelectedDayOffset(day.offset)}
                  aria-pressed={isSelected}
                  className={`noor-tactile-press min-h-[64px] rounded-xl px-1 py-2 flex flex-col items-center justify-between border transition-colors tabular-nums ${
                    isSelected
                      ? 'bg-emerald-700 dark:bg-emerald-600 border-emerald-700 dark:border-emerald-500 text-white shadow-sm'
                      : day.isToday
                        ? 'bg-emerald-50/70 dark:bg-emerald-950/45 border-emerald-400/70 dark:border-emerald-700 text-stone-900 dark:text-stone-100'
                        : 'bg-stone-50/80 dark:bg-[#0F1815] border-stone-200/70 dark:border-emerald-950/60 text-stone-700 dark:text-stone-300 hover:bg-stone-100 dark:hover:bg-emerald-950/40'
                  }`}
                >
                  <span
                    className={`text-[10px] font-medium ${
                      isSelected
                        ? 'text-emerald-100'
                        : day.weekday === 5
                          ? 'text-amber-700 dark:text-amber-300 font-semibold'
                          : 'text-stone-500 dark:text-stone-400'
                    }`}
                  >
                    {day.shortDayBn}
                  </span>
                  <span className="text-sm sm:text-base font-bold leading-none">
                    {toBengaliDigits(day.hijri.day)}
                  </span>
                  <span
                    className={`text-[10px] leading-none ${
                      isSelected ? 'text-amber-200' : 'text-stone-500 dark:text-stone-400'
                    }`}
                  >
                    {toBengaliDigits(day.bangla.day)} {day.bangla.month.slice(0, 3)}
                  </span>
                  <span
                    className={`w-4 h-0.5 rounded-full ${
                      day.isToday
                        ? isSelected
                          ? 'bg-amber-300'
                          : 'bg-emerald-600 dark:bg-emerald-400'
                        : day.hasHighlight
                          ? isSelected
                            ? 'bg-white/60'
                            : 'bg-amber-400/70'
                          : 'bg-transparent'
                    }`}
                    aria-hidden="true"
                  />
                </button>
              );
            })}
          </div>
        </div>
      </section>
    );
  }
);

MiniCalendarWidget.displayName = 'MiniCalendarWidget';
