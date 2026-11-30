import React, {useEffect, useMemo, useState} from 'react';
import {Heart, Search, Volume2, VolumeX, X} from 'lucide-react';
import {ASMA_UL_HUSNA, AllahNameItem} from '../data/asmaUlHusna';
import {toBengaliDigits} from '../utils/bengali';

const FAVORITES_KEY = 'noor_asma_favorites_v1';

export const AsmaUlHusnaView: React.FC<{initialSearchQuery?: string}> = ({
  initialSearchQuery,
}) => {
  const [searchQuery, setSearchQuery] = useState(initialSearchQuery || '');
  const [onlyFavorites, setOnlyFavorites] = useState(false);

  useEffect(() => {
    if (initialSearchQuery !== undefined) {
      setOnlyFavorites(false);
      setSearchQuery(initialSearchQuery);
    }
  }, [initialSearchQuery]);
  const [speakingNumber, setSpeakingNumber] = useState<number | null>(null);
  const [speechNotice, setSpeechNotice] = useState<string | null>(null);
  const [favorites, setFavorites] = useState<number[]>(() => {
    try {
      const saved = localStorage.getItem(FAVORITES_KEY);
      if (!saved) return [];
      const parsed = JSON.parse(saved);
      return Array.isArray(parsed) ? parsed.filter((n) => typeof n === 'number') : [];
    } catch {
      return [];
    }
  });

  const speechSupported =
    typeof window !== 'undefined' && 'speechSynthesis' in window;

  useEffect(() => {
    try {
      localStorage.setItem(FAVORITES_KEY, JSON.stringify(favorites));
    } catch {
      // ignore storage errors
    }
  }, [favorites]);

  useEffect(() => {
    return () => {
      if (speechSupported) {
        window.speechSynthesis.cancel();
      }
    };
  }, [speechSupported]);

  const toggleFavorite = (num: number) => {
    setFavorites((prev) =>
      prev.includes(num) ? prev.filter((item) => item !== num) : [...prev, num]
    );
  };

  const handleSpeak = (item: AllahNameItem) => {
    if (!speechSupported) {
      setSpeechNotice('আপনার ডিভাইসে অডিও উচ্চারণ সমর্থিত নয়।');
      setTimeout(() => setSpeechNotice(null), 3000);
      return;
    }

    if (speakingNumber === item.number) {
      window.speechSynthesis.cancel();
      setSpeakingNumber(null);
      return;
    }

    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(item.arabic);
    utterance.lang = 'ar-SA';
    utterance.rate = 0.85;

    utterance.onend = () => setSpeakingNumber(null);
    utterance.onerror = () => {
      setSpeakingNumber(null);
      setSpeechNotice('আরবি ভয়েস প্যাক না থাকায় অডিও চালু করা যায়নি।');
      setTimeout(() => setSpeechNotice(null), 3500);
    };

    setSpeakingNumber(item.number);
    window.speechSynthesis.speak(utterance);
  };

  const filteredNames = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return ASMA_UL_HUSNA.filter((item) => {
      if (onlyFavorites && !favorites.includes(item.number)) return false;
      if (!q) return true;
      return (
        item.arabic.includes(q) ||
        item.transliterationBn.toLowerCase().includes(q) ||
        item.meaningBn.toLowerCase().includes(q) ||
        String(item.number).includes(q) ||
        toBengaliDigits(item.number).includes(q)
      );
    });
  }, [searchQuery, onlyFavorites, favorites]);

  return (
    <div className="space-y-6">
      {/* Header & Fazilat Hadith */}
      <section className="rounded-2xl border border-stone-200/90 dark:border-emerald-950/70 bg-white dark:bg-[#121C19] p-5 sm:p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <p className="text-xs font-medium text-emerald-700 dark:text-emerald-400">
              আসমাউল হুসনা · {toBengaliDigits(ASMA_UL_HUSNA.length)}টি মুবারক নাম
            </p>
            <h1 className="text-xl sm:text-2xl font-bold text-stone-900 dark:text-stone-50 mt-0.5">
              আল্লাহর ৯৯টি গুণবাচক নাম
            </h1>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setOnlyFavorites((v) => !v)}
              className={`min-h-[44px] inline-flex items-center gap-2 px-4 py-2 rounded-xl border text-xs sm:text-sm font-medium transition-colors whitespace-nowrap ${
                onlyFavorites
                  ? 'bg-emerald-700 border-emerald-700 text-white'
                  : 'bg-stone-50 dark:bg-[#0F1815] border-stone-200 dark:border-emerald-900/70 text-stone-700 dark:text-stone-200 hover:bg-stone-100 dark:hover:bg-emerald-950/50'
              }`}
            >
              <Heart className={`w-4 h-4 ${onlyFavorites ? 'fill-current' : ''}`} />
              <span className="tabular-nums">প্রিয় ({toBengaliDigits(favorites.length)})</span>
            </button>
          </div>
        </div>

        <div className="rounded-xl bg-emerald-50/70 dark:bg-[#0E1A16] border border-emerald-200/70 dark:border-emerald-900/60 p-4 space-y-1.5">
          <p className="text-xs font-semibold text-emerald-800 dark:text-emerald-300">
            ফজিলত · সহীহ বুখারী: ২৭৩৬
          </p>
          <p className="text-xs sm:text-sm text-stone-700 dark:text-stone-200 leading-relaxed">
            রাসূলুল্লাহ (সা.) বলেছেন: “আল্লাহ তাআলার নিরানব্বইটি (৯৯) নাম রয়েছে—এক কম একশত। যে ব্যক্তি এ নামগুলো মুখস্থ রাখবে ও এর মর্ম অনুযায়ী আমল করবে, সে জান্নাতে প্রবেশ করবে।”
          </p>
        </div>

        {/* Search Input */}
        <div className="relative">
          <Search className="w-4 h-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="নাম, অর্থ বা নম্বর দিয়ে খুঁজুন (যেমন: রাহমান, দাতা, ৩৪)..."
            className="w-full min-h-[44px] pl-10 pr-10 rounded-xl border border-stone-200 dark:border-emerald-900/70 bg-stone-50 dark:bg-[#0F1815] text-sm text-stone-900 dark:text-stone-100 placeholder:text-stone-400 focus:outline-none focus:border-emerald-600"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              aria-label="সার্চ মুছুন"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1.5 rounded-lg text-stone-400 hover:text-stone-700 dark:hover:text-stone-200"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        {speechNotice && (
          <p className="text-xs text-amber-700 dark:text-amber-300">{speechNotice}</p>
        )}
      </section>

      {/* Grid of Names */}
      {filteredNames.length === 0 ? (
        <div className="rounded-2xl border border-stone-200/90 dark:border-emerald-950/70 bg-white dark:bg-[#121C19] p-8 text-center space-y-2">
          <p className="text-sm font-semibold text-stone-800 dark:text-stone-200">
            কোনো নাম পাওয়া যায়নি
          </p>
          <p className="text-xs text-stone-500 dark:text-stone-400">
            অন্য কোনো শব্দ দিয়ে খুঁজুন অথবা প্রিয় ফিল্টারটি বন্ধ করুন।
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
          {filteredNames.map((item) => {
            const isFav = favorites.includes(item.number);
            const isSpeaking = speakingNumber === item.number;
            return (
              <article
                key={item.number}
                className="rounded-2xl border border-stone-200/90 dark:border-emerald-950/70 bg-white dark:bg-[#121C19] p-4 flex flex-col justify-between gap-3 hover:border-emerald-600/50 dark:hover:border-emerald-500/50 transition-colors"
              >
                <div className="flex items-start justify-between gap-2">
                  <span className="text-xs font-semibold text-emerald-700 dark:text-emerald-400 tabular-nums">
                    {toBengaliDigits(item.number)}. {item.transliterationBn}
                  </span>

                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => handleSpeak(item)}
                      aria-label={`${item.transliterationBn} উচ্চারণ শুনুন`}
                      className={`min-h-[36px] min-w-[36px] rounded-lg flex items-center justify-center transition-colors ${
                        isSpeaking
                          ? 'bg-emerald-700 text-white'
                          : 'text-stone-500 hover:bg-stone-100 dark:text-stone-400 dark:hover:bg-emerald-950/50'
                      }`}
                    >
                      {isSpeaking ? (
                        <VolumeX className="w-4 h-4" />
                      ) : (
                        <Volume2 className="w-4 h-4" />
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={() => toggleFavorite(item.number)}
                      aria-label={`${item.transliterationBn} প্রিয় তালিকায় রাখুন`}
                      className={`min-h-[36px] min-w-[36px] rounded-lg flex items-center justify-center transition-colors ${
                        isFav
                          ? 'text-rose-600 bg-rose-50 dark:bg-rose-950/40 dark:text-rose-400'
                          : 'text-stone-400 hover:bg-stone-100 dark:hover:bg-emerald-950/50'
                      }`}
                    >
                      <Heart className={`w-4 h-4 ${isFav ? 'fill-current' : ''}`} />
                    </button>
                  </div>
                </div>

                <div className="py-1 text-right">
                  <p className="font-arabic text-3xl text-emerald-900 dark:text-emerald-200 leading-relaxed">
                    {item.arabic}
                  </p>
                </div>

                <p className="text-xs sm:text-sm text-stone-700 dark:text-stone-300 leading-relaxed border-t border-stone-100 dark:border-emerald-950/60 pt-2.5">
                  অর্থ: {item.meaningBn}
                </p>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
};
