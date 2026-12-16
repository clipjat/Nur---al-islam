import React, {useCallback, useEffect, useState} from 'react';
import {
  AlertTriangle,
  BatteryCharging,
  BellRing,
  CheckCircle2,
  Clock,
  RefreshCw,
} from 'lucide-react';
import {registerNativeAppStateListener} from '../utils/appBackHandler';
import {requestDailyReminderPermission} from '../utils/dailyAmalReminder';
import {
  AlarmReliabilityStatus,
  AlarmSettingsTarget,
  NOOR_ALARM_STATUS_UPDATED_EVENT,
  getNativeAlarmReliabilityStatus,
  openNativeAlarmSystemSettings,
  triggerNativeAlarmResync,
} from '../utils/nativePrayerWidget';

interface NativeAlarmReliabilityGuideProps {
  compact?: boolean;
}

export const NativeAlarmReliabilityGuide: React.FC<NativeAlarmReliabilityGuideProps> = ({
  compact = false,
}) => {
  const [status, setStatus] = useState<AlarmReliabilityStatus | null>(null);
  const [isRefreshing, setIsRefreshing] = useState(false);

  const refreshStatus = useCallback(async () => {
    const next = await getNativeAlarmReliabilityStatus();
    setStatus(next);
  }, []);

  useEffect(() => {
    void refreshStatus();

    const onUpdated = () => {
      void refreshStatus();
    };
    const onVisibility = () => {
      if (document.visibilityState === 'visible') {
        void refreshStatus();
      }
    };

    window.addEventListener(NOOR_ALARM_STATUS_UPDATED_EVENT, onUpdated);
    document.addEventListener('visibilitychange', onVisibility);

    let cleanupAppState: (() => void) | undefined;
    void registerNativeAppStateListener((isActive) => {
      if (isActive) {
        void refreshStatus();
      }
    }).then((fn) => {
      cleanupAppState = fn;
    });

    return () => {
      window.removeEventListener(NOOR_ALARM_STATUS_UPDATED_EVENT, onUpdated);
      document.removeEventListener('visibilitychange', onVisibility);
      cleanupAppState?.();
    };
  }, [refreshStatus]);

  if (!status?.supported) {
    return null;
  }

  const allReady =
    status.notificationsEnabled &&
    status.exactAlarmAllowed &&
    status.batteryOptimizationIgnored;

  const handleOpenSettings = async (target: AlarmSettingsTarget) => {
    if (target === 'notifications') {
      const perm = await requestDailyReminderPermission();
      await refreshStatus();
      if (perm === 'granted') {
        triggerNativeAlarmResync();
        return;
      }
    }
    await openNativeAlarmSystemSettings(target);
  };

  const handleManualResync = async () => {
    setIsRefreshing(true);
    triggerNativeAlarmResync();
    await refreshStatus();
    window.setTimeout(() => {
      setIsRefreshing(false);
    }, 500);
  };

  if (allReady) {
    return (
      <div
        className={`rounded-xl border border-emerald-200/80 dark:border-emerald-900/60 bg-emerald-50/70 dark:bg-emerald-950/30 ${
          compact ? 'px-3 py-2' : 'px-3.5 py-2.5'
        } flex flex-wrap items-center justify-between gap-2`}
      >
        <div className="flex items-center gap-2 text-xs text-emerald-800 dark:text-emerald-200">
          <CheckCircle2 className="w-4 h-4 text-emerald-700 dark:text-emerald-400 shrink-0" />
          <span>
            সিস্টেম এলার্ম প্রস্তুত: নোটিফিকেশন, সঠিক সময় (Exact Alarm) ও ব্যাটারি অনুমতি সক্রিয় আছে।
          </span>
        </div>
        <button
          type="button"
          onClick={() => void handleManualResync()}
          className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white dark:bg-[#121C19] border border-emerald-200 dark:border-emerald-800 text-[11px] font-semibold text-emerald-800 dark:text-emerald-200 hover:bg-emerald-50 shrink-0"
        >
          <RefreshCw className={`w-3 h-3 ${isRefreshing ? 'animate-spin' : ''}`} />
          <span>এখনই সিঙ্ক</span>
        </button>
      </div>
    );
  }

  return (
    <div
      className={`rounded-xl border border-amber-300/80 dark:border-amber-800/70 bg-amber-50/80 dark:bg-amber-950/25 ${
        compact ? 'p-3' : 'p-3.5'
      } space-y-2.5`}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-start gap-2">
          <AlertTriangle className="w-4 h-4 text-amber-700 dark:text-amber-400 shrink-0 mt-0.5" />
          <div className="space-y-0.5">
            <p className="text-xs font-bold text-amber-950 dark:text-amber-200">
              অ্যাপ বন্ধ থাকলেও ঠিক সময়ে এলার্ম বাজাতে সিস্টেম সেটআপ
            </p>
            <p className="text-[11px] text-amber-800/90 dark:text-amber-300/90 leading-relaxed">
              অ্যান্ড্রয়েড ফোনে নিচের অনুমতিগুলো চালু করলে এলার্ম দেরি ছাড়াই ঠিক সময়ে বাজবে। সেটিংস থেকে অ্যাপে ফিরলেই এলার্ম স্বয়ংক্রিয়ভাবে সিঙ্ক হবে।
            </p>
          </div>
        </div>
      </div>

      <div className="space-y-2">
        {!status.notificationsEnabled && (
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-white/90 dark:bg-[#121C19] border border-amber-200/80 dark:border-amber-900/60 px-3 py-2">
            <div className="flex items-center gap-2 text-xs text-stone-800 dark:text-stone-100">
              <BellRing className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400 shrink-0" />
              <span>নোটিফিকেশন অনুমতি বন্ধ রয়েছে</span>
            </div>
            <button
              type="button"
              onClick={() => void handleOpenSettings('notifications')}
              className="px-2.5 py-1 rounded-lg bg-amber-600 hover:bg-amber-700 text-white text-[11px] font-semibold shrink-0"
            >
              অনুমতি চালু করুন
            </button>
          </div>
        )}

        {!status.exactAlarmAllowed && (
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-white/90 dark:bg-[#121C19] border border-amber-200/80 dark:border-amber-900/60 px-3 py-2">
            <div className="flex items-center gap-2 text-xs text-stone-800 dark:text-stone-100">
              <Clock className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400 shrink-0" />
              <span>সঠিক সময়ের এলার্ম (Exact Alarm) অনুমতি প্রয়োজন</span>
            </div>
            <button
              type="button"
              onClick={() => void handleOpenSettings('exact-alarm')}
              className="px-2.5 py-1 rounded-lg bg-amber-600 hover:bg-amber-700 text-white text-[11px] font-semibold shrink-0"
            >
              Exact Alarm সেটিংস
            </button>
          </div>
        )}

        {!status.batteryOptimizationIgnored && (
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-white/90 dark:bg-[#121C19] border border-amber-200/80 dark:border-amber-900/60 px-3 py-2">
            <div className="space-y-0.5 min-w-0 flex-1">
              <div className="flex items-center gap-2 text-xs text-stone-800 dark:text-stone-100">
                <BatteryCharging className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400 shrink-0" />
                <span>ব্যাটারি অপ্টিমাইজেশন সীমিত রয়েছে</span>
              </div>
              <p className="text-[11px] text-stone-500 dark:text-stone-400 pl-5">
                সেটিংসের তালিকা থেকে Nur - al islam বেছে Unrestricted / Don&apos;t optimize দিন
              </p>
            </div>
            <button
              type="button"
              onClick={() => void handleOpenSettings('battery')}
              className="px-2.5 py-1 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-[11px] font-semibold shrink-0"
            >
              ব্যাটারি সেটিংস
            </button>
          </div>
        )}
      </div>

      <div className="flex items-center justify-end">
        <button
          type="button"
          onClick={() => void handleManualResync()}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white dark:bg-[#121C19] border border-amber-300 dark:border-amber-800 text-[11px] font-semibold text-amber-900 dark:text-amber-200 hover:bg-amber-50"
        >
          <RefreshCw className={`w-3 h-3 ${isRefreshing ? 'animate-spin' : ''}`} />
          <span>পুনরায় যাচাই ও এলার্ম সিঙ্ক করুন</span>
        </button>
      </div>
    </div>
  );
};
