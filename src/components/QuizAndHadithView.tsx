import React, {useEffect, useMemo, useRef, useState} from 'react';
import {
  Award,
  Bookmark,
  BookOpen,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Copy,
  Flame,
  HelpCircle,
  History,
  Loader2,
  Medal,
  RefreshCw,
  Search,
  Share2,
  Shuffle,
  Square,
  Timer,
  Trash2,
  Trophy,
  User,
  Volume2,
  X,
  XCircle,
} from 'lucide-react';
import {
  HADITH_COLLECTION,
  HadithCollectionItem,
  HadithCollectionName,
  HadithGrade,
  ISLAMIC_QUIZ_QUESTIONS,
  QUIZ_CATEGORIES,
  QuizCategory,
  QuizQuestion,
} from '../data/islamicQuizAndHadith';
import {ShareCardPayload} from '../types/islamic';
import {toBengaliDigits} from '../utils/bengali';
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
  computeAchievementSummary,
  loadKidsProgress,
  recordMainQuizCompletion,
} from '../utils/kidsAchievements';
import {MedalUnlockCelebrationBanner} from './KidsAchievementShowcase';

const HIGH_SCORE_KEY = 'noor_quiz_highscore_v2';
const BEST_STREAK_KEY = 'noor_quiz_best_streak_v1';
const LEADERBOARD_KEY = 'noor_quiz_leaderboard_v1';
const PLAYER_NAME_KEY = 'noor_quiz_player_name_v1';
const HADITH_BOOKMARKS_KEY = 'noor_hadith_bookmarks_v1';
const HADITH_READ_KEY = 'noor_hadith_read_v1';

const HADITH_COLLECTIONS: ('সকল সংকলন' | HadithCollectionName)[] = [
  'সকল সংকলন',
  'ইমাম নববীর ৪০ হাদিস',
  'রিয়াদুস সালেহীন',
  'সহীহ বুখারী ও মুসলিম',
  'সুনান ও জামে গ্রন্থ',
];

const HADITH_GRADES: ('সকল মান' | HadithGrade)[] = [
  'সকল মান',
  'সহীহ (মুত্তাফাকুন আলাইহি)',
  'সহীহ',
  'হাসান',
];

const QUICK_HADITH_TOPICS = [
  'রাগ',
  'পিতামাতা',
  'নামাজ',
  'রোজা',
  'ক্ষমা',
  'দোয়া',
  'সদকা',
  'ধৈর্য',
  'প্রতিবেশী',
  'কুরআন',
  'রিযিক',
  'তাওবা',
  'সত্য',
] as const;

type HadithReadFilter = 'all' | 'unread' | 'read';

function normalizeHadithSearchText(value: string): string {
  return value
    .normalize('NFC')
    .replace(/[\u064B-\u065F\u0670\u06D6-\u06ED\u0640]/g, '')
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/\u09DF/g, '\u09AF\u09BC')
    .replace(/\u09DC/g, '\u09A1\u09BC')
    .replace(/\u09DD/g, '\u09A2\u09BC')
    .toLowerCase();
}

function escapeRegexChar(ch: string): string {
  return ch.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function buildHadithHighlightRegex(tokens: string[]): RegExp | null {
  const cleaned = Array.from(
    new Set(
      tokens
        .map((t) => t.normalize('NFC').trim())
        .filter((t) => t.length >= 2)
    )
  ).sort((a, b) => b.length - a.length);
  if (cleaned.length === 0) return null;

  const patterns = cleaned.map((token) =>
    Array.from(
      token
        .replace(/\u09AF\u09BC/g, '\u09DF')
        .replace(/\u09A1\u09BC/g, '\u09DC')
        .replace(/\u09A2\u09BC/g, '\u09DD')
    )
      .map((ch) => {
        if (ch === '\u09DF') return '(?:য়|য়)';
        if (ch === '\u09DC') return '(?:ড়|ড়)';
        if (ch === '\u09DD') return '(?:ঢ়|ঢ়)';
        return escapeRegexChar(ch);
      })
      .join('')
  );

  try {
    return new RegExp(`(${patterns.join('|')})`, 'gi');
  } catch {
    return null;
  }
}

function renderHighlightedHadithText(text: string, regex: RegExp | null): React.ReactNode {
  if (!regex || !text) return text;
  const parts = text.split(regex);
  if (parts.length <= 1) return text;
  return parts.map((part, idx) =>
    idx % 2 === 1 ? (
      <mark
        key={idx}
        className="bg-amber-200/80 dark:bg-amber-500/35 text-inherit rounded px-0.5"
      >
        {part}
      </mark>
    ) : (
      part
    )
  );
}

type QuizCategoryFilter = 'সকল বিষয়' | QuizCategory;
type QuizRoundMode = 'quick10' | 'quick25' | 'full';
type QuizChallengeMode = 'standard' | 'timed';
type LeaderboardSortMode = 'top' | 'recent';

const TIMED_SECONDS = 30;

interface RoundAnswerRecord {
  question: QuizQuestion;
  selectedIndex: number | null; // -1 means timed out
  isCorrect: boolean;
}

interface QuizLeaderboardEntry {
  id: string;
  playerName: string;
  category: QuizCategoryFilter;
  mode: QuizRoundMode;
  timedChallenge?: boolean;
  score: number;
  total: number;
  accuracy: number;
  maxStreak: number;
  points: number;
  completedAt: number;
}

function getDefaultPlayerName(): string {
  try {
    const savedPlayer = localStorage.getItem(PLAYER_NAME_KEY);
    if (savedPlayer && savedPlayer.trim()) {
      return savedPlayer.trim();
    }
    const prefsRaw = localStorage.getItem('noor_user_prefs');
    if (prefsRaw) {
      const parsed = JSON.parse(prefsRaw);
      if (typeof parsed?.userName === 'string' && parsed.userName.trim()) {
        return parsed.userName.trim();
      }
    }
  } catch {
    // ignore storage errors
  }
  return 'শিক্ষার্থী';
}

function loadLeaderboard(): QuizLeaderboardEntry[] {
  try {
    const raw = localStorage.getItem(LEADERBOARD_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is QuizLeaderboardEntry =>
        Boolean(item) &&
        typeof item.id === 'string' &&
        typeof item.playerName === 'string' &&
        typeof item.score === 'number' &&
        typeof item.total === 'number' &&
        typeof item.accuracy === 'number' &&
        typeof item.points === 'number' &&
        typeof item.completedAt === 'number'
    );
  } catch {
    return [];
  }
}

function saveLeaderboard(entries: QuizLeaderboardEntry[]): void {
  try {
    localStorage.setItem(LEADERBOARD_KEY, JSON.stringify(entries.slice(0, 50)));
  } catch {
    // ignore storage errors
  }
}

function formatSessionDateBn(timestamp: number): string {
  try {
    const d = new Date(timestamp);
    const months = [
      'জানু',
      'ফেব্রু',
      'মার্চ',
      'এপ্রিল',
      'মে',
      'জুন',
      'জুলাই',
      'আগস্ট',
      'সেপ্টে',
      'অক্টো',
      'নভে',
      'ডিসে',
    ];
    const hh = d.getHours() % 12 || 12;
    const mm = String(d.getMinutes()).padStart(2, '0');
    const period = d.getHours() >= 12 ? 'PM' : 'AM';
    return `${toBengaliDigits(d.getDate())} ${months[d.getMonth()]} · ${toBengaliDigits(hh)}:${toBengaliDigits(mm)} ${period}`;
  } catch {
    return '';
  }
}

function shuffleQuestions(items: QuizQuestion[]): QuizQuestion[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function buildQuizDeck(
  category: QuizCategoryFilter,
  mode: QuizRoundMode
): QuizQuestion[] {
  const pool =
    category === 'সকল বিষয়'
      ? ISLAMIC_QUIZ_QUESTIONS
      : ISLAMIC_QUIZ_QUESTIONS.filter((q) => q.category === category);
  const shuffled = shuffleQuestions(pool);
  if (mode === 'quick10') {
    return shuffled.slice(0, Math.min(10, shuffled.length));
  }
  if (mode === 'quick25') {
    return shuffled.slice(0, Math.min(25, shuffled.length));
  }
  return shuffled;
}

interface QuizAndHadithViewProps {
  initialSubTab?: 'quiz' | 'hadith';
  initialQuizCategory?: QuizCategoryFilter;
  initialHadithQuery?: string;
  onShareCard?: (payload: ShareCardPayload) => void;
}

function loadStringArrayFromStorage(key: string): string[] {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === 'string') : [];
  } catch {
    return [];
  }
}

export const QuizAndHadithView: React.FC<QuizAndHadithViewProps> = ({
  initialSubTab,
  initialQuizCategory,
  initialHadithQuery,
  onShareCard,
}) => {
  const [subTab, setSubTab] = useState<'quiz' | 'hadith'>(() => initialSubTab || 'quiz');

  // Quiz state
  const [quizCategory, setQuizCategory] = useState<QuizCategoryFilter>(
    () => initialQuizCategory || 'সকল বিষয়'
  );
  const [roundMode, setRoundMode] = useState<QuizRoundMode>('quick10');
  const [challengeMode, setChallengeMode] = useState<QuizChallengeMode>('standard');
  const [deck, setDeck] = useState<QuizQuestion[]>(() =>
    buildQuizDeck(initialQuizCategory || 'সকল বিষয়', 'quick10')
  );
  const [currentIdx, setCurrentIdx] = useState(0);
  const [selectedIdx, setSelectedIdx] = useState<number | null>(null);
  const [timeLeft, setTimeLeft] = useState<number>(TIMED_SECONDS);
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [roundMaxStreak, setRoundMaxStreak] = useState(0);
  const [roundAnswers, setRoundAnswers] = useState<RoundAnswerRecord[]>([]);
  const [showReview, setShowReview] = useState(false);
  const [finished, setFinished] = useState(false);

  // Player & local session leaderboard state
  const [playerName, setPlayerName] = useState<string>(() => getDefaultPlayerName());
  const [leaderboard, setLeaderboard] = useState<QuizLeaderboardEntry[]>(() => loadLeaderboard());
  const [leaderboardSort, setLeaderboardSort] = useState<LeaderboardSortMode>('top');
  const [lastSavedEntryId, setLastSavedEntryId] = useState<string | null>(null);
  const [confirmClearBoard, setConfirmClearBoard] = useState(false);

  // Synced achievement summary & medal unlock banner
  const [achievementSummary, setAchievementSummary] = useState(() =>
    computeAchievementSummary(loadKidsProgress())
  );
  const [unlockedToastMedals, setUnlockedToastMedals] = useState<KidsAchievementMedal[]>([]);
  const [dailyChestToast, setDailyChestToast] = useState(false);

  const [highScorePct, setHighScorePct] = useState<number>(() => {
    try {
      const saved = Number(localStorage.getItem(HIGH_SCORE_KEY) || 0);
      return Number.isFinite(saved) ? saved : 0;
    } catch {
      return 0;
    }
  });
  const [bestStreak, setBestStreak] = useState<number>(() => {
    try {
      const saved = Number(localStorage.getItem(BEST_STREAK_KEY) || 0);
      return Number.isFinite(saved) ? saved : 0;
    } catch {
      return 0;
    }
  });

  // Hadith filter, bookmark, read & audio state
  const [hadithCategory, setHadithCategory] = useState<string>('সকল');
  const [hadithCollection, setHadithCollection] = useState<'সকল সংকলন' | HadithCollectionName>('সকল সংকলন');
  const [hadithGrade, setHadithGrade] = useState<'সকল মান' | HadithGrade>('সকল মান');
  const [hadithNarrator, setHadithNarrator] = useState<string>('সকল রাবী');
  const [hadithReadFilter, setHadithReadFilter] = useState<HadithReadFilter>('all');
  const [onlyBookmarkedHadiths, setOnlyBookmarkedHadiths] = useState(false);
  const [hadithQuery, setHadithQuery] = useState(() => initialHadithQuery || '');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [bookmarkedHadiths, setBookmarkedHadiths] = useState<string[]>(() =>
    loadStringArrayFromStorage(HADITH_BOOKMARKS_KEY)
  );
  const [readHadiths, setReadHadiths] = useState<string[]>(() =>
    loadStringArrayFromStorage(HADITH_READ_KEY)
  );
  const [playingHadithId, setPlayingHadithId] = useState<string | null>(null);
  const [bufferingHadithId, setBufferingHadithId] = useState<string | null>(null);
  const [hadithAudioError, setHadithAudioError] = useState<string | null>(null);
  const hadithAudioRef = useRef<HTMLAudioElement | null>(null);
  const hadithAudioSessionRef = useRef(0);
  const hadithChunksRef = useRef<string[]>([]);
  const hadithChunkIndexRef = useRef(0);
  const hadithFallbackGuardRef = useRef<string>('');

  useEffect(() => {
    if (initialSubTab) {
      setSubTab(initialSubTab);
    }
    if (initialQuizCategory) {
      setSubTab('quiz');
      setQuizCategory(initialQuizCategory);
      setDeck(buildQuizDeck(initialQuizCategory, 'quick10'));
      setCurrentIdx(0);
      setSelectedIdx(null);
      setTimeLeft(TIMED_SECONDS);
      setScore(0);
      setStreak(0);
      setRoundMaxStreak(0);
      setRoundAnswers([]);
      setShowReview(false);
      setFinished(false);
      setLastSavedEntryId(null);
    }
    if (initialHadithQuery) {
      setSubTab('hadith');
      setHadithCategory('সকল');
      setHadithCollection('সকল সংকলন');
      setHadithGrade('সকল মান');
      setHadithNarrator('সকল রাবী');
      setHadithReadFilter('all');
      setOnlyBookmarkedHadiths(false);
      setHadithQuery(initialHadithQuery);
    }
  }, [initialSubTab, initialQuizCategory, initialHadithQuery]);

  useEffect(() => {
    const syncAchievements = () => {
      setAchievementSummary(computeAchievementSummary(loadKidsProgress()));
    };
    window.addEventListener(KIDS_ACHIEVEMENT_EVENT, syncAchievements);
    window.addEventListener('storage', syncAchievements);
    return () => {
      window.removeEventListener(KIDS_ACHIEVEMENT_EVENT, syncAchievements);
      window.removeEventListener('storage', syncAchievements);
    };
  }, []);

  const currentQuestion = deck[currentIdx] || deck[0];

  const handlePlayerNameChange = (val: string) => {
    setPlayerName(val);
    try {
      localStorage.setItem(PLAYER_NAME_KEY, val);
    } catch {
      // ignore
    }
  };

  const startNewRound = (
    nextCat: QuizCategoryFilter,
    nextMode: QuizRoundMode,
    nextChallenge: QuizChallengeMode = challengeMode
  ) => {
    setQuizCategory(nextCat);
    setRoundMode(nextMode);
    setChallengeMode(nextChallenge);
    setDeck(buildQuizDeck(nextCat, nextMode));
    setCurrentIdx(0);
    setSelectedIdx(null);
    setTimeLeft(TIMED_SECONDS);
    setScore(0);
    setStreak(0);
    setRoundMaxStreak(0);
    setRoundAnswers([]);
    setShowReview(false);
    setFinished(false);
    setLastSavedEntryId(null);
  };

  // Countdown tick for Timed Challenge mode
  useEffect(() => {
    if (
      challengeMode !== 'timed' ||
      subTab !== 'quiz' ||
      finished ||
      selectedIdx !== null
    ) {
      return;
    }

    const timer = window.setInterval(() => {
      setTimeLeft((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);

    return () => window.clearInterval(timer);
  }, [challengeMode, subTab, finished, selectedIdx, currentIdx]);

  // Auto-mark question timed out when countdown reaches 0
  useEffect(() => {
    if (
      challengeMode === 'timed' &&
      subTab === 'quiz' &&
      !finished &&
      selectedIdx === null &&
      timeLeft === 0 &&
      currentQuestion
    ) {
      setSelectedIdx(-1);
      setStreak(0);
      setRoundAnswers((prev) => [
        ...prev,
        {question: currentQuestion, selectedIndex: -1, isCorrect: false},
      ]);
    }
  }, [challengeMode, subTab, finished, selectedIdx, timeLeft, currentQuestion]);

  const handleSelectOption = (optIdx: number) => {
    if (selectedIdx !== null || !currentQuestion) return;
    const isCorrect = optIdx === currentQuestion.correctIndex;
    setSelectedIdx(optIdx);
    setRoundAnswers((prev) => [
      ...prev,
      {question: currentQuestion, selectedIndex: optIdx, isCorrect},
    ]);
    if (isCorrect) {
      setScore((prev) => prev + 1);
      setStreak((prev) => {
        const nextStreak = prev + 1;
        setRoundMaxStreak((maxPrev) => Math.max(maxPrev, nextStreak));
        if (nextStreak > bestStreak) {
          setBestStreak(nextStreak);
          try {
            localStorage.setItem(BEST_STREAK_KEY, String(nextStreak));
          } catch {
            // ignore
          }
        }
        return nextStreak;
      });
    } else {
      setStreak(0);
    }
  };

  const handleNextQuestion = () => {
    if (currentIdx + 1 < deck.length) {
      setCurrentIdx((i) => i + 1);
      setSelectedIdx(null);
      setTimeLeft(TIMED_SECONDS);
    } else {
      setFinished(true);
      const total = deck.length;
      const pct = total > 0 ? Math.round((score / total) * 100) : 0;
      if (pct > highScorePct) {
        setHighScorePct(pct);
        try {
          localStorage.setItem(HIGH_SCORE_KEY, String(pct));
        } catch {
          // ignore
        }
      }

      // Record completed session to local leaderboard
      const cleanName = playerName.trim() || getDefaultPlayerName();
      const timedBonus = challengeMode === 'timed' ? score * 3 : 0;
      const points = score * 10 + roundMaxStreak * 2 + timedBonus;
      const entryId = `qs-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      const entry: QuizLeaderboardEntry = {
        id: entryId,
        playerName: cleanName,
        category: quizCategory,
        mode: roundMode,
        timedChallenge: challengeMode === 'timed',
        score,
        total,
        accuracy: pct,
        maxStreak: roundMaxStreak,
        points,
        completedAt: Date.now(),
      };
      setLeaderboard((prev) => {
        const next = [entry, ...prev].slice(0, 50);
        saveLeaderboard(next);
        return next;
      });
      setLastSavedEntryId(entryId);

      // Sync with shared points, stars, streak & medal system
      const achResult = recordMainQuizCompletion({
        score,
        total,
        accuracy: pct,
      });
      setAchievementSummary(achResult.summary);
      if (achResult.newlyUnlockedMedals.length > 0) {
        setUnlockedToastMedals(achResult.newlyUnlockedMedals);
      }
      if (achResult.dailyChestJustUnlocked) {
        setDailyChestToast(true);
      }
    }
  };

  const handleClearLeaderboard = () => {
    setLeaderboard([]);
    setLastSavedEntryId(null);
    setConfirmClearBoard(false);
    try {
      localStorage.removeItem(LEADERBOARD_KEY);
    } catch {
      // ignore
    }
  };

  const sortedLeaderboard = useMemo(() => {
    const copy = [...leaderboard];
    if (leaderboardSort === 'top') {
      return copy.sort((a, b) => {
        if (b.points !== a.points) return b.points - a.points;
        if (b.accuracy !== a.accuracy) return b.accuracy - a.accuracy;
        return b.completedAt - a.completedAt;
      });
    }
    return copy.sort((a, b) => b.completedAt - a.completedAt);
  }, [leaderboard, leaderboardSort]);

  const leaderboardStats = useMemo(() => {
    if (leaderboard.length === 0) {
      return {totalSessions: 0, avgAccuracy: 0, topPoints: 0};
    }
    const sumAcc = leaderboard.reduce((acc, item) => acc + item.accuracy, 0);
    const topPts = leaderboard.reduce((max, item) => Math.max(max, item.points), 0);
    return {
      totalSessions: leaderboard.length,
      avgAccuracy: Math.round(sumAcc / leaderboard.length),
      topPoints: topPts,
    };
  }, [leaderboard]);

  const lastSavedRank = useMemo(() => {
    if (!lastSavedEntryId) return null;
    const ranked = [...leaderboard].sort((a, b) => {
      if (b.points !== a.points) return b.points - a.points;
      if (b.accuracy !== a.accuracy) return b.accuracy - a.accuracy;
      return b.completedAt - a.completedAt;
    });
    const idx = ranked.findIndex((item) => item.id === lastSavedEntryId);
    return idx >= 0 ? idx + 1 : null;
  }, [leaderboard, lastSavedEntryId]);

  const stopHadithAudio = () => {
    hadithAudioSessionRef.current += 1;
    hadithChunksRef.current = [];
    hadithChunkIndexRef.current = 0;
    hadithFallbackGuardRef.current = '';
    if (hadithAudioRef.current) {
      try {
        hadithAudioRef.current.pause();
        hadithAudioRef.current.removeAttribute('src');
        hadithAudioRef.current.load();
      } catch {
        // ignore
      }
    }
    stopWebBengaliSpeech();
    stopNativeTts();
    setPlayingHadithId(null);
    setBufferingHadithId(null);
  };

  useEffect(() => {
    hadithAudioRef.current?.setAttribute('referrerpolicy', 'no-referrer');
    return () => {
      hadithAudioSessionRef.current += 1;
      if (hadithAudioRef.current) {
        try {
          hadithAudioRef.current.pause();
        } catch {
          // ignore
        }
      }
      stopWebBengaliSpeech();
      stopNativeTts();
    };
  }, []);

  useEffect(() => {
    if (subTab !== 'hadith') {
      stopHadithAudio();
      setHadithAudioError(null);
    }
  }, [subTab]);

  const {categories, categoryCounts} = useMemo(() => {
    const counts: Record<string, number> = {সকল: HADITH_COLLECTION.length};
    const ordered: string[] = ['সকল'];
    for (const h of HADITH_COLLECTION) {
      if (!(h.category in counts)) {
        counts[h.category] = 0;
        ordered.push(h.category);
      }
      counts[h.category] += 1;
    }
    return {categories: ordered, categoryCounts: counts};
  }, []);

  const narratorOptions = useMemo(() => {
    const counts = new Map<string, number>();
    for (const h of HADITH_COLLECTION) {
      counts.set(h.narrator, (counts.get(h.narrator) || 0) + 1);
    }
    return Array.from(counts.entries()).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], 'bn'));
  }, []);

  const normalizedHadithIndex = useMemo(
    () =>
      new Map(
        HADITH_COLLECTION.map((h) => [
          h.id,
          normalizeHadithSearchText(
            [
              h.bangla,
              h.transliteration,
              h.arabic,
              h.narrator,
              h.reference,
              h.collection,
              h.grade,
              h.category,
              h.lessonBn,
            ].join(' ')
          ),
        ])
      ),
    []
  );

  const hadithQueryTokens = useMemo(
    () =>
      hadithQuery
        .trim()
        .split(/\s+/)
        .filter(Boolean),
    [hadithQuery]
  );

  const hadithHighlightRegex = useMemo(
    () => buildHadithHighlightRegex(hadithQueryTokens),
    [hadithQueryTokens]
  );

  const filteredHadiths = useMemo(() => {
    const normalizedTokens = hadithQueryTokens.map((t) => normalizeHadithSearchText(t));
    const bookmarkSet = new Set(bookmarkedHadiths);
    const readSet = new Set(readHadiths);
    return HADITH_COLLECTION.filter((h) => {
      if (hadithCategory !== 'সকল' && h.category !== hadithCategory) return false;
      if (hadithCollection !== 'সকল সংকলন' && h.collection !== hadithCollection) return false;
      if (hadithGrade !== 'সকল মান' && h.grade !== hadithGrade) return false;
      if (hadithNarrator !== 'সকল রাবী' && h.narrator !== hadithNarrator) return false;
      if (hadithReadFilter === 'read' && !readSet.has(h.id)) return false;
      if (hadithReadFilter === 'unread' && readSet.has(h.id)) return false;
      if (onlyBookmarkedHadiths && !bookmarkSet.has(h.id)) return false;
      if (normalizedTokens.length === 0) return true;
      const haystack = normalizedHadithIndex.get(h.id) || '';
      return normalizedTokens.every((token) => haystack.includes(token));
    });
  }, [
    hadithCategory,
    hadithCollection,
    hadithGrade,
    hadithNarrator,
    hadithReadFilter,
    onlyBookmarkedHadiths,
    hadithQueryTokens,
    bookmarkedHadiths,
    readHadiths,
    normalizedHadithIndex,
  ]);

  const activeHadithFilterCount =
    (hadithCategory !== 'সকল' ? 1 : 0) +
    (hadithCollection !== 'সকল সংকলন' ? 1 : 0) +
    (hadithGrade !== 'সকল মান' ? 1 : 0) +
    (hadithNarrator !== 'সকল রাবী' ? 1 : 0) +
    (hadithReadFilter !== 'all' ? 1 : 0) +
    (onlyBookmarkedHadiths ? 1 : 0) +
    (hadithQuery.trim() ? 1 : 0);

  const resetHadithFilters = () => {
    setHadithCategory('সকল');
    setHadithCollection('সকল সংকলন');
    setHadithGrade('সকল মান');
    setHadithNarrator('সকল রাবী');
    setHadithReadFilter('all');
    setOnlyBookmarkedHadiths(false);
    setHadithQuery('');
  };

  const toggleHadithBookmark = (id: string) => {
    setBookmarkedHadiths((prev) => {
      const next = prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id];
      try {
        localStorage.setItem(HADITH_BOOKMARKS_KEY, JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });
  };

  const toggleHadithRead = (id: string) => {
    setReadHadiths((prev) => {
      const next = prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id];
      try {
        localStorage.setItem(HADITH_READ_KEY, JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });
  };

  const fallbackHadithWithTts = async (session: number, startChunkIdx: number) => {
    if (hadithAudioSessionRef.current !== session) return;
    const guardKey = `${session}:${startChunkIdx}`;
    if (hadithFallbackGuardRef.current === guardKey) return;
    hadithFallbackGuardRef.current = guardKey;

    setBufferingHadithId(null);
    const remaining = hadithChunksRef.current.slice(startChunkIdx).join(' ');
    if (!remaining) {
      setPlayingHadithId(null);
      return;
    }

    let ok = await speakNativeTts(remaining, 'bn-BD', 0.96);
    if (!ok && hadithAudioSessionRef.current === session) {
      const res = await speakWebBengaliText(remaining, 0.96);
      if (res.reason === 'cancelled') return;
      ok = res.spoken;
    }

    if (hadithAudioSessionRef.current === session) {
      if (!ok) {
        setHadithAudioError(
          'হাদিস অডিও চালু করা যায়নি; অনুগ্রহ করে ইন্টারনেট সংযোগ বা ডিভাইসের বাংলা ভয়েস পরীক্ষা করুন।'
        );
      }
      setPlayingHadithId(null);
    }
  };

  const playHadithChunkAt = (hadithId: string, chunkIdx: number, session: number) => {
    if (hadithAudioSessionRef.current !== session) return;
    const chunks = hadithChunksRef.current;
    const audio = hadithAudioRef.current;
    if (chunkIdx >= chunks.length) {
      setBufferingHadithId(null);
      setPlayingHadithId(null);
      return;
    }

    hadithChunkIndexRef.current = chunkIdx;
    if (!audio) {
      void fallbackHadithWithTts(session, chunkIdx);
      return;
    }

    const chunk = chunks[chunkIdx];
    const cachedSrc = peekWebBanglaChunkSync(chunk);
    const src = cachedSrc || buildWebBanglaTtsUrl(chunk);
    if (chunkIdx + 1 < chunks.length) {
      prefetchWebBanglaChunks(chunks.slice(chunkIdx + 1, chunkIdx + 4));
    }

    setBufferingHadithId(hadithId);
    try {
      audio.pause();
      audio.currentTime = 0;
    } catch {
      // ignore
    }
    audio.src = src;
    const playPromise = audio.play();
    if (playPromise && typeof playPromise.then === 'function') {
      playPromise
        .then(() => {
          if (hadithAudioSessionRef.current === session) {
            setBufferingHadithId(null);
          }
        })
        .catch((err) => {
          if ((err as DOMException)?.name === 'AbortError') return;
          void fallbackHadithWithTts(session, chunkIdx);
        });
    } else {
      setBufferingHadithId(null);
    }
  };

  const handlePlayHadithBangla = (item: HadithCollectionItem) => {
    if (playingHadithId === item.id) {
      stopHadithAudio();
      return;
    }

    stopHadithAudio();
    const session = ++hadithAudioSessionRef.current;
    setHadithAudioError(null);
    setPlayingHadithId(item.id);

    const narration = `${item.narrator} হতে বর্ণিত। ${item.bangla}। মূল শিক্ষা: ${item.lessonBn}`;
    const chunks = splitBengaliTtsChunks(narration, 175);
    hadithChunksRef.current = chunks;
    hadithChunkIndexRef.current = 0;

    if (chunks.length === 0) {
      setPlayingHadithId(null);
      return;
    }

    if (hasNativeTtsSupport()) {
      void (async () => {
        for (let i = 0; i < chunks.length; i++) {
          if (hadithAudioSessionRef.current !== session) return;
          if (i + 1 < chunks.length) {
            prefetchNativeTts(chunks[i + 1], 'bn-BD');
          }
          if (i === 0) {
            setBufferingHadithId(item.id);
          }
          const spinTimer = window.setTimeout(() => {
            if (hadithAudioSessionRef.current === session) {
              setBufferingHadithId(null);
            }
          }, 260);
          const ok = await speakNativeTts(chunks[i], 'bn-BD', 0.96);
          window.clearTimeout(spinTimer);
          if (hadithAudioSessionRef.current !== session) return;
          setBufferingHadithId(null);
          if (!ok) {
            await fallbackHadithWithTts(session, i);
            return;
          }
        }
        if (hadithAudioSessionRef.current === session) {
          setBufferingHadithId(null);
          setPlayingHadithId(null);
        }
      })();
      return;
    }

    playHadithChunkAt(item.id, 0, session);
  };

  const handleCopyHadith = async (item: HadithCollectionItem) => {
    const text = `${item.arabic}\n\nউচ্চারণ: ${item.transliteration}\n\n“${item.bangla}”\n\nরাবী: ${item.narrator}\nসংকলন ও সূত্র: ${item.collection} · ${item.reference}\nহাদিসের মান: ${item.grade}\nমূল শিক্ষা: ${item.lessonBn}`;
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(item.id);
      setTimeout(() => setCopiedId(null), 2000);
    } catch {
      // ignore clipboard errors
    }
  };

  const roundAccuracyPct =
    deck.length > 0 ? Math.round((score / deck.length) * 100) : 0;
  const roundEarnedPoints =
    score * 10 + roundMaxStreak * 2 + (challengeMode === 'timed' ? score * 3 : 0);

  return (
    <div className="space-y-6">
      {/* Header & Tabs */}
      <section className="rounded-2xl border border-stone-200/90 dark:border-emerald-950/70 bg-white dark:bg-[#121C19] p-5 sm:p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <p className="text-xs font-medium text-emerald-700 dark:text-emerald-400">
              দ্বীনি জ্ঞান চর্চা ও সহীহ সুন্নাহ · মোট {toBengaliDigits(ISLAMIC_QUIZ_QUESTIONS.length)}টি কুইজ প্রশ্ন
            </p>
            <h1 className="text-xl sm:text-2xl font-bold text-stone-900 dark:text-stone-50 mt-0.5">
              ইসলামিক কুইজ ও হাদিস সংকলন
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-3 text-xs text-stone-600 dark:text-stone-300 tabular-nums">
            <span>
              সেরা নির্ভুলতা:{' '}
              <strong className="text-emerald-700 dark:text-emerald-400">
                {toBengaliDigits(highScorePct)}%
              </strong>
            </span>
            <span aria-hidden="true">·</span>
            <span className="inline-flex items-center gap-1">
              <Flame className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
              সেরা ধারা: <strong className="text-stone-900 dark:text-stone-100">{toBengaliDigits(bestStreak)}</strong>
            </span>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => setSubTab('quiz')}
            className={`min-h-[44px] flex items-center justify-center gap-2 px-4 py-2 rounded-xl border text-xs sm:text-sm font-medium transition-colors ${
              subTab === 'quiz'
                ? 'bg-emerald-700 border-emerald-700 text-white'
                : 'bg-stone-50 dark:bg-[#0F1815] border-stone-200 dark:border-emerald-900/70 text-stone-700 dark:text-stone-200'
            }`}
          >
            <HelpCircle className="w-4 h-4" />
            <span>ইসলামিক কুইজ ({toBengaliDigits(ISLAMIC_QUIZ_QUESTIONS.length)})</span>
          </button>
          <button
            type="button"
            onClick={() => setSubTab('hadith')}
            className={`min-h-[44px] flex items-center justify-center gap-2 px-4 py-2 rounded-xl border text-xs sm:text-sm font-medium transition-colors ${
              subTab === 'hadith'
                ? 'bg-emerald-700 border-emerald-700 text-white'
                : 'bg-stone-50 dark:bg-[#0F1815] border-stone-200 dark:border-emerald-900/70 text-stone-700 dark:text-stone-200'
            }`}
          >
            <BookOpen className="w-4 h-4" />
            <span>বাছাইকৃত হাদিস ({toBengaliDigits(HADITH_COLLECTION.length)})</span>
          </button>
        </div>
      </section>

      {subTab === 'quiz' ? (
        <div className="space-y-4">
          <MedalUnlockCelebrationBanner
            medals={unlockedToastMedals}
            dailyChestUnlocked={dailyChestToast}
            onDismiss={() => {
              setUnlockedToastMedals([]);
              setDailyChestToast(false);
            }}
            onShareCard={onShareCard}
          />

          {/* Synced Achievement & Medal Progress Strip */}
          <div className="rounded-2xl border border-amber-200/80 dark:border-emerald-900/70 bg-gradient-to-r from-amber-50/75 via-white to-emerald-50/65 dark:from-[#1B1A12] dark:via-[#121C19] dark:to-[#10201A] px-4 py-3 flex flex-wrap items-center justify-between gap-2.5">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-amber-100 dark:bg-amber-950/60 text-amber-600 dark:text-amber-300 flex items-center justify-center shrink-0">
                <Trophy className="w-4 h-4" />
              </div>
              <div>
                <p className="text-[11px] font-bold text-amber-700 dark:text-amber-300">
                  স্তর {toBengaliDigits(achievementSummary.level.levelNo)} ·{' '}
                  {achievementSummary.level.titleBn}
                </p>
                <p className="text-xs font-medium text-stone-600 dark:text-stone-300">
                  এই কুইজ খেললেও শিক্ষা ও মেডেল অর্জন পয়েন্ট যুক্ত হয়
                </p>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-3 text-xs font-bold tabular-nums">
              <span className="text-emerald-700 dark:text-emerald-300">
                {toBengaliDigits(achievementSummary.totalPoints)} পয়েন্ট
              </span>
              <span className="text-amber-600 dark:text-amber-300">
                {toBengaliDigits(achievementSummary.totalStars)}★
              </span>
              <span className="text-stone-800 dark:text-stone-200">
                মেডেল: {toBengaliDigits(achievementSummary.unlockedMedalCount)}/
                {toBengaliDigits(achievementSummary.medals.length)}
              </span>
            </div>
          </div>

          {/* Category, Player Name & Round Mode Filter Bar */}
          <div className="rounded-2xl border border-stone-200/90 dark:border-emerald-950/70 bg-white dark:bg-[#121C19] p-4 space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
              <div className="flex items-center gap-2">
                <User className="w-4 h-4 text-emerald-700 dark:text-emerald-400 shrink-0" />
                <label htmlFor="quiz-player-name" className="text-xs font-medium text-stone-600 dark:text-stone-300 whitespace-nowrap">
                  অংশগ্রহণকারী:
                </label>
                <input
                  id="quiz-player-name"
                  type="text"
                  maxLength={24}
                  value={playerName}
                  onChange={(e) => handlePlayerNameChange(e.target.value)}
                  placeholder="আপনার নাম লিখুন"
                  className="min-h-[36px] w-40 sm:w-48 px-3 rounded-lg border border-stone-200 dark:border-emerald-900/70 bg-stone-50 dark:bg-[#0F1815] text-xs font-medium text-stone-900 dark:text-stone-100 focus:outline-none focus:border-emerald-600"
                />
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => startNewRound(quizCategory, 'quick10', challengeMode)}
                  className={`min-h-[36px] inline-flex items-center gap-1 px-3 rounded-lg border text-xs font-medium transition-colors whitespace-nowrap ${
                    roundMode === 'quick10'
                      ? 'bg-emerald-700 border-emerald-700 text-white'
                      : 'bg-stone-50 dark:bg-[#0F1815] border-stone-200 dark:border-emerald-900/70 text-stone-700 dark:text-stone-300'
                  }`}
                >
                  <Shuffle className="w-3 h-3" />
                  <span>১০টি র‍্যান্ডম</span>
                </button>
                <button
                  type="button"
                  onClick={() => startNewRound(quizCategory, 'quick25', challengeMode)}
                  className={`min-h-[36px] inline-flex items-center gap-1 px-3 rounded-lg border text-xs font-medium transition-colors whitespace-nowrap ${
                    roundMode === 'quick25'
                      ? 'bg-emerald-700 border-emerald-700 text-white'
                      : 'bg-stone-50 dark:bg-[#0F1815] border-stone-200 dark:border-emerald-900/70 text-stone-700 dark:text-stone-300'
                  }`}
                >
                  <Shuffle className="w-3 h-3" />
                  <span>২৫টি র‍্যান্ডম</span>
                </button>
                <button
                  type="button"
                  onClick={() => startNewRound(quizCategory, 'full', challengeMode)}
                  className={`min-h-[36px] px-3 rounded-lg border text-xs font-medium transition-colors whitespace-nowrap ${
                    roundMode === 'full'
                      ? 'bg-emerald-700 border-emerald-700 text-white'
                      : 'bg-stone-50 dark:bg-[#0F1815] border-stone-200 dark:border-emerald-900/70 text-stone-700 dark:text-stone-300'
                  }`}
                >
                  সব প্রশ্ন
                </button>
                <button
                  type="button"
                  onClick={() =>
                    startNewRound(
                      quizCategory,
                      roundMode,
                      challengeMode === 'timed' ? 'standard' : 'timed'
                    )
                  }
                  className={`min-h-[36px] inline-flex items-center gap-1 px-3 rounded-lg border text-xs font-medium transition-colors whitespace-nowrap ${
                    challengeMode === 'timed'
                      ? 'bg-amber-600 border-amber-600 text-white'
                      : 'bg-stone-50 dark:bg-[#0F1815] border-stone-200 dark:border-emerald-900/70 text-stone-700 dark:text-stone-300 hover:border-amber-500/60'
                  }`}
                  title="প্রতি প্রশ্নে ৩০ সেকেন্ড সময় এবং সঠিক উত্তরে +৩ বোনাস পয়েন্ট"
                >
                  <Timer className="w-3.5 h-3.5" />
                  <span>৩০ সে. চ্যালেঞ্জ</span>
                </button>
              </div>
            </div>

            <div className="flex flex-wrap gap-2">
              {(['সকল বিষয়', ...QUIZ_CATEGORIES] as QuizCategoryFilter[]).map((cat) => {
                const count =
                  cat === 'সকল বিষয়'
                    ? ISLAMIC_QUIZ_QUESTIONS.length
                    : ISLAMIC_QUIZ_QUESTIONS.filter((q) => q.category === cat).length;
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => startNewRound(cat, roundMode)}
                    className={`min-h-[36px] px-3 py-1.5 rounded-xl border text-xs font-medium transition-colors tabular-nums ${
                      quizCategory === cat
                        ? 'bg-emerald-700 border-emerald-700 text-white'
                        : 'bg-stone-50 dark:bg-[#0F1815] border-stone-200 dark:border-emerald-900/70 text-stone-700 dark:text-stone-300 hover:border-emerald-600/50'
                    }`}
                  >
                    {cat} ({toBengaliDigits(count)})
                  </button>
                );
              })}
            </div>
          </div>

          <section className="rounded-2xl border border-stone-200/90 dark:border-emerald-950/70 bg-white dark:bg-[#121C19] p-5 sm:p-6 space-y-5">
            {finished ? (
              <div className="py-4 space-y-5">
                <div className="text-center space-y-4 max-w-md mx-auto">
                  <div className="w-14 h-14 rounded-2xl bg-emerald-50 dark:bg-emerald-950/70 text-emerald-700 dark:text-emerald-300 flex items-center justify-center mx-auto">
                    <Award className="w-7 h-7" />
                  </div>
                  <div className="space-y-1.5">
                    <p className="text-xs font-medium text-emerald-700 dark:text-emerald-400">
                      {quizCategory}
                      {challengeMode === 'timed' ? ' · ৩০ সে. চ্যালেঞ্জ' : ''} · কুইজ সম্পন্ন হয়েছে
                    </p>
                    <h2 className="text-2xl font-bold text-stone-900 dark:text-stone-50 tabular-nums">
                      স্কোর: {toBengaliDigits(score)} / {toBengaliDigits(deck.length)} ({toBengaliDigits(roundAccuracyPct)}%)
                    </h2>
                    <p className="text-xs font-medium text-stone-600 dark:text-stone-300 tabular-nums">
                      অর্জিত পয়েন্ট: {toBengaliDigits(roundEarnedPoints)} · সর্বোচ্চ ধারা: {toBengaliDigits(roundMaxStreak)}
                      {lastSavedRank !== null && ` · লিডারবোর্ড র‍্যাংক: #${toBengaliDigits(lastSavedRank)}`}
                    </p>
                    <p className="text-xs sm:text-sm text-stone-600 dark:text-stone-300 pt-1">
                      {roundAccuracyPct >= 80
                        ? 'মাশাআল্লাহ! আপনার ইসলামিক জ্ঞান চমৎকার।'
                        : roundAccuracyPct >= 50
                          ? 'জাযাকাল্লাহু খাইরান! নিয়মিত চর্চা অব্যাহত রাখুন।'
                          : 'আরও পড়ুন ও জানতে থাকুন, ইনশাআল্লাহ পরের রাউন্ডে আরও ভালো করবেন।'}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center justify-center gap-2.5">
                    <button
                      type="button"
                      onClick={() => startNewRound(quizCategory, roundMode, challengeMode)}
                      className="min-h-[44px] inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-sm font-semibold transition-colors"
                    >
                      <RefreshCw className="w-4 h-4" />
                      <span>নতুন সেট খেলুন</span>
                    </button>
                    {roundAnswers.length > 0 && (
                      <button
                        type="button"
                        onClick={() => setShowReview((v) => !v)}
                        className="min-h-[44px] inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-stone-200 dark:border-emerald-900/70 bg-stone-50 dark:bg-[#0F1815] text-stone-700 dark:text-stone-200 text-sm font-medium hover:border-emerald-600/50 transition-colors tabular-nums"
                      >
                        <span>উত্তর পর্যালোচনা ({toBengaliDigits(roundAnswers.length)})</span>
                        {showReview ? (
                          <ChevronUp className="w-4 h-4" />
                        ) : (
                          <ChevronDown className="w-4 h-4" />
                        )}
                      </button>
                    )}
                  </div>
                </div>

                {showReview && roundAnswers.length > 0 && (
                  <div className="pt-3 border-t border-stone-100 dark:border-emerald-950/60 space-y-3 text-left">
                    <h3 className="text-xs font-semibold uppercase tracking-wider text-stone-500 dark:text-stone-400">
                      প্রশ্ন ও সঠিক উত্তরের বিস্তারিত পর্যালোচনা
                    </h3>
                    <div className="space-y-2.5 max-h-[420px] overflow-y-auto pr-1">
                      {roundAnswers.map((item, idx) => {
                        const timedOut = item.selectedIndex === -1;
                        const userOpt =
                          item.selectedIndex !== null && item.selectedIndex >= 0
                            ? item.question.options[item.selectedIndex]
                            : null;
                        const correctOpt = item.question.options[item.question.correctIndex];
                        return (
                          <div
                            key={`${item.question.id}-${idx}`}
                            className={`rounded-xl border p-3.5 space-y-1.5 ${
                              item.isCorrect
                                ? 'border-emerald-200/80 dark:border-emerald-900/60 bg-emerald-50/40 dark:bg-emerald-950/20'
                                : 'border-rose-200/80 dark:border-rose-900/50 bg-rose-50/40 dark:bg-rose-950/20'
                            }`}
                          >
                            <div className="flex items-start gap-2">
                              {item.isCorrect ? (
                                <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                              ) : (
                                <XCircle className="w-4 h-4 text-rose-600 dark:text-rose-400 shrink-0 mt-0.5" />
                              )}
                              <div className="min-w-0 flex-1 space-y-1">
                                <p className="text-xs sm:text-sm font-semibold text-stone-900 dark:text-stone-100">
                                  {toBengaliDigits(idx + 1)}. {item.question.question}
                                </p>
                                {!item.isCorrect && (
                                  <p className="text-xs text-rose-700 dark:text-rose-300">
                                    আপনার উত্তর:{' '}
                                    {timedOut ? 'সময় শেষ হয়ে গিয়েছিল' : userOpt || '—'}
                                  </p>
                                )}
                                <p className="text-xs font-medium text-emerald-800 dark:text-emerald-300">
                                  সঠিক উত্তর: {correctOpt}
                                </p>
                                <p className="text-[11px] sm:text-xs text-stone-600 dark:text-stone-300 leading-relaxed">
                                  {item.question.explanation}
                                </p>
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            ) : (
              currentQuestion && (
                <>
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-stone-500 dark:text-stone-400 tabular-nums">
                    <span>
                      {currentQuestion.category} · প্রশ্ন {toBengaliDigits(currentIdx + 1)} /{' '}
                      {toBengaliDigits(deck.length)}
                    </span>
                    <div className="flex items-center gap-3">
                      {challengeMode === 'timed' && (
                        <span
                          className={`inline-flex items-center gap-1 font-semibold ${
                            timeLeft <= 8
                              ? 'text-rose-600 dark:text-rose-400'
                              : 'text-amber-700 dark:text-amber-300'
                          }`}
                        >
                          <Timer className="w-3.5 h-3.5" />
                          {toBengaliDigits(timeLeft)} সে.
                        </span>
                      )}
                      <span>স্কোর: {toBengaliDigits(score)}</span>
                      {streak > 0 && (
                        <span className="inline-flex items-center gap-1 text-amber-700 dark:text-amber-300 font-semibold">
                          <Flame className="w-3.5 h-3.5" />
                          ধারা {toBengaliDigits(streak)}
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="h-2 w-full rounded-full bg-stone-100 dark:bg-emerald-950 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-emerald-600 dark:bg-emerald-400 transition-all duration-300"
                      style={{
                        width: `${Math.round(((currentIdx + 1) / deck.length) * 100)}%`,
                      }}
                    />
                  </div>

                  <h2 className="text-base sm:text-lg font-bold text-stone-900 dark:text-stone-100 leading-relaxed">
                    {currentQuestion.question}
                  </h2>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {currentQuestion.options.map((opt, idx) => {
                      const answered = selectedIdx !== null;
                      const isCorrect = idx === currentQuestion.correctIndex;
                      const isSelected = idx === selectedIdx;

                      let btnClass =
                        'bg-stone-50 dark:bg-[#0F1815] border-stone-200 dark:border-emerald-900/70 text-stone-800 dark:text-stone-200 hover:border-emerald-600/60';
                      if (answered) {
                        if (isCorrect) {
                          btnClass =
                            'bg-emerald-50 dark:bg-emerald-950/70 border-emerald-600 text-emerald-900 dark:text-emerald-100 font-semibold';
                        } else if (isSelected) {
                          btnClass =
                            'bg-rose-50 dark:bg-rose-950/50 border-rose-500 text-rose-900 dark:text-rose-200';
                        } else {
                          btnClass =
                            'bg-stone-50/50 dark:bg-[#0F1815]/50 border-stone-200/60 dark:border-emerald-950/40 text-stone-400';
                        }
                      }

                      return (
                        <button
                          key={opt}
                          type="button"
                          disabled={answered}
                          onClick={() => handleSelectOption(idx)}
                          className={`min-h-[48px] px-4 py-3 rounded-xl border text-left text-xs sm:text-sm transition-colors ${btnClass}`}
                        >
                          {toBengaliDigits(idx + 1)}. {opt}
                        </button>
                      );
                    })}
                  </div>

                  {selectedIdx !== null && (
                    <div
                      className={`rounded-xl border p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                        selectedIdx === -1
                          ? 'bg-rose-50/70 dark:bg-rose-950/30 border-rose-200/80 dark:border-rose-900/60'
                          : 'bg-emerald-50/70 dark:bg-[#0E1A16] border-emerald-200/70 dark:border-emerald-900/60'
                      }`}
                    >
                      <div className="space-y-1">
                        <p
                          className={`text-xs font-semibold ${
                            selectedIdx === -1
                              ? 'text-rose-700 dark:text-rose-300'
                              : 'text-emerald-800 dark:text-emerald-300'
                          }`}
                        >
                          {selectedIdx === -1
                            ? 'সময় শেষ! সঠিক উত্তর ও ব্যাখ্যা'
                            : selectedIdx === currentQuestion.correctIndex
                              ? challengeMode === 'timed'
                                ? 'সঠিক উত্তর! (+৩ চ্যালেঞ্জ বোনাস)'
                                : 'সঠিক উত্তর!'
                              : 'ব্যাখ্যা'}
                        </p>
                        <p className="text-xs sm:text-sm text-stone-700 dark:text-stone-200 leading-relaxed">
                          {currentQuestion.explanation}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={handleNextQuestion}
                        className="min-h-[44px] px-5 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs sm:text-sm font-semibold whitespace-nowrap shrink-0 transition-colors"
                      >
                        {currentIdx + 1 < deck.length ? 'পরবর্তী প্রশ্ন' : 'ফলাফল দেখুন'}
                      </button>
                    </div>
                  )}
                </>
              )
            )}
          </section>

          {/* Local Session Leaderboard */}
          <section className="rounded-2xl border border-stone-200/90 dark:border-emerald-950/70 bg-white dark:bg-[#121C19] p-5 sm:p-6 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h2 className="text-base sm:text-lg font-bold text-stone-900 dark:text-stone-100 flex items-center gap-2">
                  <Trophy className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                  <span>স্থানীয় লিডারবোর্ড ও সেশন স্কোর</span>
                </h2>
                <p className="text-xs text-stone-500 dark:text-stone-400 mt-0.5 tabular-nums">
                  মোট সেশন: {toBengaliDigits(leaderboardStats.totalSessions)} · গড় নির্ভুলতা: {toBengaliDigits(leaderboardStats.avgAccuracy)}% · সর্বোচ্চ পয়েন্ট: {toBengaliDigits(leaderboardStats.topPoints)}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <div className="flex items-center p-1 rounded-xl bg-stone-100 dark:bg-[#0F1815]">
                  <button
                    type="button"
                    onClick={() => setLeaderboardSort('top')}
                    className={`min-h-[32px] inline-flex items-center gap-1 px-2.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap ${
                      leaderboardSort === 'top'
                        ? 'bg-white dark:bg-emerald-800 text-stone-900 dark:text-white shadow-sm'
                        : 'text-stone-600 dark:text-stone-300'
                    }`}
                  >
                    <Medal className="w-3.5 h-3.5" />
                    <span>শীর্ষ স্কোর</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setLeaderboardSort('recent')}
                    className={`min-h-[32px] inline-flex items-center gap-1 px-2.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap ${
                      leaderboardSort === 'recent'
                        ? 'bg-white dark:bg-emerald-800 text-stone-900 dark:text-white shadow-sm'
                        : 'text-stone-600 dark:text-stone-300'
                    }`}
                  >
                    <History className="w-3.5 h-3.5" />
                    <span>সাম্প্রতিক সেশন</span>
                  </button>
                </div>

                {leaderboard.length > 0 && (
                  confirmClearBoard ? (
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={handleClearLeaderboard}
                        className="min-h-[32px] px-2.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-xs font-medium transition-colors whitespace-nowrap"
                      >
                        নিশ্চিত মুছুন
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmClearBoard(false)}
                        className="min-h-[32px] px-2.5 rounded-lg border border-stone-200 dark:border-emerald-900/70 text-xs text-stone-600 dark:text-stone-300 whitespace-nowrap"
                      >
                        বাতিল
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmClearBoard(true)}
                      className="min-h-[32px] inline-flex items-center gap-1 px-2.5 rounded-lg border border-stone-200 dark:border-emerald-900/70 text-xs text-stone-600 dark:text-stone-300 hover:text-rose-600 dark:hover:text-rose-400 transition-colors whitespace-nowrap"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>মুছুন</span>
                    </button>
                  )
                )}
              </div>
            </div>

            {sortedLeaderboard.length === 0 ? (
              <div className="rounded-xl border border-dashed border-stone-200 dark:border-emerald-900/60 p-6 text-center text-xs sm:text-sm text-stone-500 dark:text-stone-400">
                এখনো কোনো কুইজ সেশন সম্পন্ন হয়নি। একটি কুইজ শেষ করলেই আপনার স্কোর ও পয়েন্ট স্থানীয় লিডারবোর্ডে যুক্ত হবে।
              </div>
            ) : (
              <div className="divide-y divide-stone-100 dark:divide-emerald-950/60">
                {sortedLeaderboard.slice(0, 10).map((entry, idx) => {
                  const isNewest = entry.id === lastSavedEntryId;
                  const rankNum = idx + 1;
                  return (
                    <div
                      key={entry.id}
                      className={`py-3 px-2.5 rounded-xl flex items-center justify-between gap-3 transition-colors ${
                        isNewest ? 'bg-emerald-50/80 dark:bg-emerald-950/40' : ''
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <span
                          className={`w-8 h-8 rounded-lg flex items-center justify-center text-xs font-bold tabular-nums shrink-0 ${
                            leaderboardSort === 'top' && rankNum === 1
                              ? 'bg-amber-100 text-amber-800 dark:bg-amber-900/50 dark:text-amber-300'
                              : leaderboardSort === 'top' && rankNum === 2
                                ? 'bg-stone-200 text-stone-800 dark:bg-stone-700 dark:text-stone-100'
                                : leaderboardSort === 'top' && rankNum === 3
                                  ? 'bg-orange-100 text-orange-800 dark:bg-orange-950/60 dark:text-orange-300'
                                  : 'bg-stone-100 text-stone-600 dark:bg-[#0F1815] dark:text-stone-400'
                          }`}
                        >
                          {toBengaliDigits(rankNum)}
                        </span>
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-stone-900 dark:text-stone-100 truncate">
                            {entry.playerName}
                            {isNewest && (
                              <span className="ml-2 text-xs font-medium text-emerald-700 dark:text-emerald-400">
                                · নতুন স্কোর
                              </span>
                            )}
                          </p>
                          <p className="text-[11px] text-stone-500 dark:text-stone-400 truncate tabular-nums">
                            {entry.category} ·{' '}
                            {entry.mode === 'quick10'
                              ? '১০টি র‍্যান্ডম'
                              : entry.mode === 'quick25'
                                ? '২৫টি র‍্যান্ডম'
                                : 'সব প্রশ্ন'}
                            {entry.timedChallenge ? ' · ৩০ সে. চ্যালেঞ্জ' : ''} · {formatSessionDateBn(entry.completedAt)}
                          </p>
                        </div>
                      </div>

                      <div className="text-right shrink-0 tabular-nums">
                        <p className="text-sm font-bold text-emerald-700 dark:text-emerald-400">
                          {toBengaliDigits(entry.points)} পয়েন্ট
                        </p>
                        <p className="text-[11px] text-stone-500 dark:text-stone-400">
                          {toBengaliDigits(entry.score)}/{toBengaliDigits(entry.total)} ({toBengaliDigits(entry.accuracy)}%) · ধারা {toBengaliDigits(entry.maxStreak)}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        </div>
      ) : (
        <div className="space-y-4">
          {/* Hadith Progress, Smart Search & Multi-Filters */}
          <div className="rounded-2xl border border-stone-200/90 dark:border-emerald-950/70 bg-white dark:bg-[#121C19] p-4 sm:p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-stone-600 dark:text-stone-300 tabular-nums">
              <span>
                প্রদর্শিত হচ্ছে{' '}
                <strong className="text-stone-900 dark:text-stone-100">
                  {toBengaliDigits(filteredHadiths.length)}
                </strong>{' '}
                / {toBengaliDigits(HADITH_COLLECTION.length)}টি প্রামাণিক হাদিস
              </span>
              <div className="flex flex-wrap items-center gap-3">
                <span>
                  পঠিত:{' '}
                  <strong className="text-emerald-700 dark:text-emerald-400">
                    {toBengaliDigits(readHadiths.length)}/{toBengaliDigits(HADITH_COLLECTION.length)}
                  </strong>
                </span>
                <span aria-hidden="true">·</span>
                <span>
                  বুকমার্ক:{' '}
                  <strong className="text-amber-700 dark:text-amber-300">
                    {toBengaliDigits(bookmarkedHadiths.length)}
                  </strong>
                </span>
                {activeHadithFilterCount > 0 && (
                  <>
                    <span aria-hidden="true">·</span>
                    <button
                      type="button"
                      onClick={resetHadithFilters}
                      className="inline-flex items-center gap-1 font-medium text-emerald-700 dark:text-emerald-400 hover:underline"
                    >
                      <RefreshCw className="w-3 h-3" />
                      <span>সব ফিল্টার মুছুন ({toBengaliDigits(activeHadithFilterCount)})</span>
                    </button>
                  </>
                )}
              </div>
            </div>

            <div className="flex flex-col sm:flex-row gap-2.5">
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={hadithQuery}
                  onChange={(e) => setHadithQuery(e.target.value)}
                  placeholder="হাদিস, উচ্চারণ, আরবি, রাবী, গ্রন্থ বা বিষয় দিয়ে খুঁজুন..."
                  className="w-full min-h-[44px] pl-10 pr-10 rounded-xl border border-stone-200 dark:border-emerald-900/70 bg-stone-50 dark:bg-[#0F1815] text-sm text-stone-900 dark:text-stone-100 placeholder:text-stone-400 focus:outline-none focus:border-emerald-600"
                />
                {hadithQuery && (
                  <button
                    type="button"
                    onClick={() => setHadithQuery('')}
                    aria-label="সার্চ মুছুন"
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 rounded-lg text-stone-400 hover:text-stone-700 dark:hover:text-stone-200 hover:bg-stone-200/60 dark:hover:bg-emerald-900/50 transition-colors"
                  >
                    <X className="w-4 h-4" />
                  </button>
                )}
              </div>

              <button
                type="button"
                onClick={() => setOnlyBookmarkedHadiths((v) => !v)}
                className={`min-h-[44px] inline-flex items-center justify-center gap-2 px-4 rounded-xl border text-xs sm:text-sm font-medium transition-colors whitespace-nowrap ${
                  onlyBookmarkedHadiths
                    ? 'bg-amber-600 border-amber-600 text-white'
                    : 'bg-stone-50 dark:bg-[#0F1815] border-stone-200 dark:border-emerald-900/70 text-stone-700 dark:text-stone-200 hover:border-amber-500/60'
                }`}
              >
                <Bookmark className="w-4 h-4" />
                <span>বুকমার্ক করা ({toBengaliDigits(bookmarkedHadiths.length)})</span>
              </button>
            </div>

            {/* Quick Popular Topic Chips */}
            <div className="space-y-1.5">
              <p className="text-[11px] font-medium text-stone-500 dark:text-stone-400">
                জনপ্রিয় বিষয় (এক ট্যাপে খুঁজুন):
              </p>
              <div className="flex flex-wrap gap-1.5">
                {QUICK_HADITH_TOPICS.map((topic) => {
                  const isActive = hadithQuery.trim() === topic;
                  return (
                    <button
                      key={topic}
                      type="button"
                      onClick={() => setHadithQuery(isActive ? '' : topic)}
                      className={`px-2.5 py-1 rounded-lg border text-[11px] sm:text-xs font-medium transition-colors ${
                        isActive
                          ? 'bg-emerald-700 border-emerald-700 text-white'
                          : 'bg-emerald-50/60 dark:bg-emerald-950/35 border-emerald-200/70 dark:border-emerald-900/60 text-emerald-800 dark:text-emerald-300 hover:border-emerald-500/70'
                      }`}
                    >
                      #{topic}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Category Filter with Live Counts */}
            <div className="space-y-1.5">
              <p className="text-[11px] font-medium text-stone-500 dark:text-stone-400">
                বিষয়ভিত্তিক বাছাই:
              </p>
              <div className="flex flex-wrap gap-2">
                {categories.map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setHadithCategory(cat)}
                    className={`min-h-[36px] px-3 py-1.5 rounded-xl border text-xs font-medium transition-colors tabular-nums ${
                      hadithCategory === cat
                        ? 'bg-emerald-700 border-emerald-700 text-white'
                        : 'bg-stone-50 dark:bg-[#0F1815] border-stone-200 dark:border-emerald-900/70 text-stone-600 dark:text-stone-300 hover:border-emerald-600/50'
                    }`}
                  >
                    {cat} ({toBengaliDigits(categoryCounts[cat] || 0)})
                  </button>
                ))}
              </div>
            </div>

            {/* Read Status Filter */}
            <div className="flex flex-wrap items-center gap-2 pt-0.5">
              <span className="text-[11px] font-medium text-stone-500 dark:text-stone-400">
                অবস্থা:
              </span>
              {(
                [
                  {id: 'all', label: `সবগুলো (${toBengaliDigits(HADITH_COLLECTION.length)})`},
                  {
                    id: 'unread',
                    label: `অপঠিত (${toBengaliDigits(Math.max(0, HADITH_COLLECTION.length - readHadiths.length))})`,
                  },
                  {id: 'read', label: `পঠিত (${toBengaliDigits(readHadiths.length)})`},
                ] as const
              ).map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setHadithReadFilter(item.id)}
                  className={`min-h-[32px] px-3 py-1 rounded-lg border text-xs font-medium transition-colors tabular-nums ${
                    hadithReadFilter === item.id
                      ? 'bg-stone-800 dark:bg-emerald-700 border-stone-800 dark:border-emerald-700 text-white'
                      : 'bg-stone-50 dark:bg-[#0F1815] border-stone-200 dark:border-emerald-900/70 text-stone-600 dark:text-stone-300 hover:border-emerald-600/50'
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>

            {/* Collection, Hadith Grade & Narrator Filters */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
              <div className="space-y-1.5">
                <label
                  htmlFor="hadith-collection-select"
                  className="block text-[11px] font-medium text-stone-500 dark:text-stone-400"
                >
                  হাদিস সংকলন:
                </label>
                <select
                  id="hadith-collection-select"
                  value={hadithCollection}
                  onChange={(e) =>
                    setHadithCollection(e.target.value as 'সকল সংকলন' | HadithCollectionName)
                  }
                  className="w-full min-h-[40px] px-3 rounded-xl border border-stone-200 dark:border-emerald-900/70 bg-stone-50 dark:bg-[#0F1815] text-xs sm:text-sm text-stone-800 dark:text-stone-100 focus:outline-none focus:border-emerald-600"
                >
                  {HADITH_COLLECTIONS.map((col) => (
                    <option key={col} value={col}>
                      {col}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="hadith-grade-select"
                  className="block text-[11px] font-medium text-stone-500 dark:text-stone-400"
                >
                  হাদিসের মান:
                </label>
                <select
                  id="hadith-grade-select"
                  value={hadithGrade}
                  onChange={(e) =>
                    setHadithGrade(e.target.value as 'সকল মান' | HadithGrade)
                  }
                  className="w-full min-h-[40px] px-3 rounded-xl border border-stone-200 dark:border-emerald-900/70 bg-stone-50 dark:bg-[#0F1815] text-xs sm:text-sm text-stone-800 dark:text-stone-100 focus:outline-none focus:border-emerald-600"
                >
                  {HADITH_GRADES.map((gr) => (
                    <option key={gr} value={gr}>
                      {gr}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="hadith-narrator-select"
                  className="block text-[11px] font-medium text-stone-500 dark:text-stone-400"
                >
                  রাবী (বর্ণনাকারী):
                </label>
                <select
                  id="hadith-narrator-select"
                  value={hadithNarrator}
                  onChange={(e) => setHadithNarrator(e.target.value)}
                  className="w-full min-h-[40px] px-3 rounded-xl border border-stone-200 dark:border-emerald-900/70 bg-stone-50 dark:bg-[#0F1815] text-xs sm:text-sm text-stone-800 dark:text-stone-100 focus:outline-none focus:border-emerald-600"
                >
                  <option value="সকল রাবী">সকল রাবী ({toBengaliDigits(narratorOptions.length)} জন)</option>
                  {narratorOptions.map(([narrator, count]) => (
                    <option key={narrator} value={narrator}>
                      {narrator} ({toBengaliDigits(count)})
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          {hadithAudioError && (
            <div className="rounded-xl border border-amber-200 dark:border-amber-900/70 bg-amber-50 dark:bg-amber-950/35 px-4 py-2.5 text-xs text-amber-900 dark:text-amber-200">
              {hadithAudioError}
            </div>
          )}

          {/* Hadith Cards */}
          {filteredHadiths.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-stone-200 dark:border-emerald-900/60 bg-white dark:bg-[#121C19] p-8 text-center space-y-2.5">
              <p className="text-sm font-medium text-stone-700 dark:text-stone-200">
                এই ফিল্টারে কোনো হাদিস পাওয়া যায়নি।
              </p>
              <p className="text-xs text-stone-500 dark:text-stone-400">
                ভিন্ন কোনো শব্দ লিখে খুঁজুন অথবা ফিল্টারগুলো রিসেট করে আবার চেষ্টা করুন।
              </p>
              <button
                type="button"
                onClick={resetHadithFilters}
                className="min-h-[38px] px-4 rounded-xl bg-emerald-700 text-white text-xs font-medium"
              >
                সকল ফিল্টার রিসেট করুন
              </button>
            </div>
          ) : (
            <div className="space-y-4">
              {filteredHadiths.map((h) => {
                const isBookmarked = bookmarkedHadiths.includes(h.id);
                const isRead = readHadiths.includes(h.id);
                const isPlaying = playingHadithId === h.id;
                const isBuffering = bufferingHadithId === h.id;
                const gradeTextClass =
                  h.grade === 'হাসান'
                    ? 'text-sky-700 dark:text-sky-300 font-semibold'
                    : 'text-emerald-700 dark:text-emerald-400 font-semibold';

                return (
                  <article
                    key={h.id}
                    className={`rounded-2xl border p-5 sm:p-6 space-y-4 transition-colors ${
                      isRead
                        ? 'border-emerald-300/80 dark:border-emerald-800/80 bg-emerald-50/20 dark:bg-[#121C19]'
                        : 'border-stone-200/90 dark:border-emerald-950/70 bg-white dark:bg-[#121C19]'
                    }`}
                  >
                    {/* Unboxed Typographic Metadata Header (Zero-Pill) */}
                    <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-2.5">
                      <p className="text-xs text-stone-500 dark:text-stone-400 leading-relaxed">
                        <span className="font-semibold text-stone-800 dark:text-stone-200">
                          {h.category}
                        </span>
                        <span aria-hidden="true"> · </span>
                        <span>{h.collection}</span>
                        <span aria-hidden="true"> · </span>
                        <span>
                          হাদিসের মান: <span className={gradeTextClass}>{h.grade}</span>
                        </span>
                      </p>

                      <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => handlePlayHadithBangla(h)}
                          className={`min-h-[34px] inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-xs transition-colors ${
                            isPlaying
                              ? 'bg-emerald-700 border-emerald-700 text-white'
                              : 'border-stone-200 dark:border-emerald-900/70 text-stone-600 dark:text-stone-300 hover:bg-stone-100 dark:hover:bg-emerald-950/50'
                          }`}
                        >
                          {isBuffering ? (
                            <>
                              <Loader2 className="w-3.5 h-3.5 animate-spin" />
                              <span>লোড হচ্ছে</span>
                            </>
                          ) : isPlaying ? (
                            <>
                              <Square className="w-3.5 h-3.5 fill-current" />
                              <span>থামান</span>
                            </>
                          ) : (
                            <>
                              <Volume2 className="w-3.5 h-3.5" />
                              <span>শুনুন</span>
                            </>
                          )}
                        </button>

                        <button
                          type="button"
                          onClick={() => toggleHadithBookmark(h.id)}
                          aria-label={isBookmarked ? 'বুকমার্ক সরান' : 'বুকমার্ক করুন'}
                          className={`min-h-[34px] inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-xs transition-colors ${
                            isBookmarked
                              ? 'bg-amber-50 dark:bg-amber-950/40 border-amber-300 dark:border-amber-700 text-amber-800 dark:text-amber-300 font-medium'
                              : 'border-stone-200 dark:border-emerald-900/70 text-stone-600 dark:text-stone-300 hover:bg-stone-100 dark:hover:bg-emerald-950/50'
                          }`}
                        >
                          <Bookmark className={`w-3.5 h-3.5 ${isBookmarked ? 'fill-current' : ''}`} />
                          <span>{isBookmarked ? 'সংরক্ষিত' : 'সেভ'}</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => toggleHadithRead(h.id)}
                          className={`min-h-[34px] inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-xs transition-colors ${
                            isRead
                              ? 'bg-emerald-50 dark:bg-emerald-950/50 border-emerald-400 dark:border-emerald-700 text-emerald-800 dark:text-emerald-300 font-medium'
                              : 'border-stone-200 dark:border-emerald-900/70 text-stone-600 dark:text-stone-300 hover:bg-stone-100 dark:hover:bg-emerald-950/50'
                          }`}
                        >
                          <Check className="w-3.5 h-3.5" />
                          <span>{isRead ? 'পঠিত' : 'পড়েছি'}</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => void handleCopyHadith(h)}
                          className="min-h-[34px] inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border border-stone-200 dark:border-emerald-900/70 text-xs text-stone-600 dark:text-stone-300 hover:bg-stone-100 dark:hover:bg-emerald-950/50 transition-colors"
                        >
                          {copiedId === h.id ? (
                            <>
                              <Check className="w-3.5 h-3.5 text-emerald-600" />
                              <span>কপি হয়েছে</span>
                            </>
                          ) : (
                            <>
                              <Copy className="w-3.5 h-3.5" />
                              <span>কপি</span>
                            </>
                          )}
                        </button>

                        {onShareCard && (
                          <button
                            type="button"
                            onClick={() =>
                              onShareCard({
                                badge: `${h.collection} · ${h.grade}`,
                                arabic: h.arabic,
                                bangla: h.bangla,
                                reference: `${h.narrator} · ${h.reference}`,
                              })
                            }
                            className="min-h-[34px] inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border border-stone-200 dark:border-emerald-900/70 text-xs text-stone-600 dark:text-stone-300 hover:bg-stone-100 dark:hover:bg-emerald-950/50 transition-colors"
                          >
                            <Share2 className="w-3.5 h-3.5" />
                            <span>শেয়ার</span>
                          </button>
                        )}
                      </div>
                    </div>

                    <p
                      dir="rtl"
                      lang="ar"
                      className="font-arabic text-xl sm:text-2xl text-right text-emerald-900 dark:text-emerald-200 leading-loose"
                    >
                      {h.arabic}
                    </p>

                    {h.transliteration && (
                      <p className="text-xs sm:text-sm text-emerald-900/90 dark:text-emerald-200/90 leading-relaxed bg-emerald-50/55 dark:bg-emerald-950/35 border-l-2 border-emerald-500/60 dark:border-emerald-500/50 pl-3 py-1.5 rounded-r-lg">
                        <span className="font-semibold text-emerald-800 dark:text-emerald-300">উচ্চারণ: </span>
                        {renderHighlightedHadithText(h.transliteration, hadithHighlightRegex)}
                      </p>
                    )}

                    <p className="text-sm sm:text-base text-stone-800 dark:text-stone-100 leading-relaxed">
                      “{renderHighlightedHadithText(h.bangla, hadithHighlightRegex)}”
                    </p>

                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-stone-500 dark:text-stone-400">
                      <span>
                        রাবী:{' '}
                        <strong className="font-medium text-stone-700 dark:text-stone-200">
                          {renderHighlightedHadithText(h.narrator, hadithHighlightRegex)}
                        </strong>
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>
                        সূত্র:{' '}
                        <strong className="font-medium text-stone-700 dark:text-stone-200">
                          {renderHighlightedHadithText(h.reference, hadithHighlightRegex)}
                        </strong>
                      </span>
                    </div>

                    <div className="rounded-xl bg-emerald-50/70 dark:bg-[#0E1A16] border border-emerald-200/70 dark:border-emerald-900/60 px-3.5 py-2.5">
                      <p className="text-xs sm:text-sm text-emerald-950 dark:text-emerald-100 leading-relaxed">
                        <span className="font-semibold text-emerald-800 dark:text-emerald-300">
                          মূল শিক্ষা:{' '}
                        </span>
                        {renderHighlightedHadithText(h.lessonBn, hadithHighlightRegex)}
                      </p>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      )}

      <audio
        ref={hadithAudioRef}
        preload="none"
        onLoadedMetadata={() => {
          const audio = hadithAudioRef.current;
          if (audio) {
            try {
              audio.playbackRate = 0.96;
            } catch {
              // ignore
            }
          }
        }}
        onPlaying={() => {
          const audio = hadithAudioRef.current;
          if (audio) {
            try {
              audio.playbackRate = 0.96;
            } catch {
              // ignore
            }
          }
          setBufferingHadithId(null);
        }}
        onEnded={() => {
          const session = hadithAudioSessionRef.current;
          const activeId = playingHadithId;
          if (!activeId) return;
          const nextIdx = hadithChunkIndexRef.current + 1;
          if (nextIdx < hadithChunksRef.current.length) {
            playHadithChunkAt(activeId, nextIdx, session);
          } else {
            setBufferingHadithId(null);
            setPlayingHadithId(null);
          }
        }}
        onError={() => {
          const session = hadithAudioSessionRef.current;
          if (!playingHadithId) return;
          void fallbackHadithWithTts(session, hadithChunkIndexRef.current);
        }}
      />
    </div>
  );
};
