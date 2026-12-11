import React, {useEffect, useState} from 'react';
import {Download, Smartphone, WifiOff, X} from 'lucide-react';
import {useOnlineStatus, usePWAInstall} from '../hooks/usePWAInstall';
import {setNativeBannerSuppressedForModal} from '../services/adMobService';

interface PWAInstallButtonProps {
  compact?: boolean;
  onAction?: () => void;
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({
  compact = false,
  onAction,
}) => {
  const {isInstallable, isInstalled, isIOS, install} = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

  useEffect(() => {
    if (!showGuide) return;
    void setNativeBannerSuppressedForModal(true);
    return () => {
      void setNativeBannerSuppressedForModal(false);
    };
  }, [showGuide]);

  if (isInstalled) {
    return null;
  }

  const handleClick = async () => {
    if (isInstallable) {
      const ok = await install();
      if (ok) {
        onAction?.();
      }
      return;
    }
    setShowGuide(true);
  };

  return (
    <>
      <button
        type="button"
        onClick={() => void handleClick()}
        className={
          compact
            ? 'w-full min-h-[38px] inline-flex items-center justify-center gap-2 px-3 py-2 rounded-xl border border-emerald-200 dark:border-emerald-800/80 bg-emerald-50/80 dark:bg-emerald-950/50 text-emerald-800 dark:text-emerald-200 text-xs font-semibold hover:bg-emerald-100 dark:hover:bg-emerald-900/50 transition-colors whitespace-nowrap'
            : 'w-full min-h-[46px] inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border border-emerald-200 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-200 text-sm font-semibold hover:bg-emerald-100 dark:hover:bg-emerald-900/60 transition-colors whitespace-nowrap'
        }
      >
        <Download className="w-4 h-4 shrink-0" />
        <span>ফোনে অ্যাপ ইনস্টল করুন</span>
      </button>

      {showGuide && (
        <div
          className="fixed inset-0 z-[60] flex items-center justify-center bg-black/55 backdrop-blur-sm p-4"
          role="dialog"
          aria-modal="true"
          aria-label="ফোনে অ্যাপ ইনস্টল নির্দেশনা"
          onClick={() => setShowGuide(false)}
        >
          <div
            className="w-full max-w-sm rounded-3xl border border-stone-200 dark:border-emerald-900 bg-white dark:bg-[#121C19] p-5 shadow-2xl space-y-4 text-stone-900 dark:text-stone-100"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Smartphone className="w-5 h-5 text-emerald-700 dark:text-emerald-400" />
                <h3 className="text-base font-bold">ফোনে অ্যাপ ইনস্টল করুন</h3>
              </div>
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                className="p-1.5 rounded-lg text-stone-400 hover:bg-stone-100 dark:hover:bg-emerald-950/50"
                aria-label="বন্ধ করুন"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {isIOS ? (
              <ol className="space-y-2 text-xs sm:text-sm text-stone-600 dark:text-stone-300 leading-relaxed list-decimal list-inside">
                <li>
                  Safari ব্রাউজারের নিচে থাকা <strong>Share</strong> বাটনে ট্যাপ করুন।
                </li>
                <li>
                  নিচে স্ক্রল করে <strong>Add to Home Screen</strong> নির্বাচন করুন।
                </li>
                <li>
                  উপরের <strong>Add</strong> চাপলেই ফোনের হোম স্ক্রিনে অ্যাপ ইনস্টল হবে।
                </li>
              </ol>
            ) : (
              <ol className="space-y-2 text-xs sm:text-sm text-stone-600 dark:text-stone-300 leading-relaxed list-decimal list-inside">
                <li>
                  প্রিভিউ ফ্রেমের বাইরে সরাসরি <strong>Shared App URL</strong> লিংকটি ফোনের{' '}
                  <strong>Chrome</strong> ব্রাউজারে খুলুন।
                </li>
                <li>
                  Chrome-এর উপরে ডানদিকের <strong>⋮ (মেনু)</strong> আইকনে ট্যাপ করুন।
                </li>
                <li>
                  <strong>Install app</strong> অথবা <strong>Add to Home screen</strong> চাপলেই অ্যাপ হিসেবে ফোনে ইনস্টল হয়ে যাবে।
                </li>
              </ol>
            )}

            <button
              type="button"
              onClick={() => setShowGuide(false)}
              className="w-full min-h-[42px] rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-sm font-semibold transition-colors"
            >
              বুঝেছি
            </button>
          </div>
        </div>
      )}
    </>
  );
};

export const OfflineIndicator: React.FC = () => {
  const isOnline = useOnlineStatus();

  if (isOnline) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-16 lg:bottom-4 left-4 right-4 sm:right-auto z-50 inline-flex items-center gap-2 rounded-xl bg-amber-600 px-3.5 py-2 text-xs font-medium text-white shadow-lg"
    >
      <WifiOff className="w-4 h-4 shrink-0" />
      <span>অফলাইন মোড — সংরক্ষিত কুরআন, দোয়া ও নামাজের সময় চালু আছে</span>
    </div>
  );
};
