import React from 'react';
import {ArrowDown, ArrowUp, LocateFixed, Volume2} from 'lucide-react';

interface FloatingScrollAudioControlsProps {
  onScrollTop: () => void;
  onJumpToActive: () => void;
  onScrollBottom: () => void;
  topLabel: string;
  activeLabel: string;
  bottomLabel: string;
  isAudioActive: boolean;
  activeBadgeText?: string | null;
  highlightReturn?: boolean;
}

export const FloatingScrollAudioControls: React.FC<FloatingScrollAudioControlsProps> = ({
  onScrollTop,
  onJumpToActive,
  onScrollBottom,
  topLabel,
  activeLabel,
  bottomLabel,
  isAudioActive,
  activeBadgeText,
  highlightReturn = false,
}) => {
  return (
    <div
      role="group"
      aria-label="দ্রুত স্ক্রল ও চলমান অডিও কন্ট্রোল"
      className="fixed right-2.5 sm:right-5 bottom-[126px] lg:bottom-8 z-30 flex flex-col items-center gap-1 p-1 rounded-2xl border border-stone-200/90 dark:border-emerald-800/80 bg-white/95 dark:bg-[#121C19]/95 lg:backdrop-blur-md shadow-lg"
    >
      <button
        type="button"
        onClick={onScrollTop}
        aria-label={topLabel}
        title={topLabel}
        className="w-11 h-11 rounded-xl flex items-center justify-center text-stone-700 dark:text-stone-200 hover:bg-stone-100 dark:hover:bg-emerald-950/60 active:scale-95 transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600"
      >
        <ArrowUp className="w-4 h-4" />
      </button>

      <button
        type="button"
        onClick={onJumpToActive}
        aria-label={activeLabel}
        title={activeLabel}
        className={`w-11 h-11 rounded-xl flex flex-col items-center justify-center active:scale-95 transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 ${
          isAudioActive
            ? `bg-emerald-700 hover:bg-emerald-800 dark:bg-emerald-600 dark:hover:bg-emerald-500 text-white shadow-sm ${
                highlightReturn ? 'ring-2 ring-emerald-400/80 dark:ring-emerald-300/80' : ''
              }`
            : 'text-emerald-700 dark:text-emerald-300 hover:bg-emerald-50 dark:hover:bg-emerald-950/60'
        }`}
      >
        {isAudioActive ? (
          <>
            <Volume2 className="w-4 h-4 shrink-0" />
            {activeBadgeText ? (
              <span className="text-[10px] font-bold leading-none tabular-nums mt-0.5">
                {activeBadgeText}
              </span>
            ) : null}
          </>
        ) : (
          <LocateFixed className="w-4 h-4 shrink-0" />
        )}
      </button>

      <button
        type="button"
        onClick={onScrollBottom}
        aria-label={bottomLabel}
        title={bottomLabel}
        className="w-11 h-11 rounded-xl flex items-center justify-center text-stone-700 dark:text-stone-200 hover:bg-stone-100 dark:hover:bg-emerald-950/60 active:scale-95 transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600"
      >
        <ArrowDown className="w-4 h-4" />
      </button>
    </div>
  );
};
