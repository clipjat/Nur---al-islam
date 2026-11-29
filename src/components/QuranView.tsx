import React, {useCallback, useEffect, useMemo, useRef, useState} from 'react';
import {
  BookCheck,
  Bookmark,
  BookOpen,
  CalendarRange,
  Loader2,
  Pause,
  Play,
  Repeat,
  Repeat1,
  RotateCcw,
  RotateCw,
  Search,
  SkipBack,
  SkipForward,
  Volume2,
  VolumeX,
} from 'lucide-react';
import {QURAN_SURAHS} from '../data/quranData';
import {SurahInfo} from '../types/islamic';
import {toBengaliDigits} from '../utils/bengali';
import {QuranPlannerPanel} from './QuranPlannerPanel';

interface QuranViewProps {
  initialSurahId?: number;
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

export const QuranView: React.FC<QuranViewProps> = ({initialSurahId}) => {
  const [quranSubTab, setQuranSubTab] = useState<'reader' | 'khatam' | 'hifz'>('reader');
  const [selectedSurahId, setSelectedSurahId] = useState<number>(initialSurahId || 1);
  const [searchQuery, setSearchQuery] = useState('');
  const [fontSize, setFontSize] = useState<number>(26);
  const [showTransliteration, setShowTransliteration] = useState(true);
  const [bookmarks, setBookmarks] = useState<number[]>(() => {
    try {
      const saved = localStorage.getItem('noor_quran_bookmarks');
      return saved ? JSON.parse(saved) : [18, 112];
    } catch {
      return [18, 112];
    }
  });

  // Streaming audio player state
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const shouldAutoPlayRef = useRef(false);
  const isSeekingRef = useRef(false);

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

  useEffect(() => {
    if (initialSurahId) {
      setSelectedSurahId(initialSurahId);
    }
  }, [initialSurahId]);

  const currentIndex = useMemo(() => {
    const idx = QURAN_SURAHS.findIndex((s) => s.id === selectedSurahId);
    return idx >= 0 ? idx : 0;
  }, [selectedSurahId]);

  const currentSurah: SurahInfo = QURAN_SURAHS[currentIndex] || QURAN_SURAHS[0];

  const activeReciter = useMemo(
    () => RECITERS.find((r) => r.id === reciterId) || RECITERS[0],
    [reciterId]
  );

  const streamUrl = useMemo(
    () => activeReciter.buildUrl(currentSurah.id, currentSurah.audioUrl),
    [activeReciter, currentSurah.id, currentSurah.audioUrl]
  );

  const filteredSurahs = QURAN_SURAHS.filter(
    (s) =>
      s.nameBn.toLowerCase().includes(searchQuery.toLowerCase()) ||
      s.meaningBn.toLowerCase().includes(searchQuery.toLowerCase()) ||
      toBengaliDigits(s.id).includes(searchQuery) ||
      String(s.id).includes(searchQuery)
  );

  const startPlayback = useCallback(async () => {
    const audio = audioRef.current;
    if (!audio) return;
    setAudioError(null);
    setIsBuffering(true);
    try {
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
  }, []);

  // Reload stream when surah or reciter changes
  useEffect(() => {
    const audio = audioRef.current;
    setCurrentTime(0);
    setDuration(0);
    setBufferedPercent(0);
    setAudioError(null);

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
  }, [streamUrl, startPlayback]);

  // Keep playbackRate, volume, muted synced without reloading audio
  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;
    audio.playbackRate = playbackRate;
  }, [playbackRate]);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;
    audio.volume = volume;
    audio.muted = isMuted;
  }, [volume, isMuted]);

  const togglePlay = async () => {
    const audio = audioRef.current;
    if (!audio) return;
    if (isPlaying) {
      audio.pause();
      setIsPlaying(false);
    } else {
      await startPlayback();
    }
  };

  const handleSelectSurah = (surahId: number) => {
    if (surahId === currentSurah.id) return;
    shouldAutoPlayRef.current = isPlaying;
    setSelectedSurahId(surahId);
  };

  const handlePrevSurah = () => {
    const prevIdx = (currentIndex - 1 + QURAN_SURAHS.length) % QURAN_SURAHS.length;
    shouldAutoPlayRef.current = isPlaying;
    setSelectedSurahId(QURAN_SURAHS[prevIdx].id);
  };

  const handleNextSurah = (forceAutoPlay = false) => {
    const nextIdx = (currentIndex + 1) % QURAN_SURAHS.length;
    shouldAutoPlayRef.current = forceAutoPlay || isPlaying;
    setSelectedSurahId(QURAN_SURAHS[nextIdx].id);
  };

  const handleSkipSeconds = (delta: number) => {
    const audio = audioRef.current;
    if (!audio) return;
    const maxDur = Number.isFinite(audio.duration) ? audio.duration : duration;
    const target = Math.max(0, Math.min(maxDur || 0, audio.currentTime + delta));
    audio.currentTime = target;
    setCurrentTime(target);
  };

  const handleReciterChange = (nextId: string) => {
    shouldAutoPlayRef.current = isPlaying;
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
    setRepeatMode((prev) => (prev === 'all' ? 'one' : prev === 'one' ? 'off' : 'all'));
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

  const progressPercent = duration > 0 ? Math.min(100, (currentTime / duration) * 100) : 0;

  return (
    <div className="space-y-5">
      <div className="rounded-2xl border border-stone-200/90 dark:border-emerald-950/70 bg-white dark:bg-[#121C19] p-2 flex flex-wrap gap-2">
        {(
          [
            {id: 'reader', label: 'তিলাওয়াত ও অডিও', icon: <BookOpen className="w-4 h-4" />},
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
        {/* Left: Surah List */}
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
              placeholder="সূরার নাম বা নম্বর খুঁজুন..."
              className="w-full min-h-[42px] pl-9 pr-3 rounded-xl border border-stone-200 dark:border-emerald-900/70 bg-stone-50 dark:bg-[#0F1815] text-sm text-stone-900 dark:text-stone-100 placeholder:text-stone-400 focus:outline-none focus:ring-2 focus:ring-emerald-600"
            />
          </div>
        </div>

        <div className="max-h-[460px] lg:max-h-[640px] overflow-y-auto divide-y divide-stone-100 dark:divide-emerald-950/50">
          {filteredSurahs.map((surah) => {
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
                      {surah.revelationType} · {toBengaliDigits(surah.totalAyahs)} আয়াত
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
          })}
        </div>
      </aside>

      {/* Right: Surah Header, Streaming Audio Player & Verses */}
      <section className="lg:col-span-8 space-y-4">
        <div className="rounded-2xl border border-stone-200/90 dark:border-emerald-950/70 bg-white dark:bg-[#121C19] p-5 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-2 text-xs text-stone-500 dark:text-stone-400">
                <span>সূরা {toBengaliDigits(currentSurah.id)}</span>
                <span aria-hidden="true">·</span>
                <span>{currentSurah.revelationType}</span>
                <span aria-hidden="true">·</span>
                <span>{toBengaliDigits(currentSurah.totalAyahs)} আয়াত</span>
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

          {/* Built-in Streaming Audio Player */}
          <div
            aria-label="কুরআন তিলাওয়াত অডিও প্লেয়ার"
            className="rounded-2xl bg-stone-50 dark:bg-[#0F1815] border border-stone-200/90 dark:border-emerald-950/80 p-4 space-y-3.5"
          >
            {/* Top Row: Now Streaming Info & Reciter Selector */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="text-[11px] font-medium text-emerald-700 dark:text-emerald-400">
                  {isBuffering
                    ? 'অডিও স্ট্রিম লোড হচ্ছে...'
                    : isPlaying
                      ? 'এখন তিলাওয়াত চলছে'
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
                    if (audioRef.current && duration > 0) {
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
              {/* Primary Playback Transport */}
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
                  aria-label={isPlaying ? 'বিরতি দিন' : 'তিলাওয়াত শুনুন'}
                >
                  {isBuffering ? (
                    <Loader2 className="w-5 h-5 animate-spin" />
                  ) : isPlaying ? (
                    <Pause className="w-5 h-5" />
                  ) : (
                    <Play className="w-5 h-5 ml-0.5" />
                  )}
                  <span className="hidden sm:inline">
                    {isBuffering ? 'লোড হচ্ছে' : isPlaying ? 'বিরতি' : 'শুনুন'}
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

              {/* Speed, Repeat & Volume */}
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

            {audioError && (
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-900/60 px-3.5 py-2.5 text-xs text-amber-800 dark:text-amber-200">
                <span>{audioError}</span>
                <button
                  type="button"
                  onClick={() => void startPlayback()}
                  className="font-semibold underline hover:no-underline"
                >
                  পুনরায় চেষ্টা করুন
                </button>
              </div>
            )}

            <audio
              ref={audioRef}
              src={streamUrl}
              preload="metadata"
              onLoadedMetadata={() => {
                const audio = audioRef.current;
                if (audio && Number.isFinite(audio.duration)) {
                  setDuration(audio.duration);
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
                setIsPlaying(false);
                setIsBuffering(false);
                setAudioError('অডিও ফাইল স্ট্রিম করতে সমস্যা হয়েছে। অনুগ্রহ করে ইন্টারনেট সংযোগ বা অন্য ক্বারী চেষ্টা করুন।');
              }}
            />
          </div>
        </div>

        {/* Verses List */}
        <div className="space-y-3">
          {currentSurah.id !== 1 && currentSurah.id !== 9 && (
            <div className="rounded-2xl border border-stone-200/90 dark:border-emerald-950/70 bg-white dark:bg-[#121C19] py-4 px-5 text-center">
              <p className="font-arabic text-2xl sm:text-3xl text-emerald-800 dark:text-emerald-300">
                بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ
              </p>
            </div>
          )}

          {currentSurah.verses?.map((verse) => (
            <article
              key={verse.numberInSurah}
              className="rounded-2xl border border-stone-200/90 dark:border-emerald-950/70 bg-white dark:bg-[#121C19] p-5 space-y-3"
            >
              <div className="flex items-center justify-between text-xs text-stone-500 dark:text-stone-400">
                <span className="inline-flex items-center gap-1.5 font-medium text-emerald-700 dark:text-emerald-400 tabular-nums">
                  <BookOpen className="w-3.5 h-3.5" />
                  আয়াত {toBengaliDigits(verse.numberInSurah)}
                </span>
              </div>
              <p
                className="font-arabic text-right text-stone-900 dark:text-stone-100"
                style={{fontSize: `${fontSize}px`}}
              >
                {verse.arabic}
              </p>
              {showTransliteration && (
                <p className="text-xs sm:text-sm text-emerald-800 dark:text-emerald-300 leading-relaxed">
                  {verse.transliteration}
                </p>
              )}
              <p className="text-sm sm:text-base text-stone-700 dark:text-stone-300 leading-relaxed">
                {verse.bengali}
              </p>
            </article>
          ))}
        </div>
      </section>
      </div>
    </div>
  );
};
