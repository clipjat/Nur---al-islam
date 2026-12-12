import React, {useEffect, useMemo, useRef, useState} from 'react';
import {
  Bookmark,
  BookHeart,
  BookOpen,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Compass,
  Copy,
  GitBranch,
  HeartHandshake,
  HelpCircle,
  Loader2,
  MapPin,
  Milestone,
  Search,
  Share2,
  Sparkles,
  Square,
  Users,
  Volume2,
  X,
} from 'lucide-react';
import {
  PROPHETS_BIO,
  PROPHET_FAMILY_MEMBERS,
  PROPHET_LINEAGE_CHAIN,
  ProphetBioItem,
  ProphetCategory,
  SAHABA_PROFILES,
  SEERAH_HISTORICAL_PLACES,
  SEERAH_TIMELINE,
  SHAMAYEL_PROPHET_TRAITS,
  SeerahMilestone,
} from '../data/seerahAndMasailData';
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
import {IslamicCornerFiligree} from './IslamicCornerFiligree';

type SeerahTab = 'seerah' | 'prophets' | 'shamayel' | 'places';
type EraFilter = 'সকল যুগ' | 'মাক্কী যুগ' | 'মাদানী যুগ' | 'বুকমার্ক';
type ProphetFilter = 'সকল নবী' | ProphetCategory | 'বুকমার্ক';
type ShamayelSubFilter = 'all' | 'traits' | 'lineage' | 'family' | 'sahaba';

const SEERAH_PROGRESS_STORAGE_KEY = 'noor_seerah_progress_v1';

interface SeerahProgressState {
  readIds: string[];
  bookmarkIds: string[];
}

function loadSeerahProgress(): SeerahProgressState {
  try {
    const raw = localStorage.getItem(SEERAH_PROGRESS_STORAGE_KEY);
    if (!raw) return {readIds: [], bookmarkIds: []};
    const parsed = JSON.parse(raw) as Partial<SeerahProgressState>;
    return {
      readIds: Array.isArray(parsed.readIds)
        ? parsed.readIds.filter((x): x is string => typeof x === 'string')
        : [],
      bookmarkIds: Array.isArray(parsed.bookmarkIds)
        ? parsed.bookmarkIds.filter((x): x is string => typeof x === 'string')
        : [],
    };
  } catch {
    return {readIds: [], bookmarkIds: []};
  }
}

function saveSeerahProgress(next: SeerahProgressState): void {
  try {
    localStorage.setItem(SEERAH_PROGRESS_STORAGE_KEY, JSON.stringify(next));
  } catch {
    // ignore storage quota errors
  }
}

interface SeerahAndProphetsViewProps {
  onOpenSurah?: (surahId: number) => void;
  onOpenSeerahQuiz?: () => void;
  onShareCard?: (payload: ShareCardPayload) => void;
}

export const SeerahAndProphetsView: React.FC<SeerahAndProphetsViewProps> = ({
  onOpenSurah,
  onOpenSeerahQuiz,
  onShareCard,
}) => {
  const [tab, setTab] = useState<SeerahTab>('prophets');
  const [era, setEra] = useState<EraFilter>('সকল যুগ');
  const [prophetFilter, setProphetFilter] = useState<ProphetFilter>('সকল নবী');
  const [shamayelSection, setShamayelSection] = useState<ShamayelSubFilter>('all');
  const [query, setQuery] = useState('');

  const [expandedProphets, setExpandedProphets] = useState<Record<string, boolean>>({});
  const [expandedMilestones, setExpandedMilestones] = useState<Record<string, boolean>>({});
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const [progress, setProgress] = useState<SeerahProgressState>(() => loadSeerahProgress());

  // Bengali Audio (TTS) State — compatible with both Web/PWA and Android APK
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const sessionRef = useRef(0);
  const chunksRef = useRef<string[]>([]);
  const chunkIdxRef = useRef(0);
  const fallbackGuardRef = useRef('');
  const [playingAudioId, setPlayingAudioId] = useState<string | null>(null);
  const [bufferingAudioId, setBufferingAudioId] = useState<string | null>(null);
  const [audioError, setAudioError] = useState<string | null>(null);

  useEffect(() => {
    const syncFromStorage = (e: StorageEvent) => {
      if (e.key === null || e.key === SEERAH_PROGRESS_STORAGE_KEY) {
        setProgress(loadSeerahProgress());
      }
    };
    window.addEventListener('storage', syncFromStorage);
    return () => window.removeEventListener('storage', syncFromStorage);
  }, []);

  const stopNarrationAudio = () => {
    sessionRef.current += 1;
    chunksRef.current = [];
    chunkIdxRef.current = 0;
    fallbackGuardRef.current = '';
    if (audioRef.current) {
      try {
        audioRef.current.pause();
        audioRef.current.removeAttribute('src');
        audioRef.current.load();
      } catch {
        // ignore
      }
    }
    stopWebBengaliSpeech();
    stopNativeTts();
    setPlayingAudioId(null);
    setBufferingAudioId(null);
  };

  useEffect(() => {
    audioRef.current?.setAttribute('referrerpolicy', 'no-referrer');
    return () => {
      sessionRef.current += 1;
      if (audioRef.current) {
        try {
          audioRef.current.pause();
        } catch {
          // ignore
        }
      }
      stopWebBengaliSpeech();
      stopNativeTts();
    };
  }, []);

  const fallbackWithSystemTts = async (session: number, startIdx: number) => {
    if (sessionRef.current !== session) return;
    const guardKey = `${session}:${startIdx}`;
    if (fallbackGuardRef.current === guardKey) return;
    fallbackGuardRef.current = guardKey;

    setBufferingAudioId(null);
    const remaining = chunksRef.current.slice(startIdx).join(' ');
    if (!remaining) {
      setPlayingAudioId(null);
      return;
    }

    let ok = await speakNativeTts(remaining, 'bn-BD', 0.96);
    if (!ok && sessionRef.current === session) {
      const res = await speakWebBengaliText(remaining, 0.96);
      if (res.reason === 'cancelled') return;
      ok = res.spoken;
    }

    if (sessionRef.current === session) {
      if (!ok) {
        setAudioError(
          'অডিও প্লে করা যায়নি; অনুগ্রহ করে ইন্টারনেট সংযোগ অথবা ডিভাইসের বাংলা ভয়েস সেটিংস পরীক্ষা করুন।'
        );
      }
      setPlayingAudioId(null);
    }
  };

  const playChunkAt = (itemId: string, idx: number, session: number) => {
    if (sessionRef.current !== session) return;
    const chunks = chunksRef.current;
    const audio = audioRef.current;
    if (idx >= chunks.length) {
      setBufferingAudioId(null);
      setPlayingAudioId(null);
      return;
    }

    chunkIdxRef.current = idx;
    if (!audio) {
      void fallbackWithSystemTts(session, idx);
      return;
    }

    const chunk = chunks[idx];
    const cached = peekWebBanglaChunkSync(chunk);
    const src = cached || buildWebBanglaTtsUrl(chunk);
    if (idx + 1 < chunks.length) {
      prefetchWebBanglaChunks(chunks.slice(idx + 1, idx + 4));
    }

    setBufferingAudioId(itemId);
    try {
      audio.pause();
      audio.currentTime = 0;
    } catch {
      // ignore
    }
    audio.src = src;
    const p = audio.play();
    if (p && typeof p.then === 'function') {
      p.then(() => {
        if (sessionRef.current === session) {
          setBufferingAudioId(null);
        }
      }).catch((err) => {
        if ((err as DOMException)?.name === 'AbortError') return;
        void fallbackWithSystemTts(session, idx);
      });
    } else {
      setBufferingAudioId(null);
    }
  };

  const handleToggleAudio = (itemId: string, fullText: string) => {
    if (playingAudioId === itemId) {
      stopNarrationAudio();
      return;
    }

    stopNarrationAudio();
    const session = ++sessionRef.current;
    setAudioError(null);
    setPlayingAudioId(itemId);

    const chunks = splitBengaliTtsChunks(fullText, 175);
    chunksRef.current = chunks;
    chunkIdxRef.current = 0;

    if (chunks.length === 0) {
      setPlayingAudioId(null);
      return;
    }

    if (hasNativeTtsSupport()) {
      void (async () => {
        for (let i = 0; i < chunks.length; i++) {
          if (sessionRef.current !== session) return;
          if (i + 1 < chunks.length) {
            prefetchNativeTts(chunks[i + 1], 'bn-BD');
          }
          const ok = await speakNativeTts(chunks[i], 'bn-BD', 0.96);
          if (sessionRef.current !== session) return;
          if (!ok) {
            playChunkAt(itemId, i, session);
            return;
          }
        }
        if (sessionRef.current === session) {
          setPlayingAudioId(null);
        }
      })();
      return;
    }

    playChunkAt(itemId, 0, session);
  };

  const toggleReadId = (id: string) => {
    setProgress((prev) => {
      const exists = prev.readIds.includes(id);
      const next: SeerahProgressState = {
        ...prev,
        readIds: exists ? prev.readIds.filter((x) => x !== id) : [...prev.readIds, id],
      };
      saveSeerahProgress(next);
      return next;
    });
  };

  const toggleBookmarkId = (id: string) => {
    setProgress((prev) => {
      const exists = prev.bookmarkIds.includes(id);
      const next: SeerahProgressState = {
        ...prev,
        bookmarkIds: exists
          ? prev.bookmarkIds.filter((x) => x !== id)
          : [...prev.bookmarkIds, id],
      };
      saveSeerahProgress(next);
      return next;
    });
  };

  const handleCopyText = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      window.setTimeout(() => setCopiedId((cur) => (cur === id ? null : cur)), 2000);
    } catch {
      // ignore clipboard error
    }
  };

  const readSet = useMemo(() => new Set(progress.readIds), [progress.readIds]);
  const bookmarkSet = useMemo(() => new Set(progress.bookmarkIds), [progress.bookmarkIds]);

  const totalTrackableChapters = SEERAH_TIMELINE.length + PROPHETS_BIO.length;
  const totalReadChapters = useMemo(() => {
    const validIds = new Set([
      ...SEERAH_TIMELINE.map((s) => s.id),
      ...PROPHETS_BIO.map((p) => p.id),
    ]);
    return progress.readIds.filter((id) => validIds.has(id)).length;
  }, [progress.readIds]);
  const readPct =
    totalTrackableChapters > 0
      ? Math.round((totalReadChapters / totalTrackableChapters) * 100)
      : 0;

  const normalizedQuery = query.trim().toLowerCase();

  const filteredMilestones = useMemo(() => {
    return SEERAH_TIMELINE.filter((m) => {
      if (era === 'বুকমার্ক' && !bookmarkSet.has(m.id)) return false;
      if (era !== 'সকল যুগ' && era !== 'বুকমার্ক' && m.era !== era) return false;
      if (!normalizedQuery) return true;
      return (
        m.titleBn.toLowerCase().includes(normalizedQuery) ||
        m.summaryBn.toLowerCase().includes(normalizedQuery) ||
        m.detailedContextBn.toLowerCase().includes(normalizedQuery) ||
        m.locationBn.toLowerCase().includes(normalizedQuery) ||
        m.lessonBn.toLowerCase().includes(normalizedQuery)
      );
    });
  }, [era, normalizedQuery, bookmarkSet]);

  const filteredProphets = useMemo(() => {
    return PROPHETS_BIO.filter((p) => {
      if (prophetFilter === 'বুকমার্ক' && !bookmarkSet.has(p.id)) return false;
      if (
        prophetFilter !== 'সকল নবী' &&
        prophetFilter !== 'বুকমার্ক' &&
        p.category !== prophetFilter
      ) {
        return false;
      }
      if (!normalizedQuery) return true;
      return (
        p.nameBn.toLowerCase().includes(normalizedQuery) ||
        p.nameAr.includes(query.trim()) ||
        p.titleBn.toLowerCase().includes(normalizedQuery) ||
        p.communityBn.toLowerCase().includes(normalizedQuery) ||
        p.summaryBn.toLowerCase().includes(normalizedQuery) ||
        p.detailedStoryBn.some((para) => para.toLowerCase().includes(normalizedQuery)) ||
        p.miraclesBn.some((m) => m.toLowerCase().includes(normalizedQuery))
      );
    });
  }, [prophetFilter, normalizedQuery, query, bookmarkSet]);

  const filteredPlaces = useMemo(() => {
    if (!normalizedQuery) return SEERAH_HISTORICAL_PLACES;
    return SEERAH_HISTORICAL_PLACES.filter(
      (pl) =>
        pl.nameBn.toLowerCase().includes(normalizedQuery) ||
        pl.regionBn.toLowerCase().includes(normalizedQuery) ||
        pl.significanceBn.toLowerCase().includes(normalizedQuery) ||
        pl.keyEventsBn.toLowerCase().includes(normalizedQuery)
    );
  }, [normalizedQuery]);

  const speakProphetStory = (p: ProphetBioItem) => {
    const duaPart = p.prophetDua
      ? ` তাঁর কুরআনি দোয়ার অর্থ: ${p.prophetDua.meaningBn}`
      : '';
    const text = `${p.nameBn}, ${p.titleBn}। ${p.detailedStoryBn.join(' ')} বিশেষ মুজিযা: ${p.miraclesBn.join('। ')}।${duaPart} মূল শিক্ষা: ${p.keyLessonBn}`;
    handleToggleAudio(p.id, text);
  };

  const speakSeerahMilestone = (m: SeerahMilestone) => {
    const text = `${m.titleBn}। সময়কাল: ${m.periodBn}। স্থান: ${m.locationBn}। ${m.summaryBn} ${m.detailedContextBn} মূল শিক্ষা: ${m.lessonBn}`;
    handleToggleAudio(m.id, text);
  };

  return (
    <div className="space-y-5">
      <audio
        ref={audioRef}
        className="hidden"
        preload="none"
        onEnded={() => {
          const s = sessionRef.current;
          playChunkAt(playingAudioId || '', chunkIdxRef.current + 1, s);
        }}
        onError={() => {
          const s = sessionRef.current;
          void fallbackWithSystemTts(s, chunkIdxRef.current);
        }}
      />

      {/* Hero Header & Reading Progress */}
      <section className="relative overflow-hidden rounded-2xl border border-stone-200/90 dark:border-emerald-950/70 bg-white dark:bg-[#121C19] p-5 sm:p-6 space-y-4">
        <IslamicCornerFiligree tone="emerald" />

        <div className="relative flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1">
            <p className="text-xs font-medium text-emerald-700 dark:text-emerald-400">
              নবীজির (সা.) পূর্ণাঙ্গ সীরাত · ২৫ জন নবী-রাসূলের বিস্তারিত জীবনী
            </p>
            <h1 className="text-xl sm:text-2xl font-bold text-stone-900 dark:text-stone-50">
              সীরাতুন্নবী (সা.) ও নবীগণের জীবনী
            </h1>
            <p className="text-xs text-stone-500 dark:text-stone-400">
              বিস্তারিত ইতিহাস, মুজিযা, নবীগণের দোয়া, শামায়েলে নববী, বংশলতিকা ও বাংলা অডিও পাঠ
            </p>
          </div>

          <div className="rounded-xl border border-emerald-200/80 dark:border-emerald-900/60 bg-emerald-50/70 dark:bg-[#0D1A15] px-4 py-3 min-w-[230px] space-y-1.5">
            <div className="flex items-center justify-between text-xs font-medium text-emerald-900 dark:text-emerald-200">
              <span>অধ্যয়ন অগ্রগতি</span>
              <span className="tabular-nums font-bold">
                {toBengaliDigits(totalReadChapters)}/{toBengaliDigits(totalTrackableChapters)} ({toBengaliDigits(readPct)}%)
              </span>
            </div>
            <div className="h-2 w-full rounded-full bg-emerald-200/70 dark:bg-emerald-950 overflow-hidden">
              <div
                className="h-full rounded-full bg-emerald-700 dark:bg-emerald-500 transition-[width] duration-300"
                style={{width: `${readPct}%`}}
              />
            </div>
            <p className="text-[11px] text-emerald-800/80 dark:text-emerald-300/80 tabular-nums">
              সংরক্ষিত বুকমার্ক: {toBengaliDigits(progress.bookmarkIds.length)}টি
            </p>
          </div>
        </div>

        {/* 4 Clean Segmented Tabs */}
        <div className="relative flex gap-2 overflow-x-auto pb-1 -mx-1 px-1">
          {[
            {
              id: 'prophets' as SeerahTab,
              label: `নবীগণের জীবনী (${toBengaliDigits(PROPHETS_BIO.length)})`,
              icon: Users,
            },
            {
              id: 'seerah' as SeerahTab,
              label: `সীরাত টাইমলাইন (${toBengaliDigits(SEERAH_TIMELINE.length)})`,
              icon: Milestone,
            },
            {
              id: 'shamayel' as SeerahTab,
              label: 'শামায়েল, পরিবার ও সাহাবী',
              icon: HeartHandshake,
            },
            {
              id: 'places' as SeerahTab,
              label: `ঐতিহাসিক স্থান (${toBengaliDigits(SEERAH_HISTORICAL_PLACES.length)})`,
              icon: MapPin,
            },
          ].map((item) => {
            const Icon = item.icon;
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setTab(item.id);
                  setQuery('');
                }}
                className={`noor-tactile-press min-h-[44px] px-4 py-2 rounded-xl border text-xs sm:text-sm font-medium inline-flex items-center gap-2 whitespace-nowrap shrink-0 transition-colors ${
                  active
                    ? 'bg-emerald-700 border-emerald-700 text-white'
                    : 'bg-stone-50 dark:bg-[#0F1815] border-stone-200 dark:border-emerald-900/70 text-stone-700 dark:text-stone-200 hover:bg-stone-100 dark:hover:bg-[#16241E]'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>

        {/* Search bar (for Prophets, Seerah, Places) */}
        {tab !== 'shamayel' && (
          <div className="relative">
            <Search className="w-4 h-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={
                tab === 'prophets'
                  ? '২৫ জন নবীর নাম, মুজিযা, দোয়া বা কওম খুঁজুন...'
                  : tab === 'seerah'
                    ? 'সীরাতের ঘটনা, স্থান বা শিক্ষা খুঁজুন...'
                    : 'ঐতিহাসিক স্থান খুঁজুন...'
              }
              className="w-full min-h-[44px] pl-10 pr-10 rounded-xl border border-stone-200 dark:border-emerald-900/70 bg-stone-50/70 dark:bg-[#0F1815] text-xs sm:text-sm text-stone-900 dark:text-stone-100 placeholder:text-stone-400 focus:outline-none focus:ring-2 focus:ring-emerald-600/40"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery('')}
                aria-label="খোঁজ মুছুন"
                className="min-w-[40px] min-h-[40px] flex items-center justify-center absolute right-1 top-1/2 -translate-y-1/2 text-stone-400 hover:text-stone-700 dark:hover:text-stone-200"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
        )}
      </section>

      {audioError && (
        <div className="rounded-xl border border-amber-300/80 dark:border-amber-800/70 bg-amber-50 dark:bg-amber-950/40 px-4 py-3 flex items-center justify-between gap-3 text-xs text-amber-900 dark:text-amber-200">
          <span>{audioError}</span>
          <button
            type="button"
            onClick={() => setAudioError(null)}
            className="min-h-[36px] px-2 font-medium underline shrink-0"
          >
            বন্ধ করুন
          </button>
        </div>
      )}

      {/* TAB 1: 25 PROPHETS WITH DETAILED BIOGRAPHIES */}
      {tab === 'prophets' && (
        <div className="space-y-4">
          <div className="flex flex-wrap gap-2">
            {(
              [
                'সকল নবী',
                'উলুল আযম',
                'আদি ও আরব নবী',
                'বনী ইসরাইল ও শাম',
                'বুকমার্ক',
              ] as ProphetFilter[]
            ).map((filterItem) => (
              <button
                key={filterItem}
                type="button"
                onClick={() => setProphetFilter(filterItem)}
                className={`min-h-[40px] px-3.5 py-2 rounded-xl border text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
                  prophetFilter === filterItem
                    ? 'bg-emerald-700 border-emerald-700 text-white'
                    : 'bg-white dark:bg-[#121C19] border-stone-200 dark:border-emerald-900/70 text-stone-700 dark:text-stone-300'
                }`}
              >
                {filterItem}
                {filterItem === 'উলুল আযম' ? ' (৫)' : ''}
              </button>
            ))}
          </div>

          {filteredProphets.length === 0 ? (
            <div className="rounded-2xl border border-stone-200/90 dark:border-emerald-950/70 bg-white dark:bg-[#121C19] p-8 text-center space-y-2">
              <p className="text-sm font-semibold text-stone-800 dark:text-stone-200">
                কোনো নবীর জীবনী পাওয়া যায়নি
              </p>
              <p className="text-xs text-stone-500 dark:text-stone-400">
                অন্য কোনো শব্দ দিয়ে খুঁজুন অথবা ফিল্টার পরিবর্তন করুন।
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 items-start">
              {filteredProphets.map((p) => {
                const isExpanded = Boolean(expandedProphets[p.id]);
                const isRead = readSet.has(p.id);
                const isBookmarked = bookmarkSet.has(p.id);
                const isPlaying = playingAudioId === p.id;
                const isBuffering = bufferingAudioId === p.id;

                return (
                  <article
                    key={p.id}
                    className={`rounded-2xl border bg-white dark:bg-[#121C19] p-5 space-y-3.5 transition-colors ${
                      isRead
                        ? 'border-emerald-300/80 dark:border-emerald-800/70'
                        : 'border-stone-200/90 dark:border-emerald-950/70'
                    }`}
                  >
                    {/* Top Unboxed Metadata + Arabic Calligraphy */}
                    <div className="flex items-start justify-between gap-3">
                      <div className="space-y-1 min-w-0">
                        <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-stone-500 dark:text-stone-400">
                          <span className="font-semibold text-emerald-700 dark:text-emerald-400 tabular-nums">
                            {toBengaliDigits(p.order)}.
                          </span>
                          <span>{p.category}</span>
                          {p.isUlulAzm && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="font-semibold text-amber-700 dark:text-amber-300">
                                উলুল আযম রাসূল
                              </span>
                            </>
                          )}
                          {isRead && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="font-semibold text-emerald-700 dark:text-emerald-400">
                                পঠিত ✓
                              </span>
                            </>
                          )}
                        </div>
                        <h2 className="text-base sm:text-lg font-bold text-stone-900 dark:text-stone-100">
                          {p.nameBn}
                        </h2>
                        <p className="text-xs font-medium text-amber-700 dark:text-amber-300">
                          {p.titleBn}
                        </p>
                      </div>

                      <span className="font-arabic-amiri text-xl sm:text-2xl text-emerald-800 dark:text-emerald-300 text-right shrink-0 leading-relaxed">
                        {p.nameAr}
                      </span>
                    </div>

                    {/* Era & Community unboxed */}
                    <div className="text-xs text-stone-500 dark:text-stone-400 space-y-1">
                      <p className="flex items-center gap-1.5">
                        <Compass className="w-3.5 h-3.5 shrink-0" />
                        <span>কওম ও স্থান: {p.communityBn}</span>
                      </p>
                      <p className="text-[11px] text-stone-500 dark:text-stone-400">
                        সময়কাল ও অঞ্চল: {p.eraBn}
                      </p>
                    </div>

                    {/* Concise Summary */}
                    <p className="text-xs sm:text-sm text-stone-700 dark:text-stone-300 leading-relaxed">
                      {p.summaryBn}
                    </p>

                    {/* Expandable Detailed Biography, Miracles & Prophet Dua */}
                    {isExpanded && (
                      <div className="space-y-4 pt-3 border-t border-stone-100 dark:border-emerald-950/60">
                        <div className="space-y-2.5">
                          <h3 className="text-xs font-bold text-emerald-800 dark:text-emerald-300 flex items-center gap-1.5">
                            <BookOpen className="w-3.5 h-3.5" />
                            <span>বিস্তারিত জীবনবৃত্তান্ত</span>
                          </h3>
                          <div className="space-y-2.5 text-xs sm:text-[13.5px] text-stone-700 dark:text-stone-300 leading-relaxed">
                            {p.detailedStoryBn.map((para, idx) => (
                              <p key={idx}>{para}</p>
                            ))}
                          </div>
                        </div>

                        {/* Miracles */}
                        <div className="rounded-xl bg-stone-50 dark:bg-[#0D1613] border border-stone-200/80 dark:border-emerald-900/50 p-3.5 space-y-2">
                          <h3 className="text-xs font-bold text-stone-900 dark:text-stone-100 flex items-center gap-1.5">
                            <Sparkles className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
                            <span>বিশেষ মুজিযা ও বৈশিষ্ট্য</span>
                          </h3>
                          <ul className="space-y-1.5 text-xs text-stone-700 dark:text-stone-300">
                            {p.miraclesBn.map((miracle, i) => (
                              <li key={i} className="flex items-start gap-2">
                                <span className="text-emerald-700 dark:text-emerald-400 font-bold tabular-nums">
                                  {toBengaliDigits(i + 1)}.
                                </span>
                                <span>{miracle}</span>
                              </li>
                            ))}
                          </ul>
                        </div>

                        {/* Quranic Dua of the Prophet */}
                        {p.prophetDua && (
                          <div className="rounded-xl bg-emerald-50/70 dark:bg-[#0C1A15] border border-emerald-200/80 dark:border-emerald-800/60 p-4 space-y-2.5">
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-xs font-bold text-emerald-900 dark:text-emerald-200">
                                কুরআনে বর্ণিত নবীর দোয়া · {p.prophetDua.refBn}
                              </span>
                              <div className="flex items-center gap-1">
                                <button
                                  type="button"
                                  onClick={() =>
                                    void handleCopyText(
                                      `dua-${p.id}`,
                                      `${p.nameBn}-এর দোয়া\n${p.prophetDua?.arabic}\nউচ্চারণ: ${p.prophetDua?.pronunciationBn}\nঅর্থ: ${p.prophetDua?.meaningBn}\n(${p.prophetDua?.refBn})`
                                    )
                                  }
                                  className="min-h-[36px] px-2.5 rounded-lg border border-emerald-200 dark:border-emerald-800 text-[11px] font-medium text-emerald-800 dark:text-emerald-200 inline-flex items-center gap-1 hover:bg-emerald-100/70 dark:hover:bg-emerald-900/40"
                                >
                                  {copiedId === `dua-${p.id}` ? (
                                    <Check className="w-3.5 h-3.5" />
                                  ) : (
                                    <Copy className="w-3.5 h-3.5" />
                                  )}
                                  <span>{copiedId === `dua-${p.id}` ? 'কপি হয়েছে' : 'কপি'}</span>
                                </button>
                                {onShareCard && (
                                  <button
                                    type="button"
                                    onClick={() =>
                                      onShareCard({
                                        badge: `${p.nameBn}-এর দোয়া`,
                                        arabic: p.prophetDua?.arabic,
                                        bangla: p.prophetDua?.meaningBn || '',
                                        reference: p.prophetDua?.refBn || p.quranRef,
                                      })
                                    }
                                    className="min-h-[36px] px-2.5 rounded-lg border border-emerald-200 dark:border-emerald-800 text-[11px] font-medium text-emerald-800 dark:text-emerald-200 inline-flex items-center gap-1 hover:bg-emerald-100/70 dark:hover:bg-emerald-900/40"
                                  >
                                    <Share2 className="w-3.5 h-3.5" />
                                    <span>কার্ড</span>
                                  </button>
                                )}
                              </div>
                            </div>

                            <p
                              dir="rtl"
                              className="font-arabic-amiri text-xl sm:text-2xl text-emerald-950 dark:text-emerald-100 leading-loose text-right"
                            >
                              {p.prophetDua.arabic}
                            </p>
                            <p className="text-xs text-stone-600 dark:text-stone-300 italic">
                              <strong>উচ্চারণ:</strong> {p.prophetDua.pronunciationBn}
                            </p>
                            <p className="text-xs sm:text-[13px] text-emerald-950 dark:text-emerald-100 leading-relaxed">
                              <strong>অর্থ:</strong> {p.prophetDua.meaningBn}
                            </p>
                          </div>
                        )}
                      </div>
                    )}

                    {/* Key Lesson & Quran Reference Link */}
                    <div className="space-y-2.5 pt-2.5 border-t border-stone-100 dark:border-emerald-950/60">
                      <p className="text-xs text-emerald-800 dark:text-emerald-300 flex items-start gap-1.5 leading-relaxed">
                        <BookHeart className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                        <span>
                          <strong>মূল শিক্ষা:</strong> {p.keyLessonBn}
                        </span>
                      </p>

                      <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-stone-500 dark:text-stone-400">
                        <span>সূত্র: {p.quranRef}</span>
                        {onOpenSurah && (
                          <button
                            type="button"
                            onClick={() => onOpenSurah(p.linkedSurahId)}
                            className="inline-flex items-center gap-1 font-semibold text-emerald-700 dark:text-emerald-400 hover:underline min-h-[32px]"
                          >
                            <BookOpen className="w-3.5 h-3.5" />
                            <span>কুরআনে পড়ুন</span>
                          </button>
                        )}
                      </div>
                    </div>

                    {/* Bottom Action Controls (>= 44px touch targets) */}
                    <div className="flex flex-wrap items-center gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() =>
                          setExpandedProphets((prev) => ({...prev, [p.id]: !prev[p.id]}))
                        }
                        className="noor-tactile-press flex-1 min-h-[44px] px-3.5 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-medium inline-flex items-center justify-center gap-1.5 whitespace-nowrap transition-colors"
                      >
                        {isExpanded ? (
                          <>
                            <ChevronUp className="w-4 h-4" />
                            <span>সংক্ষিপ্ত করুন</span>
                          </>
                        ) : (
                          <>
                            <ChevronDown className="w-4 h-4" />
                            <span>বিস্তারিত পড়ুন</span>
                          </>
                        )}
                      </button>

                      <button
                        type="button"
                        onClick={() => speakProphetStory(p)}
                        className={`noor-tactile-press min-h-[44px] px-3.5 py-2 rounded-xl border text-xs font-medium inline-flex items-center gap-1.5 whitespace-nowrap transition-colors ${
                          isPlaying
                            ? 'bg-amber-50 dark:bg-amber-950/50 border-amber-400 dark:border-amber-700 text-amber-800 dark:text-amber-200'
                            : 'bg-stone-50 dark:bg-[#0F1815] border-stone-200 dark:border-emerald-900/70 text-stone-700 dark:text-stone-200 hover:bg-stone-100 dark:hover:bg-[#17241E]'
                        }`}
                      >
                        {isBuffering ? (
                          <Loader2 className="w-4 h-4 animate-spin" />
                        ) : isPlaying ? (
                          <Square className="w-3.5 h-3.5 fill-current" />
                        ) : (
                          <Volume2 className="w-4 h-4" />
                        )}
                        <span>{isPlaying ? 'থামান' : 'শুনুন'}</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => toggleReadId(p.id)}
                        aria-label={isRead ? 'পঠিত তালিকা থেকে সরান' : 'পঠিত হিসেবে চিহ্নিত করুন'}
                        className={`min-h-[44px] px-3 py-2 rounded-xl border text-xs font-medium inline-flex items-center gap-1 whitespace-nowrap transition-colors ${
                          isRead
                            ? 'bg-emerald-50 dark:bg-emerald-950/60 border-emerald-400 dark:border-emerald-700 text-emerald-800 dark:text-emerald-200'
                            : 'bg-stone-50 dark:bg-[#0F1815] border-stone-200 dark:border-emerald-900/70 text-stone-600 dark:text-stone-300'
                        }`}
                      >
                        <CheckCircle2 className="w-4 h-4" />
                        <span>{isRead ? 'পঠিত' : 'পড়েছি'}</span>
                      </button>

                      {onShareCard && (
                        <button
                          type="button"
                          onClick={() =>
                            onShareCard({
                              badge: `নবীগণের জীবনী · ${p.nameBn}`,
                              arabic: p.prophetDua?.arabic,
                              bangla: p.keyLessonBn,
                              reference: p.quranRef,
                            })
                          }
                          aria-label={`${p.nameBn}-এর শিক্ষা কার্ড শেয়ার`}
                          className="noor-tactile-press min-h-[44px] px-3 py-2 rounded-xl border border-stone-200 dark:border-emerald-900/70 bg-stone-50 dark:bg-[#0F1815] text-xs font-medium text-stone-700 dark:text-stone-200 inline-flex items-center gap-1.5 whitespace-nowrap"
                        >
                          <Share2 className="w-3.5 h-3.5" />
                          <span>কার্ড</span>
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={() => toggleBookmarkId(p.id)}
                        aria-label={isBookmarked ? 'বুকমার্ক সরান' : 'বুকমার্ক করুন'}
                        className={`min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl border transition-colors ${
                          isBookmarked
                            ? 'bg-amber-50 dark:bg-amber-950/50 border-amber-400 dark:border-amber-700 text-amber-700 dark:text-amber-300'
                            : 'bg-stone-50 dark:bg-[#0F1815] border-stone-200 dark:border-emerald-900/70 text-stone-500 dark:text-stone-400'
                        }`}
                      >
                        <Bookmark className={`w-4 h-4 ${isBookmarked ? 'fill-current' : ''}`} />
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* TAB 2: SEERAH TIMELINE (22 CHAPTERS) */}
      {tab === 'seerah' && (
        <div className="space-y-4">
          <div className="flex flex-wrap gap-2">
            {(['সকল যুগ', 'মাক্কী যুগ', 'মাদানী যুগ', 'বুকমার্ক'] as EraFilter[]).map(
              (item) => (
                <button
                  key={item}
                  type="button"
                  onClick={() => setEra(item)}
                  className={`min-h-[40px] px-3.5 py-2 rounded-xl border text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
                    era === item
                      ? 'bg-emerald-700 border-emerald-700 text-white'
                      : 'bg-white dark:bg-[#121C19] border-stone-200 dark:border-emerald-900/70 text-stone-700 dark:text-stone-300'
                  }`}
                >
                  {item}
                </button>
              )
            )}
          </div>

          {filteredMilestones.length === 0 ? (
            <div className="rounded-2xl border border-stone-200/90 dark:border-emerald-950/70 bg-white dark:bg-[#121C19] p-8 text-center text-sm text-stone-600 dark:text-stone-300">
              সীরাত টাইমলাইনে কোনো অধ্যায় পাওয়া যায়নি।
            </div>
          ) : (
            <div className="relative space-y-4 pl-4 sm:pl-6 before:content-[''] before:absolute before:left-1.5 sm:before:left-2.5 before:top-3 before:bottom-3 before:w-0.5 before:bg-emerald-200 dark:before:bg-emerald-900">
              {filteredMilestones.map((m, idx) => {
                const isExpanded = Boolean(expandedMilestones[m.id]);
                const isRead = readSet.has(m.id);
                const isBookmarked = bookmarkSet.has(m.id);
                const isPlaying = playingAudioId === m.id;
                const isBuffering = bufferingAudioId === m.id;

                return (
                  <article
                    key={m.id}
                    className={`relative rounded-2xl border bg-white dark:bg-[#121C19] p-5 space-y-3 ${
                      isRead
                        ? 'border-emerald-300/80 dark:border-emerald-800/70'
                        : 'border-stone-200/90 dark:border-emerald-950/70'
                    }`}
                  >
                    <span
                      aria-hidden="true"
                      className={`absolute -left-[22px] sm:-left-[26px] top-6 w-3.5 h-3.5 rounded-full border-2 border-white dark:border-[#0B1210] ${
                        m.era === 'মাক্কী যুগ' ? 'bg-amber-500' : 'bg-emerald-600'
                      }`}
                    />
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-stone-500 dark:text-stone-400">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="font-semibold text-emerald-700 dark:text-emerald-400 tabular-nums">
                          {toBengaliDigits(idx + 1)}. {m.era}
                        </span>
                        {m.subPhaseBn && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span>{m.subPhaseBn}</span>
                          </>
                        )}
                        <span aria-hidden="true">·</span>
                        <span>{m.periodBn}</span>
                        {isRead && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="font-semibold text-emerald-700 dark:text-emerald-400">
                              পঠিত ✓
                            </span>
                          </>
                        )}
                      </div>
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="w-3.5 h-3.5" />
                        {m.locationBn}
                      </span>
                    </div>

                    <h2 className="text-base sm:text-lg font-bold text-stone-900 dark:text-stone-100">
                      {m.titleBn}
                    </h2>

                    <p className="text-xs sm:text-sm text-stone-700 dark:text-stone-300 leading-relaxed">
                      {m.summaryBn}
                    </p>

                    {isExpanded && (
                      <div className="space-y-3 pt-2.5 border-t border-stone-100 dark:border-emerald-950/60">
                        <div className="space-y-1.5">
                          <p className="text-xs font-bold text-emerald-800 dark:text-emerald-300">
                            বিস্তারিত পটভূমি ও ঘটনাপ্রবাহ
                          </p>
                          <p className="text-xs sm:text-[13.5px] text-stone-700 dark:text-stone-300 leading-relaxed">
                            {m.detailedContextBn}
                          </p>
                        </div>
                        <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-stone-500 dark:text-stone-400">
                          <span>দলিল ও সূত্র: {m.evidenceBn}</span>
                          {m.linkedSurahId && onOpenSurah && (
                            <button
                              type="button"
                              onClick={() => onOpenSurah(m.linkedSurahId!)}
                              className="inline-flex items-center gap-1 font-semibold text-emerald-700 dark:text-emerald-400 hover:underline min-h-[32px]"
                            >
                              <BookOpen className="w-3.5 h-3.5" />
                              <span>প্রাসঙ্গিক সূরা পড়ুন</span>
                            </button>
                          )}
                        </div>
                      </div>
                    )}

                    <p className="rounded-xl bg-emerald-50/70 dark:bg-[#0E1A16] border border-emerald-200/70 dark:border-emerald-900/60 px-3.5 py-2.5 text-xs text-emerald-900 dark:text-emerald-200 leading-relaxed">
                      <strong>শিক্ষা:</strong> {m.lessonBn}
                    </p>

                    <div className="flex flex-wrap items-center gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() =>
                          setExpandedMilestones((prev) => ({...prev, [m.id]: !prev[m.id]}))
                        }
                        className="noor-tactile-press min-h-[44px] px-4 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-medium inline-flex items-center gap-1.5 whitespace-nowrap transition-colors"
                      >
                        {isExpanded ? (
                          <>
                            <ChevronUp className="w-4 h-4" />
                            <span>সংক্ষিপ্ত করুন</span>
                          </>
                        ) : (
                          <>
                            <ChevronDown className="w-4 h-4" />
                            <span>বিস্তারিত পড়ুন</span>
                          </>
                        )}
                      </button>

                      <button
                        type="button"
                        onClick={() => speakSeerahMilestone(m)}
                        className={`noor-tactile-press min-h-[44px] px-3.5 py-2 rounded-xl border text-xs font-medium inline-flex items-center gap-1.5 whitespace-nowrap transition-colors ${
                          isPlaying
                            ? 'bg-amber-50 dark:bg-amber-950/50 border-amber-400 dark:border-amber-700 text-amber-800 dark:text-amber-200'
                            : 'bg-stone-50 dark:bg-[#0F1815] border-stone-200 dark:border-emerald-900/70 text-stone-700 dark:text-stone-200'
                        }`}
                      >
                        {isBuffering ? (
                          <Loader2 className="w-4 h-4 animate-spin" />
                        ) : isPlaying ? (
                          <Square className="w-3.5 h-3.5 fill-current" />
                        ) : (
                          <Volume2 className="w-4 h-4" />
                        )}
                        <span>{isPlaying ? 'থামান' : 'অডিও শুনুন'}</span>
                      </button>

                      {onShareCard && (
                        <button
                          type="button"
                          onClick={() =>
                            onShareCard({
                              badge: `সীরাতুন্নবী (সা.) · ${m.era}`,
                              bangla: `${m.titleBn}\n\n${m.lessonBn}`,
                              reference: m.evidenceBn,
                            })
                          }
                          className="min-h-[44px] px-3 py-2 rounded-xl border border-stone-200 dark:border-emerald-900/70 bg-stone-50 dark:bg-[#0F1815] text-xs font-medium text-stone-700 dark:text-stone-200 inline-flex items-center gap-1.5 whitespace-nowrap"
                        >
                          <Share2 className="w-3.5 h-3.5" />
                          <span>শেয়ার</span>
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={() => toggleReadId(m.id)}
                        className={`min-h-[44px] px-3 py-2 rounded-xl border text-xs font-medium inline-flex items-center gap-1 whitespace-nowrap ${
                          isRead
                            ? 'bg-emerald-50 dark:bg-emerald-950/60 border-emerald-400 dark:border-emerald-700 text-emerald-800 dark:text-emerald-200'
                            : 'bg-stone-50 dark:bg-[#0F1815] border-stone-200 dark:border-emerald-900/70 text-stone-600 dark:text-stone-300'
                        }`}
                      >
                        <CheckCircle2 className="w-4 h-4" />
                        <span>{isRead ? 'পঠিত' : 'পড়েছি'}</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => toggleBookmarkId(m.id)}
                        aria-label="বুকমার্ক"
                        className={`min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl border ${
                          isBookmarked
                            ? 'bg-amber-50 dark:bg-amber-950/50 border-amber-400 dark:border-amber-700 text-amber-700 dark:text-amber-300'
                            : 'bg-stone-50 dark:bg-[#0F1815] border-stone-200 dark:border-emerald-900/70 text-stone-500 dark:text-stone-400'
                        }`}
                      >
                        <Bookmark className={`w-4 h-4 ${isBookmarked ? 'fill-current' : ''}`} />
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* TAB 3: SHAMAYEL, LINEAGE, FAMILY & SAHABA */}
      {tab === 'shamayel' && (
        <div className="space-y-6">
          <div className="flex flex-wrap gap-2">
            {(
              [
                {id: 'all', label: 'সব দেখুন'},
                {id: 'traits', label: `শামায়েলে নববী (${toBengaliDigits(SHAMAYEL_PROPHET_TRAITS.length)})`},
                {id: 'lineage', label: 'নববী বংশলতিকা'},
                {id: 'family', label: 'উম্মাহাতুল মুমিনীন ও সন্তান'},
                {id: 'sahaba', label: `প্রিয় সাহাবী (${toBengaliDigits(SAHABA_PROFILES.length)})`},
              ] as Array<{id: ShamayelSubFilter; label: string}>
            ).map((btn) => (
              <button
                key={btn.id}
                type="button"
                onClick={() => setShamayelSection(btn.id)}
                className={`min-h-[40px] px-3.5 py-2 rounded-xl border text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
                  shamayelSection === btn.id
                    ? 'bg-emerald-700 border-emerald-700 text-white'
                    : 'bg-white dark:bg-[#121C19] border-stone-200 dark:border-emerald-900/70 text-stone-700 dark:text-stone-300'
                }`}
              >
                {btn.label}
              </button>
            ))}
          </div>

          {/* 3A: Shamayel-e-Nabawi */}
          {(shamayelSection === 'all' || shamayelSection === 'traits') && (
            <section className="space-y-3">
              <div>
                <h2 className="text-base sm:text-lg font-bold text-stone-900 dark:text-stone-100">
                  শামায়েলে নববী (সা.) — নবীজির চরিত্র ও দৈনন্দিন আদর্শ
                </h2>
                <p className="text-xs text-stone-500 dark:text-stone-400">
                  শামায়েলে তিরমিযী ও সহীহ হাদীসের আলোকে প্রিয় নবী (সা.)-এর অভ্যাস ও অনুসরণীয় সুন্নাহ
                </p>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {SHAMAYEL_PROPHET_TRAITS.map((trait) => (
                  <article
                    key={trait.id}
                    className="rounded-2xl border border-stone-200/90 dark:border-emerald-950/70 bg-white dark:bg-[#121C19] p-5 flex flex-col justify-between gap-3"
                  >
                    <div className="space-y-2">
                      <p className="text-[11px] font-medium text-emerald-700 dark:text-emerald-400">
                        {trait.aspectBn} · {trait.referenceBn}
                      </p>
                      <h3 className="text-base font-bold text-stone-900 dark:text-stone-100">
                        {trait.titleBn}
                      </h3>
                      <p className="text-xs sm:text-sm text-stone-700 dark:text-stone-300 leading-relaxed">
                        {trait.descriptionBn}
                      </p>
                    </div>

                    <div className="space-y-2.5">
                      <p className="rounded-xl bg-emerald-50/70 dark:bg-[#0E1A16] border border-emerald-200/70 dark:border-emerald-900/60 px-3.5 py-2.5 text-xs text-emerald-900 dark:text-emerald-200">
                        <strong>আমাদের করণীয়:</strong> {trait.sunnahPracticeBn}
                      </p>
                      <div className="flex items-center justify-end gap-2">
                        <button
                          type="button"
                          onClick={() =>
                            handleToggleAudio(
                              trait.id,
                              `${trait.titleBn}। ${trait.descriptionBn} আমাদের করণীয়: ${trait.sunnahPracticeBn}`
                            )
                          }
                          className="min-h-[38px] px-3 py-1.5 rounded-lg border border-stone-200 dark:border-emerald-900/70 text-xs font-medium text-stone-700 dark:text-stone-200 inline-flex items-center gap-1.5"
                        >
                          {playingAudioId === trait.id ? (
                            <Square className="w-3 h-3 fill-current" />
                          ) : (
                            <Volume2 className="w-3.5 h-3.5" />
                          )}
                          <span>{playingAudioId === trait.id ? 'থামান' : 'শুনুন'}</span>
                        </button>
                        {onShareCard && (
                          <button
                            type="button"
                            onClick={() =>
                              onShareCard({
                                badge: `শামায়েলে নববী (সা.) · ${trait.aspectBn}`,
                                bangla: `${trait.titleBn}\n${trait.descriptionBn}`,
                                reference: trait.referenceBn,
                              })
                            }
                            className="min-h-[38px] px-3 py-1.5 rounded-lg border border-stone-200 dark:border-emerald-900/70 text-xs font-medium text-stone-700 dark:text-stone-200 inline-flex items-center gap-1.5"
                          >
                            <Share2 className="w-3.5 h-3.5" />
                            <span>কার্ড</span>
                          </button>
                        )}
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            </section>
          )}

          {/* 3B: Prophetic Lineage Chain */}
          {(shamayelSection === 'all' || shamayelSection === 'lineage') && (
            <section className="rounded-2xl border border-stone-200/90 dark:border-emerald-950/70 bg-white dark:bg-[#121C19] p-5 sm:p-6 space-y-4">
              <div className="flex items-center gap-2">
                <GitBranch className="w-5 h-5 text-emerald-700 dark:text-emerald-400" />
                <div>
                  <h2 className="text-base sm:text-lg font-bold text-stone-900 dark:text-stone-100">
                    পবিত্র নববী বংশলতিকা (নসবনামা)
                  </h2>
                  <p className="text-xs text-stone-500 dark:text-stone-400">
                    হযরত আদম (আ.) ও ইবরাহিম (আ.) থেকে প্রিয় নবী মুহাম্মদ (সা.) পর্যন্ত পবিত্র ধারা
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {PROPHET_LINEAGE_CHAIN.map((node, idx) => (
                  <div
                    key={idx}
                    className="rounded-xl border border-stone-200/80 dark:border-emerald-900/60 bg-stone-50/70 dark:bg-[#0D1613] p-3.5 space-y-1"
                  >
                    <div className="flex items-center justify-between gap-2 text-[11px] text-stone-500 dark:text-stone-400">
                      <span className="font-semibold text-emerald-700 dark:text-emerald-400 tabular-nums">
                        {toBengaliDigits(idx + 1)}. {node.generationBn}
                      </span>
                      <span className="font-arabic-amiri text-sm text-emerald-800 dark:text-emerald-300">
                        {node.nameAr}
                      </span>
                    </div>
                    <p className="text-sm font-bold text-stone-900 dark:text-stone-100">
                      {node.nameBn}
                    </p>
                    <p className="text-xs text-stone-600 dark:text-stone-400">{node.noteBn}</p>
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* 3C: Prophet Family (Mothers of Believers & Children) */}
          {(shamayelSection === 'all' || shamayelSection === 'family') && (
            <section className="space-y-3">
              <div>
                <h2 className="text-base sm:text-lg font-bold text-stone-900 dark:text-stone-100">
                  উম্মাহাতুল মুমিনীন ও নবীজির (সা.) পরিবার
                </h2>
                <p className="text-xs text-stone-500 dark:text-stone-400">
                  পবিত্র আহলে বাইত, মহীয়সী স্ত্রীগণ এবং নবীজির (সা.) সন্তান-সন্ততির পরিচিতি
                </p>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                {PROPHET_FAMILY_MEMBERS.map((member) => (
                  <article
                    key={member.id}
                    className="rounded-2xl border border-stone-200/90 dark:border-emerald-950/70 bg-white dark:bg-[#121C19] p-4 space-y-1.5"
                  >
                    <p className="text-[11px] font-semibold text-amber-700 dark:text-amber-300">
                      {member.group} · {member.relationBn}
                    </p>
                    <h3 className="text-sm sm:text-base font-bold text-stone-900 dark:text-stone-100">
                      {member.nameBn}
                    </h3>
                    <p className="text-xs text-stone-600 dark:text-stone-300 leading-relaxed">
                      {member.highlightBn}
                    </p>
                  </article>
                ))}
              </div>
            </section>
          )}

          {/* 3D: Sahaba Profiles */}
          {(shamayelSection === 'all' || shamayelSection === 'sahaba') && (
            <section className="space-y-3">
              <div>
                <h2 className="text-base sm:text-lg font-bold text-stone-900 dark:text-stone-100">
                  আশারায়ে মুবাশশারা ও প্রসিদ্ধ সাহাবীগণ (রা.)
                </h2>
                <p className="text-xs text-stone-500 dark:text-stone-400">
                  ইসলামের ভিত্তি স্থাপন ও কুরআন-সুন্নাহ সংরক্ষণে যাঁদের ত্যাগ চিরস্মরণীয়
                </p>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {SAHABA_PROFILES.map((sahabi) => (
                  <article
                    key={sahabi.id}
                    className="rounded-2xl border border-stone-200/90 dark:border-emerald-950/70 bg-white dark:bg-[#121C19] p-5 space-y-2.5"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className="text-[11px] text-stone-500 dark:text-stone-400">
                          {sahabi.eraNoteBn}
                        </p>
                        <h3 className="text-base font-bold text-stone-900 dark:text-stone-100 mt-0.5">
                          {sahabi.nameBn}
                        </h3>
                        <p className="text-xs font-medium text-emerald-700 dark:text-emerald-400">
                          {sahabi.titleBn}
                        </p>
                      </div>
                      <span className="font-arabic-amiri text-base sm:text-lg text-emerald-800 dark:text-emerald-300 text-right shrink-0">
                        {sahabi.nameAr}
                      </span>
                    </div>
                    <p className="text-xs sm:text-sm text-stone-700 dark:text-stone-300 leading-relaxed">
                      {sahabi.summaryBn}
                    </p>
                    <p className="rounded-xl bg-stone-50 dark:bg-[#0D1613] border border-stone-200/70 dark:border-emerald-900/50 px-3.5 py-2 text-xs text-stone-700 dark:text-stone-300">
                      <strong>মূল অবদান:</strong> {sahabi.keyContributionBn}
                    </p>
                  </article>
                ))}
              </div>
            </section>
          )}
        </div>
      )}

      {/* TAB 4: HISTORICAL SEERAH PLACES */}
      {tab === 'places' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredPlaces.map((pl, idx) => (
            <article
              key={pl.id}
              className="rounded-2xl border border-stone-200/90 dark:border-emerald-950/70 bg-white dark:bg-[#121C19] p-5 flex flex-col justify-between gap-3"
            >
              <div className="space-y-2.5">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-[11px] font-medium text-emerald-700 dark:text-emerald-400 tabular-nums">
                      {toBengaliDigits(idx + 1)}. {pl.regionBn}
                    </p>
                    <h2 className="text-base sm:text-lg font-bold text-stone-900 dark:text-stone-100 mt-0.5">
                      {pl.nameBn}
                    </h2>
                  </div>
                  <span className="font-arabic-amiri text-lg sm:text-xl text-emerald-800 dark:text-emerald-300 text-right shrink-0">
                    {pl.nameAr}
                  </span>
                </div>
                <p className="text-xs sm:text-sm text-stone-700 dark:text-stone-300 leading-relaxed">
                  {pl.significanceBn}
                </p>
              </div>

              <div className="space-y-2 pt-2.5 border-t border-stone-100 dark:border-emerald-950/60">
                <p className="rounded-xl bg-emerald-50/70 dark:bg-[#0E1A16] border border-emerald-200/70 dark:border-emerald-900/60 px-3.5 py-2.5 text-xs text-emerald-900 dark:text-emerald-200">
                  <strong>প্রধান ঘটনাবলি:</strong> {pl.keyEventsBn}
                </p>
                <p className="text-[11px] text-stone-500 dark:text-stone-400">
                  সূত্র: {pl.quranOrHadithRefBn}
                </p>
              </div>
            </article>
          ))}
        </div>
      )}

      {/* Quiz Loop CTA Banner */}
      {onOpenSeerahQuiz && (
        <section className="relative overflow-hidden rounded-2xl border border-emerald-200/90 dark:border-emerald-900/70 bg-gradient-to-br from-emerald-50 to-white dark:from-[#0E1E18] dark:to-[#121C19] p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <IslamicCornerFiligree tone="gold" />
          <div className="relative space-y-1">
            <p className="text-xs font-semibold text-emerald-700 dark:text-emerald-400">
              জ্ঞান যাচাই করুন
            </p>
            <h3 className="text-base sm:text-lg font-bold text-stone-900 dark:text-stone-100">
              সীরাত ও নবীগণের জীবনী কুইজ খেলুন
            </h3>
            <p className="text-xs text-stone-600 dark:text-stone-300">
              পড়া অধ্যায়গুলো কতটা মনে রইল—সহজ প্রশ্নোত্তরে নিজের জ্ঞান যাচাই করে নিন।
            </p>
          </div>
          <button
            type="button"
            onClick={onOpenSeerahQuiz}
            className="noor-tactile-press relative min-h-[44px] px-5 py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-2 whitespace-nowrap shrink-0 transition-colors"
          >
            <HelpCircle className="w-4 h-4" />
            <span>সীরাত কুইজ শুরু করুন</span>
          </button>
        </section>
      )}
    </div>
  );
};
