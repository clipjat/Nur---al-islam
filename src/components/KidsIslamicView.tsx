import React, {useEffect, useMemo, useRef, useState} from 'react';
import {
  Award,
  BookOpen,
  BookOpenCheck,
  CalendarCheck,
  Check,
  CheckCircle2,
  Droplets,
  Flame,
  Loader2,
  Pause,
  Play,
  RotateCcw,
  Search,
  Share2,
  Shuffle,
  Sparkles,
  Square,
  Star,
  Trophy,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import {
  KIDS_ADAB_HABITS,
  KIDS_DAILY_DUAS,
  KIDS_ISLAM_BASICS,
  KIDS_KALIMAS,
  KIDS_QUIZ_QUESTIONS,
  KIDS_SALAH_FIVE_DAILY,
  KIDS_SALAH_POSTURE_STEPS,
  KIDS_SHORT_SURAHS,
  KIDS_STORIES,
  KIDS_WUDU_STEPS,
  KidsAdabCategory,
  KidsQuizQuestion,
  KidsQuizTopic,
} from '../data/kidsIslamicData';
import {ShareCardPayload} from '../types/islamic';
import {toBengaliDigits} from '../utils/bengali';
import {getAyahAudioUrl} from '../utils/quranTafsir';
import {
  buildWebBanglaTtsUrl,
  hasNativeTtsSupport,
  peekWebBanglaChunkSync,
  prefetchNativeTts,
  prefetchWebBanglaChunks,
  speakNativeTts,
  speakWebBengaliText,
  splitBengaliTtsChunks,
  stopNativeTts,
  stopWebBengaliSpeech,
} from '../utils/quranAudioBridge';

import {
  KIDS_ACHIEVEMENT_EVENT,
  KidsAchievementMedal,
  KidsAvatarKey,
  KidsLevelRank,
  KidsProfileLeaderboardEntry,
  KidsProgressState,
  KidsQuizLeaderboardEntry,
  KidsSpecialTitle,
  clearKidsQuizLeaderboard,
  computeAchievementSummary,
  getTodayKey,
  loadKidsProfileLeaderboard,
  loadKidsProgress,
  loadKidsQuizLeaderboard,
  persistAndEvaluateKidsProgress,
  recordKidsQuizLeaderboardEntry,
  switchOrCreateKidProfile,
  syncProfileToLeaderboard,
  unlockAndEquipSpecialTitle,
  upgradeChildLevel,
} from '../utils/kidsAchievements';
import {
  KidAvatarIcon,
  KidsAchievementShowcase,
  MedalIcon,
  MedalUnlockCelebrationBanner,
  ShowcaseSection,
} from './KidsAchievementShowcase';
import {KidsDailyReminderCard} from './KidsDailyReminderCard';

interface KidsIslamicViewProps {
  initialSearchQuery?: string;
  onShareCard?: (payload: ShareCardPayload) => void;
  onSectionSwitch?: () => void;
}

type KidsSubTab =
  | 'kalima'
  | 'surahdua'
  | 'wudusalah'
  | 'adab'
  | 'stories'
  | 'quiz'
  | 'achievements';
type AdabFilter = 'সব' | KidsAdabCategory;
type StoryFilter = 'সব' | 'নবীগণের গল্প' | 'সাহাবীদের গল্প';
type QuizTopicFilter = 'সব' | KidsQuizTopic;
type QuizDifficultyFilter = 'সব' | 'easy' | 'medium';
type QuizRoundMode = 'daily-5' | 'quick-10' | 'quick-15' | 'all';

interface QuizWrongReviewItem {
  question: KidsQuizQuestion;
  chosenIndex: number;
}

const QUIZ_SOUND_PREF_KEY = 'noor_kids_quiz_sound_v1';
const KIDS_DAILY_QUIZ_DONE_KEY = 'noor_kids_daily_quiz_done_date_v1';

const ALL_QUIZ_TOPICS: QuizTopicFilter[] = [
  'সব',
  'ঈমান ও কুরআন',
  'নবী-রাসূল ও সাহাবী',
  'নামাজ, রোজা ও আদব',
  'কুরআনের প্রাণী ও আল্লাহর সৃষ্টি',
  'প্রতিদিনের দোয়া ও সুন্নাহ',
  'রমজান, হজ ও দুই ঈদ',
];

function getQuizQuestionDifficulty(q: KidsQuizQuestion): 'easy' | 'medium' {
  if (q.difficulty) return q.difficulty;
  return q.questionBn.length <= 68 && q.optionsBn.every((o) => o.length <= 28)
    ? 'easy'
    : 'medium';
}

function getDailyQuizSeed(dateKey: string): number {
  let hash = 131;
  for (let i = 0; i < dateKey.length; i += 1) {
    hash = (hash * 31 + dateKey.charCodeAt(i)) % 233280;
  }
  return hash || 7919;
}

function deterministicShuffle<T>(items: T[], seedValue: number): T[] {
  const copy = [...items];
  let seed = Math.abs(seedValue) || 1337;
  for (let i = copy.length - 1; i > 0; i -= 1) {
    seed = (seed * 9301 + 49297) % 233280;
    const j = seed % (i + 1);
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function loadQuizSoundPref(): boolean {
  if (typeof window === 'undefined') return true;
  try {
    return localStorage.getItem(QUIZ_SOUND_PREF_KEY) !== 'false';
  } catch {
    return true;
  }
}

function isDailyQuizDoneForDate(dateKey: string): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return localStorage.getItem(KIDS_DAILY_QUIZ_DONE_KEY) === dateKey;
  } catch {
    return false;
  }
}

export const KidsIslamicView: React.FC<KidsIslamicViewProps> = ({
  initialSearchQuery = '',
  onShareCard,
  onSectionSwitch,
}) => {
  const [subTab, setSubTab] = useState<KidsSubTab>('kalima');
  const [searchQuery, setSearchQuery] = useState(initialSearchQuery);
  const [progress, setProgress] = useState<KidsProgressState>(loadKidsProgress);
  const [surahDuaSection, setSurahDuaSection] = useState<'surah' | 'dua'>('surah');

  const navigateToSubTab = (nextTab: KidsSubTab) => {
    if (nextTab === subTab) return;
    setSubTab(nextTab);
    onSectionSwitch?.();
  };

  const navigateToSurahDuaSection = (nextSection: 'surah' | 'dua') => {
    if (nextSection === surahDuaSection) return;
    setSurahDuaSection(nextSection);
    onSectionSwitch?.();
  };
  const [adabFilter, setAdabFilter] = useState<AdabFilter>('সব');
  const [storyFilter, setStoryFilter] = useState<StoryFilter>('সব');

  // Quiz state
  const [quizTopicFilter, setQuizTopicFilter] = useState<QuizTopicFilter>('সব');
  const [quizDifficultyFilter, setQuizDifficultyFilter] =
    useState<QuizDifficultyFilter>('সব');
  const [quizRoundMode, setQuizRoundMode] = useState<QuizRoundMode>('quick-10');
  const [quizShuffleSeed, setQuizShuffleSeed] = useState<number>(17);
  const [quizIndex, setQuizIndex] = useState(0);
  const [selectedOption, setSelectedOption] = useState<number | null>(null);
  const [quizScore, setQuizScore] = useState(0);
  const [quizCurrentStreak, setQuizCurrentStreak] = useState(0);
  const [quizMaxStreak, setQuizMaxStreak] = useState(0);
  const [lastQuizMaxStreak, setLastQuizMaxStreak] = useState(0);
  const [quizFinished, setQuizFinished] = useState(false);
  const [lastQuizEarnedPoints, setLastQuizEarnedPoints] = useState(0);
  const [lastQuizDailyBonusAwarded, setLastQuizDailyBonusAwarded] = useState(false);
  const [quizWrongItems, setQuizWrongItems] = useState<QuizWrongReviewItem[]>([]);
  const [quizSoundEnabled, setQuizSoundEnabled] = useState<boolean>(loadQuizSoundPref);
  const [dailyQuizCompletedToday, setDailyQuizCompletedToday] = useState<boolean>(() =>
    isDailyQuizDoneForDate(getTodayKey())
  );
  const quizAudioCtxRef = useRef<AudioContext | null>(null);

  // Leaderboard & Achievement Showcase state
  const [showcaseSection, setShowcaseSection] = useState<ShowcaseSection>('all');
  const [profileBoard, setProfileBoard] = useState<KidsProfileLeaderboardEntry[]>(
    loadKidsProfileLeaderboard
  );
  const [quizBoard, setQuizBoard] = useState<KidsQuizLeaderboardEntry[]>(
    loadKidsQuizLeaderboard
  );

  // Celebration banner state for newly unlocked medals / level upgrade / title / daily chest
  const [unlockedToastMedals, setUnlockedToastMedals] = useState<KidsAchievementMedal[]>([]);
  const [dailyChestToast, setDailyChestToast] = useState(false);
  const [upgradedLevelToast, setUpgradedLevelToast] = useState<KidsLevelRank | null>(null);
  const [unlockedTitleToast, setUnlockedTitleToast] = useState<KidsSpecialTitle | null>(null);

  // Quran MP3 recitation state for kids' short Surahs
  const quranAudioRef = useRef<HTMLAudioElement | null>(null);
  const quranPlaylistRef = useRef<{surahId: number; ayahs: number[]; idx: number; cardId: string} | null>(
    null
  );
  const [playingSurahId, setPlayingSurahId] = useState<string | null>(null);
  const [activeRecitingAyah, setActiveRecitingAyah] = useState<number | null>(null);
  const [bufferingSurahId, setBufferingSurahId] = useState<string | null>(null);
  const [surahAudioError, setSurahAudioError] = useState<string | null>(null);

  // Bengali TTS state
  const ttsAudioRef = useRef<HTMLAudioElement | null>(null);
  const ttsTokenRef = useRef(0);
  const ttsQueueRef = useRef<{chunks: string[]; idx: number; itemId: string} | null>(null);
  const [speakingId, setSpeakingId] = useState<string | null>(null);

  useEffect(() => {
    if (initialSearchQuery) {
      const exactRouteKeywords = new Set([
        'কুইজ',
        'লিডারবোর্ড',
        'leaderboard',
        'টাইটেল',
        'লেভেল',
        'অর্জন',
        'মেডেল',
        'আদব',
      ]);
      const trimmed = initialSearchQuery.trim();
      setSearchQuery(exactRouteKeywords.has(trimmed.toLowerCase()) ? '' : initialSearchQuery);
      const q = trimmed.toLowerCase();
      if (q.includes('সূরা') || q.includes('ফাতিহা') || q.includes('ইখলাস') || q.includes('কাউসার')) {
        setSubTab('surahdua');
        setSurahDuaSection('surah');
      } else if (
        q.includes('দোয়া') ||
        q.includes('বাথরুম') ||
        q.includes('টয়লেট') ||
        q.includes('দুধ') ||
        q.includes('ঘুম')
      ) {
        setSubTab('surahdua');
        setSurahDuaSection('dua');
      } else if (
        q.includes('অজু') ||
        q.includes('নামাজ') ||
        q.includes('রুকু') ||
        q.includes('সিজদা') ||
        q.includes('সানা')
      ) {
        setSubTab('wudusalah');
      } else if (
        q.includes('গল্প') ||
        q.includes('পাখি') ||
        q.includes('রাখাল') ||
        q.includes('পিঁপড়া') ||
        q.includes('ইউনুস') ||
        q.includes('নূহ') ||
        q.includes('ইব্রাহীম') ||
        q.includes('ইউসুফ') ||
        q.includes('মূসা') ||
        q.includes('আলি') ||
        q.includes('উমর') ||
        q.includes('বিড়াল') ||
        q.includes('হুরায়রা')
      ) {
        setSubTab('stories');
      } else if (q.includes('কুইজ')) {
        setSubTab('quiz');
      } else if (
        q.includes('আদব') ||
        q.includes('সালাম') ||
        q.includes('সুন্নাহ') ||
        q.includes('হাঁচি') ||
        q.includes('হাই') ||
        q.includes('জুতা') ||
        q.includes('মসজিদ') ||
        q.includes('রাগ') ||
        q.includes('অপচয়') ||
        q.includes('রাস্তা')
      ) {
        setSubTab('adab');
      } else if (
        q.includes('লিডারবোর্ড') ||
        q.includes('leaderboard')
      ) {
        setSubTab('achievements');
        setShowcaseSection('leaderboard');
      } else if (
        q.includes('টাইটেল') ||
        q.includes('লেভেল')
      ) {
        setSubTab('achievements');
        setShowcaseSection('titles');
      } else if (
        q.includes('মেডেল') ||
        q.includes('ব্যাজ') ||
        q.includes('পয়েন্ট') ||
        q.includes('অর্জন')
      ) {
        setSubTab('achievements');
        setShowcaseSection('all');
      } else {
        setSubTab('kalima');
      }
    }
  }, [initialSearchQuery]);

  useEffect(() => {
    // Ensure current local profile appears on the leaderboard even on first visit
    const current = loadKidsProgress();
    const currentBoards = loadKidsProfileLeaderboard();
    if (currentBoards.length === 0) {
      syncProfileToLeaderboard(current, computeAchievementSummary(current));
      setProfileBoard(loadKidsProfileLeaderboard());
    }

    const syncFromStorage = () => {
      setProgress(loadKidsProgress());
      setProfileBoard(loadKidsProfileLeaderboard());
      setQuizBoard(loadKidsQuizLeaderboard());
    };
    window.addEventListener(KIDS_ACHIEVEMENT_EVENT, syncFromStorage);
    window.addEventListener('storage', syncFromStorage);
    return () => {
      window.removeEventListener(KIDS_ACHIEVEMENT_EVENT, syncFromStorage);
      window.removeEventListener('storage', syncFromStorage);
    };
  }, []);

  const saveProgress = (next: KidsProgressState, markTodayActive = true) => {
    const result = persistAndEvaluateKidsProgress(next, {markTodayActive});
    setProgress(result.nextState);
    setProfileBoard(loadKidsProfileLeaderboard());
    if (result.newlyUnlockedMedals.length > 0) {
      setUnlockedToastMedals(result.newlyUnlockedMedals);
    }
    if (result.dailyChestJustUnlocked) {
      setDailyChestToast(true);
    }
    return result;
  };

  const handleUpgradeLevel = () => {
    const res = upgradeChildLevel(progress);
    if (!res.upgraded) return;
    setProgress(res.nextState);
    setProfileBoard(loadKidsProfileLeaderboard());
    setUpgradedLevelToast(res.newLevel);
  };

  const handleUnlockOrEquipTitle = (titleId: string) => {
    const res = unlockAndEquipSpecialTitle(progress, titleId);
    setProgress(res.nextState);
    setProfileBoard(loadKidsProfileLeaderboard());
    if (res.unlockedNow) {
      const unlockedItem = res.summary.specialTitles.find((t) => t.id === titleId) || null;
      setUnlockedTitleToast(unlockedItem);
    }
  };

  const handleUpdateKidIdentity = (name: string, avatar: KidsAvatarKey) => {
    const previousProfileKey = (progress.playerName.trim() || 'সোনামণি')
      .toLowerCase()
      .replace(/\s+/g, ' ');
    const result = persistAndEvaluateKidsProgress(
      {
        ...progress,
        playerName: name.trim() || 'সোনামণি',
        playerAvatar: avatar,
      },
      {markTodayActive: false, previousProfileKey}
    );
    setProgress(result.nextState);
    setProfileBoard(loadKidsProfileLeaderboard());
  };

  const handleSwitchOrAddKidProfile = (name: string, avatar: KidsAvatarKey) => {
    const res = switchOrCreateKidProfile(progress, name, avatar);
    setProgress(res.nextState);
    setProfileBoard(loadKidsProfileLeaderboard());
    setQuizIndex(0);
    setSelectedOption(null);
    setQuizScore(0);
    setQuizCurrentStreak(0);
    setQuizMaxStreak(0);
    setQuizWrongItems([]);
    setQuizFinished(false);
    setLastQuizDailyBonusAwarded(false);
  };

  const handleClearQuizBoard = () => {
    clearKidsQuizLeaderboard();
    setQuizBoard([]);
  };

  const stopQuranAudio = () => {
    quranPlaylistRef.current = null;
    if (quranAudioRef.current) {
      quranAudioRef.current.onended = null;
      quranAudioRef.current.onerror = null;
      quranAudioRef.current.onplaying = null;
      quranAudioRef.current.pause();
      quranAudioRef.current.src = '';
      quranAudioRef.current = null;
    }
    setPlayingSurahId(null);
    setActiveRecitingAyah(null);
    setBufferingSurahId(null);
  };

  const stopTts = () => {
    ttsTokenRef.current += 1;
    ttsQueueRef.current = null;
    if (ttsAudioRef.current) {
      ttsAudioRef.current.onended = null;
      ttsAudioRef.current.onerror = null;
      ttsAudioRef.current.pause();
      ttsAudioRef.current.src = '';
      ttsAudioRef.current = null;
    }
    stopNativeTts();
    stopWebBengaliSpeech();
    setSpeakingId(null);
  };

  useEffect(() => {
    return () => {
      stopTts();
      stopQuranAudio();
      if (quizAudioCtxRef.current) {
        void quizAudioCtxRef.current.close().catch(() => {});
        quizAudioCtxRef.current = null;
      }
    };
  }, []);

  const playNextSurahAyah = async () => {
    const pl = quranPlaylistRef.current;
    if (!pl || pl.idx >= pl.ayahs.length) {
      stopQuranAudio();
      return;
    }
    const ayahNum = pl.ayahs[pl.idx];
    const url = getAyahAudioUrl(pl.surahId, ayahNum, 'alafasy');
    setPlayingSurahId(pl.cardId);
    setActiveRecitingAyah(ayahNum);
    setBufferingSurahId(pl.cardId);
    setSurahAudioError(null);

    if (!quranAudioRef.current) {
      quranAudioRef.current = new Audio();
    }
    const audio = quranAudioRef.current;
    audio.src = url;
    audio.onplaying = () => {
      setBufferingSurahId(null);
    };
    audio.onended = () => {
      if (!quranPlaylistRef.current || quranPlaylistRef.current.cardId !== pl.cardId) return;
      quranPlaylistRef.current.idx += 1;
      void playNextSurahAyah();
    };
    audio.onerror = () => {
      setBufferingSurahId(null);
      setPlayingSurahId(null);
      setActiveRecitingAyah(null);
      setSurahAudioError('তিলাওয়াত লোড করা যায়নি। ইন্টারনেট সংযোগ পরীক্ষা করে আবার চেষ্টা করুন।');
    };
    try {
      await audio.play();
    } catch {
      setBufferingSurahId(null);
      setPlayingSurahId(null);
      setActiveRecitingAyah(null);
      setSurahAudioError('অডিও চালু করতে আবার ট্যাপ করুন।');
    }
  };

  const handleToggleSurahAudio = (cardId: string, surahId: number, totalAyahs: number) => {
    if (playingSurahId === cardId) {
      stopQuranAudio();
      return;
    }
    stopTts();
    stopQuranAudio();
    const ayahs = Array.from({length: totalAyahs}, (_, i) => i + 1);
    quranPlaylistRef.current = {surahId, ayahs, idx: 0, cardId};
    void playNextSurahAyah();
  };

  const playNextTtsChunk = async (token: number) => {
    if (ttsTokenRef.current !== token || !ttsQueueRef.current) return;
    const queue = ttsQueueRef.current;
    if (queue.idx >= queue.chunks.length) {
      stopTts();
      return;
    }
    const text = queue.chunks[queue.idx];
    queue.idx += 1;

    if (hasNativeTtsSupport()) {
      const ok = await speakNativeTts(text, 'bn-BD', 0.95);
      if (ttsTokenRef.current !== token) return;
      if (ok) {
        void playNextTtsChunk(token);
      } else {
        stopTts();
      }
      return;
    }

    const cached = peekWebBanglaChunkSync(text);
    const url = cached || buildWebBanglaTtsUrl(text);
    if (!ttsAudioRef.current) {
      ttsAudioRef.current = new Audio();
    }
    const audio = ttsAudioRef.current;
    audio.src = url;
    audio.onended = () => {
      if (ttsTokenRef.current === token) {
        void playNextTtsChunk(token);
      }
    };
    audio.onerror = async () => {
      if (ttsTokenRef.current !== token) return;
      const spoke = await speakWebBengaliText(text, 0.95);
      if (ttsTokenRef.current !== token) return;
      if (spoke) {
        void playNextTtsChunk(token);
      } else {
        stopTts();
      }
    };
    try {
      await audio.play();
    } catch {
      const spoke = await speakWebBengaliText(text, 0.95);
      if (ttsTokenRef.current === token && spoke) {
        void playNextTtsChunk(token);
      } else {
        stopTts();
      }
    }
  };

  const speakBengali = (itemId: string, fullText: string) => {
    if (speakingId === itemId) {
      stopTts();
      return;
    }
    stopQuranAudio();
    stopTts();

    const chunks = splitBengaliTtsChunks(fullText, 180);
    if (chunks.length === 0) return;

    const token = ttsTokenRef.current;
    ttsQueueRef.current = {chunks, idx: 0, itemId};
    setSpeakingId(itemId);

    if (hasNativeTtsSupport()) {
      chunks.slice(0, 3).forEach((c) => prefetchNativeTts(c, 'bn-BD'));
    } else {
      prefetchWebBanglaChunks(chunks);
    }

    void playNextTtsChunk(token);
  };

  const bumpTodayLessons = (prev: KidsProgressState, delta = 1): KidsProgressState['dailyActivity'] => {
    const today = getTodayKey();
    const cur =
      prev.dailyActivity.dateKey === today
        ? prev.dailyActivity
        : {dateKey: today, lessonsCount: 0, quizzesCount: 0};
    return {
      dateKey: today,
      lessonsCount: Math.max(0, cur.lessonsCount + delta),
      quizzesCount: cur.quizzesCount,
    };
  };

  const toggleHabit = (id: string) => {
    const wasDone = Boolean(progress.doneHabitsToday[id]);
    const nextDone = {...progress.doneHabitsToday, [id]: !wasDone};
    saveProgress({...progress, doneHabitsToday: nextDone}, !wasDone);
  };

  const toggleMemorizedKalima = (id: string) => {
    const exists = progress.memorizedKalimaIds.includes(id);
    const next = exists
      ? progress.memorizedKalimaIds.filter((k) => k !== id)
      : [...progress.memorizedKalimaIds, id];
    saveProgress(
      {
        ...progress,
        memorizedKalimaIds: next,
        dailyActivity: exists ? progress.dailyActivity : bumpTodayLessons(progress, 1),
      },
      !exists
    );
  };

  const toggleMemorizedSurah = (id: string) => {
    const exists = progress.memorizedSurahIds.includes(id);
    const next = exists
      ? progress.memorizedSurahIds.filter((s) => s !== id)
      : [...progress.memorizedSurahIds, id];
    saveProgress(
      {
        ...progress,
        memorizedSurahIds: next,
        dailyActivity: exists ? progress.dailyActivity : bumpTodayLessons(progress, 1),
      },
      !exists
    );
  };

  const toggleMemorizedDua = (id: string) => {
    const exists = progress.memorizedDuaIds.includes(id);
    const next = exists
      ? progress.memorizedDuaIds.filter((d) => d !== id)
      : [...progress.memorizedDuaIds, id];
    saveProgress(
      {
        ...progress,
        memorizedDuaIds: next,
        dailyActivity: exists ? progress.dailyActivity : bumpTodayLessons(progress, 1),
      },
      !exists
    );
  };

  const togglePracticedWudu = (id: string) => {
    const exists = progress.practicedWuduIds.includes(id);
    const next = exists
      ? progress.practicedWuduIds.filter((w) => w !== id)
      : [...progress.practicedWuduIds, id];
    saveProgress(
      {
        ...progress,
        practicedWuduIds: next,
        dailyActivity: exists ? progress.dailyActivity : bumpTodayLessons(progress, 1),
      },
      !exists
    );
  };

  const markStoryRead = (id: string) => {
    if (progress.storiesReadIds.includes(id)) return;
    saveProgress(
      {
        ...progress,
        storiesReadIds: [...progress.storiesReadIds, id],
        dailyActivity: bumpTodayLessons(progress, 1),
      },
      true
    );
  };

  const achievementSummary = useMemo(
    () => computeAchievementSummary(progress),
    [progress]
  );
  const todayAdabStars = achievementSummary.todayAdabStars;
  const totalStars = achievementSummary.totalStars;

  const normalizedQuery = searchQuery.trim().toLowerCase();

  const filteredKalimas = useMemo(() => {
    if (!normalizedQuery) return KIDS_KALIMAS;
    return KIDS_KALIMAS.filter((k) =>
      `${k.titleBn} ${k.subtitleBn} ${k.pronunciationBn} ${k.meaningBn} ${k.kidLessonBn}`
        .toLowerCase()
        .includes(normalizedQuery)
    );
  }, [normalizedQuery]);

  const filteredBasics = useMemo(() => {
    if (!normalizedQuery) return KIDS_ISLAM_BASICS;
    return KIDS_ISLAM_BASICS.filter((b) =>
      `${b.group} ${b.titleBn} ${b.shortDescBn} ${b.keyFactBn}`
        .toLowerCase()
        .includes(normalizedQuery)
    );
  }, [normalizedQuery]);

  const filteredSurahs = useMemo(() => {
    if (!normalizedQuery) return KIDS_SHORT_SURAHS;
    return KIDS_SHORT_SURAHS.filter((s) =>
      `${s.titleBn} ${s.meaningTitleBn} ${s.benefitBn} ${s.verses
        .map((v) => `${v.pronunciationBn} ${v.meaningBn}`)
        .join(' ')}`
        .toLowerCase()
        .includes(normalizedQuery)
    );
  }, [normalizedQuery]);

  const filteredDailyDuas = useMemo(() => {
    if (!normalizedQuery) return KIDS_DAILY_DUAS;
    return KIDS_DAILY_DUAS.filter((d) =>
      `${d.occasionBn} ${d.titleBn} ${d.pronunciationBn} ${d.meaningBn} ${d.tipBn}`
        .toLowerCase()
        .includes(normalizedQuery)
    );
  }, [normalizedQuery]);

  const filteredAdab = useMemo(() => {
    return KIDS_ADAB_HABITS.filter((a) => {
      if (adabFilter !== 'সব' && a.category !== adabFilter) return false;
      if (!normalizedQuery) return true;
      return `${a.titleBn} ${a.duaOrSunnahBn} ${a.explanationBn} ${a.avoidBn}`
        .toLowerCase()
        .includes(normalizedQuery);
    });
  }, [normalizedQuery, adabFilter]);

  const completedAdabCount = useMemo(
    () => KIDS_ADAB_HABITS.filter((item) => Boolean(progress.doneHabitsToday[item.id])).length,
    [progress.doneHabitsToday]
  );

  const filteredStories = useMemo(() => {
    return KIDS_STORIES.filter((s) => {
      if (storyFilter !== 'সব' && s.category !== storyFilter) return false;
      if (!normalizedQuery) return true;
      return `${s.titleBn} ${s.heroNameBn} ${s.storyParagraphsBn.join(' ')} ${s.moralBn}`
        .toLowerCase()
        .includes(normalizedQuery);
    });
  }, [normalizedQuery, storyFilter]);

  const activeQuizQuestions = useMemo(() => {
    if (quizRoundMode === 'daily-5') {
      const dailySeed = getDailyQuizSeed(getTodayKey());
      return deterministicShuffle(KIDS_QUIZ_QUESTIONS, dailySeed).slice(0, 5);
    }

    const byTopic =
      quizTopicFilter === 'সব'
        ? KIDS_QUIZ_QUESTIONS
        : KIDS_QUIZ_QUESTIONS.filter((q) => q.topic === quizTopicFilter);
    const byDifficulty =
      quizDifficultyFilter === 'সব'
        ? byTopic
        : byTopic.filter((q) => getQuizQuestionDifficulty(q) === quizDifficultyFilter);
    const pool = byDifficulty.length > 0 ? byDifficulty : byTopic;
    const ordered =
      quizShuffleSeed === 0 ? pool : deterministicShuffle(pool, quizShuffleSeed);
    if (quizRoundMode === 'quick-10') return ordered.slice(0, 10);
    if (quizRoundMode === 'quick-15') return ordered.slice(0, 15);
    return ordered;
  }, [quizRoundMode, quizTopicFilter, quizDifficultyFilter, quizShuffleSeed]);

  const currentQuestion = activeQuizQuestions[quizIndex] || activeQuizQuestions[0];

  const playQuizFeedbackTone = (kind: 'correct' | 'wrong' | 'finish') => {
    if (!quizSoundEnabled || typeof window === 'undefined') return;
    try {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as {webkitAudioContext?: typeof AudioContext})
          .webkitAudioContext;
      if (!AudioCtx) return;
      if (!quizAudioCtxRef.current || quizAudioCtxRef.current.state === 'closed') {
        quizAudioCtxRef.current = new AudioCtx();
      }
      const ctx = quizAudioCtxRef.current;
      if (ctx.state === 'suspended') {
        void ctx.resume().catch(() => {});
      }
      const notes =
        kind === 'correct'
          ? [523.25, 659.25, 783.99]
          : kind === 'finish'
            ? [523.25, 659.25, 783.99, 1046.5]
            : [329.63, 261.63];
      const baseTime = ctx.currentTime + 0.01;
      notes.forEach((freq, i) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = kind === 'wrong' ? 'sine' : 'triangle';
        osc.frequency.setValueAtTime(freq, baseTime + i * 0.085);
        gain.gain.setValueAtTime(0.001, baseTime + i * 0.085);
        gain.gain.exponentialRampToValueAtTime(
          kind === 'wrong' ? 0.09 : 0.12,
          baseTime + i * 0.085 + 0.02
        );
        gain.gain.exponentialRampToValueAtTime(0.001, baseTime + i * 0.085 + 0.18);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(baseTime + i * 0.085);
        osc.stop(baseTime + i * 0.085 + 0.2);
      });
    } catch {
      // ignore Web Audio restrictions
    }
  };

  const resetQuizRoundState = () => {
    if (speakingId?.startsWith('quiz-')) stopTts();
    setQuizIndex(0);
    setSelectedOption(null);
    setQuizScore(0);
    setQuizCurrentStreak(0);
    setQuizMaxStreak(0);
    setQuizWrongItems([]);
    setQuizFinished(false);
    setLastQuizDailyBonusAwarded(false);
  };

  const handleToggleQuizSound = () => {
    const next = !quizSoundEnabled;
    setQuizSoundEnabled(next);
    try {
      localStorage.setItem(QUIZ_SOUND_PREF_KEY, String(next));
    } catch {
      // ignore
    }
  };

  const handleChangeQuizTopic = (topic: QuizTopicFilter) => {
    if (quizRoundMode === 'daily-5') {
      setQuizRoundMode('quick-10');
    }
    setQuizTopicFilter(topic);
    resetQuizRoundState();
  };

  const handleChangeQuizDifficulty = (diff: QuizDifficultyFilter) => {
    if (quizRoundMode === 'daily-5') {
      setQuizRoundMode('quick-10');
    }
    setQuizDifficultyFilter(diff);
    resetQuizRoundState();
  };

  const handleChangeQuizRoundMode = (mode: QuizRoundMode) => {
    setQuizRoundMode(mode);
    if (mode !== 'daily-5' && quizShuffleSeed === 0) {
      setQuizShuffleSeed((Date.now() % 90000) + 17);
    }
    resetQuizRoundState();
  };

  const handleShuffleQuiz = () => {
    setQuizShuffleSeed((s) => (s === 0 ? (Date.now() % 90000) + 17 : s + 19));
    resetQuizRoundState();
  };

  const handleSelectOption = (optionIdx: number) => {
    if (selectedOption !== null || !currentQuestion) return;
    setSelectedOption(optionIdx);
    if (optionIdx === currentQuestion.correctIndex) {
      playQuizFeedbackTone('correct');
      setQuizScore((s) => s + 1);
      setQuizCurrentStreak((prev) => {
        const next = prev + 1;
        setQuizMaxStreak((m) => Math.max(m, next));
        return next;
      });
    } else {
      playQuizFeedbackTone('wrong');
      setQuizCurrentStreak(0);
      setQuizWrongItems((prev) => [...prev, {question: currentQuestion, chosenIndex: optionIdx}]);
    }
  };

  const handleNextQuestion = () => {
    if (speakingId?.startsWith('quiz-')) stopTts();
    if (quizIndex + 1 < activeQuizQuestions.length) {
      setQuizIndex((i) => i + 1);
      setSelectedOption(null);
      return;
    }

    setQuizFinished(true);
    playQuizFeedbackTone('finish');
    const today = getTodayKey();
    const prevDaily =
      progress.dailyActivity.dateKey === today
        ? progress.dailyActivity
        : {dateKey: today, lessonsCount: 0, quizzesCount: 0};
    const total = activeQuizQuestions.length;
    const accuracy = total > 0 ? Math.round((quizScore / total) * 100) : 0;
    const isHighRound = accuracy >= 80 && total >= 5;
    const isFirstDailyToday =
      quizRoundMode === 'daily-5' && !isDailyQuizDoneForDate(today);
    const dailyBonusPts = isFirstDailyToday ? 25 : 0;
    const roundPts = quizScore * 10 + quizMaxStreak * 2 + 15 + dailyBonusPts;
    setLastQuizEarnedPoints(roundPts);
    setLastQuizMaxStreak(quizMaxStreak);
    setLastQuizDailyBonusAwarded(isFirstDailyToday);
    if (isFirstDailyToday) {
      try {
        localStorage.setItem(KIDS_DAILY_QUIZ_DONE_KEY, today);
      } catch {
        // ignore
      }
      setDailyQuizCompletedToday(true);
    }

    const best = Math.max(progress.quizBestScore, quizScore);
    const earnedBonus = Math.max(progress.bonusQuizStars, quizScore);
    const saved = saveProgress(
      {
        ...progress,
        quizBestScore: best,
        bonusQuizStars: earnedBonus,
        kidsQuizRoundsCompleted: progress.kidsQuizRoundsCompleted + 1,
        kidsQuizTotalCorrect: progress.kidsQuizTotalCorrect + quizScore,
        kidsQuizHighRounds: progress.kidsQuizHighRounds + (isHighRound ? 1 : 0),
        dailyActivity: {
          dateKey: today,
          lessonsCount: prevDaily.lessonsCount,
          quizzesCount: prevDaily.quizzesCount + 1,
        },
      },
      true
    );

    const roundLabel =
      quizRoundMode === 'daily-5' ? 'আজকের ৫ প্রশ্নের চ্যালেঞ্জ' : quizTopicFilter;
    recordKidsQuizLeaderboardEntry({
      state: saved.nextState,
      summary: saved.summary,
      topic: roundLabel,
      score: quizScore,
      total,
      maxStreak: quizMaxStreak,
      pointsEarned: roundPts,
    });
    setQuizBoard(loadKidsQuizLeaderboard());
    setProfileBoard(loadKidsProfileLeaderboard());
  };

  const handleResetQuiz = () => {
    if (quizRoundMode !== 'daily-5') {
      setQuizShuffleSeed((s) => s + 23);
    }
    resetQuizRoundState();
  };

  return (
    <div className="space-y-5">
      {/* Header Banner */}
      <section className="rounded-3xl border border-amber-200/80 dark:border-emerald-900/70 bg-gradient-to-br from-amber-50/85 via-white to-emerald-50/75 dark:from-[#12201C] dark:via-[#101A17] dark:to-[#181B12] p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="space-y-1.5 max-w-2xl">
            <p className="text-xs font-semibold text-amber-700 dark:text-amber-400">
              সোনামণিদের ইসলামি শিক্ষা · ধাপে ধাপে সম্পূর্ণ পাঠ্যক্রম
            </p>
            <h1 className="text-xl sm:text-2xl font-bold text-stone-900 dark:text-stone-100">
              ছোটদের ঈমান, সূরা, অজু-নামাজ, আদব ও গল্প
            </h1>
            <p className="text-xs sm:text-sm text-stone-600 dark:text-stone-300 leading-relaxed">
              শিশুদের উপযোগী সহজ ভাষায় কালেমা ও ইসলামের ভিত্তি, অডিওসহ ছোট সূরা ও দোয়া, সচিত্র ধাপে অজু ও নামাজ, দৈনন্দিন সুন্নাহ, নবীগণের গল্প এবং মজার কুইজ।
            </p>
          </div>

          <button
            type="button"
            onClick={() => {
              navigateToSubTab('achievements');
              setShowcaseSection(achievementSummary.canUpgradeLevel ? 'all' : 'leaderboard');
            }}
            className="text-left rounded-2xl border border-amber-300/80 dark:border-amber-800/70 bg-white/95 dark:bg-[#0F1815] px-4 py-3 flex items-center gap-3 shrink-0 hover:border-amber-500 transition-colors"
          >
            <div className="w-11 h-11 rounded-xl bg-amber-100 dark:bg-amber-950/60 text-amber-600 dark:text-amber-300 flex items-center justify-center shrink-0">
              <KidAvatarIcon avatarKey={progress.playerAvatar} className="w-5 h-5" />
            </div>
            <div className="space-y-0.5">
              <div className="flex flex-wrap items-center gap-1.5">
                <p className="text-[11px] font-semibold text-amber-700 dark:text-amber-300">
                  {progress.playerName} · স্তর {toBengaliDigits(achievementSummary.level.levelNo)}
                </p>
                {achievementSummary.canUpgradeLevel && (
                  <span className="px-1.5 py-0.5 rounded-md bg-emerald-600 text-white text-[10px] font-bold">
                    আপগ্রেড প্রস্তুত
                  </span>
                )}
              </div>
              <p className="text-xs font-bold text-emerald-700 dark:text-emerald-300 inline-flex items-center gap-1">
                <MedalIcon iconKey={achievementSummary.equippedTitle.icon} className="w-3.5 h-3.5" />
                <span>{achievementSummary.equippedTitle.titleBn}</span>
              </p>
              <p className="text-sm font-bold text-stone-900 dark:text-stone-100 tabular-nums">
                {toBengaliDigits(achievementSummary.totalPoints)} পয়েন্ট ·{' '}
                {toBengaliDigits(totalStars)}★
              </p>
              <p className="text-[11px] font-medium text-stone-500 dark:text-stone-400 tabular-nums inline-flex items-center gap-2">
                <span>
                  মেডেল: {toBengaliDigits(achievementSummary.unlockedMedalCount)}/
                  {toBengaliDigits(achievementSummary.medals.length)}
                </span>
                <span aria-hidden="true">·</span>
                <span className="inline-flex items-center gap-0.5 text-orange-600 dark:text-orange-300 font-semibold">
                  <Flame className="w-3 h-3" />
                  {toBengaliDigits(achievementSummary.currentStreak)} দিন
                </span>
              </p>
            </div>
          </button>
        </div>

        {/* Search Input */}
        <div className="relative">
          <Search className="w-4 h-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="খুঁজুন... (যেমন: কালেমা, সূরা কাউসার, হাঁচি, জুতা, ইব্রাহীম, মেডেল)"
            className="w-full min-h-[44px] pl-10 pr-10 py-2 rounded-xl border border-stone-200 dark:border-emerald-900/70 bg-white dark:bg-[#0F1815] text-sm text-stone-900 dark:text-stone-100 placeholder:text-stone-400 focus:outline-none focus:border-emerald-600"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              aria-label="সার্চ মুছুন"
              className="w-8 h-8 rounded-lg flex items-center justify-center text-stone-400 hover:text-stone-700 dark:hover:text-stone-200 absolute right-1.5 top-1/2 -translate-y-1/2"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* 7 Clear Curriculum & Achievement SubTabs */}
        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2">
          <button
            type="button"
            onClick={() => navigateToSubTab('kalima')}
            className={`min-h-[44px] px-3 py-2 rounded-xl border text-xs font-semibold inline-flex items-center justify-center gap-1.5 whitespace-nowrap transition-colors ${
              subTab === 'kalima'
                ? 'border-emerald-700 bg-emerald-700 text-white'
                : 'border-stone-200 dark:border-emerald-900/70 bg-white dark:bg-[#0F1815] text-stone-700 dark:text-stone-200'
            }`}
          >
            <Sparkles className="w-4 h-4 shrink-0" />
            <span>কালেমা ও ঈমান</span>
          </button>

          <button
            type="button"
            onClick={() => navigateToSubTab('surahdua')}
            className={`min-h-[44px] px-3 py-2 rounded-xl border text-xs font-semibold inline-flex items-center justify-center gap-1.5 whitespace-nowrap transition-colors ${
              subTab === 'surahdua'
                ? 'border-emerald-700 bg-emerald-700 text-white'
                : 'border-stone-200 dark:border-emerald-900/70 bg-white dark:bg-[#0F1815] text-stone-700 dark:text-stone-200'
            }`}
          >
            <BookOpenCheck className="w-4 h-4 shrink-0" />
            <span>সূরা ও দোয়া</span>
          </button>

          <button
            type="button"
            onClick={() => navigateToSubTab('wudusalah')}
            className={`min-h-[44px] px-3 py-2 rounded-xl border text-xs font-semibold inline-flex items-center justify-center gap-1.5 whitespace-nowrap transition-colors ${
              subTab === 'wudusalah'
                ? 'border-emerald-700 bg-emerald-700 text-white'
                : 'border-stone-200 dark:border-emerald-900/70 bg-white dark:bg-[#0F1815] text-stone-700 dark:text-stone-200'
            }`}
          >
            <Droplets className="w-4 h-4 shrink-0" />
            <span>অজু ও নামাজ</span>
          </button>

          <button
            type="button"
            onClick={() => navigateToSubTab('adab')}
            className={`min-h-[44px] px-3 py-2 rounded-xl border text-xs font-semibold inline-flex items-center justify-center gap-1.5 whitespace-nowrap transition-colors ${
              subTab === 'adab'
                ? 'border-emerald-700 bg-emerald-700 text-white'
                : 'border-stone-200 dark:border-emerald-900/70 bg-white dark:bg-[#0F1815] text-stone-700 dark:text-stone-200'
            }`}
          >
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>সুন্নাহ ও আদব</span>
          </button>

          <button
            type="button"
            onClick={() => navigateToSubTab('stories')}
            className={`min-h-[44px] px-3 py-2 rounded-xl border text-xs font-semibold inline-flex items-center justify-center gap-1.5 whitespace-nowrap transition-colors ${
              subTab === 'stories'
                ? 'border-emerald-700 bg-emerald-700 text-white'
                : 'border-stone-200 dark:border-emerald-900/70 bg-white dark:bg-[#0F1815] text-stone-700 dark:text-stone-200'
            }`}
          >
            <BookOpen className="w-4 h-4 shrink-0" />
            <span>নবী-রাসূলের গল্প</span>
          </button>

          <button
            type="button"
            onClick={() => navigateToSubTab('quiz')}
            className={`min-h-[44px] px-3 py-2 rounded-xl border text-xs font-semibold inline-flex items-center justify-center gap-1.5 whitespace-nowrap transition-colors ${
              subTab === 'quiz'
                ? 'border-emerald-700 bg-emerald-700 text-white'
                : 'border-stone-200 dark:border-emerald-900/70 bg-white dark:bg-[#0F1815] text-stone-700 dark:text-stone-200'
            }`}
          >
            <Award className="w-4 h-4 shrink-0" />
            <span>ছোটদের কুইজ</span>
          </button>

          <button
            type="button"
            onClick={() => navigateToSubTab('achievements')}
            className={`col-span-2 sm:col-span-2 lg:col-span-1 min-h-[44px] px-3 py-2 rounded-xl border text-xs font-semibold inline-flex items-center justify-center gap-1.5 whitespace-nowrap transition-colors tabular-nums ${
              subTab === 'achievements'
                ? 'border-amber-600 bg-amber-600 text-white'
                : 'border-amber-300/80 dark:border-amber-800/70 bg-amber-50/75 dark:bg-amber-950/30 text-amber-800 dark:text-amber-300'
            }`}
          >
            <Trophy className="w-4 h-4 shrink-0" />
            <span>লিডারবোর্ড ও লেভেল</span>
          </button>
        </div>
      </section>

      <MedalUnlockCelebrationBanner
        medals={unlockedToastMedals}
        dailyChestUnlocked={dailyChestToast}
        upgradedLevel={upgradedLevelToast}
        unlockedTitle={unlockedTitleToast}
        onDismiss={() => {
          setUnlockedToastMedals([]);
          setDailyChestToast(false);
          setUpgradedLevelToast(null);
          setUnlockedTitleToast(null);
        }}
        onShareCard={onShareCard}
      />

      {/* 1. Kalima & Islam Basics Tab */}
      {subTab === 'kalima' && (
        <div className="space-y-6">
          {/* Five Pillars & Core Basics */}
          {filteredBasics.length > 0 && (
            <section className="space-y-3">
              <div>
                <h2 className="text-base sm:text-lg font-bold text-stone-900 dark:text-stone-100">
                  ইসলামের ৫টি স্তম্ভ ও দ্বীনের প্রাথমিক পরিচয়
                </h2>
                <p className="text-xs text-stone-500 dark:text-stone-400">
                  ছোটদের জন্য ইসলামের মূল ভিত্তি, প্রিয় নবীজি ﷺ, আসমানি কিতাব ও ফেরেশতা পরিচিতি
                </p>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {filteredBasics.map((item) => (
                  <article
                    key={item.id}
                    className="rounded-2xl border border-stone-200/90 dark:border-emerald-950/70 bg-white dark:bg-[#121C19] p-4 space-y-2 shadow-sm"
                  >
                    <p className="text-[11px] font-semibold text-emerald-700 dark:text-emerald-400">
                      {item.group} · {item.orderBn}
                    </p>
                    <h3 className="text-sm sm:text-base font-bold text-stone-900 dark:text-stone-100">
                      {item.titleBn}
                    </h3>
                    <p className="text-xs sm:text-sm text-stone-700 dark:text-stone-300 leading-relaxed">
                      {item.shortDescBn}
                    </p>
                    <p className="text-xs text-amber-800 dark:text-amber-300 font-medium pt-1">
                      মনে রাখব: {item.keyFactBn}
                    </p>
                  </article>
                ))}
              </div>
            </section>
          )}

          {/* Kalimas */}
          <section className="space-y-3.5">
            <div>
              <h2 className="text-base sm:text-lg font-bold text-stone-900 dark:text-stone-100">
                কালেমা ও ঈমানের ঘোষণা
              </h2>
              <p className="text-xs text-stone-500 dark:text-stone-400">
                প্রতিটি কালেমা অর্থসহ শুদ্ধভাবে মুখস্থ করে নিই
              </p>
            </div>
            {filteredKalimas.map((k) => {
              const isSpeaking = speakingId === k.id;
              const isMemorized = progress.memorizedKalimaIds.includes(k.id);
              const ttsText = `${k.titleBn}। উচ্চারণ: ${k.pronunciationBn}। অর্থ: ${k.meaningBn}। ছোটদের শিক্ষা: ${k.kidLessonBn}`;
              return (
                <article
                  key={k.id}
                  className="rounded-2xl border border-stone-200/90 dark:border-emerald-950/70 bg-white dark:bg-[#121C19] p-4 sm:p-5 space-y-3 shadow-sm"
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <p className="text-[11px] font-semibold text-emerald-700 dark:text-emerald-400">
                        {k.subtitleBn}
                      </p>
                      <h3 className="text-base sm:text-lg font-bold text-stone-900 dark:text-stone-100 mt-0.5">
                        {k.titleBn}
                      </h3>
                    </div>
                    <button
                      type="button"
                      onClick={() => toggleMemorizedKalima(k.id)}
                      className={`min-h-[38px] px-3 py-1.5 rounded-xl border text-xs font-semibold inline-flex items-center gap-1.5 transition-colors ${
                        isMemorized
                          ? 'border-amber-400 bg-amber-50 dark:bg-amber-950/45 text-amber-700 dark:text-amber-300'
                          : 'border-stone-200 dark:border-emerald-900/70 bg-stone-50 dark:bg-[#0F1815] text-stone-700 dark:text-stone-200'
                      }`}
                    >
                      <Star className={`w-3.5 h-3.5 ${isMemorized ? 'fill-current' : ''}`} />
                      <span>
                        {isMemorized ? 'মুখস্থ হয়েছে (+২০ পয়েন্ট)' : 'মুখস্থ করেছি (+২★)'}
                      </span>
                    </button>
                  </div>

                  <div className="rounded-xl border border-emerald-200/70 dark:border-emerald-900/60 bg-emerald-50/45 dark:bg-[#0F1815] p-3.5 space-y-2">
                    <p
                      dir="rtl"
                      lang="ar"
                      className="font-arabic text-right text-xl sm:text-2xl leading-[2.15] text-stone-900 dark:text-stone-100"
                    >
                      {k.arabic}
                    </p>
                    <p className="text-xs sm:text-sm text-emerald-900 dark:text-emerald-300 leading-relaxed">
                      <span className="font-semibold">উচ্চারণ:</span> {k.pronunciationBn}
                    </p>
                    <p className="text-xs sm:text-sm text-stone-700 dark:text-stone-300 leading-relaxed">
                      <span className="font-semibold">সহজ অর্থ:</span> {k.meaningBn}
                    </p>
                  </div>

                  <p className="text-xs sm:text-sm text-amber-900 dark:text-amber-200 bg-amber-50/70 dark:bg-amber-950/25 border border-amber-200/70 dark:border-amber-900/50 rounded-xl p-3">
                    <span className="font-bold">সোনামণিদের শিক্ষা:</span> {k.kidLessonBn}
                  </p>

                  <div className="flex flex-wrap items-center justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => speakBengali(k.id, ttsText)}
                      className={`min-h-[40px] px-3.5 py-2 rounded-xl border text-xs font-semibold inline-flex items-center gap-1.5 transition-colors ${
                        isSpeaking
                          ? 'border-emerald-600 bg-emerald-700 text-white'
                          : 'border-stone-200 dark:border-emerald-900/70 bg-stone-50 dark:bg-[#0F1815] text-stone-700 dark:text-stone-200'
                      }`}
                    >
                      {isSpeaking ? (
                        <Square className="w-3.5 h-3.5" />
                      ) : (
                        <Volume2 className="w-3.5 h-3.5" />
                      )}
                      <span>{isSpeaking ? 'থামান' : 'পড়ে শোনান'}</span>
                    </button>

                    {onShareCard && (
                      <button
                        type="button"
                        onClick={() =>
                          onShareCard({
                            badge: k.titleBn,
                            arabic: k.arabic,
                            bangla: k.meaningBn,
                            reference: 'ছোটদের ইসলামি শিক্ষা · Nur - al islam',
                          })
                        }
                        className="min-h-[40px] px-3.5 py-2 rounded-xl border border-emerald-200 dark:border-emerald-800 bg-emerald-50/75 dark:bg-emerald-950/60 text-xs font-semibold text-emerald-800 dark:text-emerald-300 inline-flex items-center gap-1.5"
                      >
                        <Share2 className="w-3.5 h-3.5" />
                        <span>শেয়ার কার্ড</span>
                      </button>
                    )}
                  </div>
                </article>
              );
            })}
          </section>
        </div>
      )}

      {/* 2. Short Surahs & Daily Kids Duas Tab */}
      {subTab === 'surahdua' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="inline-flex p-1 rounded-xl bg-stone-100 dark:bg-[#0F1815] border border-stone-200 dark:border-emerald-900/70">
              <button
                type="button"
                onClick={() => navigateToSurahDuaSection('surah')}
                className={`min-h-[38px] px-4 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                  surahDuaSection === 'surah'
                    ? 'bg-emerald-700 text-white shadow-sm'
                    : 'text-stone-700 dark:text-stone-300'
                }`}
              >
                ছোট সূরা ({toBengaliDigits(KIDS_SHORT_SURAHS.length)}টি)
              </button>
              <button
                type="button"
                onClick={() => navigateToSurahDuaSection('dua')}
                className={`min-h-[38px] px-4 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                  surahDuaSection === 'dua'
                    ? 'bg-emerald-700 text-white shadow-sm'
                    : 'text-stone-700 dark:text-stone-300'
                }`}
              >
                দৈনন্দিন দোয়া ({toBengaliDigits(KIDS_DAILY_DUAS.length)}টি)
              </button>
            </div>

            <p className="text-xs font-semibold text-emerald-700 dark:text-emerald-300 tabular-nums">
              মুখস্থ: সূরা {toBengaliDigits(progress.memorizedSurahIds.length)}/
              {toBengaliDigits(KIDS_SHORT_SURAHS.length)} · দোয়া{' '}
              {toBengaliDigits(progress.memorizedDuaIds.length)}/
              {toBengaliDigits(KIDS_DAILY_DUAS.length)}
            </p>
          </div>

          {surahAudioError && (
            <div className="rounded-xl border border-amber-200 dark:border-amber-900/60 bg-amber-50 dark:bg-amber-950/35 px-4 py-2.5 text-xs text-amber-900 dark:text-amber-200">
              {surahAudioError}
            </div>
          )}

          {surahDuaSection === 'surah' ? (
            <div className="space-y-4">
              {filteredSurahs.map((surah) => {
                const isMemorized = progress.memorizedSurahIds.includes(surah.id);
                const isReciting = playingSurahId === surah.id;
                const isBuffering = bufferingSurahId === surah.id;
                const isSpeakingMeaning = speakingId === surah.id;
                const ttsSummary = `${surah.titleBn}। ফজিলত: ${surah.benefitBn}। অর্থসমূহ: ${surah.verses
                  .map((v) => v.meaningBn)
                  .join(' ')}`;

                return (
                  <article
                    key={surah.id}
                    className="rounded-2xl border border-stone-200/90 dark:border-emerald-950/70 bg-white dark:bg-[#121C19] p-4 sm:p-5 space-y-3.5 shadow-sm"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <p className="text-[11px] font-semibold text-emerald-700 dark:text-emerald-400">
                          {surah.meaningTitleBn} · {toBengaliDigits(surah.totalAyahs)} আয়াত
                        </p>
                        <h3 className="text-base sm:text-lg font-bold text-stone-900 dark:text-stone-100 mt-0.5">
                          {surah.titleBn}
                        </h3>
                        <p className="text-xs text-stone-600 dark:text-stone-300 mt-0.5">
                          {surah.benefitBn}
                        </p>
                      </div>

                      <button
                        type="button"
                        onClick={() => toggleMemorizedSurah(surah.id)}
                        className={`min-h-[38px] px-3 py-1.5 rounded-xl border text-xs font-semibold inline-flex items-center gap-1.5 transition-colors ${
                          isMemorized
                            ? 'border-amber-400 bg-amber-50 dark:bg-amber-950/45 text-amber-700 dark:text-amber-300'
                            : 'border-stone-200 dark:border-emerald-900/70 bg-stone-50 dark:bg-[#0F1815] text-stone-700 dark:text-stone-200'
                        }`}
                      >
                        <Star className={`w-3.5 h-3.5 ${isMemorized ? 'fill-current' : ''}`} />
                        <span>{isMemorized ? 'মুখস্থ হয়েছে (+৩★)' : 'মুখস্থ করেছি (+৩★)'}</span>
                      </button>
                    </div>

                    <div className="divide-y divide-stone-100 dark:divide-emerald-950/60 rounded-xl border border-emerald-200/70 dark:border-emerald-900/60 bg-emerald-50/35 dark:bg-[#0F1815] px-3.5">
                      {surah.verses.map((v) => {
                        const isAyahActive = isReciting && activeRecitingAyah === v.ayahNum;
                        return (
                          <div
                            key={v.ayahNum}
                            className={`py-3 space-y-1.5 transition-colors ${
                              isAyahActive ? 'bg-emerald-100/70 dark:bg-emerald-900/35 -mx-3.5 px-3.5 rounded-lg' : ''
                            }`}
                          >
                            <div className="flex items-start justify-between gap-2">
                              <span className="text-[11px] font-bold text-emerald-700 dark:text-emerald-400 tabular-nums shrink-0 mt-1">
                                আয়াত {toBengaliDigits(v.ayahNum)}
                              </span>
                              <p
                                dir="rtl"
                                lang="ar"
                                className="font-arabic text-right text-xl sm:text-2xl leading-[2.1] text-stone-900 dark:text-stone-100"
                              >
                                {v.arabic}
                              </p>
                            </div>
                            <p className="text-xs sm:text-sm text-emerald-900 dark:text-emerald-300">
                              <span className="font-semibold">উচ্চারণ:</span> {v.pronunciationBn}
                            </p>
                            <p className="text-xs sm:text-sm text-stone-700 dark:text-stone-300">
                              <span className="font-semibold">অর্থ:</span> {v.meaningBn}
                            </p>
                          </div>
                        );
                      })}
                    </div>

                    <div className="flex flex-wrap items-center justify-end gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          handleToggleSurahAudio(surah.id, surah.surahId, surah.totalAyahs)
                        }
                        className={`min-h-[40px] px-3.5 py-2 rounded-xl border text-xs font-semibold inline-flex items-center gap-1.5 transition-colors ${
                          isReciting
                            ? 'border-emerald-600 bg-emerald-700 text-white'
                            : 'border-emerald-300 dark:border-emerald-800 bg-emerald-50/75 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300'
                        }`}
                      >
                        {isBuffering ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        ) : isReciting ? (
                          <Pause className="w-3.5 h-3.5" />
                        ) : (
                          <Play className="w-3.5 h-3.5" />
                        )}
                        <span>{isReciting ? 'তিলাওয়াত থামান' : 'আরবি তিলাওয়াত শুনুন'}</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => speakBengali(surah.id, ttsSummary)}
                        className={`min-h-[40px] px-3.5 py-2 rounded-xl border text-xs font-semibold inline-flex items-center gap-1.5 transition-colors ${
                          isSpeakingMeaning
                            ? 'border-emerald-600 bg-emerald-700 text-white'
                            : 'border-stone-200 dark:border-emerald-900/70 bg-stone-50 dark:bg-[#0F1815] text-stone-700 dark:text-stone-200'
                        }`}
                      >
                        {isSpeakingMeaning ? (
                          <Square className="w-3.5 h-3.5" />
                        ) : (
                          <Volume2 className="w-3.5 h-3.5" />
                        )}
                        <span>{isSpeakingMeaning ? 'থামান' : 'বাংলা অর্থ শুনুন'}</span>
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
              {filteredDailyDuas.map((dua) => {
                const isMemorized = progress.memorizedDuaIds.includes(dua.id);
                const isSpeaking = speakingId === dua.id;
                const ttsPayload = `${dua.titleBn}। কখন পড়ব: ${dua.occasionBn}। উচ্চারণ: ${dua.pronunciationBn}। অর্থ: ${dua.meaningBn}`;
                return (
                  <article
                    key={dua.id}
                    className="rounded-2xl border border-stone-200/90 dark:border-emerald-950/70 bg-white dark:bg-[#121C19] p-4 space-y-3 shadow-sm flex flex-col justify-between"
                  >
                    <div className="space-y-2.5">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <p className="text-[11px] font-semibold text-emerald-700 dark:text-emerald-400">
                            {dua.occasionBn} · {dua.reference}
                          </p>
                          <h3 className="text-sm sm:text-base font-bold text-stone-900 dark:text-stone-100 mt-0.5">
                            {dua.titleBn}
                          </h3>
                        </div>
                        <button
                          type="button"
                          onClick={() => toggleMemorizedDua(dua.id)}
                          className={`min-h-[34px] px-2.5 py-1 rounded-lg border text-[11px] font-semibold inline-flex items-center gap-1 shrink-0 transition-colors ${
                            isMemorized
                              ? 'border-amber-400 bg-amber-50 dark:bg-amber-950/45 text-amber-700 dark:text-amber-300'
                              : 'border-stone-200 dark:border-emerald-900/70 bg-stone-50 dark:bg-[#0F1815] text-stone-600 dark:text-stone-300'
                          }`}
                        >
                          <Star className={`w-3 h-3 ${isMemorized ? 'fill-current' : ''}`} />
                          <span>{isMemorized ? 'মুখস্থ (+২★)' : 'মুখস্থ'}</span>
                        </button>
                      </div>

                      <div className="rounded-xl border border-emerald-200/70 dark:border-emerald-900/60 bg-emerald-50/45 dark:bg-[#0F1815] p-3 space-y-1.5">
                        <p
                          dir="rtl"
                          lang="ar"
                          className="font-arabic text-right text-xl leading-[2.05] text-stone-900 dark:text-stone-100"
                        >
                          {dua.arabic}
                        </p>
                        <p className="text-xs text-emerald-900 dark:text-emerald-300">
                          <span className="font-semibold">উচ্চারণ:</span> {dua.pronunciationBn}
                        </p>
                        <p className="text-xs text-stone-700 dark:text-stone-300">
                          <span className="font-semibold">অর্থ:</span> {dua.meaningBn}
                        </p>
                      </div>

                      <p className="text-[11px] text-amber-900 dark:text-amber-200 bg-amber-50/70 dark:bg-amber-950/25 border border-amber-200/60 dark:border-amber-900/50 rounded-lg px-3 py-2">
                        <span className="font-bold">সুন্নাহ টিপস:</span> {dua.tipBn}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center justify-end gap-1.5 pt-1">
                      <button
                        type="button"
                        onClick={() => speakBengali(dua.id, ttsPayload)}
                        className={`min-h-[38px] px-3 py-1.5 rounded-xl border text-xs font-semibold inline-flex items-center gap-1.5 ${
                          isSpeaking
                            ? 'border-emerald-600 bg-emerald-700 text-white'
                            : 'border-stone-200 dark:border-emerald-900/70 bg-stone-50 dark:bg-[#0F1815] text-stone-700 dark:text-stone-200'
                        }`}
                      >
                        {isSpeaking ? (
                          <Square className="w-3.5 h-3.5" />
                        ) : (
                          <Volume2 className="w-3.5 h-3.5" />
                        )}
                        <span>{isSpeaking ? 'থামান' : 'শুনুন'}</span>
                      </button>

                      {onShareCard && (
                        <button
                          type="button"
                          onClick={() =>
                            onShareCard({
                              badge: `ছোটদের দোয়া · ${dua.occasionBn}`,
                              arabic: dua.arabic,
                              bangla: dua.meaningBn,
                              reference: dua.reference,
                            })
                          }
                          className="min-h-[38px] px-3 py-1.5 rounded-xl border border-emerald-200 dark:border-emerald-800 bg-emerald-50/75 dark:bg-emerald-950/60 text-xs font-semibold text-emerald-800 dark:text-emerald-300 inline-flex items-center gap-1.5"
                        >
                          <Share2 className="w-3.5 h-3.5" />
                          <span>শেয়ার</span>
                        </button>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* 3. Wudu & Salah Guide Tab */}
      {subTab === 'wudusalah' && (
        <div className="space-y-6">
          {/* Wudu Step-by-Step */}
          <section className="space-y-3.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-base sm:text-lg font-bold text-stone-900 dark:text-stone-100">
                  ধাপে ধাপে অজু শেখা (৮টি সহজ ধাপ)
                </h2>
                <p className="text-xs text-stone-500 dark:text-stone-400">
                  প্রতিটি ধাপ পড়ে টিক দিলে অজু অনুশীলন সম্পূর্ণ (+৩ তারা) হবে
                </p>
              </div>
              <span className="text-xs font-bold text-emerald-700 dark:text-emerald-300 tabular-nums">
                {toBengaliDigits(progress.practicedWuduIds.length)} /{' '}
                {toBengaliDigits(KIDS_WUDU_STEPS.length)} ধাপ সম্পন্ন
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {KIDS_WUDU_STEPS.map((step) => {
                const isDone = progress.practicedWuduIds.includes(step.id);
                return (
                  <button
                    key={step.id}
                    type="button"
                    onClick={() => togglePracticedWudu(step.id)}
                    className={`text-left rounded-2xl border p-4 space-y-2 transition-colors ${
                      isDone
                        ? 'border-emerald-500 bg-emerald-50/75 dark:bg-emerald-950/45'
                        : 'border-stone-200/90 dark:border-emerald-950/70 bg-white dark:bg-[#121C19] hover:border-emerald-500/60'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="text-[11px] font-bold text-emerald-700 dark:text-emerald-400">
                          {step.stepNoBn}
                        </p>
                        <h3 className="text-sm font-bold text-stone-900 dark:text-stone-100 mt-0.5">
                          {step.titleBn}
                        </h3>
                      </div>
                      <span
                        className={`w-6 h-6 rounded-lg border flex items-center justify-center shrink-0 ${
                          isDone
                            ? 'bg-emerald-600 border-emerald-600 text-white'
                            : 'border-stone-300 dark:border-emerald-800 bg-stone-50 dark:bg-[#0F1815]'
                        }`}
                      >
                        {isDone && <Check className="w-4 h-4" />}
                      </span>
                    </div>
                    <p className="text-xs text-stone-600 dark:text-stone-300 leading-relaxed">
                      {step.detailBn}
                    </p>
                    {step.arabic && (
                      <div className="rounded-xl bg-white/80 dark:bg-[#0F1815] border border-emerald-200/70 dark:border-emerald-900/50 p-2.5 space-y-1">
                        <p dir="rtl" lang="ar" className="font-arabic text-right text-lg text-stone-900 dark:text-stone-100">
                          {step.arabic}
                        </p>
                        {step.pronunciationBn && (
                          <p className="text-[11px] text-emerald-800 dark:text-emerald-300">
                            {step.pronunciationBn}
                          </p>
                        )}
                      </div>
                    )}
                  </button>
                );
              })}
            </div>
          </section>

          {/* Five Daily Prayers Chart */}
          <section className="rounded-2xl border border-stone-200/90 dark:border-emerald-950/70 bg-white dark:bg-[#121C19] p-4 sm:p-5 space-y-3 shadow-sm">
            <div>
              <h2 className="text-base font-bold text-stone-900 dark:text-stone-100">
                পাঁচ ওয়াক্ত নামাজ ও রাকাত সংখ্যা
              </h2>
              <p className="text-xs text-stone-500 dark:text-stone-400">
                ছোটরা শুরুতে কমপক্ষে প্রতিটি ওয়াক্তের ফরজ রাকাতগুলো সময়মতো পড়ার অভ্যাস করব
              </p>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5">
              {KIDS_SALAH_FIVE_DAILY.map((p) => (
                <div
                  key={p.id}
                  className="rounded-xl border border-emerald-200/70 dark:border-emerald-900/60 bg-emerald-50/45 dark:bg-[#0F1815] p-3 space-y-1"
                >
                  <h3 className="text-sm font-bold text-emerald-900 dark:text-emerald-200">
                    {p.nameBn}
                  </h3>
                  <p className="text-xs font-semibold text-stone-800 dark:text-stone-100">
                    {p.farzRakatBn}
                  </p>
                  <p className="text-[11px] text-stone-500 dark:text-stone-400">{p.sunnahNoteBn}</p>
                  <p className="text-[11px] text-emerald-700 dark:text-emerald-400 pt-0.5">
                    {p.timeBn}
                  </p>
                </div>
              ))}
            </div>
          </section>

          {/* Salah Postures & Tasbih */}
          <section className="space-y-3">
            <div>
              <h2 className="text-base sm:text-lg font-bold text-stone-900 dark:text-stone-100">
                নামাজ আদায়ের সহজ ৪টি ধাপ ও তাসবিহ
              </h2>
              <p className="text-xs text-stone-500 dark:text-stone-400">
                দাঁড়ানো, রুকু, সিজদা ও বৈঠকে কী পড়তে হয় সুন্দরভাবে শিখে নিই
              </p>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
              {KIDS_SALAH_POSTURE_STEPS.map((st) => {
                const isSpeaking = speakingId === st.id;
                const ttsText = `${st.stepNoBn} ${st.titleBn}। ${st.actionBn} ${
                  st.tasbihBn ? `তাসবিহ: ${st.tasbihBn}। অর্থ: ${st.meaningBn}` : ''
                }`;
                return (
                  <article
                    key={st.id}
                    className="rounded-2xl border border-stone-200/90 dark:border-emerald-950/70 bg-white dark:bg-[#121C19] p-4 space-y-3 shadow-sm"
                  >
                    <div>
                      <p className="text-[11px] font-bold text-emerald-700 dark:text-emerald-400">
                        {st.stepNoBn}
                      </p>
                      <h3 className="text-sm sm:text-base font-bold text-stone-900 dark:text-stone-100 mt-0.5">
                        {st.titleBn}
                      </h3>
                    </div>
                    <p className="text-xs sm:text-sm text-stone-700 dark:text-stone-300 leading-relaxed">
                      {st.actionBn}
                    </p>
                    {st.tasbihAr && (
                      <div className="rounded-xl border border-emerald-200/70 dark:border-emerald-900/60 bg-emerald-50/45 dark:bg-[#0F1815] p-3 space-y-1.5">
                        <p dir="rtl" lang="ar" className="font-arabic text-right text-lg sm:text-xl text-stone-900 dark:text-stone-100">
                          {st.tasbihAr}
                        </p>
                        {st.tasbihBn && (
                          <p className="text-xs text-emerald-900 dark:text-emerald-300">
                            <span className="font-semibold">উচ্চারণ:</span> {st.tasbihBn}
                          </p>
                        )}
                        {st.meaningBn && (
                          <p className="text-xs text-stone-600 dark:text-stone-300">
                            <span className="font-semibold">অর্থ:</span> {st.meaningBn}
                          </p>
                        )}
                      </div>
                    )}
                    <div className="flex justify-end">
                      <button
                        type="button"
                        onClick={() => speakBengali(st.id, ttsText)}
                        className={`min-h-[38px] px-3 py-1.5 rounded-xl border text-xs font-semibold inline-flex items-center gap-1.5 ${
                          isSpeaking
                            ? 'border-emerald-600 bg-emerald-700 text-white'
                            : 'border-stone-200 dark:border-emerald-900/70 bg-stone-50 dark:bg-[#0F1815] text-stone-700 dark:text-stone-200'
                        }`}
                      >
                        {isSpeaking ? (
                          <Square className="w-3.5 h-3.5" />
                        ) : (
                          <Volume2 className="w-3.5 h-3.5" />
                        )}
                        <span>{isSpeaking ? 'থামান' : 'পড়ে শোনান'}</span>
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          </section>
        </div>
      )}

      {/* 4. Daily Adab Checklist Tab */}
      {subTab === 'adab' && (
        <div className="space-y-4">
          <div className="rounded-2xl border border-amber-200/80 dark:border-emerald-900/70 bg-white dark:bg-[#121C19] p-4 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-bold text-stone-900 dark:text-stone-100">
                আজকের সুন্নাহ, ভালো অভ্যাস ও স্টার কালেকশন ({toBengaliDigits(KIDS_ADAB_HABITS.length)}টি)
              </h2>
              <p className="text-xs text-stone-500 dark:text-stone-400">
                প্রতিটি সুন্নাহ আমল করে কার্ডে ট্যাপ করলেই আজকের স্টার যোগ হবে
              </p>
            </div>
            <div className="text-right">
              <p className="text-sm font-bold text-amber-600 dark:text-amber-300 tabular-nums">
                আজকে {toBengaliDigits(todayAdabStars)}টি স্টার অর্জিত
              </p>
              <p className="text-[11px] font-semibold text-emerald-700 dark:text-emerald-300 tabular-nums">
                সম্পন্ন: {toBengaliDigits(completedAdabCount)} / {toBengaliDigits(KIDS_ADAB_HABITS.length)}টি
              </p>
            </div>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {(
              ['সব', 'ঘর ও খাওয়া', 'কথাবার্তা ও চরিত্র', 'মসজিদ ও পরিচ্ছন্নতা'] as const
            ).map((cat) => {
              const count =
                cat === 'সব'
                  ? KIDS_ADAB_HABITS.length
                  : KIDS_ADAB_HABITS.filter((h) => h.category === cat).length;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setAdabFilter(cat)}
                  className={`min-h-[38px] px-3.5 py-1.5 rounded-xl border text-xs font-semibold transition-colors tabular-nums ${
                    adabFilter === cat
                      ? 'border-emerald-700 bg-emerald-700 text-white'
                      : 'border-stone-200 dark:border-emerald-900/70 bg-white dark:bg-[#121C19] text-stone-700 dark:text-stone-200'
                  }`}
                >
                  {cat} ({toBengaliDigits(count)})
                </button>
              );
            })}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {filteredAdab.map((habit) => {
              const isDone = Boolean(progress.doneHabitsToday[habit.id]);
              const isSpeaking = speakingId === habit.id;
              const ttsText = `${habit.titleBn}। সুন্নাহ বা দোয়া: ${habit.duaOrSunnahBn}। কেন করব: ${habit.explanationBn}। যা করব না: ${habit.avoidBn}`;
              return (
                <article
                  key={habit.id}
                  className={`rounded-2xl border p-4 flex flex-col justify-between gap-3 transition-colors ${
                    isDone
                      ? 'border-emerald-500 bg-emerald-50/75 dark:bg-emerald-950/45'
                      : 'border-stone-200/90 dark:border-emerald-950/70 bg-white dark:bg-[#121C19] hover:border-emerald-500/60'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => toggleHabit(habit.id)}
                    className="w-full text-left space-y-2"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-start gap-2.5">
                        <span
                          className={`w-6 h-6 rounded-lg border flex items-center justify-center shrink-0 mt-0.5 ${
                            isDone
                              ? 'bg-emerald-600 border-emerald-600 text-white'
                              : 'border-stone-300 dark:border-emerald-800 bg-stone-50 dark:bg-[#0F1815]'
                          }`}
                        >
                          {isDone && <Check className="w-4 h-4" />}
                        </span>
                        <div>
                          <h3 className="text-sm font-bold text-stone-900 dark:text-stone-100">
                            {habit.titleBn}
                          </h3>
                          <p className="text-xs font-medium text-emerald-700 dark:text-emerald-300 mt-0.5">
                            {habit.duaOrSunnahBn}
                          </p>
                        </div>
                      </div>
                      <span className="inline-flex items-center gap-1 text-xs font-bold text-amber-600 dark:text-amber-300 shrink-0 tabular-nums">
                        <Star className={`w-3.5 h-3.5 ${isDone ? 'fill-current' : ''}`} />
                        <span>+{toBengaliDigits(habit.stars)}</span>
                      </span>
                    </div>

                    {habit.arabic && (
                      <p
                        dir="rtl"
                        lang="ar"
                        className="font-arabic text-right text-lg text-stone-900 dark:text-stone-100 pt-1"
                      >
                        {habit.arabic}
                      </p>
                    )}

                    <p className="text-xs text-stone-600 dark:text-stone-300 leading-relaxed">
                      {habit.explanationBn}
                    </p>
                    <p className="text-[11px] text-rose-700 dark:text-rose-300">
                      <span className="font-semibold">যা করব না:</span> {habit.avoidBn}
                    </p>
                  </button>

                  <div className="flex items-center justify-between gap-2 pt-2 border-t border-stone-100 dark:border-emerald-950/60">
                    <span className="text-[11px] font-medium text-stone-500 dark:text-stone-400">
                      {habit.category || 'দৈনন্দিন সুন্নাহ'} · {isDone ? 'আজ সম্পন্ন হয়েছে' : 'টিক দিতে উপরে ট্যাপ করুন'}
                    </span>
                    <button
                      type="button"
                      onClick={() => speakBengali(habit.id, ttsText)}
                      className={`min-h-[34px] px-2.5 py-1 rounded-lg border text-[11px] font-semibold inline-flex items-center gap-1 shrink-0 ${
                        isSpeaking
                          ? 'border-emerald-600 bg-emerald-700 text-white'
                          : 'border-stone-200 dark:border-emerald-900/70 bg-stone-50 dark:bg-[#0F1815] text-stone-700 dark:text-stone-200'
                      }`}
                    >
                      {isSpeaking ? (
                        <Square className="w-3 h-3" />
                      ) : (
                        <Volume2 className="w-3 h-3" />
                      )}
                      <span>{isSpeaking ? 'থামান' : 'শুনুন'}</span>
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      )}

      {/* 5. Stories Tab */}
      {subTab === 'stories' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="inline-flex flex-wrap p-1 rounded-xl bg-stone-100 dark:bg-[#0F1815] border border-stone-200 dark:border-emerald-900/70">
              {(['সব', 'নবীগণের গল্প', 'সাহাবীদের গল্প'] as const).map((cat) => {
                const count =
                  cat === 'সব'
                    ? KIDS_STORIES.length
                    : KIDS_STORIES.filter((s) => s.category === cat).length;
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setStoryFilter(cat)}
                    className={`min-h-[36px] px-3 py-1 rounded-lg text-xs font-semibold transition-colors tabular-nums ${
                      storyFilter === cat
                        ? 'bg-emerald-700 text-white shadow-sm'
                        : 'text-stone-700 dark:text-stone-300'
                    }`}
                  >
                    {cat} ({toBengaliDigits(count)})
                  </button>
                );
              })}
            </div>
            <span className="text-xs font-semibold text-amber-700 dark:text-amber-300 tabular-nums">
              গল্প পড়া হয়েছে: {toBengaliDigits(progress.storiesReadIds.length)} /{' '}
              {toBengaliDigits(KIDS_STORIES.length)}
            </span>
          </div>

          {filteredStories.map((story) => {
            const isRead = progress.storiesReadIds.includes(story.id);
            const isSpeaking = speakingId === story.id;
            const ttsText = `${story.titleBn}। ${story.storyParagraphsBn.join(' ')} আজকের শিক্ষা: ${story.moralBn}`;
            return (
              <article
                key={story.id}
                className="rounded-2xl border border-stone-200/90 dark:border-emerald-950/70 bg-white dark:bg-[#121C19] p-4 sm:p-5 space-y-3.5 shadow-sm"
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <p className="text-[11px] font-semibold text-amber-700 dark:text-amber-400">
                      {story.category} · {story.ageTagBn} · {story.heroNameBn}
                    </p>
                    <h2 className="text-base sm:text-lg font-bold text-stone-900 dark:text-stone-100 mt-0.5">
                      {story.titleBn}
                    </h2>
                  </div>
                  <span className="text-[11px] font-medium text-stone-500 dark:text-stone-400">
                    {story.reference}
                  </span>
                </div>

                <div className="space-y-2.5 text-sm text-stone-700 dark:text-stone-300 leading-relaxed">
                  {story.storyParagraphsBn.map((para, idx) => (
                    <p key={idx}>{para}</p>
                  ))}
                </div>

                <div className="rounded-xl border border-emerald-200/80 dark:border-emerald-900/60 bg-emerald-50/60 dark:bg-[#0F1815] p-3.5">
                  <p className="text-xs sm:text-sm text-emerald-900 dark:text-emerald-200 leading-relaxed">
                    <span className="font-bold">গল্পের শিক্ষা:</span> {story.moralBn}
                  </p>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => markStoryRead(story.id)}
                    className={`min-h-[40px] px-3.5 py-2 rounded-xl border text-xs font-semibold inline-flex items-center gap-1.5 transition-colors ${
                      isRead
                        ? 'border-amber-400 bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300'
                        : 'border-stone-200 dark:border-emerald-900/70 bg-stone-50 dark:bg-[#0F1815] text-stone-700 dark:text-stone-200 hover:border-amber-500'
                    }`}
                  >
                    <Star className={`w-3.5 h-3.5 ${isRead ? 'fill-current' : ''}`} />
                    <span>{isRead ? 'পড়া সম্পন্ন (+২★)' : 'পড়া শেষ করেছি (+২★)'}</span>
                  </button>

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => speakBengali(story.id, ttsText)}
                      className={`min-h-[40px] px-3.5 py-2 rounded-xl border text-xs font-semibold inline-flex items-center gap-1.5 transition-colors ${
                        isSpeaking
                          ? 'border-emerald-600 bg-emerald-700 text-white'
                          : 'border-stone-200 dark:border-emerald-900/70 bg-stone-50 dark:bg-[#0F1815] text-stone-700 dark:text-stone-200'
                      }`}
                    >
                      {isSpeaking ? (
                        <Square className="w-3.5 h-3.5" />
                      ) : (
                        <Volume2 className="w-3.5 h-3.5" />
                      )}
                      <span>{isSpeaking ? 'থামান' : 'গল্প শুনুন'}</span>
                    </button>

                    {onShareCard && (
                      <button
                        type="button"
                        onClick={() =>
                          onShareCard({
                            badge: `ছোটদের গল্প · ${story.titleBn}`,
                            bangla: story.moralBn,
                            reference: story.reference,
                          })
                        }
                        className="min-h-[40px] px-3.5 py-2 rounded-xl border border-emerald-200 dark:border-emerald-800 bg-emerald-50/75 dark:bg-emerald-950/60 text-xs font-semibold text-emerald-800 dark:text-emerald-300 inline-flex items-center gap-1.5"
                      >
                        <Share2 className="w-3.5 h-3.5" />
                        <span>শেয়ার কার্ড</span>
                      </button>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* 6. Interactive Kids Quiz & Badge Progress Tab */}
      {subTab === 'quiz' && (
        <div className="space-y-4">
          {/* Achievement Rank & Player Banner */}
          <section className="rounded-2xl border border-amber-200/80 dark:border-emerald-900/70 bg-white dark:bg-[#121C19] p-4 sm:p-5 space-y-2.5 shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <div className="w-10 h-10 rounded-xl bg-amber-100 dark:bg-amber-950/60 text-amber-600 dark:text-amber-300 flex items-center justify-center">
                  <KidAvatarIcon avatarKey={progress.playerAvatar} className="w-5 h-5" />
                </div>
                <div>
                  <p className="text-xs font-semibold text-amber-700 dark:text-amber-400">
                    {progress.playerName} · স্তর {toBengaliDigits(achievementSummary.level.levelNo)} ({achievementSummary.level.titleBn})
                  </p>
                  <h2 className="text-base font-bold text-stone-900 dark:text-stone-100 inline-flex items-center gap-1.5">
                    <MedalIcon iconKey={achievementSummary.equippedTitle.icon} className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                    <span>{achievementSummary.equippedTitle.titleBn}</span>
                  </h2>
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-bold text-emerald-700 dark:text-emerald-300 tabular-nums">
                  {toBengaliDigits(achievementSummary.totalPoints)} পয়েন্ট · {toBengaliDigits(totalStars)}★
                </span>
                {achievementSummary.canUpgradeLevel && (
                  <button
                    type="button"
                    onClick={() => {
                      navigateToSubTab('achievements');
                      setShowcaseSection('all');
                    }}
                    className="min-h-[34px] px-3 py-1 rounded-xl bg-emerald-700 text-white text-xs font-bold"
                  >
                    লেভেল আপগ্রেড!
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    navigateToSubTab('achievements');
                    setShowcaseSection('leaderboard');
                  }}
                  className="min-h-[34px] px-3 py-1 rounded-xl border border-amber-300 dark:border-amber-800/70 bg-amber-50 dark:bg-amber-950/40 text-xs font-semibold text-amber-800 dark:text-amber-200 inline-flex items-center gap-1"
                >
                  <Trophy className="w-3.5 h-3.5" />
                  <span>লিডারবোর্ড ও টাইটেল</span>
                </button>
              </div>
            </div>
            <p className="text-xs text-stone-600 dark:text-stone-300">
              {achievementSummary.nextUpgradeLevel
                ? `পরবর্তী স্তর “${achievementSummary.nextUpgradeLevel.titleBn}” পেতে আর ${toBengaliDigits(
                    achievementSummary.pointsToNextLevel
                  )} পয়েন্ট (অথবা ${toBengaliDigits(achievementSummary.nextUpgradeLevel.reqStars)}★ ও ${toBengaliDigits(
                    achievementSummary.nextUpgradeLevel.reqMedals
                  )} মেডেল) প্রয়োজন`
                : 'মাশাআল্লাহ! তুমি সর্বোচ্চ স্তর অর্জন করেছ'}
            </p>
            <div className="h-2 rounded-full bg-stone-100 dark:bg-emerald-950 overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-emerald-600 to-amber-500 transition-all duration-300"
                style={{
                  width: `${achievementSummary.levelProgressPct}%`,
                }}
              />
            </div>
          </section>

          {/* Round Mode, Difficulty, Topic Filter, Sound & Shuffle */}
          <div className="rounded-2xl border border-stone-200/80 dark:border-emerald-950/70 bg-white dark:bg-[#121C19] p-4 space-y-3 shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-1.5">
                {(
                  [
                    {
                      id: 'daily-5' as QuizRoundMode,
                      label: dailyQuizCompletedToday
                        ? 'আজকের ৫ প্রশ্ন (সম্পন্ন ✓)'
                        : 'আজকের ৫ প্রশ্ন (+২৫ বোনাস)',
                      icon: <CalendarCheck className="w-3.5 h-3.5 shrink-0" />,
                    },
                    {id: 'quick-10' as QuizRoundMode, label: '১০ প্রশ্নের কুইক'},
                    {id: 'quick-15' as QuizRoundMode, label: '১৫ প্রশ্ন'},
                    {
                      id: 'all' as QuizRoundMode,
                      label: `সব (${toBengaliDigits(KIDS_QUIZ_QUESTIONS.length)})`,
                    },
                  ] as Array<{id: QuizRoundMode; label: string; icon?: React.ReactNode}>
                ).map((mode) => (
                  <button
                    key={mode.id}
                    type="button"
                    onClick={() => handleChangeQuizRoundMode(mode.id)}
                    className={`min-h-[36px] px-3 py-1.5 rounded-xl border text-xs font-semibold inline-flex items-center gap-1.5 transition-colors tabular-nums ${
                      quizRoundMode === mode.id
                        ? mode.id === 'daily-5'
                          ? 'border-amber-600 bg-amber-600 text-white'
                          : 'border-emerald-700 bg-emerald-700 text-white'
                        : 'border-stone-200 dark:border-emerald-900/70 bg-stone-50/70 dark:bg-[#0F1815] text-stone-700 dark:text-stone-200'
                    }`}
                  >
                    {mode.icon}
                    <span>{mode.label}</span>
                  </button>
                ))}
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={handleToggleQuizSound}
                  className={`min-h-[36px] px-3 py-1.5 rounded-xl border text-xs font-semibold inline-flex items-center gap-1.5 transition-colors ${
                    quizSoundEnabled
                      ? 'border-emerald-200 dark:border-emerald-800 bg-emerald-50/75 dark:bg-emerald-950/50 text-emerald-800 dark:text-emerald-200'
                      : 'border-stone-200 dark:border-emerald-900/70 bg-stone-100 dark:bg-[#0F1815] text-stone-500 dark:text-stone-400'
                  }`}
                >
                  {quizSoundEnabled ? (
                    <Volume2 className="w-3.5 h-3.5" />
                  ) : (
                    <VolumeX className="w-3.5 h-3.5" />
                  )}
                  <span>{quizSoundEnabled ? 'শব্দ চালু' : 'নীরব'}</span>
                </button>

                {quizRoundMode !== 'daily-5' && (
                  <button
                    type="button"
                    onClick={handleShuffleQuiz}
                    className="min-h-[36px] px-3 py-1.5 rounded-xl border border-amber-300 dark:border-amber-800/70 bg-amber-50/75 dark:bg-amber-950/35 text-xs font-semibold text-amber-800 dark:text-amber-200 inline-flex items-center gap-1.5"
                  >
                    <Shuffle className="w-3.5 h-3.5" />
                    <span>এলোমেলো করুন</span>
                  </button>
                )}
              </div>
            </div>

            {quizRoundMode === 'daily-5' ? (
              <p className="text-xs text-amber-800 dark:text-amber-300 bg-amber-50/70 dark:bg-amber-950/25 border border-amber-200/70 dark:border-amber-900/60 rounded-xl px-3 py-2">
                আজকের ডেইলি চ্যালেঞ্জে সব বিষয় থেকে বাছাই করা {toBengaliDigits(5)}টি প্রশ্ন এসেছে। প্রতিদিন প্রথমবার শেষ করলে অতিরিক্ত +{toBengaliDigits(25)} বোনাস পয়েন্ট পাবে!
              </p>
            ) : (
              <div className="space-y-2.5 pt-1 border-t border-stone-100 dark:border-emerald-950/60">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="text-[11px] font-semibold text-stone-500 dark:text-stone-400 mr-1">
                    কঠিনতা:
                  </span>
                  {(
                    [
                      {id: 'সব', label: 'সব স্তর'},
                      {id: 'easy', label: 'সহজ (৫–৭ বছর)'},
                      {id: 'medium', label: 'মাঝারি (৮–১২ বছর)'},
                    ] as const
                  ).map((lvl) => (
                    <button
                      key={lvl.id}
                      type="button"
                      onClick={() => handleChangeQuizDifficulty(lvl.id)}
                      className={`min-h-[32px] px-2.5 py-1 rounded-lg border text-[11px] font-semibold transition-colors ${
                        quizDifficultyFilter === lvl.id
                          ? 'border-emerald-700 bg-emerald-700 text-white'
                          : 'border-stone-200 dark:border-emerald-900/70 bg-stone-50/70 dark:bg-[#0F1815] text-stone-600 dark:text-stone-300'
                      }`}
                    >
                      {lvl.label}
                    </button>
                  ))}
                </div>

                <div className="flex flex-wrap gap-1.5">
                  {ALL_QUIZ_TOPICS.map((topic) => {
                    const count =
                      topic === 'সব'
                        ? KIDS_QUIZ_QUESTIONS.length
                        : KIDS_QUIZ_QUESTIONS.filter((q) => q.topic === topic).length;
                    return (
                      <button
                        key={topic}
                        type="button"
                        onClick={() => handleChangeQuizTopic(topic)}
                        className={`min-h-[36px] px-3 py-1.5 rounded-xl border text-xs font-semibold transition-colors tabular-nums ${
                          quizTopicFilter === topic
                            ? 'border-emerald-700 bg-emerald-700 text-white'
                            : 'border-stone-200 dark:border-emerald-900/70 bg-stone-50/60 dark:bg-[#0F1815] text-stone-700 dark:text-stone-200'
                        }`}
                      >
                        {topic === 'সব'
                          ? `সব বিষয় (${toBengaliDigits(count)})`
                          : `${topic} (${toBengaliDigits(count)})`}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          <section className="rounded-2xl border border-stone-200/90 dark:border-emerald-950/70 bg-white dark:bg-[#121C19] p-5 space-y-4 shadow-sm">
            {!quizFinished && currentQuestion ? (
              <>
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-semibold text-stone-600 dark:text-stone-300">
                  <div className="flex flex-wrap items-center gap-2">
                    <span>
                      {currentQuestion.topic} · প্রশ্ন {toBengaliDigits(quizIndex + 1)} /{' '}
                      {toBengaliDigits(activeQuizQuestions.length)}
                    </span>
                    <span className="px-2 py-0.5 rounded-md bg-stone-100 dark:bg-[#0F1815] text-[10px] font-bold text-stone-600 dark:text-stone-300">
                      {getQuizQuestionDifficulty(currentQuestion) === 'easy'
                        ? 'সহজ স্তর'
                        : 'মাঝারি স্তর'}
                    </span>
                  </div>
                  <div className="flex items-center gap-3 tabular-nums">
                    <span className="text-orange-600 dark:text-orange-300 inline-flex items-center gap-1">
                      <Flame className="w-3.5 h-3.5" />
                      ধারা: {toBengaliDigits(quizCurrentStreak)}
                    </span>
                    <span className="text-emerald-700 dark:text-emerald-400">
                      স্কোর: {toBengaliDigits(quizScore)}
                    </span>
                  </div>
                </div>

                <div className="h-2 rounded-full bg-stone-100 dark:bg-emerald-950 overflow-hidden">
                  <div
                    className="h-full bg-emerald-600 transition-all duration-300"
                    style={{
                      width: `${Math.round(
                        ((quizIndex + 1) / activeQuizQuestions.length) * 100
                      )}%`,
                    }}
                  />
                </div>

                <div className="flex flex-wrap items-start justify-between gap-3 pt-1">
                  <h3 className="text-base sm:text-lg font-bold text-stone-900 dark:text-stone-100 flex-1 min-w-[200px]">
                    {currentQuestion.questionBn}
                  </h3>
                  <button
                    type="button"
                    onClick={() =>
                      speakBengali(
                        `quiz-q-${currentQuestion.id}`,
                        `${currentQuestion.questionBn}। অপশন ১: ${currentQuestion.optionsBn[0]}। অপশন ২: ${currentQuestion.optionsBn[1]}। অপশন ৩: ${currentQuestion.optionsBn[2]}। অপশন ৪: ${currentQuestion.optionsBn[3]}`
                      )
                    }
                    className={`min-h-[36px] px-3 py-1.5 rounded-xl border text-xs font-semibold inline-flex items-center gap-1.5 shrink-0 transition-colors ${
                      speakingId === `quiz-q-${currentQuestion.id}`
                        ? 'border-emerald-600 bg-emerald-700 text-white'
                        : 'border-stone-200 dark:border-emerald-900/70 bg-stone-50 dark:bg-[#0F1815] text-stone-700 dark:text-stone-200'
                    }`}
                  >
                    {speakingId === `quiz-q-${currentQuestion.id}` ? (
                      <Square className="w-3.5 h-3.5" />
                    ) : (
                      <Volume2 className="w-3.5 h-3.5 text-emerald-700 dark:text-emerald-400" />
                    )}
                    <span>
                      {speakingId === `quiz-q-${currentQuestion.id}`
                        ? 'থামান'
                        : 'প্রশ্ন শুনুন'}
                    </span>
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {currentQuestion.optionsBn.map((opt, idx) => {
                    const isAnswered = selectedOption !== null;
                    const isCorrect = idx === currentQuestion.correctIndex;
                    const isSelected = idx === selectedOption;

                    let btnClass =
                      'border-stone-200 dark:border-emerald-900/70 bg-stone-50/75 dark:bg-[#0F1815] text-stone-800 dark:text-stone-100 hover:border-emerald-500';
                    if (isAnswered) {
                      if (isCorrect) {
                        btnClass =
                          'border-emerald-600 bg-emerald-50 dark:bg-emerald-950/60 text-emerald-900 dark:text-emerald-100';
                      } else if (isSelected) {
                        btnClass =
                          'border-rose-500 bg-rose-50 dark:bg-rose-950/50 text-rose-900 dark:text-rose-100';
                      }
                    }

                    return (
                      <button
                        key={idx}
                        type="button"
                        disabled={isAnswered}
                        onClick={() => handleSelectOption(idx)}
                        className={`min-h-[48px] text-left px-4 py-3 rounded-xl border text-sm font-medium transition-colors ${btnClass}`}
                      >
                        <span className="inline-block font-bold mr-2 text-emerald-700 dark:text-emerald-400">
                          {toBengaliDigits(idx + 1)}.
                        </span>
                        {opt}
                      </button>
                    );
                  })}
                </div>

                {selectedOption !== null && (
                  <div className="rounded-xl border border-emerald-200 dark:border-emerald-900/70 bg-emerald-50/60 dark:bg-[#0F1815] p-3.5 space-y-2.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="text-xs font-bold text-emerald-800 dark:text-emerald-300">
                        {selectedOption === currentQuestion.correctIndex
                          ? 'মাশাআল্লাহ! একদম সঠিক উত্তর!'
                          : 'চমৎকার চেষ্টা! সঠিক তথ্যটি জেনে নাও:'}
                      </p>
                      <button
                        type="button"
                        onClick={() =>
                          speakBengali(
                            `quiz-exp-${currentQuestion.id}`,
                            currentQuestion.explanationBn
                          )
                        }
                        className={`min-h-[30px] px-2.5 py-1 rounded-lg border text-[11px] font-semibold inline-flex items-center gap-1 ${
                          speakingId === `quiz-exp-${currentQuestion.id}`
                            ? 'border-emerald-600 bg-emerald-700 text-white'
                            : 'border-emerald-200 dark:border-emerald-800 bg-white dark:bg-[#121C19] text-emerald-800 dark:text-emerald-200'
                        }`}
                      >
                        {speakingId === `quiz-exp-${currentQuestion.id}` ? (
                          <Square className="w-3 h-3" />
                        ) : (
                          <Volume2 className="w-3 h-3" />
                        )}
                        <span>
                          {speakingId === `quiz-exp-${currentQuestion.id}`
                            ? 'থামান'
                            : 'ব্যাখ্যা শুনুন'}
                        </span>
                      </button>
                    </div>
                    <p className="text-xs sm:text-sm text-stone-700 dark:text-stone-200 leading-relaxed">
                      {currentQuestion.explanationBn}
                    </p>
                    <button
                      type="button"
                      onClick={handleNextQuestion}
                      className="min-h-[42px] px-4 py-2 rounded-xl bg-emerald-700 text-white text-xs sm:text-sm font-semibold"
                    >
                      {quizIndex + 1 < activeQuizQuestions.length
                        ? 'পরবর্তী প্রশ্ন'
                        : 'ফলাফল দেখো'}
                    </button>
                  </div>
                )}
              </>
            ) : (
              <div className="py-3 space-y-5">
                <div className="text-center space-y-3">
                  <div className="w-14 h-14 rounded-2xl bg-amber-100 dark:bg-amber-950/60 text-amber-600 dark:text-amber-300 flex items-center justify-center mx-auto">
                    <Award className="w-8 h-8" />
                  </div>
                  <h2 className="text-lg sm:text-xl font-bold text-stone-900 dark:text-stone-100">
                    মাশাআল্লাহ! কুইজ সম্পন্ন হয়েছে
                  </h2>
                  <p className="text-sm text-stone-600 dark:text-stone-300 tabular-nums">
                    তোমার স্কোর:{' '}
                    <strong className="text-emerald-700 dark:text-emerald-300">
                      {toBengaliDigits(quizScore)}
                    </strong>{' '}
                    / {toBengaliDigits(activeQuizQuestions.length)} (সর্বোচ্চ:{' '}
                    {toBengaliDigits(progress.quizBestScore)} · সেরা ধারা:{' '}
                    {toBengaliDigits(lastQuizMaxStreak)})
                  </p>
                  <p className="text-xs font-bold text-amber-700 dark:text-amber-300 tabular-nums">
                    এই রাউন্ডে অর্জিত: +{toBengaliDigits(lastQuizEarnedPoints)} পয়েন্ট
                    {lastQuizDailyBonusAwarded ? ' (+২৫ ডেইলি বোনাসসহ!)' : ''} · মোট তারা:{' '}
                    {toBengaliDigits(totalStars)}★
                  </p>
                  <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
                    <button
                      type="button"
                      onClick={handleResetQuiz}
                      className="min-h-[44px] px-5 py-2.5 rounded-xl bg-emerald-700 text-white text-sm font-semibold inline-flex items-center gap-2"
                    >
                      <RotateCcw className="w-4 h-4" />
                      <span>আবার খেলো</span>
                    </button>
                    {onShareCard && (
                      <button
                        type="button"
                        onClick={() =>
                          onShareCard({
                            badge: `ছোটদের ইসলামিক কুইজ · ${progress.playerName}`,
                            bangla: `মাশাআল্লাহ! আমি ${toBengaliDigits(
                              activeQuizQuestions.length
                            )}টি প্রশ্নের মধ্যে ${toBengaliDigits(
                              quizScore
                            )}টি সঠিক উত্তর দিয়ে +${toBengaliDigits(
                              lastQuizEarnedPoints
                            )} পয়েন্ট অর্জন করেছি!`,
                            reference: `${achievementSummary.equippedTitle.titleBn} · স্তর ${toBengaliDigits(
                              achievementSummary.level.levelNo
                            )}`,
                          })
                        }
                        className="min-h-[44px] px-4 py-2.5 rounded-xl border border-emerald-200 dark:border-emerald-800 bg-emerald-50/75 dark:bg-emerald-950/50 text-emerald-800 dark:text-emerald-200 text-sm font-semibold inline-flex items-center gap-1.5"
                      >
                        <Share2 className="w-4 h-4" />
                        <span>ফলাফল শেয়ার</span>
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => {
                        navigateToSubTab('achievements');
                        setShowcaseSection('leaderboard');
                      }}
                      className="min-h-[44px] px-4 py-2.5 rounded-xl border border-amber-300 dark:border-amber-800/70 bg-amber-50 dark:bg-amber-950/40 text-amber-800 dark:text-amber-200 text-sm font-semibold inline-flex items-center gap-1.5"
                    >
                      <Trophy className="w-4 h-4" />
                      <span>লিডারবোর্ড ও লেভেল</span>
                    </button>
                  </div>
                </div>

                {quizWrongItems.length === 0 ? (
                  <div className="rounded-xl border border-emerald-200 dark:border-emerald-800/70 bg-emerald-50/70 dark:bg-emerald-950/30 p-3.5 text-center text-xs sm:text-sm font-semibold text-emerald-800 dark:text-emerald-200">
                    শতভাগ সঠিক উত্তর! এই রাউন্ডে কোনো ভুল হয়নি — অসাধারণ মনোযোগ!
                  </div>
                ) : (
                  <div className="rounded-2xl border border-amber-200/80 dark:border-amber-900/60 bg-amber-50/50 dark:bg-[#0F1815] p-4 space-y-3">
                    <h3 className="text-xs sm:text-sm font-bold text-amber-900 dark:text-amber-200">
                      আজ যা নতুন শিখলাম ({toBengaliDigits(quizWrongItems.length)}টি প্রশ্নের সঠিক পাঠ)
                    </h3>
                    <div className="space-y-2.5">
                      {quizWrongItems.map((item, idx) => (
                        <div
                          key={item.question.id}
                          className="rounded-xl border border-stone-200/80 dark:border-emerald-900/60 bg-white dark:bg-[#121C19] p-3 space-y-1.5"
                        >
                          <p className="text-xs font-bold text-stone-900 dark:text-stone-100">
                            {toBengaliDigits(idx + 1)}. {item.question.questionBn}
                          </p>
                          <p className="text-[11px] text-rose-600 dark:text-rose-400">
                            তোমার উত্তর: {item.question.optionsBn[item.chosenIndex]}
                          </p>
                          <p className="text-xs font-semibold text-emerald-700 dark:text-emerald-300">
                            সঠিক উত্তর: {item.question.optionsBn[item.question.correctIndex]}
                          </p>
                          <p className="text-[11px] text-stone-600 dark:text-stone-300 leading-relaxed">
                            {item.question.explanationBn}
                          </p>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </section>

          {/* Daily Quiz & Challenge Push Notification Controls */}
          <KidsDailyReminderCard
            onOpenAdab={() => navigateToSubTab('adab')}
            showDailyQuickChallenge={false}
          />
        </div>
      )}

      {/* 7. Gamified Achievements, Level Upgrade, Titles & Leaderboard Tab */}
      {subTab === 'achievements' && (
        <div className="space-y-5">
          <KidsDailyReminderCard
            onOpenQuiz={() => navigateToSubTab('quiz')}
            onOpenAdab={() => navigateToSubTab('adab')}
            showDailyQuickChallenge={true}
          />

          <KidsAchievementShowcase
            summary={achievementSummary}
            playerName={progress.playerName}
            playerAvatar={progress.playerAvatar}
            profileBoard={profileBoard}
            quizBoard={quizBoard}
            activeSection={showcaseSection}
            onSectionChange={setShowcaseSection}
            onUpgradeLevel={handleUpgradeLevel}
            onUnlockOrEquipTitle={handleUnlockOrEquipTitle}
            onUpdateIdentity={handleUpdateKidIdentity}
            onSwitchOrAddProfile={handleSwitchOrAddKidProfile}
            onClearQuizBoard={handleClearQuizBoard}
            onShareCard={onShareCard}
            onJumpToMission={(missionId) => {
              if (missionId === 'habits') navigateToSubTab('adab');
              else if (missionId === 'learning') navigateToSubTab('stories');
              else navigateToSubTab('quiz');
            }}
          />
        </div>
      )}
    </div>
  );
};
