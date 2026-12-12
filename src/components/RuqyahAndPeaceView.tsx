import React, {useEffect, useMemo, useRef, useState} from 'react';
import {
  AlertTriangle,
  Bookmark,
  Check,
  Copy,
  HandHeart,
  HeartPulse,
  Loader2,
  Pause,
  Play,
  RotateCcw,
  Search,
  Share2,
  ShieldCheck,
  Sparkles,
  Square,
  Volume2,
  Wind,
  X,
} from 'lucide-react';
import {
  CALM_DHIKR_OPTIONS,
  RUQYAH_ITEMS,
  RUQYAH_RULES_AND_CAUTIONS,
  RuqyahCategory,
  RuqyahItem,
} from '../data/ruqyahData';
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

interface RuqyahAndPeaceViewProps {
  initialSearchQuery?: string;
  onShareCard?: (payload: ShareCardPayload) => void;
}

type RuqyahSubTab = 'verses' | 'peace' | 'rules' | 'breathing';
type CategoryFilter = 'সব' | RuqyahCategory | 'বুকমার্ক';

const RUQYAH_BOOKMARK_KEY = 'noor_ruqyah_bookmarks_v1';
const RUQYAH_COUNTER_KEY = 'noor_ruqyah_counts_v1';

function loadBookmarks(): string[] {
  try {
    const raw = localStorage.getItem(RUQYAH_BOOKMARK_KEY);
    return raw ? (JSON.parse(raw) as string[]) : [];
  } catch {
    return [];
  }
}

function loadCounts(): Record<string, number> {
  try {
    const raw = localStorage.getItem(RUQYAH_COUNTER_KEY);
    return raw ? (JSON.parse(raw) as Record<string, number>) : {};
  } catch {
    return {};
  }
}

export const RuqyahAndPeaceView: React.FC<RuqyahAndPeaceViewProps> = ({
  initialSearchQuery = '',
  onShareCard,
}) => {
  const [subTab, setSubTab] = useState<RuqyahSubTab>('verses');
  const [searchQuery, setSearchQuery] = useState(initialSearchQuery);
  const [categoryFilter, setCategoryFilter] = useState<CategoryFilter>('সব');
  const [bookmarks, setBookmarks] = useState<string[]>(loadBookmarks);
  const [counts, setCounts] = useState<Record<string, number>>(loadCounts);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // Quran MP3 recitation player for authentic Ruqyah verses
  const quranAudioRef = useRef<HTMLAudioElement | null>(null);
  const quranPlaylistRef = useRef<{urls: string[]; index: number; itemId: string} | null>(null);
  const [playingQuranId, setPlayingQuranId] = useState<string | null>(null);
  const [quranBufferingId, setQuranBufferingId] = useState<string | null>(null);
  const [quranAudioError, setQuranAudioError] = useState<string | null>(null);

  // Sequential Ruqyah Playlist state (All core protection verses back-to-back)
  const [isSequenceActive, setIsSequenceActive] = useState(false);
  const sequenceItems = useMemo(
    () =>
      RUQYAH_ITEMS.filter(
        (i) => i.category === 'সুরক্ষা ও রুকইয়াহ আয়াত' && (i.surahStreamUrl || i.surahId)
      ),
    []
  );
  const sequenceIndexRef = useRef<number>(0);

  // Bengali TTS explanation reader state
  const ttsAudioRef = useRef<HTMLAudioElement | null>(null);
  const ttsTokenRef = useRef(0);
  const ttsQueueRef = useRef<{chunks: string[]; idx: number; itemId: string} | null>(null);
  const [speakingTtsId, setSpeakingTtsId] = useState<string | null>(null);

  // Calm Breathing + Dhikr exercise state
  const [selectedDhikrId, setSelectedDhikrId] = useState(CALM_DHIKR_OPTIONS[0].id);
  const [breathingActive, setBreathingActive] = useState(false);
  const [breathPhase, setBreathPhase] = useState<'inhale' | 'hold' | 'exhale'>('inhale');
  const [breathSecondsLeft, setBreathSecondsLeft] = useState(4);
  const [breathCyclesDone, setBreathCyclesDone] = useState(0);

  useEffect(() => {
    if (initialSearchQuery) {
      setSearchQuery(initialSearchQuery);
      setCategoryFilter('সব');
    }
  }, [initialSearchQuery]);

  const stopQuranAudio = () => {
    quranPlaylistRef.current = null;
    setIsSequenceActive(false);
    setPlayingQuranId(null);
    setQuranBufferingId(null);
    if (quranAudioRef.current) {
      quranAudioRef.current.pause();
      quranAudioRef.current.currentTime = 0;
    }
  };

  const stopAllTts = () => {
    ttsTokenRef.current += 1;
    ttsQueueRef.current = null;
    setSpeakingTtsId(null);
    stopNativeTts();
    stopWebBengaliSpeech();
    if (ttsAudioRef.current) {
      ttsAudioRef.current.pause();
      ttsAudioRef.current.currentTime = 0;
    }
  };

  useEffect(() => {
    return () => {
      stopQuranAudio();
      stopAllTts();
    };
  }, []);

  // Calm breathing timer (4s inhale -> 4s hold -> 6s exhale)
  useEffect(() => {
    if (!breathingActive) return;
    const timer = window.setInterval(() => {
      setBreathSecondsLeft((prev) => {
        if (prev > 1) return prev - 1;
        setBreathPhase((curPhase) => {
          if (curPhase === 'inhale') {
            setBreathSecondsLeft(4);
            return 'hold';
          }
          if (curPhase === 'hold') {
            setBreathSecondsLeft(6);
            return 'exhale';
          }
          setBreathCyclesDone((c) => c + 1);
          setBreathSecondsLeft(4);
          return 'inhale';
        });
        return prev;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [breathingActive]);

  const buildAudioUrlsForItem = (item: RuqyahItem): string[] => {
    if (item.surahStreamUrl) return [item.surahStreamUrl];
    if (item.surahId && item.ayahFrom && item.ayahTo) {
      const urls: string[] = [];
      for (let a = item.ayahFrom; a <= item.ayahTo; a += 1) {
        urls.push(getAyahAudioUrl(item.surahId, a, 'alafasy'));
      }
      return urls;
    }
    return [];
  };

  const playUrlList = async (itemId: string, urls: string[], fromSequence = false) => {
    if (!urls.length) return;
    stopAllTts();
    setQuranAudioError(null);
    if (!fromSequence) {
      setIsSequenceActive(false);
    }
    quranPlaylistRef.current = {urls, index: 0, itemId};
    setPlayingQuranId(itemId);
    setQuranBufferingId(itemId);

    if (!quranAudioRef.current) {
      quranAudioRef.current = new Audio();
    }
    const audio = quranAudioRef.current;
    audio.src = urls[0];

    audio.onplaying = () => {
      setQuranBufferingId(null);
    };
    audio.onerror = () => {
      setQuranBufferingId(null);
      setPlayingQuranId(null);
      setIsSequenceActive(false);
      setQuranAudioError('তিলাওয়াত অডিও লোড করতে ইন্টারনেট সংযোগ পরীক্ষা করুন।');
    };
    audio.onended = () => {
      const current = quranPlaylistRef.current;
      if (!current) return;
      const nextIdx = current.index + 1;
      if (nextIdx < current.urls.length) {
        current.index = nextIdx;
        audio.src = current.urls[nextIdx];
        void audio.play().catch(() => {
          setQuranBufferingId(null);
          setPlayingQuranId(null);
        });
        return;
      }

      if (fromSequence) {
        const nextSeqIdx = sequenceIndexRef.current + 1;
        if (nextSeqIdx < sequenceItems.length) {
          sequenceIndexRef.current = nextSeqIdx;
          const nextItem = sequenceItems[nextSeqIdx];
          void playUrlList(nextItem.id, buildAudioUrlsForItem(nextItem), true);
          return;
        }
      }

      quranPlaylistRef.current = null;
      setPlayingQuranId(null);
      setQuranBufferingId(null);
      setIsSequenceActive(false);
    };

    try {
      await audio.play();
    } catch {
      setQuranBufferingId(null);
      setPlayingQuranId(null);
      setIsSequenceActive(false);
      setQuranAudioError('অডিও চালু করতে আবার ট্যাপ করুন অথবা ইন্টারনেট পরীক্ষা করুন।');
    }
  };

  const handleToggleQuranRecitation = (item: RuqyahItem) => {
    if (playingQuranId === item.id && !isSequenceActive) {
      stopQuranAudio();
      return;
    }
    const urls = buildAudioUrlsForItem(item);
    if (urls.length > 0) {
      void playUrlList(item.id, urls, false);
    }
  };

  const handleToggleRuqyahSequence = () => {
    if (isSequenceActive) {
      stopQuranAudio();
      return;
    }
    if (sequenceItems.length === 0) return;
    sequenceIndexRef.current = 0;
    setIsSequenceActive(true);
    const first = sequenceItems[0];
    void playUrlList(first.id, buildAudioUrlsForItem(first), true);
  };

  const playNextTtsChunk = async (token: number) => {
    if (ttsTokenRef.current !== token || !ttsQueueRef.current) return;
    const queue = ttsQueueRef.current;
    if (queue.idx >= queue.chunks.length) {
      stopAllTts();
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
        stopAllTts();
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
        stopAllTts();
      }
    };
    try {
      await audio.play();
    } catch {
      const spoke = await speakWebBengaliText(text, 0.95);
      if (ttsTokenRef.current === token && spoke) {
        void playNextTtsChunk(token);
      } else {
        stopAllTts();
      }
    }
  };

  const handleToggleTts = (item: RuqyahItem) => {
    if (speakingTtsId === item.id) {
      stopAllTts();
      return;
    }
    stopQuranAudio();
    stopAllTts();

    const fullText = `${item.titleBn}। বাংলা অর্থ: ${item.meaningBn}। আমল ও ফজিলত: ${item.benefitBn}। পদ্ধতি: ${item.howToApplyBn}`;
    const chunks = splitBengaliTtsChunks(fullText, 180);
    if (chunks.length === 0) return;

    const token = ttsTokenRef.current;
    ttsQueueRef.current = {chunks, idx: 0, itemId: item.id};
    setSpeakingTtsId(item.id);
    if (hasNativeTtsSupport()) {
      chunks.slice(0, 3).forEach((c) => prefetchNativeTts(c, 'bn-BD'));
    } else {
      prefetchWebBanglaChunks(chunks);
    }
    void playNextTtsChunk(token);
  };

  const toggleBookmark = (id: string) => {
    setBookmarks((prev) => {
      const next = prev.includes(id) ? prev.filter((b) => b !== id) : [...prev, id];
      try {
        localStorage.setItem(RUQYAH_BOOKMARK_KEY, JSON.stringify(next));
      } catch {
        // ignore storage errors
      }
      return next;
    });
  };

  const incrementCounter = (item: RuqyahItem) => {
    setCounts((prev) => {
      const cur = prev[item.id] || 0;
      const nextVal = cur >= item.recommendedCount ? 0 : cur + 1;
      const next = {...prev, [item.id]: nextVal};
      try {
        localStorage.setItem(RUQYAH_COUNTER_KEY, JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });
  };

  const handleCopy = async (item: RuqyahItem) => {
    const text = `${item.titleBn}\n\n${item.arabic}\n\nউচ্চারণ: ${item.pronunciationBn}\nঅর্থ: ${item.meaningBn}\nসূত্র: ${item.reference}`;
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(item.id);
      window.setTimeout(() => setCopiedId(null), 1800);
    } catch {
      // ignore clipboard errors
    }
  };

  const filteredItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return RUQYAH_ITEMS.filter((item) => {
      if (subTab === 'verses' && !q && categoryFilter === 'সব') {
        return (
          item.category === 'সুরক্ষা ও রুকইয়াহ আয়াত' ||
          item.category === 'বদনজর, অসুস্থতা ও ঘুম'
        );
      }
      if (subTab === 'peace' && !q && categoryFilter === 'সব') {
        return item.category === 'দুশ্চিন্তা ও মানসিক প্রশান্তি';
      }
      if (categoryFilter === 'বুকমার্ক' && !bookmarks.includes(item.id)) return false;
      if (
        categoryFilter !== 'সব' &&
        categoryFilter !== 'বুকমার্ক' &&
        item.category !== categoryFilter
      ) {
        return false;
      }
      if (!q) return true;
      return (
        item.titleBn.toLowerCase().includes(q) ||
        item.subtitleBn.toLowerCase().includes(q) ||
        item.meaningBn.toLowerCase().includes(q) ||
        item.pronunciationBn.toLowerCase().includes(q) ||
        item.benefitBn.toLowerCase().includes(q)
      );
    });
  }, [subTab, searchQuery, categoryFilter, bookmarks]);

  const selectedDhikr =
    CALM_DHIKR_OPTIONS.find((d) => d.id === selectedDhikrId) || CALM_DHIKR_OPTIONS[0];

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <section className="rounded-3xl border border-stone-200/90 dark:border-emerald-950/70 bg-white dark:bg-[#121C19] p-5 sm:p-6 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2 text-xs text-emerald-700 dark:text-emerald-400 font-semibold">
              <ShieldCheck className="w-4 h-4 shrink-0" />
              <span>রুকইয়াহ শারইয়্যাহ · শিরকমুক্ত কুরআনিক চিকিৎসা</span>
            </div>
            <h1 className="text-xl sm:text-2xl font-bold text-stone-900 dark:text-stone-100 text-balance">
              রুকইয়াহ শারইয়্যাহ ও মানসিক প্রশান্তি গাইড
            </h1>
            <p className="text-xs sm:text-sm text-stone-600 dark:text-stone-300 leading-relaxed max-w-3xl">
              দুশ্চিন্তা, অস্থিরতা, বদনজর, অনিদ্রা ও যেকোনো ক্ষতিকর প্রভাব থেকে সুরক্ষার জন্য কুরআন ও সহীহ হাদিসের প্রামাণিক দোয়া, অডিও তিলাওয়াত ও শিরকমুক্ত নিয়মাবলি।
            </p>
          </div>

          <button
            type="button"
            onClick={handleToggleRuqyahSequence}
            className={`min-h-[46px] inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-2xl text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap shrink-0 ${
              isSequenceActive
                ? 'bg-rose-600 hover:bg-rose-700 text-white'
                : 'bg-emerald-700 hover:bg-emerald-800 text-white shadow-sm'
            }`}
          >
            {isSequenceActive ? (
              <>
                <Square className="w-4 h-4 fill-current" />
                <span>পূর্ণ রুকইয়াহ তিলাওয়াত থামান</span>
              </>
            ) : (
              <>
                <Play className="w-4 h-4 fill-current" />
                <span>ধারাবাহিক রুকইয়াহ তিলাওয়াত শুনুন</span>
              </>
            )}
          </button>
        </div>

        {quranAudioError && (
          <p className="text-xs text-rose-600 dark:text-rose-400 font-medium">
            {quranAudioError}
          </p>
        )}

        {/* Sub-tab Switcher */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 p-1.5 rounded-2xl bg-stone-100 dark:bg-[#0D1512] border border-stone-200/80 dark:border-emerald-950/70">
          {(
            [
              {id: 'verses', label: 'রুকইয়াহ আয়াত ও সুরক্ষা', icon: <ShieldCheck className="w-4 h-4" />},
              {id: 'peace', label: 'দুশ্চিন্তা ও প্রশান্তি', icon: <HeartPulse className="w-4 h-4" />},
              {id: 'breathing', label: 'শান্ত শ্বাস-জিকির', icon: <Wind className="w-4 h-4" />},
              {id: 'rules', label: 'নিয়ম ও সতর্কতা', icon: <AlertTriangle className="w-4 h-4" />},
            ] as const
          ).map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setSubTab(t.id)}
              className={`min-h-[42px] inline-flex items-center justify-center gap-2 px-3 py-2 rounded-xl text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap ${
                subTab === t.id
                  ? 'bg-emerald-700 text-white shadow-sm'
                  : 'text-stone-700 dark:text-stone-300 hover:bg-white/60 dark:hover:bg-emerald-950/40'
              }`}
            >
              {t.icon}
              <span className="truncate">{t.label}</span>
            </button>
          ))}
        </div>
      </section>

      {/* Breathing + Dhikr Interactive Tab */}
      {subTab === 'breathing' && (
        <section className="rounded-3xl border border-stone-200/90 dark:border-emerald-950/70 bg-white dark:bg-[#121C19] p-6 space-y-6">
          <div className="space-y-1 text-center max-w-xl mx-auto">
            <h2 className="text-lg sm:text-xl font-bold text-stone-900 dark:text-stone-100">
              হৃদয় প্রশান্ত করার শ্বাস ও জিকির অনুশীলন
            </h2>
            <p className="text-xs sm:text-sm text-stone-600 dark:text-stone-300">
              অস্থিরতা, বুক ধড়ফড় করা বা রাগের মুহূর্তে ১–২ মিনিট ধীরে ধীরে শ্বাস নিন ও আল্লাহর জিকির করুন।
            </p>
          </div>

          {/* Dhikr Selector */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {CALM_DHIKR_OPTIONS.map((opt) => {
              const active = opt.id === selectedDhikrId;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setSelectedDhikrId(opt.id)}
                  className={`min-h-[84px] p-4 rounded-2xl border text-left transition-colors space-y-1 ${
                    active
                      ? 'border-emerald-600 bg-emerald-50/70 dark:bg-emerald-950/45'
                      : 'border-stone-200 dark:border-emerald-950/60 bg-stone-50/70 dark:bg-[#0E1714]'
                  }`}
                >
                  <p dir="rtl" className="font-arabic text-lg text-emerald-800 dark:text-emerald-300">
                    {opt.arabic}
                  </p>
                  <p className="text-xs font-bold text-stone-900 dark:text-stone-100">
                    {opt.titleBn}
                  </p>
                  <p className="text-[11px] text-stone-500 dark:text-stone-400">
                    {opt.meaningBn}
                  </p>
                </button>
              );
            })}
          </div>

          {/* Interactive Calm Ring */}
          <div className="flex flex-col items-center justify-center py-4 space-y-5">
            <div
              className={`w-48 h-48 rounded-full border-4 flex flex-col items-center justify-center text-center p-4 transition-transform duration-700 ${
                breathingActive && breathPhase === 'inhale'
                  ? 'scale-110 border-emerald-500 bg-emerald-50/70 dark:bg-emerald-950/50'
                  : breathingActive && breathPhase === 'hold'
                    ? 'scale-110 border-amber-400 bg-amber-50/60 dark:bg-amber-950/35'
                    : 'scale-95 border-teal-500/70 bg-stone-50 dark:bg-[#0E1714]'
              }`}
            >
              <span className="text-xs font-semibold text-emerald-700 dark:text-emerald-300">
                {!breathingActive
                  ? 'প্রস্তুত'
                  : breathPhase === 'inhale'
                    ? 'ধীরে শ্বাস নিন'
                    : breathPhase === 'hold'
                      ? 'স্থির থাকুন'
                      : 'ধীরে ছাড়ুন ও জিকির বলুন'}
              </span>
              <span className="text-4xl font-bold text-stone-900 dark:text-stone-100 tabular-nums my-1">
                {toBengaliDigits(breathSecondsLeft)}
              </span>
              <span dir="rtl" className="font-arabic text-base text-emerald-800 dark:text-emerald-200">
                {selectedDhikr.arabic}
              </span>
            </div>

            <div className="flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                onClick={() => {
                  if (breathingActive) {
                    setBreathingActive(false);
                  } else {
                    setBreathPhase('inhale');
                    setBreathSecondsLeft(4);
                    setBreathingActive(true);
                  }
                }}
                className={`min-h-[44px] inline-flex items-center gap-2 px-6 py-2.5 rounded-xl text-sm font-semibold transition-colors ${
                  breathingActive
                    ? 'bg-rose-600 hover:bg-rose-700 text-white'
                    : 'bg-emerald-700 hover:bg-emerald-800 text-white'
                }`}
              >
                {breathingActive ? (
                  <>
                    <Pause className="w-4 h-4" />
                    <span>বিরতি দিন</span>
                  </>
                ) : (
                  <>
                    <Play className="w-4 h-4" />
                    <span>শান্ত অনুশীলন শুরু করুন</span>
                  </>
                )}
              </button>

              {breathCyclesDone > 0 && (
                <button
                  type="button"
                  onClick={() => setBreathCyclesDone(0)}
                  className="min-h-[44px] inline-flex items-center gap-1.5 px-4 rounded-xl border border-stone-200 dark:border-emerald-900/70 text-xs font-medium text-stone-700 dark:text-stone-300"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>সম্পন্ন চক্র: {toBengaliDigits(breathCyclesDone)}</span>
                </button>
              )}
            </div>
          </div>
        </section>
      )}

      {/* Rules & Shariah Cautions Tab */}
      {subTab === 'rules' && (
        <section className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {RUQYAH_RULES_AND_CAUTIONS.map((rule) => (
              <article
                key={rule.id}
                className="rounded-2xl border border-stone-200/90 dark:border-emerald-950/70 bg-white dark:bg-[#121C19] p-5 space-y-2.5"
              >
                <div className="flex items-center gap-2 text-xs font-bold text-emerald-700 dark:text-emerald-400 tabular-nums">
                  <span>ধাপ {rule.stepNumberBn}</span>
                </div>
                <h2 className="text-base font-bold text-stone-900 dark:text-stone-100">
                  {rule.titleBn}
                </h2>
                <p className="text-sm text-stone-600 dark:text-stone-300 leading-relaxed">
                  {rule.detailBn}
                </p>
                {rule.cautionBn && (
                  <div className="rounded-xl bg-rose-50 dark:bg-rose-950/35 border border-rose-200 dark:border-rose-900/60 p-3 text-xs text-rose-800 dark:text-rose-200 font-medium">
                    সতর্কতা: {rule.cautionBn}
                  </div>
                )}
              </article>
            ))}
          </div>
        </section>
      )}

      {/* Verses & Peace Duas List */}
      {(subTab === 'verses' || subTab === 'peace') && (
        <div className="space-y-4">
          {/* Search & Category Filter */}
          <div className="rounded-2xl border border-stone-200/90 dark:border-emerald-950/70 bg-white dark:bg-[#121C19] p-4 space-y-3">
            <div className="relative">
              <Search className="w-4 h-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="রুকইয়াহ আয়াত, দুশ্চিন্তা, বদনজর, ঘুম বা ব্যথার দোয়া খুঁজুন..."
                className="w-full min-h-[44px] pl-10 pr-10 rounded-xl border border-stone-200 dark:border-emerald-900/70 bg-stone-50 dark:bg-[#0F1815] text-sm text-stone-900 dark:text-stone-100 placeholder:text-stone-400 focus:outline-none focus:ring-2 focus:ring-emerald-600"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  aria-label="সার্চ মুছুন"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1.5 text-stone-400 hover:text-stone-700"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              {(
                [
                  'সব',
                  'সুরক্ষা ও রুকইয়াহ আয়াত',
                  'দুশ্চিন্তা ও মানসিক প্রশান্তি',
                  'বদনজর, অসুস্থতা ও ঘুম',
                  'বুকমার্ক',
                ] as const
              ).map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCategoryFilter(cat)}
                  className={`min-h-[36px] px-3 rounded-lg border text-xs font-medium transition-colors whitespace-nowrap ${
                    categoryFilter === cat
                      ? 'bg-emerald-700 border-emerald-700 text-white'
                      : 'bg-stone-50 dark:bg-[#0F1815] border-stone-200 dark:border-emerald-900/70 text-stone-700 dark:text-stone-300'
                  }`}
                >
                  {cat === 'বুকমার্ক' ? `বুকমার্ক (${toBengaliDigits(bookmarks.length)})` : cat}
                </button>
              ))}
            </div>
          </div>

          {filteredItems.length === 0 ? (
            <div className="rounded-2xl border border-stone-200 dark:border-emerald-950/60 bg-white dark:bg-[#121C19] p-8 text-center text-sm text-stone-500 dark:text-stone-400">
              কোনো দোয়া বা আয়াত পাওয়া যায়নি। অন্য শব্দ বা ফিল্টার চেষ্টা করুন।
            </div>
          ) : (
            <div className="space-y-4">
              {filteredItems.map((item) => {
                const isBookmarked = bookmarks.includes(item.id);
                const countNow = counts[item.id] || 0;
                const hasQuranAudio = Boolean(item.surahStreamUrl || item.surahId);
                const isQuranPlaying = playingQuranId === item.id;
                const isQuranBuffering = quranBufferingId === item.id;
                const isTtsPlaying = speakingTtsId === item.id;

                return (
                  <article
                    key={item.id}
                    className={`rounded-2xl border p-5 sm:p-6 space-y-4 transition-colors ${
                      isQuranPlaying
                        ? 'border-emerald-600 ring-2 ring-emerald-500/30 bg-emerald-50/40 dark:bg-emerald-950/35'
                        : 'border-stone-200/90 dark:border-emerald-950/70 bg-white dark:bg-[#121C19]'
                    }`}
                  >
                    {/* Metadata & Actions */}
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="space-y-1">
                        <p className="text-xs font-medium text-emerald-700 dark:text-emerald-400">
                          {item.category} · {item.reference}
                        </p>
                        <h2 className="text-base sm:text-lg font-bold text-stone-900 dark:text-stone-100">
                          {item.titleBn}
                        </h2>
                        <p className="text-xs text-stone-500 dark:text-stone-400">
                          {item.subtitleBn}
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-1.5">
                        {hasQuranAudio && (
                          <button
                            type="button"
                            onClick={() => handleToggleQuranRecitation(item)}
                            className={`min-h-[38px] inline-flex items-center gap-1.5 px-3 rounded-xl border text-xs font-semibold transition-colors whitespace-nowrap ${
                              isQuranPlaying
                                ? 'bg-emerald-700 border-emerald-700 text-white'
                                : 'border-emerald-300 dark:border-emerald-800 bg-emerald-50/70 dark:bg-emerald-950/45 text-emerald-800 dark:text-emerald-200'
                            }`}
                          >
                            {isQuranBuffering ? (
                              <Loader2 className="w-3.5 h-3.5 animate-spin" />
                            ) : isQuranPlaying ? (
                              <Pause className="w-3.5 h-3.5" />
                            ) : (
                              <Play className="w-3.5 h-3.5" />
                            )}
                            <span>{isQuranPlaying ? 'থামান' : 'তিলাওয়াত'}</span>
                          </button>
                        )}

                        <button
                          type="button"
                          onClick={() => handleToggleTts(item)}
                          className={`min-h-[38px] inline-flex items-center gap-1.5 px-3 rounded-xl border text-xs font-semibold transition-colors whitespace-nowrap ${
                            isTtsPlaying
                              ? 'bg-amber-600 border-amber-600 text-white'
                              : 'border-stone-200 dark:border-emerald-900/70 text-stone-700 dark:text-stone-200 hover:bg-stone-50 dark:hover:bg-emerald-950/40'
                          }`}
                        >
                          {isTtsPlaying ? (
                            <Square className="w-3.5 h-3.5 fill-current" />
                          ) : (
                            <Volume2 className="w-3.5 h-3.5" />
                          )}
                          <span>{isTtsPlaying ? 'থামান' : 'অর্থ শুনুন'}</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => incrementCounter(item)}
                          className={`min-h-[38px] inline-flex items-center gap-1.5 px-3 rounded-xl border text-xs font-semibold tabular-nums transition-colors whitespace-nowrap ${
                            countNow >= item.recommendedCount
                              ? 'bg-emerald-700 border-emerald-700 text-white'
                              : 'border-stone-200 dark:border-emerald-900/70 text-stone-700 dark:text-stone-200'
                          }`}
                        >
                          <Sparkles className="w-3.5 h-3.5" />
                          <span>
                            পড়া হয়েছে: {toBengaliDigits(countNow)}/{toBengaliDigits(item.recommendedCount)}
                          </span>
                        </button>

                        <button
                          type="button"
                          onClick={() => toggleBookmark(item.id)}
                          aria-label="বুকমার্ক করুন"
                          className={`min-h-[38px] w-9 inline-flex items-center justify-center rounded-xl border transition-colors ${
                            isBookmarked
                              ? 'bg-amber-50 dark:bg-amber-950/50 border-amber-300 dark:border-amber-800 text-amber-700 dark:text-amber-300'
                              : 'border-stone-200 dark:border-emerald-900/70 text-stone-500 dark:text-stone-400'
                          }`}
                        >
                          <Bookmark className={`w-4 h-4 ${isBookmarked ? 'fill-current' : ''}`} />
                        </button>

                        <button
                          type="button"
                          onClick={() => void handleCopy(item)}
                          aria-label="কপি করুন"
                          className="min-h-[38px] w-9 inline-flex items-center justify-center rounded-xl border border-stone-200 dark:border-emerald-900/70 text-stone-500 dark:text-stone-400 hover:bg-stone-50 dark:hover:bg-emerald-950/40"
                        >
                          {copiedId === item.id ? (
                            <Check className="w-4 h-4 text-emerald-600" />
                          ) : (
                            <Copy className="w-4 h-4" />
                          )}
                        </button>

                        {onShareCard && (
                          <button
                            type="button"
                            onClick={() =>
                              onShareCard({
                                badge: 'রুকইয়াহ ও প্রশান্তি',
                                arabic: item.arabic,
                                bangla: item.meaningBn,
                                reference: `${item.titleBn} · ${item.reference}`,
                              })
                            }
                            aria-label="কার্ড হিসেবে শেয়ার করুন"
                            className="min-h-[38px] inline-flex items-center gap-1 px-2.5 rounded-xl border border-stone-200 dark:border-emerald-900/70 text-xs font-medium text-stone-700 dark:text-stone-200 hover:bg-stone-50 dark:hover:bg-emerald-950/40"
                          >
                            <Share2 className="w-3.5 h-3.5" />
                            <span>কার্ড</span>
                          </button>
                        )}
                      </div>
                    </div>

                    {/* Arabic Block */}
                    <div className="rounded-xl bg-stone-50/90 dark:bg-[#0E1714] border border-stone-200/70 dark:border-emerald-950/60 p-4 space-y-2.5">
                      <p
                        dir="rtl"
                        className="font-arabic text-2xl sm:text-[26px] leading-[2.2] text-right text-stone-900 dark:text-stone-100"
                      >
                        {item.arabic}
                      </p>
                      <p className="text-xs sm:text-sm text-emerald-800 dark:text-emerald-300 leading-relaxed">
                        <strong>উচ্চারণ:</strong> {item.pronunciationBn}
                      </p>
                      <p className="text-sm text-stone-700 dark:text-stone-200 leading-relaxed">
                        <strong>অর্থ:</strong> {item.meaningBn}
                      </p>
                    </div>

                    {/* Benefit & Practical Application */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs sm:text-sm">
                      <div className="rounded-xl bg-emerald-50/60 dark:bg-emerald-950/25 border border-emerald-200/60 dark:border-emerald-900/40 p-3.5 space-y-1">
                        <p className="font-bold text-emerald-900 dark:text-emerald-300 flex items-center gap-1.5">
                          <HandHeart className="w-4 h-4 shrink-0" />
                          <span>ফজিলত ও কারণ</span>
                        </p>
                        <p className="text-stone-700 dark:text-stone-300 leading-relaxed">
                          {item.benefitBn}
                        </p>
                      </div>

                      <div className="rounded-xl bg-amber-50/60 dark:bg-amber-950/20 border border-amber-200/60 dark:border-amber-900/40 p-3.5 space-y-1">
                        <p className="font-bold text-amber-900 dark:text-amber-300">
                          আমলের বাস্তব নিয়ম
                        </p>
                        <p className="text-stone-700 dark:text-stone-300 leading-relaxed">
                          {item.howToApplyBn}
                        </p>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
