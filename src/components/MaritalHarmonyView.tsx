import React, {useEffect, useMemo, useRef, useState} from 'react';
import {
  AlertTriangle,
  Bookmark,
  BookOpen,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Copy,
  HandHeart,
  HeartHandshake,
  Loader2,
  RotateCcw,
  Scale,
  Search,
  Share2,
  ShieldAlert,
  Sparkles,
  Square,
  Volume2,
  X,
} from 'lucide-react';
import {
  ConflictTopicCategory,
  MARITAL_CHECKLIST_HABITS,
  MARITAL_CONFLICT_AND_MASAIL,
  MARITAL_DUAS,
  MARITAL_FOUNDATIONS,
  MaritalConflictGuideItem,
  MaritalDuaItem,
  MaritalFoundationItem,
  SPOUSE_RIGHTS,
  SpouseRightCategory,
  SpouseRightItem,
} from '../data/maritalHarmonyData';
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
import {AdBanner} from './AdBanner';
import {IslamicCornerFiligree} from './IslamicCornerFiligree';

type MaritalTab = 'foundations' | 'rights' | 'conflicts' | 'duas' | 'checklist';
type RightFilter = 'সকল দায়িত্ব' | SpouseRightCategory | 'বুকমার্ক';
type ConflictFilter = 'সকল বিষয়' | ConflictTopicCategory | 'বুকমার্ক';

export const MARITAL_PROGRESS_STORAGE_KEY = 'noor_marital_progress_v1';

interface MaritalProgressState {
  readIds: string[];
  bookmarkIds: string[];
  checkedHabitIds: string[];
  checklistDateKey: string;
}

function getLocalDateKey(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function loadMaritalProgress(): MaritalProgressState {
  const todayKey = getLocalDateKey();
  try {
    const raw = localStorage.getItem(MARITAL_PROGRESS_STORAGE_KEY);
    if (!raw) {
      return {readIds: [], bookmarkIds: [], checkedHabitIds: [], checklistDateKey: todayKey};
    }
    const parsed = JSON.parse(raw) as Partial<MaritalProgressState>;
    const savedDate =
      typeof parsed.checklistDateKey === 'string' ? parsed.checklistDateKey : todayKey;
    const isSameDay = savedDate === todayKey;
    return {
      readIds: Array.isArray(parsed.readIds)
        ? parsed.readIds.filter((x): x is string => typeof x === 'string')
        : [],
      bookmarkIds: Array.isArray(parsed.bookmarkIds)
        ? parsed.bookmarkIds.filter((x): x is string => typeof x === 'string')
        : [],
      checkedHabitIds:
        isSameDay && Array.isArray(parsed.checkedHabitIds)
          ? parsed.checkedHabitIds.filter((x): x is string => typeof x === 'string')
          : [],
      checklistDateKey: todayKey,
    };
  } catch {
    return {readIds: [], bookmarkIds: [], checkedHabitIds: [], checklistDateKey: todayKey};
  }
}

function saveMaritalProgress(next: MaritalProgressState): void {
  try {
    localStorage.setItem(MARITAL_PROGRESS_STORAGE_KEY, JSON.stringify(next));
  } catch {
    // ignore storage quota errors
  }
}

interface MaritalHarmonyViewProps {
  initialSearchQuery?: string;
  onShareCard?: (payload: ShareCardPayload) => void;
  onOpenMasail?: () => void;
}

export const MaritalHarmonyView: React.FC<MaritalHarmonyViewProps> = ({
  initialSearchQuery,
  onShareCard,
  onOpenMasail,
}) => {
  const [tab, setTab] = useState<MaritalTab>('foundations');
  const [query, setQuery] = useState(() => initialSearchQuery || '');
  const [rightFilter, setRightFilter] = useState<RightFilter>('সকল দায়িত্ব');
  const [conflictFilter, setConflictFilter] = useState<ConflictFilter>('সকল বিষয়');
  const [expandedItems, setExpandedItems] = useState<Record<string, boolean>>({
    mf1: true,
    mc1: true,
  });
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [progress, setProgress] = useState<MaritalProgressState>(() => loadMaritalProgress());

  // Audio narration state
  const [playingAudioId, setPlayingAudioId] = useState<string | null>(null);
  const [bufferingAudioId, setBufferingAudioId] = useState<string | null>(null);
  const [audioError, setAudioError] = useState<string | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const sessionRef = useRef(0);
  const chunksRef = useRef<string[]>([]);
  const chunkIdxRef = useRef(0);
  const fallbackGuardRef = useRef('');

  useEffect(() => {
    if (initialSearchQuery) {
      setQuery(initialSearchQuery);
    }
  }, [initialSearchQuery]);

  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key === MARITAL_PROGRESS_STORAGE_KEY) {
        setProgress(loadMaritalProgress());
      }
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  const readSet = useMemo(() => new Set(progress.readIds), [progress.readIds]);
  const bookmarkSet = useMemo(() => new Set(progress.bookmarkIds), [progress.bookmarkIds]);
  const checkedHabitSet = useMemo(
    () => new Set(progress.checkedHabitIds),
    [progress.checkedHabitIds]
  );

  const markAsRead = (id: string) => {
    setProgress((prev) => {
      if (prev.readIds.includes(id)) return prev;
      const next = {...prev, readIds: [...prev.readIds, id]};
      saveMaritalProgress(next);
      return next;
    });
  };

  const toggleBookmark = (id: string) => {
    setProgress((prev) => {
      const exists = prev.bookmarkIds.includes(id);
      const next = {
        ...prev,
        bookmarkIds: exists
          ? prev.bookmarkIds.filter((item) => item !== id)
          : [...prev.bookmarkIds, id],
      };
      saveMaritalProgress(next);
      return next;
    });
  };

  const toggleHabitCheck = (habitId: string) => {
    const todayKey = getLocalDateKey();
    setProgress((prev) => {
      const baseChecked = prev.checklistDateKey === todayKey ? prev.checkedHabitIds : [];
      const exists = baseChecked.includes(habitId);
      const nextChecked = exists
        ? baseChecked.filter((item) => item !== habitId)
        : [...baseChecked, habitId];
      const next: MaritalProgressState = {
        ...prev,
        checkedHabitIds: nextChecked,
        checklistDateKey: todayKey,
      };
      saveMaritalProgress(next);
      return next;
    });
  };

  const resetChecklist = () => {
    const todayKey = getLocalDateKey();
    setProgress((prev) => {
      const next: MaritalProgressState = {
        ...prev,
        checkedHabitIds: [],
        checklistDateKey: todayKey,
      };
      saveMaritalProgress(next);
      return next;
    });
  };

  const toggleExpanded = (id: string) => {
    setExpandedItems((prev) => {
      const nextOpen = !prev[id];
      if (nextOpen) {
        markAsRead(id);
      }
      return {...prev, [id]: nextOpen};
    });
  };

  const stopAudio = () => {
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

  useEffect(() => {
    stopAudio();
  }, [tab]);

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
          'বাংলা অডিও চালু করা যায়নি; অনুগ্রহ করে ইন্টারনেট সংযোগ বা ডিভাইসের বাংলা ভয়েস পরীক্ষা করুন।'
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
    const cachedSrc = peekWebBanglaChunkSync(chunk);
    const src = cachedSrc || buildWebBanglaTtsUrl(chunk);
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
    const playPromise = audio.play();
    if (playPromise && typeof playPromise.then === 'function') {
      playPromise
        .then(() => {
          if (sessionRef.current === session) {
            setBufferingAudioId(null);
          }
        })
        .catch((err) => {
          if ((err as DOMException)?.name === 'AbortError') return;
          void fallbackWithSystemTts(session, idx);
        });
    } else {
      setBufferingAudioId(null);
    }
  };

  const handleToggleAudio = (itemId: string, narrationText: string) => {
    if (playingAudioId === itemId) {
      stopAudio();
      return;
    }

    stopAudio();
    markAsRead(itemId);
    const session = ++sessionRef.current;
    setAudioError(null);
    setPlayingAudioId(itemId);

    const chunks = splitBengaliTtsChunks(narrationText, 175);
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
          if (i === 0) {
            setBufferingAudioId(itemId);
          }
          const spinTimer = window.setTimeout(() => {
            if (sessionRef.current === session) {
              setBufferingAudioId(null);
            }
          }, 260);
          const ok = await speakNativeTts(chunks[i], 'bn-BD', 0.96);
          window.clearTimeout(spinTimer);
          if (sessionRef.current !== session) return;
          setBufferingAudioId(null);
          if (!ok) {
            await fallbackWithSystemTts(session, i);
            return;
          }
        }
        if (sessionRef.current === session) {
          setBufferingAudioId(null);
          setPlayingAudioId(null);
        }
      })();
      return;
    }

    playChunkAt(itemId, 0, session);
  };

  const handleCopyText = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 2000);
    } catch {
      // ignore clipboard errors
    }
  };

  const normalizedQuery = query.trim().toLowerCase();

  const totalTrackableChapters =
    MARITAL_FOUNDATIONS.length +
    SPOUSE_RIGHTS.length +
    MARITAL_CONFLICT_AND_MASAIL.length +
    MARITAL_DUAS.length;
  const totalReadChapters = progress.readIds.length;
  const readPct =
    totalTrackableChapters > 0
      ? Math.min(100, Math.round((totalReadChapters / totalTrackableChapters) * 100))
      : 0;

  const filteredFoundations = useMemo(() => {
    if (!normalizedQuery) return MARITAL_FOUNDATIONS;
    return MARITAL_FOUNDATIONS.filter(
      (item) =>
        item.titleBn.toLowerCase().includes(normalizedQuery) ||
        item.tagBn.toLowerCase().includes(normalizedQuery) ||
        item.summaryBn.toLowerCase().includes(normalizedQuery) ||
        item.detailedGuideBn.some((p) => p.toLowerCase().includes(normalizedQuery)) ||
        item.practicalTipBn.toLowerCase().includes(normalizedQuery)
    );
  }, [normalizedQuery]);

  const filteredRights = useMemo(() => {
    return SPOUSE_RIGHTS.filter((item) => {
      if (rightFilter === 'বুকমার্ক' && !bookmarkSet.has(item.id)) return false;
      if (
        rightFilter !== 'সকল দায়িত্ব' &&
        rightFilter !== 'বুকমার্ক' &&
        item.category !== rightFilter
      ) {
        return false;
      }
      if (!normalizedQuery) return true;
      return (
        item.titleBn.toLowerCase().includes(normalizedQuery) ||
        item.summaryBn.toLowerCase().includes(normalizedQuery) ||
        item.modernPitfallBn.toLowerCase().includes(normalizedQuery) ||
        item.islamicSolutionBn.toLowerCase().includes(normalizedQuery) ||
        item.evidenceBn.toLowerCase().includes(normalizedQuery)
      );
    });
  }, [rightFilter, normalizedQuery, bookmarkSet]);

  const filteredConflicts = useMemo(() => {
    return MARITAL_CONFLICT_AND_MASAIL.filter((item) => {
      if (conflictFilter === 'বুকমার্ক' && !bookmarkSet.has(item.id)) return false;
      if (
        conflictFilter !== 'সকল বিষয়' &&
        conflictFilter !== 'বুকমার্ক' &&
        item.category !== conflictFilter
      ) {
        return false;
      }
      if (!normalizedQuery) return true;
      return (
        item.titleBn.toLowerCase().includes(normalizedQuery) ||
        item.modernRealityBn.toLowerCase().includes(normalizedQuery) ||
        item.solutionStepsBn.some((s) => s.toLowerCase().includes(normalizedQuery)) ||
        item.evidenceBn.toLowerCase().includes(normalizedQuery)
      );
    });
  }, [conflictFilter, normalizedQuery, bookmarkSet]);

  const filteredDuas = useMemo(() => {
    if (!normalizedQuery) return MARITAL_DUAS;
    return MARITAL_DUAS.filter(
      (item) =>
        item.titleBn.toLowerCase().includes(normalizedQuery) ||
        item.occasionBn.toLowerCase().includes(normalizedQuery) ||
        item.pronunciationBn.toLowerCase().includes(normalizedQuery) ||
        item.meaningBn.toLowerCase().includes(normalizedQuery) ||
        item.virtueBn.toLowerCase().includes(normalizedQuery)
    );
  }, [normalizedQuery]);

  const speakFoundation = (item: MaritalFoundationItem) => {
    const quotePart = item.quoteMeaningBn ? ` মূল বাণী: ${item.quoteMeaningBn}।` : '';
    const text = `${item.titleBn}।${quotePart} ${item.summaryBn} ${item.detailedGuideBn.join(' ')} বাস্তব করণীয়: ${item.practicalTipBn}`;
    handleToggleAudio(item.id, text);
  };

  const speakRight = (item: SpouseRightItem) => {
    const text = `${item.category}। ${item.titleBn}। ${item.summaryBn} বর্তমান ভুল প্রবণতা: ${item.modernPitfallBn} ইসলামী সমাধান: ${item.islamicSolutionBn}`;
    handleToggleAudio(item.id, text);
  };

  const speakConflict = (item: MaritalConflictGuideItem) => {
    const text = `${item.titleBn}। বর্তমান বাস্তবতা: ${item.modernRealityBn} করণীয় ও সমাধান: ${item.solutionStepsBn.join(' ')}`;
    handleToggleAudio(item.id, text);
  };

  const speakDua = (item: MaritalDuaItem) => {
    const text = `${item.titleBn}। উচ্চারণ: ${item.pronunciationBn} অর্থ: ${item.meaningBn} ফজিলত: ${item.virtueBn}`;
    handleToggleAudio(item.id, text);
  };

  const checklistCompletedCount = MARITAL_CHECKLIST_HABITS.filter((h) =>
    checkedHabitSet.has(h.id)
  ).length;
  const checklistPct = Math.round(
    (checklistCompletedCount / MARITAL_CHECKLIST_HABITS.length) * 100
  );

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
              কুরআন ও সুন্নাহর আলোকে · স্বামী-স্ত্রীর পারস্পরিক অধিকার, ভালোবাসা ও সম্পর্ক সুরক্ষা
            </p>
            <h1 className="text-xl sm:text-2xl font-bold text-stone-900 dark:text-stone-50">
              আদর্শ দাম্পত্য ও পারিবারিক জীবন
            </h1>
            <p className="text-xs sm:text-sm text-stone-600 dark:text-stone-300 max-w-2xl leading-relaxed">
              বর্তমান সময়ে দাম্পত্য অশান্তি, সন্দেহ, অহংকার ও বিচ্ছেদ রোধে ইসলামের পূর্ণাঙ্গ দিকনির্দেশনা, আধুনিক সংকটের সমাধান, রাগ নিয়ন্ত্রণ ও মাসনূন দোয়া।
            </p>
          </div>

          <div className="rounded-xl border border-emerald-200/80 dark:border-emerald-900/60 bg-emerald-50/70 dark:bg-[#0D1A15] px-4 py-3 min-w-[235px] space-y-1.5">
            <div className="flex items-center justify-between text-xs font-medium text-emerald-900 dark:text-emerald-200">
              <span>অধ্যয়ন অগ্রগতি</span>
              <span className="tabular-nums font-bold">
                {toBengaliDigits(totalReadChapters)}/{toBengaliDigits(totalTrackableChapters)} (
                {toBengaliDigits(readPct)}%)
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

        {/* 5 Clean Segmented Tabs */}
        <div className="relative flex gap-2 overflow-x-auto pb-1 -mx-1 px-1">
          {[
            {
              id: 'foundations' as MaritalTab,
              label: `মূলনীতি ও নবীজির আদর্শ (${toBengaliDigits(MARITAL_FOUNDATIONS.length)})`,
              icon: HeartHandshake,
            },
            {
              id: 'rights' as MaritalTab,
              label: `স্বামী ও স্ত্রীর হক (${toBengaliDigits(SPOUSE_RIGHTS.length)})`,
              icon: Scale,
            },
            {
              id: 'conflicts' as MaritalTab,
              label: `সম্পর্ক অবনতি ও সমাধান (${toBengaliDigits(MARITAL_CONFLICT_AND_MASAIL.length)})`,
              icon: ShieldAlert,
            },
            {
              id: 'duas' as MaritalTab,
              label: `দাম্পত্য দোয়া (${toBengaliDigits(MARITAL_DUAS.length)})`,
              icon: HandHeart,
            },
            {
              id: 'checklist' as MaritalTab,
              label: `দৈনিক সুন্নাহ আমল (${toBengaliDigits(checklistCompletedCount)}/${toBengaliDigits(MARITAL_CHECKLIST_HABITS.length)})`,
              icon: CheckCircle2,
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

        {/* Search bar (for content tabs) */}
        {tab !== 'checklist' && (
          <div className="relative">
            <Search className="w-4 h-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={
                tab === 'foundations'
                  ? 'কুরআনের আয়াত, সাকীনাহ, ভালোবাসা বা নবীজির আদর্শ খুঁজুন...'
                  : tab === 'rights'
                    ? 'মোহরানা, ভরণপোষণ, গর্ভাবস্থা, পৃথক কক্ষ বা গোপনীয়তা খুঁজুন...'
                    : tab === 'conflicts'
                      ? 'রাগ নিয়ন্ত্রণ, প্রবাস, কর্মজীবী স্ত্রী, শাশুড়ি-বউ, তালাক বা হায়েয খুঁজুন...'
                      : 'দাম্পত্য দোয়া, উচ্চারণ বা ফজিলত খুঁজুন...'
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

      {/* TAB 1: FOUNDATIONS & PROPHETIC EXAMPLE */}
      {tab === 'foundations' && (
        <div className="space-y-4">
          {filteredFoundations.length === 0 ? (
            <div className="rounded-2xl border border-stone-200/90 dark:border-emerald-950/70 bg-white dark:bg-[#121C19] p-8 text-center space-y-2">
              <p className="text-sm font-semibold text-stone-800 dark:text-stone-200">
                কোনো অধ্যায় পাওয়া যায়নি
              </p>
              <p className="text-xs text-stone-500 dark:text-stone-400">
                অন্য কোনো শব্দ দিয়ে খুঁজুন অথবা খোঁজ মুছে সব অধ্যায় দেখুন।
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 items-start">
              {filteredFoundations.map((item) => {
                const isExpanded = Boolean(expandedItems[item.id]);
                const isRead = readSet.has(item.id);
                const isBookmarked = bookmarkSet.has(item.id);
                const isPlaying = playingAudioId === item.id;
                const isBuffering = bufferingAudioId === item.id;

                return (
                  <article
                    key={item.id}
                    className={`rounded-2xl border bg-white dark:bg-[#121C19] p-5 space-y-3.5 transition-colors ${
                      isRead
                        ? 'border-emerald-300/80 dark:border-emerald-800/70'
                        : 'border-stone-200/90 dark:border-emerald-950/70'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="space-y-1 min-w-0">
                        <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-stone-500 dark:text-stone-400">
                          <span className="font-semibold text-emerald-700 dark:text-emerald-400 tabular-nums">
                            {toBengaliDigits(item.order)}.
                          </span>
                          <span>{item.tagBn}</span>
                          {isRead && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="font-semibold text-emerald-700 dark:text-emerald-400">
                                পঠিত ✓
                              </span>
                            </>
                          )}
                        </div>
                        <h2 className="text-base sm:text-lg font-bold text-stone-900 dark:text-stone-100 leading-snug">
                          {item.titleBn}
                        </h2>
                      </div>

                      <button
                        type="button"
                        onClick={() => toggleBookmark(item.id)}
                        aria-label={isBookmarked ? 'বুকমার্ক সরান' : 'বুকমার্ক করুন'}
                        className={`min-w-[44px] min-h-[44px] rounded-xl border flex items-center justify-center shrink-0 transition-colors ${
                          isBookmarked
                            ? 'bg-amber-50 border-amber-300 text-amber-700 dark:bg-amber-950/60 dark:border-amber-800 dark:text-amber-300'
                            : 'bg-stone-50 dark:bg-[#0F1815] border-stone-200 dark:border-emerald-900/70 text-stone-500 dark:text-stone-400'
                        }`}
                      >
                        <Bookmark className={`w-4 h-4 ${isBookmarked ? 'fill-current' : ''}`} />
                      </button>
                    </div>

                    {item.arabicQuote && (
                      <div className="rounded-xl bg-stone-50/90 dark:bg-[#0D1613] border border-stone-200/70 dark:border-emerald-900/50 p-3.5 space-y-1.5">
                        <p
                          dir="rtl"
                          className="font-arabic-amiri text-lg sm:text-xl text-emerald-900 dark:text-emerald-200 leading-loose text-right"
                        >
                          {item.arabicQuote}
                        </p>
                        {item.quoteMeaningBn && (
                          <p className="text-xs text-stone-700 dark:text-stone-300 leading-relaxed">
                            “{item.quoteMeaningBn}”
                          </p>
                        )}
                      </div>
                    )}

                    <p className="text-xs sm:text-sm text-stone-700 dark:text-stone-300 leading-relaxed">
                      {item.summaryBn}
                    </p>

                    {isExpanded && (
                      <div className="space-y-3 pt-1">
                        <div className="space-y-2">
                          {item.detailedGuideBn.map((para, idx) => (
                            <p
                              key={idx}
                              className="text-xs sm:text-sm text-stone-700 dark:text-stone-300 leading-relaxed"
                            >
                              • {para}
                            </p>
                          ))}
                        </div>

                        <div className="rounded-xl bg-emerald-50/80 dark:bg-[#0E1A16] border border-emerald-200/70 dark:border-emerald-900/60 px-3.5 py-2.5 text-xs text-emerald-900 dark:text-emerald-200 leading-relaxed">
                          <strong>বাস্তব করণীয়:</strong> {item.practicalTipBn}
                        </div>
                      </div>
                    )}

                    <div className="pt-2.5 border-t border-stone-100 dark:border-emerald-950/60 space-y-2.5">
                      <p className="text-[11px] text-stone-500 dark:text-stone-400">
                        সূত্র: {item.referenceBn}
                      </p>

                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={() => toggleExpanded(item.id)}
                          className="min-h-[40px] px-3.5 py-1.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-medium inline-flex items-center gap-1.5 transition-colors"
                        >
                          <span>{isExpanded ? 'সংক্ষেপ করুন' : 'বিস্তারিত পড়ুন'}</span>
                          {isExpanded ? (
                            <ChevronUp className="w-3.5 h-3.5" />
                          ) : (
                            <ChevronDown className="w-3.5 h-3.5" />
                          )}
                        </button>

                        <button
                          type="button"
                          onClick={() => speakFoundation(item)}
                          className={`min-h-[40px] px-3 py-1.5 rounded-xl border text-xs font-medium inline-flex items-center gap-1.5 transition-colors ${
                            isPlaying
                              ? 'bg-emerald-50 border-emerald-600 text-emerald-800 dark:bg-emerald-950/70 dark:text-emerald-200'
                              : 'bg-stone-50 dark:bg-[#0F1815] border-stone-200 dark:border-emerald-900/70 text-stone-700 dark:text-stone-300'
                          }`}
                        >
                          {isBuffering ? (
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          ) : isPlaying ? (
                            <Square className="w-3.5 h-3.5 fill-current" />
                          ) : (
                            <Volume2 className="w-3.5 h-3.5" />
                          )}
                          <span>{isPlaying ? 'থামান' : 'অডিও শুনুন'}</span>
                        </button>

                        <button
                          type="button"
                          onClick={() =>
                            handleCopyText(
                              item.id,
                              `${item.titleBn}\n${item.quoteMeaningBn ? `“${item.quoteMeaningBn}”\n` : ''}${item.summaryBn}\n\nবাস্তব করণীয়: ${item.practicalTipBn}\nসূত্র: ${item.referenceBn}`
                            )
                          }
                          className="min-h-[40px] px-3 py-1.5 rounded-xl border border-stone-200 dark:border-emerald-900/70 bg-stone-50 dark:bg-[#0F1815] text-stone-700 dark:text-stone-300 text-xs font-medium inline-flex items-center gap-1.5"
                        >
                          {copiedId === item.id ? (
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
                                badge: `আদর্শ দাম্পত্য · ${item.tagBn}`,
                                arabic: item.arabicQuote,
                                bangla: `${item.titleBn}\n${item.quoteMeaningBn || item.summaryBn}`,
                                reference: item.referenceBn,
                              })
                            }
                            className="min-h-[40px] px-3 py-1.5 rounded-xl border border-stone-200 dark:border-emerald-900/70 bg-stone-50 dark:bg-[#0F1815] text-stone-700 dark:text-stone-300 text-xs font-medium inline-flex items-center gap-1.5"
                          >
                            <Share2 className="w-3.5 h-3.5" />
                            <span>কার্ড</span>
                          </button>
                        )}
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* TAB 2: MUTUAL RIGHTS & DUTIES */}
      {tab === 'rights' && (
        <div className="space-y-4">
          <div className="flex flex-wrap gap-2">
            {(
              [
                'সকল দায়িত্ব',
                'স্ত্রীর প্রতি স্বামীর দায়িত্ব',
                'স্বামীর প্রতি স্ত্রীর দায়িত্ব',
                'উভয়ের যৌথ হক',
                'বুকমার্ক',
              ] as RightFilter[]
            ).map((filterItem) => (
              <button
                key={filterItem}
                type="button"
                onClick={() => setRightFilter(filterItem)}
                className={`min-h-[40px] px-3.5 py-2 rounded-xl border text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
                  rightFilter === filterItem
                    ? 'bg-emerald-700 border-emerald-700 text-white'
                    : 'bg-white dark:bg-[#121C19] border-stone-200 dark:border-emerald-900/70 text-stone-700 dark:text-stone-300'
                }`}
              >
                {filterItem}
              </button>
            ))}
          </div>

          {filteredRights.length === 0 ? (
            <div className="rounded-2xl border border-stone-200/90 dark:border-emerald-950/70 bg-white dark:bg-[#121C19] p-8 text-center space-y-2">
              <p className="text-sm font-semibold text-stone-800 dark:text-stone-200">
                কোনো হক বা দায়িত্ব পাওয়া যায়নি
              </p>
              <p className="text-xs text-stone-500 dark:text-stone-400">
                ফিল্টার পরিবর্তন করে অথবা ভিন্ন শব্দে খুঁজুন।
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 items-start">
              {filteredRights.map((item) => {
                const isExpanded = Boolean(expandedItems[item.id]);
                const isRead = readSet.has(item.id);
                const isBookmarked = bookmarkSet.has(item.id);
                const isPlaying = playingAudioId === item.id;
                const isBuffering = bufferingAudioId === item.id;

                return (
                  <article
                    key={item.id}
                    className={`rounded-2xl border bg-white dark:bg-[#121C19] p-5 space-y-3 transition-colors ${
                      isRead
                        ? 'border-emerald-300/80 dark:border-emerald-800/70'
                        : 'border-stone-200/90 dark:border-emerald-950/70'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="space-y-1 min-w-0">
                        <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-stone-500 dark:text-stone-400">
                          <span className="font-semibold text-emerald-700 dark:text-emerald-400">
                            {item.category}
                          </span>
                          {isRead && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="font-semibold text-emerald-700 dark:text-emerald-400">
                                পঠিত ✓
                              </span>
                            </>
                          )}
                        </div>
                        <h2 className="text-base font-bold text-stone-900 dark:text-stone-100 leading-snug">
                          {item.titleBn}
                        </h2>
                      </div>

                      <button
                        type="button"
                        onClick={() => toggleBookmark(item.id)}
                        aria-label={isBookmarked ? 'বুকমার্ক সরান' : 'বুকমার্ক করুন'}
                        className={`min-w-[44px] min-h-[44px] rounded-xl border flex items-center justify-center shrink-0 transition-colors ${
                          isBookmarked
                            ? 'bg-amber-50 border-amber-300 text-amber-700 dark:bg-amber-950/60 dark:border-amber-800 dark:text-amber-300'
                            : 'bg-stone-50 dark:bg-[#0F1815] border-stone-200 dark:border-emerald-900/70 text-stone-500 dark:text-stone-400'
                        }`}
                      >
                        <Bookmark className={`w-4 h-4 ${isBookmarked ? 'fill-current' : ''}`} />
                      </button>
                    </div>

                    <p className="text-xs sm:text-sm text-stone-700 dark:text-stone-300 leading-relaxed">
                      {item.summaryBn}
                    </p>

                    {isExpanded && (
                      <div className="space-y-2.5 pt-1">
                        <div className="rounded-xl bg-amber-50/75 dark:bg-amber-950/25 border border-amber-200/70 dark:border-amber-900/50 px-3.5 py-2.5 text-xs text-amber-950 dark:text-amber-200 leading-relaxed">
                          <strong>বর্তমান যুগের ভুল প্রবণতা:</strong> {item.modernPitfallBn}
                        </div>
                        <div className="rounded-xl bg-emerald-50/80 dark:bg-[#0E1A16] border border-emerald-200/70 dark:border-emerald-900/60 px-3.5 py-2.5 text-xs text-emerald-900 dark:text-emerald-200 leading-relaxed">
                          <strong>ইসলামী সমাধান ও করণীয়:</strong> {item.islamicSolutionBn}
                        </div>
                      </div>
                    )}

                    <div className="pt-2.5 border-t border-stone-100 dark:border-emerald-950/60 space-y-2.5">
                      <p className="text-[11px] text-stone-500 dark:text-stone-400">
                        দলিল: {item.evidenceBn}
                      </p>

                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={() => toggleExpanded(item.id)}
                          className="min-h-[40px] px-3.5 py-1.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-medium inline-flex items-center gap-1.5 transition-colors"
                        >
                          <span>{isExpanded ? 'সংক্ষেপ করুন' : 'সমস্যা ও সমাধান পড়ুন'}</span>
                          {isExpanded ? (
                            <ChevronUp className="w-3.5 h-3.5" />
                          ) : (
                            <ChevronDown className="w-3.5 h-3.5" />
                          )}
                        </button>

                        <button
                          type="button"
                          onClick={() => speakRight(item)}
                          className={`min-h-[40px] px-3 py-1.5 rounded-xl border text-xs font-medium inline-flex items-center gap-1.5 transition-colors ${
                            isPlaying
                              ? 'bg-emerald-50 border-emerald-600 text-emerald-800 dark:bg-emerald-950/70 dark:text-emerald-200'
                              : 'bg-stone-50 dark:bg-[#0F1815] border-stone-200 dark:border-emerald-900/70 text-stone-700 dark:text-stone-300'
                          }`}
                        >
                          {isBuffering ? (
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          ) : isPlaying ? (
                            <Square className="w-3.5 h-3.5 fill-current" />
                          ) : (
                            <Volume2 className="w-3.5 h-3.5" />
                          )}
                          <span>{isPlaying ? 'থামান' : 'অডিও শুনুন'}</span>
                        </button>

                        <button
                          type="button"
                          onClick={() =>
                            handleCopyText(
                              item.id,
                              `${item.category}\n${item.titleBn}\n${item.summaryBn}\n\nসমাধান: ${item.islamicSolutionBn}\nদলিল: ${item.evidenceBn}`
                            )
                          }
                          className="min-h-[40px] px-3 py-1.5 rounded-xl border border-stone-200 dark:border-emerald-900/70 bg-stone-50 dark:bg-[#0F1815] text-stone-700 dark:text-stone-300 text-xs font-medium inline-flex items-center gap-1.5"
                        >
                          {copiedId === item.id ? (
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
                            onClick={() => {
                              markAsRead(item.id);
                              onShareCard({
                                badge: `আদর্শ দাম্পত্য · ${item.category}`,
                                bangla: `${item.titleBn}\n${item.islamicSolutionBn}`,
                                reference: item.evidenceBn,
                              });
                            }}
                            className="min-h-[40px] px-3 py-1.5 rounded-xl border border-stone-200 dark:border-emerald-900/70 bg-stone-50 dark:bg-[#0F1815] text-stone-700 dark:text-stone-300 text-xs font-medium inline-flex items-center gap-1.5"
                          >
                            <Share2 className="w-3.5 h-3.5" />
                            <span>কার্ড</span>
                          </button>
                        )}
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* TAB 3: MODERN CONFLICTS, ANGER & FAMILY MASAIL */}
      {tab === 'conflicts' && (
        <div className="space-y-4">
          <div className="rounded-2xl border border-amber-200/80 dark:border-amber-900/60 bg-amber-50/70 dark:bg-amber-950/25 p-4 flex items-start gap-3">
            <AlertTriangle className="w-5 h-5 text-amber-700 dark:text-amber-300 shrink-0 mt-0.5" />
            <div className="space-y-1 text-xs sm:text-sm text-amber-950 dark:text-amber-100 leading-relaxed">
              <p className="font-bold">সচেতনতা ও সংশোধনের আহ্বান</p>
              <p className="text-xs text-amber-900/90 dark:text-amber-200/90">
                শয়তানের সবচেয়ে বড় আনন্দ হলো স্বামী-স্ত্রীর মাঝে বিচ্ছেদ ঘটানো (সহীহ মুসলিম: ২৮১৩)। নিচের আধুনিক সংকটগুলো চিনে নিয়ে নিজেদের সংসার রক্ষায় সচেতন হোন।
              </p>
            </div>
          </div>

          <section className="rounded-2xl border border-stone-200/90 dark:border-emerald-950/70 bg-white dark:bg-[#121C19] p-4 sm:p-5 space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1">
              <h2 className="text-sm sm:text-base font-bold text-stone-900 dark:text-stone-100">
                ঝগড়ার মুহূর্তে ৫ মিনিটের তাৎক্ষণিক জরুরি করণীয় (SOS গাইড)
              </h2>
              <span className="text-[11px] font-medium text-emerald-700 dark:text-emerald-400">
                রাগ ও বিচ্ছেদ ঠেকানোর সুন্নাহ প্রোটোকল
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
              {[
                {
                  step: '০১',
                  title: '৩ মিনিট নীরব থাকুন',
                  detail: '‘আউযু বিল্লাহি মিনাশ শাইতানির রাজীম’ পড়ে সাথে সাথে জবাব দেওয়া থামান।',
                },
                {
                  step: '০২',
                  title: 'অবস্থান বদল ও ওজু',
                  detail: 'দাঁড়িয়ে থাকলে বসে পড়ুন, বসে থাকলে শুয়ে পড়ুন এবং ঠান্ডা পানিতে ওজু করে নিন (আবু দাউদ: ৪৭৮২)।',
                },
                {
                  step: '০৩',
                  title: 'পুরোনো খোঁটা নয়',
                  detail: 'রাগের মাথায় তালাক, গালি, অপমান বা দুই পরিবারের পুরোনো ভুল টেনে আনবেন না।',
                },
                {
                  step: '০৪',
                  title: 'শান্ত হয়ে কথা বলুন',
                  detail: 'উভয়ের উত্তেজনা কমলে নির্জনে বসে নম্র ভাষায় নিজের অনুভূতি বুঝিয়ে বলুন।',
                },
              ].map((card) => (
                <div
                  key={card.step}
                  className="rounded-xl border border-stone-200/80 dark:border-emerald-900/60 bg-stone-50/75 dark:bg-[#0F1815] p-3 space-y-1"
                >
                  <div className="flex items-center gap-2">
                    <span className="text-[11px] font-bold text-emerald-700 dark:text-emerald-400 tabular-nums">
                      ধাপ {card.step}
                    </span>
                    <span className="text-xs font-bold text-stone-900 dark:text-stone-100">
                      {card.title}
                    </span>
                  </div>
                  <p className="text-[11px] text-stone-600 dark:text-stone-300 leading-relaxed">
                    {card.detail}
                  </p>
                </div>
              ))}
            </div>
          </section>

          <div className="flex flex-wrap gap-2">
            {(
              [
                'সকল বিষয়',
                'সম্পর্ক অবনতির কারণ ও সমাধান',
                'রাগ নিয়ন্ত্রণ ও সালিশ',
                'পারিবারিক মাসআলা ও সচেতনতা',
                'বুকমার্ক',
              ] as ConflictFilter[]
            ).map((filterItem) => (
              <button
                key={filterItem}
                type="button"
                onClick={() => setConflictFilter(filterItem)}
                className={`min-h-[40px] px-3.5 py-2 rounded-xl border text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
                  conflictFilter === filterItem
                    ? 'bg-emerald-700 border-emerald-700 text-white'
                    : 'bg-white dark:bg-[#121C19] border-stone-200 dark:border-emerald-900/70 text-stone-700 dark:text-stone-300'
                }`}
              >
                {filterItem}
              </button>
            ))}
          </div>

          {filteredConflicts.length === 0 ? (
            <div className="rounded-2xl border border-stone-200/90 dark:border-emerald-950/70 bg-white dark:bg-[#121C19] p-8 text-center space-y-2">
              <p className="text-sm font-semibold text-stone-800 dark:text-stone-200">
                কোনো বিষয় পাওয়া যায়নি
              </p>
              <p className="text-xs text-stone-500 dark:text-stone-400">
                ভিন্ন শব্দ বা ফিল্টার নির্বাচন করে দেখুন।
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {filteredConflicts.map((item) => {
                const isExpanded = Boolean(expandedItems[item.id]);
                const isRead = readSet.has(item.id);
                const isBookmarked = bookmarkSet.has(item.id);
                const isPlaying = playingAudioId === item.id;
                const isBuffering = bufferingAudioId === item.id;

                return (
                  <article
                    key={item.id}
                    className={`rounded-2xl border bg-white dark:bg-[#121C19] p-5 space-y-3.5 transition-colors ${
                      isRead
                        ? 'border-emerald-300/80 dark:border-emerald-800/70'
                        : 'border-stone-200/90 dark:border-emerald-950/70'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="space-y-1 min-w-0">
                        <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-stone-500 dark:text-stone-400">
                          <span className="font-semibold text-amber-700 dark:text-amber-300">
                            {item.severityBn}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span>{item.category}</span>
                          {isRead && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="font-semibold text-emerald-700 dark:text-emerald-400">
                                পঠিত ✓
                              </span>
                            </>
                          )}
                        </div>
                        <h2 className="text-base sm:text-lg font-bold text-stone-900 dark:text-stone-100 leading-snug">
                          {item.titleBn}
                        </h2>
                      </div>

                      <button
                        type="button"
                        onClick={() => toggleBookmark(item.id)}
                        aria-label={isBookmarked ? 'বুকমার্ক সরান' : 'বুকমার্ক করুন'}
                        className={`min-w-[44px] min-h-[44px] rounded-xl border flex items-center justify-center shrink-0 transition-colors ${
                          isBookmarked
                            ? 'bg-amber-50 border-amber-300 text-amber-700 dark:bg-amber-950/60 dark:border-amber-800 dark:text-amber-300'
                            : 'bg-stone-50 dark:bg-[#0F1815] border-stone-200 dark:border-emerald-900/70 text-stone-500 dark:text-stone-400'
                        }`}
                      >
                        <Bookmark className={`w-4 h-4 ${isBookmarked ? 'fill-current' : ''}`} />
                      </button>
                    </div>

                    <p className="text-xs sm:text-sm text-stone-700 dark:text-stone-300 leading-relaxed">
                      <strong>বাস্তব চিত্র:</strong> {item.modernRealityBn}
                    </p>

                    {isExpanded && (
                      <div className="rounded-xl bg-emerald-50/75 dark:bg-[#0E1A16] border border-emerald-200/70 dark:border-emerald-900/60 p-4 space-y-2">
                        <p className="text-xs font-bold text-emerald-900 dark:text-emerald-200">
                          কুরআন-সুন্নাহভিত্তিক সমাধান ও করণীয়:
                        </p>
                        <ul className="space-y-1.5 text-xs sm:text-sm text-emerald-950 dark:text-emerald-100/90 leading-relaxed">
                          {item.solutionStepsBn.map((step, sIdx) => (
                            <li key={sIdx}>• {step}</li>
                          ))}
                        </ul>
                      </div>
                    )}

                    <div className="pt-2.5 border-t border-stone-100 dark:border-emerald-950/60 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                      <p className="text-[11px] text-stone-500 dark:text-stone-400">
                        সূত্র: {item.evidenceBn}
                      </p>

                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={() => toggleExpanded(item.id)}
                          className="min-h-[40px] px-3.5 py-1.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-medium inline-flex items-center gap-1.5 transition-colors"
                        >
                          <span>{isExpanded ? 'সমাধান লুকান' : 'সমাধান ও করণীয় পড়ুন'}</span>
                          {isExpanded ? (
                            <ChevronUp className="w-3.5 h-3.5" />
                          ) : (
                            <ChevronDown className="w-3.5 h-3.5" />
                          )}
                        </button>

                        <button
                          type="button"
                          onClick={() => speakConflict(item)}
                          className={`min-h-[40px] px-3 py-1.5 rounded-xl border text-xs font-medium inline-flex items-center gap-1.5 transition-colors ${
                            isPlaying
                              ? 'bg-emerald-50 border-emerald-600 text-emerald-800 dark:bg-emerald-950/70 dark:text-emerald-200'
                              : 'bg-stone-50 dark:bg-[#0F1815] border-stone-200 dark:border-emerald-900/70 text-stone-700 dark:text-stone-300'
                          }`}
                        >
                          {isBuffering ? (
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          ) : isPlaying ? (
                            <Square className="w-3.5 h-3.5 fill-current" />
                          ) : (
                            <Volume2 className="w-3.5 h-3.5" />
                          )}
                          <span>{isPlaying ? 'থামান' : 'শুনুন'}</span>
                        </button>

                        <button
                          type="button"
                          onClick={() =>
                            handleCopyText(
                              item.id,
                              `${item.titleBn}\nবাস্তবতা: ${item.modernRealityBn}\n\nসমাধান:\n${item.solutionStepsBn.map((s) => `- ${s}`).join('\n')}\nসূত্র: ${item.evidenceBn}`
                            )
                          }
                          className="min-h-[40px] px-3 py-1.5 rounded-xl border border-stone-200 dark:border-emerald-900/70 bg-stone-50 dark:bg-[#0F1815] text-stone-700 dark:text-stone-300 text-xs font-medium inline-flex items-center gap-1.5"
                        >
                          {copiedId === item.id ? (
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
                            onClick={() => {
                              markAsRead(item.id);
                              onShareCard({
                                badge: `দাম্পত্য সচেতনতা · ${item.category}`,
                                bangla: `${item.titleBn}\n${item.solutionStepsBn[0] || item.modernRealityBn}`,
                                reference: item.evidenceBn,
                              });
                            }}
                            className="min-h-[40px] px-3 py-1.5 rounded-xl border border-stone-200 dark:border-emerald-900/70 bg-stone-50 dark:bg-[#0F1815] text-stone-700 dark:text-stone-300 text-xs font-medium inline-flex items-center gap-1.5"
                          >
                            <Share2 className="w-3.5 h-3.5" />
                            <span>কার্ড</span>
                          </button>
                        )}
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* TAB 4: MARITAL DUAS */}
      {tab === 'duas' && (
        <div className="space-y-4">
          {filteredDuas.length === 0 ? (
            <div className="rounded-2xl border border-stone-200/90 dark:border-emerald-950/70 bg-white dark:bg-[#121C19] p-8 text-center space-y-2">
              <p className="text-sm font-semibold text-stone-800 dark:text-stone-200">
                কোনো দোয়া পাওয়া যায়নি
              </p>
              <p className="text-xs text-stone-500 dark:text-stone-400">
                ভিন্ন শব্দ দিয়ে খুঁজুন।
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 items-stretch">
              {filteredDuas.map((dua, idx) => {
                const isRead = readSet.has(dua.id);
                const isBookmarked = bookmarkSet.has(dua.id);
                const isPlaying = playingAudioId === dua.id;
                const isBuffering = bufferingAudioId === dua.id;

                return (
                  <article
                    key={dua.id}
                    className={`rounded-2xl border bg-white dark:bg-[#121C19] p-5 flex flex-col justify-between gap-3.5 transition-colors ${
                      isRead
                        ? 'border-emerald-300/80 dark:border-emerald-800/70'
                        : 'border-stone-200/90 dark:border-emerald-950/70'
                    }`}
                  >
                    <div className="space-y-3">
                      <div className="flex items-start justify-between gap-3">
                        <div className="space-y-1 min-w-0">
                          <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-stone-500 dark:text-stone-400">
                            <span className="font-semibold text-emerald-700 dark:text-emerald-400 tabular-nums">
                              দোয়া {toBengaliDigits(idx + 1)}
                            </span>
                            <span aria-hidden="true">·</span>
                            <span>{dua.occasionBn}</span>
                          </div>
                          <h2 className="text-base font-bold text-stone-900 dark:text-stone-100 leading-snug">
                            {dua.titleBn}
                          </h2>
                        </div>

                        <button
                          type="button"
                          onClick={() => toggleBookmark(dua.id)}
                          aria-label={isBookmarked ? 'বুকমার্ক সরান' : 'বুকমার্ক করুন'}
                          className={`min-w-[44px] min-h-[44px] rounded-xl border flex items-center justify-center shrink-0 transition-colors ${
                            isBookmarked
                              ? 'bg-amber-50 border-amber-300 text-amber-700 dark:bg-amber-950/60 dark:border-amber-800 dark:text-amber-300'
                              : 'bg-stone-50 dark:bg-[#0F1815] border-stone-200 dark:border-emerald-900/70 text-stone-500 dark:text-stone-400'
                          }`}
                        >
                          <Bookmark className={`w-4 h-4 ${isBookmarked ? 'fill-current' : ''}`} />
                        </button>
                      </div>

                      <div className="rounded-xl bg-stone-50/90 dark:bg-[#0D1613] border border-stone-200/70 dark:border-emerald-900/50 p-4 space-y-2">
                        <p
                          dir="rtl"
                          className="font-arabic-amiri text-xl sm:text-2xl text-emerald-900 dark:text-emerald-200 leading-loose text-right"
                        >
                          {dua.arabic}
                        </p>
                        <p className="text-xs font-medium text-amber-800 dark:text-amber-300 leading-relaxed">
                          উচ্চারণ: {dua.pronunciationBn}
                        </p>
                        <p className="text-xs sm:text-sm text-stone-800 dark:text-stone-200 leading-relaxed">
                          অর্থ: {dua.meaningBn}
                        </p>
                      </div>

                      <p className="text-xs text-stone-600 dark:text-stone-300 leading-relaxed">
                        <strong>ফজিলত:</strong> {dua.virtueBn}
                      </p>
                    </div>

                    <div className="pt-2.5 border-t border-stone-100 dark:border-emerald-950/60 space-y-2.5">
                      <p className="text-[11px] text-stone-500 dark:text-stone-400">
                        সূত্র: {dua.referenceBn}
                      </p>

                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={() => speakDua(dua)}
                          className={`min-h-[40px] px-3.5 py-1.5 rounded-xl border text-xs font-medium inline-flex items-center gap-1.5 transition-colors ${
                            isPlaying
                              ? 'bg-emerald-700 border-emerald-700 text-white'
                              : 'bg-emerald-50 dark:bg-[#0F1815] border-emerald-200 dark:border-emerald-900/70 text-emerald-800 dark:text-emerald-200'
                          }`}
                        >
                          {isBuffering ? (
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          ) : isPlaying ? (
                            <Square className="w-3.5 h-3.5 fill-current" />
                          ) : (
                            <Volume2 className="w-3.5 h-3.5" />
                          )}
                          <span>{isPlaying ? 'থামান' : 'অডিও শুনুন'}</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => {
                            markAsRead(dua.id);
                            void handleCopyText(
                              dua.id,
                              `${dua.titleBn}\n\n${dua.arabic}\nউচ্চারণ: ${dua.pronunciationBn}\nঅর্থ: ${dua.meaningBn}\nসূত্র: ${dua.referenceBn}`
                            );
                          }}
                          className="min-h-[40px] px-3 py-1.5 rounded-xl border border-stone-200 dark:border-emerald-900/70 bg-stone-50 dark:bg-[#0F1815] text-stone-700 dark:text-stone-300 text-xs font-medium inline-flex items-center gap-1.5"
                        >
                          {copiedId === dua.id ? (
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
                            onClick={() => {
                              markAsRead(dua.id);
                              onShareCard({
                                badge: 'আদর্শ দাম্পত্য · দোয়া',
                                arabic: dua.arabic,
                                bangla: dua.meaningBn,
                                reference: dua.referenceBn,
                              });
                            }}
                            className="min-h-[40px] px-3 py-1.5 rounded-xl border border-stone-200 dark:border-emerald-900/70 bg-stone-50 dark:bg-[#0F1815] text-stone-700 dark:text-stone-300 text-xs font-medium inline-flex items-center gap-1.5"
                          >
                            <Share2 className="w-3.5 h-3.5" />
                            <span>কার্ড শেয়ার</span>
                          </button>
                        )}
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* TAB 5: DAILY MARITAL SUNNAH CHECKLIST */}
      {tab === 'checklist' && (
        <div className="space-y-4">
          <section className="rounded-2xl border border-stone-200/90 dark:border-emerald-950/70 bg-white dark:bg-[#121C19] p-5 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="space-y-1">
                <p className="text-xs font-medium text-emerald-700 dark:text-emerald-400">
                  ভালোবাসা ও মায়া অটুট রাখার প্রতিদিনের অনুশীলন
                </p>
                <h2 className="text-base sm:text-lg font-bold text-stone-900 dark:text-stone-100">
                  আজকের দাম্পত্য সুন্নাহ চেকলিস্ট
                </h2>
              </div>

              <div className="flex items-center gap-3">
                <span className="text-xs font-bold text-emerald-800 dark:text-emerald-300 tabular-nums">
                  {toBengaliDigits(checklistCompletedCount)} /{' '}
                  {toBengaliDigits(MARITAL_CHECKLIST_HABITS.length)} ({toBengaliDigits(checklistPct)}%)
                </span>
                {checklistCompletedCount > 0 && (
                  <button
                    type="button"
                    onClick={resetChecklist}
                    className="min-h-[38px] px-3 py-1.5 rounded-xl border border-stone-200 dark:border-emerald-900/70 text-xs font-medium text-stone-600 dark:text-stone-300 inline-flex items-center gap-1.5"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>রিসেট</span>
                  </button>
                )}
              </div>
            </div>

            <div className="h-2.5 w-full rounded-full bg-stone-100 dark:bg-emerald-950 overflow-hidden">
              <div
                className="h-full rounded-full bg-emerald-600 dark:bg-emerald-400 transition-[width] duration-300"
                style={{width: `${checklistPct}%`}}
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {MARITAL_CHECKLIST_HABITS.map((habit) => {
                const checked = checkedHabitSet.has(habit.id);
                return (
                  <button
                    key={habit.id}
                    type="button"
                    onClick={() => toggleHabitCheck(habit.id)}
                    className={`min-h-[68px] p-4 rounded-xl border text-left flex items-start gap-3 transition-colors ${
                      checked
                        ? 'bg-emerald-50/85 dark:bg-emerald-950/40 border-emerald-500/80'
                        : 'bg-stone-50/75 dark:bg-[#0F1815] border-stone-200/80 dark:border-emerald-900/60 hover:border-emerald-500/50'
                    }`}
                  >
                    <span
                      className={`w-6 h-6 rounded-lg flex items-center justify-center shrink-0 mt-0.5 transition-colors ${
                        checked
                          ? 'bg-emerald-700 text-white'
                          : 'border border-stone-300 dark:border-emerald-800 bg-white dark:bg-[#121C19]'
                      }`}
                    >
                      {checked && <Check className="w-4 h-4" />}
                    </span>
                    <div className="space-y-1 min-w-0">
                      <p
                        className={`text-xs sm:text-sm font-semibold leading-snug ${
                          checked
                            ? 'text-emerald-950 dark:text-emerald-100'
                            : 'text-stone-900 dark:text-stone-100'
                        }`}
                      >
                        {habit.titleBn}
                      </p>
                      <p className="text-[11px] text-stone-600 dark:text-stone-400 leading-relaxed">
                        {habit.subtitleBn} · {habit.sunnahNoteBn}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          </section>

          <section className="rounded-2xl border border-stone-200/90 dark:border-emerald-950/70 bg-white dark:bg-[#121C19] p-5 space-y-3.5">
            <div className="space-y-1">
              <p className="text-xs font-medium text-emerald-700 dark:text-emerald-400">
                দূরত্ব কমে মনের বন্ধন ফিরে পাওয়ার বাস্তব পরিকল্পনা
              </p>
              <h2 className="text-base sm:text-lg font-bold text-stone-900 dark:text-stone-100">
                সম্পর্ক পুনর্গঠন ও ভালোবাসা গভীর করার ৪ সপ্তাহের রোডম্যাপ
              </h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {[
                {
                  week: 'সপ্তাহ ১',
                  title: 'রাগ নিয়ন্ত্রণ ও নীরব ক্ষোভ দূর করা',
                  detail:
                    'রাগের সময় কটু কথা ও পুরোনো খোঁটা সম্পূর্ণ বন্ধ রাখুন। সপ্তাহে একদিন শান্ত পরিবেশে একে অপরের মনের জমে থাকা কষ্ট মনোযোগ দিয়ে শুনুন।',
                },
                {
                  week: 'সপ্তাহ ২',
                  title: 'কৃতজ্ঞতা, প্রশংসা ও স্ক্রিন-মুক্ত সময়',
                  detail:
                    'প্রতিদিন অন্তত একটি বিষয়ের জন্য ‘জাযাকাল্লাহু খাইরান’ বলে ধন্যবাদ দিন এবং রাতের ৩০ মিনিট মোবাইল দূরে রেখে নির্জনে কথা বলুন।',
                },
                {
                  week: 'সপ্তাহ ৩',
                  title: 'দুই পরিবারের ভারসাম্য ও যৌথ পরামর্শ',
                  detail:
                    'শশুড়বাড়ি-বাপেরবাড়ি নিয়ে তুলনা বন্ধ করুন। সংসারের খরচ, সন্তানের পড়াশোনা ও ভবিষৎ পরিকল্পনা একসাথে পরামর্শ (শূরা) করে ঠিক করুন।',
                },
                {
                  week: 'সপ্তাহ ৪',
                  title: 'ক্ষমা, ছোট উপহার ও একসাথে ইবাদত',
                  detail:
                    'ইগো ভুলে ক্ষমা চান, সামর্থ্যমতো ছোট উপহার বা প্রিয় খাবার আনুন এবং একসাথে দুই রাকাত নফল বা ফজর পড়ে দাম্পত্য দোয়া করুন।',
                },
              ].map((step) => (
                <div
                  key={step.week}
                  className="rounded-xl border border-stone-200/80 dark:border-emerald-900/60 bg-stone-50/75 dark:bg-[#0F1815] p-4 space-y-1.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-emerald-700 dark:text-emerald-400">
                      {step.week}
                    </span>
                    <span className="text-xs font-bold text-stone-900 dark:text-stone-100 text-right">
                      {step.title}
                    </span>
                  </div>
                  <p className="text-xs text-stone-600 dark:text-stone-300 leading-relaxed">
                    {step.detail}
                  </p>
                </div>
              ))}
            </div>
          </section>

          <section className="rounded-2xl border border-emerald-200/80 dark:border-emerald-900/60 bg-emerald-50/55 dark:bg-[#0E1A16] p-5 space-y-2">
            <div className="flex items-center gap-2 text-xs font-bold text-emerald-800 dark:text-emerald-300">
              <Sparkles className="w-4 h-4" />
              <span>হৃদয় থেকে প্রতিজ্ঞা</span>
            </div>
            <p className="text-xs sm:text-sm text-stone-700 dark:text-stone-200 leading-relaxed">
              সংসার কোনো প্রতিযোগিতার মাঠ নয় যে আমাকেই জিততে হবে; বরং সংসার হলো জান্নাতের পথে হাতে হাত রেখে চলার একটি যৌথ সফর। আজ থেকেই একটুখানি ছাড় দেওয়া, নম্র ভাষায় কথা বলা এবং আল্লাহর সন্তুষ্টির জন্য জীবনসঙ্গীকে ক্ষমা করতে শিখুন।
            </p>
          </section>
        </div>
      )}

      {/* Inline Ad Placement */}
      <AdBanner variant="inline" />

      {/* Bottom Masail Link CTA */}
      {onOpenMasail && (
        <section className="relative overflow-hidden rounded-2xl border border-emerald-200/90 dark:border-emerald-900/70 bg-gradient-to-br from-emerald-50 to-white dark:from-[#0E1E18] dark:to-[#121C19] p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <IslamicCornerFiligree tone="gold" />
          <div className="relative space-y-1">
            <p className="text-xs font-semibold text-emerald-700 dark:text-emerald-400">
              আরও শরয়ী জ্ঞান ও ফিকহ
            </p>
            <h3 className="text-base sm:text-lg font-bold text-stone-900 dark:text-stone-100">
              পারিবারিক ও দৈনন্দিন মাসআলা-মাসায়েল দেখুন
            </h3>
            <p className="text-xs text-stone-600 dark:text-stone-300">
              নামাজ, পবিত্রতা, লেনদেন ও পারিবারিক জীবনের প্রয়োজনীয় মাসআলাগুলো পড়ুন।
            </p>
          </div>
          <button
            type="button"
            onClick={onOpenMasail}
            className="noor-tactile-press relative min-h-[44px] px-5 py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-2 whitespace-nowrap shrink-0 transition-colors"
          >
            <BookOpen className="w-4 h-4" />
            <span>মাসআলা ও ফতোয়া দেখুন</span>
          </button>
        </section>
      )}
    </div>
  );
};
