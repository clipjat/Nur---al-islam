import React, {useEffect, useMemo, useState} from 'react';
import {Check, Copy, Heart, Minus, Plus, Search, Share2, Type, X} from 'lucide-react';
import {DAILY_DUAS} from '../data/duasAndZikr';
import {DuaItem, ShareCardPayload} from '../types/islamic';
import {toBengaliDigits} from '../utils/bengali';
import {
  DUA_FAVORITES_EVENT,
  loadDuaFavorites,
  toggleDuaFavoriteById,
} from '../utils/dailyAmalReminder';
import {
  ARABIC_FONT_CLASSES,
  BANGLA_FONT_CLASSES,
  DUA_FONT_PREFS_EVENT,
  FONT_LEVEL_LABELS_BN,
  loadDuaFontPrefs,
  saveDuaFontPrefs,
} from '../utils/duaFontPrefs';

type DuaGroupId = 'all' | 'daily' | 'prayer' | 'health' | 'hajj';

interface DuaCategoryGroup {
  id: DuaGroupId;
  label: string;
  categories: DuaItem['category'][];
}

const DUA_CATEGORY_GROUPS: DuaCategoryGroup[] = [
  {
    id: 'all',
    label: 'সবগুলো',
    categories: [],
  },
  {
    id: 'daily',
    label: 'দৈনন্দিন আমল',
    categories: ['সকাল ও সন্ধ্যা', 'ঘুম ও জাগ্রত', 'খাবার ও সফর', 'ঘর ও পরিবার'],
  },
  {
    id: 'prayer',
    label: 'নামাজ ও ইবাদত',
    categories: ['নামাজের দোয়া', 'সালাতের পরের দোয়া', 'নামাজ ও মসজিদ', 'রোজা ও ইফতার'],
  },
  {
    id: 'health',
    label: 'সুস্থতা ও সুরক্ষা',
    categories: ['সুস্থতা ও ইলম', 'ক্ষমা ও সুরক্ষা'],
  },
  {
    id: 'hajj',
    label: 'হজ ও কুরআন',
    categories: ['হজ, ওমরাহ ও জানাজা', 'কুরআনের রাব্বানা দোয়া'],
  },
];

const CATEGORIES: ('সবগুলো' | DuaItem['category'])[] = [
  'সবগুলো',
  'নামাজের দোয়া',
  'সালাতের পরের দোয়া',
  'সকাল ও সন্ধ্যা',
  'নামাজ ও মসজিদ',
  'ঘুম ও জাগ্রত',
  'খাবার ও সফর',
  'ক্ষমা ও সুরক্ষা',
  'ঘর ও পরিবার',
  'সুস্থতা ও ইলম',
  'রোজা ও ইফতার',
  'কুরআনের রাব্বানা দোয়া',
  'হজ, ওমরাহ ও জানাজা',
];

export const DuasView: React.FC<{
  initialSearchQuery?: string;
  onShareCard?: (payload: ShareCardPayload) => void;
}> = ({initialSearchQuery, onShareCard}) => {
  const [activeGroup, setActiveGroup] = useState<DuaGroupId>('all');
  const [activeCategory, setActiveCategory] = useState<'সবগুলো' | DuaItem['category']>('সবগুলো');
  const [searchQuery, setSearchQuery] = useState(initialSearchQuery || '');
  const [onlyFavorites, setOnlyFavorites] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [favorites, setFavorites] = useState<string[]>(() => loadDuaFavorites());
  const [fontPrefs, setFontPrefs] = useState(() => loadDuaFontPrefs());

  useEffect(() => {
    if (initialSearchQuery !== undefined) {
      setActiveGroup('all');
      setActiveCategory('সবগুলো');
      setOnlyFavorites(false);
      setSearchQuery(initialSearchQuery);
    }
  }, [initialSearchQuery]);

  useEffect(() => {
    const sync = () => setFavorites(loadDuaFavorites());
    const syncFont = () => setFontPrefs(loadDuaFontPrefs());
    window.addEventListener(DUA_FAVORITES_EVENT, sync);
    window.addEventListener(DUA_FONT_PREFS_EVENT, syncFont);
    window.addEventListener('storage', sync);
    window.addEventListener('storage', syncFont);
    return () => {
      window.removeEventListener(DUA_FAVORITES_EVENT, sync);
      window.removeEventListener(DUA_FONT_PREFS_EVENT, syncFont);
      window.removeEventListener('storage', sync);
      window.removeEventListener('storage', syncFont);
    };
  }, []);

  const updateFontLevel = (key: 'arabicLevel' | 'banglaLevel', delta: number) => {
    setFontPrefs((prev) =>
      saveDuaFontPrefs({
        ...prev,
        [key]: prev[key] + delta,
      })
    );
  };

  const categoryCounts = useMemo(() => {
    const map: Record<string, number> = {'সবগুলো': DAILY_DUAS.length};
    for (const dua of DAILY_DUAS) {
      map[dua.category] = (map[dua.category] || 0) + 1;
    }
    return map;
  }, []);

  const groupCounts = useMemo(() => {
    const map: Record<DuaGroupId, number> = {
      all: DAILY_DUAS.length,
      daily: 0,
      prayer: 0,
      health: 0,
      hajj: 0,
    };
    for (const g of DUA_CATEGORY_GROUPS) {
      if (g.id === 'all') continue;
      map[g.id] = g.categories.reduce((sum, cat) => sum + (categoryCounts[cat] || 0), 0);
    }
    return map;
  }, [categoryCounts]);

  const visibleSubCategories = useMemo<('সবগুলো' | DuaItem['category'])[]>(() => {
    if (activeGroup === 'all') return CATEGORIES;
    const grp = DUA_CATEGORY_GROUPS.find((g) => g.id === activeGroup);
    if (!grp) return CATEGORIES;
    return ['সবগুলো', ...grp.categories];
  }, [activeGroup]);

  const handleSelectGroup = (groupId: DuaGroupId) => {
    setActiveGroup(groupId);
    setActiveCategory('সবগুলো');
  };

  const toggleFavorite = (id: string) => {
    setFavorites(toggleDuaFavoriteById(id));
  };

  const handleCopy = async (dua: DuaItem) => {
    const text = `${dua.titleBn}\n${dua.arabic}\nউচ্চারণ: ${dua.pronunciationBn}\nঅর্থ: ${dua.meaningBn}\n(${dua.reference})`;
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(dua.id);
      setTimeout(() => setCopiedId(null), 1800);
    } catch {
      // Clipboard blocked
    }
  };

  const filteredDuas = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const activeGrp = DUA_CATEGORY_GROUPS.find((g) => g.id === activeGroup);
    return DAILY_DUAS.filter((d) => {
      const matchesGroup =
        activeGroup === 'all' || !activeGrp || activeGrp.categories.includes(d.category);
      const matchesCat = activeCategory === 'সবগুলো' || d.category === activeCategory;
      const matchesFav = !onlyFavorites || favorites.includes(d.id);
      const matchesSearch =
        !q ||
        d.titleBn.toLowerCase().includes(q) ||
        d.meaningBn.toLowerCase().includes(q) ||
        d.pronunciationBn.toLowerCase().includes(q) ||
        d.category.toLowerCase().includes(q) ||
        d.reference.toLowerCase().includes(q) ||
        d.arabic.includes(q);
      return matchesGroup && matchesCat && matchesFav && matchesSearch;
    });
  }, [activeGroup, activeCategory, onlyFavorites, favorites, searchQuery]);

  const handleResetFilters = () => {
    setActiveGroup('all');
    setActiveCategory('সবগুলো');
    setSearchQuery('');
    setOnlyFavorites(false);
  };

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-stone-200/90 dark:border-emerald-950/70 bg-white dark:bg-[#121C19] p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h1 className="text-xl sm:text-2xl font-bold text-stone-900 dark:text-stone-100">
              প্রতিদিনের মাসনূন দোয়া
            </h1>
            <p className="text-xs sm:text-sm text-stone-500 dark:text-stone-400 mt-0.5 tabular-nums">
              সহীহ হাদীস ও কুরআন থেকে সংকলিত {toBengaliDigits(DAILY_DUAS.length)}টি দোয়া · আরবি, বাংলা উচ্চারণ ও অর্থসহ
            </p>
          </div>
          <button
            type="button"
            onClick={() => setOnlyFavorites(!onlyFavorites)}
            className={`min-h-[44px] inline-flex items-center gap-2 px-4 py-2 rounded-xl border text-xs sm:text-sm font-medium transition-colors whitespace-nowrap shrink-0 ${
              onlyFavorites
                ? 'bg-rose-50 dark:bg-rose-950/40 border-rose-300 dark:border-rose-800 text-rose-700 dark:text-rose-300'
                : 'border-stone-200 dark:border-emerald-900/70 text-stone-700 dark:text-stone-200'
            }`}
          >
            <Heart className={`w-4 h-4 ${onlyFavorites ? 'fill-rose-500 text-rose-500' : ''}`} />
            <span>প্রিয় দোয়া ({toBengaliDigits(favorites.length)})</span>
          </button>
        </div>

        {/* Search Input with Clear Button */}
        <div className="flex flex-col sm:flex-row sm:items-center gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="দোয়ার নাম, অর্থ বা বিষয় লিখুন (যেমন: রুকু, ইস্তিগফার, সালাত, সকাল)..."
              aria-label="দোয়া খুঁজুন"
              className="w-full min-h-[44px] pl-10 pr-10 rounded-xl border border-stone-200 dark:border-emerald-900/70 bg-stone-50 dark:bg-[#0F1815] text-sm text-stone-900 dark:text-stone-100 placeholder:text-stone-400 focus:outline-none focus:ring-2 focus:ring-emerald-600"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label="সার্চ মুছুন"
                className="absolute right-2 top-1/2 -translate-y-1/2 min-h-[32px] min-w-[32px] flex items-center justify-center rounded-lg text-stone-400 hover:text-stone-700 dark:hover:text-stone-200"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
          <span className="text-xs text-stone-500 dark:text-stone-400 tabular-nums shrink-0">
            দেখানো হচ্ছে: {toBengaliDigits(filteredDuas.length)}টি দোয়া
          </span>
        </div>

        {/* Primary Domain Group Filter Bar */}
        <div className="space-y-2.5 pt-1">
          <div
            role="tablist"
            aria-label="প্রধান দোয়া বিভাগ"
            className="flex flex-wrap items-center gap-1.5 p-1 rounded-xl bg-stone-100 dark:bg-[#0D1613] border border-stone-200/70 dark:border-emerald-950/70"
          >
            {DUA_CATEGORY_GROUPS.map((grp) => {
              const active = activeGroup === grp.id;
              return (
                <button
                  key={grp.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => handleSelectGroup(grp.id)}
                  className={`min-h-[40px] px-3.5 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 transition-colors tabular-nums ${
                    active
                      ? 'bg-emerald-700 dark:bg-emerald-600 text-white shadow-sm'
                      : 'text-stone-700 dark:text-stone-300 hover:bg-white/70 dark:hover:bg-emerald-950/50'
                  }`}
                >
                  {grp.label} ({toBengaliDigits(groupCounts[grp.id])})
                </button>
              );
            })}
          </div>

          {/* Sub-category Filter Bar */}
          <div className="flex flex-wrap items-center gap-1.5">
            {visibleSubCategories.map((cat) => {
              const count =
                cat === 'সবগুলো' ? groupCounts[activeGroup] : categoryCounts[cat] || 0;
              const active = activeCategory === cat;
              const label =
                cat === 'সবগুলো' && activeGroup !== 'all' ? 'এই বিভাগের সব' : cat;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setActiveCategory(cat)}
                  className={`min-h-[38px] px-3 py-1.5 rounded-xl border text-xs font-medium whitespace-nowrap shrink-0 transition-colors tabular-nums ${
                    active
                      ? 'bg-emerald-50 dark:bg-emerald-950/70 border-emerald-600 dark:border-emerald-500 text-emerald-800 dark:text-emerald-200'
                      : 'bg-stone-50 dark:bg-[#0F1815] border-stone-200/80 dark:border-emerald-950/60 text-stone-700 dark:text-stone-300 hover:border-emerald-500/50'
                  }`}
                >
                  {label} ({toBengaliDigits(count)})
                </button>
              );
            })}
          </div>
        </div>

        {/* Font Size Controls */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-stone-100 dark:border-emerald-950/60">
          <div className="inline-flex items-center gap-1.5 text-xs font-medium text-stone-600 dark:text-stone-400">
            <Type className="w-3.5 h-3.5 text-emerald-700 dark:text-emerald-400" />
            <span>লেখার আকার পরিবর্তন করুন</span>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <div className="inline-flex items-center gap-1.5 rounded-xl border border-stone-200 dark:border-emerald-900/70 bg-stone-50 dark:bg-[#0F1815] px-2 py-1">
              <span className="text-xs text-stone-600 dark:text-stone-300 pl-1">আরবি:</span>
              <button
                type="button"
                onClick={() => updateFontLevel('arabicLevel', -1)}
                disabled={fontPrefs.arabicLevel <= 0}
                aria-label="আরবি লেখা ছোট করুন"
                className="min-h-[32px] min-w-[32px] flex items-center justify-center rounded-lg text-stone-700 dark:text-stone-200 hover:bg-stone-200/70 dark:hover:bg-emerald-950/60 disabled:opacity-40"
              >
                <Minus className="w-3.5 h-3.5" />
              </button>
              <span className="text-xs font-semibold text-emerald-700 dark:text-emerald-400 min-w-[52px] text-center">
                {FONT_LEVEL_LABELS_BN[fontPrefs.arabicLevel]}
              </span>
              <button
                type="button"
                onClick={() => updateFontLevel('arabicLevel', 1)}
                disabled={fontPrefs.arabicLevel >= 4}
                aria-label="আরবি লেখা বড় করুন"
                className="min-h-[32px] min-w-[32px] flex items-center justify-center rounded-lg text-stone-700 dark:text-stone-200 hover:bg-stone-200/70 dark:hover:bg-emerald-950/60 disabled:opacity-40"
              >
                <Plus className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="inline-flex items-center gap-1.5 rounded-xl border border-stone-200 dark:border-emerald-900/70 bg-stone-50 dark:bg-[#0F1815] px-2 py-1">
              <span className="text-xs text-stone-600 dark:text-stone-300 pl-1">বাংলা:</span>
              <button
                type="button"
                onClick={() => updateFontLevel('banglaLevel', -1)}
                disabled={fontPrefs.banglaLevel <= 0}
                aria-label="বাংলা লেখা ছোট করুন"
                className="min-h-[32px] min-w-[32px] flex items-center justify-center rounded-lg text-stone-700 dark:text-stone-200 hover:bg-stone-200/70 dark:hover:bg-emerald-950/60 disabled:opacity-40"
              >
                <Minus className="w-3.5 h-3.5" />
              </button>
              <span className="text-xs font-semibold text-emerald-700 dark:text-emerald-400 min-w-[52px] text-center">
                {FONT_LEVEL_LABELS_BN[fontPrefs.banglaLevel]}
              </span>
              <button
                type="button"
                onClick={() => updateFontLevel('banglaLevel', 1)}
                disabled={fontPrefs.banglaLevel >= 4}
                aria-label="বাংলা লেখা বড় করুন"
                className="min-h-[32px] min-w-[32px] flex items-center justify-center rounded-lg text-stone-700 dark:text-stone-200 hover:bg-stone-200/70 dark:hover:bg-emerald-950/60 disabled:opacity-40"
              >
                <Plus className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>
      </div>

      {filteredDuas.length === 0 ? (
        <div className="rounded-2xl border border-stone-200/90 dark:border-emerald-950/70 bg-white dark:bg-[#121C19] p-10 text-center space-y-3">
          <p className="text-base font-semibold text-stone-900 dark:text-stone-100">
            কোনো দোয়া পাওয়া যায়নি
          </p>
          <p className="text-sm text-stone-500 dark:text-stone-400">
            অন্য কোনো ক্যাটাগরি নির্বাচন করুন অথবা সার্চ শব্দ পরিবর্তন করুন।
          </p>
          <button
            type="button"
            onClick={handleResetFilters}
            className="min-h-[40px] inline-flex items-center px-4 rounded-xl bg-emerald-700 text-white text-xs font-medium hover:bg-emerald-800 transition-colors"
          >
            সব দোয়া দেখুন
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredDuas.map((dua) => {
            const isFav = favorites.includes(dua.id);
            const isCopied = copiedId === dua.id;
            return (
              <article
                key={dua.id}
                className="rounded-2xl border border-stone-200/90 dark:border-emerald-950/70 bg-white dark:bg-[#121C19] p-5 flex flex-col justify-between gap-4"
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="text-xs text-emerald-700 dark:text-emerald-400 font-medium">
                        {dua.category} · {dua.reference}
                      </p>
                      <h2 className="text-base sm:text-lg font-bold text-stone-900 dark:text-stone-100 mt-0.5">
                        {dua.titleBn}
                      </h2>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      {onShareCard && (
                        <button
                          type="button"
                          onClick={() =>
                            onShareCard({
                              badge: dua.titleBn,
                              arabic: dua.arabic,
                              bangla: dua.meaningBn,
                              reference: dua.reference,
                            })
                          }
                          className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl text-stone-500 hover:bg-stone-100 dark:hover:bg-emerald-950/50 transition-colors"
                          aria-label="দোয়া ছবি হিসেবে শেয়ার করুন"
                          title="ছবি হিসেবে শেয়ার করুন"
                        >
                          <Share2 className="w-4 h-4" />
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => handleCopy(dua)}
                        className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl text-stone-500 hover:bg-stone-100 dark:hover:bg-emerald-950/50 transition-colors"
                        aria-label="দোয়া কপি করুন"
                      >
                        {isCopied ? (
                          <Check className="w-4 h-4 text-emerald-600" />
                        ) : (
                          <Copy className="w-4 h-4" />
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={() => toggleFavorite(dua.id)}
                        className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl text-stone-500 hover:bg-stone-100 dark:hover:bg-emerald-950/50 transition-colors"
                        aria-label="প্রিয় তালিকায় রাখুন"
                      >
                        <Heart
                          className={`w-4 h-4 ${isFav ? 'fill-rose-500 text-rose-500' : ''}`}
                        />
                      </button>
                    </div>
                  </div>

                  <p
                    dir="rtl"
                    className={`font-arabic text-right text-stone-900 dark:text-stone-50 bg-stone-50/80 dark:bg-[#0F1815] rounded-xl p-4 ${ARABIC_FONT_CLASSES[fontPrefs.arabicLevel]}`}
                  >
                    {dua.arabic}
                  </p>

                  <p
                    className={`text-emerald-800 dark:text-emerald-300 ${BANGLA_FONT_CLASSES[fontPrefs.banglaLevel]}`}
                  >
                    <strong>উচ্চারণ:</strong> {dua.pronunciationBn}
                  </p>
                  <p
                    className={`text-stone-700 dark:text-stone-300 ${BANGLA_FONT_CLASSES[fontPrefs.banglaLevel]}`}
                  >
                    <strong>অর্থ:</strong> {dua.meaningBn}
                  </p>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
};
