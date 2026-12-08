import React, {useEffect, useMemo, useState} from 'react';
import {
  Baby,
  Check,
  Copy,
  Heart,
  Search,
  Share2,
  Sparkles,
  X,
} from 'lucide-react';
import {ISLAMIC_BABY_NAMES} from '../data/babyNamesData';
import {IslamicBabyName, ShareCardPayload} from '../types/islamic';
import {toBengaliDigits} from '../utils/bengali';
import {IslamicCornerFiligree} from './IslamicCornerFiligree';

export const BABY_NAME_FAVS_STORAGE_KEY = 'noor_baby_name_favs_v1';

function loadBabyNameFavs(): string[] {
  try {
    const raw = localStorage.getItem(BABY_NAME_FAVS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed)
      ? parsed.filter((x): x is string => typeof x === 'string')
      : [];
  } catch {
    return [];
  }
}

interface BabyNamesViewProps {
  initialSearchQuery?: string;
  onShareCard?: (payload: ShareCardPayload) => void;
}

export const BabyNamesView: React.FC<BabyNamesViewProps> = ({
  initialSearchQuery,
  onShareCard,
}) => {
  const [genderFilter, setGenderFilter] = useState<'all' | 'boy' | 'girl' | 'favorites'>(
    'all'
  );
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState<string>(initialSearchQuery || '');
  const [favorites, setFavorites] = useState<string[]>(() => loadBabyNameFavs());
  const [copiedId, setCopiedId] = useState<string | null>(null);

  useEffect(() => {
    if (initialSearchQuery !== undefined) {
      setSearchQuery(initialSearchQuery);
    }
  }, [initialSearchQuery]);

  useEffect(() => {
    const onStorage = () => setFavorites(loadBabyNameFavs());
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  const toggleFavorite = (id: string) => {
    setFavorites((prev) => {
      const next = prev.includes(id)
        ? prev.filter((item) => item !== id)
        : [id, ...prev];
      try {
        localStorage.setItem(BABY_NAME_FAVS_STORAGE_KEY, JSON.stringify(next));
      } catch {
        // ignore storage errors
      }
      return next;
    });
  };

  const handleCopy = async (item: IslamicBabyName) => {
    const text = `${item.nameBn} (${item.nameAr}) — অর্থ: ${item.meaningBn}${
      item.noteBn ? ` (${item.noteBn})` : ''
    }`;
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(item.id);
      window.setTimeout(() => setCopiedId((prev) => (prev === item.id ? null : prev)), 1800);
    } catch {
      // ignore clipboard errors
    }
  };

  const categories = useMemo(
    () => [
      'all',
      'কুরআনিক',
      'নবী ও সাহাবী',
      'সাহাবিয়াহ ও মহীয়সী',
      'গুণবাচক ও সুন্দর অর্থ',
    ],
    []
  );

  const favSet = useMemo(() => new Set(favorites), [favorites]);

  const filteredNames = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return ISLAMIC_BABY_NAMES.filter((item) => {
      if (genderFilter === 'favorites' && !favSet.has(item.id)) return false;
      if (
        (genderFilter === 'boy' || genderFilter === 'girl') &&
        item.gender !== genderFilter
      ) {
        return false;
      }
      if (categoryFilter !== 'all' && item.category !== categoryFilter) return false;
      if (
        q &&
        !item.nameBn.toLowerCase().includes(q) &&
        !item.meaningBn.toLowerCase().includes(q) &&
        !item.nameAr.includes(q) &&
        !(item.noteBn?.toLowerCase().includes(q) ?? false)
      ) {
        return false;
      }
      return true;
    });
  }, [genderFilter, categoryFilter, searchQuery, favSet]);

  const counts = useMemo(() => {
    const boys = ISLAMIC_BABY_NAMES.filter((n) => n.gender === 'boy').length;
    const girls = ISLAMIC_BABY_NAMES.filter((n) => n.gender === 'girl').length;
    return {
      total: ISLAMIC_BABY_NAMES.length,
      boys,
      girls,
    };
  }, []);

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="relative overflow-hidden rounded-2xl border border-stone-200/80 dark:border-emerald-950/70 bg-gradient-to-br from-white via-white to-[#F7F3E9] dark:from-[#121C19] dark:via-[#121C19] dark:to-emerald-950/35 p-5 sm:p-6 space-y-3">
        <IslamicCornerFiligree tone="gold" />
        <div className="relative z-10 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="space-y-1">
            <h1 className="text-xl sm:text-2xl font-bold text-stone-900 dark:text-stone-100 flex items-center gap-2">
              <Baby className="w-6 h-6 text-emerald-700 dark:text-emerald-400" />
              <span>ইসলামি শিশুদের নামের অভিধান</span>
            </h1>
            <p className="text-xs sm:text-sm text-stone-600 dark:text-stone-300">
              কুরআনিক, নবী-রাসূল, সাহাবী ও সুন্দর অর্থবোধক {toBengaliDigits(counts.boys)}টি ছেলে ও{' '}
              {toBengaliDigits(counts.girls)}টি মেয়ের আরবি-বাংলা নাম
            </p>
          </div>

          <div className="text-xs text-stone-600 dark:text-stone-300 tabular-nums shrink-0">
            পছন্দ তালিকায়:{' '}
            <span className="font-bold text-emerald-700 dark:text-emerald-400">
              {toBengaliDigits(favorites.length)}টি নাম
            </span>
          </div>
        </div>
      </div>

      {/* Search & Filter Controls */}
      <div className="rounded-2xl border border-stone-200/90 dark:border-emerald-950/70 bg-white dark:bg-[#121C19] p-4 space-y-3">
        <div className="flex flex-col md:flex-row gap-3 justify-between">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="নাম বা অর্থ লিখে খুঁজুন... (যেমন: রাইয়ান, জান্নাত, আলো, দয়ালু)"
              className="w-full min-h-[42px] pl-10 pr-9 rounded-xl border border-stone-200 dark:border-emerald-900/70 bg-stone-50 dark:bg-[#0F1815] text-sm text-stone-900 dark:text-stone-100"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label="সার্চ মুছুন"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-stone-400 hover:text-stone-600"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          <div className="flex flex-wrap gap-1.5">
            {(
              [
                {id: 'all', label: `সকল (${toBengaliDigits(counts.total)})`},
                {id: 'boy', label: `বালক (${toBengaliDigits(counts.boys)})`},
                {id: 'girl', label: `বালিকা (${toBengaliDigits(counts.girls)})`},
                {id: 'favorites', label: `পছন্দ (${toBengaliDigits(favorites.length)})`},
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setGenderFilter(tab.id)}
                className={`min-h-[40px] px-3 rounded-xl border text-xs font-semibold transition-colors whitespace-nowrap ${
                  genderFilter === tab.id
                    ? 'bg-emerald-700 border-emerald-700 text-white'
                    : 'bg-stone-50 dark:bg-[#0F1815] border-stone-200 dark:border-emerald-900/70 text-stone-700 dark:text-stone-300'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {categories.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategoryFilter(cat)}
              className={`min-h-[32px] px-2.5 rounded-lg border text-[11px] font-medium transition-colors whitespace-nowrap ${
                categoryFilter === cat
                  ? 'bg-amber-700 border-amber-700 text-white'
                  : 'bg-stone-50 dark:bg-[#0F1815] border-stone-200 dark:border-emerald-900/70 text-stone-600 dark:text-stone-300'
              }`}
            >
              {cat === 'all' ? 'সকল উৎস/ধরন' : cat}
            </button>
          ))}
        </div>
      </div>

      {/* Names Grid */}
      {filteredNames.length === 0 ? (
        <div className="rounded-2xl border border-stone-200/80 dark:border-emerald-950/70 bg-white dark:bg-[#121C19] p-8 text-center space-y-2">
          <Sparkles className="w-8 h-8 text-emerald-700 dark:text-emerald-400 mx-auto" />
          <p className="text-sm font-bold text-stone-900 dark:text-stone-100">
            কোনো নাম পাওয়া যায়নি
          </p>
          <p className="text-xs text-stone-500 dark:text-stone-400">
            অন্য কোনো নাম বা অর্থ লিখে অথবা ফিল্টার পরিবর্তন করে চেষ্টা করুন।
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
          {filteredNames.map((item) => {
            const isFav = favSet.has(item.id);
            const isCopied = copiedId === item.id;
            return (
              <article
                key={item.id}
                className="rounded-2xl border border-stone-200/90 dark:border-emerald-950/70 bg-white dark:bg-[#121C19] p-4 flex flex-col justify-between gap-3 hover:border-emerald-600/50 transition-colors"
              >
                <div className="space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <span
                        className={`text-[11px] font-semibold ${
                          item.gender === 'boy'
                            ? 'text-sky-700 dark:text-sky-400'
                            : 'text-rose-700 dark:text-rose-400'
                        }`}
                      >
                        {item.gender === 'boy' ? 'বালক' : 'বালিকা'} · {item.category}
                      </span>
                      <h2 className="text-lg font-bold text-stone-900 dark:text-stone-100 mt-0.5">
                        {item.nameBn}
                      </h2>
                    </div>

                    <span
                      dir="rtl"
                      className="font-arabic text-xl sm:text-2xl text-emerald-800 dark:text-emerald-300 shrink-0"
                    >
                      {item.nameAr}
                    </span>
                  </div>

                  <p className="text-xs sm:text-sm text-stone-700 dark:text-stone-200 leading-relaxed">
                    <span className="font-semibold text-stone-500 dark:text-stone-400">অর্থ: </span>
                    {item.meaningBn}
                  </p>

                  {item.noteBn && (
                    <p className="text-[11px] text-emerald-800 dark:text-emerald-300 bg-emerald-50/70 dark:bg-emerald-950/40 rounded-lg px-2.5 py-1.5 leading-snug">
                      {item.noteBn}
                    </p>
                  )}
                </div>

                <div className="flex items-center justify-between gap-2 pt-2.5 border-t border-stone-100 dark:border-emerald-950/60">
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => toggleFavorite(item.id)}
                      className={`min-h-[34px] inline-flex items-center gap-1 px-2.5 rounded-lg border text-[11px] font-medium transition-colors ${
                        isFav
                          ? 'bg-rose-50 dark:bg-rose-950/40 border-rose-300 dark:border-rose-800 text-rose-700 dark:text-rose-300'
                          : 'border-stone-200 dark:border-emerald-900/70 text-stone-600 dark:text-stone-300 hover:bg-stone-50 dark:hover:bg-emerald-950/40'
                      }`}
                    >
                      <Heart className={`w-3.5 h-3.5 ${isFav ? 'fill-rose-500 text-rose-500' : ''}`} />
                      <span>{isFav ? 'পছন্দ' : 'সংরক্ষণ'}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => void handleCopy(item)}
                      className="min-h-[34px] inline-flex items-center gap-1 px-2.5 rounded-lg border border-stone-200 dark:border-emerald-900/70 text-[11px] font-medium text-stone-600 dark:text-stone-300 hover:bg-stone-50 dark:hover:bg-emerald-950/40"
                    >
                      {isCopied ? (
                        <Check className="w-3.5 h-3.5 text-emerald-600" />
                      ) : (
                        <Copy className="w-3.5 h-3.5" />
                      )}
                      <span>{isCopied ? 'কপি হয়েছে' : 'কপি'}</span>
                    </button>
                  </div>

                  {onShareCard && (
                    <button
                      type="button"
                      onClick={() =>
                        onShareCard({
                          badge: item.gender === 'boy' ? 'ইসলামি শিশু নাম (বালক)' : 'ইসলামি শিশু নাম (বালিকা)',
                          arabic: item.nameAr,
                          bangla: `${item.nameBn} — অর্থ: ${item.meaningBn}`,
                          reference: item.category,
                        })
                      }
                      aria-label="নাম কার্ড হিসেবে শেয়ার করুন"
                      className="min-h-[34px] w-8 inline-flex items-center justify-center rounded-lg border border-stone-200 dark:border-emerald-900/70 text-stone-600 dark:text-stone-300 hover:bg-stone-50 dark:hover:bg-emerald-950/40"
                    >
                      <Share2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
};
