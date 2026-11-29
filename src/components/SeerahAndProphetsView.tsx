import React, {useState} from 'react';
import {BookHeart, Compass, MapPin, Milestone, Users} from 'lucide-react';
import {PROPHETS_BIO, SEERAH_TIMELINE} from '../data/seerahAndMasailData';
import {toBengaliDigits} from '../utils/bengali';

type SeerahTab = 'seerah' | 'prophets';
type EraFilter = 'সকল যুগ' | 'মাক্কী যুগ' | 'মাদানী যুগ';

export const SeerahAndProphetsView: React.FC = () => {
  const [tab, setTab] = useState<SeerahTab>('seerah');
  const [era, setEra] = useState<EraFilter>('সকল যুগ');

  const filteredMilestones =
    era === 'সকল যুগ'
      ? SEERAH_TIMELINE
      : SEERAH_TIMELINE.filter((m) => m.era === era);

  return (
    <div className="space-y-6">
      <section className="rounded-2xl border border-stone-200/90 dark:border-emerald-950/70 bg-white dark:bg-[#121C19] p-5 sm:p-6 space-y-4">
        <div>
          <p className="text-xs font-medium text-emerald-700 dark:text-emerald-400">
            নবীজির (সা.) জীবনাদর্শ ও আম্বিয়ায়ে কিরামের ইতিহাস
          </p>
          <h1 className="text-xl sm:text-2xl font-bold text-stone-900 dark:text-stone-50 mt-0.5">
            সীরাতুন্নবী (সা.) ও নবীগণের জীবনী
          </h1>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => setTab('seerah')}
            className={`min-h-[44px] flex items-center justify-center gap-2 px-4 py-2 rounded-xl border text-xs sm:text-sm font-medium transition-colors ${
              tab === 'seerah'
                ? 'bg-emerald-700 border-emerald-700 text-white'
                : 'bg-stone-50 dark:bg-[#0F1815] border-stone-200 dark:border-emerald-900/70 text-stone-700 dark:text-stone-200'
            }`}
          >
            <Milestone className="w-4 h-4" />
            <span>সীরাত টাইমলাইন ({toBengaliDigits(SEERAH_TIMELINE.length)})</span>
          </button>
          <button
            type="button"
            onClick={() => setTab('prophets')}
            className={`min-h-[44px] flex items-center justify-center gap-2 px-4 py-2 rounded-xl border text-xs sm:text-sm font-medium transition-colors ${
              tab === 'prophets'
                ? 'bg-emerald-700 border-emerald-700 text-white'
                : 'bg-stone-50 dark:bg-[#0F1815] border-stone-200 dark:border-emerald-900/70 text-stone-700 dark:text-stone-200'
            }`}
          >
            <Users className="w-4 h-4" />
            <span>নবীগণের জীবনী ({toBengaliDigits(PROPHETS_BIO.length)})</span>
          </button>
        </div>
      </section>

      {tab === 'seerah' ? (
        <div className="space-y-4">
          <div className="flex flex-wrap gap-2">
            {(['সকল যুগ', 'মাক্কী যুগ', 'মাদানী যুগ'] as EraFilter[]).map((item) => (
              <button
                key={item}
                type="button"
                onClick={() => setEra(item)}
                className={`min-h-[38px] px-3.5 rounded-xl border text-xs font-medium transition-colors ${
                  era === item
                    ? 'bg-emerald-700 border-emerald-700 text-white'
                    : 'bg-white dark:bg-[#121C19] border-stone-200 dark:border-emerald-900/70 text-stone-700 dark:text-stone-300'
                }`}
              >
                {item}
              </button>
            ))}
          </div>

          <div className="relative space-y-4 pl-4 sm:pl-6 before:content-[''] before:absolute before:left-1.5 sm:before:left-2.5 before:top-3 before:bottom-3 before:w-0.5 before:bg-emerald-200 dark:before:bg-emerald-900">
            {filteredMilestones.map((m, idx) => (
              <article
                key={m.id}
                className="relative rounded-2xl border border-stone-200/90 dark:border-emerald-950/70 bg-white dark:bg-[#121C19] p-5 space-y-2.5"
              >
                <span
                  aria-hidden="true"
                  className={`absolute -left-[22px] sm:-left-[26px] top-6 w-3.5 h-3.5 rounded-full border-2 border-white dark:border-[#0B1210] ${
                    m.era === 'মাক্কী যুগ' ? 'bg-amber-500' : 'bg-emerald-600'
                  }`}
                />
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-stone-500 dark:text-stone-400">
                  <span className="font-semibold text-emerald-700 dark:text-emerald-400">
                    {toBengaliDigits(idx + 1)}. {m.era} · {m.periodBn}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="w-3.5 h-3.5" />
                    {m.locationBn}
                  </span>
                </div>
                <h2 className="text-base sm:text-lg font-bold text-stone-900 dark:text-stone-100">
                  {m.titleBn}
                </h2>
                <p className="text-xs sm:text-sm text-stone-700 dark:text-stone-300 leading-relaxed">
                  {m.summaryBn}
                </p>
                <p className="rounded-xl bg-emerald-50/70 dark:bg-[#0E1A16] border border-emerald-200/70 dark:border-emerald-900/60 px-3.5 py-2.5 text-xs text-emerald-900 dark:text-emerald-200">
                  <strong>শিক্ষা:</strong> {m.lessonBn}
                </p>
              </article>
            ))}
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {PROPHETS_BIO.map((p) => (
            <article
              key={p.id}
              className="rounded-2xl border border-stone-200/90 dark:border-emerald-950/70 bg-white dark:bg-[#121C19] p-5 flex flex-col justify-between gap-3"
            >
              <div className="space-y-2.5">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-xs font-medium text-amber-700 dark:text-amber-300">
                      {p.titleBn}
                    </p>
                    <h2 className="text-base sm:text-lg font-bold text-stone-900 dark:text-stone-100 mt-0.5">
                      {p.nameBn}
                    </h2>
                  </div>
                  <span className="font-arabic text-lg sm:text-xl text-emerald-800 dark:text-emerald-300 text-right shrink-0">
                    {p.nameAr}
                  </span>
                </div>

                <p className="text-xs text-stone-500 dark:text-stone-400 flex items-center gap-1.5">
                  <Compass className="w-3.5 h-3.5" />
                  <span>অঞ্চল / কওম: {p.communityBn}</span>
                </p>

                <p className="text-xs sm:text-sm text-stone-700 dark:text-stone-300 leading-relaxed">
                  {p.summaryBn}
                </p>
              </div>

              <div className="space-y-2 pt-2 border-t border-stone-100 dark:border-emerald-950/60">
                <p className="text-xs text-emerald-800 dark:text-emerald-300 flex items-start gap-1.5">
                  <BookHeart className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                  <span>
                    <strong>মূল শিক্ষা:</strong> {p.keyLessonBn}
                  </span>
                </p>
                <p className="text-[11px] text-stone-500 dark:text-stone-400">
                  সূত্র: {p.quranRef}
                </p>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
};
