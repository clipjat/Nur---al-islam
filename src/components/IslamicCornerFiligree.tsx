import React from 'react';

interface IslamicCornerFiligreeProps {
  tone?: 'gold' | 'emerald';
  className?: string;
}

/**
 * Subtle geometric Islamic corner filigree (pure inline SVG, pointer-events-none).
 * Enhances cards and Mushaf frames without blocking taps or hurting readability.
 */
export const IslamicCornerFiligree: React.FC<IslamicCornerFiligreeProps> = ({
  tone = 'gold',
  className = '',
}) => {
  const strokeClass =
    tone === 'gold'
      ? 'text-amber-500/35 dark:text-amber-300/25'
      : 'text-emerald-600/25 dark:text-emerald-400/20';

  const cornerSvg = (
    <svg
      viewBox="0 0 44 44"
      fill="none"
      aria-hidden="true"
      className="w-8 h-8 sm:w-10 sm:h-10"
    >
      <path
        d="M2 2 H28 M2 2 V28"
        stroke="currentColor"
        strokeWidth="1.25"
        strokeLinecap="round"
      />
      <path
        d="M2 14 L14 2 M2 22 C8 22 22 8 22 2"
        stroke="currentColor"
        strokeWidth="0.9"
        strokeLinecap="round"
        opacity="0.7"
      />
      <path
        d="M8 8 L13 10 L10 13 Z"
        fill="currentColor"
        opacity="0.45"
      />
    </svg>
  );

  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none absolute inset-0 overflow-hidden rounded-[inherit] ${strokeClass} ${className}`}
    >
      <span className="absolute top-1.5 left-1.5">{cornerSvg}</span>
      <span className="absolute top-1.5 right-1.5 scale-x-[-1]">{cornerSvg}</span>
      <span className="hidden sm:block absolute bottom-1.5 left-1.5 scale-y-[-1]">
        {cornerSvg}
      </span>
      <span className="hidden sm:block absolute bottom-1.5 right-1.5 scale-[-1]">
        {cornerSvg}
      </span>
    </div>
  );
};
