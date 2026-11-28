import React, {useEffect, useMemo, useState} from 'react';
import {Calculator, CheckCircle2, Minus, Plus, RotateCcw} from 'lucide-react';
import {toBengaliDigits} from '../utils/bengali';

type QazaKey = 'fajr' | 'dhuhr' | 'asr' | 'maghrib' | 'isha' | 'witr' | 'roza';

interface QazaState {
  remaining: Record<QazaKey, number>;
  completedToday: number;
  completedTotal: number;
  lastCompletedDate: string;
}

const STORAGE_KEY = 'noor_qaza_tracker_v1';

const QAZA_ITEMS: {key: QazaKey; labelBn: string; rakatNote: string}[] = [
  {key: 'fajr', labelBn: 'ফজর (ফরজ)', rakatNote: '২ রাকাত ফরজ'},
  {key: 'dhuhr', labelBn: 'যোহর (ফরজ)', rakatNote: '৪ রাকাত ফরজ'},
  {key: 'asr', labelBn: 'আসর (ফরজ)', rakatNote: '৪ রাকাত ফরজ'},
  {key: 'maghrib', labelBn: 'মাগরিব (ফরজ)', rakatNote: '৩ রাকাত ফরজ'},
  {key: 'isha', labelBn: 'ইশা (ফরজ)', rakatNote: '৪ রাকাত ফরজ'},
  {key: 'witr', labelBn: 'বিতর (ওয়াজিব)', rakatNote: '৩ রাকাত ওয়াজিব'},
  {key: 'roza', labelBn: 'রমজানের কাযা রোজা', rakatNote: 'প্রতিটি ১টি ফরজ রোজা'},
];

const EMPTY_STATE: QazaState = {
  remaining: {
    fajr: 0,
    dhuhr: 0,
    asr: 0,
    maghrib: 0,
    isha: 0,
    witr: 0,
    roza: 0,
  },
  completedToday: 0,
  completedTotal: 0,
  lastCompletedDate: '',
};

function getTodayIso(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export const QazaTrackerView: React.FC = () => {
  const [state, setState] = useState<QazaState>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (!saved) return EMPTY_STATE;
      const parsed = JSON.parse(saved) as Partial<QazaState>;
      const todayIso = getTodayIso();
      return {
        remaining: {...EMPTY_STATE.remaining, ...(parsed.remaining || {})},
        completedToday:
          parsed.lastCompletedDate === todayIso && typeof parsed.completedToday === 'number'
            ? parsed.completedToday
            : 0,
        completedTotal: typeof parsed.completedTotal === 'number' ? parsed.completedTotal : 0,
        lastCompletedDate: todayIso,
      };
    } catch {
      return EMPTY_STATE;
    }
  });

  const [calcYears, setCalcYears] = useState('1');
  const [calcMonths, setCalcMonths] = useState('0');
  const [calcRozaDays, setCalcRozaDays] = useState('0');
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // ignore storage errors
    }
  }, [state]);

  const totalRemainingPrayers = useMemo(
    () =>
      state.remaining.fajr +
      state.remaining.dhuhr +
      state.remaining.asr +
      state.remaining.maghrib +
      state.remaining.isha +
      state.remaining.witr,
    [state.remaining]
  );

  const handleAdjust = (key: QazaKey, delta: number) => {
    const todayIso = getTodayIso();
    setState((prev) => {
      const currentVal = prev.remaining[key] || 0;
      const nextVal = Math.max(0, currentVal + delta);
      const actuallyCompleted = delta < 0 && currentVal > 0 ? currentVal - nextVal : 0;
      const prevToday = prev.lastCompletedDate === todayIso ? prev.completedToday : 0;
      return {
        ...prev,
        remaining: {
          ...prev.remaining,
          [key]: nextVal,
        },
        completedToday: prevToday + actuallyCompleted,
        completedTotal: prev.completedTotal + actuallyCompleted,
        lastCompletedDate: todayIso,
      };
    });
  };

  const handleBulkAdd = (e: React.FormEvent) => {
    e.preventDefault();
    const y = Math.max(0, Math.min(80, Number(calcYears) || 0));
    const m = Math.max(0, Math.min(11, Number(calcMonths) || 0));
    const r = Math.max(0, Math.min(1000, Number(calcRozaDays) || 0));
    const prayerDays = Math.round(y * 365 + m * 30);

    if (prayerDays === 0 && r === 0) {
      setStatusMsg('অনুগ্রহ করে বছর, মাস বা রোজার সংখ্যা লিখুন।');
      return;
    }

    setState((prev) => ({
      ...prev,
      remaining: {
        fajr: prev.remaining.fajr + prayerDays,
        dhuhr: prev.remaining.dhuhr + prayerDays,
        asr: prev.remaining.asr + prayerDays,
        maghrib: prev.remaining.maghrib + prayerDays,
        isha: prev.remaining.isha + prayerDays,
        witr: prev.remaining.witr + prayerDays,
        roza: prev.remaining.roza + r,
      },
    }));

    setStatusMsg(
      prayerDays > 0
        ? `প্রতিটি ওয়াক্তে ${toBengaliDigits(prayerDays)} দিন${r > 0 ? ` ও ${toBengaliDigits(r)}টি রোজা` : ''} যোগ করা হয়েছে।`
        : `${toBengaliDigits(r)}টি কাযা রোজা যোগ করা হয়েছে।`
    );
    setTimeout(() => setStatusMsg(null), 4000);
  };

  const handleResetAll = () => {
    setState({...EMPTY_STATE, lastCompletedDate: getTodayIso()});
    setConfirmReset(false);
    setStatusMsg('সকল কাযা হিসাব শূন্য (০) করা হয়েছে।');
    setTimeout(() => setStatusMsg(null), 3000);
  };

  return (
    <div className="space-y-6">
      {/* Header & Overview */}
      <section className="rounded-2xl border border-stone-200/90 dark:border-emerald-950/70 bg-white dark:bg-[#121C19] p-5 sm:p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <p className="text-xs font-medium text-emerald-700 dark:text-emerald-400">
              কাযা ওমরি ও রোজা ব্যবস্থাপনা
            </p>
            <h1 className="text-xl sm:text-2xl font-bold text-stone-900 dark:text-stone-50 mt-0.5">
              কাযা নামাজ ও রোজার হিসাব ট্র্যাকার
            </h1>
          </div>

          {confirmReset ? (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleResetAll}
                className="min-h-[40px] px-3.5 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold transition-colors"
              >
                নিশ্চিত রিসেট
              </button>
              <button
                type="button"
                onClick={() => setConfirmReset(false)}
                className="min-h-[40px] px-3 py-2 rounded-xl border border-stone-200 dark:border-emerald-900/70 text-xs font-medium text-stone-700 dark:text-stone-300"
              >
                বাতিল
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setConfirmReset(true)}
              className="min-h-[40px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-stone-200 dark:border-emerald-900/70 text-xs font-medium text-stone-600 dark:text-stone-300 hover:bg-stone-100 dark:hover:bg-emerald-950/50 transition-colors self-start sm:self-auto"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>হিসাব রিসেট</span>
            </button>
          )}
        </div>

        {/* Summary Metrics Strip */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="rounded-xl bg-stone-50 dark:bg-[#0F1815] border border-stone-200/80 dark:border-emerald-950/60 p-3.5">
            <p className="text-xs text-stone-500 dark:text-stone-400">বাকি ওয়াক্ত নামাজ</p>
            <p className="text-xl sm:text-2xl font-bold text-stone-900 dark:text-stone-50 tabular-nums mt-1">
              {toBengaliDigits(totalRemainingPrayers)} ওয়াক্ত
            </p>
          </div>
          <div className="rounded-xl bg-stone-50 dark:bg-[#0F1815] border border-stone-200/80 dark:border-emerald-950/60 p-3.5">
            <p className="text-xs text-stone-500 dark:text-stone-400">বাকি কাযা রোজা</p>
            <p className="text-xl sm:text-2xl font-bold text-amber-700 dark:text-amber-300 tabular-nums mt-1">
              {toBengaliDigits(state.remaining.roza)} দিন
            </p>
          </div>
          <div className="rounded-xl bg-emerald-50/70 dark:bg-[#0E1A16] border border-emerald-200/70 dark:border-emerald-900/60 p-3.5">
            <p className="text-xs text-emerald-700 dark:text-emerald-400">আজ আদায় করেছেন</p>
            <p className="text-xl sm:text-2xl font-bold text-emerald-800 dark:text-emerald-200 tabular-nums mt-1">
              {toBengaliDigits(state.completedToday)} টি
            </p>
          </div>
          <div className="rounded-xl bg-emerald-50/70 dark:bg-[#0E1A16] border border-emerald-200/70 dark:border-emerald-900/60 p-3.5">
            <p className="text-xs text-emerald-700 dark:text-emerald-400">সর্বমোট আদায়</p>
            <p className="text-xl sm:text-2xl font-bold text-emerald-800 dark:text-emerald-200 tabular-nums mt-1">
              {toBengaliDigits(state.completedTotal)} টি
            </p>
          </div>
        </div>
      </section>

      {/* Main Content Split: Per-Prayer Cards & Bulk Calculator */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Waqt-by-Waqt Tracker */}
        <section className="lg:col-span-7 space-y-3">
          {QAZA_ITEMS.map((item) => {
            const count = state.remaining[item.key] || 0;
            return (
              <div
                key={item.key}
                className="rounded-2xl border border-stone-200/90 dark:border-emerald-950/70 bg-white dark:bg-[#121C19] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div>
                  <h2 className="text-base font-bold text-stone-900 dark:text-stone-100">
                    {item.labelBn}
                  </h2>
                  <p className="text-xs text-stone-500 dark:text-stone-400 mt-0.5">
                    {item.rakatNote}
                  </p>
                </div>

                <div className="flex items-center justify-between sm:justify-end gap-2.5">
                  <button
                    type="button"
                    disabled={count === 0}
                    onClick={() => handleAdjust(item.key, -1)}
                    className="min-h-[44px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 dark:bg-emerald-600 dark:hover:bg-emerald-500 text-white text-xs sm:text-sm font-medium disabled:opacity-40 transition-colors whitespace-nowrap"
                  >
                    <CheckCircle2 className="w-4 h-4" />
                    <span>আদায় (-১)</span>
                  </button>

                  <span className="min-w-[68px] text-center text-lg font-bold text-stone-900 dark:text-stone-50 font-mono-nums tabular-nums">
                    {toBengaliDigits(count)}
                  </span>

                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => handleAdjust(item.key, 1)}
                      aria-label={`${item.labelBn} ১টি যোগ করুন`}
                      className="min-h-[44px] min-w-[44px] rounded-xl border border-stone-200 dark:border-emerald-900/70 bg-stone-50 dark:bg-[#0F1815] text-stone-700 dark:text-stone-200 hover:bg-stone-100 dark:hover:bg-emerald-950/50 flex items-center justify-center transition-colors"
                    >
                      <Plus className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      disabled={count < 5}
                      onClick={() => handleAdjust(item.key, -5)}
                      aria-label={`${item.labelBn} ৫টি আদায়`}
                      className="min-h-[44px] px-2.5 rounded-xl border border-stone-200 dark:border-emerald-900/70 text-xs font-semibold text-stone-600 dark:text-stone-300 hover:bg-stone-100 dark:hover:bg-emerald-950/50 disabled:opacity-40 transition-colors tabular-nums"
                    >
                      <Minus className="w-3 h-3 inline mr-0.5" />৫
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </section>

        {/* Bulk Years Calculator & Masail */}
        <aside className="lg:col-span-5 space-y-5">
          <form
            onSubmit={handleBulkAdd}
            className="rounded-2xl border border-stone-200/90 dark:border-emerald-950/70 bg-white dark:bg-[#121C19] p-5 space-y-4"
          >
            <div className="flex items-center gap-2 text-emerald-700 dark:text-emerald-400">
              <Calculator className="w-4 h-4" />
              <h2 className="text-base font-bold text-stone-900 dark:text-stone-100">
                একত্রে কাযা হিসাব যোগ করুন
              </h2>
            </div>

            <p className="text-xs text-stone-600 dark:text-stone-300 leading-relaxed">
              বালেগ হওয়ার পর আনুমানিক কত বছর বা মাস নামাজ কাযা হয়েছে তা লিখলে প্রতিটি ওয়াক্তে স্বয়ংক্রিয়ভাবে দিন যোগ হয়ে যাবে।
            </p>

            <div className="grid grid-cols-2 gap-3">
              <label className="space-y-1.5">
                <span className="text-xs font-medium text-stone-700 dark:text-stone-300 block">
                  কত বছর
                </span>
                <input
                  type="number"
                  min={0}
                  max={80}
                  value={calcYears}
                  onChange={(e) => setCalcYears(e.target.value)}
                  className="w-full min-h-[44px] px-3 rounded-xl border border-stone-200 dark:border-emerald-900/70 bg-stone-50 dark:bg-[#0F1815] text-sm text-stone-900 dark:text-stone-100 tabular-nums"
                />
              </label>

              <label className="space-y-1.5">
                <span className="text-xs font-medium text-stone-700 dark:text-stone-300 block">
                  অতিরিক্ত মাস
                </span>
                <input
                  type="number"
                  min={0}
                  max={11}
                  value={calcMonths}
                  onChange={(e) => setCalcMonths(e.target.value)}
                  className="w-full min-h-[44px] px-3 rounded-xl border border-stone-200 dark:border-emerald-900/70 bg-stone-50 dark:bg-[#0F1815] text-sm text-stone-900 dark:text-stone-100 tabular-nums"
                />
              </label>
            </div>

            <label className="space-y-1.5 block">
              <span className="text-xs font-medium text-stone-700 dark:text-stone-300 block">
                অতিরিক্ত কাযা রোজা (দিন)
              </span>
              <input
                type="number"
                min={0}
                max={1000}
                value={calcRozaDays}
                onChange={(e) => setCalcRozaDays(e.target.value)}
                className="w-full min-h-[44px] px-3 rounded-xl border border-stone-200 dark:border-emerald-900/70 bg-stone-50 dark:bg-[#0F1815] text-sm text-stone-900 dark:text-stone-100 tabular-nums"
              />
            </label>

            {statusMsg && (
              <p className="text-xs font-medium text-emerald-700 dark:text-emerald-400">
                {statusMsg}
              </p>
            )}

            <button
              type="submit"
              className="w-full min-h-[44px] rounded-xl bg-emerald-700 hover:bg-emerald-800 dark:bg-emerald-600 dark:hover:bg-emerald-500 text-white text-sm font-semibold transition-colors"
            >
              তালিকায় যোগ করুন
            </button>
          </form>

          <div className="rounded-2xl border border-stone-200/90 dark:border-emerald-950/70 bg-white dark:bg-[#121C19] p-5 space-y-2.5">
            <h3 className="text-sm font-bold text-stone-900 dark:text-stone-100">
              কাযা নামাজ আদায়ের সহজ নিয়ম
            </h3>
            <ul className="space-y-2 text-xs text-stone-600 dark:text-stone-300 leading-relaxed list-disc pl-4">
              <li>প্রতিদিন ৫ ওয়াক্ত ফরজ নামাজের সাথে ১ দিন করে (অথবা প্রতি ওয়াক্তের শেষে ওই ওয়াক্তের) কাযা নামাজ পড়লে বছরে ৩৬৫ দিনের কাযা আদায় হয়ে যায়।</li>
              <li>কাযা নামাজের নিয়ত: “আমি আমার জিম্মায় থাকা সর্বপ্রথম (অথবা সর্বশেষ) ফজর/যোহর/আসর/মাগরিব/ইশার কাযা ফরজ আদায় করছি।”</li>
              <li>সূর্যোদয়, দ্বিপ্রহর (যাওয়াল) ও সূর্যাস্তের মাকরূহ সময় ব্যতীত দিনের যেকোনো সময় কাযা নামাজ আদায় করা যায়।</li>
              <li>শুধু ফরজ ও বিতর ওয়াজিবের কাযা আদায় করতে হয়; সুন্নাত নামাজের কাযা নেই।</li>
            </ul>
          </div>
        </aside>
      </div>
    </div>
  );
};
