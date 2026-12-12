import React, {useCallback, useEffect, useMemo, useRef, useState} from 'react';
import {
  ArrowRight,
  BookCheck,
  Bookmark,
  BookOpen,
  BookOpenText,
  CalendarRange,
  Eye,
  EyeOff,
  History,
  LayoutList,
  Loader2,
  Pause,
  Play,
  RefreshCw,
  Repeat,
  Repeat1,
  RotateCcw,
  RotateCw,
  Search,
  SkipBack,
  SkipForward,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import {QURAN_SURAHS} from '../data/quranData';
import {HifzRecallMode, ShareCardPayload, SurahInfo, SurahVerse} from '../types/islamic';
import {toBengaliDigits} from '../utils/bengali';
import {
  fetchFullSurahVerses,
  getCachedSurahVerses,
  loadQuranResumeState,
  QURAN_RESUME_EVENT,
  QuranResumeState,
  saveLastAudioPosition,
  saveLastReadPosition,
} from '../utils/quranResume';
import {
  fetchAyahTafsir,
  getAyahAudioUrl,
  TafsirEntry,
  TafsirSourceId,
} from '../utils/quranTafsir';
import {
  buildWebBanglaTtsUrl,
  clearWebMediaSession,
  getNativeQuranPlayerPlugin,
  isNativeQuranPlayerSupported,
  loadQuranAudioLanguageMode,
  loadQuranKeepScreenOn,
  loadQuranTajweedEnabled,
  NativePlayerPhase,
  NativeQuranPlayerState,
  peekWebBanglaChunkSync,
  prefetchWebBanglaChunks,
  QuranAudioLanguageMode,
  saveQuranAudioLanguageMode,
  saveQuranKeepScreenOn,
  saveQuranTajweedEnabled,
  speakNativeTts,
  speakWebBengaliText,
  splitBengaliTtsChunks,
  stopNativeTts,
  stopWebBengaliSpeech,
  subscribeNativeQuranPlayerState,
  updateWebMediaSession,
} from '../utils/quranAudioBridge';
import {
  getTajweedRuleClass,
  parseTajweedSegments,
  TAJWEED_RULE_LEGEND,
  TajweedSegment,
} from '../utils/tajweedParser';
import {QuranPlannerPanel} from './QuranPlannerPanel';
import {FloatingScrollAudioControls} from './FloatingScrollAudioControls';
import {QuranAyahCard} from './QuranAyahCard';
import {
  MushafArabicFont,
  MushafPageTheme,
  QuranMushafReader,
} from './QuranMushafReader';

const AYAH_BATCH_SIZE = 50;
const MUSHAF_PREFS_STORAGE_KEY = 'noor_quran_mushaf_prefs_v1';

interface QuranMushafPrefs {
  readingMode: 'cards' | 'mushaf';
  arabicFont: MushafArabicFont;
  mushafShowMeaning: boolean;
  mushafTheme: MushafPageTheme;
}

const DEFAULT_MUSHAF_PREFS: QuranMushafPrefs = {
  readingMode: 'cards',
  arabicFont: 'amiri',
  mushafShowMeaning: true,
  mushafTheme: 'parchment',
};

function loadMushafPrefs(): QuranMushafPrefs {
  try {
    const raw = localStorage.getItem(MUSHAF_PREFS_STORAGE_KEY);
    if (!raw) return DEFAULT_MUSHAF_PREFS;
    return {...DEFAULT_MUSHAF_PREFS, ...JSON.parse(raw)};
  } catch {
    return DEFAULT_MUSHAF_PREFS;
  }
}

function getArabicFontClass(font: MushafArabicFont): string {
  switch (font) {
    case 'scheherazade':
      return 'font-arabic-scheherazade';
    case 'naskh':
      return 'font-arabic-naskh';
    case 'amiri':
    default:
      return 'font-arabic-amiri';
  }
}

interface QuranViewProps {
  initialSurahId?: number;
  initialAyah?: number;
  onShareCard?: (payload: ShareCardPayload) => void;
}

interface ReciterOption {
  id: string;
  nameBn: string;
  buildUrl: (surahId: number, fallbackUrl: string) => string;
}

const RECITERS: ReciterOption[] = [
  {
    id: 'alafasy',
    nameBn: 'মিশারি রশিদ আল-আফাসী',
    buildUrl: (surahId) =>
      `https://cdn.islamic.network/quran/audio-surah/128/ar.alafasy/${surahId}.mp3`,
  },
  {
    id: 'abdulbasit',
    nameBn: 'আব্দুল বাসিত (মুরাত্তাল)',
    buildUrl: (surahId) =>
      `https://cdn.islamic.network/quran/audio-surah/128/ar.abdulbasitmurattal/${surahId}.mp3`,
  },
  {
    id: 'husary',
    nameBn: 'মাহমুদ খলীল আল-হুসারী',
    buildUrl: (surahId) =>
      `https://download.quranicaudio.com/quran/mahmood_khaleel_al-husaree/${String(surahId).padStart(3, '0')}.mp3`,
  },
  {
    id: 'sudais',
    nameBn: 'আব্দুর রহমান আস-সুদাইস',
    buildUrl: (surahId) =>
      `https://download.quranicaudio.com/quran/abdurrahmaan_as-sudays/${String(surahId).padStart(3, '0')}.mp3`,
  },
];

const PLAYBACK_SPEEDS = [0.75, 1, 1.25, 1.5] as const;

type RepeatMode = 'off' | 'one' | 'all';
type SurahFilterMode = 'all' | 'makki' | 'madani' | 'bookmarked';

function formatAudioTimeBn(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return '০০:০০';
  const totalSec = Math.floor(seconds);
  const hrs = Math.floor(totalSec / 3600);
  const mins = Math.floor((totalSec % 3600) / 60);
  const secs = totalSec % 60;
  const mm = String(mins).padStart(2, '0');
  const ss = String(secs).padStart(2, '0');
  if (hrs > 0) {
    return toBengaliDigits(`${hrs}:${mm}:${ss}`);
  }
  return toBengaliDigits(`${mm}:${ss}`);
}

export const QuranView: React.FC<QuranViewProps> = React.memo(({
  initialSurahId,
  initialAyah,
  onShareCard,
}) => {
  const [quranSubTab, setQuranSubTab] = useState<'reader' | 'khatam' | 'hifz'>('reader');
  const [resumeState, setResumeState] = useState<QuranResumeState | null>(() =>
    loadQuranResumeState()
  );
  const [selectedSurahId, setSelectedSurahId] = useState<number>(
    () => initialSurahId || loadQuranResumeState()?.lastReadSurahId || 1
  );
  const [pendingScrollAyah, setPendingScrollAyah] = useState<number | null>(
    () => initialAyah || null
  );
  const [visibleAyahCount, setVisibleAyahCount] = useState<number>(() =>
    initialAyah && initialAyah > AYAH_BATCH_SIZE ? initialAyah + 15 : AYAH_BATCH_SIZE
  );
  const [highlightedAyah, setHighlightedAyah] = useState<number | null>(null);
  const [surahFilter, setSurahFilter] = useState<SurahFilterMode>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [jumpAyahInput, setJumpAyahInput] = useState('');
  const [fontSize, setFontSize] = useState<number>(26);
  const [showTransliteration, setShowTransliteration] = useState(true);
  const [tajweedEnabled, setTajweedEnabled] = useState<boolean>(() =>
    loadQuranTajweedEnabled()
  );
  const [mushafPrefs, setMushafPrefs] = useState<QuranMushafPrefs>(() =>
    loadMushafPrefs()
  );

  const updateMushafPrefs = useCallback(
    (updater: (prev: QuranMushafPrefs) => QuranMushafPrefs) => {
      setMushafPrefs((prev) => {
        const next = updater(prev);
        try {
          localStorage.setItem(MUSHAF_PREFS_STORAGE_KEY, JSON.stringify(next));
        } catch {
          // ignore storage errors
        }
        return next;
      });
    },
    []
  );

  useEffect(() => {
    const onStorage = () => setMushafPrefs(loadMushafPrefs());
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  const arabicFontClass = getArabicFontClass(mushafPrefs.arabicFont);
  const [bookmarks, setBookmarks] = useState<number[]>(() => {
    try {
      const saved = localStorage.getItem('noor_quran_bookmarks');
      return saved ? JSON.parse(saved) : [18, 112];
    } catch {
      return [18, 112];
    }
  });

  // Dynamic verses state for full 114 Surahs
  const [loadedVersesMap, setLoadedVersesMap] = useState<Record<number, SurahVerse[]>>({});
  const [versesLoading, setVersesLoading] = useState(false);
  const [versesError, setVersesError] = useState<string | null>(null);

  // Streaming audio player state
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const shouldAutoPlayRef = useRef(false);
  const pendingSeekTimeRef = useRef<number | null>(null);
  const isSeekingRef = useRef(false);
  const lastAudioSaveAtRef = useRef<number>(0);
  const suppressAutoTrackUntilRef = useRef<number>(0);

  const [reciterId, setReciterId] = useState<string>(() => {
    try {
      const saved = localStorage.getItem('noor_quran_reciter');
      return RECITERS.some((r) => r.id === saved) ? (saved as string) : RECITERS[0].id;
    } catch {
      return RECITERS[0].id;
    }
  });
  const [isPlaying, setIsPlaying] = useState(false);
  const [isBuffering, setIsBuffering] = useState(false);
  const [audioError, setAudioError] = useState<string | null>(null);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [bufferedPercent, setBufferedPercent] = useState(0);
  const [playbackRate, setPlaybackRate] = useState<number>(1);
  const [volume, setVolume] = useState<number>(1);
  const [isMuted, setIsMuted] = useState(false);
  const [repeatMode, setRepeatMode] = useState<RepeatMode>('all');

  // Ayah-by-ayah & Bengali translation audio player state
  const ayahAudioRef = useRef<HTMLAudioElement | null>(null);
  const [playingAyahNum, setPlayingAyahNum] = useState<number | null>(null);
  const [ayahAudioBuffering, setAyahAudioBuffering] = useState(false);
  const [ayahAudioPhase, setAyahAudioPhase] = useState<NativePlayerPhase>('idle');
  const [autoPlayNextAyah, setAutoPlayNextAyah] = useState(true);
  const [ayahAudioError, setAyahAudioError] = useState<string | null>(null);
  const [ttsNotice, setTtsNotice] = useState<string | null>(null);
  const [keepScreenOn, setKeepScreenOn] = useState<boolean>(() => loadQuranKeepScreenOn());
  const [isTabVisible, setIsTabVisible] = useState<boolean>(() =>
    typeof document !== 'undefined' ? document.visibilityState === 'visible' : true
  );
  const wakeLockSentinelRef = useRef<WakeLockSentinel | null>(null);
  const banglaPauseTimerRef = useRef<number | null>(null);
  const [audioLanguageMode, setAudioLanguageMode] = useState<QuranAudioLanguageMode>(() =>
    loadQuranAudioLanguageMode()
  );
  const audioLanguageModeRef = useRef<QuranAudioLanguageMode>(audioLanguageMode);
  const autoPlayNextAyahRef = useRef<boolean>(autoPlayNextAyah);
  const repeatModeRef = useRef<RepeatMode>(repeatMode);
  const ayahSessionTokenRef = useRef<number>(0);
  const playingAyahNumRef = useRef<number | null>(null);
  const ayahAudioPhaseRef = useRef<NativePlayerPhase>('idle');
  const banglaTtsChunksRef = useRef<string[]>([]);
  const banglaTtsChunkIndexRef = useRef<number>(0);
  const banglaFallbackKeyRef = useRef<string | null>(null);
  const lastNativeScrolledAyahRef = useRef<number | null>(null);
  const lastHandledCompletionSeqRef = useRef<number>(0);
  const surahReaderTopRef = useRef<HTMLElement | null>(null);
  const audioPlayerContainerRef = useRef<HTMLDivElement | null>(null);
  const surahVersesEndRef = useRef<HTMLDivElement | null>(null);
  const autoScrollPausedRef = useRef<boolean>(false);
  const [autoScrollPaused, setAutoScrollPaused] = useState(false);
  const highlightTimerRef = useRef<number | null>(null);
  const [pendingAutoPlayTarget, setPendingAutoPlayTarget] = useState<{
    surahId: number;
    ayahNum: number;
  } | null>(null);
  const isNativePlayer = useMemo(() => isNativeQuranPlayerSupported(), []);
  const [nativeStreamActive, setNativeStreamActive] = useState(false);

  // Hifz / Memorization Ayah Range Loop state
  const [hifzLoopOpen, setHifzLoopOpen] = useState(false);
  const [hifzLoopEnabled, setHifzLoopEnabled] = useState(false);
  const [hifzLoopStart, setHifzLoopStart] = useState<number>(1);
  const [hifzLoopEnd, setHifzLoopEnd] = useState<number>(5);
  const [hifzAyahRepeat, setHifzAyahRepeat] = useState<number>(3);
  const [hifzRangeRepeat, setHifzRangeRepeat] = useState<number>(3);
  const [hifzAyahRepIndex, setHifzAyahRepIndex] = useState<number>(1);
  const [hifzRangeCycleIndex, setHifzRangeCycleIndex] = useState<number>(1);

  // Hifz Hide/Reveal Revision Mode state (default 'off' so normal reading never changes)
  const [hifzRecallPanelOpen, setHifzRecallPanelOpen] = useState(false);
  const [hifzRecallMode, setHifzRecallMode] = useState<HifzRecallMode>('off');
  const [hifzFirstWordHint, setHifzFirstWordHint] = useState(true);
  const [revealedAyahs, setRevealedAyahs] = useState<Record<number, boolean>>({});
  const [memorizedAyahs, setMemorizedAyahs] = useState<Record<string, boolean>>(() => {
    try {
      const saved = localStorage.getItem('noor_quran_hifz_memorized_v1');
      return saved ? (JSON.parse(saved) as Record<string, boolean>) : {};
    } catch {
      return {};
    }
  });

  useEffect(() => {
    setRevealedAyahs({});
  }, [selectedSurahId, hifzRecallMode]);

  const handleToggleRevealAyah = useCallback((ayahNum: number) => {
    setRevealedAyahs((prev) => ({...prev, [ayahNum]: !prev[ayahNum]}));
  }, []);

  const handleToggleMemorizedAyah = useCallback(
    (ayahNum: number) => {
      const key = `${selectedSurahId}:${ayahNum}`;
      setMemorizedAyahs((prev) => {
        const next = {...prev, [key]: !prev[key]};
        if (!next[key]) delete next[key];
        try {
          localStorage.setItem('noor_quran_hifz_memorized_v1', JSON.stringify(next));
        } catch {
          // ignore storage errors
        }
        return next;
      });
    },
    [selectedSurahId]
  );

  const hifzLoopEnabledRef = useRef<boolean>(hifzLoopEnabled);
  const hifzSessionActiveRef = useRef<boolean>(false);
  const hifzLoopStartRef = useRef<number>(hifzLoopStart);
  const hifzLoopEndRef = useRef<number>(hifzLoopEnd);
  const hifzAyahRepeatRef = useRef<number>(hifzAyahRepeat);
  const hifzRangeRepeatRef = useRef<number>(hifzRangeRepeat);
  const hifzAyahRepIndexRef = useRef<number>(1);
  const hifzRangeCycleIndexRef = useRef<number>(1);

  const loadMoreAyahsRef = useRef<HTMLDivElement | null>(null);
  const visibleAyahCountRef = useRef<number>(visibleAyahCount);
  visibleAyahCountRef.current = visibleAyahCount;
  const scrollAyahTimerRef = useRef<number | null>(null);

  const clearBanglaPauseTimer = useCallback(() => {
    if (banglaPauseTimerRef.current !== null) {
      window.clearTimeout(banglaPauseTimerRef.current);
      banglaPauseTimerRef.current = null;
    }
  }, []);

  const scrollToAyahCard = useCallback((ayahNum: number) => {
    if (typeof window === 'undefined') return;
    const needExpand = ayahNum > visibleAyahCountRef.current;
    if (needExpand) {
      setVisibleAyahCount((prev) => Math.max(prev, ayahNum + 15));
    }
    if (scrollAyahTimerRef.current !== null) {
      window.clearTimeout(scrollAyahTimerRef.current);
      scrollAyahTimerRef.current = null;
    }
    const doScroll = () => {
      const el = document.getElementById(`quran-ayah-${ayahNum}`);
      if (el) {
        el.scrollIntoView({behavior: 'smooth', block: 'center'});
      }
    };
    if (needExpand) {
      scrollAyahTimerRef.current = window.setTimeout(() => {
        scrollAyahTimerRef.current = null;
        window.requestAnimationFrame(doScroll);
      }, 70);
    } else {
      window.requestAnimationFrame(doScroll);
    }
  }, []);

  const flashHighlightedAyah = useCallback((ayahNum: number, durationMs = 2200) => {
    if (highlightTimerRef.current !== null) {
      window.clearTimeout(highlightTimerRef.current);
    }
    setHighlightedAyah(ayahNum);
    highlightTimerRef.current = window.setTimeout(() => {
      highlightTimerRef.current = null;
      setHighlightedAyah(null);
    }, durationMs);
  }, []);

  // Pause auto-scroll gently whenever the user manually scrolls while Ayah audio is playing
  useEffect(() => {
    if (playingAyahNum === null || quranSubTab !== 'reader') return;
    const markUserScrolled = () => {
      if (!autoScrollPausedRef.current) {
        autoScrollPausedRef.current = true;
        setAutoScrollPaused(true);
      }
    };
    window.addEventListener('wheel', markUserScrolled, {passive: true});
    window.addEventListener('touchmove', markUserScrolled, {passive: true});
    return () => {
      window.removeEventListener('wheel', markUserScrolled);
      window.removeEventListener('touchmove', markUserScrolled);
    };
  }, [playingAyahNum, quranSubTab]);

  useEffect(() => {
    audioLanguageModeRef.current = audioLanguageMode;
  }, [audioLanguageMode]);

  useEffect(() => {
    autoPlayNextAyahRef.current = autoPlayNextAyah;
  }, [autoPlayNextAyah]);

  useEffect(() => {
    repeatModeRef.current = repeatMode;
  }, [repeatMode]);

  useEffect(() => {
    hifzLoopEnabledRef.current = hifzLoopEnabled;
  }, [hifzLoopEnabled]);

  useEffect(() => {
    hifzLoopStartRef.current = hifzLoopStart;
  }, [hifzLoopStart]);

  useEffect(() => {
    hifzLoopEndRef.current = hifzLoopEnd;
  }, [hifzLoopEnd]);

  useEffect(() => {
    hifzAyahRepeatRef.current = hifzAyahRepeat;
  }, [hifzAyahRepeat]);

  useEffect(() => {
    hifzRangeRepeatRef.current = hifzRangeRepeat;
  }, [hifzRangeRepeat]);

  // Track visibility so Screen Wake Lock only applies while user is actively viewing the Quran reader
  useEffect(() => {
    if (typeof document === 'undefined') return;
    const onVisibility = () => {
      setIsTabVisible(document.visibilityState === 'visible');
    };
    document.addEventListener('visibilitychange', onVisibility);
    return () => document.removeEventListener('visibilitychange', onVisibility);
  }, []);

  const hasActiveQuranPlayback = isPlaying || playingAyahNum !== null;
  const shouldKeepScreenAwake =
    keepScreenOn && quranSubTab === 'reader' && hasActiveQuranPlayback && isTabVisible;

  useEffect(() => {
    const releaseWebWakeLock = async () => {
      const sentinel = wakeLockSentinelRef.current;
      wakeLockSentinelRef.current = null;
      if (sentinel && !sentinel.released) {
        try {
          await sentinel.release();
        } catch {
          // ignore release errors
        }
      }
    };

    const nativePlugin = getNativeQuranPlayerPlugin();
    if (nativePlugin?.setKeepScreenOn) {
      void nativePlugin.setKeepScreenOn({enabled: shouldKeepScreenAwake}).catch(() => {});
      return () => {
        void nativePlugin.setKeepScreenOn?.({enabled: false}).catch(() => {});
      };
    }

    if (shouldKeepScreenAwake && typeof navigator !== 'undefined' && 'wakeLock' in navigator) {
      let cancelled = false;
      void navigator.wakeLock
        .request('screen')
        .then((sentinel) => {
          if (cancelled) {
            void sentinel.release().catch(() => {});
            return;
          }
          wakeLockSentinelRef.current = sentinel;
          sentinel.addEventListener(
            'release',
            () => {
              if (wakeLockSentinelRef.current === sentinel) {
                wakeLockSentinelRef.current = null;
              }
            },
            {once: true}
          );
        })
        .catch(() => {
          // WakeLock unsupported or battery-saver blocked
        });
      return () => {
        cancelled = true;
        void releaseWebWakeLock();
      };
    }

    void releaseWebWakeLock();
    return undefined;
  }, [shouldKeepScreenAwake]);

  // Short Bengali Tafsir state
  const [tafsirSource, setTafsirSource] = useState<TafsirSourceId>('bengali-mokhtasar');
  const [expandedTafsirAyahs, setExpandedTafsirAyahs] = useState<Record<number, boolean>>({});
  const [tafsirCache, setTafsirCache] = useState<Record<string, TafsirEntry>>({});
  const [tafsirLoadingKey, setTafsirLoadingKey] = useState<string | null>(null);
  const [tafsirErrors, setTafsirErrors] = useState<Record<string, string>>({});

  // Keep resume state synced with backup restore / events
  useEffect(() => {
    const sync = () => setResumeState(loadQuranResumeState());
    window.addEventListener(QURAN_RESUME_EVENT, sync);
    window.addEventListener('storage', sync);
    return () => {
      window.removeEventListener(QURAN_RESUME_EVENT, sync);
      window.removeEventListener('storage', sync);
    };
  }, []);

  useEffect(() => {
    if (initialSurahId) {
      setQuranSubTab('reader');
      setSelectedSurahId(initialSurahId);
      if (initialAyah && initialAyah > 0) {
        suppressAutoTrackUntilRef.current = Date.now() + 2000;
        setPendingScrollAyah(initialAyah);
      }
    }
  }, [initialSurahId, initialAyah]);

  const currentIndex = useMemo(() => {
    const idx = QURAN_SURAHS.findIndex((s) => s.id === selectedSurahId);
    return idx >= 0 ? idx : 0;
  }, [selectedSurahId]);

  const currentSurah: SurahInfo = QURAN_SURAHS[currentIndex] || QURAN_SURAHS[0];

  const loadSurahContent = useCallback(async (surah: SurahInfo, forceRetry = false) => {
    const hasCompleteCurated =
      Array.isArray(surah.verses) && surah.verses.length >= surah.totalAyahs;
    if (hasCompleteCurated) {
      setVersesLoading(false);
      setVersesError(null);
      return;
    }

    const sessionCached = getCachedSurahVerses(surah.id);
    if (!forceRetry && sessionCached && sessionCached.length > 0) {
      setLoadedVersesMap((prev) =>
        prev[surah.id] ? prev : {...prev, [surah.id]: sessionCached}
      );
      setVersesLoading(false);
      setVersesError(null);
      return;
    }

    setVersesLoading(true);
    setVersesError(null);
    try {
      const fullVerses = await fetchFullSurahVerses(surah.id, surah.verses);
      setLoadedVersesMap((prev) => ({...prev, [surah.id]: fullVerses}));
    } catch {
      setVersesError(
        'সম্পূর্ণ সূরা লোড করতে ইন্টারনেট সংযোগ প্রয়োজন। সংযোগ পরীক্ষা করে পুনরায় চেষ্টা করুন।'
      );
    } finally {
      setVersesLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadSurahContent(currentSurah);
  }, [currentSurah, loadSurahContent]);

  const displayedVerses: SurahVerse[] = useMemo(() => {
    const hasCompleteCurated =
      Array.isArray(currentSurah.verses) &&
      currentSurah.verses.length >= currentSurah.totalAyahs;
    if (hasCompleteCurated) {
      return currentSurah.verses!;
    }
    if (loadedVersesMap[currentSurah.id]?.length) {
      return loadedVersesMap[currentSurah.id];
    }
    return currentSurah.verses || [];
  }, [currentSurah, loadedVersesMap]);

  const displayedVersesRef = useRef<SurahVerse[]>(displayedVerses);
  displayedVersesRef.current = displayedVerses;

  const visibleVerses: SurahVerse[] = useMemo(
    () => displayedVerses.slice(0, visibleAyahCount),
    [displayedVerses, visibleAyahCount]
  );

  const tajweedMap = useMemo(() => {
    if (!tajweedEnabled || visibleVerses.length === 0) return null;
    const map = new Map<number, TajweedSegment[]>();
    for (const v of visibleVerses) {
      map.set(v.numberInSurah, parseTajweedSegments(v.arabic));
    }
    return map;
  }, [tajweedEnabled, visibleVerses]);

  const bismillahTajweedSegments = useMemo(
    () => (tajweedEnabled ? parseTajweedSegments('بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ') : null),
    [tajweedEnabled]
  );

  const ayahNumbersList = useMemo(
    () => Array.from({length: currentSurah.totalAyahs}, (_, i) => i + 1),
    [currentSurah.totalAyahs]
  );

  const normalizedHifzStart = Math.max(
    1,
    Math.min(hifzLoopStart, hifzLoopEnd, currentSurah.totalAyahs)
  );
  const normalizedHifzEnd = Math.min(
    currentSurah.totalAyahs,
    Math.max(hifzLoopStart, hifzLoopEnd)
  );

  const isPartialFallback =
    !versesLoading &&
    displayedVerses.length > 0 &&
    displayedVerses.length < currentSurah.totalAyahs;

  // Automatically reveal more verses as user scrolls down long Surahs
  useEffect(() => {
    if (quranSubTab !== 'reader' || visibleVerses.length >= displayedVerses.length) return;
    if (typeof IntersectionObserver === 'undefined') return;
    const sentinel = loadMoreAyahsRef.current;
    if (!sentinel) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setVisibleAyahCount((prev) => Math.min(displayedVerses.length, prev + AYAH_BATCH_SIZE));
        }
      },
      {rootMargin: '600px 0px'}
    );
    observer.observe(sentinel);
    return () => observer.disconnect();
  }, [quranSubTab, visibleVerses.length, displayedVerses.length]);

  // Scroll to pending Ayah once verses are rendered
  useEffect(() => {
    if (!pendingScrollAyah || displayedVerses.length === 0) return;
    const targetExists = displayedVerses.some((v) => v.numberInSurah === pendingScrollAyah);
    if (!targetExists) return;

    if (pendingScrollAyah > visibleAyahCount) {
      setVisibleAyahCount(Math.min(displayedVerses.length, pendingScrollAyah + 15));
      return;
    }

    const timer = window.setTimeout(() => {
      const el = document.getElementById(`quran-ayah-${pendingScrollAyah}`);
      if (el) {
        el.scrollIntoView({behavior: 'smooth', block: 'center'});
        setHighlightedAyah(pendingScrollAyah);
        saveLastReadPosition({
          surahId: currentSurah.id,
          surahNameBn: currentSurah.nameBn,
          ayah: pendingScrollAyah,
          totalAyahs: currentSurah.totalAyahs,
        });
        setPendingScrollAyah(null);
        window.setTimeout(() => setHighlightedAyah(null), 3200);
      }
    }, 100);

    return () => window.clearTimeout(timer);
  }, [
    pendingScrollAyah,
    visibleAyahCount,
    displayedVerses,
    currentSurah.id,
    currentSurah.nameBn,
    currentSurah.totalAyahs,
  ]);

  // Subtle automatic reading-position tracking while reading verses
  useEffect(() => {
    if (quranSubTab !== 'reader' || visibleVerses.length === 0) return;
    if (typeof IntersectionObserver === 'undefined') return;

    let lastSavedAt = 0;
    const observer = new IntersectionObserver(
      (entries) => {
        if (Date.now() < suppressAutoTrackUntilRef.current) return;
        const nowTs = Date.now();
        if (nowTs - lastSavedAt < 1800) return;
        const visible = entries
          .filter((e) => e.isIntersecting)
          .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
        if (visible.length === 0) return;

        const ayahAttr = visible[0].target.getAttribute('data-ayah-num');
        const ayahNum = ayahAttr ? Number(ayahAttr) : NaN;
        if (Number.isFinite(ayahNum) && ayahNum >= 1) {
          lastSavedAt = nowTs;
          saveLastReadPosition({
            surahId: currentSurah.id,
            surahNameBn: currentSurah.nameBn,
            ayah: ayahNum,
            totalAyahs: currentSurah.totalAyahs,
          });
        }
      },
      {rootMargin: '-20% 0px -55% 0px', threshold: 0.1}
    );

    const nodes = document.querySelectorAll('[data-ayah-num]');
    nodes.forEach((n) => observer.observe(n));
    return () => observer.disconnect();
  }, [quranSubTab, visibleVerses.length, currentSurah.id, currentSurah.nameBn, currentSurah.totalAyahs]);

  const activeReciter = useMemo(
    () => RECITERS.find((r) => r.id === reciterId) || RECITERS[0],
    [reciterId]
  );

  const streamUrl = useMemo(
    () => activeReciter.buildUrl(currentSurah.id, currentSurah.audioUrl),
    [activeReciter, currentSurah.id, currentSurah.audioUrl]
  );

  const filteredSurahs = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return QURAN_SURAHS.filter((s) => {
      if (surahFilter === 'makki' && s.revelationType !== 'মাক্কী') return false;
      if (surahFilter === 'madani' && s.revelationType !== 'মাদানী') return false;
      if (surahFilter === 'bookmarked' && !bookmarks.includes(s.id)) return false;
      if (!q) return true;
      return (
        s.nameBn.toLowerCase().includes(q) ||
        s.meaningBn.toLowerCase().includes(q) ||
        s.nameAr.includes(q) ||
        toBengaliDigits(s.id).includes(q) ||
        String(s.id).includes(q)
      );
    });
  }, [surahFilter, bookmarks, searchQuery]);

  const resetAyahPlaybackState = useCallback(() => {
    clearBanglaPauseTimer();
    setPendingAutoPlayTarget(null);
    ayahSessionTokenRef.current += 1;
    banglaTtsChunksRef.current = [];
    banglaTtsChunkIndexRef.current = 0;
    banglaFallbackKeyRef.current = null;
    lastNativeScrolledAyahRef.current = null;
    hifzSessionActiveRef.current = false;
    hifzAyahRepIndexRef.current = 1;
    hifzRangeCycleIndexRef.current = 1;
    setHifzAyahRepIndex(1);
    setHifzRangeCycleIndex(1);
    stopWebBengaliSpeech();
    stopNativeTts();
    const aAudio = ayahAudioRef.current;
    if (aAudio) {
      aAudio.pause();
      aAudio.currentTime = 0;
    }
    playingAyahNumRef.current = null;
    ayahAudioPhaseRef.current = 'idle';
    autoScrollPausedRef.current = false;
    setAutoScrollPaused(false);
    setPlayingAyahNum(null);
    setAyahAudioBuffering(false);
    setAyahAudioPhase('idle');
    setNativeStreamActive(false);
  }, [clearBanglaPauseTimer]);

  const stopAyahAudio = useCallback(() => {
    resetAyahPlaybackState();
    const nativePlugin = getNativeQuranPlayerPlugin();
    if (nativePlugin?.stop) {
      void nativePlugin.stop().catch(() => {});
    }
  }, [resetAyahPlaybackState]);

  const stopAllAudio = useCallback(() => {
    stopAyahAudio();
    const audio = audioRef.current;
    if (audio && !audio.paused) {
      audio.pause();
    }
    setIsPlaying(false);
    setIsBuffering(false);
    clearWebMediaSession();
  }, [stopAyahAudio]);

  // Sync with Native Android Background Media Player (NoorQuranPlayerService)
  useEffect(() => {
    if (!isNativePlayer) return;
    const applyNativeState = (state: NativeQuranPlayerState) => {
      if (state.surahId && state.surahId !== currentSurah.id && state.isPlaying) {
        setSelectedSurahId(state.surahId);
      }
      if (state.mode === 'playlist') {
        setNativeStreamActive(false);
        setIsPlaying(false);
        setIsBuffering(false);
        const nextAyahNum = state.ayahNum ?? null;
        const nextPhase: NativePlayerPhase = state.isPlaying ? state.phase : 'idle';
        playingAyahNumRef.current = nextAyahNum;
        ayahAudioPhaseRef.current = nextPhase;
        setPlayingAyahNum(nextAyahNum);
        setAyahAudioBuffering(Boolean(state.isBuffering));
        setAyahAudioPhase(nextPhase);
        if (typeof state.ayahRepeatIndex === 'number' && state.ayahRepeatIndex >= 1) {
          hifzAyahRepIndexRef.current = state.ayahRepeatIndex;
          setHifzAyahRepIndex(state.ayahRepeatIndex);
        }
        if (typeof state.rangeLoopIndex === 'number' && state.rangeLoopIndex >= 1) {
          hifzRangeCycleIndexRef.current = state.rangeLoopIndex;
          setHifzRangeCycleIndex(state.rangeLoopIndex);
        }
        if (state.error) setAyahAudioError(state.error);
        if (state.ttsWarning) setTtsNotice(state.ttsWarning);
        if (nextAyahNum && state.surahId === currentSurah.id) {
          if (state.isPlaying && lastNativeScrolledAyahRef.current !== nextAyahNum) {
            lastNativeScrolledAyahRef.current = nextAyahNum;
            if (!autoScrollPausedRef.current) {
              scrollToAyahCard(nextAyahNum);
            }
          }
          saveLastReadPosition({
            surahId: currentSurah.id,
            surahNameBn: currentSurah.nameBn,
            ayah: nextAyahNum,
            totalAyahs: currentSurah.totalAyahs,
          });
        }
        if (
          state.playlistEnded &&
          !state.isPlaying &&
          state.completionSeq &&
          state.completionSeq !== lastHandledCompletionSeqRef.current
        ) {
          lastHandledCompletionSeqRef.current = state.completionSeq;
          if (!hifzLoopEnabledRef.current && autoPlayNextAyahRef.current && repeatModeRef.current !== 'off') {
            if (repeatModeRef.current === 'one') {
              setPendingAutoPlayTarget({surahId: state.surahId || currentSurah.id, ayahNum: 1});
            } else {
              const curIdx = QURAN_SURAHS.findIndex((s) => s.id === (state.surahId || currentSurah.id));
              const nextIdx = (curIdx >= 0 ? curIdx + 1 : 1) % QURAN_SURAHS.length;
              const nextSurahId = QURAN_SURAHS[nextIdx].id;
              setPendingAutoPlayTarget({surahId: nextSurahId, ayahNum: 1});
              setSelectedSurahId(nextSurahId);
            }
          }
        }
      } else if (state.mode === 'stream') {
        playingAyahNumRef.current = null;
        ayahAudioPhaseRef.current = state.isPlaying ? 'stream' : 'idle';
        lastNativeScrolledAyahRef.current = null;
        setPlayingAyahNum(null);
        setAyahAudioBuffering(false);
        setAyahAudioPhase(state.isPlaying ? 'stream' : 'idle');
        setNativeStreamActive(!state.streamCompleted);
        setIsPlaying(Boolean(state.isPlaying));
        setIsBuffering(Boolean(state.isBuffering));
        if (Number.isFinite(state.durationSec) && state.durationSec > 0) {
          setDuration(state.durationSec);
        }
        if (!isSeekingRef.current && Number.isFinite(state.currentTimeSec)) {
          setCurrentTime(state.currentTimeSec);
        }
        if (state.error) setAudioError(state.error);
        if (
          state.streamCompleted &&
          !state.isPlaying &&
          state.completionSeq &&
          state.completionSeq !== lastHandledCompletionSeqRef.current
        ) {
          lastHandledCompletionSeqRef.current = state.completionSeq;
          if (repeatModeRef.current === 'all') {
            const curIdx = QURAN_SURAHS.findIndex((s) => s.id === (state.surahId || currentSurah.id));
            const nextIdx = (curIdx >= 0 ? curIdx + 1 : 1) % QURAN_SURAHS.length;
            shouldAutoPlayRef.current = true;
            setSelectedSurahId(QURAN_SURAHS[nextIdx].id);
          }
        }
      } else {
        playingAyahNumRef.current = null;
        ayahAudioPhaseRef.current = 'idle';
        lastNativeScrolledAyahRef.current = null;
        setNativeStreamActive(false);
        setIsPlaying(false);
        setIsBuffering(false);
        setPlayingAyahNum(null);
        setAyahAudioBuffering(false);
        setAyahAudioPhase('idle');
      }
    };

    const unsub = subscribeNativeQuranPlayerState(applyNativeState);
    const plugin = getNativeQuranPlayerPlugin();
    if (plugin?.getState) {
      void plugin
        .getState()
        .then((s) => {
          if (s && s.mode !== 'none' && s.isPlaying) {
            applyNativeState(s);
          }
        })
        .catch(() => {});
    }
    return unsub;
  }, [isNativePlayer, currentSurah.id, currentSurah.nameBn, currentSurah.totalAyahs, scrollToAyahCard]);

  const startPlayback = useCallback(async () => {
    resetAyahPlaybackState();
    setAudioError(null);
    setAyahAudioError(null);
    setTtsNotice(null);

    const nativePlugin = getNativeQuranPlayerPlugin();
    if (nativePlugin?.playSurahStream) {
      setIsBuffering(true);
      try {
        const surahQueue = QURAN_SURAHS.map((s) => ({
          surahId: s.id,
          surahNameBn: s.nameBn,
          audioUrl: activeReciter.buildUrl(s.id, s.audioUrl),
        }));
        await nativePlugin.playSurahStream({
          surahId: currentSurah.id,
          surahNameBn: currentSurah.nameBn,
          reciterNameBn: activeReciter.nameBn,
          audioUrl: streamUrl,
          playbackRate,
          seekToSec: pendingSeekTimeRef.current || 0,
          repeatMode: repeatModeRef.current,
          surahQueue,
        });
        pendingSeekTimeRef.current = null;
        setNativeStreamActive(true);
        setIsPlaying(true);
        setAyahAudioPhase('stream');
      } catch {
        setNativeStreamActive(false);
        setAudioError('অ্যান্ড্রয়েড ব্যাকগ্রাউন্ড প্লেয়ার চালু করতে সমস্যা হয়েছে।');
        setIsPlaying(false);
      } finally {
        setIsBuffering(false);
      }
      return;
    }

    const audio = audioRef.current;
    if (!audio) return;
    setIsBuffering(true);
    try {
      if (pendingSeekTimeRef.current !== null && Number.isFinite(audio.duration)) {
        audio.currentTime = Math.min(pendingSeekTimeRef.current, audio.duration);
        setCurrentTime(audio.currentTime);
        pendingSeekTimeRef.current = null;
      }
      await audio.play();
      setIsPlaying(true);
    } catch (err) {
      if ((err as DOMException)?.name !== 'AbortError') {
        setAudioError('অডিও তিলাওয়াত স্ট্রিম করতে ইন্টারনেট সংযোগ পরীক্ষা করুন।');
        setIsPlaying(false);
      }
    } finally {
      setIsBuffering(false);
    }
  }, [
    resetAyahPlaybackState,
    currentSurah.id,
    currentSurah.nameBn,
    activeReciter,
    streamUrl,
    playbackRate,
  ]);

  // Reset ayah audio, Hifz range bounds & expanded tafsirs when surah changes
  const prevSurahIdRef = useRef<number>(currentSurah.id);
  useEffect(() => {
    if (prevSurahIdRef.current !== currentSurah.id) {
      prevSurahIdRef.current = currentSurah.id;
      if (!isNativePlayer) {
        stopAyahAudio();
      }
      setAyahAudioError(null);
      setTtsNotice(null);
      setExpandedTafsirAyahs({});
      setVisibleAyahCount(
        pendingScrollAyah && pendingScrollAyah > AYAH_BATCH_SIZE
          ? pendingScrollAyah + 15
          : AYAH_BATCH_SIZE
      );
      setHifzLoopStart(1);
      setHifzLoopEnd(Math.min(5, currentSurah.totalAyahs));
      hifzAyahRepIndexRef.current = 1;
      hifzRangeCycleIndexRef.current = 1;
      setHifzAyahRepIndex(1);
      setHifzRangeCycleIndex(1);
    }
  }, [currentSurah.id, currentSurah.totalAyahs, isNativePlayer, stopAyahAudio, pendingScrollAyah]);

  // Reload stream when surah or reciter changes
  useEffect(() => {
    const audio = audioRef.current;
    setCurrentTime(0);
    setDuration(0);
    setBufferedPercent(0);
    setAudioError(null);

    if (isNativePlayer) {
      if (shouldAutoPlayRef.current) {
        shouldAutoPlayRef.current = false;
        void startPlayback();
      }
      return;
    }

    if (!audio) return;
    audio.pause();
    audio.currentTime = 0;
    audio.load();
    audio.playbackRate = playbackRate;
    audio.volume = volume;
    audio.muted = isMuted;

    if (shouldAutoPlayRef.current) {
      shouldAutoPlayRef.current = false;
      void startPlayback();
    } else {
      setIsPlaying(false);
      setIsBuffering(false);
    }
  }, [streamUrl, startPlayback, isNativePlayer]);

  // Keep playbackRate, volume, muted synced without reloading audio
  useEffect(() => {
    const audio = audioRef.current;
    if (audio) audio.playbackRate = playbackRate;
    const ayahAudio = ayahAudioRef.current;
    if (ayahAudio) {
      ayahAudio.playbackRate =
        ayahAudioPhaseRef.current === 'bangla'
          ? playbackRate === 1
            ? 0.95
            : Math.max(0.82, Math.min(1.3, playbackRate * 0.96))
          : playbackRate;
    }
    const nativePlugin = getNativeQuranPlayerPlugin();
    if (nativePlugin?.setPlaybackRate) {
      void nativePlugin.setPlaybackRate({rate: playbackRate}).catch(() => {});
    }
  }, [playbackRate]);

  useEffect(() => {
    const audio = audioRef.current;
    if (audio) {
      audio.volume = volume;
      audio.muted = isMuted;
    }
    const ayahAudio = ayahAudioRef.current;
    if (ayahAudio) {
      ayahAudio.volume = volume;
      ayahAudio.muted = isMuted;
    }
  }, [volume, isMuted]);

  const playSingleAyah = useCallback(
    async (
      ayahNum: number,
      scrollIntoView = false,
      forcePlay = false,
      preserveHifzProgress = false,
      enforceHifzRange = false
    ) => {
      if (playingAyahNum === ayahNum && !scrollIntoView && !forcePlay) {
        stopAyahAudio();
        return;
      }

      if (!preserveHifzProgress) {
        hifzAyahRepIndexRef.current = 1;
        hifzRangeCycleIndexRef.current = 1;
        setHifzAyahRepIndex(1);
        setHifzRangeCycleIndex(1);
      }

      // Pause full-surah stream if active
      if (audioRef.current && !audioRef.current.paused) {
        audioRef.current.pause();
      }
      setIsPlaying(false);
      setNativeStreamActive(false);
      setAyahAudioError(null);
      setTtsNotice(null);

      const includeBangla = audioLanguageModeRef.current === 'arabic_and_bangla';
      const loopActive = hifzLoopEnabledRef.current;
      const rangeStart = Math.max(
        1,
        Math.min(hifzLoopStartRef.current, hifzLoopEndRef.current, currentSurah.totalAyahs)
      );
      const rangeEnd = Math.min(
        currentSurah.totalAyahs,
        Math.max(hifzLoopStartRef.current, hifzLoopEndRef.current)
      );
      const targetAyahNum =
        loopActive && enforceHifzRange && (ayahNum < rangeStart || ayahNum > rangeEnd)
          ? rangeStart
          : ayahNum;
      const runInHifzLoop =
        loopActive &&
        (enforceHifzRange || (targetAyahNum >= rangeStart && targetAyahNum <= rangeEnd));
      hifzSessionActiveRef.current = runInHifzLoop;

      // Native Android Service handles Arabic + Bengali TTS + MediaStyle Lock-Screen Notification
      const nativePlugin = getNativeQuranPlayerPlugin();
      if (nativePlugin?.playAyahPlaylist) {
        const liveVerses = displayedVersesRef.current;
        const allVersesToQueue: SurahVerse[] =
          liveVerses.length > 0
            ? liveVerses
            : Array.from({length: currentSurah.totalAyahs}, (_, i) => ({
                numberInSurah: i + 1,
                arabic: '',
                transliteration: '',
                bengali: '',
              }));

        const versesToQueue = runInHifzLoop
          ? allVersesToQueue.filter(
              (v) => v.numberInSurah >= rangeStart && v.numberInSurah <= rangeEnd
            )
          : allVersesToQueue;

        const safeQueue = versesToQueue.length > 0 ? versesToQueue : allVersesToQueue;
        const startIdx = Math.max(
          0,
          safeQueue.findIndex((v) => v.numberInSurah === targetAyahNum)
        );
        const tracks = safeQueue.map((v) => ({
          ayahNum: v.numberInSurah,
          arabicAudioUrl: getAyahAudioUrl(currentSurah.id, v.numberInSurah, reciterId),
          banglaText: v.bengali || '',
        }));

        setPlayingAyahNum(targetAyahNum);
        setAyahAudioBuffering(true);
        setAyahAudioPhase('arabic');

        if (scrollIntoView) {
          document
            .getElementById(`quran-ayah-${targetAyahNum}`)
            ?.scrollIntoView({behavior: 'smooth', block: 'center'});
        }

        try {
          await nativePlugin.playAyahPlaylist({
            surahId: currentSurah.id,
            surahNameBn: currentSurah.nameBn,
            reciterNameBn: activeReciter.nameBn,
            startIndex: startIdx,
            includeBangla,
            autoAdvance: runInHifzLoop ? true : autoPlayNextAyahRef.current,
            repeatMode: repeatModeRef.current,
            ayahRepeatCount: runInHifzLoop ? hifzAyahRepeatRef.current : 1,
            rangeRepeatCount: runInHifzLoop ? hifzRangeRepeatRef.current : 1,
            playbackRate,
            tracks,
          });
        } catch {
          setAyahAudioError(
            `আয়াত ${toBengaliDigits(targetAyahNum)}-এর প্লেয়ার চালু করা যায়নি।`
          );
          setPlayingAyahNum(null);
          setAyahAudioPhase('idle');
        } finally {
          setAyahAudioBuffering(false);
        }
        return;
      }

      // Web Browser fallback playback
      const ayahAudio = ayahAudioRef.current;
      if (!ayahAudio) return;

      clearBanglaPauseTimer();
      ayahSessionTokenRef.current += 1;
      banglaTtsChunksRef.current = [];
      banglaTtsChunkIndexRef.current = 0;
      banglaFallbackKeyRef.current = null;
      stopWebBengaliSpeech();
      stopNativeTts();

      // Pre-fetch current & next ayah Bengali TTS blobs while Arabic recites for seamless voice playback
      if (includeBangla) {
        const liveVerses = displayedVersesRef.current;
        const curVerse = liveVerses.find((v) => v.numberInSurah === targetAyahNum);
        if (curVerse?.bengali) {
          prefetchWebBanglaChunks(splitBengaliTtsChunks(curVerse.bengali, 175));
        }
        const nextVerse = liveVerses.find((v) => v.numberInSurah === targetAyahNum + 1);
        if (nextVerse?.bengali) {
          prefetchWebBanglaChunks(splitBengaliTtsChunks(nextVerse.bengali, 175));
        }
      }

      const url = getAyahAudioUrl(currentSurah.id, targetAyahNum, reciterId);
      playingAyahNumRef.current = targetAyahNum;
      ayahAudioPhaseRef.current = 'arabic';
      setPlayingAyahNum(targetAyahNum);
      setAyahAudioBuffering(true);
      setAyahAudioPhase('arabic');
      ayahAudio.src = url;
      ayahAudio.playbackRate = playbackRate;
      ayahAudio.volume = volume;
      ayahAudio.muted = isMuted;

      if (scrollIntoView) {
        scrollToAyahCard(targetAyahNum);
      }

      saveLastReadPosition({
        surahId: currentSurah.id,
        surahNameBn: currentSurah.nameBn,
        ayah: targetAyahNum,
        totalAyahs: currentSurah.totalAyahs,
      });

      try {
        await ayahAudio.play();
      } catch (err) {
        if ((err as DOMException)?.name !== 'AbortError') {
          setAyahAudioError(
            `আয়াত ${toBengaliDigits(targetAyahNum)}-এর অডিও লোড করা যায়নি। ইন্টারনেট সংযোগ পরীক্ষা করুন।`
          );
          playingAyahNumRef.current = null;
          ayahAudioPhaseRef.current = 'idle';
          setPlayingAyahNum(null);
          setAyahAudioPhase('idle');
        }
      } finally {
        setAyahAudioBuffering(false);
      }
    },
    [
      playingAyahNum,
      stopAyahAudio,
      currentSurah.id,
      currentSurah.nameBn,
      currentSurah.totalAyahs,
      reciterId,
      activeReciter.nameBn,
      playbackRate,
      volume,
      isMuted,
      scrollToAyahCard,
      clearBanglaPauseTimer,
    ]
  );

  const advanceOrFinishAyahPlayback = useCallback(
    (endedAyah: number, sessionToken: number) => {
      banglaTtsChunksRef.current = [];
      banglaTtsChunkIndexRef.current = 0;
      banglaFallbackKeyRef.current = null;
      if (ayahSessionTokenRef.current !== sessionToken) return;

      if (hifzSessionActiveRef.current) {
        const rangeStart = Math.max(
          1,
          Math.min(hifzLoopStartRef.current, hifzLoopEndRef.current, currentSurah.totalAyahs)
        );
        const rangeEnd = Math.min(
          currentSurah.totalAyahs,
          Math.max(hifzLoopStartRef.current, hifzLoopEndRef.current)
        );
        const ayahTarget = hifzAyahRepeatRef.current; // 0 = infinite
        if (ayahTarget === 0 || hifzAyahRepIndexRef.current < ayahTarget) {
          hifzAyahRepIndexRef.current += 1;
          setHifzAyahRepIndex(hifzAyahRepIndexRef.current);
          void playSingleAyah(endedAyah, !autoScrollPausedRef.current, true, true, true);
          return;
        }
        hifzAyahRepIndexRef.current = 1;
        setHifzAyahRepIndex(1);

        if (endedAyah < rangeEnd) {
          void playSingleAyah(endedAyah + 1, !autoScrollPausedRef.current, true, true, true);
          return;
        }

        const rangeTarget = hifzRangeRepeatRef.current; // 0 = infinite
        if (rangeTarget === 0 || hifzRangeCycleIndexRef.current < rangeTarget) {
          hifzRangeCycleIndexRef.current += 1;
          setHifzRangeCycleIndex(hifzRangeCycleIndexRef.current);
          void playSingleAyah(rangeStart, !autoScrollPausedRef.current, true, true, true);
          return;
        }

        hifzSessionActiveRef.current = false;
        hifzRangeCycleIndexRef.current = 1;
        setHifzRangeCycleIndex(1);
        playingAyahNumRef.current = null;
        ayahAudioPhaseRef.current = 'idle';
        setPlayingAyahNum(null);
        setAyahAudioBuffering(false);
        setAyahAudioPhase('idle');
        return;
      }

      if (autoPlayNextAyahRef.current && endedAyah < currentSurah.totalAyahs) {
        const nextAyah = endedAyah + 1;
        void playSingleAyah(nextAyah, !autoScrollPausedRef.current, true);
        return;
      }
      playingAyahNumRef.current = null;
      ayahAudioPhaseRef.current = 'idle';
      setPlayingAyahNum(null);
      setAyahAudioBuffering(false);
      setAyahAudioPhase('idle');
      if (autoPlayNextAyahRef.current && endedAyah >= currentSurah.totalAyahs && repeatModeRef.current !== 'off') {
        if (repeatModeRef.current === 'one') {
          setPendingAutoPlayTarget({surahId: currentSurah.id, ayahNum: 1});
        } else {
          const nextIdx = (currentIndex + 1) % QURAN_SURAHS.length;
          const nextSurahId = QURAN_SURAHS[nextIdx].id;
          setPendingAutoPlayTarget({surahId: nextSurahId, ayahNum: 1});
          setSelectedSurahId(nextSurahId);
        }
      }
    },
    [currentSurah.id, currentSurah.totalAyahs, currentIndex, playSingleAyah]
  );

  // Trigger ayah 1 playback automatically once next Surah's verses finish loading
  useEffect(() => {
    if (!pendingAutoPlayTarget) return;
    if (pendingAutoPlayTarget.surahId !== currentSurah.id) return;
    if (versesLoading || displayedVerses.length === 0) return;
    const targetAyah = pendingAutoPlayTarget.ayahNum;
    setPendingAutoPlayTarget(null);
    void playSingleAyah(targetAyah, true, true);
  }, [pendingAutoPlayTarget, currentSurah.id, versesLoading, displayedVerses.length, playSingleAyah]);

  const fallbackBanglaChunk = useCallback(
    async (endedAyah: number, chunkIdx: number, sessionToken: number): Promise<void> => {
      const key = `${sessionToken}:${endedAyah}:${chunkIdx}`;
      if (banglaFallbackKeyRef.current === key) return;
      banglaFallbackKeyRef.current = key;

      const ayahAudio = ayahAudioRef.current;
      if (ayahAudio && !ayahAudio.paused) {
        ayahAudio.pause();
      }

      const remaining = banglaTtsChunksRef.current.slice(chunkIdx).join(' ').trim();
      if (remaining) {
        const bnRate = playbackRate === 1 ? 0.95 : Math.max(0.82, Math.min(1.3, playbackRate * 0.96));
        const nativeSpoken = await speakNativeTts(remaining, 'bn-BD', bnRate);
        if (ayahSessionTokenRef.current !== sessionToken) return;
        if (!nativeSpoken) {
          const res = await speakWebBengaliText(remaining, playbackRate);
          if (ayahSessionTokenRef.current !== sessionToken || res.reason === 'cancelled') {
            return;
          }
          if (!res.spoken && res.reason === 'unsupported') {
            setTtsNotice(
              'বাংলা ভয়েস অনুবাদ এই মুহূর্তে পাওয়া যায়নি; পরবর্তী আয়াত চলছে।'
            );
          }
        }
      }

      advanceOrFinishAyahPlayback(endedAyah, sessionToken);
    },
    [playbackRate, advanceOrFinishAyahPlayback]
  );

  const playBanglaChunkAt = useCallback(
    (chunkIdx: number, endedAyah: number, sessionToken: number): void => {
      if (ayahSessionTokenRef.current !== sessionToken) return;
      const ayahAudio = ayahAudioRef.current;
      const chunks = banglaTtsChunksRef.current;
      if (!ayahAudio || chunkIdx >= chunks.length) {
        advanceOrFinishAyahPlayback(endedAyah, sessionToken);
        return;
      }
      banglaTtsChunkIndexRef.current = chunkIdx;
      ayahAudioPhaseRef.current = 'bangla';
      setAyahAudioPhase('bangla');
      setAyahAudioBuffering(true);

      // Eagerly warm upcoming chunks while this chunk plays
      if (chunkIdx + 1 < chunks.length) {
        prefetchWebBanglaChunks(chunks.slice(chunkIdx + 1, chunkIdx + 4));
      }

      const chunkText = chunks[chunkIdx];
      const audioSrc = peekWebBanglaChunkSync(chunkText) || buildWebBanglaTtsUrl(chunkText);

      ayahAudio.src = audioSrc;
      (ayahAudio as HTMLAudioElement & {preservesPitch?: boolean}).preservesPitch = true;
      ayahAudio.playbackRate =
        playbackRate === 1 ? 0.95 : Math.max(0.82, Math.min(1.3, playbackRate * 0.96));
      ayahAudio.volume = volume;
      ayahAudio.muted = isMuted;

      void ayahAudio
        .play()
        .then(() => {
          if (ayahSessionTokenRef.current === sessionToken) {
            setAyahAudioBuffering(false);
          }
        })
        .catch((err) => {
          setAyahAudioBuffering(false);
          if ((err as DOMException)?.name === 'AbortError') return;
          void fallbackBanglaChunk(endedAyah, chunkIdx, sessionToken);
        });
    },
    [advanceOrFinishAyahPlayback, fallbackBanglaChunk, playbackRate, volume, isMuted]
  );

  const handleAyahAudioEnded = useCallback(() => {
    const endedAyah = playingAyahNumRef.current;
    if (endedAyah === null) return;
    const sessionToken = ayahSessionTokenRef.current;

    if (
      ayahAudioPhaseRef.current === 'arabic' &&
      audioLanguageModeRef.current === 'arabic_and_bangla'
    ) {
      const verse = displayedVersesRef.current.find((v) => v.numberInSurah === endedAyah);
      const banglaText = verse?.bengali?.trim() || '';
      if (banglaText) {
        const chunks = splitBengaliTtsChunks(banglaText, 175);
        if (chunks.length > 0) {
          banglaTtsChunksRef.current = chunks;
          ayahAudioPhaseRef.current = 'bangla';
          setAyahAudioPhase('bangla');
          clearBanglaPauseTimer();
          banglaPauseTimerRef.current = window.setTimeout(() => {
            banglaPauseTimerRef.current = null;
            if (ayahSessionTokenRef.current !== sessionToken) return;
            playBanglaChunkAt(0, endedAyah, sessionToken);
          }, 160);
          return;
        }
      }
    }

    if (ayahAudioPhaseRef.current === 'bangla') {
      const nextChunkIdx = banglaTtsChunkIndexRef.current + 1;
      if (nextChunkIdx < banglaTtsChunksRef.current.length) {
        playBanglaChunkAt(nextChunkIdx, endedAyah, sessionToken);
        return;
      }
    }

    advanceOrFinishAyahPlayback(endedAyah, sessionToken);
  }, [playBanglaChunkAt, advanceOrFinishAyahPlayback, clearBanglaPauseTimer]);

  const handleAyahAudioError = useCallback(async () => {
    setAyahAudioBuffering(false);
    const curAyah = playingAyahNumRef.current;
    if (curAyah === null) return;
    const sessionToken = ayahSessionTokenRef.current;

    if (ayahAudioPhaseRef.current === 'bangla') {
      await fallbackBanglaChunk(curAyah, banglaTtsChunkIndexRef.current, sessionToken);
      return;
    }

    setAyahAudioError(
      `আয়াত ${toBengaliDigits(curAyah)}-এর অডিও লোড করতে সমস্যা হয়েছে।`
    );
    playingAyahNumRef.current = null;
    ayahAudioPhaseRef.current = 'idle';
    setPlayingAyahNum(null);
    setAyahAudioPhase('idle');
  }, [fallbackBanglaChunk]);

  // Web MediaSession API integration for browser lock-screen & notification controls
  useEffect(() => {
    if (isNativePlayer) return;

    if (playingAyahNum !== null) {
      updateWebMediaSession({
        title: `সূরা ${currentSurah.nameBn} · আয়াত ${toBengaliDigits(playingAyahNum)}`,
        artist: `${activeReciter.nameBn} · ${
          ayahAudioPhase === 'bangla'
            ? 'বাংলা অনুবাদ'
            : audioLanguageMode === 'arabic_and_bangla'
              ? 'আরবি + বাংলা'
              : 'শুধু আরবি'
        }`,
        isPlaying: true,
        onPlay: () => void playSingleAyah(playingAyahNum, false, true),
        onPause: stopAyahAudio,
        onPrev: () => {
          if (playingAyahNum > 1) void playSingleAyah(playingAyahNum - 1, true, true);
        },
        onNext: () => {
          if (playingAyahNum < currentSurah.totalAyahs) {
            void playSingleAyah(playingAyahNum + 1, true, true);
          }
        },
        onStop: stopAyahAudio,
      });
      return;
    }

    if (isPlaying) {
      updateWebMediaSession({
        title: `সূরা ${currentSurah.nameBn}`,
        artist: activeReciter.nameBn,
        isPlaying: true,
        onPlay: () => void startPlayback(),
        onPause: () => {
          audioRef.current?.pause();
          setIsPlaying(false);
        },
        onPrev: () => {
          const prevIdx = (currentIndex - 1 + QURAN_SURAHS.length) % QURAN_SURAHS.length;
          shouldAutoPlayRef.current = true;
          setSelectedSurahId(QURAN_SURAHS[prevIdx].id);
        },
        onNext: () => {
          const nextIdx = (currentIndex + 1) % QURAN_SURAHS.length;
          shouldAutoPlayRef.current = true;
          setSelectedSurahId(QURAN_SURAHS[nextIdx].id);
        },
        onStop: stopAllAudio,
      });
      return;
    }

    clearWebMediaSession();
  }, [
    isNativePlayer,
    playingAyahNum,
    isPlaying,
    ayahAudioPhase,
    audioLanguageMode,
    currentSurah.nameBn,
    currentSurah.totalAyahs,
    activeReciter.nameBn,
    currentIndex,
    playSingleAyah,
    stopAyahAudio,
    startPlayback,
    stopAllAudio,
  ]);

  // Cleanup speech & pending timers on unmount
  useEffect(() => {
    ayahAudioRef.current?.setAttribute('referrerpolicy', 'no-referrer');
    audioRef.current?.setAttribute('referrerpolicy', 'no-referrer');
    return () => {
      clearBanglaPauseTimer();
      if (highlightTimerRef.current !== null) {
        window.clearTimeout(highlightTimerRef.current);
      }
      if (scrollAyahTimerRef.current !== null) {
        window.clearTimeout(scrollAyahTimerRef.current);
      }
      stopWebBengaliSpeech();
      clearWebMediaSession();
    };
  }, [clearBanglaPauseTimer]);

  const handleAudioLanguageModeChange = (nextMode: QuranAudioLanguageMode) => {
    setAudioLanguageMode(nextMode);
    saveQuranAudioLanguageMode(nextMode);
    setTtsNotice(null);
    const includeBangla = nextMode === 'arabic_and_bangla';

    const nativePlugin = getNativeQuranPlayerPlugin();
    if (nativePlugin) {
      if (playingAyahNum !== null && nativePlugin.setIncludeBangla) {
        void nativePlugin.setIncludeBangla({enabled: includeBangla}).catch(() => {});
        return;
      }
      if (isPlaying && includeBangla) {
        const startAyah =
          resumeState?.lastReadSurahId === currentSurah.id && resumeState.lastReadAyah > 0
            ? resumeState.lastReadAyah
            : 1;
        void playSingleAyah(startAyah, true, true);
      }
      return;
    }

    if (!includeBangla) {
      if (ayahAudioPhaseRef.current === 'bangla' || ayahAudioPhase === 'bangla') {
        clearBanglaPauseTimer();
        banglaTtsChunksRef.current = [];
        banglaTtsChunkIndexRef.current = 0;
        stopWebBengaliSpeech();
        if (ayahAudioRef.current) {
          ayahAudioRef.current.pause();
        }
        const curAyah = playingAyahNumRef.current ?? playingAyahNum;
        if (autoPlayNextAyahRef.current && curAyah !== null && curAyah < currentSurah.totalAyahs) {
          void playSingleAyah(curAyah + 1, true, true);
        } else {
          playingAyahNumRef.current = null;
          ayahAudioPhaseRef.current = 'idle';
          setPlayingAyahNum(null);
          setAyahAudioPhase('idle');
        }
      }
    } else if (isPlaying && playingAyahNum === null) {
      const startAyah =
        resumeState?.lastReadSurahId === currentSurah.id && resumeState.lastReadAyah > 0
          ? resumeState.lastReadAyah
          : 1;
      void playSingleAyah(startAyah, true, true);
    }
  };

  const loadTafsirForAyah = useCallback(
    async (ayahNum: number, sourceOverride?: TafsirSourceId) => {
      const src = sourceOverride || tafsirSource;
      const key = `${src}:${currentSurah.id}:${ayahNum}`;
      if (tafsirCache[key]) return;
      setTafsirLoadingKey(key);
      setTafsirErrors((prev) => {
        const next = {...prev};
        delete next[key];
        return next;
      });
      try {
        const entry = await fetchAyahTafsir(currentSurah.id, ayahNum, src);
        setTafsirCache((prev) => ({
          ...prev,
          [key]: entry,
          [`${entry.sourceId}:${currentSurah.id}:${ayahNum}`]: entry,
        }));
      } catch (err) {
        setTafsirErrors((prev) => ({
          ...prev,
          [key]:
            err instanceof Error
              ? err.message
              : 'তাফসির লোড করতে সমস্যা হয়েছে।',
        }));
      } finally {
        setTafsirLoadingKey((prev) => (prev === key ? null : prev));
      }
    },
    [tafsirSource, currentSurah.id, tafsirCache]
  );

  const toggleTafsirForAyah = useCallback(
    (ayahNum: number) => {
      setExpandedTafsirAyahs((prev) => {
        const nextOpen = !prev[ayahNum];
        if (nextOpen) {
          void loadTafsirForAyah(ayahNum);
        }
        return {...prev, [ayahNum]: nextOpen};
      });
    },
    [loadTafsirForAyah]
  );

  const handleChangeTafsirSource = useCallback(
    (ayahNum: number, nextSrc: TafsirSourceId) => {
      setTafsirSource(nextSrc);
      void loadTafsirForAyah(ayahNum, nextSrc);
    },
    [loadTafsirForAyah]
  );

  const handleReloadTafsir = useCallback(
    (ayahNum: number) => {
      void loadTafsirForAyah(ayahNum);
    },
    [loadTafsirForAyah]
  );

  const togglePlay = async () => {
    // If Hifz Ayah Loop or Bengali translation mode is active and user clicks main Play, run ayah-by-ayah playback
    if (hifzLoopEnabled || audioLanguageMode === 'arabic_and_bangla') {
      if (playingAyahNum !== null) {
        stopAyahAudio();
        return;
      }
      const startAyah = hifzLoopEnabled
        ? normalizedHifzStart
        : resumeState?.lastReadSurahId === currentSurah.id &&
            resumeState.lastReadAyah > 0 &&
            resumeState.lastReadAyah <= currentSurah.totalAyahs
          ? resumeState.lastReadAyah
          : 1;
      await playSingleAyah(startAyah, true, true, false, hifzLoopEnabled);
      return;
    }

    if (playingAyahNum !== null) {
      stopAyahAudio();
      return;
    }

    const nativePlugin = getNativeQuranPlayerPlugin();
    if (nativePlugin && nativeStreamActive) {
      if (isPlaying) {
        await nativePlugin.pause?.().catch(() => {});
        setIsPlaying(false);
      } else if (duration > 0 && currentTime >= duration - 1) {
        await startPlayback();
      } else {
        await nativePlugin.resume?.().catch(() => {
          void startPlayback();
        });
        setIsPlaying(true);
      }
      return;
    }

    const audio = audioRef.current;
    if (!audio) return;
    if (isPlaying) {
      audio.pause();
      setIsPlaying(false);
      if (audio.currentTime > 3) {
        saveLastAudioPosition({
          surahId: currentSurah.id,
          surahNameBn: currentSurah.nameBn,
          timeSec: audio.currentTime,
          reciterId,
        });
      }
    } else {
      await startPlayback();
    }
  };

  const handleSelectSurah = (surahId: number, targetAyah?: number) => {
    setPendingAutoPlayTarget(null);
    const targetMeta = QURAN_SURAHS.find((s) => s.id === surahId);
    suppressAutoTrackUntilRef.current = Date.now() + 2000;
    if (surahId !== currentSurah.id) {
      const wasPlaying = isPlaying;
      if (playingAyahNum !== null || (!wasPlaying && nativeStreamActive)) {
        stopAyahAudio();
      }
      shouldAutoPlayRef.current = wasPlaying;
      setSelectedSurahId(surahId);
    }
    if (targetAyah && targetAyah > 0) {
      setPendingScrollAyah(targetAyah);
    } else if (targetMeta) {
      saveLastReadPosition({
        surahId: targetMeta.id,
        surahNameBn: targetMeta.nameBn,
        ayah: 1,
        totalAyahs: targetMeta.totalAyahs,
      });
    }
  };

  const handleResumeReading = () => {
    if (!resumeState) return;
    setQuranSubTab('reader');
    suppressAutoTrackUntilRef.current = Date.now() + 2500;
    setSelectedSurahId(resumeState.lastReadSurahId);
    setPendingScrollAyah(resumeState.lastReadAyah);
  };

  const handleResumeAudio = () => {
    if (!resumeState?.lastAudioSurahId) return;
    setQuranSubTab('reader');
    if (resumeState.lastAudioReciterId && RECITERS.some((r) => r.id === resumeState.lastAudioReciterId)) {
      setReciterId(resumeState.lastAudioReciterId);
    }
    pendingSeekTimeRef.current = resumeState.lastAudioTimeSec || 0;
    if (resumeState.lastAudioSurahId === currentSurah.id) {
      void startPlayback();
    } else {
      shouldAutoPlayRef.current = true;
      setSelectedSurahId(resumeState.lastAudioSurahId);
    }
  };

  const handleMarkAyahStoppingPoint = useCallback(
    (ayahNum: number) => {
      suppressAutoTrackUntilRef.current = Date.now() + 2500;
      saveLastReadPosition({
        surahId: currentSurah.id,
        surahNameBn: currentSurah.nameBn,
        ayah: ayahNum,
        totalAyahs: currentSurah.totalAyahs,
      });
      flashHighlightedAyah(ayahNum, 1800);
    },
    [currentSurah.id, currentSurah.nameBn, currentSurah.totalAyahs, flashHighlightedAyah]
  );

  const handlePlayAyahFromCard = useCallback(
    (ayahNum: number) => {
      autoScrollPausedRef.current = false;
      setAutoScrollPaused(false);
      void playSingleAyah(ayahNum);
    },
    [playSingleAyah]
  );

  const handleShareAyah = useCallback(
    (verse: SurahVerse) => {
      if (!onShareCard) return;
      onShareCard({
        badge: 'কুরআনের বাণী',
        arabic: verse.arabic,
        bangla: verse.bengali,
        reference: `সূরা ${currentSurah.nameBn}: ${toBengaliDigits(verse.numberInSurah)}`,
      });
    },
    [onShareCard, currentSurah.nameBn]
  );

  const handleJumpToAyah = (e: React.FormEvent) => {
    e.preventDefault();
    const num = Number(jumpAyahInput.replace(/[০-৯]/g, (d) => String('০১২৩৪৫৬৭৮৯'.indexOf(d))));
    if (!Number.isFinite(num) || num < 1 || num > currentSurah.totalAyahs) return;
    suppressAutoTrackUntilRef.current = Date.now() + 2500;
    setPendingScrollAyah(Math.floor(num));
    setJumpAyahInput('');
  };

  const handlePrevSurah = () => {
    setPendingAutoPlayTarget(null);
    const wasPlaying = isPlaying;
    if (playingAyahNum !== null || (!wasPlaying && nativeStreamActive)) {
      stopAyahAudio();
    }
    const prevIdx = (currentIndex - 1 + QURAN_SURAHS.length) % QURAN_SURAHS.length;
    shouldAutoPlayRef.current = wasPlaying;
    setSelectedSurahId(QURAN_SURAHS[prevIdx].id);
  };

  const handleNextSurah = (forceAutoPlay = false) => {
    setPendingAutoPlayTarget(null);
    const wasPlaying = isPlaying;
    if (playingAyahNum !== null || (!wasPlaying && nativeStreamActive)) {
      stopAyahAudio();
    }
    const nextIdx = (currentIndex + 1) % QURAN_SURAHS.length;
    shouldAutoPlayRef.current = forceAutoPlay || wasPlaying;
    setSelectedSurahId(QURAN_SURAHS[nextIdx].id);
  };

  const handleSkipSeconds = (delta: number) => {
    const nativePlugin = getNativeQuranPlayerPlugin();
    if (nativePlugin?.seekTo && nativeStreamActive) {
      const target = Math.max(0, Math.min(duration || 0, currentTime + delta));
      setCurrentTime(target);
      void nativePlugin.seekTo({positionSec: target}).catch(() => {});
      return;
    }
    const audio = audioRef.current;
    if (!audio) return;
    const maxDur = Number.isFinite(audio.duration) ? audio.duration : duration;
    const target = Math.max(0, Math.min(maxDur || 0, audio.currentTime + delta));
    audio.currentTime = target;
    setCurrentTime(target);
  };

  const handleReciterChange = (nextId: string) => {
    const wasPlaying = isPlaying;
    if (playingAyahNum !== null || (!wasPlaying && nativeStreamActive)) {
      stopAyahAudio();
    }
    shouldAutoPlayRef.current = wasPlaying;
    setReciterId(nextId);
    try {
      localStorage.setItem('noor_quran_reciter', nextId);
    } catch {
      // ignore storage errors
    }
  };

  const cyclePlaybackSpeed = () => {
    const idx = PLAYBACK_SPEEDS.indexOf(playbackRate as (typeof PLAYBACK_SPEEDS)[number]);
    const next = PLAYBACK_SPEEDS[(idx + 1) % PLAYBACK_SPEEDS.length];
    setPlaybackRate(next);
  };

  const cycleRepeatMode = () => {
    const next: RepeatMode = repeatMode === 'all' ? 'one' : repeatMode === 'one' ? 'off' : 'all';
    setRepeatMode(next);
    const nativePlugin = getNativeQuranPlayerPlugin();
    if (nativePlugin?.setRepeatMode) {
      void nativePlugin.setRepeatMode({mode: next}).catch(() => {});
    }
  };

  const handleAudioEnded = () => {
    if (repeatMode === 'one' && audioRef.current) {
      audioRef.current.currentTime = 0;
      void startPlayback();
      return;
    }
    if (repeatMode === 'all') {
      handleNextSurah(true);
      return;
    }
    setIsPlaying(false);
    setCurrentTime(duration);
  };

  const toggleBookmark = (surahId: number) => {
    setBookmarks((prev) => {
      const next = prev.includes(surahId) ? prev.filter((id) => id !== surahId) : [...prev, surahId];
      try {
        localStorage.setItem('noor_quran_bookmarks', JSON.stringify(next));
      } catch {
        // ignore storage errors
      }
      return next;
    });
  };

  const handleScrollToSurahTop = useCallback(() => {
    if (playingAyahNum !== null) {
      autoScrollPausedRef.current = true;
      setAutoScrollPaused(true);
    }
    surahReaderTopRef.current?.scrollIntoView({behavior: 'smooth', block: 'start'});
  }, [playingAyahNum]);

  const handleScrollToSurahBottom = useCallback(() => {
    if (playingAyahNum !== null) {
      autoScrollPausedRef.current = true;
      setAutoScrollPaused(true);
    }
    const lastVerse = displayedVerses[displayedVerses.length - 1];
    const needExpand = displayedVerses.length > visibleAyahCountRef.current;
    if (needExpand) {
      setVisibleAyahCount(displayedVerses.length);
    }
    const scrollBottomNow = () => {
      if (lastVerse) {
        const el = document.getElementById(`quran-ayah-${lastVerse.numberInSurah}`);
        if (el) {
          el.scrollIntoView({behavior: 'smooth', block: 'center'});
          return;
        }
      }
      surahVersesEndRef.current?.scrollIntoView({behavior: 'smooth', block: 'end'});
    };
    if (needExpand) {
      window.setTimeout(() => window.requestAnimationFrame(scrollBottomNow), 80);
    } else {
      scrollBottomNow();
    }
  }, [playingAyahNum, displayedVerses]);

  const handleJumpToActiveQuranAudio = useCallback(() => {
    if (playingAyahNum !== null) {
      autoScrollPausedRef.current = false;
      setAutoScrollPaused(false);
      scrollToAyahCard(playingAyahNum);
      flashHighlightedAyah(playingAyahNum);
      return;
    }
    if (isPlaying) {
      audioPlayerContainerRef.current?.scrollIntoView({behavior: 'smooth', block: 'center'});
      return;
    }
    if (
      resumeState?.lastReadSurahId === currentSurah.id &&
      resumeState.lastReadAyah > 0 &&
      resumeState.lastReadAyah <= currentSurah.totalAyahs
    ) {
      scrollToAyahCard(resumeState.lastReadAyah);
      flashHighlightedAyah(resumeState.lastReadAyah);
      return;
    }
    const firstVerse = displayedVerses[0];
    if (firstVerse) {
      scrollToAyahCard(firstVerse.numberInSurah);
    } else {
      audioPlayerContainerRef.current?.scrollIntoView({behavior: 'smooth', block: 'center'});
    }
  }, [
    playingAyahNum,
    isPlaying,
    resumeState,
    currentSurah.id,
    currentSurah.totalAyahs,
    displayedVerses,
    scrollToAyahCard,
    flashHighlightedAyah,
  ]);

  const progressPercent = duration > 0 ? Math.min(100, (currentTime / duration) * 100) : 0;
  const resumePct = resumeState
    ? Math.min(100, Math.round((resumeState.lastReadAyah / resumeState.lastReadTotalAyahs) * 100))
    : 0;

  return (
    <div className="space-y-5">
      {/* Sub-navigation Tabs */}
      <div className="rounded-2xl border border-stone-200/90 dark:border-emerald-950/70 bg-white dark:bg-[#121C19] p-2 flex flex-wrap gap-2">
        {(
          [
            {id: 'reader', label: 'তিলাওয়াত ও অডিও (১১৪ সূরা)', icon: <BookOpen className="w-4 h-4" />},
            {id: 'khatam', label: 'খতম প্ল্যানার', icon: <CalendarRange className="w-4 h-4" />},
            {id: 'hifz', label: 'হিফজ ট্র্যাকার', icon: <BookCheck className="w-4 h-4" />},
          ] as const
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setQuranSubTab(tab.id)}
            className={`min-h-[42px] flex-1 sm:flex-none inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xl text-xs sm:text-sm font-medium transition-colors whitespace-nowrap ${
              quranSubTab === tab.id
                ? 'bg-emerald-700 text-white shadow-sm'
                : 'text-stone-700 dark:text-stone-300 hover:bg-stone-100 dark:hover:bg-emerald-950/50'
            }`}
          >
            {tab.icon}
            <span>{tab.label}</span>
          </button>
        ))}
      </div>

      {/* Resume Reading & Audio Banner */}
      {quranSubTab === 'reader' && resumeState && (
        <div className="rounded-2xl border border-emerald-200/90 dark:border-emerald-900/70 bg-emerald-50/70 dark:bg-emerald-950/35 p-4 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-start gap-3 min-w-0">
            <span className="w-10 h-10 rounded-xl bg-emerald-700 text-white flex items-center justify-center shrink-0">
              <History className="w-5 h-5" />
            </span>
            <div className="min-w-0 space-y-1">
              <p className="text-[11px] font-semibold text-emerald-700 dark:text-emerald-400">
                সর্বশেষ তিলাওয়াত থেকে চালিয়ে যান (রিজিউম)
              </p>
              <p className="text-sm sm:text-base font-bold text-stone-900 dark:text-stone-100 truncate">
                সূরা {resumeState.lastReadSurahNameBn} · আয়াত{' '}
                {toBengaliDigits(resumeState.lastReadAyah)} /{' '}
                {toBengaliDigits(resumeState.lastReadTotalAyahs)} ({toBengaliDigits(resumePct)}%)
              </p>
              <div className="w-48 max-w-full h-1.5 rounded-full bg-emerald-200/80 dark:bg-emerald-950 overflow-hidden">
                <div
                  className="h-full rounded-full bg-emerald-700 dark:bg-emerald-400"
                  style={{width: `${resumePct}%`}}
                />
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleResumeReading}
              className="min-h-[40px] inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap"
            >
              <span>এখান থেকে পড়ুন</span>
              <ArrowRight className="w-4 h-4" />
            </button>

            {resumeState.lastAudioSurahId && (resumeState.lastAudioTimeSec || 0) > 3 && (
              <button
                type="button"
                onClick={handleResumeAudio}
                className="min-h-[40px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-emerald-600/40 bg-white dark:bg-[#121C19] text-emerald-800 dark:text-emerald-300 hover:bg-emerald-100/70 dark:hover:bg-emerald-900/40 text-xs font-semibold transition-colors whitespace-nowrap"
              >
                <Play className="w-3.5 h-3.5" />
                <span>
                  অডিও ({resumeState.lastAudioSurahNameBn} ·{' '}
                  {formatAudioTimeBn(resumeState.lastAudioTimeSec || 0)})
                </span>
              </button>
            )}
          </div>
        </div>
      )}

      {quranSubTab !== 'reader' && (
        <QuranPlannerPanel
          mode={quranSubTab}
          onOpenSurah={(id) => {
            handleSelectSurah(id);
            setQuranSubTab('reader');
          }}
        />
      )}

      <div
        className={`grid grid-cols-1 lg:grid-cols-12 gap-6 items-start ${
          quranSubTab === 'reader' ? '' : 'hidden'
        }`}
      >
        {/* Left: All 114 Surahs List */}
        <aside className="lg:col-span-4 rounded-2xl border border-stone-200/90 dark:border-emerald-950/70 bg-white dark:bg-[#121C19] overflow-hidden">
          <div className="p-4 border-b border-stone-100 dark:border-emerald-950/60 space-y-3">
            <div className="flex items-center justify-between">
              <h1 className="text-lg font-bold text-stone-900 dark:text-stone-100">
                কুরআন তিলাওয়াত
              </h1>
              <span className="text-xs text-stone-500 dark:text-stone-400 tabular-nums">
                {toBengaliDigits(QURAN_SURAHS.length)}টি সূরা
              </span>
            </div>

            <div className="relative">
              <Search className="w-4 h-4 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="সূরার নাম, অর্থ বা নম্বর খুঁজুন..."
                className="w-full min-h-[42px] pl-9 pr-8 rounded-xl border border-stone-200 dark:border-emerald-900/70 bg-stone-50 dark:bg-[#0F1815] text-sm text-stone-900 dark:text-stone-100 placeholder:text-stone-400 focus:outline-none focus:ring-2 focus:ring-emerald-600"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  aria-label="সার্চ মুছুন"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-stone-400 hover:text-stone-600"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>

            {/* Filter Pills */}
            <div className="flex items-center gap-1.5 flex-wrap">
              {(
                [
                  {id: 'all', label: `সব (${toBengaliDigits(QURAN_SURAHS.length)})`},
                  {id: 'makki', label: 'মাক্কী'},
                  {id: 'madani', label: 'মাদানী'},
                  {id: 'bookmarked', label: `বুকমার্ক (${toBengaliDigits(bookmarks.length)})`},
                ] as const
              ).map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setSurahFilter(f.id)}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-medium border transition-colors ${
                    surahFilter === f.id
                      ? 'bg-emerald-700 border-emerald-700 text-white'
                      : 'bg-stone-50 dark:bg-[#0F1815] border-stone-200 dark:border-emerald-900/70 text-stone-600 dark:text-stone-300'
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>
          </div>

          <div className="max-h-[460px] lg:max-h-[640px] overflow-y-auto divide-y divide-stone-100 dark:divide-emerald-950/50">
            {filteredSurahs.length === 0 ? (
              <div className="p-6 text-center text-xs text-stone-500 dark:text-stone-400">
                কোনো সূরা পাওয়া যায়নি। ফিল্টার বা সার্চ পরিবর্তন করে দেখুন।
              </div>
            ) : (
              filteredSurahs.map((surah) => {
                const active = surah.id === currentSurah.id;
                const isBookmarked = bookmarks.includes(surah.id);
                const isCurrentlyStreaming = active && isPlaying;
                return (
                  <button
                    key={surah.id}
                    type="button"
                    onClick={() => handleSelectSurah(surah.id)}
                    className={`w-full min-h-[60px] flex items-center justify-between gap-3 px-4 py-3 text-left transition-colors ${
                      active
                        ? 'bg-emerald-50 dark:bg-emerald-950/60'
                        : 'hover:bg-stone-50 dark:hover:bg-emerald-950/30'
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span
                        className={`w-9 h-9 rounded-xl flex items-center justify-center text-xs font-bold tabular-nums shrink-0 ${
                          active
                            ? 'bg-emerald-700 text-white'
                            : 'bg-stone-100 dark:bg-[#0F1815] text-stone-700 dark:text-stone-300'
                        }`}
                      >
                        {isCurrentlyStreaming ? (
                          <Volume2 className="w-4 h-4" />
                        ) : (
                          toBengaliDigits(surah.id)
                        )}
                      </span>
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-stone-900 dark:text-stone-100 truncate">
                          {surah.nameBn}
                        </p>
                        <p className="text-xs text-stone-500 dark:text-stone-400 truncate">
                          {surah.meaningBn} · {surah.revelationType} ·{' '}
                          {toBengaliDigits(surah.totalAyahs)} আয়াত
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      {isBookmarked && (
                        <Bookmark className="w-3.5 h-3.5 text-amber-500 fill-amber-500" />
                      )}
                      <span className="font-arabic text-base text-emerald-800 dark:text-emerald-300">
                        {surah.nameAr}
                      </span>
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </aside>

        {/* Right: Surah Header, Streaming Audio Player & Verses */}
        <section
          ref={surahReaderTopRef}
          className="lg:col-span-8 space-y-4 scroll-mt-16 lg:scroll-mt-20"
        >
          <div className="rounded-2xl border border-stone-200/90 dark:border-emerald-950/70 bg-white dark:bg-[#121C19] p-5 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <div className="flex items-center gap-2 text-xs text-stone-500 dark:text-stone-400">
                  <span>সূরা {toBengaliDigits(currentSurah.id)}</span>
                  <span aria-hidden="true">·</span>
                  <span>{currentSurah.revelationType}</span>
                  <span aria-hidden="true">·</span>
                  <span>{toBengaliDigits(currentSurah.totalAyahs)} আয়াত</span>
                  <span aria-hidden="true">·</span>
                  <span>অর্থ: {currentSurah.meaningBn}</span>
                </div>
                <h2 className="text-2xl font-bold text-stone-900 dark:text-stone-100 mt-1">
                  {currentSurah.nameBn}{' '}
                  <span className="font-arabic text-2xl font-normal text-emerald-700 dark:text-emerald-400 mr-2">
                    ({currentSurah.nameAr})
                  </span>
                </h2>
                {currentSurah.featuredNote && (
                  <p className="text-xs sm:text-sm text-emerald-700 dark:text-emerald-400 mt-1">
                    {currentSurah.featuredNote}
                  </p>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <div
                  role="group"
                  aria-label="পড়ার ধরন নির্বাচন"
                  className="inline-flex rounded-xl bg-stone-100 dark:bg-[#0F1815] p-1 border border-stone-200 dark:border-emerald-900/70"
                >
                  <button
                    type="button"
                    onClick={() =>
                      updateMushafPrefs((prev) => ({...prev, readingMode: 'cards'}))
                    }
                    className={`min-h-[34px] inline-flex items-center gap-1.5 px-2.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                      mushafPrefs.readingMode === 'cards'
                        ? 'bg-emerald-700 text-white shadow-sm'
                        : 'text-stone-700 dark:text-stone-300'
                    }`}
                  >
                    <LayoutList className="w-3.5 h-3.5" />
                    <span>কার্ড</span>
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      updateMushafPrefs((prev) => ({...prev, readingMode: 'mushaf'}))
                    }
                    className={`min-h-[34px] inline-flex items-center gap-1.5 px-2.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                      mushafPrefs.readingMode === 'mushaf'
                        ? 'bg-amber-700 text-white shadow-sm'
                        : 'text-stone-700 dark:text-stone-300'
                    }`}
                  >
                    <BookOpenText className="w-3.5 h-3.5" />
                    <span>মুসহাফ মোড</span>
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    const next = !tajweedEnabled;
                    setTajweedEnabled(next);
                    saveQuranTajweedEnabled(next);
                  }}
                  className={`min-h-[40px] px-3 rounded-xl text-xs font-medium border transition-colors whitespace-nowrap ${
                    tajweedEnabled
                      ? 'bg-emerald-50 dark:bg-emerald-950/60 border-emerald-400 dark:border-emerald-700 text-emerald-800 dark:text-emerald-200'
                      : 'border-stone-200 dark:border-emerald-900/70 text-stone-700 dark:text-stone-300 hover:bg-stone-50 dark:hover:bg-emerald-950/40'
                  }`}
                >
                  তাজবিদ রঙ: {tajweedEnabled ? 'চালু' : 'বন্ধ'}
                </button>

                <button
                  type="button"
                  onClick={() => setShowTransliteration(!showTransliteration)}
                  className="min-h-[40px] px-3 rounded-xl text-xs font-medium border border-stone-200 dark:border-emerald-900/70 text-stone-700 dark:text-stone-300 hover:bg-stone-50 dark:hover:bg-emerald-950/40 whitespace-nowrap"
                >
                  উচ্চারণ: {showTransliteration ? 'চালু' : 'বন্ধ'}
                </button>

                <div className="flex items-center gap-1 rounded-xl border border-stone-200 dark:border-emerald-900/70 px-2 min-h-[40px] text-xs text-stone-600 dark:text-stone-300">
                  <span>ফন্ট</span>
                  <button
                    type="button"
                    onClick={() => setFontSize((f) => Math.max(20, f - 2))}
                    className="w-7 h-7 rounded-lg hover:bg-stone-100 dark:hover:bg-emerald-950/60 font-bold"
                    aria-label="আরবি ফন্ট ছোট করুন"
                  >
                    -
                  </button>
                  <button
                    type="button"
                    onClick={() => setFontSize((f) => Math.min(38, f + 2))}
                    className="w-7 h-7 rounded-lg hover:bg-stone-100 dark:hover:bg-emerald-950/60 font-bold"
                    aria-label="আরবি ফন্ট বড় করুন"
                  >
                    +
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => setHifzRecallPanelOpen((prev) => !prev)}
                  className={`min-h-[40px] inline-flex items-center gap-1.5 px-3 rounded-xl border text-xs font-medium transition-colors whitespace-nowrap ${
                    hifzRecallMode !== 'off' || hifzRecallPanelOpen
                      ? 'bg-emerald-700 border-emerald-700 text-white'
                      : 'border-stone-200 dark:border-emerald-900/70 text-stone-700 dark:text-stone-300 hover:bg-stone-50 dark:hover:bg-emerald-950/40'
                  }`}
                >
                  {hifzRecallMode !== 'off' ? (
                    <EyeOff className="w-4 h-4" />
                  ) : (
                    <Eye className="w-4 h-4" />
                  )}
                  <span>মুখস্থ যাচাই</span>
                </button>

                <button
                  type="button"
                  onClick={() => toggleBookmark(currentSurah.id)}
                  className={`min-h-[40px] inline-flex items-center gap-1.5 px-3 rounded-xl border text-xs font-medium transition-colors whitespace-nowrap ${
                    bookmarks.includes(currentSurah.id)
                      ? 'bg-amber-50 dark:bg-amber-950/40 border-amber-300 dark:border-amber-800 text-amber-800 dark:text-amber-200'
                      : 'border-stone-200 dark:border-emerald-900/70 text-stone-600 dark:text-stone-300'
                  }`}
                >
                  <Bookmark
                    className={`w-4 h-4 ${
                      bookmarks.includes(currentSurah.id) ? 'fill-amber-500 text-amber-500' : ''
                    }`}
                  />
                  <span>{bookmarks.includes(currentSurah.id) ? 'সংরক্ষিত' : 'বুকমার্ক'}</span>
                </button>
              </div>
            </div>

            {/* Hifz Hide/Reveal Revision Mode Controls (Collapsible, Default Off) */}
            {(hifzRecallPanelOpen || hifzRecallMode !== 'off') && (
              <div className="rounded-xl border border-emerald-200/90 dark:border-emerald-900/70 bg-emerald-50/55 dark:bg-[#0F1815] p-3.5 space-y-2.5 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="font-bold text-emerald-900 dark:text-emerald-200">
                      হিফজ ও অর্থ-ঢাকা রিভিশন মোড
                    </p>
                    <p className="text-[11px] text-stone-600 dark:text-stone-400">
                      নিজেকে পরীক্ষা করতে আরবি বা অর্থ ঢেকে পড়ুন; ট্যাপ করলেই মিলিয়ে দেখতে পারবেন
                    </p>
                  </div>
                  <span className="text-[11px] font-bold text-emerald-800 dark:text-emerald-300 tabular-nums">
                    এই সূরায় মুখস্থ:{' '}
                    {toBengaliDigits(
                      Object.keys(memorizedAyahs).filter((k) =>
                        k.startsWith(`${currentSurah.id}:`)
                      ).length
                    )}{' '}
                    / {toBengaliDigits(currentSurah.totalAyahs)}
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                  {(
                    [
                      {id: 'off', label: 'স্বাভাবিক (বন্ধ)'},
                      {id: 'hide-arabic', label: 'আরবি ঢাকুন'},
                      {id: 'hide-meaning', label: 'অর্থ ঢাকুন'},
                      {id: 'hide-both', label: 'সব ঢাকুন'},
                    ] as const
                  ).map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setHifzRecallMode(opt.id)}
                      className={`min-h-[34px] px-3 rounded-lg border text-xs font-semibold transition-colors ${
                        hifzRecallMode === opt.id
                          ? 'bg-emerald-700 border-emerald-700 text-white'
                          : 'bg-white dark:bg-[#121C19] border-stone-200 dark:border-emerald-900/70 text-stone-700 dark:text-stone-200'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}

                  {hifzRecallMode !== 'off' && (
                    <>
                      <button
                        type="button"
                        onClick={() => setHifzFirstWordHint((v) => !v)}
                        className={`min-h-[34px] px-3 rounded-lg border text-xs font-medium transition-colors ${
                          hifzFirstWordHint
                            ? 'bg-amber-100 dark:bg-amber-950/60 border-amber-300 dark:border-amber-800 text-amber-900 dark:text-amber-200'
                            : 'bg-white dark:bg-[#121C19] border-stone-200 dark:border-emerald-900/70 text-stone-600 dark:text-stone-300'
                        }`}
                      >
                        প্রথম শব্দ ইঙ্গিত: {hifzFirstWordHint ? 'চালু' : 'বন্ধ'}
                      </button>

                      <button
                        type="button"
                        onClick={() => setRevealedAyahs({})}
                        className="min-h-[34px] px-3 rounded-lg border border-stone-200 dark:border-emerald-900/70 bg-white dark:bg-[#121C19] text-stone-700 dark:text-stone-200 text-xs font-medium"
                      >
                        আবার সব ঢাকুন
                      </button>
                    </>
                  )}
                </div>
              </div>
            )}

            {/* Mushaf / Book Mode Typography & Theme Bar */}
            {mushafPrefs.readingMode === 'mushaf' && (
              <div className="rounded-xl border border-amber-200/80 dark:border-amber-900/60 bg-amber-50/55 dark:bg-[#0F1815] px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2.5 text-xs">
                <div className="flex flex-wrap items-center gap-2">
                  <label className="inline-flex items-center gap-1.5 text-stone-700 dark:text-stone-300">
                    <span className="font-medium">আরবি ফন্ট:</span>
                    <select
                      value={mushafPrefs.arabicFont}
                      onChange={(e) =>
                        updateMushafPrefs((prev) => ({
                          ...prev,
                          arabicFont: e.target.value as MushafArabicFont,
                        }))
                      }
                      className="min-h-[34px] px-2 rounded-lg border border-amber-200 dark:border-emerald-900/70 bg-white dark:bg-[#121C19] text-xs font-medium text-stone-800 dark:text-stone-200"
                    >
                      <option value="amiri">আমিরি (নাসখ)</option>
                      <option value="scheherazade">শাহেরাজাদে (মাদানী)</option>
                      <option value="naskh">নোটো নাসখ</option>
                    </select>
                  </label>

                  <button
                    type="button"
                    onClick={() =>
                      updateMushafPrefs((prev) => ({
                        ...prev,
                        mushafTheme: prev.mushafTheme === 'parchment' ? 'clean' : 'parchment',
                      }))
                    }
                    className="min-h-[34px] px-2.5 rounded-lg border border-amber-200 dark:border-emerald-900/70 bg-white dark:bg-[#121C19] text-stone-700 dark:text-stone-200 font-medium whitespace-nowrap"
                  >
                    পৃষ্ঠা: {mushafPrefs.mushafTheme === 'parchment' ? 'পার্সমেন্ট' : 'সাধারণ'}
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() =>
                    updateMushafPrefs((prev) => ({
                      ...prev,
                      mushafShowMeaning: !prev.mushafShowMeaning,
                    }))
                  }
                  className={`min-h-[34px] px-3 rounded-lg border font-semibold transition-colors whitespace-nowrap ${
                    mushafPrefs.mushafShowMeaning
                      ? 'bg-emerald-700 border-emerald-700 text-white'
                      : 'border-amber-300 dark:border-amber-800 bg-white dark:bg-[#121C19] text-amber-900 dark:text-amber-200'
                  }`}
                >
                  {mushafPrefs.mushafShowMeaning
                    ? 'বুক মোড (আরবি + বাংলা)'
                    : 'শুধু আরবি মুসহাফ'}
                </button>
              </div>
            )}

            {/* Quick Jump to Ayah for long Surahs */}
            {currentSurah.totalAyahs > 15 && (
              <form
                onSubmit={handleJumpToAyah}
                className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-stone-100 dark:border-emerald-950/60 text-xs"
              >
                <span className="text-stone-500 dark:text-stone-400">
                  মোট {toBengaliDigits(currentSurah.totalAyahs)} আয়াত · সরাসরি যেকোনো আয়াতে যান:
                </span>
                <div className="flex items-center gap-1.5">
                  <input
                    type="text"
                    inputMode="numeric"
                    value={jumpAyahInput}
                    onChange={(e) => setJumpAyahInput(e.target.value)}
                    placeholder={`আয়াত নং (১–${toBengaliDigits(currentSurah.totalAyahs)})`}
                    className="w-36 min-h-[34px] px-2.5 rounded-lg border border-stone-200 dark:border-emerald-900/70 bg-stone-50 dark:bg-[#0F1815] text-xs text-stone-900 dark:text-stone-100"
                  />
                  <button
                    type="submit"
                    className="min-h-[34px] px-3 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white font-semibold"
                  >
                    যান
                  </button>
                </div>
              </form>
            )}

            {/* Built-in Streaming Audio Player */}
            <div
              ref={audioPlayerContainerRef}
              aria-label="কুরআন তিলাওয়াত অডিও প্লেয়ার"
              className="rounded-2xl bg-stone-50 dark:bg-[#0F1815] border border-stone-200/90 dark:border-emerald-950/80 p-4 space-y-3.5 scroll-mt-20"
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-[11px] font-medium text-emerald-700 dark:text-emerald-400">
                    {ayahAudioBuffering || isBuffering
                      ? 'অডিও স্ট্রিম লোড হচ্ছে...'
                      : playingAyahNum !== null
                        ? ayahAudioPhase === 'bangla'
                          ? `আয়াত ${toBengaliDigits(playingAyahNum)} · বাংলা অনুবাদ পড়া হচ্ছে...`
                          : `আয়াত ${toBengaliDigits(playingAyahNum)} · আরবি তিলাওয়াত চলছে`
                        : isPlaying
                          ? 'এখন তিলাওয়াত চলছে · লক-স্ক্রিন প্লেয়ার সক্রিয়'
                          : 'সরাসরি অডিও তিলাওয়াত'}
                  </p>
                  <p className="text-sm font-bold text-stone-900 dark:text-stone-100 truncate mt-0.5">
                    সূরা {currentSurah.nameBn} · {activeReciter.nameBn}
                  </p>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <label htmlFor="quran-reciter-select" className="sr-only">
                    ক্বারী নির্বাচন করুন
                  </label>
                  <select
                    id="quran-reciter-select"
                    value={reciterId}
                    onChange={(e) => handleReciterChange(e.target.value)}
                    className="min-h-[38px] max-w-full rounded-xl border border-stone-200 dark:border-emerald-900/70 bg-white dark:bg-[#121C19] px-3 text-xs font-medium text-stone-800 dark:text-stone-200 focus:outline-none focus:ring-2 focus:ring-emerald-600"
                  >
                    {RECITERS.map((r) => (
                      <option key={r.id} value={r.id}>
                        ক্বারী: {r.nameBn}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Audio Translation Mode Toggle: Only Arabic vs Arabic + Bengali Voice */}
              <div className="rounded-xl border border-emerald-200/70 dark:border-emerald-900/60 bg-white dark:bg-[#121C19] p-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-stone-800 dark:text-stone-200">
                    অডিও শোনার ধরন (আরবি / বাংলা অনুবাদ)
                  </p>
                  <p className="text-[11px] text-stone-500 dark:text-stone-400">
                    {audioLanguageMode === 'arabic_and_bangla'
                      ? 'প্রতি আয়াতের আরবির পর বাংলা অনুবাদ শোনাবে ও নোটিফিকেশন বারে চলবে'
                      : 'শুধুমাত্র আরবি তিলাওয়াত চলবে (বাংলা অনুবাদ পড়া হবে না)'}
                  </p>
                </div>
                <div
                  role="group"
                  aria-label="অডিও ভাষা নির্বাচন"
                  className="inline-flex rounded-xl bg-stone-100 dark:bg-[#0B1210] p-1 gap-1 shrink-0"
                >
                  <button
                    type="button"
                    onClick={() => handleAudioLanguageModeChange('arabic_only')}
                    className={`min-h-[36px] px-3 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                      audioLanguageMode === 'arabic_only'
                        ? 'bg-emerald-700 text-white shadow-sm'
                        : 'text-stone-700 dark:text-stone-300 hover:bg-stone-200/60 dark:hover:bg-emerald-950/50'
                    }`}
                  >
                    শুধু আরবি
                  </button>
                  <button
                    type="button"
                    onClick={() => handleAudioLanguageModeChange('arabic_and_bangla')}
                    className={`min-h-[36px] px-3 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                      audioLanguageMode === 'arabic_and_bangla'
                        ? 'bg-emerald-700 text-white shadow-sm'
                        : 'text-stone-700 dark:text-stone-300 hover:bg-stone-200/60 dark:hover:bg-emerald-950/50'
                    }`}
                  >
                    আরবি + বাংলা অনুবাদ
                  </button>
                </div>
              </div>

              {/* Interactive Seek Bar & Elapsed/Total Time */}
              <div className="space-y-1.5">
                <div className="relative h-6 flex items-center">
                  <div className="w-full h-2 rounded-full bg-stone-200 dark:bg-emerald-950 overflow-hidden pointer-events-none">
                    <div
                      className="h-full bg-emerald-200/80 dark:bg-emerald-900/70 transition-all duration-300"
                      style={{width: `${bufferedPercent}%`}}
                    />
                  </div>
                  <div
                    className="absolute left-0 h-2 rounded-full bg-emerald-600 dark:bg-emerald-400 pointer-events-none transition-all duration-75"
                    style={{width: `${progressPercent}%`}}
                  />
                  <input
                    type="range"
                    min={0}
                    max={duration > 0 ? duration : 100}
                    step={0.1}
                    value={duration > 0 ? Math.min(currentTime, duration) : 0}
                    disabled={duration <= 0}
                    onMouseDown={() => {
                      isSeekingRef.current = true;
                    }}
                    onMouseUp={() => {
                      isSeekingRef.current = false;
                    }}
                    onTouchStart={() => {
                      isSeekingRef.current = true;
                    }}
                    onTouchEnd={() => {
                      isSeekingRef.current = false;
                    }}
                    onChange={(e) => {
                      const nextVal = Number(e.target.value);
                      setCurrentTime(nextVal);
                      const nativePlugin = getNativeQuranPlayerPlugin();
                      if (nativePlugin?.seekTo && nativeStreamActive) {
                        void nativePlugin.seekTo({positionSec: nextVal}).catch(() => {});
                      } else if (audioRef.current && duration > 0) {
                        audioRef.current.currentTime = nextVal;
                      }
                    }}
                    aria-label="তিলাওয়াতের সময় পরিবর্তন করুন"
                    className="absolute inset-0 w-full h-full opacity-0 cursor-pointer disabled:cursor-not-allowed"
                  />
                </div>

                <div className="flex items-center justify-between text-xs text-stone-500 dark:text-stone-400 font-mono-nums tabular-nums">
                  <span>{formatAudioTimeBn(currentTime)}</span>
                  <span>{duration > 0 ? formatAudioTimeBn(duration) : '--:--'}</span>
                </div>
              </div>

              {/* Transport, Speed, Repeat & Volume Controls */}
              <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                <div className="flex items-center gap-1.5 sm:gap-2">
                  <button
                    type="button"
                    onClick={handlePrevSurah}
                    className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl border border-stone-200 dark:border-emerald-900/70 bg-white dark:bg-[#121C19] text-stone-700 dark:text-stone-200 hover:bg-stone-100 dark:hover:bg-emerald-950/60 transition-colors"
                    aria-label="পূর্ববর্তী সূরা"
                    title="পূর্ববর্তী সূরা"
                  >
                    <SkipBack className="w-4 h-4" />
                  </button>

                  <button
                    type="button"
                    onClick={() => handleSkipSeconds(-10)}
                    disabled={duration <= 0}
                    className="min-h-[40px] px-2.5 flex items-center gap-1 rounded-xl border border-stone-200 dark:border-emerald-900/70 bg-white dark:bg-[#121C19] text-xs font-medium text-stone-700 dark:text-stone-200 hover:bg-stone-100 dark:hover:bg-emerald-950/60 disabled:opacity-45 transition-colors"
                    aria-label="১০ সেকেন্ড পেছনে যান"
                    title="১০ সেকেন্ড পেছনে"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>১০</span>
                  </button>

                  <button
                    type="button"
                    onClick={togglePlay}
                    className="min-h-[46px] min-w-[46px] px-4 rounded-xl bg-emerald-700 hover:bg-emerald-800 dark:bg-emerald-600 dark:hover:bg-emerald-500 text-white inline-flex items-center justify-center gap-2 text-xs sm:text-sm font-semibold transition-colors shadow-sm"
                    aria-label={isPlaying || playingAyahNum !== null ? 'বিরতি দিন' : 'তিলাওয়াত শুনুন'}
                  >
                    {isBuffering || ayahAudioBuffering ? (
                      <Loader2 className="w-5 h-5 animate-spin" />
                    ) : isPlaying || playingAyahNum !== null ? (
                      <Pause className="w-5 h-5" />
                    ) : (
                      <Play className="w-5 h-5 ml-0.5" />
                    )}
                    <span className="hidden sm:inline">
                      {isBuffering || ayahAudioBuffering
                        ? 'লোড হচ্ছে'
                        : isPlaying || playingAyahNum !== null
                          ? 'বিরতি'
                          : 'শুনুন'}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleSkipSeconds(10)}
                    disabled={duration <= 0}
                    className="min-h-[40px] px-2.5 flex items-center gap-1 rounded-xl border border-stone-200 dark:border-emerald-900/70 bg-white dark:bg-[#121C19] text-xs font-medium text-stone-700 dark:text-stone-200 hover:bg-stone-100 dark:hover:bg-emerald-950/60 disabled:opacity-45 transition-colors"
                    aria-label="১০ সেকেন্ড সামনে যান"
                    title="১০ সেকেন্ড সামনে"
                  >
                    <span>১০</span>
                    <RotateCw className="w-3.5 h-3.5" />
                  </button>

                  <button
                    type="button"
                    onClick={() => handleNextSurah(false)}
                    className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl border border-stone-200 dark:border-emerald-900/70 bg-white dark:bg-[#121C19] text-stone-700 dark:text-stone-200 hover:bg-stone-100 dark:hover:bg-emerald-950/60 transition-colors"
                    aria-label="পরবর্তী সূরা"
                    title="পরবর্তী সূরা"
                  >
                    <SkipForward className="w-4 h-4" />
                  </button>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={cyclePlaybackSpeed}
                    className="min-h-[38px] px-2.5 rounded-xl border border-stone-200 dark:border-emerald-900/70 bg-white dark:bg-[#121C19] text-xs font-semibold text-stone-700 dark:text-stone-200 hover:bg-stone-100 dark:hover:bg-emerald-950/60 tabular-nums whitespace-nowrap"
                    aria-label="প্লেব্যাক গতি পরিবর্তন করুন"
                    title="গতি পরিবর্তন"
                  >
                    {toBengaliDigits(playbackRate)}x
                  </button>

                  <button
                    type="button"
                    onClick={cycleRepeatMode}
                    className={`min-h-[38px] inline-flex items-center gap-1 px-2.5 rounded-xl border text-xs font-medium transition-colors whitespace-nowrap ${
                      repeatMode !== 'off'
                        ? 'bg-emerald-50 dark:bg-emerald-950/60 border-emerald-300 dark:border-emerald-800 text-emerald-800 dark:text-emerald-300'
                        : 'border-stone-200 dark:border-emerald-900/70 bg-white dark:bg-[#121C19] text-stone-600 dark:text-stone-300'
                    }`}
                    aria-label="পুনরাবৃত্তি মোড পরিবর্তন করুন"
                    title="পুনরাবৃত্তি মোড"
                  >
                    {repeatMode === 'one' ? (
                      <Repeat1 className="w-3.5 h-3.5" />
                    ) : (
                      <Repeat className="w-3.5 h-3.5" />
                    )}
                    <span className="hidden md:inline">
                      {repeatMode === 'one'
                        ? 'একই সূরা'
                        : repeatMode === 'all'
                          ? 'ধারাবাহিক'
                          : 'স্বাভাবিক'}
                    </span>
                  </button>

                  <div className="flex items-center gap-1.5 pl-1 border-l border-stone-200 dark:border-emerald-950/70">
                    <button
                      type="button"
                      onClick={() => setIsMuted((m) => !m)}
                      className="min-h-[38px] min-w-[38px] flex items-center justify-center rounded-xl text-stone-600 dark:text-stone-300 hover:bg-stone-200/70 dark:hover:bg-emerald-950/60"
                      aria-label={isMuted ? 'শব্দ চালু করুন' : 'শব্দ বন্ধ করুন'}
                    >
                      {isMuted || volume === 0 ? (
                        <VolumeX className="w-4 h-4" />
                      ) : (
                        <Volume2 className="w-4 h-4" />
                      )}
                    </button>
                    <input
                      type="range"
                      min={0}
                      max={1}
                      step={0.05}
                      value={isMuted ? 0 : volume}
                      onChange={(e) => {
                        const nextVol = Number(e.target.value);
                        setVolume(nextVol);
                        if (nextVol > 0 && isMuted) setIsMuted(false);
                      }}
                      aria-label="ভলিউম নিয়ন্ত্রণ"
                      className="hidden sm:block w-16 accent-emerald-700 cursor-pointer"
                    />
                  </div>
                </div>
              </div>

              {/* Active Ayah-by-Ayah Status, Auto-Play & Keep Screen On Toggles */}
              <div className="flex flex-wrap items-center justify-between gap-2.5 pt-2 border-t border-stone-200/70 dark:border-emerald-950/70 text-xs">
                <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
                  <label className="inline-flex items-center gap-2 text-stone-700 dark:text-stone-300 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={autoPlayNextAyah}
                      onChange={(e) => {
                        const checked = e.target.checked;
                        setAutoPlayNextAyah(checked);
                        const nativePlugin = getNativeQuranPlayerPlugin();
                        if (nativePlugin?.setAutoAdvance) {
                          void nativePlugin.setAutoAdvance({enabled: checked}).catch(() => {});
                        }
                      }}
                      className="w-4 h-4 accent-emerald-700"
                    />
                    <span>আয়াত ভিত্তিক অডিও ধারাবাহিকভাবে চালান</span>
                  </label>

                  <label className="inline-flex items-center gap-2 text-stone-700 dark:text-stone-300 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={keepScreenOn}
                      onChange={(e) => {
                        const checked = e.target.checked;
                        setKeepScreenOn(checked);
                        saveQuranKeepScreenOn(checked);
                      }}
                      className="w-4 h-4 accent-emerald-700"
                    />
                    <span>
                      অডিও চলার সময় স্ক্রিন চালু রাখুন
                      {shouldKeepScreenAwake ? ' (সক্রিয়)' : ''}
                    </span>
                  </label>
                </div>

                {playingAyahNum !== null && (
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-semibold text-emerald-700 dark:text-emerald-300 tabular-nums">
                      {hifzLoopEnabled ? 'মুখস্থ লুপ: ' : 'চলছে: '}আয়াত {toBengaliDigits(playingAyahNum)}
                      {hifzLoopEnabled
                        ? ` (${toBengaliDigits(hifzAyahRepIndex)}/${
                            hifzAyahRepeat === 0 ? '∞' : toBengaliDigits(hifzAyahRepeat)
                          } বার · চক্র ${toBengaliDigits(hifzRangeCycleIndex)}/${
                            hifzRangeRepeat === 0 ? '∞' : toBengaliDigits(hifzRangeRepeat)
                          })`
                        : ''}
                      {ayahAudioPhase === 'bangla' ? ' · বাংলা অনুবাদ' : ''}
                    </span>
                    <button
                      type="button"
                      onClick={stopAyahAudio}
                      className="min-h-[30px] px-2.5 rounded-lg bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300 text-[11px] font-semibold"
                    >
                      থামান
                    </button>
                  </div>
                )}
              </div>

              {/* Hifz / Memorization Ayah Range Loop Control Panel */}
              <div className="rounded-xl border border-stone-200/90 dark:border-emerald-900/60 bg-white dark:bg-[#121C19] overflow-hidden">
                <div className="px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => setHifzLoopOpen((v) => !v)}
                    className="inline-flex items-center gap-2 text-xs font-semibold text-stone-800 dark:text-stone-200 hover:text-emerald-700 dark:hover:text-emerald-300 transition-colors"
                  >
                    <Repeat className="w-4 h-4 text-emerald-700 dark:text-emerald-400" />
                    <span>
                      হিফজ / মুখস্থ লুপ (আয়াত {toBengaliDigits(normalizedHifzStart)}–
                      {toBengaliDigits(normalizedHifzEnd)})
                    </span>
                    <span className="text-[11px] font-normal text-stone-500 dark:text-stone-400">
                      {hifzLoopOpen ? '▲' : '▼'}
                    </span>
                  </button>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        const next = !hifzLoopEnabled;
                        setHifzLoopEnabled(next);
                        hifzLoopEnabledRef.current = next;
                        if (!hifzLoopOpen && next) setHifzLoopOpen(true);
                      }}
                      className={`min-h-[34px] px-3 rounded-lg text-xs font-semibold border transition-colors ${
                        hifzLoopEnabled
                          ? 'bg-emerald-700 border-emerald-700 text-white'
                          : 'bg-stone-50 dark:bg-[#0F1815] border-stone-200 dark:border-emerald-900/70 text-stone-700 dark:text-stone-300'
                      }`}
                    >
                      {hifzLoopEnabled ? 'লুপ চালু আছে' : 'লুপ চালু করুন'}
                    </button>
                  </div>
                </div>

                {hifzLoopOpen && (
                  <div className="px-3.5 pb-3.5 pt-2.5 border-t border-stone-100 dark:border-emerald-950/60 space-y-3 text-xs">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <label className="space-y-1 block">
                        <span className="text-[11px] font-medium text-stone-500 dark:text-stone-400">
                          শুরুর আয়াত
                        </span>
                        <select
                          value={normalizedHifzStart}
                          onChange={(e) => {
                            const val = Number(e.target.value);
                            setHifzLoopStart(val);
                            if (val > hifzLoopEnd) setHifzLoopEnd(val);
                          }}
                          className="w-full min-h-[38px] px-2.5 rounded-lg border border-stone-200 dark:border-emerald-900/70 bg-stone-50 dark:bg-[#0F1815] text-xs font-medium text-stone-800 dark:text-stone-200 tabular-nums"
                        >
                          {ayahNumbersList.map((n) => (
                            <option key={n} value={n}>
                              আয়াত {toBengaliDigits(n)}
                            </option>
                          ))}
                        </select>
                      </label>

                      <label className="space-y-1 block">
                        <span className="text-[11px] font-medium text-stone-500 dark:text-stone-400">
                          শেষ আয়াত
                        </span>
                        <select
                          value={normalizedHifzEnd}
                          onChange={(e) => {
                            const val = Number(e.target.value);
                            setHifzLoopEnd(val);
                            if (val < hifzLoopStart) setHifzLoopStart(val);
                          }}
                          className="w-full min-h-[38px] px-2.5 rounded-lg border border-stone-200 dark:border-emerald-900/70 bg-stone-50 dark:bg-[#0F1815] text-xs font-medium text-stone-800 dark:text-stone-200 tabular-nums"
                        >
                          {ayahNumbersList
                            .filter((n) => n >= normalizedHifzStart)
                            .map((n) => (
                              <option key={n} value={n}>
                                আয়াত {toBengaliDigits(n)}
                              </option>
                            ))}
                        </select>
                      </label>
                    </div>

                    <div className="space-y-1.5">
                      <span className="text-[11px] font-medium text-stone-500 dark:text-stone-400 block">
                        প্রতিটি আয়াত কতবার পুনরাবৃত্তি হবে
                      </span>
                      <div className="flex flex-wrap gap-1.5">
                        {([1, 2, 3, 5, 7, 10, 0] as const).map((cnt) => (
                          <button
                            key={cnt}
                            type="button"
                            onClick={() => setHifzAyahRepeat(cnt)}
                            className={`min-h-[34px] px-2.5 rounded-lg border text-xs font-medium tabular-nums transition-colors ${
                              hifzAyahRepeat === cnt
                                ? 'bg-emerald-700 border-emerald-700 text-white'
                                : 'bg-stone-50 dark:bg-[#0F1815] border-stone-200 dark:border-emerald-900/70 text-stone-700 dark:text-stone-300'
                            }`}
                          >
                            {cnt === 0 ? 'অসীম (∞)' : `${toBengaliDigits(cnt)} বার`}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <span className="text-[11px] font-medium text-stone-500 dark:text-stone-400 block">
                        নির্বাচিত সম্পূর্ণ অংশ ({toBengaliDigits(normalizedHifzStart)}–
                        {toBengaliDigits(normalizedHifzEnd)}) মোট কত চক্র ঘুরবে
                      </span>
                      <div className="flex flex-wrap gap-1.5">
                        {([1, 3, 5, 0] as const).map((cyc) => (
                          <button
                            key={cyc}
                            type="button"
                            onClick={() => setHifzRangeRepeat(cyc)}
                            className={`min-h-[34px] px-2.5 rounded-lg border text-xs font-medium tabular-nums transition-colors ${
                              hifzRangeRepeat === cyc
                                ? 'bg-emerald-700 border-emerald-700 text-white'
                                : 'bg-stone-50 dark:bg-[#0F1815] border-stone-200 dark:border-emerald-900/70 text-stone-700 dark:text-stone-300'
                            }`}
                          >
                            {cyc === 0 ? 'অসীম (∞)' : `${toBengaliDigits(cyc)} চক্র`}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                      <span className="text-[11px] text-stone-500 dark:text-stone-400">
                        মুখস্থ করার সময় শুধু আরবি রাখলে দ্রুত পুনরাবৃত্তি হয়; লক-স্ক্রিনেও কাজ করবে।
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          if (playingAyahNum !== null && hifzLoopEnabled) {
                            stopAyahAudio();
                            return;
                          }
                          setHifzLoopEnabled(true);
                          hifzLoopEnabledRef.current = true;
                          void playSingleAyah(normalizedHifzStart, true, true, false, true);
                        }}
                        className="min-h-[38px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold transition-colors whitespace-nowrap"
                      >
                        {playingAyahNum !== null && hifzLoopEnabled ? (
                          <>
                            <Pause className="w-3.5 h-3.5" />
                            <span>লুপ থামান</span>
                          </>
                        ) : (
                          <>
                            <Play className="w-3.5 h-3.5" />
                            <span>মুখস্থ লুপ শুরু করুন</span>
                          </>
                        )}
                      </button>
                    </div>
                  </div>
                )}
              </div>

              {ttsNotice && (
                <div className="rounded-xl bg-sky-50 dark:bg-sky-950/35 border border-sky-200 dark:border-sky-900/60 px-3.5 py-2 text-xs text-sky-900 dark:text-sky-200">
                  {ttsNotice}
                </div>
              )}

              {(audioError || ayahAudioError) && (
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-900/60 px-3.5 py-2.5 text-xs text-amber-800 dark:text-amber-200">
                  <span>{ayahAudioError || audioError}</span>
                  <button
                    type="button"
                    onClick={() => {
                      if (ayahAudioError && playingAyahNum !== null) {
                        void playSingleAyah(playingAyahNum, false, true);
                      } else {
                        setAyahAudioError(null);
                        void startPlayback();
                      }
                    }}
                    className="font-semibold underline hover:no-underline"
                  >
                    পুনরায় চেষ্টা করুন
                  </button>
                </div>
              )}

              <audio
                ref={ayahAudioRef}
                preload="none"
                onLoadedMetadata={() => {
                  const a = ayahAudioRef.current;
                  if (a) {
                    a.playbackRate =
                      ayahAudioPhaseRef.current === 'bangla'
                        ? playbackRate === 1
                          ? 0.95
                          : Math.max(0.82, Math.min(1.3, playbackRate * 0.96))
                        : playbackRate;
                  }
                }}
                onWaiting={() => setAyahAudioBuffering(true)}
                onPlaying={() => {
                  setAyahAudioBuffering(false);
                  const a = ayahAudioRef.current;
                  if (a) {
                    a.playbackRate =
                      ayahAudioPhaseRef.current === 'bangla'
                        ? playbackRate === 1
                          ? 0.95
                          : Math.max(0.82, Math.min(1.3, playbackRate * 0.96))
                        : playbackRate;
                  }
                }}
                onEnded={() => {
                  void handleAyahAudioEnded();
                }}
                onError={() => {
                  void handleAyahAudioError();
                }}
              />

              <audio
                ref={audioRef}
                src={streamUrl}
                preload="metadata"
                onLoadedMetadata={() => {
                  const audio = audioRef.current;
                  if (audio && Number.isFinite(audio.duration)) {
                    setDuration(audio.duration);
                    if (pendingSeekTimeRef.current !== null) {
                      audio.currentTime = Math.min(pendingSeekTimeRef.current, audio.duration);
                      setCurrentTime(audio.currentTime);
                      pendingSeekTimeRef.current = null;
                    }
                  }
                }}
                onDurationChange={() => {
                  const audio = audioRef.current;
                  if (audio && Number.isFinite(audio.duration)) {
                    setDuration(audio.duration);
                  }
                }}
                onTimeUpdate={() => {
                  const audio = audioRef.current;
                  if (!audio) return;
                  if (!isSeekingRef.current) {
                    setCurrentTime(audio.currentTime);
                  }
                  if (audio.duration > 0 && audio.buffered.length > 0) {
                    const bufferedEnd = audio.buffered.end(audio.buffered.length - 1);
                    setBufferedPercent(Math.min(100, (bufferedEnd / audio.duration) * 100));
                  }
                  if (audio.currentTime > 3 && Date.now() - lastAudioSaveAtRef.current >= 5000) {
                    lastAudioSaveAtRef.current = Date.now();
                    saveLastAudioPosition({
                      surahId: currentSurah.id,
                      surahNameBn: currentSurah.nameBn,
                      timeSec: audio.currentTime,
                      reciterId,
                    });
                  }
                }}
                onWaiting={() => setIsBuffering(true)}
                onCanPlay={() => setIsBuffering(false)}
                onPlaying={() => {
                  setIsBuffering(false);
                  setIsPlaying(true);
                }}
                onPause={() => setIsPlaying(false)}
                onEnded={handleAudioEnded}
                onError={() => {
                  if (isNativePlayer) return;
                  setIsPlaying(false);
                  setIsBuffering(false);
                  setAudioError(
                    'অডিও ফাইল স্ট্রিম করতে সমস্যা হয়েছে। অনুগ্রহ করে ইন্টারনেট সংযোগ বা অন্য ক্বারী চেষ্টা করুন।'
                  );
                }}
              />
            </div>
          </div>

          {/* Loading or Error Banner for online full Surah */}
          {versesLoading && (
            <div className="rounded-2xl border border-emerald-200 dark:border-emerald-900/60 bg-white dark:bg-[#121C19] p-6 flex items-center justify-center gap-3 text-sm text-emerald-800 dark:text-emerald-300">
              <Loader2 className="w-5 h-5 animate-spin" />
              <span>
                সূরা {currentSurah.nameBn}-এর সম্পূর্ণ {toBengaliDigits(currentSurah.totalAyahs)}টি আয়াত ও বাংলা অনুবাদ লোড হচ্ছে...
              </span>
            </div>
          )}

          {versesError && (
            <div className="rounded-2xl border border-amber-200 dark:border-amber-900/70 bg-amber-50 dark:bg-amber-950/35 p-4 flex flex-wrap items-center justify-between gap-3 text-xs sm:text-sm text-amber-900 dark:text-amber-200">
              <span>
                {versesError}
                {isPartialFallback ? ' (নিচে সংরক্ষিত বিশেষ আয়াতসমূহ দেখানো হচ্ছে)' : ''}
              </span>
              <button
                type="button"
                onClick={() => void loadSurahContent(currentSurah, true)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-amber-700 text-white text-xs font-semibold hover:bg-amber-800"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>পুনরায় লোড করুন</span>
              </button>
            </div>
          )}

          {/* Tajweed Rule Color Legend */}
          {tajweedEnabled && displayedVerses.length > 0 && (
            <div className="rounded-2xl border border-stone-200/90 dark:border-emerald-950/70 bg-white dark:bg-[#121C19] px-4 py-3 space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="font-bold text-stone-800 dark:text-stone-200">
                  তাজবিদ কালার গাইড (সহীহ তিলাওয়াত সহায়িকা)
                </span>
                <span className="text-[11px] text-stone-500 dark:text-stone-400">
                  আরবি হরফের রঙ অনুযায়ী গুন্নাহ, ইখফা, ইদগাম, কলকলাহ ও মাদ্দ চিনুন
                </span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-4 gap-y-1.5 text-xs">
                {TAJWEED_RULE_LEGEND.map((item) => (
                  <div key={item.rule} className="flex items-start gap-2">
                    <span
                      className={`w-2.5 h-2.5 rounded-full shrink-0 mt-1 ${item.swatchClass}`}
                      aria-hidden="true"
                    />
                    <div className="min-w-0 leading-snug">
                      <span className={`font-semibold ${item.textClass}`}>{item.labelBn}</span>
                      <span className="text-stone-500 dark:text-stone-400 text-[11px] ml-1.5">
                        — {item.descBn}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Verses Display: Premium Mushaf Book Mode or Structured Cards */}
          <div className="space-y-3">
            {mushafPrefs.readingMode === 'mushaf' ? (
              <QuranMushafReader
                surah={currentSurah}
                verses={visibleVerses}
                fontSize={fontSize}
                arabicFontClass={arabicFontClass}
                pageTheme={mushafPrefs.mushafTheme}
                showMeaning={mushafPrefs.mushafShowMeaning}
                showTransliteration={showTransliteration}
                tajweedMap={tajweedMap}
                bismillahTajweedSegments={bismillahTajweedSegments}
                resumeAyah={
                  resumeState?.lastReadSurahId === currentSurah.id
                    ? resumeState.lastReadAyah
                    : null
                }
                highlightedAyah={highlightedAyah}
                playingAyahNum={playingAyahNum}
                ayahAudioBuffering={ayahAudioBuffering}
                hifzLoopEnabled={hifzLoopEnabled}
                hifzStart={normalizedHifzStart}
                hifzEnd={normalizedHifzEnd}
                expandedTafsirAyahs={expandedTafsirAyahs}
                tafsirSource={tafsirSource}
                tafsirCache={tafsirCache}
                tafsirLoadingKey={tafsirLoadingKey}
                tafsirErrors={tafsirErrors}
                canShare={Boolean(onShareCard)}
                hifzRecallMode={hifzRecallMode}
                hifzFirstWordHint={hifzFirstWordHint}
                revealedAyahs={revealedAyahs}
                memorizedAyahs={memorizedAyahs}
                onToggleRevealAyah={handleToggleRevealAyah}
                onToggleMemorizedAyah={handleToggleMemorizedAyah}
                onPlayAyah={handlePlayAyahFromCard}
                onToggleTafsir={toggleTafsirForAyah}
                onChangeTafsirSource={handleChangeTafsirSource}
                onReloadTafsir={handleReloadTafsir}
                onMarkStoppingPoint={handleMarkAyahStoppingPoint}
                onShareAyah={handleShareAyah}
              />
            ) : (
              <>
                {currentSurah.id !== 1 && currentSurah.id !== 9 && displayedVerses.length > 0 && (
                  <div className="rounded-2xl border border-stone-200/90 dark:border-emerald-950/70 bg-white dark:bg-[#121C19] py-4 px-5 text-center">
                    <p
                      dir="rtl"
                      className={`${arabicFontClass} text-2xl sm:text-3xl ${
                        bismillahTajweedSegments
                          ? 'text-stone-900 dark:text-stone-100'
                          : 'text-emerald-800 dark:text-emerald-300'
                      }`}
                    >
                      {bismillahTajweedSegments
                        ? bismillahTajweedSegments.map((seg, sIdx) => {
                            const cls = getTajweedRuleClass(seg.rule);
                            return cls ? (
                              <span key={sIdx} className={cls}>
                                {seg.text}
                              </span>
                            ) : (
                              <React.Fragment key={sIdx}>{seg.text}</React.Fragment>
                            );
                          })
                        : 'بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ'}
                    </p>
                  </div>
                )}

                {visibleVerses.map((verse) => {
                  const isResumePoint =
                    resumeState?.lastReadSurahId === currentSurah.id &&
                    resumeState?.lastReadAyah === verse.numberInSurah;
                  const isHighlighted = highlightedAyah === verse.numberInSurah;
                  const isAyahPlaying = playingAyahNum === verse.numberInSurah;
                  const isInHifzRange =
                    hifzLoopEnabled &&
                    verse.numberInSurah >= normalizedHifzStart &&
                    verse.numberInSurah <= normalizedHifzEnd;
                  const tajweedSegments = tajweedMap?.get(verse.numberInSurah);
                  const isTafsirOpen = Boolean(expandedTafsirAyahs[verse.numberInSurah]);
                  const tafsirKey = `${tafsirSource}:${currentSurah.id}:${verse.numberInSurah}`;
                  const tafsirEntry = tafsirCache[tafsirKey];
                  const isTafsirLoading = tafsirLoadingKey === tafsirKey;
                  const tafsirError = tafsirErrors[tafsirKey];

                  return (
                    <QuranAyahCard
                      key={verse.numberInSurah}
                      verse={verse}
                      surahNameBn={currentSurah.nameBn}
                      fontSize={fontSize}
                      arabicFontClass={arabicFontClass}
                      showTransliteration={showTransliteration}
                      tajweedSegments={tajweedSegments}
                      isResumePoint={isResumePoint}
                      isHighlighted={isHighlighted}
                      isAyahPlaying={isAyahPlaying}
                      ayahAudioBuffering={isAyahPlaying ? ayahAudioBuffering : false}
                      isInHifzRange={isInHifzRange}
                      isTafsirOpen={isTafsirOpen}
                      tafsirSource={tafsirSource}
                      tafsirEntry={tafsirEntry}
                      isTafsirLoading={isTafsirLoading}
                      tafsirError={tafsirError}
                      canShare={Boolean(onShareCard)}
                      hifzRecallMode={hifzRecallMode}
                      hifzFirstWordHint={hifzFirstWordHint}
                      isRevealedForRecall={Boolean(revealedAyahs[verse.numberInSurah])}
                      isMemorizedAyah={Boolean(
                        memorizedAyahs[`${currentSurah.id}:${verse.numberInSurah}`]
                      )}
                      onToggleRevealAyah={handleToggleRevealAyah}
                      onToggleMemorizedAyah={handleToggleMemorizedAyah}
                      onPlayAyah={handlePlayAyahFromCard}
                      onToggleTafsir={toggleTafsirForAyah}
                      onChangeTafsirSource={handleChangeTafsirSource}
                      onReloadTafsir={handleReloadTafsir}
                      onMarkStoppingPoint={handleMarkAyahStoppingPoint}
                      onShareAyah={handleShareAyah}
                    />
                  );
                })}
              </>
            )}

            {visibleVerses.length < displayedVerses.length && (
              <div
                ref={loadMoreAyahsRef}
                className="flex flex-col items-center justify-center gap-2 py-4"
              >
                <button
                  type="button"
                  onClick={() =>
                    setVisibleAyahCount((prev) =>
                      Math.min(displayedVerses.length, prev + AYAH_BATCH_SIZE)
                    )
                  }
                  className="min-h-[40px] px-4 py-2 rounded-xl border border-emerald-300 dark:border-emerald-800 bg-emerald-50/70 dark:bg-emerald-950/40 text-xs font-semibold text-emerald-800 dark:text-emerald-200 hover:bg-emerald-100/80 transition-colors"
                >
                  আরও আয়াত দেখুন ({toBengaliDigits(visibleVerses.length)} /{' '}
                  {toBengaliDigits(displayedVerses.length)})
                </button>
              </div>
            )}
            <div ref={surahVersesEndRef} className="h-1 scroll-mb-28" aria-hidden="true" />
          </div>
        </section>
      </div>

      {quranSubTab === 'reader' && displayedVerses.length > 0 && (
        <FloatingScrollAudioControls
          onScrollTop={handleScrollToSurahTop}
          onJumpToActive={handleJumpToActiveQuranAudio}
          onScrollBottom={handleScrollToSurahBottom}
          topLabel="সূরার শুরুতে যান"
          activeLabel={
            playingAyahNum !== null
              ? `চলমান আয়াত ${toBengaliDigits(playingAyahNum)}-এ ফিরুন`
              : isPlaying
                ? 'চলমান অডিও প্লেয়ারে ফিরুন'
                : resumeState?.lastReadSurahId === currentSurah.id && resumeState.lastReadAyah > 0
                  ? `সর্বশেষ পঠিত আয়াত ${toBengaliDigits(resumeState.lastReadAyah)}-এ যান`
                  : 'প্রথম আয়াতে যান'
          }
          bottomLabel="সূরার শেষে যান"
          isAudioActive={playingAyahNum !== null || isPlaying}
          activeBadgeText={playingAyahNum !== null ? toBengaliDigits(playingAyahNum) : null}
          highlightReturn={autoScrollPaused && playingAyahNum !== null}
        />
      )}
    </div>
  );
});
