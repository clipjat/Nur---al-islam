import React, {useEffect, useRef, useState} from 'react';
import {ArrowRight, BookOpenText, Check, Copy, RefreshCw, Share2} from 'lucide-react';
import {AnimatePresence, motion, useReducedMotion} from 'motion/react';
import sahihHadithsRaw from '../data/sahihHadiths.json';
import {AppTab, ShareCardPayload} from '../types/islamic';

export interface SahihHadithEntry {
  id: string;
  category: string;
  collection: string;
  grade: string;
  narrator: string;
  arabic: string;
  transliteration?: string;
  bangla: string;
  reference: string;
  lessonBn: string;
}

const SAHIH_HADITHS = sahihHadithsRaw as SahihHadithEntry[];

function pickRandomHadithIndex(length: number, excludeIndex?: number): number {
  if (length <= 1) return 0;
  let next = Math.floor(Math.random() * length);
  if (excludeIndex !== undefined && next === excludeIndex) {
    next = (excludeIndex + 1 + Math.floor(Math.random() * (length - 1))) % length;
  }
  return next;
}

interface DailyHadithCardProps {
  onNavigate?: (tab: AppTab) => void;
  onShareCard?: (payload: ShareCardPayload) => void;
}

export const DailyHadithCard: React.FC<DailyHadithCardProps> = ({
  onNavigate,
  onShareCard,
}) => {
  const prefersReducedMotion = useReducedMotion();
  const [hadithIndex, setHadithIndex] = useState<number>(() =>
    pickRandomHadithIndex(SAHIH_HADITHS.length)
  );
  const [refreshCount, setRefreshCount] = useState(0);
  const [cardSpringKick, setCardSpringKick] = useState(false);
  const [copied, setCopied] = useState(false);
  const kickTimerRef = useRef<number | null>(null);
  const copyTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (kickTimerRef.current !== null) window.clearTimeout(kickTimerRef.current);
      if (copyTimerRef.current !== null) window.clearTimeout(copyTimerRef.current);
    };
  }, []);

  const currentHadith = SAHIH_HADITHS[hadithIndex] ?? SAHIH_HADITHS[0];
  if (!currentHadith) return null;

  const handleRefresh = () => {
    setHadithIndex((prev) => pickRandomHadithIndex(SAHIH_HADITHS.length, prev));
    setRefreshCount((prev) => prev + 1);
    setCopied(false);

    if (!prefersReducedMotion) {
      setCardSpringKick(true);
      if (kickTimerRef.current !== null) window.clearTimeout(kickTimerRef.current);
      kickTimerRef.current = window.setTimeout(() => {
        setCardSpringKick(false);
      }, 95);
    }
  };

  const handleCopy = async () => {
    const pronLine = currentHadith.transliteration
      ? `\n\nউচ্চারণ: ${currentHadith.transliteration}`
      : '';
    const formatted = `${currentHadith.arabic}${pronLine}\n\n“${currentHadith.bangla}”\n— ${currentHadith.narrator}\n(${currentHadith.reference} · ${currentHadith.grade})`;
    try {
      await navigator.clipboard.writeText(formatted);
      setCopied(true);
      if (copyTimerRef.current !== null) window.clearTimeout(copyTimerRef.current);
      copyTimerRef.current = window.setTimeout(() => {
        setCopied(false);
      }, 1800);
    } catch {
      // Clipboard unavailable in restricted context
    }
  };

  return (
    <motion.section
      aria-label="আজকের সহীহ হাদীস"
      initial={prefersReducedMotion ? false : {opacity: 0, y: 16, scale: 0.97}}
      animate={
        prefersReducedMotion
          ? {opacity: 1}
          : {
              opacity: 1,
              y: cardSpringKick ? 2 : 0,
              scale: cardSpringKick ? 0.988 : 1,
            }
      }
      transition={
        prefersReducedMotion
          ? {duration: 0}
          : {
              opacity: {duration: 0.36, ease: [0.16, 1, 0.3, 1]},
              y: {type: 'spring', stiffness: 360, damping: 24, mass: 0.85},
              scale: {type: 'spring', stiffness: 360, damping: 22, mass: 0.85},
            }
      }
      className="rounded-2xl border border-amber-200/60 dark:border-amber-900/40 bg-gradient-to-br from-[#FFFDF7] to-white dark:from-[#151D19] dark:to-[#111A17] shadow-[0_2px_14px_-4px_rgba(180,120,20,0.08)] dark:shadow-[0_4px_20px_-6px_rgba(0,0,0,0.45)] p-5 sm:p-6 space-y-4 will-change-transform"
    >
      {/* Top Bar: Clean Unboxed Metadata & Action Buttons */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-start gap-2.5 min-w-0">
          <span className="w-9 h-9 rounded-xl bg-amber-50 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300 flex items-center justify-center shrink-0">
            <BookOpenText className="w-4 h-4" />
          </span>
          <div className="min-w-0">
            <h2 className="text-sm sm:text-base font-bold text-stone-900 dark:text-stone-100">
              আজকের সহীহ হাদীস
            </h2>
            <p className="text-xs text-amber-800/90 dark:text-amber-300/90 font-medium truncate">
              {currentHadith.category} · {currentHadith.grade}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <motion.button
            type="button"
            onClick={handleRefresh}
            whileTap={prefersReducedMotion ? undefined : {scale: 0.95}}
            transition={{type: 'spring', stiffness: 450, damping: 24}}
            aria-label="নতুন সহীহ হাদীস দেখুন"
            className="min-h-[40px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 dark:bg-amber-500/90 dark:hover:bg-amber-500 text-white text-xs font-semibold transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500/70"
          >
            <motion.span
              aria-hidden="true"
              animate={prefersReducedMotion ? undefined : {rotate: refreshCount * 360}}
              transition={{type: 'spring', stiffness: 280, damping: 20}}
              className="inline-flex"
            >
              <RefreshCw className="w-3.5 h-3.5" />
            </motion.span>
            <span>নতুন হাদীস</span>
          </motion.button>

          <button
            type="button"
            onClick={() => void handleCopy()}
            aria-label="হাদীস কপি করুন"
            className="min-h-[40px] inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-amber-200/80 dark:border-amber-800/50 bg-white/90 dark:bg-[#111A17] text-stone-700 dark:text-stone-200 hover:bg-amber-50/70 dark:hover:bg-emerald-950/50 text-xs font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500/60"
          >
            {copied ? (
              <Check className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
            ) : (
              <Copy className="w-3.5 h-3.5 text-amber-700 dark:text-amber-300" />
            )}
            <span>{copied ? 'কপি হয়েছে' : 'কপি'}</span>
          </button>

          {onShareCard && (
            <button
              type="button"
              onClick={() =>
                onShareCard({
                  badge: 'আজকের সহীহ হাদীস',
                  arabic: currentHadith.arabic,
                  bangla: currentHadith.bangla,
                  reference: `${currentHadith.reference} · ${currentHadith.narrator}`,
                })
              }
              className="min-h-[40px] inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-amber-200/80 dark:border-amber-800/50 bg-white/90 dark:bg-[#111A17] text-stone-700 dark:text-stone-200 hover:bg-amber-50/70 dark:hover:bg-emerald-950/50 text-xs font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500/60"
            >
              <Share2 className="w-3.5 h-3.5 text-amber-700 dark:text-amber-300" />
              <span>ছবি শেয়ার</span>
            </button>
          )}
        </div>
      </div>

      {/* Animated Hadith Content */}
      <AnimatePresence mode="wait" initial={false}>
        <motion.div
          key={`${currentHadith.id}-${refreshCount}`}
          initial={prefersReducedMotion ? false : {opacity: 0, y: 10, scale: 0.985}}
          animate={{opacity: 1, y: 0, scale: 1}}
          exit={prefersReducedMotion ? undefined : {opacity: 0, y: -6, scale: 0.985}}
          transition={
            prefersReducedMotion
              ? {duration: 0}
              : {
                  opacity: {duration: 0.22, ease: [0.16, 1, 0.3, 1]},
                  y: {type: 'spring', stiffness: 380, damping: 26},
                  scale: {type: 'spring', stiffness: 380, damping: 26},
                }
          }
          className="space-y-4"
        >
          <div className="space-y-3">
            <p
              dir="rtl"
              lang="ar"
              className="font-arabic text-xl sm:text-2xl leading-[1.9] text-emerald-950 dark:text-amber-200 text-right"
            >
              {currentHadith.arabic}
            </p>

            {currentHadith.transliteration && (
              <p className="text-xs sm:text-sm text-emerald-900/90 dark:text-emerald-200/90 leading-relaxed bg-emerald-50/60 dark:bg-emerald-950/35 border-l-2 border-emerald-500/60 dark:border-emerald-500/50 pl-3 py-1.5 rounded-r-lg">
                <span className="font-semibold text-emerald-800 dark:text-emerald-300">উচ্চারণ: </span>
                {currentHadith.transliteration}
              </p>
            )}

            <p className="text-sm sm:text-base text-stone-800 dark:text-stone-100 leading-relaxed font-medium">
              “{currentHadith.bangla}”
            </p>

            {currentHadith.lessonBn && (
              <p className="text-xs sm:text-sm text-stone-600 dark:text-stone-300 leading-relaxed">
                <span className="font-semibold text-emerald-800 dark:text-emerald-300">শিক্ষা: </span>
                {currentHadith.lessonBn}
              </p>
            )}
          </div>

          {/* Bottom Metadata & Navigation */}
          <div className="pt-3 border-t border-amber-200/50 dark:border-amber-900/35 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-stone-500 dark:text-stone-400">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
              <span>বর্ণনাকারী: {currentHadith.narrator}</span>
              <span aria-hidden="true">·</span>
              <span className="text-amber-800 dark:text-amber-300 font-medium">
                {currentHadith.reference}
              </span>
            </div>

            {onNavigate && (
              <button
                type="button"
                onClick={() => onNavigate('quizhadith')}
                className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 dark:text-emerald-300 hover:underline self-start sm:self-auto whitespace-nowrap shrink-0"
              >
                <span>সকল হাদীস পড়ুন</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </motion.div>
      </AnimatePresence>
    </motion.section>
  );
};
