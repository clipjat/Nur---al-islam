import React, {useMemo, useState} from 'react';
import {
  Award,
  BookCheck,
  CalendarRange,
  Check,
  Plus,
  RotateCcw,
  Search,
} from 'lucide-react';
import {QURAN_SURAHS} from '../data/quranData';
import {toBengaliDigits} from '../utils/bengali';

const KHATAM_STORAGE_KEY = 'noor_quran_khatam_v1';
const HIFZ_STORAGE_KEY = 'noor_quran_hifz_v1';
const TOTAL_JUZ = 30;
const TOTAL_MUSHAF_PAGES = 604;

interface KhatamState {
  targetDays: number;
  completedJuz: number[];
  startedAt: number;
}

type HifzStatus = 'new' | 'learning' | 'memorized';

interface HifzEntry {
  status: HifzStatus;
  revisions: number;
}

function loadKhatamState(): KhatamState {
  try {
    const raw = localStorage.getItem(KHATAM_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<KhatamState>;
      return {
        targetDays:
          typeof parsed.targetDays === 'number' && parsed.targetDays > 0
            ? parsed.targetDays
            : 30,
        completedJuz: Array.isArray(parsed.completedJuz)
          ? parsed.completedJuz.filter((j): j is number => typeof j === 'number')
          : [],
        startedAt:
          typeof parsed.startedAt === 'number' ? parsed.startedAt : Date.now(),
      };
    }
  } catch {
    // ignore
  }
  return {targetDays: 30, completedJuz: [], startedAt: Date.now()};
}

function loadHifzMap(): Record<number, HifzEntry> {
  try {
    const raw = localStorage.getItem(HIFZ_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Record<string, HifzEntry>;
      const out: Record<number, HifzEntry> = {};
      for (const [k, v] of Object.entries(parsed)) {
        const id = Number(k);
        if (Number.isFinite(id) && v && typeof v.status === 'string') {
          out[id] = {
            status: v.status,
            revisions: typeof v.revisions === 'number' ? v.revisions : 0,
          };
        }
      }
      return out;
    }
  } catch {
    // ignore
  }
  return {};
}

interface QuranPlannerPanelProps {
  mode: 'khatam' | 'hifz';
  onOpenSurah: (surahId: number) => void;
}

export const QuranPlannerPanel: React.FC<QuranPlannerPanelProps> = ({
  mode,
  onOpenSurah,
}) => {
  const [khatam, setKhatam] = useState<KhatamState>(() => loadKhatamState());
  const [hifzMap, setHifzMap] = useState<Record<number, HifzEntry>>(() => loadHifzMap());
  const [hifzQuery, setHifzQuery] = useState('');
  const [hifzFilter, setHifzFilter] = useState<'all' | HifzStatus>('all');

  const updateKhatam = (updater: (prev: KhatamState) => KhatamState) => {
    setKhatam((prev) => {
      const next = updater(prev);
      try {
        localStorage.setItem(KHATAM_STORAGE_KEY, JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });
  };

  const toggleJuz = (juz: number) => {
    updateKhatam((prev) => {
      const exists = prev.completedJuz.includes(juz);
      const nextList = exists
        ? prev.completedJuz.filter((j) => j !== juz)
        : [...prev.completedJuz, juz].sort((a, b) => a - b);
      return {...prev, completedJuz: nextList};
    });
  };

  const updateHifzEntry = (surahId: number, patch: Partial<HifzEntry>) => {
    setHifzMap((prev) => {
      const cur = prev[surahId] || {status: 'new', revisions: 0};
      const next = {...prev, [surahId]: {...cur, ...patch}};
      try {
        localStorage.setItem(HIFZ_STORAGE_KEY, JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });
  };

  const completedCount = khatam.completedJuz.length;
  const remainingJuz = TOTAL_JUZ - completedCount;
  const progressPct = Math.round((completedCount / TOTAL_JUZ) * 100);
  const pagesPerDay = Math.ceil(TOTAL_MUSHAF_PAGES / Math.max(1, khatam.targetDays));
  const pagesPerPrayer = (pagesPerDay / 5).toFixed(1);

  const estimatedEndDateLabel = useMemo(() => {
    const est = new Date(khatam.startedAt + khatam.targetDays * 24 * 60 * 60 * 1000);
    const months = [
      'জানুয়ারি',
      'ফেব্রুয়ারি',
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
    return `${toBengaliDigits(est.getDate())} ${months[est.getMonth()]} ${toBengaliDigits(est.getFullYear())}`;
  }, [khatam.startedAt, khatam.targetDays]);

  const hifzStats = useMemo(() => {
    let memorized = 0;
    let learning = 0;
    let totalRevisions = 0;
    for (const s of QURAN_SURAHS) {
      const entry = hifzMap[s.id];
      if (entry?.status === 'memorized') memorized += 1;
      if (entry?.status === 'learning') learning += 1;
      totalRevisions += entry?.revisions || 0;
    }
    return {memorized, learning, totalRevisions};
  }, [hifzMap]);

  const filteredSurahs = useMemo(() => {
    const q = hifzQuery.trim().toLowerCase();
    return QURAN_SURAHS.filter((s) => {
      const status = hifzMap[s.id]?.status || 'new';
      if (hifzFilter !== 'all' && status !== hifzFilter) return false;
      if (!q) return true;
      return (
        s.nameBn.toLowerCase().includes(q) ||
        toBengaliDigits(s.id).includes(q) ||
        String(s.id).includes(q)
      );
    });
  }, [hifzMap, hifzQuery, hifzFilter]);

  if (mode === 'khatam') {
    return (
      <div className="space-y-5">
        <section className="rounded-2xl border border-stone-200/90 dark:border-emerald-950/70 bg-white dark:bg-[#121C19] p-5 sm:p-6 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <p className="text-xs font-medium text-emerald-700 dark:text-emerald-400 flex items-center gap-1.5">
                <CalendarRange className="w-4 h-4" />
                <span>কুরআন খতম প্ল্যানার (৩০ পারা · ৬০৪ পৃষ্ঠা)</span>
              </p>
              <h2 className="text-xl font-bold text-stone-900 dark:text-stone-50 mt-0.5 tabular-nums">
                সম্পন্ন: {toBengaliDigits(completedCount)} / ৩০ পারা ({toBengaliDigits(progressPct)}%)
              </h2>
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              {[30, 60, 90].map((days) => (
                <button
                  key={days}
                  type="button"
                  onClick={() => updateKhatam((prev) => ({...prev, targetDays: days}))}
                  className={`min-h-[36px] px-3 rounded-xl border text-xs font-medium transition-colors tabular-nums ${
                    khatam.targetDays === days
                      ? 'bg-emerald-700 border-emerald-700 text-white'
                      : 'bg-stone-50 dark:bg-[#0F1815] border-stone-200 dark:border-emerald-900/70 text-stone-700 dark:text-stone-300'
                  }`}
                >
                  {toBengaliDigits(days)} দিনে খতম
                </button>
              ))}
              {completedCount > 0 && (
                <button
                  type="button"
                  onClick={() =>
                    updateKhatam((prev) => ({...prev, completedJuz: [], startedAt: Date.now()}))
                  }
                  className="min-h-[36px] inline-flex items-center gap-1 px-2.5 rounded-xl border border-stone-200 dark:border-emerald-900/70 text-xs text-stone-600 dark:text-stone-300 hover:text-rose-600"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>রিসেট</span>
                </button>
              )}
            </div>
          </div>

          <div className="h-2.5 w-full rounded-full bg-stone-100 dark:bg-emerald-950 overflow-hidden">
            <div
              className="h-full rounded-full bg-emerald-600 dark:bg-emerald-400 transition-all duration-300"
              style={{width: `${progressPct}%`}}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="rounded-xl bg-stone-50 dark:bg-[#0F1815] border border-stone-200/70 dark:border-emerald-950/60 p-3.5">
              <p className="text-[11px] text-stone-500 dark:text-stone-400">দৈনিক তিলাওয়াত লক্ষ্য</p>
              <p className="text-base font-bold text-stone-900 dark:text-stone-100 tabular-nums mt-0.5">
                দৈনিক {toBengaliDigits(pagesPerDay)} পৃষ্ঠা
              </p>
              <p className="text-[11px] text-emerald-700 dark:text-emerald-400 tabular-nums">
                প্রতি ওয়াক্তে প্রায় {toBengaliDigits(pagesPerPrayer)} পৃষ্ঠা
              </p>
            </div>
            <div className="rounded-xl bg-stone-50 dark:bg-[#0F1815] border border-stone-200/70 dark:border-emerald-950/60 p-3.5">
              <p className="text-[11px] text-stone-500 dark:text-stone-400">বাকি পারা</p>
              <p className="text-base font-bold text-stone-900 dark:text-stone-100 tabular-nums mt-0.5">
                {toBengaliDigits(remainingJuz)} পারা বাকি
              </p>
              <p className="text-[11px] text-stone-500 dark:text-stone-400 tabular-nums">
                প্রায় {toBengaliDigits(remainingJuz * 20)} পৃষ্ঠা
              </p>
            </div>
            <div className="rounded-xl bg-stone-50 dark:bg-[#0F1815] border border-stone-200/70 dark:border-emerald-950/60 p-3.5">
              <p className="text-[11px] text-stone-500 dark:text-stone-400">সম্ভাব্য খতম সমাপ্তি</p>
              <p className="text-base font-bold text-emerald-700 dark:text-emerald-400 tabular-nums mt-0.5">
                {estimatedEndDateLabel}
              </p>
              <p className="text-[11px] text-stone-500 dark:text-stone-400">
                {toBengaliDigits(khatam.targetDays)} দিনের পরিকল্পনায়
              </p>
            </div>
          </div>

          <div className="space-y-2.5">
            <p className="text-xs font-semibold text-stone-700 dark:text-stone-300">
              পারাভিত্তিক চেকলিস্ট (সম্পন্ন পারায় ট্যাপ করুন)
            </p>
            <div className="grid grid-cols-5 sm:grid-cols-6 md:grid-cols-10 gap-2">
              {Array.from({length: TOTAL_JUZ}, (_, i) => i + 1).map((juz) => {
                const done = khatam.completedJuz.includes(juz);
                return (
                  <button
                    key={juz}
                    type="button"
                    onClick={() => toggleJuz(juz)}
                    className={`min-h-[48px] rounded-xl border flex flex-col items-center justify-center gap-0.5 text-xs font-semibold tabular-nums transition-colors ${
                      done
                        ? 'bg-emerald-700 border-emerald-700 text-white'
                        : 'bg-stone-50 dark:bg-[#0F1815] border-stone-200 dark:border-emerald-900/70 text-stone-700 dark:text-stone-200 hover:border-emerald-600/60'
                    }`}
                  >
                    <span>পারা {toBengaliDigits(juz)}</span>
                    {done && <Check className="w-3.5 h-3.5" />}
                  </button>
                );
              })}
            </div>
          </div>
        </section>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <section className="rounded-2xl border border-stone-200/90 dark:border-emerald-950/70 bg-white dark:bg-[#121C19] p-5 sm:p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <p className="text-xs font-medium text-emerald-700 dark:text-emerald-400 flex items-center gap-1.5">
              <BookCheck className="w-4 h-4" />
              <span>সূরা হিফজ (মুখস্থ) ও মুরাজআহ ট্র্যাকার</span>
            </p>
            <h2 className="text-xl font-bold text-stone-900 dark:text-stone-50 mt-0.5 tabular-nums">
              মুখস্থ সম্পন্ন: {toBengaliDigits(hifzStats.memorized)}টি · চলমান:{' '}
              {toBengaliDigits(hifzStats.learning)}টি · মোট রিভিশন:{' '}
              {toBengaliDigits(hifzStats.totalRevisions)} বার
            </h2>
          </div>

          <div className="inline-flex items-center gap-1.5 text-xs font-medium text-amber-700 dark:text-amber-300">
            <Award className="w-4 h-4" />
            <span>নিয়মিত রিভিশন (মুরাজআহ) হিফজ ধরে রাখে</span>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row gap-2.5">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={hifzQuery}
              onChange={(e) => setHifzQuery(e.target.value)}
              placeholder="সূরার নাম বা নম্বর দিয়ে খুঁজুন..."
              className="w-full min-h-[42px] pl-10 pr-3 rounded-xl border border-stone-200 dark:border-emerald-900/70 bg-stone-50 dark:bg-[#0F1815] text-sm"
            />
          </div>

          <div className="flex flex-wrap gap-1.5">
            {(
              [
                {id: 'all', label: 'সব সূরা'},
                {id: 'memorized', label: 'মুখস্থ'},
                {id: 'learning', label: 'চলছে'},
                {id: 'new', label: 'বাকি'},
              ] as const
            ).map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setHifzFilter(f.id)}
                className={`min-h-[42px] px-3 rounded-xl border text-xs font-medium transition-colors ${
                  hifzFilter === f.id
                    ? 'bg-emerald-700 border-emerald-700 text-white'
                    : 'bg-stone-50 dark:bg-[#0F1815] border-stone-200 dark:border-emerald-900/70 text-stone-700 dark:text-stone-300'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>
        </div>

        <div className="divide-y divide-stone-100 dark:divide-emerald-950/60">
          {filteredSurahs.map((surah) => {
            const entry = hifzMap[surah.id] || {status: 'new', revisions: 0};
            return (
              <div
                key={surah.id}
                className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <button
                  type="button"
                  onClick={() => onOpenSurah(surah.id)}
                  className="text-left min-w-0 group"
                >
                  <p className="text-sm font-bold text-stone-900 dark:text-stone-100 group-hover:text-emerald-700 dark:group-hover:text-emerald-400">
                    {toBengaliDigits(surah.id)}. {surah.nameBn}{' '}
                    <span className="font-arabic font-normal text-base text-emerald-800 dark:text-emerald-300 ml-1">
                      ({surah.nameAr})
                    </span>
                  </p>
                  <p className="text-xs text-stone-500 dark:text-stone-400 tabular-nums">
                    {toBengaliDigits(surah.totalAyahs)} আয়াত · রিভিশন: {toBengaliDigits(entry.revisions)} বার
                  </p>
                </button>

                <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                  {(
                    [
                      {id: 'new' as HifzStatus, label: 'নতুন'},
                      {id: 'learning' as HifzStatus, label: 'চলছে'},
                      {id: 'memorized' as HifzStatus, label: 'মুখস্থ'},
                    ] as const
                  ).map((st) => (
                    <button
                      key={st.id}
                      type="button"
                      onClick={() => updateHifzEntry(surah.id, {status: st.id})}
                      className={`min-h-[34px] px-2.5 rounded-lg border text-xs font-medium transition-colors ${
                        entry.status === st.id
                          ? st.id === 'memorized'
                            ? 'bg-emerald-700 border-emerald-700 text-white'
                            : st.id === 'learning'
                              ? 'bg-amber-600 border-amber-600 text-white'
                              : 'bg-stone-700 border-stone-700 text-white'
                          : 'bg-stone-50 dark:bg-[#0F1815] border-stone-200 dark:border-emerald-900/70 text-stone-600 dark:text-stone-300'
                      }`}
                    >
                      {st.label}
                    </button>
                  ))}

                  <button
                    type="button"
                    onClick={() =>
                      updateHifzEntry(surah.id, {revisions: entry.revisions + 1})
                    }
                    className="min-h-[34px] inline-flex items-center gap-1 px-2.5 rounded-lg border border-emerald-200 dark:border-emerald-800 bg-emerald-50/70 dark:bg-emerald-950/40 text-xs font-semibold text-emerald-800 dark:text-emerald-300 hover:bg-emerald-100 transition-colors tabular-nums"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>রিভিশন</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
};
