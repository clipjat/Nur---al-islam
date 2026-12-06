import {useEffect, useState} from 'react';

/**
 * Local live clock hook for views that show 1-second prayer/Ramadan countdowns.
 * Ticks only while the consuming component is mounted and the document is visible.
 */
export function useLiveNow(intervalMs = 1000): Date {
  const [liveNow, setLiveNow] = useState<Date>(() => new Date());

  useEffect(() => {
    const tick = () => {
      if (typeof document !== 'undefined' && document.hidden) return;
      setLiveNow(new Date());
    };

    const timer = window.setInterval(tick, intervalMs);
    const onVisibility = () => {
      if (!document.hidden) {
        setLiveNow(new Date());
      }
    };
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [intervalMs]);

  return liveNow;
}
