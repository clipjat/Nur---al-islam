import React from 'react';
import {
  BookOpen,
  BookmarkCheck,
  BookText,
  Check,
  Eye,
  EyeOff,
  Loader2,
  Pause,
  Play,
  Share2,
} from 'lucide-react';
import {HifzRecallMode, SurahVerse} from '../types/islamic';
import {toBengaliDigits} from '../utils/bengali';
import {TAFSIR_SOURCES, TafsirEntry, TafsirSourceId} from '../utils/quranTafsir';
import {getTajweedRuleClass, TajweedSegment} from '../utils/tajweedParser';

interface QuranAyahCardProps {
  verse: SurahVerse;
  surahNameBn: string;
  fontSize: number;
  arabicFontClass?: string;
  showTransliteration: boolean;
  tajweedSegments?: TajweedSegment[];
  isResumePoint: boolean;
  isHighlighted: boolean;
  isAyahPlaying: boolean;
  ayahAudioBuffering: boolean;
  isInHifzRange: boolean;
  isTafsirOpen: boolean;
  tafsirSource: TafsirSourceId;
  tafsirEntry?: TafsirEntry;
  isTafsirLoading: boolean;
  tafsirError?: string;
  canShare: boolean;
  hifzRecallMode?: HifzRecallMode;
  hifzFirstWordHint?: boolean;
  isRevealedForRecall?: boolean;
  isMemorizedAyah?: boolean;
  onToggleRevealAyah?: (ayahNum: number) => void;
  onToggleMemorizedAyah?: (ayahNum: number) => void;
  onPlayAyah: (ayahNum: number) => void;
  onToggleTafsir: (ayahNum: number) => void;
  onChangeTafsirSource: (ayahNum: number, src: TafsirSourceId) => void;
  onReloadTafsir: (ayahNum: number) => void;
  onMarkStoppingPoint: (ayahNum: number) => void;
  onShareAyah: (verse: SurahVerse) => void;
}

export const QuranAyahCard: React.FC<QuranAyahCardProps> = React.memo(
  ({
    verse,
    surahNameBn,
    fontSize,
    arabicFontClass = 'font-arabic',
    showTransliteration,
    tajweedSegments,
    isResumePoint,
    isHighlighted,
    isAyahPlaying,
    ayahAudioBuffering,
    isInHifzRange,
    isTafsirOpen,
    tafsirSource,
    tafsirEntry,
    isTafsirLoading,
    tafsirError,
    canShare,
    hifzRecallMode = 'off',
    hifzFirstWordHint = true,
    isRevealedForRecall = false,
    isMemorizedAyah = false,
    onToggleRevealAyah,
    onToggleMemorizedAyah,
    onPlayAyah,
    onToggleTafsir,
    onChangeTafsirSource,
    onReloadTafsir,
    onMarkStoppingPoint,
    onShareAyah,
  }) => {
    const isRecallActive = hifzRecallMode !== 'off';
    const hideArabic =
      isRecallActive &&
      (hifzRecallMode === 'hide-arabic' || hifzRecallMode === 'hide-both') &&
      !isRevealedForRecall;
    const hideMeaning =
      isRecallActive &&
      (hifzRecallMode === 'hide-meaning' || hifzRecallMode === 'hide-both') &&
      !isRevealedForRecall;

    const firstWordHint =
      hideArabic && hifzFirstWordHint
        ? verse.arabic.trim().split(/\s+/).slice(0, 2).join(' ')
        : '';

    return (
      <article
        id={`quran-ayah-${verse.numberInSurah}`}
        data-ayah-num={verse.numberInSurah}
        className={`rounded-2xl border p-5 space-y-3 transition-colors [content-visibility:auto] [contain-intrinsic-size:auto_220px] ${
          isAyahPlaying
            ? 'border-emerald-600 ring-2 ring-emerald-500/35 bg-emerald-50/70 dark:bg-emerald-950/45'
            : isHighlighted
              ? 'border-emerald-600 ring-2 ring-emerald-500/30 bg-emerald-50/50 dark:bg-emerald-950/30'
              : isInHifzRange
                ? 'border-amber-300/90 dark:border-amber-800/70 bg-amber-50/25 dark:bg-amber-950/15'
                : isResumePoint
                  ? 'border-emerald-400/80 dark:border-emerald-700 bg-white dark:bg-[#121C19]'
                  : 'border-stone-200/90 dark:border-emerald-950/70 bg-white dark:bg-[#121C19]'
        }`}
      >
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-stone-500 dark:text-stone-400">
          <span className="inline-flex items-center gap-1.5 font-medium text-emerald-700 dark:text-emerald-400 tabular-nums">
            <BookOpen className="w-3.5 h-3.5" />
            সূরা {surahNameBn} · আয়াত {toBengaliDigits(verse.numberInSurah)}
            {isInHifzRange ? ' · মুখস্থ অংশ' : ''}
            {isRecallActive && isMemorizedAyah ? ' · মুখস্থ সম্পন্ন' : ''}
          </span>

          <div className="flex flex-wrap items-center gap-1.5">
            {isRecallActive && onToggleRevealAyah && (
              <button
                type="button"
                onClick={() => onToggleRevealAyah(verse.numberInSurah)}
                className={`min-h-[34px] inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-semibold border transition-colors ${
                  isRevealedForRecall
                    ? 'bg-sky-50 dark:bg-sky-950/50 border-sky-300 dark:border-sky-800 text-sky-800 dark:text-sky-200'
                    : 'bg-amber-50 dark:bg-amber-950/50 border-amber-300 dark:border-amber-800 text-amber-800 dark:text-amber-200'
                }`}
              >
                {isRevealedForRecall ? (
                  <>
                    <EyeOff className="w-3.5 h-3.5" />
                    <span>আবার ঢাকুন</span>
                  </>
                ) : (
                  <>
                    <Eye className="w-3.5 h-3.5" />
                    <span>দেখুন</span>
                  </>
                )}
              </button>
            )}

            {isRecallActive && onToggleMemorizedAyah && (
              <button
                type="button"
                onClick={() => onToggleMemorizedAyah(verse.numberInSurah)}
                className={`min-h-[34px] inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-semibold border transition-colors ${
                  isMemorizedAyah
                    ? 'bg-emerald-700 border-emerald-700 text-white'
                    : 'border-stone-200 dark:border-emerald-900/70 text-stone-700 dark:text-stone-200 hover:bg-emerald-50 dark:hover:bg-emerald-950/40'
                }`}
              >
                <Check className="w-3.5 h-3.5" />
                <span>{isMemorizedAyah ? 'মুখস্থ ✓' : 'মুখস্থ মার্ক'}</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => onPlayAyah(verse.numberInSurah)}
              className={`min-h-[34px] inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-medium border transition-colors ${
                isAyahPlaying
                  ? 'bg-emerald-700 border-emerald-700 text-white'
                  : 'border-stone-200 dark:border-emerald-900/70 text-stone-700 dark:text-stone-200 hover:bg-emerald-50 dark:hover:bg-emerald-950/40'
              }`}
              aria-label={`আয়াত ${toBengaliDigits(verse.numberInSurah)} শুনুন`}
            >
              {isAyahPlaying && ayahAudioBuffering ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : isAyahPlaying ? (
                <Pause className="w-3.5 h-3.5" />
              ) : (
                <Play className="w-3.5 h-3.5" />
              )}
              <span>{isAyahPlaying ? 'থামান' : 'অডিও'}</span>
            </button>

            <button
              type="button"
              onClick={() => onToggleTafsir(verse.numberInSurah)}
              className={`min-h-[34px] inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-medium border transition-colors ${
                isTafsirOpen
                  ? 'bg-amber-50 dark:bg-amber-950/50 border-amber-300 dark:border-amber-800 text-amber-800 dark:text-amber-200'
                  : 'border-stone-200 dark:border-emerald-900/70 text-stone-700 dark:text-stone-200 hover:bg-stone-100 dark:hover:bg-emerald-950/40'
              }`}
            >
              <BookText className="w-3.5 h-3.5" />
              <span>তাফসির</span>
            </button>

            {canShare && (
              <button
                type="button"
                onClick={() => onShareAyah(verse)}
                className="min-h-[34px] inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-medium border border-stone-200 dark:border-emerald-900/70 text-stone-700 dark:text-stone-200 hover:bg-stone-100 dark:hover:bg-emerald-950/40 transition-colors"
                aria-label="আয়াত ছবি হিসেবে শেয়ার করুন"
              >
                <Share2 className="w-3.5 h-3.5" />
                <span>শেয়ার</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => onMarkStoppingPoint(verse.numberInSurah)}
              className={`min-h-[34px] inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-medium border transition-colors ${
                isResumePoint
                  ? 'bg-emerald-700 border-emerald-700 text-white'
                  : 'border-stone-200 dark:border-emerald-900/70 text-stone-600 dark:text-stone-300 hover:bg-emerald-50 dark:hover:bg-emerald-950/40'
              }`}
            >
              <BookmarkCheck className="w-3.5 h-3.5" />
              <span>{isResumePoint ? 'সর্বশেষ পঠিত' : 'থামলাম'}</span>
            </button>
          </div>
        </div>

        {hideArabic ? (
          <button
            type="button"
            onClick={() => onToggleRevealAyah?.(verse.numberInSurah)}
            className="w-full rounded-xl border border-dashed border-amber-300 dark:border-amber-800/80 bg-amber-50/55 dark:bg-[#0F1815] p-4 flex flex-col items-center justify-center gap-2 text-center hover:border-emerald-600 transition-colors"
          >
            {firstWordHint && (
              <p
                dir="rtl"
                className={`${arabicFontClass} text-stone-800 dark:text-stone-100 leading-relaxed`}
                style={{fontSize: `${Math.max(20, fontSize - 2)}px`}}
              >
                {firstWordHint} ...
              </p>
            )}
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-800 dark:text-amber-300">
              <Eye className="w-4 h-4" />
              <span>আরবি আয়াত মুখস্থ বলুন · ট্যাপ করে মিলিয়ে দেখুন</span>
            </span>
          </button>
        ) : (
          <p
            dir="rtl"
            className={`${arabicFontClass} text-right text-stone-900 dark:text-stone-100 leading-[2.2]`}
            style={{fontSize: `${fontSize}px`}}
          >
            {tajweedSegments
              ? tajweedSegments.map((seg, sIdx) => {
                  const cls = getTajweedRuleClass(seg.rule);
                  return cls ? (
                    <span key={sIdx} className={cls}>
                      {seg.text}
                    </span>
                  ) : (
                    <React.Fragment key={sIdx}>{seg.text}</React.Fragment>
                  );
                })
              : verse.arabic}
          </p>
        )}

        {hideMeaning ? (
          <button
            type="button"
            onClick={() => onToggleRevealAyah?.(verse.numberInSurah)}
            className="w-full rounded-xl border border-dashed border-stone-300 dark:border-emerald-900/70 bg-stone-50/80 dark:bg-[#0F1815] px-4 py-3 flex items-center justify-center gap-2 text-xs font-semibold text-stone-600 dark:text-stone-300 hover:border-emerald-600 transition-colors"
          >
            <Eye className="w-4 h-4" />
            <span>বাংলা অর্থ ও উচ্চারণ ঢাকা আছে · ট্যাপ করে দেখুন</span>
          </button>
        ) : (
          <>
            {showTransliteration && verse.transliteration && (
              <p className="text-xs sm:text-sm text-emerald-800 dark:text-emerald-300 leading-relaxed">
                {verse.transliteration}
              </p>
            )}
            <p className="text-sm sm:text-base text-stone-700 dark:text-stone-300 leading-relaxed">
              {verse.bengali}
            </p>
          </>
        )}

        {isTafsirOpen && (
          <div className="mt-2 rounded-xl border border-amber-200/80 dark:border-amber-900/60 bg-amber-50/50 dark:bg-[#0F1815] p-4 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-amber-200/60 dark:border-emerald-950/60 pb-2">
              <span className="text-xs font-bold text-amber-900 dark:text-amber-300 flex items-center gap-1.5">
                <BookText className="w-3.5 h-3.5" />
                <span>
                  {tafsirEntry?.sourceNameBn ||
                    TAFSIR_SOURCES.find((s) => s.id === tafsirSource)?.labelBn}
                </span>
              </span>
              <select
                value={tafsirSource}
                onChange={(e) =>
                  onChangeTafsirSource(verse.numberInSurah, e.target.value as TafsirSourceId)
                }
                aria-label="তাফসির গ্রন্থ পরিবর্তন করুন"
                className="min-h-[30px] px-2 rounded-lg border border-amber-200 dark:border-emerald-900/70 bg-white dark:bg-[#121C19] text-[11px] font-medium text-stone-700 dark:text-stone-200"
              >
                {TAFSIR_SOURCES.map((src) => (
                  <option key={src.id} value={src.id}>
                    {src.labelBn}
                  </option>
                ))}
              </select>
            </div>

            {isTafsirLoading ? (
              <div className="flex items-center gap-2 text-xs text-stone-600 dark:text-stone-300 py-1">
                <Loader2 className="w-4 h-4 animate-spin text-emerald-700 dark:text-emerald-400" />
                <span>সংক্ষিপ্ত তাফসির লোড হচ্ছে...</span>
              </div>
            ) : tafsirError ? (
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-rose-700 dark:text-rose-300">
                <span>{tafsirError}</span>
                <button
                  type="button"
                  onClick={() => onReloadTafsir(verse.numberInSurah)}
                  className="underline font-semibold"
                >
                  পুনরায় চেষ্টা করুন
                </button>
              </div>
            ) : tafsirEntry ? (
              <p className="text-xs sm:text-sm text-stone-800 dark:text-stone-200 leading-relaxed whitespace-pre-line">
                {tafsirEntry.text}
              </p>
            ) : null}
          </div>
        )}
      </article>
    );
  }
);
