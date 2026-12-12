import React, {useState} from 'react';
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
  X,
} from 'lucide-react';
import {HifzRecallMode, SurahInfo, SurahVerse} from '../types/islamic';
import {toArabicDigits, toBengaliDigits} from '../utils/bengali';
import {TAFSIR_SOURCES, TafsirEntry, TafsirSourceId} from '../utils/quranTafsir';
import {getTajweedRuleClass, TajweedSegment} from '../utils/tajweedParser';
import {IslamicCornerFiligree} from './IslamicCornerFiligree';

export type MushafArabicFont = 'amiri' | 'scheherazade' | 'naskh';
export type MushafPageTheme = 'parchment' | 'clean';

export interface QuranMushafReaderProps {
  surah: SurahInfo;
  verses: SurahVerse[];
  fontSize: number;
  arabicFontClass: string;
  pageTheme: MushafPageTheme;
  showMeaning: boolean;
  showTransliteration: boolean;
  tajweedMap: Map<number, TajweedSegment[]> | null;
  bismillahTajweedSegments: TajweedSegment[] | null;
  resumeAyah: number | null;
  highlightedAyah: number | null;
  playingAyahNum: number | null;
  ayahAudioBuffering: boolean;
  hifzLoopEnabled: boolean;
  hifzStart: number;
  hifzEnd: number;
  expandedTafsirAyahs: Record<number, boolean>;
  tafsirSource: TafsirSourceId;
  tafsirCache: Record<string, TafsirEntry>;
  tafsirLoadingKey: string | null;
  tafsirErrors: Record<string, string>;
  canShare: boolean;
  hifzRecallMode?: HifzRecallMode;
  hifzFirstWordHint?: boolean;
  revealedAyahs?: Record<number, boolean>;
  memorizedAyahs?: Record<string, boolean>;
  onToggleRevealAyah?: (ayahNum: number) => void;
  onToggleMemorizedAyah?: (ayahNum: number) => void;
  onPlayAyah: (ayahNum: number) => void;
  onToggleTafsir: (ayahNum: number) => void;
  onChangeTafsirSource: (ayahNum: number, src: TafsirSourceId) => void;
  onReloadTafsir: (ayahNum: number) => void;
  onMarkStoppingPoint: (ayahNum: number) => void;
  onShareAyah: (verse: SurahVerse) => void;
}

export const QuranMushafReader: React.FC<QuranMushafReaderProps> = React.memo(
  ({
    surah,
    verses,
    fontSize,
    arabicFontClass,
    pageTheme,
    showMeaning,
    showTransliteration,
    tajweedMap,
    bismillahTajweedSegments,
    resumeAyah,
    highlightedAyah,
    playingAyahNum,
    ayahAudioBuffering,
    hifzLoopEnabled,
    hifzStart,
    hifzEnd,
    expandedTafsirAyahs,
    tafsirSource,
    tafsirCache,
    tafsirLoadingKey,
    tafsirErrors,
    canShare,
    hifzRecallMode = 'off',
    hifzFirstWordHint = true,
    revealedAyahs = {},
    memorizedAyahs = {},
    onToggleRevealAyah,
    onToggleMemorizedAyah,
    onPlayAyah,
    onToggleTafsir,
    onChangeTafsirSource,
    onReloadTafsir,
    onMarkStoppingPoint,
    onShareAyah,
  }) => {
    const [focusedPureAyahNum, setFocusedPureAyahNum] = useState<number | null>(null);

    const focusedVerse =
      !showMeaning && focusedPureAyahNum !== null
        ? verses.find((v) => v.numberInSurah === focusedPureAyahNum) || null
        : null;

    const frameBgClass =
      pageTheme === 'parchment'
        ? 'noor-mushaf-parchment border-amber-300/80 dark:border-amber-900/55'
        : 'bg-white dark:bg-[#121C19] border-stone-200/90 dark:border-emerald-950/70';

    const renderArabicTokens = (verse: SurahVerse) => {
      const segments = tajweedMap?.get(verse.numberInSurah);
      if (!segments) return verse.arabic;
      return segments.map((seg, sIdx) => {
        const cls = getTajweedRuleClass(seg.rule);
        return cls ? (
          <span key={sIdx} className={cls}>
            {seg.text}
          </span>
        ) : (
          <React.Fragment key={sIdx}>{seg.text}</React.Fragment>
        );
      });
    };

    const renderTafsirDrawer = (verse: SurahVerse) => {
      const isTafsirOpen = Boolean(expandedTafsirAyahs[verse.numberInSurah]);
      if (!isTafsirOpen) return null;
      const tafsirKey = `${tafsirSource}:${surah.id}:${verse.numberInSurah}`;
      const tafsirEntry = tafsirCache[tafsirKey];
      const isTafsirLoading = tafsirLoadingKey === tafsirKey;
      const tafsirError = tafsirErrors[tafsirKey];

      return (
        <div className="mt-3 rounded-xl border border-amber-300/75 dark:border-amber-900/60 bg-white/85 dark:bg-[#0F1815] p-4 space-y-2.5 text-left">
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
      );
    };

    return (
      <div
        className={`relative rounded-3xl border-2 shadow-sm p-3 sm:p-5 transition-colors ${frameBgClass}`}
      >
        <IslamicCornerFiligree tone="gold" />

        {/* Inner Double Hairline Mushaf Frame */}
        <div className="relative z-10 rounded-2xl border border-amber-500/35 dark:border-amber-500/20 p-4 sm:p-6 space-y-6">
          {/* Ornate Surah Crest Header */}
          <div className="rounded-2xl border border-amber-500/45 dark:border-amber-700/40 bg-gradient-to-r from-amber-100/50 via-amber-50/70 to-amber-100/50 dark:from-emerald-950/60 dark:via-[#111B16] dark:to-emerald-950/60 px-4 py-3.5 text-center space-y-1">
            <p className={`${arabicFontClass} text-2xl sm:text-3xl font-bold text-emerald-950 dark:text-amber-200`}>
              سُورَةُ {surah.nameAr}
            </p>
            <div className="flex flex-wrap items-center justify-center gap-2 text-xs text-stone-700 dark:text-stone-300">
              <span className="font-bold text-emerald-900 dark:text-emerald-300">
                সূরা {surah.nameBn}
              </span>
              <span aria-hidden="true">·</span>
              <span>{surah.revelationType}</span>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums">{toBengaliDigits(surah.totalAyahs)} আয়াত</span>
            </div>
          </div>

          {/* Bismillah Banner */}
          {surah.id !== 1 && surah.id !== 9 && verses.length > 0 && (
            <div className="text-center pb-2 border-b border-amber-500/25 dark:border-amber-700/25">
              <p
                dir="rtl"
                className={`${arabicFontClass} text-2xl sm:text-3xl ${
                  bismillahTajweedSegments
                    ? 'text-stone-900 dark:text-stone-100'
                    : 'text-emerald-900 dark:text-amber-100'
                }`}
              >
                {bismillahTajweedSegments
                  ? bismillahTajweedSegments.map((seg, sIdx) => {
                      const cls = getTajweedRuleClass(seg.rule);
                      return cls ? (
                        <span key={sIdx} className={cls}>
                          {seg.text}
                        </span>
                      ) : (
                        <React.Fragment key={sIdx}>{seg.text}</React.Fragment>
                      );
                    })
                  : 'بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ'}
              </p>
            </div>
          )}

          {!showMeaning ? (
            /* Pure Continuous Mushaf Flow (RTL script with clickable golden Ayah medallions) */
            <div className="space-y-4">
              <p className="text-[11px] text-center text-stone-500 dark:text-stone-400">
                যেকোনো আয়াত বা ﴿﴾ চিহ্নে ট্যাপ করলে সেই আয়াতের অডিও, তাফসির ও অনুবাদ দেখা যাবে
              </p>

              <div
                dir="rtl"
                className={`${arabicFontClass} text-justify text-stone-900 dark:text-stone-100 leading-[2.45] sm:leading-[2.6]`}
                style={{fontSize: `${fontSize}px`}}
              >
                {verses.map((verse) => {
                  const isAyahPlaying = playingAyahNum === verse.numberInSurah;
                  const isResumePoint = resumeAyah === verse.numberInSurah;
                  const isHighlighted = highlightedAyah === verse.numberInSurah;
                  const isFocused = focusedPureAyahNum === verse.numberInSurah;
                  const isInHifzRange =
                    hifzLoopEnabled &&
                    verse.numberInSurah >= hifzStart &&
                    verse.numberInSurah <= hifzEnd;
                  const isRecallActive = hifzRecallMode !== 'off';
                  const isRevealed = Boolean(revealedAyahs[verse.numberInSurah]);
                  const hidePureArabic =
                    isRecallActive &&
                    (hifzRecallMode === 'hide-arabic' || hifzRecallMode === 'hide-both') &&
                    !isRevealed;
                  const pureFirstHint =
                    hidePureArabic && hifzFirstWordHint
                      ? `${verse.arabic.trim().split(/\s+/).slice(0, 2).join(' ')} ・・・`
                      : '・・・・・・';

                  return (
                    <span
                      key={verse.numberInSurah}
                      id={`quran-ayah-${verse.numberInSurah}`}
                      data-ayah-num={verse.numberInSurah}
                      onClick={() => {
                        setFocusedPureAyahNum(verse.numberInSurah);
                        if (isRecallActive && onToggleRevealAyah) {
                          onToggleRevealAyah(verse.numberInSurah);
                        }
                      }}
                      className={`inline cursor-pointer rounded-lg px-1 transition-colors scroll-mt-24 ${
                        isAyahPlaying
                          ? 'bg-emerald-200/75 dark:bg-emerald-800/60 ring-1 ring-emerald-600/40'
                          : isHighlighted || isFocused
                            ? 'bg-amber-200/70 dark:bg-amber-900/50'
                            : isInHifzRange
                              ? 'bg-amber-100/65 dark:bg-amber-950/40'
                              : isResumePoint
                                ? 'bg-emerald-100/75 dark:bg-emerald-950/60'
                                : 'hover:bg-amber-200/35 dark:hover:bg-emerald-900/30'
                      }`}
                    >
                      {hidePureArabic ? (
                        <span className="inline-block rounded-md bg-amber-100/75 dark:bg-amber-950/60 px-2 py-0.5 text-amber-900 dark:text-amber-200">
                          {pureFirstHint}
                        </span>
                      ) : (
                        renderArabicTokens(verse)
                      )}
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setFocusedPureAyahNum(verse.numberInSurah);
                        }}
                        aria-label={`আয়াত ${toBengaliDigits(verse.numberInSurah)} অপশন`}
                        className={`inline-flex items-center justify-center mx-1.5 px-1.5 py-0.5 rounded-full text-[0.68em] font-bold align-middle border transition-colors ${
                          isAyahPlaying
                            ? 'bg-emerald-700 border-emerald-700 text-white'
                            : isResumePoint
                              ? 'bg-emerald-100 dark:bg-emerald-900 border-emerald-500 text-emerald-900 dark:text-emerald-100'
                              : 'bg-amber-100/80 dark:bg-amber-950/60 border-amber-500/55 text-amber-900 dark:text-amber-200'
                        }`}
                      >
                        ﴿{toArabicDigits(verse.numberInSurah)}﴾
                      </button>{' '}
                    </span>
                  );
                })}
              </div>

              {/* Focused Ayah Quick Action Sheet (Inline below Mushaf when user taps an ayah) */}
              {focusedVerse && (
                <div className="rounded-2xl border border-emerald-300/80 dark:border-emerald-800 bg-white/95 dark:bg-[#0F1815] p-4 space-y-3 shadow-sm">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-bold text-emerald-800 dark:text-emerald-300 tabular-nums">
                      সূরা {surah.nameBn} · আয়াত {toBengaliDigits(focusedVerse.numberInSurah)}
                    </span>
                    <div className="flex flex-wrap items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => onPlayAyah(focusedVerse.numberInSurah)}
                        className={`min-h-[34px] inline-flex items-center gap-1 px-2.5 rounded-lg text-[11px] font-semibold border ${
                          playingAyahNum === focusedVerse.numberInSurah
                            ? 'bg-emerald-700 border-emerald-700 text-white'
                            : 'border-stone-200 dark:border-emerald-900/70 text-stone-700 dark:text-stone-200'
                        }`}
                      >
                        {playingAyahNum === focusedVerse.numberInSurah && ayahAudioBuffering ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        ) : playingAyahNum === focusedVerse.numberInSurah ? (
                          <Pause className="w-3.5 h-3.5" />
                        ) : (
                          <Play className="w-3.5 h-3.5" />
                        )}
                        <span>
                          {playingAyahNum === focusedVerse.numberInSurah ? 'থামান' : 'অডিও'}
                        </span>
                      </button>

                      <button
                        type="button"
                        onClick={() => onToggleTafsir(focusedVerse.numberInSurah)}
                        className="min-h-[34px] inline-flex items-center gap-1 px-2.5 rounded-lg text-[11px] font-semibold border border-stone-200 dark:border-emerald-900/70 text-stone-700 dark:text-stone-200"
                      >
                        <BookText className="w-3.5 h-3.5" />
                        <span>তাফসির</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => onMarkStoppingPoint(focusedVerse.numberInSurah)}
                        className="min-h-[34px] inline-flex items-center gap-1 px-2.5 rounded-lg text-[11px] font-semibold border border-stone-200 dark:border-emerald-900/70 text-stone-700 dark:text-stone-200"
                      >
                        <BookmarkCheck className="w-3.5 h-3.5" />
                        <span>থামলাম</span>
                      </button>

                      {canShare && (
                        <button
                          type="button"
                          onClick={() => onShareAyah(focusedVerse)}
                          className="min-h-[34px] inline-flex items-center gap-1 px-2.5 rounded-lg text-[11px] font-semibold border border-stone-200 dark:border-emerald-900/70 text-stone-700 dark:text-stone-200"
                        >
                          <Share2 className="w-3.5 h-3.5" />
                          <span>শেয়ার</span>
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={() => setFocusedPureAyahNum(null)}
                        aria-label="বিস্তারিত বন্ধ করুন"
                        className="min-h-[34px] w-8 flex items-center justify-center rounded-lg text-stone-400 hover:text-stone-700 dark:hover:text-stone-200"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  {showTransliteration && focusedVerse.transliteration && (
                    <p className="text-xs text-emerald-800 dark:text-emerald-300 leading-relaxed">
                      {focusedVerse.transliteration}
                    </p>
                  )}
                  <p className="text-sm text-stone-800 dark:text-stone-200 leading-relaxed">
                    {focusedVerse.bengali}
                  </p>
                  {renderTafsirDrawer(focusedVerse)}
                </div>
              )}
            </div>
          ) : (
            /* Book-Style Bilingual Mushaf Reading Flow */
            <div className="divide-y divide-amber-500/20 dark:divide-amber-700/20">
              {verses.map((verse) => {
                const isResumePoint = resumeAyah === verse.numberInSurah;
                const isHighlighted = highlightedAyah === verse.numberInSurah;
                const isAyahPlaying = playingAyahNum === verse.numberInSurah;
                const isInHifzRange =
                  hifzLoopEnabled &&
                  verse.numberInSurah >= hifzStart &&
                  verse.numberInSurah <= hifzEnd;
                const isTafsirOpen = Boolean(expandedTafsirAyahs[verse.numberInSurah]);
                const isRecallActive = hifzRecallMode !== 'off';
                const isRevealed = Boolean(revealedAyahs[verse.numberInSurah]);
                const isMemorized = Boolean(memorizedAyahs[`${surah.id}:${verse.numberInSurah}`]);
                const hideArabic =
                  isRecallActive &&
                  (hifzRecallMode === 'hide-arabic' || hifzRecallMode === 'hide-both') &&
                  !isRevealed;
                const hideBookMeaning =
                  isRecallActive &&
                  (hifzRecallMode === 'hide-meaning' || hifzRecallMode === 'hide-both') &&
                  !isRevealed;
                const bookFirstHint =
                  hideArabic && hifzFirstWordHint
                    ? verse.arabic.trim().split(/\s+/).slice(0, 2).join(' ')
                    : '';

                return (
                  <article
                    key={verse.numberInSurah}
                    id={`quran-ayah-${verse.numberInSurah}`}
                    data-ayah-num={verse.numberInSurah}
                    className={`py-5 first:pt-2 last:pb-2 px-2 sm:px-3 rounded-xl transition-colors scroll-mt-24 [content-visibility:auto] [contain-intrinsic-size:auto_200px] ${
                      isAyahPlaying
                        ? 'bg-emerald-100/70 dark:bg-emerald-950/55'
                        : isHighlighted
                          ? 'bg-amber-100/65 dark:bg-amber-950/35'
                          : isInHifzRange
                            ? 'bg-amber-50/60 dark:bg-amber-950/20'
                            : ''
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-900 dark:text-amber-300 tabular-nums">
                        <BookOpen className="w-3.5 h-3.5" />
                        আয়াত {toBengaliDigits(verse.numberInSurah)}
                        {isResumePoint ? ' · সর্বশেষ পঠিত' : ''}
                        {isRecallActive && isMemorized ? ' · মুখস্থ সম্পন্ন' : ''}
                      </span>

                      <div className="flex flex-wrap items-center gap-1.5">
                        {isRecallActive && onToggleRevealAyah && (
                          <button
                            type="button"
                            onClick={() => onToggleRevealAyah(verse.numberInSurah)}
                            className={`min-h-[32px] inline-flex items-center gap-1 px-2.5 rounded-lg text-[11px] font-semibold border transition-colors ${
                              isRevealed
                                ? 'bg-sky-50 dark:bg-sky-950/50 border-sky-300 dark:border-sky-800 text-sky-800 dark:text-sky-200'
                                : 'bg-amber-100 dark:bg-amber-950/60 border-amber-400 dark:border-amber-800 text-amber-900 dark:text-amber-200'
                            }`}
                          >
                            {isRevealed ? (
                              <>
                                <EyeOff className="w-3 h-3" />
                                <span>ঢাকুন</span>
                              </>
                            ) : (
                              <>
                                <Eye className="w-3 h-3" />
                                <span>দেখুন</span>
                              </>
                            )}
                          </button>
                        )}

                        {isRecallActive && onToggleMemorizedAyah && (
                          <button
                            type="button"
                            onClick={() => onToggleMemorizedAyah(verse.numberInSurah)}
                            className={`min-h-[32px] inline-flex items-center gap-1 px-2.5 rounded-lg text-[11px] font-semibold border transition-colors ${
                              isMemorized
                                ? 'bg-emerald-700 border-emerald-700 text-white'
                                : 'border-amber-500/35 dark:border-emerald-900/70 bg-white/75 dark:bg-[#0F1815] text-stone-700 dark:text-stone-200'
                            }`}
                          >
                            <Check className="w-3 h-3" />
                            <span>{isMemorized ? 'মুখস্থ ✓' : 'মুখস্থ'}</span>
                          </button>
                        )}

                        <button
                          type="button"
                          onClick={() => onPlayAyah(verse.numberInSurah)}
                          className={`min-h-[32px] inline-flex items-center gap-1 px-2.5 rounded-lg text-[11px] font-medium border transition-colors ${
                            isAyahPlaying
                              ? 'bg-emerald-700 border-emerald-700 text-white'
                              : 'border-amber-500/35 dark:border-emerald-900/70 bg-white/75 dark:bg-[#0F1815] text-stone-700 dark:text-stone-200 hover:bg-emerald-50 dark:hover:bg-emerald-950/40'
                          }`}
                        >
                          {isAyahPlaying && ayahAudioBuffering ? (
                            <Loader2 className="w-3 h-3 animate-spin" />
                          ) : isAyahPlaying ? (
                            <Pause className="w-3 h-3" />
                          ) : (
                            <Play className="w-3 h-3" />
                          )}
                          <span>{isAyahPlaying ? 'থামান' : 'অডিও'}</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => onToggleTafsir(verse.numberInSurah)}
                          className={`min-h-[32px] inline-flex items-center gap-1 px-2.5 rounded-lg text-[11px] font-medium border transition-colors ${
                            isTafsirOpen
                              ? 'bg-amber-100 dark:bg-amber-950/60 border-amber-400 dark:border-amber-800 text-amber-900 dark:text-amber-200'
                              : 'border-amber-500/35 dark:border-emerald-900/70 bg-white/75 dark:bg-[#0F1815] text-stone-700 dark:text-stone-200'
                          }`}
                        >
                          <BookText className="w-3 h-3" />
                          <span>তাফসির</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => onMarkStoppingPoint(verse.numberInSurah)}
                          className={`min-h-[32px] inline-flex items-center gap-1 px-2.5 rounded-lg text-[11px] font-medium border transition-colors ${
                            isResumePoint
                              ? 'bg-emerald-700 border-emerald-700 text-white'
                              : 'border-amber-500/35 dark:border-emerald-900/70 bg-white/75 dark:bg-[#0F1815] text-stone-700 dark:text-stone-200'
                          }`}
                        >
                          <BookmarkCheck className="w-3 h-3" />
                          <span>{isResumePoint ? 'থামলেন' : 'থামলাম'}</span>
                        </button>

                        {canShare && (
                          <button
                            type="button"
                            onClick={() => onShareAyah(verse)}
                            aria-label="শেয়ার করুন"
                            className="min-h-[32px] w-8 inline-flex items-center justify-center rounded-lg border border-amber-500/35 dark:border-emerald-900/70 bg-white/75 dark:bg-[#0F1815] text-stone-700 dark:text-stone-200"
                          >
                            <Share2 className="w-3 h-3" />
                          </button>
                        )}
                      </div>
                    </div>

                    {hideArabic ? (
                      <button
                        type="button"
                        onClick={() => onToggleRevealAyah?.(verse.numberInSurah)}
                        className="w-full rounded-xl border border-dashed border-amber-400/75 dark:border-amber-800 bg-amber-50/55 dark:bg-[#0F1815] p-4 flex flex-col items-center justify-center gap-1.5 text-center"
                      >
                        {bookFirstHint && (
                          <p
                            dir="rtl"
                            className={`${arabicFontClass} text-stone-800 dark:text-stone-100`}
                            style={{fontSize: `${Math.max(20, fontSize - 2)}px`}}
                          >
                            {bookFirstHint} ...
                          </p>
                        )}
                        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-900 dark:text-amber-200">
                          <Eye className="w-4 h-4" />
                          <span>আরবি আয়াত ঢাকা · ট্যাপ করে মিলিয়ে দেখুন</span>
                        </span>
                      </button>
                    ) : (
                      <p
                        dir="rtl"
                        className={`${arabicFontClass} text-right text-stone-900 dark:text-stone-100 leading-[2.3]`}
                        style={{fontSize: `${fontSize}px`}}
                      >
                        {renderArabicTokens(verse)}{' '}
                        <span className="inline-block text-[0.72em] text-amber-800 dark:text-amber-300 font-bold mx-1">
                          ﴿{toArabicDigits(verse.numberInSurah)}﴾
                        </span>
                      </p>
                    )}

                    {hideBookMeaning ? (
                      <button
                        type="button"
                        onClick={() => onToggleRevealAyah?.(verse.numberInSurah)}
                        className="w-full mt-2 rounded-xl border border-dashed border-stone-300 dark:border-emerald-900/70 bg-white/70 dark:bg-[#0F1815] px-4 py-2.5 flex items-center justify-center gap-1.5 text-xs font-semibold text-stone-600 dark:text-stone-300"
                      >
                        <Eye className="w-4 h-4" />
                        <span>অর্থ ও উচ্চারণ ঢাকা · ট্যাপ করে দেখুন</span>
                      </button>
                    ) : (
                      <>
                        {showTransliteration && verse.transliteration && (
                          <p className="text-xs sm:text-sm text-emerald-800 dark:text-emerald-300 leading-relaxed mt-2">
                            {verse.transliteration}
                          </p>
                        )}

                        <p className="text-sm sm:text-base text-stone-800 dark:text-stone-200 leading-relaxed mt-2">
                          {verse.bengali}
                        </p>
                      </>
                    )}

                    {renderTafsirDrawer(verse)}
                  </article>
                );
              })}
            </div>
          )}
        </div>
      </div>
    );
  }
);
