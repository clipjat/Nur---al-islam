import React, {useEffect, useMemo, useState} from 'react';
import {
  Check,
  Coins,
  Edit3,
  HeartHandshake,
  Lock,
  NotebookPen,
  Pin,
  Plus,
  Search,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import {
  PersonalDuaCategory,
  PersonalDuaEntry,
  SadaqahCategory,
  SadaqahEntry,
} from '../types/islamic';
import {toBengaliDigits} from '../utils/bengali';
import {getDateKeyForTimeZone} from '../utils/dailyAmalReminder';
import {IslamicCornerFiligree} from './IslamicCornerFiligree';

export const PERSONAL_DUAS_STORAGE_KEY = 'noor_personal_duas_v1';
export const SADAQAH_LOG_STORAGE_KEY = 'noor_sadaqah_log_v1';

const DUA_CATEGORIES: PersonalDuaCategory[] = [
  'পরিবার ও মা-বাবা',
  'রিজিক ও বরকত',
  'সুস্থতা ও শিফা',
  'দ্বীন ও ইলম',
  'ব্যক্তিগত চাওয়া',
];

const SADAQAH_CATEGORIES: SadaqahCategory[] = [
  'এতিম ও মিসকিন',
  'মসজিদ ও মাদ্রাসা',
  'আত্মীয়-স্বজন',
  'ইলম ও দাওয়াহ',
  'সাধারণ সদকা',
];

function loadPersonalDuas(): PersonalDuaEntry[] {
  try {
    const raw = localStorage.getItem(PERSONAL_DUAS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function loadSadaqahLogs(): SadaqahEntry[] {
  try {
    const raw = localStorage.getItem(SADAQAH_LOG_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function padTwo(n: number): string {
  return String(n).padStart(2, '0');
}

function getDefaultIsoDate(timeZone?: string): string {
  const key = getDateKeyForTimeZone(new Date(), timeZone);
  const [y, m, d] = key.split('-').map(Number);
  if (!y || !m || !d) return new Date().toISOString().slice(0, 10);
  return `${y}-${padTwo(m)}-${padTwo(d)}`;
}

function formatIsoDateBn(isoDate: string): string {
  const [y, m, d] = isoDate.split('-');
  if (!y || !m || !d) return isoDate;
  return toBengaliDigits(`${d}/${m}/${y}`);
}

interface PersonalDuaAndSadaqahViewProps {
  timeZone?: string;
}

export const PersonalDuaAndSadaqahView: React.FC<PersonalDuaAndSadaqahViewProps> = ({
  timeZone = 'Asia/Dhaka',
}) => {
  const [subTab, setSubTab] = useState<'diary' | 'sadaqah'>('diary');

  // --- Private Dua Diary State ---
  const [duas, setDuas] = useState<PersonalDuaEntry[]>(() => loadPersonalDuas());
  const [duaFilterCat, setDuaFilterCat] = useState<'all' | PersonalDuaCategory>('all');
  const [duaStatusFilter, setDuaStatusFilter] = useState<'all' | 'active' | 'answered'>('all');
  const [duaSearch, setDuaSearch] = useState('');
  const [showDuaForm, setShowDuaForm] = useState(false);
  const [editingDuaId, setEditingDuaId] = useState<string | null>(null);
  const [duaTitle, setDuaTitle] = useState('');
  const [duaContent, setDuaContent] = useState('');
  const [duaCategory, setDuaCategory] = useState<PersonalDuaCategory>('ব্যক্তিগত চাওয়া');
  const [duaPinned, setDuaPinned] = useState(false);

  // --- Sadaqah Tracker State ---
  const [sadaqahLogs, setSadaqahLogs] = useState<SadaqahEntry[]>(() => loadSadaqahLogs());
  const [sadaqahFilterCat, setSadaqahFilterCat] = useState<'all' | SadaqahCategory>('all');
  const [sadaqahAmount, setSadaqahAmount] = useState('');
  const [sadaqahCat, setSadaqahCat] = useState<SadaqahCategory>('সাধারণ সদকা');
  const [sadaqahDate, setSadaqahDate] = useState<string>(() => getDefaultIsoDate(timeZone));
  const [sadaqahNote, setSadaqahNote] = useState('');
  const [sadaqahSecret, setSadaqahSecret] = useState(true);
  const [sadaqahNotice, setSadaqahNotice] = useState<string | null>(null);

  useEffect(() => {
    const syncFromStorage = () => {
      setDuas(loadPersonalDuas());
      setSadaqahLogs(loadSadaqahLogs());
    };
    window.addEventListener('storage', syncFromStorage);
    return () => window.removeEventListener('storage', syncFromStorage);
  }, []);

  const persistDuas = (next: PersonalDuaEntry[]) => {
    setDuas(next);
    try {
      localStorage.setItem(PERSONAL_DUAS_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // ignore storage errors
    }
  };

  const persistSadaqah = (next: SadaqahEntry[]) => {
    setSadaqahLogs(next);
    try {
      localStorage.setItem(SADAQAH_LOG_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // ignore storage errors
    }
  };

  const openNewDuaForm = () => {
    setEditingDuaId(null);
    setDuaTitle('');
    setDuaContent('');
    setDuaCategory('ব্যক্তিগত চাওয়া');
    setDuaPinned(false);
    setShowDuaForm(true);
  };

  const openEditDuaForm = (item: PersonalDuaEntry) => {
    setEditingDuaId(item.id);
    setDuaTitle(item.title);
    setDuaContent(item.content);
    setDuaCategory(item.category);
    setDuaPinned(item.isPinned);
    setShowDuaForm(true);
  };

  const handleSaveDua = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanTitle = duaTitle.trim();
    const cleanContent = duaContent.trim();
    if (!cleanTitle && !cleanContent) return;

    const nowMs = Date.now();
    if (editingDuaId) {
      const next = duas.map((d) =>
        d.id === editingDuaId
          ? {
              ...d,
              title: cleanTitle || cleanContent.slice(0, 42),
              content: cleanContent || cleanTitle,
              category: duaCategory,
              isPinned: duaPinned,
              updatedAt: nowMs,
            }
          : d
      );
      persistDuas(next);
    } else {
      const newEntry: PersonalDuaEntry = {
        id: `dua-${nowMs}-${Math.random().toString(36).slice(2, 6)}`,
        title: cleanTitle || cleanContent.slice(0, 42),
        content: cleanContent || cleanTitle,
        category: duaCategory,
        isAnswered: false,
        isPinned: duaPinned,
        createdAt: nowMs,
        updatedAt: nowMs,
      };
      persistDuas([newEntry, ...duas]);
    }
    setShowDuaForm(false);
    setEditingDuaId(null);
  };

  const toggleDuaAnswered = (id: string) => {
    const nowMs = Date.now();
    persistDuas(
      duas.map((d) =>
        d.id === id
          ? {
              ...d,
              isAnswered: !d.isAnswered,
              answeredAt: !d.isAnswered ? nowMs : undefined,
              updatedAt: nowMs,
            }
          : d
      )
    );
  };

  const toggleDuaPin = (id: string) => {
    persistDuas(
      duas.map((d) => (d.id === id ? {...d, isPinned: !d.isPinned} : d))
    );
  };

  const deleteDua = (id: string) => {
    persistDuas(duas.filter((d) => d.id !== id));
  };

  const filteredDuas = useMemo(() => {
    const q = duaSearch.trim().toLowerCase();
    return [...duas]
      .filter((item) => {
        if (duaFilterCat !== 'all' && item.category !== duaFilterCat) return false;
        if (duaStatusFilter === 'active' && item.isAnswered) return false;
        if (duaStatusFilter === 'answered' && !item.isAnswered) return false;
        if (
          q &&
          !item.title.toLowerCase().includes(q) &&
          !item.content.toLowerCase().includes(q) &&
          !item.category.toLowerCase().includes(q)
        ) {
          return false;
        }
        return true;
      })
      .sort((a, b) => {
        if (a.isPinned !== b.isPinned) return a.isPinned ? -1 : 1;
        return b.updatedAt - a.updatedAt;
      });
  }, [duas, duaFilterCat, duaStatusFilter, duaSearch]);

  const duaStats = useMemo(() => {
    const answered = duas.filter((d) => d.isAnswered).length;
    return {
      total: duas.length,
      answered,
      active: duas.length - answered,
    };
  }, [duas]);

  const handleAddSadaqah = (e: React.FormEvent) => {
    e.preventDefault();
    const numericStr = sadaqahAmount.replace(/[০-৯]/g, (d) =>
      String('০১২৩৪৫৬৭৮৯'.indexOf(d))
    );
    const amount = Number(numericStr);
    if (!Number.isFinite(amount) || amount <= 0) return;

    const entry: SadaqahEntry = {
      id: `sdq-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      amount: Math.round(amount),
      category: sadaqahCat,
      dateKey: sadaqahDate || getDefaultIsoDate(timeZone),
      note: sadaqahNote.trim(),
      isSecret: sadaqahSecret,
      createdAt: Date.now(),
    };
    persistSadaqah([entry, ...sadaqahLogs]);
    setSadaqahAmount('');
    setSadaqahNote('');
    setSadaqahNotice('আলহামদুলিল্লাহ! সদকার হিসাব সংরক্ষিত হয়েছে।');
    window.setTimeout(() => setSadaqahNotice(null), 3500);
  };

  const deleteSadaqah = (id: string) => {
    persistSadaqah(sadaqahLogs.filter((item) => item.id !== id));
  };

  const currentMonthPrefix = getDefaultIsoDate(timeZone).slice(0, 7);

  const sadaqahSummary = useMemo(() => {
    let totalAll = 0;
    let totalThisMonth = 0;
    let countThisMonth = 0;
    for (const item of sadaqahLogs) {
      totalAll += item.amount;
      if (item.dateKey.startsWith(currentMonthPrefix)) {
        totalThisMonth += item.amount;
        countThisMonth += 1;
      }
    }
    return {
      totalAll,
      totalThisMonth,
      countThisMonth,
      totalEntries: sadaqahLogs.length,
    };
  }, [sadaqahLogs, currentMonthPrefix]);

  const filteredSadaqah = useMemo(() => {
    return sadaqahLogs.filter((item) =>
      sadaqahFilterCat === 'all' ? true : item.category === sadaqahFilterCat
    );
  }, [sadaqahLogs, sadaqahFilterCat]);

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="relative overflow-hidden rounded-2xl border border-stone-200/80 dark:border-emerald-950/70 bg-gradient-to-br from-white via-white to-[#FBF5E6] dark:from-[#121C19] dark:via-[#121C19] dark:to-emerald-950/35 p-5 sm:p-6 space-y-4">
        <IslamicCornerFiligree tone="gold" />
        <div className="relative z-10 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <h1 className="text-xl sm:text-2xl font-bold text-stone-900 dark:text-stone-100">
              ব্যক্তিগত দোয়ার ডায়েরি ও সদকা ট্র্যাকার
            </h1>
            <p className="text-xs sm:text-sm text-stone-600 dark:text-stone-300 flex items-center gap-1.5">
              <Lock className="w-3.5 h-3.5 text-emerald-700 dark:text-emerald-400 shrink-0" />
              <span>
                আপনার একান্ত মুনাজাত ও সদকার হিসাব সম্পূর্ণ নিরাপদে শুধুমাত্র আপনার ডিভাইসে সংরক্ষিত থাকে।
              </span>
            </p>
          </div>

          <div
            role="tablist"
            aria-label="ডায়েরি ও সদকা মোড"
            className="inline-flex rounded-xl bg-stone-100 dark:bg-[#0F1815] p-1 border border-stone-200/80 dark:border-emerald-900/70 shrink-0"
          >
            <button
              type="button"
              role="tab"
              aria-selected={subTab === 'diary'}
              onClick={() => setSubTab('diary')}
              className={`min-h-[40px] inline-flex items-center gap-2 px-3.5 rounded-lg text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap ${
                subTab === 'diary'
                  ? 'bg-emerald-700 text-white shadow-sm'
                  : 'text-stone-700 dark:text-stone-300'
              }`}
            >
              <NotebookPen className="w-4 h-4" />
              <span>দোয়ার ডায়েরি ({toBengaliDigits(duas.length)})</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={subTab === 'sadaqah'}
              onClick={() => setSubTab('sadaqah')}
              className={`min-h-[40px] inline-flex items-center gap-2 px-3.5 rounded-lg text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap ${
                subTab === 'sadaqah'
                  ? 'bg-amber-700 text-white shadow-sm'
                  : 'text-stone-700 dark:text-stone-300'
              }`}
            >
              <Coins className="w-4 h-4" />
              <span>সদকা ট্র্যাকার</span>
            </button>
          </div>
        </div>
      </div>

      {subTab === 'diary' ? (
        <div className="space-y-5">
          {/* Summary & Add Action Strip */}
          <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-center">
            <div className="md:col-span-8 grid grid-cols-3 gap-3">
              <div className="rounded-2xl border border-stone-200/80 dark:border-emerald-950/70 bg-white dark:bg-[#121C19] p-4">
                <p className="text-[11px] text-stone-500 dark:text-stone-400">মোট সংরক্ষিত দোয়া</p>
                <p className="text-xl sm:text-2xl font-bold text-stone-900 dark:text-stone-100 tabular-nums mt-0.5">
                  {toBengaliDigits(duaStats.total)}
                </p>
              </div>
              <div className="rounded-2xl border border-stone-200/80 dark:border-emerald-950/70 bg-white dark:bg-[#121C19] p-4">
                <p className="text-[11px] text-stone-500 dark:text-stone-400">চলমান মুনাজাত</p>
                <p className="text-xl sm:text-2xl font-bold text-emerald-700 dark:text-emerald-400 tabular-nums mt-0.5">
                  {toBengaliDigits(duaStats.active)}
                </p>
              </div>
              <div className="rounded-2xl border border-stone-200/80 dark:border-emerald-950/70 bg-white dark:bg-[#121C19] p-4">
                <p className="text-[11px] text-stone-500 dark:text-stone-400">কবুল / সম্পন্ন</p>
                <p className="text-xl sm:text-2xl font-bold text-amber-700 dark:text-amber-400 tabular-nums mt-0.5">
                  {toBengaliDigits(duaStats.answered)}
                </p>
              </div>
            </div>

            <div className="md:col-span-4 flex md:justify-end">
              <button
                type="button"
                onClick={openNewDuaForm}
                className="noor-tactile-press w-full md:w-auto min-h-[48px] inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-2xl bg-emerald-700 hover:bg-emerald-800 dark:bg-emerald-600 dark:hover:bg-emerald-500 text-white text-sm font-semibold shadow-sm transition-colors whitespace-nowrap"
              >
                <Plus className="w-4 h-4" />
                <span>নতুন ব্যক্তিগত দোয়া লিখুন</span>
              </button>
            </div>
          </div>

          {/* Add / Edit Dua Form */}
          {showDuaForm && (
            <form
              onSubmit={handleSaveDua}
              className="rounded-2xl border border-emerald-300 dark:border-emerald-800 bg-white dark:bg-[#121C19] p-5 space-y-4 shadow-sm"
            >
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-base font-bold text-stone-900 dark:text-stone-100">
                  {editingDuaId ? 'দোয়া সম্পাদনা করুন' : 'নতুন মুনাজাত যোগ করুন'}
                </h2>
                <button
                  type="button"
                  onClick={() => setShowDuaForm(false)}
                  className="w-8 h-8 rounded-lg flex items-center justify-center text-stone-400 hover:text-stone-700 dark:hover:text-stone-200"
                  aria-label="ফর্ম বন্ধ করুন"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-stone-600 dark:text-stone-300 mb-1">
                    শিরোনাম (যেমন: বাবা-মায়ের সুস্থতা)
                  </label>
                  <input
                    type="text"
                    value={duaTitle}
                    onChange={(e) => setDuaTitle(e.target.value)}
                    placeholder="সংক্ষিপ্ত শিরোনাম লিখুন..."
                    className="w-full min-h-[42px] px-3 rounded-xl border border-stone-200 dark:border-emerald-900/70 bg-stone-50 dark:bg-[#0F1815] text-sm text-stone-900 dark:text-stone-100"
                    required
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-stone-600 dark:text-stone-300 mb-1">
                    ক্যাটাগরি
                  </label>
                  <select
                    value={duaCategory}
                    onChange={(e) => setDuaCategory(e.target.value as PersonalDuaCategory)}
                    className="w-full min-h-[42px] px-3 rounded-xl border border-stone-200 dark:border-emerald-900/70 bg-stone-50 dark:bg-[#0F1815] text-sm text-stone-900 dark:text-stone-100"
                  >
                    {DUA_CATEGORIES.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-stone-600 dark:text-stone-300 mb-1">
                  দোয়ার বিস্তারিত (আল্লাহর কাছে আপনার চাওয়া)
                </label>
                <textarea
                  rows={3}
                  value={duaContent}
                  onChange={(e) => setDuaContent(e.target.value)}
                  placeholder="আপনার হৃদয়ের চাওয়া বা বিশেষ দোয়াটি এখানে লিখুন..."
                  className="w-full p-3 rounded-xl border border-stone-200 dark:border-emerald-900/70 bg-stone-50 dark:bg-[#0F1815] text-sm text-stone-900 dark:text-stone-100"
                />
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3">
                <label className="inline-flex items-center gap-2 text-xs text-stone-700 dark:text-stone-300 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={duaPinned}
                    onChange={(e) => setDuaPinned(e.target.checked)}
                    className="w-4 h-4 accent-emerald-700"
                  />
                  <span>গুরুত্বপূর্ণ হিসেবে উপরে পিন করুন</span>
                </label>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setShowDuaForm(false)}
                    className="min-h-[40px] px-4 rounded-xl border border-stone-200 dark:border-emerald-900/70 text-xs font-semibold text-stone-700 dark:text-stone-300"
                  >
                    বাতিল
                  </button>
                  <button
                    type="submit"
                    className="min-h-[40px] px-5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold"
                  >
                    সংরক্ষণ করুন
                  </button>
                </div>
              </div>
            </form>
          )}

          {/* Filter & Search Bar */}
          <div className="rounded-2xl border border-stone-200/80 dark:border-emerald-950/70 bg-white dark:bg-[#121C19] p-4 space-y-3">
            <div className="flex flex-col sm:flex-row gap-3 justify-between">
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={duaSearch}
                  onChange={(e) => setDuaSearch(e.target.value)}
                  placeholder="আপনার লেখা দোয়া খুঁজুন..."
                  className="w-full min-h-[40px] pl-9 pr-3 rounded-xl border border-stone-200 dark:border-emerald-900/70 bg-stone-50 dark:bg-[#0F1815] text-xs sm:text-sm text-stone-900 dark:text-stone-100"
                />
              </div>

              <div className="flex items-center gap-1.5">
                {(
                  [
                    {id: 'all', label: 'সব'},
                    {id: 'active', label: 'চলমান'},
                    {id: 'answered', label: 'কবুল হয়েছে ✓'},
                  ] as const
                ).map((st) => (
                  <button
                    key={st.id}
                    type="button"
                    onClick={() => setDuaStatusFilter(st.id)}
                    className={`min-h-[38px] px-3 rounded-xl border text-xs font-medium whitespace-nowrap ${
                      duaStatusFilter === st.id
                        ? 'bg-emerald-700 border-emerald-700 text-white'
                        : 'bg-stone-50 dark:bg-[#0F1815] border-stone-200 dark:border-emerald-900/70 text-stone-700 dark:text-stone-300'
                    }`}
                  >
                    {st.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex flex-wrap gap-1.5">
              <button
                type="button"
                onClick={() => setDuaFilterCat('all')}
                className={`min-h-[32px] px-2.5 rounded-lg border text-[11px] font-medium ${
                  duaFilterCat === 'all'
                    ? 'bg-amber-700 border-amber-700 text-white'
                    : 'bg-stone-50 dark:bg-[#0F1815] border-stone-200 dark:border-emerald-900/70 text-stone-600 dark:text-stone-300'
                }`}
              >
                সকল বিষয়
              </button>
              {DUA_CATEGORIES.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setDuaFilterCat(cat)}
                  className={`min-h-[32px] px-2.5 rounded-lg border text-[11px] font-medium ${
                    duaFilterCat === cat
                      ? 'bg-amber-700 border-amber-700 text-white'
                      : 'bg-stone-50 dark:bg-[#0F1815] border-stone-200 dark:border-emerald-900/70 text-stone-600 dark:text-stone-300'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
          </div>

          {/* Dua Cards List */}
          {filteredDuas.length === 0 ? (
            <div className="rounded-2xl border border-stone-200/80 dark:border-emerald-950/70 bg-white dark:bg-[#121C19] p-8 text-center space-y-2">
              <Sparkles className="w-8 h-8 text-amber-600 dark:text-amber-400 mx-auto" />
              <h3 className="text-base font-bold text-stone-900 dark:text-stone-100">
                {duas.length === 0
                  ? 'আপনার একান্ত দোয়ার তালিকা এখনো খালি'
                  : 'এই ফিল্টারে কোনো দোয়া পাওয়া যায়নি'}
              </h3>
              <p className="text-xs sm:text-sm text-stone-500 dark:text-stone-400 max-w-md mx-auto">
                সাজদাহ, তাহাজ্জুদ ও ইফতারের আগে পড়ার জন্য আপনার নিজের ও পরিবারের প্রয়োজনীয় দোয়াগুলো লিখে রাখুন।
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {filteredDuas.map((item) => (
                <article
                  key={item.id}
                  className={`rounded-2xl border p-5 flex flex-col justify-between gap-4 transition-colors ${
                    item.isAnswered
                      ? 'border-amber-300/80 dark:border-amber-800/70 bg-amber-50/35 dark:bg-amber-950/15'
                      : 'border-stone-200/90 dark:border-emerald-950/70 bg-white dark:bg-[#121C19]'
                  }`}
                >
                  <div className="space-y-2">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <span className="text-[11px] font-semibold text-emerald-700 dark:text-emerald-400">
                          {item.category}
                        </span>
                        <h3 className="text-base font-bold text-stone-900 dark:text-stone-100 mt-0.5">
                          {item.title}
                        </h3>
                      </div>

                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => toggleDuaPin(item.id)}
                          aria-label={item.isPinned ? 'পিন সরান' : 'পিন করুন'}
                          className={`w-8 h-8 rounded-lg flex items-center justify-center transition-colors ${
                            item.isPinned
                              ? 'bg-amber-100 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300'
                              : 'text-stone-400 hover:bg-stone-100 dark:hover:bg-emerald-950/50'
                          }`}
                        >
                          <Pin className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => openEditDuaForm(item)}
                          aria-label="সম্পাদনা করুন"
                          className="w-8 h-8 rounded-lg flex items-center justify-center text-stone-400 hover:bg-stone-100 dark:hover:bg-emerald-950/50 hover:text-stone-700"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => deleteDua(item.id)}
                          aria-label="মুছে ফেলুন"
                          className="w-8 h-8 rounded-lg flex items-center justify-center text-stone-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 hover:text-rose-600"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    <p className="text-sm text-stone-700 dark:text-stone-300 leading-relaxed whitespace-pre-line">
                      {item.content}
                    </p>
                  </div>

                  <div className="flex items-center justify-between gap-2 pt-3 border-t border-stone-100 dark:border-emerald-950/60">
                    <span className="text-[11px] text-stone-500 dark:text-stone-400 tabular-nums">
                      {toBengaliDigits(
                        new Date(item.createdAt).toLocaleDateString('bn-BD')
                      )}
                    </span>
                    <button
                      type="button"
                      onClick={() => toggleDuaAnswered(item.id)}
                      className={`min-h-[34px] inline-flex items-center gap-1.5 px-3 rounded-xl border text-xs font-semibold transition-colors ${
                        item.isAnswered
                          ? 'bg-amber-700 border-amber-700 text-white'
                          : 'border-stone-200 dark:border-emerald-900/70 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-50 dark:hover:bg-emerald-950/50'
                      }`}
                    >
                      <Check className="w-3.5 h-3.5" />
                      <span>
                        {item.isAnswered
                          ? 'আলহামদুলিল্লাহ, কবুল হয়েছে'
                          : 'কবুল/সম্পন্ন চিহ্নিত করুন'}
                      </span>
                    </button>
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      ) : (
        /* SADAQAH TRACKER TAB */
        <div className="space-y-5">
          {/* Summary Stats Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="rounded-2xl border border-amber-200/80 dark:border-amber-900/60 bg-gradient-to-br from-amber-50/75 to-white dark:from-amber-950/25 dark:to-[#121C19] p-5">
              <p className="text-xs font-medium text-amber-900 dark:text-amber-300">
                এই মাসের মোট সদকা
              </p>
              <p className="text-2xl sm:text-3xl font-bold text-stone-900 dark:text-stone-50 font-mono-nums tabular-nums mt-1">
                ৳ {toBengaliDigits(sadaqahSummary.totalThisMonth.toLocaleString('en-US'))}
              </p>
              <p className="text-[11px] text-stone-500 dark:text-stone-400 mt-1 tabular-nums">
                মোট {toBengaliDigits(sadaqahSummary.countThisMonth)} বার দান
              </p>
            </div>

            <div className="rounded-2xl border border-stone-200/80 dark:border-emerald-950/70 bg-white dark:bg-[#121C19] p-5">
              <p className="text-xs font-medium text-emerald-700 dark:text-emerald-400">
                সর্বমোট সংরক্ষিত সদকা
              </p>
              <p className="text-2xl sm:text-3xl font-bold text-stone-900 dark:text-stone-50 font-mono-nums tabular-nums mt-1">
                ৳ {toBengaliDigits(sadaqahSummary.totalAll.toLocaleString('en-US'))}
              </p>
              <p className="text-[11px] text-stone-500 dark:text-stone-400 mt-1 tabular-nums">
                সর্বমোট {toBengaliDigits(sadaqahSummary.totalEntries)}টি রেকর্ড
              </p>
            </div>

            <div className="rounded-2xl border border-stone-200/80 dark:border-emerald-950/70 bg-white dark:bg-[#121C19] p-5 flex flex-col justify-between">
              <div className="flex items-start gap-2.5">
                <HeartHandshake className="w-5 h-5 text-emerald-700 dark:text-emerald-400 shrink-0 mt-0.5" />
                <p className="text-xs text-stone-600 dark:text-stone-300 leading-relaxed">
                  “দান-সদকা করলে সম্পদ কমে না; বরং আল্লাহ দাতার মর্যাদা ও বরকত বাড়িয়ে দেন।” (সহীহ মুসলিম)
                </p>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Add Sadaqah Entry Form */}
            <form
              onSubmit={handleAddSadaqah}
              className="lg:col-span-5 rounded-2xl border border-stone-200/90 dark:border-emerald-950/70 bg-white dark:bg-[#121C19] p-5 space-y-4"
            >
              <h2 className="text-base font-bold text-stone-900 dark:text-stone-100">
                নতুন সদকা / দান যোগ করুন
              </h2>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-3">
                <div>
                  <label className="block text-xs font-medium text-stone-600 dark:text-stone-300 mb-1">
                    টাকার পরিমাণ (৳)
                  </label>
                  <input
                    type="number"
                    min={1}
                    step="1"
                    value={sadaqahAmount}
                    onChange={(e) => setSadaqahAmount(e.target.value)}
                    placeholder="যেমন: ২০০"
                    required
                    className="w-full min-h-[42px] px-3 rounded-xl border border-stone-200 dark:border-emerald-900/70 bg-stone-50 dark:bg-[#0F1815] text-sm font-semibold tabular-nums text-stone-900 dark:text-stone-100"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-stone-600 dark:text-stone-300 mb-1">
                    খাত / ধরন
                  </label>
                  <select
                    value={sadaqahCat}
                    onChange={(e) => setSadaqahCat(e.target.value as SadaqahCategory)}
                    className="w-full min-h-[42px] px-3 rounded-xl border border-stone-200 dark:border-emerald-900/70 bg-stone-50 dark:bg-[#0F1815] text-sm text-stone-900 dark:text-stone-100"
                  >
                    {SADAQAH_CATEGORIES.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-stone-600 dark:text-stone-300 mb-1">
                    তারিখ
                  </label>
                  <input
                    type="date"
                    value={sadaqahDate}
                    onChange={(e) => setSadaqahDate(e.target.value)}
                    className="w-full min-h-[42px] px-3 rounded-xl border border-stone-200 dark:border-emerald-900/70 bg-stone-50 dark:bg-[#0F1815] text-sm text-stone-900 dark:text-stone-100"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-stone-600 dark:text-stone-300 mb-1">
                    নোট / উদ্দেশ্য (ঐচ্ছিক)
                  </label>
                  <input
                    type="text"
                    value={sadaqahNote}
                    onChange={(e) => setSadaqahNote(e.target.value)}
                    placeholder="যেমন: জুমুআ মসজিদ বক্স / অসুস্থের সহায়তা"
                    className="w-full min-h-[42px] px-3 rounded-xl border border-stone-200 dark:border-emerald-900/70 bg-stone-50 dark:bg-[#0F1815] text-sm text-stone-900 dark:text-stone-100"
                  />
                </div>
              </div>

              <label className="inline-flex items-center gap-2 text-xs text-stone-600 dark:text-stone-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={sadaqahSecret}
                  onChange={(e) => setSadaqahSecret(e.target.checked)}
                  className="w-4 h-4 accent-amber-700"
                />
                <span>গোপনে দান (ডান হাত দিলে বাম হাত না জানে)</span>
              </label>

              {sadaqahNotice && (
                <p className="text-xs font-medium text-emerald-700 dark:text-emerald-300">
                  {sadaqahNotice}
                </p>
              )}

              <button
                type="submit"
                className="noor-tactile-press w-full min-h-[44px] inline-flex items-center justify-center gap-2 rounded-xl bg-amber-700 hover:bg-amber-800 text-white text-sm font-semibold transition-colors"
              >
                <Plus className="w-4 h-4" />
                <span>সদকা রেকর্ড করুন</span>
              </button>
            </form>

            {/* Sadaqah History */}
            <div className="lg:col-span-7 rounded-2xl border border-stone-200/90 dark:border-emerald-950/70 bg-white dark:bg-[#121C19] p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-base font-bold text-stone-900 dark:text-stone-100">
                  সদকার খতিয়ান
                </h2>
                <select
                  value={sadaqahFilterCat}
                  onChange={(e) =>
                    setSadaqahFilterCat(e.target.value as 'all' | SadaqahCategory)
                  }
                  aria-label="সদকার খাত ফিল্টার"
                  className="min-h-[36px] px-3 rounded-xl border border-stone-200 dark:border-emerald-900/70 bg-stone-50 dark:bg-[#0F1815] text-xs font-medium text-stone-700 dark:text-stone-200"
                >
                  <option value="all">সকল খাত</option>
                  {SADAQAH_CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>

              {filteredSadaqah.length === 0 ? (
                <div className="rounded-xl border border-stone-200/70 dark:border-emerald-950/60 bg-stone-50/70 dark:bg-[#0F1815] p-8 text-center text-xs sm:text-sm text-stone-500 dark:text-stone-400">
                  এখনো কোনো সদকার রেকর্ড যোগ করা হয়নি। বাম পাশের ফর্ম থেকে যোগ করুন।
                </div>
              ) : (
                <div className="divide-y divide-stone-100 dark:divide-emerald-950/60">
                  {filteredSadaqah.map((item) => (
                    <div
                      key={item.id}
                      className="py-3.5 first:pt-1 last:pb-1 flex items-center justify-between gap-3"
                    >
                      <div className="min-w-0 space-y-0.5">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-sm font-bold text-stone-900 dark:text-stone-100">
                            {item.category}
                          </span>
                          {item.isSecret && (
                            <span className="text-[10px] font-medium text-emerald-700 dark:text-emerald-400">
                              · গোপন দান
                            </span>
                          )}
                        </div>
                        {item.note && (
                          <p className="text-xs text-stone-600 dark:text-stone-300 truncate">
                            {item.note}
                          </p>
                        )}
                        <p className="text-[11px] text-stone-400 tabular-nums">
                          {formatIsoDateBn(item.dateKey)}
                        </p>
                      </div>

                      <div className="flex items-center gap-2.5 shrink-0">
                        <span className="text-base font-bold text-amber-800 dark:text-amber-300 font-mono-nums tabular-nums">
                          ৳ {toBengaliDigits(item.amount.toLocaleString('en-US'))}
                        </span>
                        <button
                          type="button"
                          onClick={() => deleteSadaqah(item.id)}
                          aria-label="হিসাব মুছে ফেলুন"
                          className="w-8 h-8 rounded-lg flex items-center justify-center text-stone-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 hover:text-rose-600"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
