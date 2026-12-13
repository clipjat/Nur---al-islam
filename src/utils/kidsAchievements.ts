import {KIDS_ADAB_HABITS, KIDS_WUDU_STEPS} from '../data/kidsIslamicData';
import {toBengaliDigits} from './bengali';

export const KIDS_PROGRESS_KEY = 'noor_kids_progress_v1';
export const QAIDA_COMPLETED_KEY = 'noor_qaida_completed_lessons_v1';
export const KIDS_LEADERBOARD_SESSIONS_KEY = 'noor_kids_quiz_leaderboard_v1';
export const KIDS_PROFILES_BOARD_KEY = 'noor_kids_profiles_board_v1';
export const KIDS_PROFILE_SNAPSHOTS_KEY = 'noor_kids_profile_snapshots_v1';
export const KIDS_ACHIEVEMENT_EVENT = 'noor-kids-achievement-updated';

export type KidsAvatarKey = 'star' | 'crescent' | 'book' | 'trophy' | 'sparkles' | 'shield';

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
  // Leaderboard, Level Upgrade & Special Titles/Badges fields
  playerName: string;
  playerAvatar: KidsAvatarKey;
  upgradedLevelNo: number;
  unlockedTitleIds: string[];
  equippedTitleId: string;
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
  badgeLabelBn: string;
  minPoints: number;
  reqStars: number;
  reqMedals: number;
  nextPoints: number | null;
  nextTitleBn: string | null;
}

export interface KidsSpecialTitle {
  id: string;
  titleBn: string;
  badgeBn: string;
  tier: MedalTier;
  icon: MedalIconKey;
  reqStars: number;
  reqMedals: number;
  descriptionBn: string;
}

export interface KidsSpecialTitleStatus extends KidsSpecialTitle {
  unlocked: boolean;
  canUnlockNow: boolean;
  equipped: boolean;
}

export interface KidsQuizLeaderboardEntry {
  id: string;
  playerName: string;
  playerAvatar: KidsAvatarKey;
  equippedTitleBn: string;
  levelNo: number;
  topic: string;
  score: number;
  total: number;
  accuracy: number;
  maxStreak: number;
  pointsEarned: number;
  completedAt: number;
}

export interface KidsProfileLeaderboardEntry {
  profileKey: string;
  playerName: string;
  playerAvatar: KidsAvatarKey;
  levelNo: number;
  levelTitleBn: string;
  equippedTitleBn: string;
  equippedBadgeBn: string;
  totalPoints: number;
  totalStars: number;
  unlockedMedalCount: number;
  currentStreak: number;
  bestQuizScore: number;
  quizzesCompleted: number;
  updatedAt: number;
}

export interface KidsAchievementSummary {
  totalPoints: number;
  totalStars: number;
  todayAdabStars: number;
  completedAdabCount: number;
  qaidaCompletedCount: number;
  currentStreak: number;
  bestStreak: number;
  level: KidsLevelRank; // Current upgraded (active) level
  eligibleLevel: KidsLevelRank; // Highest level unlocked by points/stars/medals
  nextUpgradeLevel: KidsLevelRank | null;
  canUpgradeLevel: boolean;
  levelProgressPct: number;
  pointsToNextLevel: number;
  medals: KidsAchievementMedal[];
  unlockedMedalCount: number;
  dailyMissions: KidsDailyMission[];
  dailyMissionsCompletedCount: number;
  dailyChestClaimedToday: boolean;
  specialTitles: KidsSpecialTitleStatus[];
  equippedTitle: KidsSpecialTitleStatus;
}

export const KIDS_LEVEL_RANKS: Omit<KidsLevelRank, 'nextPoints' | 'nextTitleBn'>[] = [
  {
    levelNo: 1,
    titleBn: 'নবীন শিক্ষার্থী',
    subtitleBn: 'সুন্দর সূচনা · জ্ঞানের প্রথম ধাপ',
    badgeLabelBn: 'উদীয়মান পথিক',
    minPoints: 0,
    reqStars: 0,
    reqMedals: 0,
  },
  {
    levelNo: 2,
    titleBn: 'সত্যবাদী বন্ধু',
    subtitleBn: 'সততা ও দৈনন্দিন সুন্নাহর সাথী',
    badgeLabelBn: 'আস-সাদিক ব্যাজ',
    minPoints: 80,
    reqStars: 8,
    reqMedals: 1,
  },
  {
    levelNo: 3,
    titleBn: 'সুন্নাহ তারকা',
    subtitleBn: 'নিয়মিত আমল ও দোয়ার উজ্জ্বল তারা',
    badgeLabelBn: 'সুন্নাহ রত্ন ব্যাজ',
    minPoints: 200,
    reqStars: 18,
    reqMedals: 3,
  },
  {
    levelNo: 4,
    titleBn: 'জ্ঞানের আলোকবর্তিকা',
    subtitleBn: 'কুরআন, হাদিস ও কুইজে পারদর্শী',
    badgeLabelBn: 'ইলম মশাল ব্যাজ',
    minPoints: 420,
    reqStars: 32,
    reqMedals: 5,
  },
  {
    levelNo: 5,
    titleBn: 'নূরের মশাল',
    subtitleBn: 'আদর্শ চরিত্র ও নিয়মিত অধ্যবসায়ী',
    badgeLabelBn: 'গোল্ডেন হিলাল ব্যাজ',
    minPoints: 720,
    reqStars: 52,
    reqMedals: 8,
  },
  {
    levelNo: 6,
    titleBn: 'নূর-ই-দ্বীন চ্যাম্পিয়ন',
    subtitleBn: 'সর্বোচ্চ সম্মাননা ও গৌরবময় অর্জন',
    badgeLabelBn: 'গ্র্যান্ড ক্রাউন ব্যাজ',
    minPoints: 1100,
    reqStars: 75,
    reqMedals: 10,
  },
];

export const KIDS_SPECIAL_TITLES: KidsSpecialTitle[] = [
  {
    id: 'title-learner',
    titleBn: 'আগামীর আলোর পথিক',
    badgeBn: 'নবীন তারা',
    tier: 'bronze',
    icon: 'sparkles',
    reqStars: 0,
    reqMedals: 0,
    descriptionBn: 'ইসলামি শিক্ষা শুরু করার প্রথম সম্মানসূচক টাইটেল।',
  },
  {
    id: 'title-truthful',
    titleBn: 'আস-সাদিক জুনিয়র',
    badgeBn: 'সত্যবাদী',
    tier: 'bronze',
    icon: 'shield',
    reqStars: 8,
    reqMedals: 1,
    descriptionBn: 'সত্য কথা বলা ও প্রথম দিকের পাঠ সম্পন্ন করার টাইটেল।',
  },
  {
    id: 'title-sunnah-pearl',
    titleBn: 'সুন্নাহ মুক্তা',
    badgeBn: 'সুন্নাহ রত্ন',
    tier: 'silver',
    icon: 'sunnah',
    reqStars: 16,
    reqMedals: 2,
    descriptionBn: 'প্রতিদিনের সুন্নাহ ও আদব পালনের উজ্জ্বল স্বীকৃতি।',
  },
  {
    id: 'title-dua-keeper',
    titleBn: 'দোয়া ও যিকিরের সাথী',
    badgeBn: 'দোয়ার বন্ধু',
    tier: 'silver',
    icon: 'heart',
    reqStars: 26,
    reqMedals: 4,
    descriptionBn: 'সকাল-সন্ধ্যা ও দৈনন্দিন মাসনূন দোয়া নিয়মিত চর্চার ব্যাজ।',
  },
  {
    id: 'title-salah-hero',
    titleBn: 'অজু ও সালাতের বীর',
    badgeBn: 'নামাজী তারকা',
    tier: 'gold',
    icon: 'droplets',
    reqStars: 38,
    reqMedals: 5,
    descriptionBn: 'শুদ্ধ অজু ও পাঁচ ওয়াক্ত নামাজ শিক্ষার গৌরবময় ব্যাজ।',
  },
  {
    id: 'title-quran-lover',
    titleBn: 'কুরআনের বাগানের পাখি',
    badgeBn: 'সূরা হাফেয',
    tier: 'gold',
    icon: 'book',
    reqStars: 52,
    reqMedals: 7,
    descriptionBn: 'ছোট সূরা ও নূরানি ক্বায়দা ভালোবাসার বিশেষ সম্মাননা।',
  },
  {
    id: 'title-knowledge-crown',
    titleBn: 'ইলম ও কুইজের মুকুট',
    badgeBn: 'মেধাবী চ্যাম্প',
    tier: 'emerald',
    icon: 'trophy',
    reqStars: 68,
    reqMedals: 9,
    descriptionBn: 'সীরাত, হাদিস ও ইসলামিক কুইজে অসাধারণ দক্ষতার টাইটেল।',
  },
  {
    id: 'title-noor-legend',
    titleBn: 'নূর-ই-দ্বীন মহাতারকা',
    badgeBn: 'মহাসম্মাননা',
    tier: 'emerald',
    icon: 'crown',
    reqStars: 85,
    reqMedals: 11,
    descriptionBn: 'অর্জন ও অধ্যবসায়ের সর্বোচ্চ রাজকীয় টাইটেল ও ব্যাজ।',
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

function getDefaultKidName(): string {
  try {
    const quizPlayer = localStorage.getItem('noor_quiz_player_name_v1');
    if (quizPlayer && quizPlayer.trim()) return quizPlayer.trim();
    const prefsRaw = localStorage.getItem('noor_user_prefs');
    if (prefsRaw) {
      const parsed = JSON.parse(prefsRaw);
      if (typeof parsed?.userName === 'string' && parsed.userName.trim()) {
        return parsed.userName.trim();
      }
    }
  } catch {
    // ignore
  }
  return 'সোনামণি';
}

function normalizeProfileKey(name: string): string {
  return (name.trim() || 'সোনামণি').toLowerCase().replace(/\s+/g, ' ');
}

export function createEmptyProgress(
  today: string = getTodayKey(),
  customName?: string,
  customAvatar: KidsAvatarKey = 'star'
): KidsProgressState {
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
    playerName: customName?.trim() || getDefaultKidName(),
    playerAvatar: customAvatar,
    upgradedLevelNo: 1,
    unlockedTitleIds: ['title-learner'],
    equippedTitleId: 'title-learner',
  };
}

function normalizeLoadedProgress(parsed: Partial<KidsProgressState>, today: string): KidsProgressState {
  const isSameDay = parsed.dateKey === today;
  const parsedDaily =
    parsed.dailyActivity && parsed.dailyActivity.dateKey === today
      ? {
          dateKey: today,
          lessonsCount: Number(parsed.dailyActivity.lessonsCount) || 0,
          quizzesCount: Number(parsed.dailyActivity.quizzesCount) || 0,
        }
      : {dateKey: today, lessonsCount: 0, quizzesCount: 0};

  const validAvatars: KidsAvatarKey[] = ['star', 'crescent', 'book', 'trophy', 'sparkles', 'shield'];
  const avatar: KidsAvatarKey =
    parsed.playerAvatar && validAvatars.includes(parsed.playerAvatar)
      ? parsed.playerAvatar
      : 'star';

  const unlockedTitleIds = Array.isArray(parsed.unlockedTitleIds)
    ? Array.from(new Set(['title-learner', ...parsed.unlockedTitleIds.filter((x): x is string => typeof x === 'string')]))
    : ['title-learner'];

  const equippedTitleId =
    typeof parsed.equippedTitleId === 'string' && unlockedTitleIds.includes(parsed.equippedTitleId)
      ? parsed.equippedTitleId
      : 'title-learner';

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
    playerName:
      typeof parsed.playerName === 'string' && parsed.playerName.trim()
        ? parsed.playerName.trim()
        : getDefaultKidName(),
    playerAvatar: avatar,
    upgradedLevelNo: Math.min(6, Math.max(1, Number(parsed.upgradedLevelNo) || 1)),
    unlockedTitleIds,
    equippedTitleId,
  };
}

export function loadKidsProgress(): KidsProgressState {
  const today = getTodayKey();
  try {
    const raw = localStorage.getItem(KIDS_PROGRESS_KEY);
    if (!raw) return createEmptyProgress(today);
    const parsed = JSON.parse(raw) as Partial<KidsProgressState>;
    return normalizeLoadedProgress(parsed, today);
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

function buildLevelRankObject(levelNo: number): KidsLevelRank {
  const clamped = Math.min(KIDS_LEVEL_RANKS.length, Math.max(1, levelNo));
  const current = KIDS_LEVEL_RANKS[clamped - 1];
  const next = KIDS_LEVEL_RANKS[clamped] || null;
  return {
    ...current,
    nextPoints: next ? next.minPoints : null,
    nextTitleBn: next ? next.titleBn : null,
  };
}

function getEligibleLevelNo(points: number, stars: number, unlockedMedalCount: number): number {
  let highest = 1;
  for (const rank of KIDS_LEVEL_RANKS) {
    const meetsPoints = points >= rank.minPoints;
    const meetsStarsAndMedals = stars >= rank.reqStars && unlockedMedalCount >= rank.reqMedals;
    if (meetsPoints || meetsStarsAndMedals) {
      highest = rank.levelNo;
    }
  }
  return highest;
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

  const unlockedMedalCount = medals.filter((m) => m.unlocked).length;

  const eligibleLevelNo = getEligibleLevelNo(totalPoints, totalStars, unlockedMedalCount);
  const activeLevelNo = Math.min(KIDS_LEVEL_RANKS.length, Math.max(1, progress.upgradedLevelNo || 1));
  const level = buildLevelRankObject(activeLevelNo);
  const eligibleLevel = buildLevelRankObject(Math.max(activeLevelNo, eligibleLevelNo));
  const nextUpgradeLevel =
    activeLevelNo < KIDS_LEVEL_RANKS.length ? buildLevelRankObject(activeLevelNo + 1) : null;
  const canUpgradeLevel = eligibleLevelNo > activeLevelNo;

  const nextRank = level.nextPoints ? KIDS_LEVEL_RANKS[activeLevelNo] : null;
  const levelProgressPct = !nextRank
    ? 100
    : Math.min(
        100,
        Math.max(
          0,
          Math.round(
            ((totalPoints - level.minPoints) / Math.max(1, nextRank.minPoints - level.minPoints)) *
              100
          )
        )
      );
  const pointsToNextLevel = nextRank ? Math.max(0, nextRank.minPoints - totalPoints) : 0;

  const specialTitles: KidsSpecialTitleStatus[] = KIDS_SPECIAL_TITLES.map((item) => {
    const unlocked = progress.unlockedTitleIds.includes(item.id) || item.id === 'title-learner';
    const meetsCriteria = totalStars >= item.reqStars && unlockedMedalCount >= item.reqMedals;
    return {
      ...item,
      unlocked,
      canUnlockNow: !unlocked && meetsCriteria,
      equipped: progress.equippedTitleId === item.id,
    };
  });

  const equippedTitle =
    specialTitles.find((t) => t.equipped) || specialTitles[0];

  return {
    totalPoints,
    totalStars,
    todayAdabStars,
    completedAdabCount,
    qaidaCompletedCount,
    currentStreak,
    bestStreak,
    level,
    eligibleLevel,
    nextUpgradeLevel,
    canUpgradeLevel,
    levelProgressPct,
    pointsToNextLevel,
    medals,
    unlockedMedalCount,
    dailyMissions,
    dailyMissionsCompletedCount,
    dailyChestClaimedToday,
    specialTitles,
    equippedTitle,
  };
}

// =========================================================
// Leaderboard & Sibling Profile Storage Helpers
// =========================================================

export function loadKidsQuizLeaderboard(): KidsQuizLeaderboardEntry[] {
  try {
    const raw = localStorage.getItem(KIDS_LEADERBOARD_SESSIONS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is KidsQuizLeaderboardEntry =>
        Boolean(item) &&
        typeof item.id === 'string' &&
        typeof item.playerName === 'string' &&
        typeof item.score === 'number' &&
        typeof item.total === 'number'
    );
  } catch {
    return [];
  }
}

export function clearKidsQuizLeaderboard(): void {
  try {
    localStorage.removeItem(KIDS_LEADERBOARD_SESSIONS_KEY);
    window.dispatchEvent(new Event(KIDS_ACHIEVEMENT_EVENT));
  } catch {
    // ignore
  }
}

export function loadKidsProfileLeaderboard(): KidsProfileLeaderboardEntry[] {
  try {
    const raw = localStorage.getItem(KIDS_PROFILES_BOARD_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is KidsProfileLeaderboardEntry =>
        Boolean(item) &&
        typeof item.profileKey === 'string' &&
        typeof item.playerName === 'string' &&
        typeof item.totalPoints === 'number'
    );
  } catch {
    return [];
  }
}

function loadProfileSnapshots(): Record<string, KidsProgressState> {
  try {
    const raw = localStorage.getItem(KIDS_PROFILE_SNAPSHOTS_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? (parsed as Record<string, KidsProgressState>) : {};
  } catch {
    return {};
  }
}

function saveProfileSnapshots(map: Record<string, KidsProgressState>): void {
  try {
    localStorage.setItem(KIDS_PROFILE_SNAPSHOTS_KEY, JSON.stringify(map));
  } catch {
    // ignore
  }
}

export function syncProfileToLeaderboard(
  state: KidsProgressState,
  summary: KidsAchievementSummary,
  previousProfileKey?: string
): void {
  const profileKey = normalizeProfileKey(state.playerName);
  const cleanName = state.playerName.trim() || 'সোনামণি';

  const entry: KidsProfileLeaderboardEntry = {
    profileKey,
    playerName: cleanName,
    playerAvatar: state.playerAvatar,
    levelNo: summary.level.levelNo,
    levelTitleBn: summary.level.titleBn,
    equippedTitleBn: summary.equippedTitle.titleBn,
    equippedBadgeBn: summary.equippedTitle.badgeBn,
    totalPoints: summary.totalPoints,
    totalStars: summary.totalStars,
    unlockedMedalCount: summary.unlockedMedalCount,
    currentStreak: summary.currentStreak,
    bestQuizScore: state.quizBestScore,
    quizzesCompleted: state.kidsQuizRoundsCompleted + state.mainQuizRoundsCompleted,
    updatedAt: Date.now(),
  };

  try {
    const existing = loadKidsProfileLeaderboard();
    const filtered = existing.filter(
      (item) =>
        item.profileKey !== profileKey &&
        (!previousProfileKey || item.profileKey !== previousProfileKey)
    );
    const next = [entry, ...filtered].slice(0, 25);
    localStorage.setItem(KIDS_PROFILES_BOARD_KEY, JSON.stringify(next));

    const snapshots = loadProfileSnapshots();
    if (previousProfileKey && previousProfileKey !== profileKey) {
      delete snapshots[previousProfileKey];
    }
    snapshots[profileKey] = state;
    saveProfileSnapshots(snapshots);
  } catch {
    // ignore
  }
}

export function recordKidsQuizLeaderboardEntry(params: {
  state: KidsProgressState;
  summary: KidsAchievementSummary;
  topic: string;
  score: number;
  total: number;
  maxStreak: number;
  pointsEarned: number;
}): KidsQuizLeaderboardEntry {
  const accuracy = params.total > 0 ? Math.round((params.score / params.total) * 100) : 0;
  const entry: KidsQuizLeaderboardEntry = {
    id: `kql-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    playerName: params.state.playerName.trim() || 'সোনামণি',
    playerAvatar: params.state.playerAvatar,
    equippedTitleBn: params.summary.equippedTitle.titleBn,
    levelNo: params.summary.level.levelNo,
    topic: params.topic,
    score: params.score,
    total: params.total,
    accuracy,
    maxStreak: params.maxStreak,
    pointsEarned: params.pointsEarned,
    completedAt: Date.now(),
  };

  try {
    const existing = loadKidsQuizLeaderboard();
    const next = [entry, ...existing].slice(0, 50);
    localStorage.setItem(KIDS_LEADERBOARD_SESSIONS_KEY, JSON.stringify(next));
    window.dispatchEvent(new Event(KIDS_ACHIEVEMENT_EVENT));
  } catch {
    // ignore
  }

  return entry;
}

export function persistAndEvaluateKidsProgress(
  candidate: KidsProgressState,
  options?: {markTodayActive?: boolean; previousProfileKey?: string}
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
    syncProfileToLeaderboard(next, summary, options?.previousProfileKey);
    window.dispatchEvent(new Event(KIDS_ACHIEVEMENT_EVENT));
  } catch {
    // ignore storage errors
  }

  return {nextState: next, summary, newlyUnlockedMedals, dailyChestJustUnlocked};
}

export function upgradeChildLevel(current: KidsProgressState): {
  upgraded: boolean;
  newLevel: KidsLevelRank | null;
  nextState: KidsProgressState;
  summary: KidsAchievementSummary;
} {
  const summary = computeAchievementSummary(current);
  if (!summary.canUpgradeLevel) {
    return {upgraded: false, newLevel: null, nextState: current, summary};
  }
  const targetLevelNo = summary.eligibleLevel.levelNo;
  const updated: KidsProgressState = {
    ...current,
    upgradedLevelNo: targetLevelNo,
  };
  const result = persistAndEvaluateKidsProgress(updated, {markTodayActive: false});
  return {
    upgraded: true,
    newLevel: result.summary.level,
    nextState: result.nextState,
    summary: result.summary,
  };
}

export function unlockAndEquipSpecialTitle(
  current: KidsProgressState,
  titleId: string
): {
  unlockedNow: boolean;
  nextState: KidsProgressState;
  summary: KidsAchievementSummary;
} {
  const summary = computeAchievementSummary(current);
  const target = summary.specialTitles.find((t) => t.id === titleId);
  if (!target) {
    return {unlockedNow: false, nextState: current, summary};
  }

  if (target.unlocked) {
    const updated: KidsProgressState = {
      ...current,
      equippedTitleId: titleId,
    };
    const res = persistAndEvaluateKidsProgress(updated, {markTodayActive: false});
    return {unlockedNow: false, nextState: res.nextState, summary: res.summary};
  }

  if (!target.canUnlockNow) {
    return {unlockedNow: false, nextState: current, summary};
  }

  const updated: KidsProgressState = {
    ...current,
    unlockedTitleIds: Array.from(new Set([...current.unlockedTitleIds, titleId])),
    equippedTitleId: titleId,
  };
  const res = persistAndEvaluateKidsProgress(updated, {markTodayActive: false});
  return {unlockedNow: true, nextState: res.nextState, summary: res.summary};
}

export function switchOrCreateKidProfile(
  current: KidsProgressState,
  nextName: string,
  nextAvatar: KidsAvatarKey = 'star'
): {
  nextState: KidsProgressState;
  summary: KidsAchievementSummary;
} {
  const cleanName = nextName.trim() || 'সোনামণি';
  const currentSummary = computeAchievementSummary(current);
  syncProfileToLeaderboard(current, currentSummary);

  const snapshots = loadProfileSnapshots();
  const currentKey = normalizeProfileKey(current.playerName);
  snapshots[currentKey] = current;

  const targetKey = normalizeProfileKey(cleanName);
  const existingTarget = snapshots[targetKey];
  const today = getTodayKey();
  const nextRaw: KidsProgressState = existingTarget
    ? normalizeLoadedProgress({...existingTarget, playerName: cleanName}, today)
    : createEmptyProgress(today, cleanName, nextAvatar);

  saveProfileSnapshots(snapshots);
  const res = persistAndEvaluateKidsProgress(nextRaw, {markTodayActive: false});
  return {nextState: res.nextState, summary: res.summary};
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
