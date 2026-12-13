import React, {useEffect, useMemo, useState} from 'react';
import {
  Bell,
  BellRing,
  Check,
  Clock,
  Sparkles,
  Star,
  Target,
  Trophy,
} from 'lucide-react';
import {KidsDailyReminderConfig, KidsReminderFocus} from '../types/islamic';
import {toBengaliDigits} from '../utils/bengali';
import {
  NotificationPermissionState,
  getReminderPermissionStatus,
  isNativeNotificationPluginAvailable,
  requestDailyReminderPermission,
} from '../utils/dailyAmalReminder';
import {getTodayKey} from '../utils/kidsAchievements';
import {
  KIDS_REMINDER_UPDATED_EVENT,
  KidsQuickChallengeStatus,
  formatKidsReminderTimeBn,
  getDailyKidsChallengeContent,
  loadKidsDailyReminderConfig,
  loadTodayKidsQuickChallengeStatus,
  saveKidsDailyReminderConfig,
  sendTestKidsReminderNotification,
  submitTodayKidsQuickChallenge,
  syncNativeKidsDailySchedule,
} from '../utils/kidsDailyReminder';

interface KidsDailyReminderCardProps {
  timeZone?: string;
  onOpenQuiz?: () => void;
  onOpenAdab?: () => void;
  showDailyQuickChallenge?: boolean;
}

const PRESET_TIMES: {hour: number; minute: number; labelBn: string}[] = [
  {hour: 8, minute: 30, labelBn: 'সকাল ০৮:৩০'},
  {hour: 16, minute: 30, labelBn: 'বিকাল ০৪:৩০'},
  {hour: 17, minute: 0, labelBn: 'বিকাল ০৫:০০'},
  {hour: 18, minute: 30, labelBn: 'সন্ধ্যা ০৬:৩০'},
];

export const KidsDailyReminderCard: React.FC<KidsDailyReminderCardProps> = ({
  timeZone,
  onOpenQuiz,
  onOpenAdab,
  showDailyQuickChallenge = true,
}) => {
  const todayKey = getTodayKey();
  const [config, setConfig] = useState<KidsDailyReminderConfig>(() =>
    loadKidsDailyReminderConfig()
  );
  const [permission, setPermission] = useState<NotificationPermissionState>('prompt');
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [testing, setTesting] = useState(false);
  const [quickStatus, setQuickStatus] = useState<KidsQuickChallengeStatus>(() =>
    loadTodayKidsQuickChallengeStatus(todayKey)
  );
  const [awardNotice, setAwardNotice] = useState<string | null>(null);

  const dailyChallenge = useMemo(() => getDailyKidsChallengeContent(todayKey), [todayKey]);
  const isNative = isNativeNotificationPluginAvailable();

  useEffect(() => {
    void getReminderPermissionStatus().then(setPermission);
    const syncCfg = () => setConfig(loadKidsDailyReminderConfig());
    window.addEventListener(KIDS_REMINDER_UPDATED_EVENT, syncCfg);
    return () => window.removeEventListener(KIDS_REMINDER_UPDATED_EVENT, syncCfg);
  }, []);

  useEffect(() => {
    setQuickStatus(loadTodayKidsQuickChallengeStatus(todayKey));
  }, [todayKey]);

  const updateAndSync = async (next: KidsDailyReminderConfig) => {
    setStatusMessage(null);
    if (next.enabled) {
      const perm = await requestDailyReminderPermission();
      setPermission(perm);
      if (perm !== 'granted') {
        const disabled = {...next, enabled: false};
        setConfig(disabled);
        saveKidsDailyReminderConfig(disabled);
        setStatusMessage(
          perm === 'unsupported'
            ? 'এই ব্রাউজারে পুশ নোটিফিকেশন সমর্থিত নয়; Android APK বা আধুনিক ব্রাউজার ব্যবহার করুন।'
            : 'নোটিফিকেশন অনুমতি পাওয়া যায়নি। ফোনের বা ব্রাউজারের সেটিংস থেকে অনুমতি দিন।'
        );
        return;
      }
    }

    setConfig(next);
    saveKidsDailyReminderConfig(next);

    if (isNative) {
      const ok = await syncNativeKidsDailySchedule(next, timeZone);
      setStatusMessage(
        next.enabled
          ? ok
            ? `প্রতিদিন ${formatKidsReminderTimeBn(
                next.hour,
                next.minute
              )}-এ ছোটদের কুইজ ও চ্যালেঞ্জের পুশ নোটিফিকেশন সেট হয়েছে।`
            : 'নোটিফিকেশন শিডিউল করতে সমস্যা হয়েছে, অনুগ্রহ করে আবার চেষ্টা করুন।'
          : 'ছোটদের দৈনিক কুইজ ও চ্যালেঞ্জ নোটিফিকেশন বন্ধ করা হয়েছে।'
      );
    } else {
      setStatusMessage(
        next.enabled
          ? `দৈনিক কুইজ ও চ্যালেঞ্জ রিমাইন্ডার চালু হয়েছে (${formatKidsReminderTimeBn(
              next.hour,
              next.minute
            )})।`
          : 'ছোটদের দৈনিক কুইজ ও চ্যালেঞ্জ নোটিফিকেশন বন্ধ করা হয়েছে।'
      );
    }
  };

  const handleSendTest = async () => {
    setTesting(true);
    setStatusMessage(null);
    const ok = await sendTestKidsReminderNotification(config, timeZone);
    const perm = await getReminderPermissionStatus();
    setPermission(perm);
    setTesting(false);
    setStatusMessage(
      ok
        ? 'টেস্ট পুশ নোটিফিকেশন পাঠানো হয়েছে! ফোনের নোটিফিকেশন বার দেখুন।'
        : 'নোটিফিকেশন পাঠানো যায়নি। অনুগ্রহ করে ব্রাউজার/ফোনের নোটিফিকেশন অনুমতি চালু করুন।'
    );
  };

  const handleAnswerQuickChallenge = (optIdx: number) => {
    if (quickStatus.selectedOption !== null) return;
    const res = submitTodayKidsQuickChallenge(optIdx, todayKey);
    setQuickStatus(res.status);
    if (res.awardedStar) {
      setAwardNotice('মাশাআল্লাহ! সঠিক উত্তর দিয়ে আজকের ডেইলি চ্যালেঞ্জে +১★ ও +১০ পয়েন্ট অর্জন করেছ!');
    } else {
      setAwardNotice(null);
    }
  };

  const timeInputValue = `${String(config.hour).padStart(2, '0')}:${String(
    config.minute
  ).padStart(2, '0')}`;

  return (
    <section className="rounded-2xl border border-amber-200/85 dark:border-emerald-900/75 bg-gradient-to-br from-amber-50/75 via-white to-emerald-50/55 dark:from-[#171E1A] dark:via-[#121C19] dark:to-[#13201B] p-4 sm:p-5 space-y-4 shadow-sm">
      {/* Push Notification Header Bar */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-start gap-3">
          <div className="w-11 h-11 rounded-2xl bg-amber-100 dark:bg-amber-950/70 text-amber-700 dark:text-amber-300 flex items-center justify-center shrink-0 ring-1 ring-amber-300/70 dark:ring-amber-700/60">
            <BellRing className="w-5 h-5" />
          </div>
          <div className="space-y-0.5">
            <p className="text-[11px] font-bold text-amber-700 dark:text-amber-300">
              দৈনিক রিমাইন্ডার সিস্টেম · পুশ নোটিফিকেশন
            </p>
            <h3 className="text-sm sm:text-base font-bold text-stone-900 dark:text-stone-100">
              প্রতিদিন নতুন ইসলামি কুইজ ও চ্যালেঞ্জ রিমাইন্ডার
            </h3>
            <p className="text-xs text-stone-600 dark:text-stone-300">
              {config.enabled
                ? `চালু আছে · প্রতিদিন ${formatKidsReminderTimeBn(config.hour, config.minute)}`
                : 'শিশুদের নিয়মিত চর্চার জন্য প্রতিদিন নির্দিষ্ট সময়ে কুইজ ও চ্যালেঞ্জের রিমাইন্ডার পাঠান'}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() =>
            void updateAndSync({
              ...config,
              enabled: !config.enabled,
            })
          }
          className={`min-h-[42px] px-4 py-2 rounded-xl text-xs sm:text-sm font-bold transition-colors shrink-0 ${
            config.enabled
              ? 'bg-emerald-700 hover:bg-emerald-800 text-white shadow-sm'
              : 'bg-amber-600 hover:bg-amber-700 text-white shadow-sm'
          }`}
        >
          {config.enabled ? 'চালু আছে (বন্ধ করুন)' : 'রিমাইন্ডার চালু করুন'}
        </button>
      </div>

      {/* Controls Strip */}
      <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-stone-200/70 dark:border-emerald-950/60">
        <button
          type="button"
          onClick={() => setSettingsOpen((prev) => !prev)}
          className="min-h-[36px] px-3 py-1 rounded-xl border border-stone-200 dark:border-emerald-900/70 bg-white/90 dark:bg-[#0F1815] text-xs font-semibold text-emerald-700 dark:text-emerald-300 inline-flex items-center gap-1.5"
        >
          <Clock className="w-3.5 h-3.5" />
          <span>{settingsOpen ? 'সময় ও সেটিংস লুকান ▲' : 'সময় ও ধরন সেট করুন ▼'}</span>
        </button>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={testing}
            onClick={() => void handleSendTest()}
            className="min-h-[36px] px-3 py-1 rounded-xl border border-amber-300 dark:border-amber-800/70 bg-amber-50 dark:bg-amber-950/40 text-xs font-semibold text-amber-800 dark:text-amber-200 inline-flex items-center gap-1.5"
          >
            <Bell className="w-3.5 h-3.5" />
            <span>{testing ? 'পাঠানো হচ্ছে...' : 'টেস্ট নোটিফিকেশন পাঠান'}</span>
          </button>

          {onOpenQuiz && (
            <button
              type="button"
              onClick={onOpenQuiz}
              className="min-h-[36px] px-3 py-1 rounded-xl bg-emerald-700 text-white text-xs font-semibold inline-flex items-center gap-1.5"
            >
              <Trophy className="w-3.5 h-3.5" />
              <span>সব কুইজ খেলুন</span>
            </button>
          )}
        </div>
      </div>

      {/* Expandable Schedule & Preference Controls */}
      {settingsOpen && (
        <div className="rounded-xl border border-stone-200/90 dark:border-emerald-950/70 bg-white/90 dark:bg-[#0F1815] p-3.5 space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <label className="block text-[11px] font-semibold text-stone-600 dark:text-stone-300">
                দৈনিক নোটিফিকেশনের সময়
              </label>
              <input
                type="time"
                value={timeInputValue}
                onChange={(e) => {
                  const [hh, mm] = e.target.value.split(':').map(Number);
                  if (!Number.isNaN(hh) && !Number.isNaN(mm)) {
                    void updateAndSync({...config, hour: hh, minute: mm});
                  }
                }}
                className="w-full min-h-[40px] px-3 rounded-xl border border-stone-200 dark:border-emerald-900/70 bg-stone-50 dark:bg-[#121C19] text-xs font-medium tabular-nums"
              />
              <div className="flex flex-wrap gap-1.5 pt-0.5">
                {PRESET_TIMES.map((preset) => {
                  const isActive =
                    config.hour === preset.hour && config.minute === preset.minute;
                  return (
                    <button
                      key={preset.labelBn}
                      type="button"
                      onClick={() =>
                        void updateAndSync({
                          ...config,
                          hour: preset.hour,
                          minute: preset.minute,
                        })
                      }
                      className={`min-h-[30px] px-2.5 py-1 rounded-lg border text-[11px] font-semibold tabular-nums transition-colors ${
                        isActive
                          ? 'border-emerald-600 bg-emerald-700 text-white'
                          : 'border-stone-200 dark:border-emerald-900/70 bg-stone-50 dark:bg-[#121C19] text-stone-600 dark:text-stone-300'
                      }`}
                    >
                      {preset.labelBn}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="space-y-2.5">
              <div>
                <label className="block text-[11px] font-semibold text-stone-600 dark:text-stone-300 mb-1.5">
                  নোটিফিকেশনের বিষয়বস্তু
                </label>
                <select
                  value={config.focus}
                  onChange={(e) =>
                    void updateAndSync({
                      ...config,
                      focus: e.target.value as KidsReminderFocus,
                    })
                  }
                  className="w-full min-h-[40px] px-3 rounded-xl border border-stone-200 dark:border-emerald-900/70 bg-stone-50 dark:bg-[#121C19] text-xs font-medium"
                >
                  <option value="mixed">পালাক্রমে (নতুন কুইজ, চ্যালেঞ্জ ও সুন্নাহ)</option>
                  <option value="quiz">প্রতিদিন একটি নতুন কুইজ প্রশ্ন</option>
                  <option value="challenge">৩টি দৈনিক চ্যালেঞ্জ ও +২৫ পয়েন্ট</option>
                  <option value="sunnah">প্রতিদিনের সুন্নাহ ও আদব রিমাইন্ডার</option>
                </select>
              </div>

              <label className="flex items-start gap-2.5 cursor-pointer pt-0.5">
                <input
                  type="checkbox"
                  checked={config.skipIfCompletedToday}
                  onChange={(e) =>
                    void updateAndSync({
                      ...config,
                      skipIfCompletedToday: e.target.checked,
                    })
                  }
                  className="mt-0.5 w-4 h-4 accent-emerald-700 shrink-0"
                />
                <span className="text-[11px] text-stone-600 dark:text-stone-300 leading-snug">
                  আজকের কুইজ ও ৩টি চ্যালেঞ্জ ইতোমধ্যে শেষ করলে আজ আর রিমাইন্ডার পাঠাবে না
                </span>
              </label>
            </div>
          </div>

          <p className="text-[11px] text-stone-500 dark:text-stone-400">
            স্মার্ট সুরক্ষা: রাতের নীরব সময়ে (রাত ১০:৩০–ফজর) বা নামাজের এলার্মের ±৩০ মিনিটের মধ্যে অতিরিক্ত নোটিফিকেশন পাঠানো হবে না।
          </p>
        </div>
      )}

      {statusMessage && (
        <p className="text-xs font-semibold text-emerald-800 dark:text-emerald-300 bg-emerald-50/80 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800/70 rounded-xl px-3.5 py-2">
          {statusMessage}
        </p>
      )}

      {!statusMessage && permission === 'denied' && (
        <p className="text-xs font-medium text-rose-700 dark:text-rose-300 bg-rose-50/80 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900/70 rounded-xl px-3.5 py-2">
          নোটিফিকেশন অনুমতি বন্ধ আছে। ডিভাইস বা ব্রাউজারের সেটিংস থেকে এই অ্যাপের নোটিফিকেশন অনুমতি চালু করুন।
        </p>
      )}

      {/* Today's Featured Daily Quiz & Sunnah Challenge Interactive Box */}
      {showDailyQuickChallenge && (
        <div className="rounded-xl border border-stone-200/90 dark:border-emerald-950/70 bg-white dark:bg-[#0F1815] p-3.5 sm:p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-bold text-emerald-700 dark:text-emerald-300 inline-flex items-center gap-1.5">
              <Target className="w-4 h-4" />
              <span>
                আজকের ডেইলি চ্যালেঞ্জ #{toBengaliDigits(dailyChallenge.challengeNumber)} ·{' '}
                {dailyChallenge.quiz.topic}
              </span>
            </span>
            <span className="text-[11px] font-bold text-amber-700 dark:text-amber-300 inline-flex items-center gap-1 tabular-nums">
              <Star className="w-3.5 h-3.5 fill-current" />
              <span>সঠিক উত্তরে +১★ ও +১০ পয়েন্ট</span>
            </span>
          </div>

          {/* Daily Sunnah Mini-Mission */}
          <div className="rounded-lg border border-amber-200/70 dark:border-amber-900/50 bg-amber-50/60 dark:bg-amber-950/25 px-3 py-2 flex flex-wrap items-center justify-between gap-2">
            <p className="text-xs text-stone-700 dark:text-stone-200">
              <strong className="text-amber-800 dark:text-amber-300">আজকের সুন্নাহ চ্যালেঞ্জ:</strong>{' '}
              {dailyChallenge.adab.titleBn} — {dailyChallenge.adab.duaOrSunnahBn}
            </p>
            {onOpenAdab && (
              <button
                type="button"
                onClick={onOpenAdab}
                className="text-[11px] font-bold text-emerald-700 dark:text-emerald-300 hover:underline shrink-0"
              >
                আমল ও টিক দিন →
              </button>
            )}
          </div>

          {/* Today's 1-Question Featured Quiz */}
          <div className="space-y-2">
            <p className="text-sm font-bold text-stone-900 dark:text-stone-100 leading-snug">
              {dailyChallenge.quiz.questionBn}
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {dailyChallenge.quiz.optionsBn.map((opt, idx) => {
                const answered = quickStatus.selectedOption !== null;
                const isCorrect = idx === dailyChallenge.quiz.correctIndex;
                const isSelected = idx === quickStatus.selectedOption;

                let btnStyle =
                  'border-stone-200 dark:border-emerald-900/70 bg-stone-50/75 dark:bg-[#121C19] text-stone-800 dark:text-stone-100 hover:border-emerald-500';
                if (answered) {
                  if (isCorrect) {
                    btnStyle =
                      'border-emerald-600 bg-emerald-50 dark:bg-emerald-950/60 text-emerald-900 dark:text-emerald-100 font-bold';
                  } else if (isSelected) {
                    btnStyle =
                      'border-rose-500 bg-rose-50 dark:bg-rose-950/50 text-rose-900 dark:text-rose-100';
                  }
                }

                return (
                  <button
                    key={idx}
                    type="button"
                    disabled={answered}
                    onClick={() => handleAnswerQuickChallenge(idx)}
                    className={`min-h-[42px] px-3.5 py-2 rounded-xl border text-left text-xs sm:text-sm transition-colors inline-flex items-center justify-between gap-2 ${btnStyle}`}
                  >
                    <span>{opt}</span>
                    {answered && isCorrect && (
                      <Check className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                    )}
                  </button>
                );
              })}
            </div>

            {quickStatus.selectedOption !== null && (
              <div className="rounded-xl border border-emerald-200 dark:border-emerald-900/60 bg-emerald-50/65 dark:bg-[#121C19] p-3 space-y-1">
                <p className="text-xs font-bold text-emerald-800 dark:text-emerald-300 inline-flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>
                    {awardNotice ||
                      (quickStatus.solvedCorrectly
                        ? 'আজকের ডেইলি চ্যালেঞ্জ ইতিমধ্যে সম্পন্ন হয়েছে!'
                        : 'চমৎকার চেষ্টা! সঠিক তথ্যটি জেনে নাও:')}
                  </span>
                </p>
                <p className="text-xs text-stone-700 dark:text-stone-300 leading-relaxed">
                  {dailyChallenge.quiz.explanationBn}
                </p>
              </div>
            )}
          </div>
        </div>
      )}
    </section>
  );
};
