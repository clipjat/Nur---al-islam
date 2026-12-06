import React from 'react';
import {formatCountdownBn} from '../utils/bengali';
import {useLiveNow} from '../utils/useLiveNow';

interface LiveCountdownTextProps {
  targetTimeMs: number;
  prefix?: string;
  passedText?: string;
  className?: string;
}

export const LiveCountdownText: React.FC<LiveCountdownTextProps> = ({
  targetTimeMs,
  prefix = '',
  passedText,
  className,
}) => {
  const liveNow = useLiveNow(1000);
  const remainingMs = targetTimeMs - liveNow.getTime();

  if (passedText !== undefined && remainingMs <= 0) {
    return <span className={className}>{passedText}</span>;
  }

  return (
    <span className={className}>
      {prefix}
      {formatCountdownBn(Math.max(0, remainingMs))}
    </span>
  );
};
