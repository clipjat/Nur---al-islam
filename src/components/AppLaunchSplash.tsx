import React, {useEffect, useMemo, useRef, useState} from 'react';
import {ArrowRight, Loader2} from 'lucide-react';
import {CityLocation, ComputedPrayerSchedule} from '../types/islamic';
import {
  HIJRI_OFFSET_UPDATED_EVENT,
  formatShortTimeBn,
  getHijriDateBn,
  loadHijriDayOffset,
} from '../utils/bengali';

interface AppLaunchSplashProps {
  city: CityLocation;
  schedule: ComputedPrayerSchedule;
  use24Hour: boolean;
  onEnter: () => void;
}

const MINIMUM_LOADING_MS = 1000;

export const AppLaunchSplash: React.FC<AppLaunchSplashProps> = React.memo(
  ({city, schedule, use24Hour, onEnter}) => {
    const [isMinimumTimeDone, setIsMinimumTimeDone] = useState(false);
    const [isAssetsReady, setIsAssetsReady] = useState(false);
    const [isEntering, setIsEntering] = useState(false);

    const [hijriOffset, setHijriOffset] = useState<number>(() => loadHijriDayOffset());

    const onEnterRef = useRef(onEnter);
    onEnterRef.current = onEnter;
    const enteredRef = useRef(false);

    useEffect(() => {
      const syncOffset = () => setHijriOffset(loadHijriDayOffset());
      window.addEventListener(HIJRI_OFFSET_UPDATED_EVENT, syncOffset);
      window.addEventListener('storage', syncOffset);
      return () => {
        window.removeEventListener(HIJRI_OFFSET_UPDATED_EVENT, syncOffset);
        window.removeEventListener('storage', syncOffset);
      };
    }, []);

    // Explicit minimum loading time + fonts/document readiness check to prevent white flash
    useEffect(() => {
      let active = true;

      const minTimer = window.setTimeout(() => {
        if (active) setIsMinimumTimeDone(true);
      }, MINIMUM_LOADING_MS);

      const markAssetsReady = () => {
        if (active) setIsAssetsReady(true);
      };

      const fontPromise =
        typeof document !== 'undefined' && document.fonts?.ready
          ? document.fonts.ready.catch(() => undefined)
          : Promise.resolve();

      const maxWaitTimer = window.setTimeout(markAssetsReady, 1600);
      void fontPromise.then(() => {
        if (active) {
          window.clearTimeout(maxWaitTimer);
          markAssetsReady();
        }
      });

      return () => {
        active = false;
        window.clearTimeout(minTimer);
        window.clearTimeout(maxWaitTimer);
      };
    }, []);

    const isSplashReady = isMinimumTimeDone && isAssetsReady;

    const handleEnterClick = () => {
      if (!isSplashReady || enteredRef.current) return;
      setIsEntering(true);
      window.setTimeout(() => {
        if (!enteredRef.current) {
          enteredRef.current = true;
          onEnterRef.current();
        }
      }, 180);
    };

    const hijriFormatted = useMemo(
      () => getHijriDateBn(new Date(), city.timeZone, hijriOffset).formatted,
      [city.timeZone, hijriOffset]
    );
    const nextPrayerTimeMs = schedule.nextPrayerTime.getTime();
    const nextTimeStr = useMemo(
      () => formatShortTimeBn(new Date(nextPrayerTimeMs), use24Hour, city.timeZone),
      [nextPrayerTimeMs, use24Hour, city.timeZone]
    );

    return (
      <div
        role="dialog"
        aria-modal="true"
        aria-label="স্বাগতম"
        className={`fixed inset-0 h-[100dvh] w-full z-[60] flex flex-col items-center justify-between px-6 py-10 bg-[#04241B] text-white overflow-hidden select-none transition-opacity duration-200 ${
          isEntering ? 'opacity-0 pointer-events-none' : 'opacity-100'
        }`}
        style={{
          background:
            'radial-gradient(circle at 50% 24%, #0B4F3D 0%, #053226 48%, #031E17 100%)',
        }}
      >
        {/* Subtle Islamic Geometric Star Lattice Pattern */}
        <svg
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 w-full h-full opacity-[0.07]"
        >
          <defs>
            <pattern
              id="noor-islamic-star-lattice"
              width="72"
              height="72"
              patternUnits="userSpaceOnUse"
            >
              <path
                d="M36 4 L44 28 L68 36 L44 44 L36 68 L28 44 L4 36 L28 28 Z"
                fill="none"
                stroke="#FDE68A"
                strokeWidth="1"
              />
              <rect
                x="18"
                y="18"
                width="36"
                height="36"
                fill="none"
                stroke="#A7F3D0"
                strokeWidth="0.7"
                transform="rotate(45 36 36)"
              />
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill="url(#noor-islamic-star-lattice)" />
        </svg>

        {/* Top Bismillah Calligraphy */}
        <div className="relative z-10 pt-2 text-center animate-noor-enter">
          <p className="font-arabic text-2xl sm:text-3xl text-amber-200/95 tracking-wide">
            بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ
          </p>
          <p className="text-[11px] sm:text-xs text-emerald-200/75 mt-1">
            পরম করুণাময় অসীম দয়ালু আল্লাহর নামে
          </p>
        </div>

        {/* Center Emblem & Brand */}
        <div className="relative z-10 flex flex-col items-center text-center max-w-md space-y-5 animate-noor-enter">
          <div className="relative p-2 rounded-3xl border border-amber-300/30 bg-white/5 shadow-2xl shadow-black/40">
            <div className="w-24 h-24 sm:w-28 sm:h-28 rounded-2xl overflow-hidden border border-amber-200/40 bg-[#064E3B] flex items-center justify-center">
              <img
                src="/pwa-192x192.png"
                alt="Nur - al islam"
                referrerPolicy="no-referrer"
                onLoad={() => setIsAssetsReady(true)}
                className="w-full h-full object-cover"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-white">
              Nur - al islam
            </h1>
            <p className="text-sm sm:text-base text-emerald-100/90 leading-relaxed">
              কুরআন, নামাজের সময়, দোয়া ও প্রতিদিনের আমলের শান্তিময় সঙ্গী
            </p>
          </div>

          {/* Clean Unboxed Opening Info Strip */}
          <div className="pt-2 border-t border-white/15 w-full space-y-1 text-xs sm:text-sm text-emerald-100/90 tabular-nums">
            <p className="text-amber-200/95 font-medium">{hijriFormatted}</p>
            <p className="text-emerald-200/85">
              {city.nameBn} · পরবর্তী ওয়াক্ত: {schedule.nextPrayerNameBn} ({nextTimeStr})
            </p>
          </div>
        </div>

        {/* Bottom Explicit Loading State -> Steady Enter CTA */}
        <div className="relative z-10 w-full max-w-xs flex flex-col items-center gap-3 pb-3">
          {!isSplashReady ? (
            <div
              role="status"
              aria-live="polite"
              className="min-h-[48px] inline-flex items-center justify-center gap-2.5 px-6 py-3 rounded-xl bg-white/10 border border-white/15 text-xs sm:text-sm font-medium text-emerald-100"
            >
              <Loader2 className="w-4 h-4 animate-spin text-amber-200" />
              <span>প্রস্তুত হচ্ছে...</span>
            </div>
          ) : (
            <button
              type="button"
              onClick={handleEnterClick}
              className="w-full sm:w-auto min-h-[48px] inline-flex items-center justify-center gap-2.5 px-8 py-3 rounded-xl bg-emerald-500 hover:bg-emerald-400 active:bg-emerald-600 text-[#031E17] text-sm sm:text-base font-bold shadow-lg shadow-black/30 transition-colors whitespace-nowrap cursor-pointer"
            >
              <span>প্রবেশ করুন</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          )}
          <p className="text-[11px] text-emerald-200/70 text-center">
            {isSplashReady
              ? 'অ্যাপে প্রবেশ করতে উপরের বাটনে চাপ দিন'
              : 'নামাজের সময় ও দ্বীনি তথ্য লোড হচ্ছে'}
          </p>
        </div>
      </div>
    );
  }
);

AppLaunchSplash.displayName = 'AppLaunchSplash';
