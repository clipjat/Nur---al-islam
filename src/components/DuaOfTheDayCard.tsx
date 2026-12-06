import React, {useEffect, useState} from 'react';
import {
  Bell,
  BellRing,
  BookOpen,
  Check,
  Copy,
  Heart,
  RefreshCw,
  Share2,
} from 'lucide-react';
import {AppTab, DailyAmalReminderConfig, ShareCardPayload} from '../types/islamic';
import {toBengaliDigits} from '../utils/bengali';
import {
  DUA_FAVORITES_EVENT,
  formatReminderTimeBn,
  getDailyFeaturedContent,
  getDateKeyForTimeZone,
  getReminderPermissionStatus,
  isNativeNotificationPluginAvailable,
  loadDailyReminderConfig,
  loadDuaFavorites,
  NotificationPermissionState,
  requestDailyReminderPermission,
  saveDailyReminderConfig,
  sendTestDailyAmalNotification,
  syncNativeDailyAmalSchedule,
  toggleDuaFavoriteById,
} from '../utils/dailyAmalReminder';

interface DuaOfTheDayCardProps {
  timeZone?: string;
  onNavigate: (tab: AppTab, options?: {surahId?: number}) => void;
  onShareCard?: (payload: ShareCardPayload) => void;
}

export const DuaOfTheDayCard: React.FC<DuaOfTheDayCardProps> = ({
  timeZone,
  onNavigate,
  onShareCard,
}) => {
  const dateKey = getDateKeyForTimeZone(new Date(), timeZone);
  const [featured, setFeatured] = useState(() => getDailyFeaturedContent(dateKey));
  const [favorites, setFavorites] = useState<string[]>(() => loadDuaFavorites());
  const [copied, setCopied] = useState(false);

  const [reminderConfig, setReminderConfig] = useState<DailyAmalReminderConfig>(() =>
    loadDailyReminderConfig()
  );
  const [permission, setPermission] = useState<NotificationPermissionState>('prompt');
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [reminderPanelOpen, setReminderPanelOpen] = useState(false);
  const [testingNotif, setTestingNotif] = useState(false);

  useEffect(() => {
    setFeatured(getDailyFeaturedContent(dateKey));
  }, [dateKey]);

  useEffect(() => {
    const syncFavs = () => setFavorites(loadDuaFavorites());
    window.addEventListener(DUA_FAVORITES_EVENT, syncFavs);
    window.addEventListener('storage', syncFavs);
    return () => {
      window.removeEventListener(DUA_FAVORITES_EVENT, syncFavs);
      window.removeEventListener('storage', syncFavs);
    };
  }, []);

  useEffect(() => {
    void getReminderPermissionStatus().then(setPermission);
  }, []);

  const {dua, surah} = featured;
  const isFav = favorites.includes(dua.id);
  const isNative = isNativeNotificationPluginAvailable();

  const handleToggleFavorite = () => {
    const next = toggleDuaFavoriteById(dua.id);
    setFavorites(next);
  };

  const handleRerollDua = () => {
    setFeatured(getDailyFeaturedContent(dateKey, {rerollDua: true}));
  };

  const handleCopy = async () => {
    const text = `${dua.titleBn}\n${dua.arabic}\nউচ্চারণ: ${dua.pronunciationBn}\nঅর্থ: ${dua.meaningBn}\n(${dua.reference})`;
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // clipboard unavailable
    }
  };

  const updateAndSyncReminder = async (nextConfig: DailyAmalReminderConfig) => {
    setStatusMessage(null);
    if (nextConfig.enabled) {
      const perm = await requestDailyReminderPermission();
      setPermission(perm);
      if (perm !== 'granted') {
        const disabledConfig = {...nextConfig, enabled: false};
        setReminderConfig(disabledConfig);
        saveDailyReminderConfig(disabledConfig);
        setStatusMessage(
          perm === 'unsupported'
            ? 'এই ব্রাউজারে নোটিফিকেশন সমর্থিত নয়; Android APK বা আধুনিক ব্রাউজারে ব্যবহার করুন।'
            : 'নোটিফিকেশন অনুমতি পাওয়া যায়নি। ফোনের বা ব্রাউজারের সেটিংস থেকে অনুমতি দিন।'
        );
        return;
      }
    }

    setReminderConfig(nextConfig);
    saveDailyReminderConfig(nextConfig);

    if (isNative) {
      const ok = await syncNativeDailyAmalSchedule(nextConfig, timeZone);
      setStatusMessage(
        nextConfig.enabled
          ? ok
            ? `প্রতিদিন ${formatReminderTimeBn(nextConfig.hour, nextConfig.minute)}-এ ফোনে আমলের নোটিফিকেশন সেট হয়েছে।`
            : 'নোটিফিকেশন শিডিউল করতে সমস্যা হয়েছে, অনুগ্রহ করে আবার চেষ্টা করুন।'
          : 'দৈনিক আমল নোটিফিকেশন বন্ধ করা হয়েছে।'
      );
    } else {
      setStatusMessage(
        nextConfig.enabled
          ? `দৈনিক রিমাইন্ডার চালু হয়েছে (${formatReminderTimeBn(nextConfig.hour, nextConfig.minute)})।`
          : 'দৈনিক আমল নোটিফিকেশন বন্ধ করা হয়েছে।'
      );
    }
  };

  const handleSendTest = async () => {
    setTestingNotif(true);
    setStatusMessage(null);
    const ok = await sendTestDailyAmalNotification(dua, surah, reminderConfig.type);
    const perm = await getReminderPermissionStatus();
    setPermission(perm);
    setTestingNotif(false);
    setStatusMessage(
      ok
        ? 'টেস্ট নোটিফিকেশন পাঠানো হয়েছে! ফোনের নোটিফিকেশন বার দেখুন।'
        : 'নোটিফিকেশন পাঠানো যায়নি। অনুগ্রহ করে নোটিফিকেশন অনুমতি চালু করুন।'
    );
  };

  const timeInputValue = `${String(reminderConfig.hour).padStart(2, '0')}:${String(
    reminderConfig.minute
  ).padStart(2, '0')}`;

  return (
    <section
      className="noor-dash-card rounded-2xl border border-stone-200/50 dark:border-emerald-950/50 bg-white/95 dark:bg-[#111A17] shadow-[0_2px_14px_-4px_rgba(16,38,28,0.06)] dark:shadow-[0_4px_20px_-6px_rgba(0,0,0,0.45)] p-5 sm:p-6 space-y-5"
      style={{animationDelay: '120ms'}}
    >
      {/* Header Row */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-stone-100 dark:border-emerald-950/60">
        <div className="space-y-0.5">
          <div className="flex flex-wrap items-center gap-2 text-xs text-emerald-700 dark:text-emerald-400 font-medium">
            <span>আজকের দোয়া ও আমল রিমাইন্ডার</span>
            <span aria-hidden="true" className="text-stone-400">·</span>
            <span>{dua.category}</span>
            <span aria-hidden="true" className="text-stone-400">·</span>
            <span className="text-stone-500 dark:text-stone-400 font-normal">{dua.reference}</span>
          </div>
          <h2 className="text-lg sm:text-xl font-bold text-stone-900 dark:text-stone-100">
            {dua.titleBn}
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={handleToggleFavorite}
            className={`min-h-[40px] inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl border text-xs font-semibold transition-colors whitespace-nowrap ${
              isFav
                ? 'bg-rose-50 dark:bg-rose-950/40 border-rose-300 dark:border-rose-800 text-rose-700 dark:text-rose-300'
                : 'border-stone-200 dark:border-emerald-900/70 text-stone-700 dark:text-stone-200 hover:bg-stone-100 dark:hover:bg-emerald-950/50'
            }`}
          >
            <Heart className={`w-3.5 h-3.5 ${isFav ? 'fill-rose-500 text-rose-500' : ''}`} />
            <span>{isFav ? 'প্রিয় তালিকায় সংরক্ষিত' : 'প্রিয়তে সংরক্ষণ'}</span>
          </button>

          {onShareCard && (
            <button
              type="button"
              onClick={() =>
                onShareCard({
                  badge: dua.titleBn,
                  arabic: dua.arabic,
                  bangla: dua.meaningBn,
                  reference: dua.reference,
                })
              }
              className="min-h-[40px] min-w-[40px] inline-flex items-center justify-center rounded-xl border border-stone-200 dark:border-emerald-900/70 text-stone-600 dark:text-stone-300 hover:bg-stone-100 dark:hover:bg-emerald-950/50 transition-colors"
              aria-label="আজকের দোয়া ছবি হিসেবে শেয়ার করুন"
              title="ছবি হিসেবে শেয়ার করুন"
            >
              <Share2 className="w-4 h-4" />
            </button>
          )}

          <button
            type="button"
            onClick={handleCopy}
            className="min-h-[40px] min-w-[40px] inline-flex items-center justify-center rounded-xl border border-stone-200 dark:border-emerald-900/70 text-stone-600 dark:text-stone-300 hover:bg-stone-100 dark:hover:bg-emerald-950/50 transition-colors"
            aria-label="আজকের দোয়া কপি করুন"
          >
            {copied ? <Check className="w-4 h-4 text-emerald-600" /> : <Copy className="w-4 h-4" />}
          </button>

          <button
            type="button"
            onClick={handleRerollDua}
            className="min-h-[40px] inline-flex items-center gap-1.5 px-3 rounded-xl border border-stone-200 dark:border-emerald-900/70 text-xs font-medium text-stone-600 dark:text-stone-300 hover:bg-stone-100 dark:hover:bg-emerald-950/50 transition-colors whitespace-nowrap"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>অন্য দোয়া</span>
          </button>
        </div>
      </div>

      {/* Main Content Split: Dua of the Day + Surah of the Day & Notification Controls */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        {/* Left: Featured Dua */}
        <div className="lg:col-span-7 flex flex-col justify-between gap-3">
          <p className="font-arabic text-2xl sm:text-3xl text-right text-stone-900 dark:text-stone-50 bg-stone-50/80 dark:bg-[#0F1815] rounded-xl p-4 sm:p-5 leading-loose">
            {dua.arabic}
          </p>
          <div className="space-y-1.5">
            <p className="text-xs sm:text-sm text-emerald-800 dark:text-emerald-300 leading-relaxed">
              <strong>উচ্চারণ:</strong> {dua.pronunciationBn}
            </p>
            <p className="text-xs sm:text-sm text-stone-700 dark:text-stone-300 leading-relaxed">
              <strong>অর্থ:</strong> {dua.meaningBn}
            </p>
          </div>
          <div className="pt-1 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => onNavigate('duas')}
              className="text-xs font-semibold text-emerald-700 dark:text-emerald-400 hover:underline"
            >
              সব দোয়া ও প্রিয় তালিকা দেখুন →
            </button>
          </div>
        </div>

        {/* Right: Today's Surah Suggestion & Daily Phone Notification Control */}
        <div className="lg:col-span-5 flex flex-col justify-between gap-4 rounded-2xl bg-[#FBF8F1]/80 dark:bg-[#0F1815] border border-amber-200/50 dark:border-emerald-950/60 p-4 sm:p-5">
          {/* Surah of the Day */}
          <div className="space-y-2 pb-3 border-b border-stone-200/60 dark:border-emerald-950/60">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold text-amber-700 dark:text-amber-300 flex items-center gap-1.5">
                <BookOpen className="w-3.5 h-3.5" />
                <span>আজকের আমলের সূরা</span>
              </span>
              <span className="text-[11px] text-stone-500 dark:text-stone-400 tabular-nums">
                সূরা {toBengaliDigits(surah.id)} · {toBengaliDigits(surah.totalAyahs)} আয়াত
              </span>
            </div>
            <div className="flex items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="text-sm font-bold text-stone-900 dark:text-stone-100 truncate">
                  সূরা {surah.nameBn} ({surah.meaningBn})
                </p>
                <p className="font-arabic text-lg text-emerald-800 dark:text-emerald-300 leading-snug">
                  {surah.nameAr}
                </p>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('quran', {surahId: surah.id})}
                className="min-h-[38px] px-3.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold whitespace-nowrap shrink-0 transition-colors"
              >
                তিলাওয়াত করুন
              </button>
            </div>
          </div>

          {/* Daily Phone Notification Reminder Box */}
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <BellRing className="w-4 h-4 text-emerald-700 dark:text-emerald-400 shrink-0" />
                <div className="min-w-0">
                  <p className="text-xs sm:text-sm font-bold text-stone-900 dark:text-stone-100">
                    দৈনিক আমল নোটিফিকেশন
                  </p>
                  <p className="text-[11px] text-stone-500 dark:text-stone-400">
                    {reminderConfig.enabled
                      ? `চালু · প্রতিদিন ${formatReminderTimeBn(
                          reminderConfig.hour,
                          reminderConfig.minute
                        )}`
                      : 'প্রতিদিন একটি দোয়া বা সূরার রিমাইন্ডার পান'}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() =>
                  void updateAndSyncReminder({
                    ...reminderConfig,
                    enabled: !reminderConfig.enabled,
                  })
                }
                className={`min-h-[38px] px-3.5 rounded-xl text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                  reminderConfig.enabled
                    ? 'bg-emerald-700 text-white hover:bg-emerald-800'
                    : 'bg-white dark:bg-[#121C19] border border-stone-300 dark:border-emerald-800 text-stone-800 dark:text-stone-100 hover:bg-stone-100 dark:hover:bg-emerald-950/60'
                }`}
              >
                {reminderConfig.enabled ? 'চালু আছে' : 'চালু করুন'}
              </button>
            </div>

            <div className="flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => setReminderPanelOpen(!reminderPanelOpen)}
                className="text-xs font-medium text-emerald-700 dark:text-emerald-400 hover:underline"
              >
                {reminderPanelOpen ? 'সময় ও ধরন লুকান ▲' : 'সময় ও ধরন সেট করুন ▼'}
              </button>
              <button
                type="button"
                disabled={testingNotif}
                onClick={() => void handleSendTest()}
                className="min-h-[34px] inline-flex items-center gap-1.5 px-3 rounded-lg border border-stone-200 dark:border-emerald-900/70 bg-white dark:bg-[#121C19] text-[11px] font-medium text-stone-700 dark:text-stone-200 hover:bg-stone-100 dark:hover:bg-emerald-950/50 transition-colors"
              >
                <Bell className="w-3 h-3" />
                <span>{testingNotif ? 'পাঠানো হচ্ছে...' : 'টেস্ট নোটিফিকেশন'}</span>
              </button>
            </div>

            {reminderPanelOpen && (
              <div className="pt-2 border-t border-stone-200/70 dark:border-emerald-950/60 grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-[11px] font-medium text-stone-600 dark:text-stone-300 mb-1">
                    রিমাইন্ডারের সময়
                  </label>
                  <input
                    type="time"
                    value={timeInputValue}
                    onChange={(e) => {
                      const [hh, mm] = e.target.value.split(':').map(Number);
                      if (!Number.isNaN(hh) && !Number.isNaN(mm)) {
                        void updateAndSyncReminder({
                          ...reminderConfig,
                          hour: hh,
                          minute: mm,
                        });
                      }
                    }}
                    className="w-full min-h-[38px] px-2.5 rounded-lg border border-stone-200 dark:border-emerald-900/70 bg-white dark:bg-[#121C19] text-xs tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-stone-600 dark:text-stone-300 mb-1">
                    নোটিফিকেশনের বিষয়
                  </label>
                  <select
                    value={reminderConfig.type}
                    onChange={(e) =>
                      void updateAndSyncReminder({
                        ...reminderConfig,
                        type: e.target.value as DailyAmalReminderConfig['type'],
                      })
                    }
                    className="w-full min-h-[38px] px-2.5 rounded-lg border border-stone-200 dark:border-emerald-900/70 bg-white dark:bg-[#121C19] text-xs"
                  >
                    <option value="both">দোয়া ও সূরা (পালাক্রমে)</option>
                    <option value="dua">প্রতিদিন শুধু দোয়া</option>
                    <option value="surah">প্রতিদিন শুধু সূরা</option>
                  </select>
                </div>
              </div>
            )}

            {statusMessage && (
              <p className="text-[11px] font-medium text-emerald-800 dark:text-emerald-300 leading-relaxed">
                {statusMessage}
              </p>
            )}
            {reminderConfig.enabled && (
              <p className="text-[11px] text-stone-500 dark:text-stone-400 leading-relaxed">
                স্মার্ট সুরক্ষা সক্রিয়: রাতের নীরব সময়ে যাবে না, নামাজের ৩০ মি. কাছে এলে বিরতি নেবে ও শুক্রবার জুমুআর সাথে সমন্বিত হবে।
              </p>
            )}
            {!statusMessage && permission === 'denied' && (
              <p className="text-[11px] text-rose-700 dark:text-rose-300">
                নোটিফিকেশন অনুমতি বন্ধ আছে। ফোনের সেটিংস থেকে এই অ্যাপের নোটিফিকেশন অনুমতি চালু করুন।
              </p>
            )}
          </div>
        </div>
      </div>
    </section>
  );
};
