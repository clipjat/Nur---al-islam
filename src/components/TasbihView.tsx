import React, {useEffect, useMemo, useState} from 'react';
import {History, Plus, RotateCcw, Trash2, Volume2, VolumeX} from 'lucide-react';
import {ZIKR_PRESETS} from '../data/duasAndZikr';
import {TasbihDayLog, ZikrPreset} from '../types/islamic';
import {toBengaliDigits} from '../utils/bengali';
import {
  clearTasbihHistory,
  formatTasbihDateLabelBn,
  getTasbihSummaryStats,
  loadTasbihHistory,
  recordTasbihTap,
  TASBIH_HISTORY_EVENT,
} from '../utils/tasbihHistory';

function playSoftClickSound() {
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as {webkitAudioContext: typeof AudioContext}).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(520, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(240, ctx.currentTime + 0.04);
    gain.gain.setValueAtTime(0.08, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.045);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.05);
  } catch {
    // Ignore audio context errors
  }
}

interface TasbihViewProps {
  timeZone?: string;
}

export const TasbihView: React.FC<TasbihViewProps> = ({timeZone}) => {
  const [customZikrs, setCustomZikrs] = useState<ZikrPreset[]>(() => {
    try {
      const saved = localStorage.getItem('noor_custom_zikrs');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  const allZikrs = [...ZIKR_PRESETS, ...customZikrs];
  const [selectedId, setSelectedId] = useState<string>(allZikrs[0].id);
  const [target, setTarget] = useState<number>(33);
  const [soundEnabled, setSoundEnabled] = useState(true);

  const [counts, setCounts] = useState<Record<string, number>>(() => {
    try {
      const saved = localStorage.getItem('noor_tasbih_counts');
      return saved ? JSON.parse(saved) : {};
    } catch {
      return {};
    }
  });

  const [totalLifetime, setTotalLifetime] = useState<number>(() => {
    const saved = localStorage.getItem('noor_tasbih_lifetime');
    return saved ? Number(saved) || 0 : 0;
  });

  const [showAddForm, setShowAddForm] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newArabic, setNewArabic] = useState('');
  const [newMeaning, setNewMeaning] = useState('');
  const [history, setHistory] = useState<Record<string, TasbihDayLog>>(() => loadTasbihHistory());
  const [confirmClearLog, setConfirmClearLog] = useState(false);

  useEffect(() => {
    const sync = () => setHistory(loadTasbihHistory());
    window.addEventListener(TASBIH_HISTORY_EVENT, sync);
    window.addEventListener('storage', sync);
    return () => {
      window.removeEventListener(TASBIH_HISTORY_EVENT, sync);
      window.removeEventListener('storage', sync);
    };
  }, []);

  const summary = useMemo(() => getTasbihSummaryStats(history, timeZone), [history, timeZone]);

  const activeZikr = allZikrs.find((z) => z.id === selectedId) || allZikrs[0];
  const currentCount = counts[activeZikr.id] || 0;
  const progress = target > 0 ? Math.min(1, (currentCount % target || (currentCount > 0 && currentCount % target === 0 ? target : 0)) / target) : 0;
  const completedRounds = target > 0 ? Math.floor(currentCount / target) : 0;

  const handleTap = () => {
    if (soundEnabled) {
      playSoftClickSound();
    }
    if (typeof navigator !== 'undefined' && navigator.vibrate) {
      navigator.vibrate(15);
    }

    const nextCounts = {
      ...counts,
      [activeZikr.id]: currentCount + 1,
    };
    setCounts(nextCounts);
    localStorage.setItem('noor_tasbih_counts', JSON.stringify(nextCounts));

    const nextLife = totalLifetime + 1;
    setTotalLifetime(nextLife);
    localStorage.setItem('noor_tasbih_lifetime', String(nextLife));

    const nextHistory = recordTasbihTap(activeZikr.id, activeZikr.titleBn, timeZone);
    setHistory(nextHistory);
  };

  const handleResetCurrent = () => {
    const nextCounts = {...counts, [activeZikr.id]: 0};
    setCounts(nextCounts);
    localStorage.setItem('noor_tasbih_counts', JSON.stringify(nextCounts));
  };

  const handleAddCustom = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim()) return;
    const item: ZikrPreset = {
      id: `custom-${Date.now()}`,
      titleBn: newTitle.trim(),
      arabic: newArabic.trim() || 'ذِكْرُ اللَّهِ',
      meaningBn: newMeaning.trim() || 'ব্যক্তিগত জিকির',
      defaultTarget: 33,
    };
    const next = [...customZikrs, item];
    setCustomZikrs(next);
    localStorage.setItem('noor_custom_zikrs', JSON.stringify(next));
    setSelectedId(item.id);
    setNewTitle('');
    setNewArabic('');
    setNewMeaning('');
    setShowAddForm(false);
  };

  const radius = 92;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference * (1 - progress);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      {/* Left: Interactive Counter */}
      <section className="lg:col-span-7 rounded-2xl border border-stone-200/90 dark:border-emerald-950/70 bg-white dark:bg-[#121C19] p-6 flex flex-col items-center text-center space-y-6">
        <div className="w-full flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-stone-100 dark:border-emerald-950/60">
          <div className="text-left">
            <h1 className="text-xl font-bold text-stone-900 dark:text-stone-100">
              ডিজিটাল তাসবিহ ও জিকির
            </h1>
            <p className="text-xs text-stone-500 dark:text-stone-400 tabular-nums mt-0.5">
              সর্বমোট জিকির: {toBengaliDigits(totalLifetime)} বার
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setSoundEnabled(!soundEnabled)}
              className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl border border-stone-200 dark:border-emerald-900/70 text-stone-600 dark:text-stone-300 hover:bg-stone-100 dark:hover:bg-emerald-950/50"
              aria-label="শব্দ চালু বা বন্ধ করুন"
            >
              {soundEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
            </button>
            <button
              type="button"
              onClick={handleResetCurrent}
              className="min-h-[40px] inline-flex items-center gap-1.5 px-3 rounded-xl border border-stone-200 dark:border-emerald-900/70 text-xs font-medium text-stone-600 dark:text-stone-300 hover:bg-stone-100 dark:hover:bg-emerald-950/50"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>রিসেট</span>
            </button>
          </div>
        </div>

        {/* Selected Zikr Text */}
        <div className="space-y-2 max-w-md">
          <p className="font-arabic text-3xl sm:text-4xl text-emerald-800 dark:text-emerald-300 leading-relaxed">
            {activeZikr.arabic}
          </p>
          <p className="text-lg font-bold text-stone-900 dark:text-stone-100">
            {activeZikr.titleBn}
          </p>
          <p className="text-sm text-stone-500 dark:text-stone-400">
            {activeZikr.meaningBn}
          </p>
        </div>

        {/* Tactile Counter Ring Button */}
        <button
          type="button"
          onClick={handleTap}
          className="group relative w-56 h-56 rounded-full flex items-center justify-center focus:outline-none focus-visible:ring-4 focus-visible:ring-emerald-500/40 active:scale-[0.97] transition-transform cursor-pointer select-none"
          aria-label="তাসবিহ গণনা করুন"
        >
          <svg viewBox="0 0 220 220" className="w-full h-full -rotate-90">
            <circle
              cx="110"
              cy="110"
              r={radius}
              fill="none"
              stroke="currentColor"
              className="text-stone-100 dark:text-emerald-950"
              strokeWidth="12"
            />
            <circle
              cx="110"
              cy="110"
              r={radius}
              fill="none"
              stroke="currentColor"
              className="text-emerald-600 dark:text-emerald-400 transition-all duration-150"
              strokeWidth="12"
              strokeLinecap="round"
              strokeDasharray={circumference}
              strokeDashoffset={target > 0 ? dashOffset : 0}
            />
          </svg>
          <div className="absolute inset-4 rounded-full bg-stone-50 dark:bg-[#0F1815] border border-stone-200/80 dark:border-emerald-900/60 flex flex-col items-center justify-center group-hover:border-emerald-500/50 transition-colors">
            <span className="text-5xl font-bold text-stone-900 dark:text-stone-50 font-mono-nums tabular-nums">
              {toBengaliDigits(currentCount)}
            </span>
            <span className="text-xs text-stone-500 dark:text-stone-400 mt-1.5 tabular-nums">
              {target > 0
                ? `লক্ষ্য: ${toBengaliDigits(target)} · চক্র: ${toBengaliDigits(completedRounds)}`
                : 'সীমাহীন গণনা'}
            </span>
            <span className="text-[11px] font-medium text-emerald-700 dark:text-emerald-400 mt-2">
              গণনা করতে ট্যাপ করুন
            </span>
          </div>
        </button>

        {/* Target Selector */}
        <div className="flex flex-wrap items-center justify-center gap-2 pt-2">
          {[33, 99, 100, 0].map((val) => (
            <button
              key={val}
              type="button"
              onClick={() => setTarget(val)}
              className={`min-h-[40px] px-4 rounded-xl text-xs font-semibold transition-colors ${
                target === val
                  ? 'bg-emerald-700 dark:bg-emerald-600 text-white'
                  : 'bg-stone-100 dark:bg-[#0F1815] text-stone-700 dark:text-stone-300 hover:bg-stone-200 dark:hover:bg-emerald-950/60'
              }`}
            >
              {val === 0 ? 'অসীম' : `${toBengaliDigits(val)} বার`}
            </button>
          ))}
        </div>
      </section>

      {/* Right: Zikr Presets & Custom Zikr */}
      <aside className="lg:col-span-5 space-y-4">
        <div className="rounded-2xl border border-stone-200/90 dark:border-emerald-950/70 bg-white dark:bg-[#121C19] p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-stone-900 dark:text-stone-100">
              জিকির নির্বাচন করুন
            </h2>
            <button
              type="button"
              onClick={() => setShowAddForm(!showAddForm)}
              className="min-h-[38px] inline-flex items-center gap-1 px-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/70 text-emerald-700 dark:text-emerald-300 text-xs font-semibold"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>নতুন যোগ</span>
            </button>
          </div>

          {showAddForm && (
            <form onSubmit={handleAddCustom} className="rounded-xl bg-stone-50 dark:bg-[#0F1815] p-3.5 space-y-2.5 border border-stone-200 dark:border-emerald-900/60">
              <input
                type="text"
                required
                value={newTitle}
                onChange={(e) => setNewTitle(e.target.value)}
                placeholder="জিকিরের নাম (যেমন: ইয়া হায়্যু ইয়া কাইয়্যূম)"
                className="w-full min-h-[40px] px-3 rounded-lg border border-stone-200 dark:border-emerald-900/70 bg-white dark:bg-[#121C19] text-sm text-stone-900 dark:text-stone-100"
              />
              <input
                type="text"
                value={newArabic}
                onChange={(e) => setNewArabic(e.target.value)}
                placeholder="আরবি (ঐচ্ছিক)"
                className="w-full min-h-[40px] px-3 rounded-lg border border-stone-200 dark:border-emerald-900/70 bg-white dark:bg-[#121C19] text-sm text-stone-900 dark:text-stone-100"
              />
              <input
                type="text"
                value={newMeaning}
                onChange={(e) => setNewMeaning(e.target.value)}
                placeholder="বাংলা অর্থ (ঐচ্ছিক)"
                className="w-full min-h-[40px] px-3 rounded-lg border border-stone-200 dark:border-emerald-900/70 bg-white dark:bg-[#121C19] text-sm text-stone-900 dark:text-stone-100"
              />
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowAddForm(false)}
                  className="px-3 py-1.5 text-xs text-stone-600 dark:text-stone-400"
                >
                  বাতিল
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 rounded-lg bg-emerald-700 text-white text-xs font-medium"
                >
                  সংরক্ষণ করুন
                </button>
              </div>
            </form>
          )}

          <div className="space-y-2">
            {allZikrs.map((z) => {
              const active = z.id === activeZikr.id;
              const cnt = counts[z.id] || 0;
              return (
                <button
                  key={z.id}
                  type="button"
                  onClick={() => {
                    setSelectedId(z.id);
                    setTarget(z.defaultTarget);
                  }}
                  className={`w-full min-h-[58px] flex items-center justify-between gap-3 px-4 py-3 rounded-xl border text-left transition-colors ${
                    active
                      ? 'bg-emerald-50/90 dark:bg-emerald-950/60 border-emerald-500/60'
                      : 'bg-stone-50/60 dark:bg-[#0F1815] border-stone-200/80 dark:border-emerald-950/60 hover:bg-stone-100 dark:hover:bg-emerald-950/30'
                  }`}
                >
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-stone-900 dark:text-stone-100 truncate">
                      {z.titleBn}
                    </p>
                    <p className="font-arabic text-base text-emerald-800 dark:text-emerald-300 truncate">
                      {z.arabic}
                    </p>
                  </div>
                  <span className="text-xs font-semibold text-emerald-700 dark:text-emerald-400 tabular-nums shrink-0">
                    {toBengaliDigits(cnt)} বার
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Compact Daily Zikr History & Log Panel */}
        <div className="rounded-2xl border border-stone-200/90 dark:border-emerald-950/70 bg-white dark:bg-[#121C19] p-5 space-y-3.5">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-base font-bold text-stone-900 dark:text-stone-100 flex items-center gap-2">
              <History className="w-4 h-4 text-emerald-700 dark:text-emerald-400" />
              <span>দৈনিক জিকিরের লগ</span>
            </h2>
            {summary.recentLogs.length > 0 && (
              <div className="flex items-center gap-1.5">
                {confirmClearLog ? (
                  <>
                    <button
                      type="button"
                      onClick={() => {
                        setHistory(clearTasbihHistory());
                        setConfirmClearLog(false);
                      }}
                      className="min-h-[32px] px-2.5 rounded-lg bg-rose-600 text-white text-[11px] font-semibold"
                    >
                      নিশ্চিত মুছুন
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmClearLog(false)}
                      className="min-h-[32px] px-2 rounded-lg text-[11px] text-stone-500 hover:bg-stone-100 dark:hover:bg-emerald-950/50"
                    >
                      বাতিল
                    </button>
                  </>
                ) : (
                  <button
                    type="button"
                    onClick={() => setConfirmClearLog(true)}
                    className="min-h-[32px] inline-flex items-center gap-1 px-2.5 rounded-lg text-[11px] font-medium text-stone-500 hover:text-rose-600 hover:bg-stone-100 dark:hover:bg-emerald-950/50 transition-colors"
                  >
                    <Trash2 className="w-3 h-3" />
                    <span>লগ মুছুন</span>
                  </button>
                )}
              </div>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2 text-xs text-stone-600 dark:text-stone-300 tabular-nums pb-2 border-b border-stone-100 dark:border-emerald-950/60">
            <span>আজ: {toBengaliDigits(summary.todayTotal)} বার</span>
            <span aria-hidden="true">·</span>
            <span>৭ দিনে: {toBengaliDigits(summary.last7DaysTotal)} বার</span>
            <span aria-hidden="true">·</span>
            <span>ধারাবাহিক: {toBengaliDigits(summary.streakDays)} দিন</span>
          </div>

          {summary.recentLogs.length === 0 ? (
            <p className="text-xs text-stone-500 dark:text-stone-400 py-3 leading-relaxed">
              জিকির গণনা শুরু করলে প্রতিদিনের তারিখভিত্তিক হিসাব এখানে স্বয়ংক্রিয়ভাবে সংরক্ষিত হবে।
            </p>
          ) : (
            <div className="max-h-64 overflow-y-auto divide-y divide-stone-100 dark:divide-emerald-950/60">
              {summary.recentLogs.map((log) => {
                const topItems = Object.values(log.byZikr)
                  .filter((item) => item.count > 0)
                  .sort((a, b) => b.count - a.count)
                  .slice(0, 3);
                return (
                  <div
                    key={log.dateKey}
                    className="py-2.5 flex items-start justify-between gap-3"
                  >
                    <div className="min-w-0 space-y-0.5">
                      <p className="text-xs font-semibold text-stone-800 dark:text-stone-200">
                        {formatTasbihDateLabelBn(log.dateKey, summary.todayKey)}
                      </p>
                      <p className="text-[11px] text-stone-500 dark:text-stone-400 truncate tabular-nums">
                        {topItems
                          .map((x) => `${x.titleBn} ${toBengaliDigits(x.count)}`)
                          .join(' · ')}
                      </p>
                    </div>
                    <span className="text-xs font-bold text-emerald-700 dark:text-emerald-300 tabular-nums shrink-0 pt-0.5">
                      {toBengaliDigits(log.totalCount)} বার
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </aside>
    </div>
  );
};
