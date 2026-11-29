import React, {useEffect, useState} from 'react';
import {
  BookOpen,
  CheckCircle2,
  HandHeart,
  HeartHandshake,
  ShieldCheck,
  Sparkles,
  Video,
} from 'lucide-react';
import {AppTab} from '../types/islamic';
import {toBengaliDigits} from '../utils/bengali';
import {
  AdFreeSupportStats,
  getActiveAdsConfig,
  getAdFreeRemainingSeconds,
  getAdFreeSupportStats,
  isNativeAdMobAvailable,
  subscribeToAdsConfig,
  triggerRewardedAd,
} from '../services/adMobService';

interface AdFreeSupportCardProps {
  variant: 'compact' | 'full';
  onNavigate?: (tab: AppTab) => void;
}

function formatTimerBn(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${toBengaliDigits(String(mins).padStart(2, '0'))}:${toBengaliDigits(String(secs).padStart(2, '0'))}`;
}

function getSupporterTitleBn(count: number): string {
  if (count >= 20) return 'বিশেষ সহযোগী';
  if (count >= 7) return 'নিয়মিত শুভাকাঙ্ক্ষী';
  if (count >= 1) return 'অ্যাপ সাপোর্টার';
  return 'নতুন পাঠক';
}

export const AdFreeSupportCard: React.FC<AdFreeSupportCardProps> = ({
  variant,
  onNavigate,
}) => {
  const [adsEnabled, setAdsEnabled] = useState<boolean>(() => getActiveAdsConfig().enabled);
  const [remainingSeconds, setRemainingSeconds] = useState<number>(() =>
    getAdFreeRemainingSeconds()
  );
  const [stats, setStats] = useState<AdFreeSupportStats>(() => getAdFreeSupportStats());
  const [loading, setLoading] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [statusError, setStatusError] = useState(false);

  const nativeAdMob = isNativeAdMobAvailable();

  useEffect(() => {
    const syncAll = () => {
      setAdsEnabled(getActiveAdsConfig().enabled);
      setRemainingSeconds(getAdFreeRemainingSeconds());
      setStats(getAdFreeSupportStats());
    };
    syncAll();
    const unsub = subscribeToAdsConfig(syncAll);
    const interval = window.setInterval(() => {
      setRemainingSeconds(getAdFreeRemainingSeconds());
    }, 1000);
    return () => {
      unsub();
      window.clearInterval(interval);
    };
  }, []);

  if (!adsEnabled) {
    return null;
  }

  const isAdFree = remainingSeconds > 0;
  const remainingMinutes = isAdFree ? Math.ceil(remainingSeconds / 60) : 0;
  const progressPct = isAdFree
    ? Math.min(100, Math.max(4, Math.round((remainingSeconds / (15 * 60)) * 100)))
    : 0;
  const supporterTitle = getSupporterTitleBn(stats.supportCount);

  const handleActivateSupport = async (minutes = 15) => {
    setLoading(true);
    setStatusMessage(null);
    setStatusError(false);
    const res = await triggerRewardedAd(minutes);
    setLoading(false);
    setRemainingSeconds(getAdFreeRemainingSeconds());
    setStats(getAdFreeSupportStats());
    setStatusMessage(res.message);
    setStatusError(!res.ok);
  };

  if (variant === 'compact') {
    return (
      <section
        aria-label="অ্যাড-ফ্রি রিডিং ও অ্যাপ সাপোর্ট"
        className={`rounded-2xl border p-4 sm:px-5 sm:py-4 transition-colors ${
          isAdFree
            ? 'border-emerald-300/90 dark:border-emerald-800 bg-emerald-50/80 dark:bg-emerald-950/40'
            : 'border-stone-200/90 dark:border-emerald-950/70 bg-white dark:bg-[#121C19]'
        }`}
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start sm:items-center gap-3 min-w-0">
            <span
              className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                isAdFree
                  ? 'bg-emerald-700 text-white'
                  : 'bg-amber-50 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300'
              }`}
            >
              {isAdFree ? (
                <ShieldCheck className="w-5 h-5" />
              ) : (
                <HeartHandshake className="w-5 h-5" />
              )}
            </span>
            <div className="min-w-0 space-y-0.5">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-sm font-bold text-stone-900 dark:text-stone-100">
                  অ্যাড-ফ্রি রিডিং ও অ্যাপ সাপোর্ট
                </h2>
                <span className="text-xs text-stone-500 dark:text-stone-400 tabular-nums">
                  · {supporterTitle}
                </span>
              </div>
              <p className="text-xs text-stone-600 dark:text-stone-300 tabular-nums">
                {isAdFree
                  ? `বিরতিহীন মোড সক্রিয় — বাকি ${formatTimerBn(remainingSeconds)} (${toBengaliDigits(remainingMinutes)} মি.)`
                  : nativeAdMob
                    ? '১টি ছোট ভিডিও বিজ্ঞাপন দেখে ১৫ মিনিটের জন্য সম্পূর্ণ অ্যাড-ফ্রি মোড চালু করুন।'
                    : 'অ্যাপ সাপোর্ট চালু করে ১৫ মিনিটের জন্য বিজ্ঞাপন-মুক্ত শান্তিপূর্ণ পাঠ উপভোগ করুন।'}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {isAdFree && onNavigate && (
              <button
                type="button"
                onClick={() => onNavigate('quran')}
                className="min-h-[40px] inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-emerald-300 dark:border-emerald-800 bg-white dark:bg-[#0F1815] text-emerald-800 dark:text-emerald-300 text-xs font-semibold hover:bg-emerald-50 dark:hover:bg-emerald-950/60 transition-colors whitespace-nowrap"
              >
                <BookOpen className="w-3.5 h-3.5" />
                <span>কুরআন পড়ুন</span>
              </button>
            )}
            <button
              type="button"
              disabled={loading}
              onClick={() => void handleActivateSupport(15)}
              className="min-h-[40px] inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 dark:bg-emerald-600 dark:hover:bg-emerald-500 text-white text-xs font-semibold disabled:opacity-60 whitespace-nowrap transition-colors"
            >
              <Video className="w-3.5 h-3.5" />
              <span>
                {loading
                  ? 'প্রস্তুত হচ্ছে...'
                  : isAdFree
                    ? '+১৫ মি. বাড়ান'
                    : nativeAdMob
                      ? 'ভিডিও দেখে চালু করুন'
                      : 'অ্যাড-ফ্রি চালু করুন'}
              </span>
            </button>
          </div>
        </div>

        {statusMessage && (
          <p
            className={`mt-2.5 text-xs font-medium ${
              statusError
                ? 'text-rose-700 dark:text-rose-400'
                : 'text-emerald-700 dark:text-emerald-400'
            }`}
          >
            {statusMessage}
          </p>
        )}
      </section>
    );
  }

  return (
    <section
      aria-label="অ্যাড-ফ্রি রিডিং ও অ্যাপ সাপোর্ট বিস্তারিত"
      className="rounded-2xl border border-emerald-200/90 dark:border-emerald-900/70 bg-gradient-to-br from-emerald-50/90 via-white to-amber-50/50 dark:from-emerald-950/45 dark:via-[#121C19] dark:to-[#121C19] p-5 sm:p-6 space-y-4"
    >
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-1.5 min-w-0">
          <div className="flex flex-wrap items-center gap-2 text-xs text-emerald-800 dark:text-emerald-300 font-semibold">
            <HeartHandshake className="w-4 h-4 shrink-0" />
            <span>অ্যাড-ফ্রি রিডিং ও অ্যাপ সাপোর্ট</span>
            <span aria-hidden="true" className="text-stone-400">·</span>
            <span className="font-medium text-stone-600 dark:text-stone-300 tabular-nums">
              {supporterTitle} ({toBengaliDigits(stats.supportCount)} বার সাপোর্ট)
            </span>
          </div>

          <h2 className="text-lg sm:text-xl font-bold text-stone-900 dark:text-stone-50">
            {isAdFree
              ? `বিরতিহীন পাঠ মোড চালু আছে — বাকি ${formatTimerBn(remainingSeconds)}`
              : 'বিজ্ঞাপন ছাড়াই কুরআন ও দোয়া পড়ুন এবং অ্যাপকে সাপোর্ট করুন'}
          </h2>

          <p className="text-xs sm:text-sm text-stone-600 dark:text-stone-300 leading-relaxed max-w-2xl">
            {nativeAdMob
              ? 'একটি সংক্ষিপ্ত রিওয়ার্ডেড ভিডিও বিজ্ঞাপন দেখলে পরবর্তী ১৫ মিনিট ব্যানার, ইন্টারস্টিশিয়াল ও অ্যাপ ওপেন বিজ্ঞাপন বন্ধ থাকবে। একাধিকবার দেখে সর্বোচ্চ ১২০ মিনিট পর্যন্ত সময় বাড়ানো যাবে।'
              : 'অ্যাড-ফ্রি মোড চালু করলে পরবর্তী ১৫ মিনিট সকল ব্যানার ও পপআপ বিজ্ঞাপন বন্ধ থাকবে এবং আপনি পূর্ণ মনোযোগে তিলাওয়াত ও দোয়া পড়তে পারবেন।'}
          </p>
        </div>

        <div className="flex flex-col sm:flex-row lg:flex-col gap-2 shrink-0">
          <button
            type="button"
            disabled={loading}
            onClick={() => void handleActivateSupport(15)}
            className="min-h-[44px] inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 dark:bg-emerald-600 dark:hover:bg-emerald-500 text-white text-xs sm:text-sm font-semibold disabled:opacity-60 whitespace-nowrap transition-colors shadow-sm"
          >
            <Video className="w-4 h-4" />
            <span>
              {loading
                ? 'লোড হচ্ছে...'
                : isAdFree
                  ? 'আরও +১৫ মিনিট বাড়ান'
                  : nativeAdMob
                    ? 'ভিডিও বিজ্ঞাপন দেখুন (১৫ মি.)'
                    : '১৫ মিনিট অ্যাড-ফ্রি চালু করুন'}
            </span>
          </button>

          {isAdFree && onNavigate && (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => onNavigate('quran')}
                className="flex-1 min-h-[40px] inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl border border-emerald-300 dark:border-emerald-800 bg-white dark:bg-[#0F1815] text-emerald-800 dark:text-emerald-300 text-xs font-semibold hover:bg-emerald-50 dark:hover:bg-emerald-950/60 transition-colors whitespace-nowrap"
              >
                <BookOpen className="w-3.5 h-3.5" />
                <span>কুরআন</span>
              </button>
              <button
                type="button"
                onClick={() => onNavigate('duas')}
                className="flex-1 min-h-[40px] inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl border border-emerald-300 dark:border-emerald-800 bg-white dark:bg-[#0F1815] text-emerald-800 dark:text-emerald-300 text-xs font-semibold hover:bg-emerald-50 dark:hover:bg-emerald-950/60 transition-colors whitespace-nowrap"
              >
                <HandHeart className="w-3.5 h-3.5" />
                <span>দোয়া</span>
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Live Countdown Bar when Active */}
      {isAdFree && (
        <div className="space-y-1.5 pt-1">
          <div className="flex items-center justify-between text-xs text-emerald-800 dark:text-emerald-300 font-medium tabular-nums">
            <span>সক্রিয় অ্যাড-ফ্রি সময়</span>
            <span>
              {formatTimerBn(remainingSeconds)} ({toBengaliDigits(remainingMinutes)} মিনিট)
            </span>
          </div>
          <div className="h-2 w-full rounded-full bg-emerald-100 dark:bg-emerald-950 overflow-hidden">
            <div
              className="h-full rounded-full bg-emerald-600 dark:bg-emerald-400 transition-all duration-500"
              style={{width: `${progressPct}%`}}
            />
          </div>
        </div>
      )}

      {/* Benefits & Stats Strip */}
      <div className="pt-3 border-t border-emerald-200/70 dark:border-emerald-900/50 grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
        <div className="flex items-center gap-2 text-stone-700 dark:text-stone-300">
          <CheckCircle2 className="w-4 h-4 text-emerald-700 dark:text-emerald-400 shrink-0" />
          <span>সব ব্যানার ও ফুল-স্ক্রিন অ্যাড বন্ধ</span>
        </div>
        <div className="flex items-center gap-2 text-stone-700 dark:text-stone-300">
          <Sparkles className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />
          <span>কুরআন ও দোয়ায় মনোযোগী পরিবেশ</span>
        </div>
        <div className="flex items-center gap-2 text-stone-700 dark:text-stone-300 tabular-nums">
          <ShieldCheck className="w-4 h-4 text-emerald-700 dark:text-emerald-400 shrink-0" />
          <span>
            মোট অ্যাড-ফ্রি: {toBengaliDigits(stats.totalMinutesEarned)} মি. ({toBengaliDigits(stats.supportCount)} বার)
          </span>
        </div>
      </div>

      {statusMessage && (
        <p
          className={`text-xs font-medium ${
            statusError
              ? 'text-rose-700 dark:text-rose-400'
              : 'text-emerald-700 dark:text-emerald-400'
          }`}
        >
          {statusMessage}
        </p>
      )}
    </section>
  );
};
