import {KIDS_ADAB_HABITS, KIDS_WUDU_STEPS} from '../data/kidsIslamicData';
import {toBengaliDigits} from './bengali';

export const KIDS_PROGRESS_KEY = 'noor_kids_progress_v1';
export const QAIDA_COMPLETED_KEY = 'noor_qaida_completed_lessons_v1';
export const KIDS_ACHIEVEMENT_EVENT = 'noor-kids-achievement-updated';

export interface KidsDailyActivitySnapshot {
  dateKey: string;
  lessonsCount: number; // kalima / surah / dua / story / wudu completed today
  quizzesCount: number; // kids quiz or main quiz rounds completed today
}

export interface KidsProgressState {
  dateKey: string;
  doneHabitsToday: Record<string, boolean>;
  quizBestScore: number;
  bonusQuizStars: number;
  storiesReadIds: string[];
  memorizedSurahIds: string[];
  memorizedDuaIds: string[];
  practicedWuduIds: string[];
  // Gamified achievement fields (backward-compatible)
  memorizedKalimaIds: string[];
  kidsQuizRoundsCompleted: number;
  kidsQuizTotalCorrect: number;
  kidsQuizHighRounds: number;
  mainQuizRoundsCompleted: number;
  mainQuizTotalCorrect: number;
  mainQuizHighAccuracyRounds: number;
  activeDates: string[];
  dailyQuestBonusDates: string[];
  dailyActivity: KidsDailyActivitySnapshot;
  unlockedMedalTimestamps: Record<string, number>;
}

export type MedalTier = 'bronze' | 'silver' | 'gold' | 'emerald';

export type MedalIconKey =
  | 'sparkles'
  | 'shield'
  | 'book'
  | 'heart'
  | 'droplets'
  | 'sunnah'
  | 'compass'
  | 'help'
  | 'trophy'
  | 'graduation'
  | 'flame'
  | 'crown';

export interface KidsAchievementMedal {
  id: string;
  titleBn: string;
  categoryBn: string;
  tier: MedalTier;
  icon: MedalIconKey;
  descriptionBn: string;
  criteriaBn: string;
  progressCurrent: number;
  progressTarget: number;
  unlocked: boolean;
  unlockedAt?: number;
}

export interface KidsDailyMission {
  id: 'habits' | 'learning' | 'quiz';
  titleBn: string;
  current: number;
  target: number;
  completed: boolean;
}

export interface KidsLevelRank {
  levelNo: number;
  titleBn: string;
  subtitleBn: string;
  minPoints: number;
  nextPoints: number | null;
  nextTitleBn: string | null;
}

export interface KidsAchievementSummary {
  totalPoints: number;
  totalStars: number;
  todayAdabStars: number;
  completedAdabCount: number;
  qaidaCompletedCount: number;
  currentStreak: number;
  bestStreak: number;
  level: KidsLevelRank;
  levelProgressPct: number;
  pointsToNextLevel: number;
  medals: KidsAchievementMedal[];
  unlockedMedalCount: number;
  dailyMissions: KidsDailyMission[];
  dailyMissionsCompletedCount: number;
  dailyChestClaimedToday: boolean;
}

export const KIDS_LEVEL_RANKS: Omit<KidsLevelRank, 'nextPoints' | 'nextTitleBn'>[] = [
  {
    levelNo: 1,
    titleBn: 'নবীন শিক্ষার্থী',
    subtitleBn: 'সুন্দর সূচনা · জ্ঞানের প্রথম ধাপ',
    minPoints: 0,
  },
  {
    levelNo: 2,
    titleBn: 'সত্যবাদী বন্ধু',
    subtitleBn: 'সততা ও দৈনন্দিন সুন্নাহর সাথী',
    minPoints: 100,
  },
  {
    levelNo: 3,
    titleBn: 'সুন্নাহ তারকা',
    subtitleBn: 'নিয়মিত আমল ও দোয়ার উজ্জ্বল তারা',
    minPoints: 250,
  },
  {
    levelNo: 4,
    titleBn: 'জ্ঞানের আলোকবর্তিকা',
    subtitleBn: 'কুরআন, হাদিস ও কুইজে পারদর্শী',
    minPoints: 500,
  },
  {
    levelNo: 5,
    titleBn: 'নূরের মশাল',
    subtitleBn: 'আদর্শ চরিত্র ও নিয়মিত অধ্যবসায়ী',
    minPoints: 850,
  },
  {
    levelNo: 6,
    titleBn: 'নূর-ই-দ্বীন চ্যাম্পিয়ন',
    subtitleBn: 'সর্বোচ্চ সম্মাননা ও গৌরবময় অর্জন',
    minPoints: 1300,
  },
];

export function getTodayKey(date: Date = new Date()): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(
    date.getDate()
  ).padStart(2, '0')}`;
}

function parseDateKey(dateKey: string): Date | null {
  const parts = dateKey.split('-').map((n) => Number(n));
  if (parts.length !== 3 || parts.some((n) => !Number.isFinite(n))) return null;
  return new Date(parts[0], parts[1] - 1, parts[2]);
}

function addDaysKey(dateKey: string, delta: number): string {
  const dt = parseDateKey(dateKey) || new Date();
  dt.setDate(dt.getDate() + delta);
  return getTodayKey(dt);
}

export function loadQaidaCompletedCount(): number {
  try {
    const raw = localStorage.getItem(QAIDA_COMPLETED_KEY);
    if (!raw) return 0;
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.length : 0;
  } catch {
    return 0;
  }
}

function createEmptyProgress(today: string): KidsProgressState {
  return {
    dateKey: today,
    doneHabitsToday: {},
    quizBestScore: 0,
    bonusQuizStars: 0,
    storiesReadIds: [],
    memorizedSurahIds: [],
    memorizedDuaIds: [],
    practicedWuduIds: [],
    memorizedKalimaIds: [],
    kidsQuizRoundsCompleted: 0,
    kidsQuizTotalCorrect: 0,
    kidsQuizHighRounds: 0,
    mainQuizRoundsCompleted: 0,
    mainQuizTotalCorrect: 0,
    mainQuizHighAccuracyRounds: 0,
    activeDates: [],
    dailyQuestBonusDates: [],
    dailyActivity: {
      dateKey: today,
      lessonsCount: 0,
      quizzesCount: 0,
    },
    unlockedMedalTimestamps: {},
  };
}

export function loadKidsProgress(): KidsProgressState {
  const today = getTodayKey();
  try {
    const raw = localStorage.getItem(KIDS_PROGRESS_KEY);
    if (!raw) return createEmptyProgress(today);
    const parsed = JSON.parse(raw) as Partial<KidsProgressState>;
    const isSameDay = parsed.dateKey === today;
    const parsedDaily =
      parsed.dailyActivity && parsed.dailyActivity.dateKey === today
        ? {
            dateKey: today,
            lessonsCount: Number(parsed.dailyActivity.lessonsCount) || 0,
            quizzesCount: Number(parsed.dailyActivity.quizzesCount) || 0,
          }
        : {dateKey: today, lessonsCount: 0, quizzesCount: 0};

    return {
      dateKey: today,
      doneHabitsToday: isSameDay && parsed.doneHabitsToday ? parsed.doneHabitsToday : {},
      quizBestScore: Number(parsed.quizBestScore) || 0,
      bonusQuizStars: Number(parsed.bonusQuizStars) || 0,
      storiesReadIds: Array.isArray(parsed.storiesReadIds) ? parsed.storiesReadIds : [],
      memorizedSurahIds: Array.isArray(parsed.memorizedSurahIds) ? parsed.memorizedSurahIds : [],
      memorizedDuaIds: Array.isArray(parsed.memorizedDuaIds) ? parsed.memorizedDuaIds : [],
      practicedWuduIds: Array.isArray(parsed.practicedWuduIds) ? parsed.practicedWuduIds : [],
      memorizedKalimaIds: Array.isArray(parsed.memorizedKalimaIds) ? parsed.memorizedKalimaIds : [],
      kidsQuizRoundsCompleted: Number(parsed.kidsQuizRoundsCompleted) || 0,
      kidsQuizTotalCorrect: Number(parsed.kidsQuizTotalCorrect) || 0,
      kidsQuizHighRounds: Number(parsed.kidsQuizHighRounds) || 0,
      mainQuizRoundsCompleted: Number(parsed.mainQuizRoundsCompleted) || 0,
      mainQuizTotalCorrect: Number(parsed.mainQuizTotalCorrect) || 0,
      mainQuizHighAccuracyRounds: Number(parsed.mainQuizHighAccuracyRounds) || 0,
      activeDates: Array.isArray(parsed.activeDates)
        ? Array.from(new Set(parsed.activeDates.filter((d): d is string => typeof d === 'string'))).sort()
        : [],
      dailyQuestBonusDates: Array.isArray(parsed.dailyQuestBonusDates)
        ? Array.from(new Set(parsed.dailyQuestBonusDates.filter((d): d is string => typeof d === 'string')))
        : [],
      dailyActivity: parsedDaily,
      unlockedMedalTimestamps:
        parsed.unlockedMedalTimestamps && typeof parsed.unlockedMedalTimestamps === 'object'
          ? parsed.unlockedMedalTimestamps
          : {},
    };
  } catch {
    return createEmptyProgress(today);
  }
}

export function computeStreakStats(activeDates: string[]): {
  currentStreak: number;
  bestStreak: number;
} {
  if (activeDates.length === 0) return {currentStreak: 0, bestStreak: 0};
  const dateSet = new Set(activeDates);
  const sorted = Array.from(dateSet).sort();
  const today = getTodayKey();
  const yesterday = addDaysKey(today, -1);

  let currentStreak = 0;
  let cursor = dateSet.has(today) ? today : dateSet.has(yesterday) ? yesterday : '';
  while (cursor && dateSet.has(cursor)) {
    currentStreak += 1;
    cursor = addDaysKey(cursor, -1);
  }

  let bestStreak = 0;
  let running = 0;
  let prevKey = '';
  for (const key of sorted) {
    if (!prevKey || addDaysKey(prevKey, 1) === key) {
      running += 1;
    } else {
      running = 1;
    }
    if (running > bestStreak) {
      bestStreak = running;
    }
    prevKey = key;
  }

  return {currentStreak, bestStreak: Math.max(bestStreak, currentStreak)};
}

function getLevelInfo(points: number): {
  level: KidsLevelRank;
  levelProgressPct: number;
  pointsToNextLevel: number;
} {
  let idx = 0;
  for (let i = KIDS_LEVEL_RANKS.length - 1; i >= 0; i -= 1) {
    if (points >= KIDS_LEVEL_RANKS[i].minPoints) {
      idx = i;
      break;
    }
  }
  const current = KIDS_LEVEL_RANKS[idx];
  const next = KIDS_LEVEL_RANKS[idx + 1] || null;
  if (!next) {
    return {
      level: {...current, nextPoints: null, nextTitleBn: null},
      levelProgressPct: 100,
      pointsToNextLevel: 0,
    };
  }
  const span = Math.max(1, next.minPoints - current.minPoints);
  const pct = Math.min(100, Math.max(0, Math.round(((points - current.minPoints) / span) * 100)));
  return {
    level: {...current, nextPoints: next.minPoints, nextTitleBn: next.titleBn},
    levelProgressPct: pct,
    pointsToNextLevel: Math.max(0, next.minPoints - points),
  };
}

export function computeAchievementSummary(
  progress: KidsProgressState,
  qaidaOverrideCount?: number
): KidsAchievementSummary {
  const today = getTodayKey();
  const qaidaCompletedCount =
    typeof qaidaOverrideCount === 'number' ? qaidaOverrideCount : loadQaidaCompletedCount();

  const todayAdabStars = KIDS_ADAB_HABITS.reduce(
    (sum, item) => sum + (progress.doneHabitsToday[item.id] ? item.stars : 0),
    0
  );
  const completedAdabCount = KIDS_ADAB_HABITS.filter((item) =>
    Boolean(progress.doneHabitsToday[item.id])
  ).length;

  const wuduAllDone = progress.practicedWuduIds.length === KIDS_WUDU_STEPS.length;
  const dailyChestClaimedToday = progress.dailyQuestBonusDates.includes(today);

  const totalPoints =
    todayAdabStars * 10 +
    progress.dailyQuestBonusDates.length * 25 +
    progress.memorizedKalimaIds.length * 20 +
    progress.memorizedSurahIds.length * 30 +
    progress.memorizedDuaIds.length * 20 +
    progress.practicedWuduIds.length * 5 +
    (wuduAllDone ? 20 : 0) +
    progress.storiesReadIds.length * 20 +
    progress.kidsQuizTotalCorrect * 10 +
    progress.kidsQuizRoundsCompleted * 15 +
    progress.mainQuizTotalCorrect * 10 +
    progress.mainQuizRoundsCompleted * 20 +
    qaidaCompletedCount * 25;

  const totalStars =
    todayAdabStars +
    progress.storiesReadIds.length * 2 +
    progress.memorizedSurahIds.length * 3 +
    progress.memorizedDuaIds.length * 2 +
    progress.memorizedKalimaIds.length * 2 +
    (wuduAllDone ? 3 : 0) +
    progress.bonusQuizStars +
    qaidaCompletedCount * 2 +
    Math.min(25, progress.mainQuizHighAccuracyRounds * 3 + progress.mainQuizRoundsCompleted) +
    progress.dailyQuestBonusDates.length * 2;

  const {currentStreak, bestStreak} = computeStreakStats(progress.activeDates);
  const {level, levelProgressPct, pointsToNextLevel} = getLevelInfo(totalPoints);

  const todayLessonsCount =
    progress.dailyActivity.dateKey === today ? progress.dailyActivity.lessonsCount : 0;
  const todayQuizzesCount =
    progress.dailyActivity.dateKey === today ? progress.dailyActivity.quizzesCount : 0;

  const dailyMissions: KidsDailyMission[] = [
    {
      id: 'habits',
      titleBn: 'আজ কমপক্ষে ২টি সুন্নাহ ও আদব আমল করো',
      current: Math.min(2, completedAdabCount),
      target: 2,
      completed: completedAdabCount >= 2,
    },
    {
      id: 'learning',
      titleBn: 'আজ ১টি কালেমা, সূরা, দোয়া বা গল্প পড়ো',
      current: Math.min(1, todayLessonsCount),
      target: 1,
      completed: todayLessonsCount >= 1,
    },
    {
      id: 'quiz',
      titleBn: 'আজ ১টি কুইজ রাউন্ড সম্পন্ন করো',
      current: Math.min(1, todayQuizzesCount),
      target: 1,
      completed: todayQuizzesCount >= 1,
    },
  ];
  const dailyMissionsCompletedCount = dailyMissions.filter((m) => m.completed).length;

  const totalAnyItemsCompleted =
    completedAdabCount +
    progress.memorizedKalimaIds.length +
    progress.memorizedSurahIds.length +
    progress.memorizedDuaIds.length +
    progress.storiesReadIds.length +
    progress.practicedWuduIds.length +
    progress.kidsQuizRoundsCompleted +
    progress.mainQuizRoundsCompleted;

  const totalQuizRounds = progress.kidsQuizRoundsCompleted + progress.mainQuizRoundsCompleted;
  const highQuizRounds = progress.kidsQuizHighRounds + progress.mainQuizHighAccuracyRounds;

  const rawMedals: Omit<KidsAchievementMedal, 'unlocked' | 'unlockedAt'>[] = [
    {
      id: 'first-step',
      titleBn: 'প্রথম আলোর তারা',
      categoryBn: 'সূচনা',
      tier: 'bronze',
      icon: 'sparkles',
      descriptionBn: 'ইসলামি শিক্ষা বা কুইজের যেকোনো ১টি কাজ সফলভাবে শুরু করা।',
      criteriaBn: 'যেকোনো ১টি পাঠ, সুন্নাহ বা কুইজ সম্পন্ন',
      progressCurrent: Math.min(1, totalAnyItemsCompleted),
      progressTarget: 1,
    },
    {
      id: 'kalima-guardian',
      titleBn: 'ঈমানের কালেমা সাথী',
      categoryBn: 'কালেমা ও ঈমান',
      tier: 'silver',
      icon: 'shield',
      descriptionBn: 'প্রিয় কালেমা ও ঈমানের ঘোষণাগুলো যত্ন করে মুখস্থ করা।',
      criteriaBn: 'কমপক্ষে ৩টি কালেমা মুখস্থ চিহ্নিত করা',
      progressCurrent: Math.min(3, progress.memorizedKalimaIds.length),
      progressTarget: 3,
    },
    {
      id: 'surah-hafiz',
      titleBn: 'সূরা হাফেয জুনিয়র',
      categoryBn: 'কুরআন তিলাওয়াত',
      tier: 'gold',
      icon: 'book',
      descriptionBn: 'ছোট ছোট পবিত্র সূরাগুলো অর্থসহ শুদ্ধভাবে মুখস্থ করা।',
      criteriaBn: 'কমপক্ষে ৩টি ছোট সূরা মুখস্থ করা',
      progressCurrent: Math.min(3, progress.memorizedSurahIds.length),
      progressTarget: 3,
    },
    {
      id: 'dua-friend',
      titleBn: 'দোয়ার প্রিয় বন্ধু',
      categoryBn: 'মাসনূন দোয়া',
      tier: 'silver',
      icon: 'heart',
      descriptionBn: 'প্রতিদিনের কাজ আল্লাহর নামে ও দোয়ার মাধ্যমে শুরু করা।',
      criteriaBn: 'কমপক্ষে ৫টি দৈনন্দিন দোয়া মুখস্থ করা',
      progressCurrent: Math.min(5, progress.memorizedDuaIds.length),
      progressTarget: 5,
    },
    {
      id: 'wudu-champion',
      titleBn: 'পবিত্র অজু চ্যাম্পিয়ন',
      categoryBn: 'ইবাদত',
      tier: 'emerald',
      icon: 'droplets',
      descriptionBn: 'ধারাবাহিকভাবে অজুর সবগুলো সুন্নাহ ও ফরজ ধাপ অনুশীলন।',
      criteriaBn: `অজুর সবগুলো (${toBengaliDigits(KIDS_WUDU_STEPS.length)}টি) ধাপ সম্পন্ন`,
      progressCurrent: Math.min(KIDS_WUDU_STEPS.length, progress.practicedWuduIds.length),
      progressTarget: KIDS_WUDU_STEPS.length,
    },
    {
      id: 'sunnah-hero',
      titleBn: 'সুন্নাহ ও আদবের তারা',
      categoryBn: 'চরিত্র ও আমল',
      tier: 'gold',
      icon: 'sunnah',
      descriptionBn: 'সালাম, সত্যবাদিতা ও সুন্দর আচরণের দৈনন্দিন আমল করা।',
      criteriaBn: 'একদিনে অন্তত ৫টি সুন্নাহ ও আদব সম্পন্ন',
      progressCurrent: Math.min(5, completedAdabCount),
      progressTarget: 5,
    },
    {
      id: 'story-explorer',
      titleBn: 'সীরাত ও গল্প অভিযাত্রী',
      categoryBn: 'গল্প',
      tier: 'silver',
      icon: 'compass',
      descriptionBn: 'নবী-রাসূল ও সাহাবীদের শিক্ষামূলক গল্প পড়ে আদর্শ শেখা।',
      criteriaBn: 'কমপক্ষে ৫টি শিক্ষামূলক গল্প পড়া সম্পন্ন',
      progressCurrent: Math.min(5, progress.storiesReadIds.length),
      progressTarget: 5,
    },
    {
      id: 'quiz-star',
      titleBn: 'কুইজ মেধা পদক',
      categoryBn: 'কুইজ',
      tier: 'bronze',
      icon: 'help',
      descriptionBn: 'আনন্দের সাথে ইসলামিক কুইজে অংশ নিয়ে মেধা যাচাই করা।',
      criteriaBn: 'কমপক্ষে ১টি কুইজ রাউন্ড সম্পন্ন করা',
      progressCurrent: Math.min(1, totalQuizRounds),
      progressTarget: 1,
    },
    {
      id: 'quiz-master',
      titleBn: 'জ্ঞানের কুইজ মাস্টার',
      categoryBn: 'কুইজ চ্যাম্পিয়ন',
      tier: 'gold',
      icon: 'trophy',
      descriptionBn: 'ছোটদের বা বড়দের ইসলামিক কুইজে ধারাবাহিক চমৎকার স্কোর।',
      criteriaBn: '৮০%+ সঠিক উত্তরসহ ৩টি কুইজ রাউন্ড জয়',
      progressCurrent: Math.min(3, highQuizRounds),
      progressTarget: 3,
    },
    {
      id: 'qaida-scholar',
      titleBn: 'নূরানি ক্বায়দা বন্ধু',
      categoryBn: 'ক্বায়দা ও তাজবিদ',
      tier: 'emerald',
      icon: 'graduation',
      descriptionBn: 'আরবি হরফ, মাখরাজ ও নূরানি ক্বায়দার পাঠ সুন্দরভাবে শেখা।',
      criteriaBn: 'নূরানি ক্বায়দার কমপক্ষে ৩টি পাঠ সম্পন্ন',
      progressCurrent: Math.min(3, qaidaCompletedCount),
      progressTarget: 3,
    },
    {
      id: 'streak-3',
      titleBn: 'নিয়মিত শিক্ষার্থী পদক',
      categoryBn: 'ধারাবাহিকতা',
      tier: 'gold',
      icon: 'flame',
      descriptionBn: 'টানা একাধিক দিন ইসলামিক শিক্ষা ও কুইজ চর্চা ধরে রাখা।',
      criteriaBn: 'টানা ৩ দিনের নিয়মিত অধ্যয়ন স্ট্রিক',
      progressCurrent: Math.min(3, bestStreak),
      progressTarget: 3,
    },
  ];

  const firstElevenUnlockedCount = rawMedals.filter(
    (m) => m.progressCurrent >= m.progressTarget || Boolean(progress.unlockedMedalTimestamps[m.id])
  ).length;

  const grandMedalDef: Omit<KidsAchievementMedal, 'unlocked' | 'unlockedAt'> = {
    id: 'grand-noor',
    titleBn: 'নূর-ই-দ্বীন গ্র্যান্ড ট্রফি',
    categoryBn: 'সর্বোচ্চ সম্মাননা',
    tier: 'emerald',
    icon: 'crown',
    descriptionBn: 'কালেমা, সূরা, দোয়া, সুন্নাহ ও কুইজে অসাধারণ সাফল্যের স্বীকৃতি।',
    criteriaBn: 'মোট ৭০০ পয়েন্ট ও কমপক্ষে ৬টি মেডেল অর্জন',
    progressCurrent: Math.min(6, firstElevenUnlockedCount),
    progressTarget: 6,
  };

  const medals: KidsAchievementMedal[] = [...rawMedals, grandMedalDef].map((m) => {
    const previouslyUnlocked = Boolean(progress.unlockedMedalTimestamps[m.id]);
    const meetsNow =
      m.id === 'grand-noor'
        ? totalPoints >= 700 && firstElevenUnlockedCount >= 6
        : m.progressCurrent >= m.progressTarget;
    const unlocked = previouslyUnlocked || meetsNow;
    return {
      ...m,
      progressCurrent: unlocked ? m.progressTarget : m.progressCurrent,
      unlocked,
      unlockedAt: progress.unlockedMedalTimestamps[m.id],
    };
  });

  return {
    totalPoints,
    totalStars,
    todayAdabStars,
    completedAdabCount,
    qaidaCompletedCount,
    currentStreak,
    bestStreak,
    level,
    levelProgressPct,
    pointsToNextLevel,
    medals,
    unlockedMedalCount: medals.filter((m) => m.unlocked).length,
    dailyMissions,
    dailyMissionsCompletedCount,
    dailyChestClaimedToday,
  };
}

export function persistAndEvaluateKidsProgress(
  candidate: KidsProgressState,
  options?: {markTodayActive?: boolean}
): {
  nextState: KidsProgressState;
  summary: KidsAchievementSummary;
  newlyUnlockedMedals: KidsAchievementMedal[];
  dailyChestJustUnlocked: boolean;
} {
  const today = getTodayKey();
  const prevTimestamps = candidate.unlockedMedalTimestamps || {};
  let next: KidsProgressState = {
    ...candidate,
    dateKey: today,
    dailyActivity:
      candidate.dailyActivity.dateKey === today
        ? candidate.dailyActivity
        : {dateKey: today, lessonsCount: 0, quizzesCount: 0},
  };

  if (options?.markTodayActive !== false && !next.activeDates.includes(today)) {
    next = {
      ...next,
      activeDates: [...next.activeDates, today].sort(),
    };
  }

  let summary = computeAchievementSummary(next);
  let dailyChestJustUnlocked = false;
  if (
    summary.dailyMissionsCompletedCount === summary.dailyMissions.length &&
    !next.dailyQuestBonusDates.includes(today)
  ) {
    dailyChestJustUnlocked = true;
    next = {
      ...next,
      dailyQuestBonusDates: [...next.dailyQuestBonusDates, today],
    };
    summary = computeAchievementSummary(next);
  }

  const now = Date.now();
  const nextTimestamps = {...prevTimestamps};
  const newlyUnlockedMedals: KidsAchievementMedal[] = [];

  for (const medal of summary.medals) {
    if (medal.unlocked && !nextTimestamps[medal.id]) {
      nextTimestamps[medal.id] = now;
      newlyUnlockedMedals.push({...medal, unlockedAt: now});
    }
  }

  if (newlyUnlockedMedals.length > 0) {
    next = {
      ...next,
      unlockedMedalTimestamps: nextTimestamps,
    };
    summary = computeAchievementSummary(next);
  }

  try {
    localStorage.setItem(KIDS_PROGRESS_KEY, JSON.stringify(next));
    window.dispatchEvent(new Event(KIDS_ACHIEVEMENT_EVENT));
  } catch {
    // ignore storage errors
  }

  return {nextState: next, summary, newlyUnlockedMedals, dailyChestJustUnlocked};
}

export function recordMainQuizCompletion(params: {
  score: number;
  total: number;
  accuracy: number;
}): {
  summary: KidsAchievementSummary;
  newlyUnlockedMedals: KidsAchievementMedal[];
  dailyChestJustUnlocked: boolean;
} {
  const current = loadKidsProgress();
  const today = getTodayKey();
  const isHighAccuracy = params.accuracy >= 80 && params.total >= 5;
  const prevDaily =
    current.dailyActivity.dateKey === today
      ? current.dailyActivity
      : {dateKey: today, lessonsCount: 0, quizzesCount: 0};

  const updated: KidsProgressState = {
    ...current,
    mainQuizRoundsCompleted: current.mainQuizRoundsCompleted + 1,
    mainQuizTotalCorrect: current.mainQuizTotalCorrect + Math.max(0, params.score),
    mainQuizHighAccuracyRounds: current.mainQuizHighAccuracyRounds + (isHighAccuracy ? 1 : 0),
    dailyActivity: {
      dateKey: today,
      lessonsCount: prevDaily.lessonsCount,
      quizzesCount: prevDaily.quizzesCount + 1,
    },
  };

  const result = persistAndEvaluateKidsProgress(updated, {markTodayActive: true});
  return {
    summary: result.summary,
    newlyUnlockedMedals: result.newlyUnlockedMedals,
    dailyChestJustUnlocked: result.dailyChestJustUnlocked,
  };
}

export function syncQaidaAchievementMilestones(): void {
  const current = loadKidsProgress();
  const qaidaCount = loadQaidaCompletedCount();
  if (qaidaCount <= 0) return;
  persistAndEvaluateKidsProgress(current, {markTodayActive: true});
}
