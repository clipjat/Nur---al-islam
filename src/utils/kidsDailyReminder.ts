import {
  KIDS_ADAB_HABITS,
  KIDS_QUIZ_QUESTIONS,
  KidsAdabHabit,
  KidsQuizQuestion,
} from '../data/kidsIslamicData';
import {
  AppTab,
  CalculationMethodKey,
  CityLocation,
  KidsDailyReminderConfig,
  KidsReminderFocus,
  MazhabType,
  PrayerAlarmConfig,
  RamadanAlarmConfig,
} from '../types/islamic';
import {buildDateInTimeZone, toBengaliDigits} from './bengali';
import {
  SmartScheduleContext,
  formatReminderTimeBn,
  getReminderPermissionStatus,
  isNativeNotificationPluginAvailable,
  requestDailyReminderPermission,
} from './dailyAmalReminder';
import {
  computeAchievementSummary,
  getTodayKey,
  loadKidsProgress,
  persistAndEvaluateKidsProgress,
} from './kidsAchievements';
import {PRESET_CITIES, calculatePrayerSchedule} from './prayerTimes';
import {
  SMART_NOTIF_UPDATED_EVENT,
  addCalendarDaysInTimeZone,
  getCapacitorLocalNotifPlugin,
  getPaddedDateKey,
  isWithinQuietHours,
  loadSmartNotificationConfig,
  resolveSmartReminderDate,
  safeDeleteLegacyChannel,
} from './smartNotifications';

export const KIDS_REMINDER_CONFIG_KEY = 'noor_kids_daily_reminder_v1';
export const KIDS_REMINDER_WEB_FIRED_KEY = 'noor_kids_daily_web_fired_v1';
export const KIDS_QUICK_CHALLENGE_KEY = 'noor_kids_daily_quick_challenge_v1';
export const KIDS_REMINDER_UPDATED_EVENT = 'noor-kids-reminder-updated';
export const KIDS_NOTIFICATION_NAV_EVENT = 'noor-kids-notif-navigate';

export const KIDS_CHANNEL_ID = 'noor_kids_daily_challenge_v2';
const LEGACY_KIDS_CHANNEL_ID = 'noor_kids_daily_challenge';
const KIDS_HORIZON_DAYS = 14;
const inFlightKidsWebReminders = new Set<string>();

export const DEFAULT_KIDS_REMINDER_CONFIG: KidsDailyReminderConfig = {
  enabled: false,
  hour: 17,
  minute: 0,
  focus: 'mixed',
  skipIfCompletedToday: true,
};

function hashString(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i += 1) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export function loadKidsDailyReminderConfig(): KidsDailyReminderConfig {
  try {
    const raw = localStorage.getItem(KIDS_REMINDER_CONFIG_KEY);
    if (!raw) return DEFAULT_KIDS_REMINDER_CONFIG;
    return {...DEFAULT_KIDS_REMINDER_CONFIG, ...JSON.parse(raw)};
  } catch {
    return DEFAULT_KIDS_REMINDER_CONFIG;
  }
}

export function saveKidsDailyReminderConfig(config: KidsDailyReminderConfig): void {
  try {
    localStorage.setItem(KIDS_REMINDER_CONFIG_KEY, JSON.stringify(config));
    window.dispatchEvent(new CustomEvent(KIDS_REMINDER_UPDATED_EVENT));
    window.dispatchEvent(new CustomEvent(SMART_NOTIF_UPDATED_EVENT));
  } catch {
    // ignore storage errors
  }
}

export function getDailyKidsChallengeContent(dateKey: string): {
  quiz: KidsQuizQuestion;
  adab: KidsAdabHabit;
  challengeNumber: number;
} {
  const quizIdx = hashString(`kids-quiz:${dateKey}`) % KIDS_QUIZ_QUESTIONS.length;
  const adabIdx = hashString(`kids-adab:${dateKey}`) % KIDS_ADAB_HABITS.length;
  const challengeNumber = (hashString(`kids-day:${dateKey}`) % 900) + 100;
  return {
    quiz: KIDS_QUIZ_QUESTIONS[quizIdx] || KIDS_QUIZ_QUESTIONS[0],
    adab: KIDS_ADAB_HABITS[adabIdx] || KIDS_ADAB_HABITS[0],
    challengeNumber,
  };
}

export interface KidsQuickChallengeStatus {
  dateKey: string;
  quizId: string;
  selectedOption: number | null;
  solvedCorrectly: boolean;
}

export function loadTodayKidsQuickChallengeStatus(
  dateKey: string = getTodayKey()
): KidsQuickChallengeStatus {
  const {quiz} = getDailyKidsChallengeContent(dateKey);
  try {
    const raw = localStorage.getItem(KIDS_QUICK_CHALLENGE_KEY);
    if (!raw) {
      return {dateKey, quizId: quiz.id, selectedOption: null, solvedCorrectly: false};
    }
    const parsed = JSON.parse(raw) as Partial<KidsQuickChallengeStatus>;
    if (parsed.dateKey !== dateKey || parsed.quizId !== quiz.id) {
      return {dateKey, quizId: quiz.id, selectedOption: null, solvedCorrectly: false};
    }
    return {
      dateKey,
      quizId: quiz.id,
      selectedOption: typeof parsed.selectedOption === 'number' ? parsed.selectedOption : null,
      solvedCorrectly: Boolean(parsed.solvedCorrectly),
    };
  } catch {
    return {dateKey, quizId: quiz.id, selectedOption: null, solvedCorrectly: false};
  }
}

export function submitTodayKidsQuickChallenge(
  selectedOption: number,
  dateKey: string = getTodayKey()
): {
  status: KidsQuickChallengeStatus;
  awardedStar: boolean;
} {
  const {quiz} = getDailyKidsChallengeContent(dateKey);
  const existing = loadTodayKidsQuickChallengeStatus(dateKey);
  if (existing.selectedOption !== null) {
    return {status: existing, awardedStar: false};
  }

  const isCorrect = selectedOption === quiz.correctIndex;
  const status: KidsQuickChallengeStatus = {
    dateKey,
    quizId: quiz.id,
    selectedOption,
    solvedCorrectly: isCorrect,
  };

  try {
    localStorage.setItem(KIDS_QUICK_CHALLENGE_KEY, JSON.stringify(status));
  } catch {
    // ignore
  }

  let awardedStar = false;
  if (isCorrect) {
    const progress = loadKidsProgress();
    const today = getTodayKey();
    const prevDaily =
      progress.dailyActivity.dateKey === today
        ? progress.dailyActivity
        : {dateKey: today, lessonsCount: 0, quizzesCount: 0};

    persistAndEvaluateKidsProgress(
      {
        ...progress,
        bonusQuizStars: progress.bonusQuizStars + 1,
        kidsQuizTotalCorrect: progress.kidsQuizTotalCorrect + 1,
        dailyActivity: {
          dateKey: today,
          lessonsCount: prevDaily.lessonsCount + 1,
          quizzesCount: prevDaily.quizzesCount,
        },
      },
      {markTodayActive: true}
    );
    awardedStar = true;
  }

  return {status, awardedStar};
}

export function hasCompletedTodayKidsChallenge(): boolean {
  const progress = loadKidsProgress();
  const summary = computeAchievementSummary(progress);
  const today = getTodayKey();
  const quickSolved = loadTodayKidsQuickChallengeStatus(today).selectedOption !== null;
  const didQuizToday =
    progress.dailyActivity.dateKey === today && progress.dailyActivity.quizzesCount >= 1;
  return (didQuizToday || quickSolved) && summary.dailyChestClaimedToday;
}

export function buildKidsReminderPayload(
  dateKey: string,
  focus: KidsReminderFocus,
  dayIndex: number
): {
  title: string;
  body: string;
  targetTab: AppTab;
  kidsQuery: string;
} {
  const {quiz, adab} = getDailyKidsChallengeContent(dateKey);
  const progress = loadKidsProgress();
  const summary = computeAchievementSummary(progress);
  const kidName = progress.playerName.trim() || 'সোনামণি';
  const streakNote =
    summary.currentStreak > 0
      ? ` (টানা ${toBengaliDigits(summary.currentStreak)} দিনের স্ট্রিক ধরে রাখো!)`
      : '';

  const effectiveMode: Exclude<KidsReminderFocus, 'mixed'> =
    focus === 'mixed'
      ? dayIndex % 3 === 0
        ? 'quiz'
        : dayIndex % 3 === 1
          ? 'challenge'
          : 'sunnah'
      : focus;

  if (effectiveMode === 'quiz') {
    const shortQ =
      quiz.questionBn.length > 78 ? `${quiz.questionBn.slice(0, 75)}...` : quiz.questionBn;
    return {
      title: `${kidName}-এর আজকের ইসলামি কুইজ চ্যালেঞ্জ!`,
      body: `প্রশ্ন (${quiz.topic}): ${shortQ} উত্তর দিয়ে পয়েন্ট ও স্টার জিতে নাও!${streakNote}`,
      targetTab: 'kids',
      kidsQuery: 'কুইজ',
    };
  }

  if (effectiveMode === 'sunnah') {
    return {
      title: `আজকের ছোটদের সুন্নাহ চ্যালেঞ্জ: ${adab.titleBn}`,
      body: `${adab.duaOrSunnahBn} — এই সুন্নাহটি আমল করে +${toBengaliDigits(adab.stars)}★ অর্জন করো!`,
      targetTab: 'kids',
      kidsQuery: 'আদব',
    };
  }

  return {
    title: `আজকের ৩টি চ্যালেঞ্জ ও +২৫ বোনাস পয়েন্ট!`,
    body: `${kidName}, আজকের দৈনিক লক্ষ্য ও কুইজ শেষ করলেই পাবে +২৫ পয়েন্ট ও +২★ এবং লিডারবোর্ডে এগিয়ে যাওয়ার সুযোগ!`,
    targetTab: 'kids',
    kidsQuery: 'অর্জন',
  };
}

function resolveFallbackContext(context?: SmartScheduleContext): {
  city: CityLocation;
  mazhab: MazhabType;
  method: CalculationMethodKey;
  use24Hour: boolean;
  alarmConfig?: PrayerAlarmConfig;
  ramadanAlarmConfig?: RamadanAlarmConfig;
} {
  let storedCityId = 'dhaka';
  let customGpsCity: CityLocation | null = null;
  let mazhab: MazhabType = 'hanafi';
  let method: CalculationMethodKey = 'Karachi';
  let use24Hour = false;
  let alarmConfig: PrayerAlarmConfig | undefined;
  let ramadanAlarmConfig: RamadanAlarmConfig | undefined;

  try {
    const raw = localStorage.getItem('noor_user_prefs');
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed.cityId) storedCityId = parsed.cityId;
      if (parsed.customGpsCity) customGpsCity = parsed.customGpsCity;
      if (parsed.mazhab) mazhab = parsed.mazhab;
      if (parsed.method) method = parsed.method;
      if (typeof parsed.use24Hour === 'boolean') use24Hour = parsed.use24Hour;
      if (parsed.alarmConfig) alarmConfig = parsed.alarmConfig;
      if (parsed.ramadanAlarmConfig) ramadanAlarmConfig = parsed.ramadanAlarmConfig;
    }
  } catch {
    // ignore
  }

  const city =
    context?.city ||
    customGpsCity ||
    PRESET_CITIES.find((c) => c.id === storedCityId) ||
    PRESET_CITIES[0];

  return {
    city,
    mazhab: context?.mazhab || mazhab,
    method: context?.method || method,
    use24Hour: context?.use24Hour ?? use24Hour,
    alarmConfig: context?.alarmConfig || alarmConfig,
    ramadanAlarmConfig: context?.ramadanAlarmConfig || ramadanAlarmConfig,
  };
}

export async function cancelTodayKidsReminderIfCompleted(): Promise<void> {
  const config = loadKidsDailyReminderConfig();
  if (!config.enabled || !config.skipIfCompletedToday) return;
  if (!hasCompletedTodayKidsChallenge()) return;
  const native = getCapacitorLocalNotifPlugin();
  if (!native?.cancel) return;
  try {
    await native.cancel({notifications: [{id: 4001}]});
  } catch {
    // ignore
  }
}

async function ensureKidsChannel(
  native: NonNullable<ReturnType<typeof getCapacitorLocalNotifPlugin>>
): Promise<void> {
  await safeDeleteLegacyChannel(native, LEGACY_KIDS_CHANNEL_ID);
  await native.createChannel?.({
    id: KIDS_CHANNEL_ID,
    name: 'ছোটদের দৈনিক কুইজ ও চ্যালেঞ্জ',
    description: 'শিশুদের জন্য প্রতিদিন নতুন ইসলামি কুইজ ও চ্যালেঞ্জ রিমাইন্ডার',
    importance: 4,
    visibility: 1,
    vibration: true,
    lights: true,
    lightColor: '#F59E0B',
    sound: 'noor_gentle_bell.wav',
  });
}

/**
 * Schedules 14-day native push reminders for Kids Daily Quiz & Challenge (IDs 4001..4014).
 * Strictly honors Quiet Hours and 30-min spacing around prayer alarms.
 */
export async function syncNativeKidsDailySchedule(
  config: KidsDailyReminderConfig,
  timeZone?: string,
  context?: SmartScheduleContext
): Promise<boolean> {
  const native = getCapacitorLocalNotifPlugin();
  if (!native?.schedule) return false;

  const idsToManage = Array.from({length: 16}, (_, idx) => ({id: 4001 + idx}));
  try {
    await native.cancel?.({notifications: idsToManage});
  } catch {
    // ignore
  }

  if (!config.enabled) return true;

  const perm = await getReminderPermissionStatus();
  if (perm !== 'granted') return false;

  try {
    await ensureKidsChannel(native);

    const now = new Date();
    const smartConfig = loadSmartNotificationConfig();
    const resolvedCtx = resolveFallbackContext(context);
    const effectiveTz = timeZone || resolvedCtx.city.timeZone;
    const completedToday = config.skipIfCompletedToday && hasCompletedTodayKidsChallenge();
    const notifications: Array<Record<string, unknown>> = [];

    for (let i = 0; i < KIDS_HORIZON_DAYS; i += 1) {
      if (i === 0 && completedToday) continue;

      const targetDay = addCalendarDaysInTimeZone(now, i, effectiveTz);
      const targetDate = buildDateInTimeZone(targetDay, config.hour, config.minute, effectiveTz);

      const daySchedule = calculatePrayerSchedule(
        resolvedCtx.city,
        targetDate,
        resolvedCtx.mazhab,
        resolvedCtx.method,
        resolvedCtx.use24Hour
      );

      const resolvedTime = resolveSmartReminderDate(
        targetDate,
        daySchedule,
        smartConfig,
        effectiveTz,
        resolvedCtx.alarmConfig,
        resolvedCtx.ramadanAlarmConfig,
        {fallbackAfterFajr: true}
      );

      if (!resolvedTime.date || resolvedTime.date.getTime() <= now.getTime() + 15000) {
        continue;
      }

      const dayKey = getPaddedDateKey(resolvedTime.date, effectiveTz);
      const payload = buildKidsReminderPayload(dayKey, config.focus, i);

      notifications.push({
        id: 4001 + i,
        title: payload.title,
        body: payload.body,
        channelId: KIDS_CHANNEL_ID,
        sound: 'noor_gentle_bell.wav',
        smallIcon: 'ic_noor_notif',
        largeIcon: 'noor_notif_logo',
        iconColor: '#D97706',
        schedule: {at: resolvedTime.date, allowWhileIdle: true},
        extra: {
          targetTab: payload.targetTab,
          kidsQuery: payload.kidsQuery,
        },
      });
    }

    if (notifications.length > 0) {
      await native.schedule({notifications});
    }
    return true;
  } catch (err) {
    console.warn('[NoorNotif] Failed to sync kids reminder schedule:', err);
    return false;
  }
}

async function dispatchKidsNotification(
  title: string,
  body: string,
  kidsQuery: string,
  isTest = false
): Promise<boolean> {
  const native = getCapacitorLocalNotifPlugin();
  if (native?.schedule) {
    try {
      const perm = await requestDailyReminderPermission();
      if (perm !== 'granted') return false;
      await ensureKidsChannel(native);
      await native.schedule({
        notifications: [
          {
            id: isTest ? 4099 : 4098,
            title,
            body,
            channelId: KIDS_CHANNEL_ID,
            sound: 'noor_gentle_bell.wav',
            smallIcon: 'ic_noor_notif',
            largeIcon: 'noor_notif_logo',
            iconColor: '#D97706',
            schedule: {at: new Date(Date.now() + 1500), allowWhileIdle: true},
            extra: {
              targetTab: 'kids' as AppTab,
              kidsQuery,
            },
          },
        ],
      });
      return true;
    } catch (err) {
      console.warn('[NoorNotif] Failed to dispatch kids notification:', err);
      return false;
    }
  }

  if (typeof window === 'undefined' || !('Notification' in window)) return false;
  const perm = await requestDailyReminderPermission();
  if (perm !== 'granted') return false;

  try {
    if ('serviceWorker' in navigator) {
      const reg = await navigator.serviceWorker.getRegistration();
      if (reg?.showNotification) {
        await reg.showNotification(title, {
          body,
          icon: '/pwa-192x192.png',
          badge: '/pwa-notif-badge.png',
          tag: isTest ? 'noor-kids-daily-test' : 'noor-kids-daily-challenge',
          data: {targetTab: 'kids', kidsQuery},
        });
        return true;
      }
    }

    const notif = new Notification(title, {
      body,
      icon: '/pwa-192x192.png',
      badge: '/pwa-notif-badge.png',
      tag: isTest ? 'noor-kids-daily-test' : 'noor-kids-daily-challenge',
    });
    notif.onclick = () => {
      try {
        window.focus();
        window.dispatchEvent(
          new CustomEvent(KIDS_NOTIFICATION_NAV_EVENT, {
            detail: {kidsQuery},
          })
        );
        notif.close();
      } catch {
        // ignore
      }
    };
    return true;
  } catch {
    return false;
  }
}

export async function sendTestKidsReminderNotification(
  config: KidsDailyReminderConfig,
  timeZone?: string
): Promise<boolean> {
  const todayKey = getPaddedDateKey(new Date(), timeZone);
  const payload = buildKidsReminderPayload(todayKey, config.focus, 0);
  return dispatchKidsNotification(payload.title, payload.body, payload.kidsQuery, true);
}

export async function checkAndTriggerWebKidsReminder(
  config: KidsDailyReminderConfig,
  now: Date,
  timeZone?: string,
  context?: SmartScheduleContext
): Promise<void> {
  if (!config.enabled) return;
  if (isNativeNotificationPluginAvailable()) return;
  if (typeof window === 'undefined' || !('Notification' in window)) return;
  if (Notification.permission !== 'granted') return;

  const todayKey = getPaddedDateKey(now, timeZone);

  try {
    if (localStorage.getItem(KIDS_REMINDER_WEB_FIRED_KEY) === todayKey) return;
  } catch {
    return;
  }

  if (config.skipIfCompletedToday && hasCompletedTodayKidsChallenge()) {
    return;
  }

  const smartConfig = loadSmartNotificationConfig();
  const resolvedCtx = resolveFallbackContext(context);
  const effectiveTz = timeZone || resolvedCtx.city.timeZone;
  const schedule =
    context?.todaySchedule ||
    calculatePrayerSchedule(
      resolvedCtx.city,
      now,
      resolvedCtx.mazhab,
      resolvedCtx.method,
      resolvedCtx.use24Hour
    );

  if (isWithinQuietHours(now, schedule.fajr, smartConfig, effectiveTz)) {
    return;
  }

  const desiredToday = buildDateInTimeZone(now, config.hour, config.minute, effectiveTz);
  const resolved = resolveSmartReminderDate(
    desiredToday,
    schedule,
    smartConfig,
    effectiveTz,
    resolvedCtx.alarmConfig,
    resolvedCtx.ramadanAlarmConfig,
    {fallbackAfterFajr: true}
  );
  if (!resolved.date || now.getTime() < resolved.date.getTime()) return;

  const lockKey = `kids:${todayKey}`;
  if (inFlightKidsWebReminders.has(lockKey)) return;
  inFlightKidsWebReminders.add(lockKey);
  try {
    const dayNum = Number(todayKey.slice(-2)) || 0;
    const payload = buildKidsReminderPayload(todayKey, config.focus, dayNum);
    const sent = await dispatchKidsNotification(payload.title, payload.body, payload.kidsQuery, false);
    if (sent) {
      try {
        localStorage.setItem(KIDS_REMINDER_WEB_FIRED_KEY, todayKey);
      } catch {
        // ignore
      }
    }
  } finally {
    inFlightKidsWebReminders.delete(lockKey);
  }
}

export function formatKidsReminderTimeBn(hour: number, minute: number): string {
  return formatReminderTimeBn(hour, minute);
}
