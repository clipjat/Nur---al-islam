import React, {useEffect, useMemo, useState} from 'react';
import {BookMarked, Check, Copy, Search} from 'lucide-react';
import {MASAIL_COLLECTION, MasailCategory, MasailItem} from '../data/seerahAndMasailData';
import {toBengaliDigits} from '../utils/bengali';

const CATEGORIES: ('সকল বিষয়' | MasailCategory)[] = [
  'সকল বিষয়',
  'নামাজ ও পবিত্রতা',
  'রোজা ও তারাবীহ',
  'যাকাত ও লেনদেন',
  'দৈনন্দিন জীবন',
  'পরিবার, বিবাহ ও হজ-কুরবানি',
];

export const MasailView: React.FC<{initialSearchQuery?: string}> = ({
  initialSearchQuery,
}) => {
  const [category, setCategory] = useState<'সকল বিষয়' | MasailCategory>('সকল বিষয়');
  const [query, setQuery] = useState(initialSearchQuery || '');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  useEffect(() => {
    if (initialSearchQuery !== undefined) {
      setCategory('সকল বিষয়');
      setQuery(initialSearchQuery);
    }
  }, [initialSearchQuery]);

  const categoryCounts = useMemo(() => {
    const counts: Record<string, number> = {'সকল বিষয়': MASAIL_COLLECTION.length};
    for (const item of MASAIL_COLLECTION) {
      counts[item.category] = (counts[item.category] || 0) + 1;
    }
    return counts;
  }, []);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return MASAIL_COLLECTION.filter((m) => {
      if (category !== 'সকল বিষয়' && m.category !== category) return false;
      if (!q) return true;
      return (
        m.questionBn.toLowerCase().includes(q) ||
        m.answerBn.toLowerCase().includes(q) ||
        m.evidenceBn.toLowerCase().includes(q) ||
        m.category.toLowerCase().includes(q)
      );
    });
  }, [category, query]);

  const handleCopy = async (item: MasailItem) => {
    const text = `প্রশ্ন: ${item.questionBn}\nউত্তর: ${item.answerBn}\nদলীল: ${item.evidenceBn}`;
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(item.id);
      setTimeout(() => setCopiedId(null), 2000);
    } catch {
      // ignore clipboard error
    }
  };

  return (
    <div className="space-y-6">
      <section className="rounded-2xl border border-stone-200/90 dark:border-emerald-950/70 bg-white dark:bg-[#121C19] p-5 sm:p-6 space-y-4">
        <div>
          <p className="text-xs font-medium text-emerald-700 dark:text-emerald-400">
            দলীলভিত্তিক সংক্ষিপ্ত সমাধান · মোট {toBengaliDigits(MASAIL_COLLECTION.length)}টি মাসআলা
          </p>
          <h1 className="text-xl sm:text-2xl font-bold text-stone-900 dark:text-stone-50 mt-0.5">
            দৈনন্দিন মাসআলা ও প্রশ্নোত্তর
          </h1>
        </div>

        <div className="relative">
          <Search className="w-4 h-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="মাসআলা খুঁজুন (যেমন: কসর, তারাবীহ, কুরবানি, যাকাত, ওজু)..."
            className="w-full min-h-[44px] pl-10 pr-4 rounded-xl border border-stone-200 dark:border-emerald-900/70 bg-stone-50 dark:bg-[#0F1815] text-sm text-stone-900 dark:text-stone-100 placeholder:text-stone-400 focus:outline-none focus:border-emerald-600"
          />
        </div>

        <div className="flex flex-wrap gap-2">
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategory(cat)}
              className={`min-h-[38px] px-3 py-1.5 rounded-xl border text-xs font-medium transition-colors whitespace-nowrap ${
                category === cat
                  ? 'bg-emerald-700 border-emerald-700 text-white'
                  : 'bg-stone-50 dark:bg-[#0F1815] border-stone-200 dark:border-emerald-900/70 text-stone-600 dark:text-stone-300 hover:border-emerald-500/50'
              }`}
            >
              {cat} ({toBengaliDigits(categoryCounts[cat] || 0)})
            </button>
          ))}
        </div>
      </section>

      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-stone-200 dark:border-emerald-900/60 bg-white dark:bg-[#121C19] p-8 text-center text-sm text-stone-500 dark:text-stone-400">
          এই অনুসন্ধানে কোনো মাসআলা পাওয়া যায়নি। অন্য শব্দ দিয়ে খুঁজে দেখুন।
        </div>
      ) : (
        <div className="space-y-3.5">
          {filtered.map((item, idx) => (
            <article
              key={item.id}
              className="rounded-2xl border border-stone-200/90 dark:border-emerald-950/70 bg-white dark:bg-[#121C19] p-5 space-y-2.5"
            >
              <div className="flex items-center justify-between gap-2 text-xs text-stone-500 dark:text-stone-400">
                <span className="font-medium text-emerald-700 dark:text-emerald-400 inline-flex items-center gap-1.5">
                  <BookMarked className="w-3.5 h-3.5" />
                  <span>{item.category}</span>
                </span>
                <button
                  type="button"
                  onClick={() => void handleCopy(item)}
                  className="min-h-[34px] inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border border-stone-200 dark:border-emerald-900/70 text-xs text-stone-600 dark:text-stone-300 hover:bg-stone-100 dark:hover:bg-emerald-950/50 transition-colors"
                >
                  {copiedId === item.id ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-emerald-600" />
                      <span>কপি হয়েছে</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" />
                      <span>কপি</span>
                    </>
                  )}
                </button>
              </div>

              <h2 className="text-sm sm:text-base font-bold text-stone-900 dark:text-stone-100 leading-relaxed">
                প্রশ্ন {toBengaliDigits(idx + 1)}: {item.questionBn}
              </h2>

              <p className="text-xs sm:text-sm text-stone-700 dark:text-stone-200 leading-relaxed">
                <strong>উত্তর:</strong> {item.answerBn}
              </p>

              <p className="text-[11px] sm:text-xs text-stone-500 dark:text-stone-400 pt-1.5 border-t border-stone-100 dark:border-emerald-950/60">
                <strong>দলীল ও সূত্র:</strong> {item.evidenceBn}
              </p>
            </article>
          ))}
        </div>
      )}
    </div>
  );
};
