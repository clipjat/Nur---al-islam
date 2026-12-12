import React, {useEffect, useMemo, useRef, useState} from 'react';
import {
  Bookmark,
  Check,
  CheckCircle2,
  Copy,
  HandHeart,
  Heart,
  Home,
  Search,
  Share2,
  Sparkles,
  Square,
  Users,
  Volume2,
  X,
} from 'lucide-react';
import {
  FAMILY_DUAS,
  FAMILY_GUIDE_ITEMS,
  FAMILY_HABIT_CHECKLIST,
  FamilyDuaItem,
  FamilyGuideItem,
  FamilySectionCategory,
} from '../data/familyTarbiyahData';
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

interface FamilyTarbiyahViewProps {
  initialSearchQuery?: string;
  onShareCard?: (payload: ShareCardPayload) => void;
  onOpenMarital?: () => void;
}

type FamilySubTab = 'parents' | 'tarbiyah' | 'kinship' | 'duas';

const FAMILY_BOOKMARK_KEY = 'noor_family_bookmarks_v1';
const FAMILY_CHECKLIST_KEY = 'noor_family_checklist_v1';

function getTodayDateKey(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function loadBookmarks(): string[] {
  try {
    const raw = localStorage.getItem(FAMILY_BOOKMARK_KEY);
    return raw ? (JSON.parse(raw) as string[]) : [];
  } catch {
    return [];
  }
}

function loadChecklistForToday(): Record<string, boolean> {
  try {
    const raw = localStorage.getItem(FAMILY_CHECKLIST_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as {dateKey?: string; checked?: Record<string, boolean>};
    if (parsed.dateKey === getTodayDateKey() && parsed.checked) {
      return parsed.checked;
    }
    return {};
  } catch {
    return {};
  }
}

export const FamilyTarbiyahView: React.FC<FamilyTarbiyahViewProps> = ({
  initialSearchQuery = '',
  onShareCard,
  onOpenMarital,
}) => {
  const [subTab, setSubTab] = useState<FamilySubTab>('parents');
  const [searchQuery, setSearchQuery] = useState(initialSearchQuery);
  const [showBookmarkedOnly, setShowBookmarkedOnly] = useState(false);
  const [bookmarks, setBookmarks] = useState<string[]>(loadBookmarks);
  const [checkedHabits, setCheckedHabits] = useState<Record<string, boolean>>(loadChecklistForToday);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // Bengali TTS audio state
  const ttsAudioRef = useRef<HTMLAudioElement | null>(null);
  const ttsTokenRef = useRef(0);
  const ttsQueueRef = useRef<{chunks: string[]; idx: number; itemId: string} | null>(null);
  const [speakingTtsId, setSpeakingTtsId] = useState<string | null>(null);

  useEffect(() => {
    if (initialSearchQuery) {
      setSearchQuery(initialSearchQuery);
      const q = initialSearchQuery.toLowerCase();
      if (q.includes('সন্তান') || q.includes('তরবিয়ত') || q.includes('শিশু')) {
        setSubTab('tarbiyah');
      } else if (q.includes('আত্মীয়') || q.includes('প্রতিবেশী')) {
        setSubTab('kinship');
      } else if (q.includes('দোয়া') || q.includes('চেকলিস্ট')) {
        setSubTab('duas');
      } else {
        setSubTab('parents');
      }
    }
  }, [initialSearchQuery]);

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
    setSpeakingTtsId(null);
  };

  useEffect(() => {
    return () => {
      stopTts();
    };
  }, []);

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
    if (speakingTtsId === itemId) {
      stopTts();
      return;
    }
    stopTts();

    const chunks = splitBengaliTtsChunks(fullText, 180);
    if (chunks.length === 0) return;

    const token = ttsTokenRef.current;
    ttsQueueRef.current = {chunks, idx: 0, itemId};
    setSpeakingTtsId(itemId);

    if (hasNativeTtsSupport()) {
      chunks.slice(0, 3).forEach((c) => prefetchNativeTts(c, 'bn-BD'));
    } else {
      prefetchWebBanglaChunks(chunks);
    }

    void playNextTtsChunk(token);
  };

  const toggleBookmark = (id: string) => {
    setBookmarks((prev) => {
      const next = prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id];
      try {
        localStorage.setItem(FAMILY_BOOKMARK_KEY, JSON.stringify(next));
      } catch {
        // ignore storage errors
      }
      return next;
    });
  };

  const toggleHabit = (id: string) => {
    setCheckedHabits((prev) => {
      const next = {...prev, [id]: !prev[id]};
      try {
        localStorage.setItem(
          FAMILY_CHECKLIST_KEY,
          JSON.stringify({dateKey: getTodayDateKey(), checked: next})
        );
      } catch {
        // ignore storage errors
      }
      return next;
    });
  };

  const copyText = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      setTimeout(() => setCopiedId((curr) => (curr === id ? null : curr)), 1600);
    } catch {
      // ignore clipboard errors
    }
  };

  const activeCategory: FamilySectionCategory | null = useMemo(() => {
    if (subTab === 'parents') return 'মা-বাবার হক';
    if (subTab === 'tarbiyah') return 'সন্তান প্রতিপালন';
    if (subTab === 'kinship') return 'আত্মীয় ও প্রতিবেশী';
    return null;
  }, [subTab]);

  const normalizedQuery = searchQuery.trim().toLowerCase();

  const visibleGuideItems = useMemo(() => {
    return FAMILY_GUIDE_ITEMS.filter((item) => {
      if (showBookmarkedOnly && !bookmarks.includes(item.id)) return false;
      if (normalizedQuery) {
        const text =
          `${item.titleBn} ${item.summaryBn} ${item.meaningBn || ''} ${item.actionPointsBn.join(' ')} ${item.reference}`.toLowerCase();
        return text.includes(normalizedQuery);
      }
      if (activeCategory && item.category !== activeCategory) return false;
      return true;
    });
  }, [activeCategory, bookmarks, normalizedQuery, showBookmarkedOnly]);

  const visibleDuas = useMemo(() => {
    return FAMILY_DUAS.filter((dua) => {
      if (showBookmarkedOnly && !bookmarks.includes(dua.id)) return false;
      if (!normalizedQuery) return true;
      const text = `${dua.titleBn} ${dua.purposeBn} ${dua.meaningBn} ${dua.reference}`.toLowerCase();
      return text.includes(normalizedQuery);
    });
  }, [bookmarks, normalizedQuery, showBookmarkedOnly]);

  const completedHabitCount = useMemo(
    () => FAMILY_HABIT_CHECKLIST.filter((h) => Boolean(checkedHabits[h.id])).length,
    [checkedHabits]
  );

  const renderGuideCard = (item: FamilyGuideItem) => {
    const isBookmarked = bookmarks.includes(item.id);
    const isTtsPlaying = speakingTtsId === item.id;
    const spokenPayload = `${item.titleBn}। ${item.summaryBn}। ${
      item.meaningBn ? `অর্থ: ${item.meaningBn}। ` : ''
    }করণীয়: ${item.actionPointsBn.join('। ')}`;

    return (
      <article
        key={item.id}
        className="rounded-2xl border border-stone-200/90 dark:border-emerald-950/70 bg-white dark:bg-[#121C19] p-4 sm:p-5 space-y-3.5 shadow-sm"
      >
        <div className="flex items-start justify-between gap-3">
          <div className="space-y-1 min-w-0">
            <p className="text-[11px] font-semibold text-emerald-700 dark:text-emerald-400">
              {item.category}
              {item.stageTag ? ` · ${item.stageTag}` : ''}
            </p>
            <h3 className="text-base sm:text-lg font-bold text-stone-900 dark:text-stone-100 leading-snug">
              {item.titleBn}
            </h3>
          </div>

          <button
            type="button"
            onClick={() => toggleBookmark(item.id)}
            aria-label={isBookmarked ? 'বুকমার্ক সরান' : 'বুকমার্ক করুন'}
            className={`min-h-[40px] min-w-[40px] rounded-xl border flex items-center justify-center shrink-0 transition-colors ${
              isBookmarked
                ? 'border-amber-300 dark:border-amber-700/70 bg-amber-50 dark:bg-amber-950/50 text-amber-600 dark:text-amber-300'
                : 'border-stone-200 dark:border-emerald-900/60 bg-stone-50 dark:bg-[#0F1815] text-stone-500 dark:text-stone-400 hover:text-emerald-700'
            }`}
          >
            <Bookmark className={`w-4 h-4 ${isBookmarked ? 'fill-current' : ''}`} />
          </button>
        </div>

        <p className="text-sm text-stone-700 dark:text-stone-300 leading-relaxed">
          {item.summaryBn}
        </p>

        {item.arabic && (
          <div className="rounded-xl border border-emerald-200/70 dark:border-emerald-900/60 bg-emerald-50/45 dark:bg-[#0F1815] p-3.5 space-y-2">
            <p
              dir="rtl"
              lang="ar"
              className="font-arabic text-right text-xl sm:text-2xl leading-[2.15] text-stone-900 dark:text-stone-100"
            >
              {item.arabic}
            </p>
            {item.pronunciationBn && (
              <p className="text-xs sm:text-sm text-emerald-900 dark:text-emerald-300 leading-relaxed">
                <span className="font-semibold">উচ্চারণ:</span> {item.pronunciationBn}
              </p>
            )}
            {item.meaningBn && (
              <p className="text-xs sm:text-sm text-stone-700 dark:text-stone-300 leading-relaxed">
                <span className="font-semibold">অর্থ:</span> {item.meaningBn}
              </p>
            )}
          </div>
        )}

        <div className="space-y-2">
          <p className="text-xs font-bold text-stone-800 dark:text-stone-200">
            গুরুত্বপূর্ণ করণীয় ও আদব
          </p>
          <ul className="space-y-1.5">
            {item.actionPointsBn.map((point, idx) => (
              <li
                key={idx}
                className="flex items-start gap-2 text-xs sm:text-sm text-stone-700 dark:text-stone-300 leading-relaxed"
              >
                <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                <span>{point}</span>
              </li>
            ))}
          </ul>
        </div>

        {item.avoidPointsBn && item.avoidPointsBn.length > 0 && (
          <div className="rounded-xl bg-amber-50/70 dark:bg-amber-950/25 border border-amber-200/70 dark:border-amber-900/50 p-3 space-y-1">
            <p className="text-xs font-bold text-amber-900 dark:text-amber-300">বর্জনীয় বিষয়</p>
            {item.avoidPointsBn.map((pt, idx) => (
              <p key={idx} className="text-xs text-amber-900/90 dark:text-amber-200 leading-relaxed">
                • {pt}
              </p>
            ))}
          </div>
        )}

        <div className="pt-1 flex flex-wrap items-center justify-between gap-2 border-t border-stone-100 dark:border-emerald-950/60">
          <span className="text-[11px] font-medium text-stone-500 dark:text-stone-400">
            সূত্র: {item.reference}
          </span>

          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => speakBengali(item.id, spokenPayload)}
              className={`min-h-[38px] px-3 py-1.5 rounded-xl border text-xs font-semibold inline-flex items-center gap-1.5 transition-colors ${
                isTtsPlaying
                  ? 'border-emerald-600 bg-emerald-700 text-white'
                  : 'border-stone-200 dark:border-emerald-900/70 bg-stone-50 dark:bg-[#0F1815] text-stone-700 dark:text-stone-200 hover:border-emerald-600/50'
              }`}
            >
              {isTtsPlaying ? <Square className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
              <span>{isTtsPlaying ? 'থামান' : 'শুনুন'}</span>
            </button>

            <button
              type="button"
              onClick={() =>
                copyText(
                  item.id,
                  `${item.titleBn}\n${item.summaryBn}\n\nকরণীয়:\n${item.actionPointsBn
                    .map((p) => `- ${p}`)
                    .join('\n')}\n\nসূত্র: ${item.reference}`
                )
              }
              className="min-h-[38px] px-3 py-1.5 rounded-xl border border-stone-200 dark:border-emerald-900/70 bg-stone-50 dark:bg-[#0F1815] text-xs font-semibold text-stone-700 dark:text-stone-200 inline-flex items-center gap-1.5"
            >
              {copiedId === item.id ? (
                <Check className="w-3.5 h-3.5 text-emerald-600" />
              ) : (
                <Copy className="w-3.5 h-3.5" />
              )}
              <span>{copiedId === item.id ? 'কপি হয়েছে' : 'কপি'}</span>
            </button>

            {onShareCard && (
              <button
                type="button"
                onClick={() =>
                  onShareCard({
                    badge: `পারিবারিক তরবিয়ত · ${item.category}`,
                    arabic: item.arabic,
                    bangla: item.meaningBn || `${item.titleBn} — ${item.summaryBn}`,
                    reference: item.reference,
                  })
                }
                className="min-h-[38px] px-3 py-1.5 rounded-xl border border-emerald-200 dark:border-emerald-800 bg-emerald-50/75 dark:bg-emerald-950/60 text-xs font-semibold text-emerald-800 dark:text-emerald-300 inline-flex items-center gap-1.5"
              >
                <Share2 className="w-3.5 h-3.5" />
                <span>শেয়ার কার্ড</span>
              </button>
            )}
          </div>
        </div>
      </article>
    );
  };

  const renderDuaCard = (dua: FamilyDuaItem) => {
    const isBookmarked = bookmarks.includes(dua.id);
    const isTtsPlaying = speakingTtsId === dua.id;
    const spokenPayload = `${dua.titleBn}। উচ্চারণ: ${dua.pronunciationBn}। অর্থ: ${dua.meaningBn}`;

    return (
      <article
        key={dua.id}
        className="rounded-2xl border border-stone-200/90 dark:border-emerald-950/70 bg-white dark:bg-[#121C19] p-4 sm:p-5 space-y-3 shadow-sm"
      >
        <div className="flex items-start justify-between gap-3">
          <div className="space-y-1">
            <p className="text-[11px] font-semibold text-emerald-700 dark:text-emerald-400">
              পারিবারিক দোয়া · {dua.reference}
            </p>
            <h3 className="text-base font-bold text-stone-900 dark:text-stone-100">
              {dua.titleBn}
            </h3>
            <p className="text-xs text-stone-500 dark:text-stone-400">{dua.purposeBn}</p>
          </div>
          <button
            type="button"
            onClick={() => toggleBookmark(dua.id)}
            aria-label={isBookmarked ? 'বুকমার্ক সরান' : 'বুকমার্ক করুন'}
            className={`min-h-[40px] min-w-[40px] rounded-xl border flex items-center justify-center shrink-0 transition-colors ${
              isBookmarked
                ? 'border-amber-300 dark:border-amber-700/70 bg-amber-50 dark:bg-amber-950/50 text-amber-600 dark:text-amber-300'
                : 'border-stone-200 dark:border-emerald-900/60 bg-stone-50 dark:bg-[#0F1815] text-stone-500 dark:text-stone-400'
            }`}
          >
            <Bookmark className={`w-4 h-4 ${isBookmarked ? 'fill-current' : ''}`} />
          </button>
        </div>

        <div className="rounded-xl border border-emerald-200/70 dark:border-emerald-900/60 bg-emerald-50/45 dark:bg-[#0F1815] p-3.5 space-y-2">
          <p
            dir="rtl"
            lang="ar"
            className="font-arabic text-right text-xl sm:text-2xl leading-[2.15] text-stone-900 dark:text-stone-100"
          >
            {dua.arabic}
          </p>
          <p className="text-xs sm:text-sm text-emerald-900 dark:text-emerald-300 leading-relaxed">
            <span className="font-semibold">উচ্চারণ:</span> {dua.pronunciationBn}
          </p>
          <p className="text-xs sm:text-sm text-stone-700 dark:text-stone-300 leading-relaxed">
            <span className="font-semibold">অর্থ:</span> {dua.meaningBn}
          </p>
        </div>

        <div className="flex flex-wrap items-center justify-end gap-1.5">
          <button
            type="button"
            onClick={() => speakBengali(dua.id, spokenPayload)}
            className={`min-h-[38px] px-3 py-1.5 rounded-xl border text-xs font-semibold inline-flex items-center gap-1.5 transition-colors ${
              isTtsPlaying
                ? 'border-emerald-600 bg-emerald-700 text-white'
                : 'border-stone-200 dark:border-emerald-900/70 bg-stone-50 dark:bg-[#0F1815] text-stone-700 dark:text-stone-200'
            }`}
          >
            {isTtsPlaying ? <Square className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
            <span>{isTtsPlaying ? 'থামান' : 'শুনুন'}</span>
          </button>

          <button
            type="button"
            onClick={() =>
              copyText(
                dua.id,
                `${dua.titleBn}\n${dua.arabic}\nউচ্চারণ: ${dua.pronunciationBn}\nঅর্থ: ${dua.meaningBn}\n(${dua.reference})`
              )
            }
            className="min-h-[38px] px-3 py-1.5 rounded-xl border border-stone-200 dark:border-emerald-900/70 bg-stone-50 dark:bg-[#0F1815] text-xs font-semibold text-stone-700 dark:text-stone-200 inline-flex items-center gap-1.5"
          >
            {copiedId === dua.id ? (
              <Check className="w-3.5 h-3.5 text-emerald-600" />
            ) : (
              <Copy className="w-3.5 h-3.5" />
            )}
            <span>{copiedId === dua.id ? 'কপি হয়েছে' : 'কপি'}</span>
          </button>

          {onShareCard && (
            <button
              type="button"
              onClick={() =>
                onShareCard({
                  badge: 'পারিবারিক দোয়া',
                  arabic: dua.arabic,
                  bangla: dua.meaningBn,
                  reference: dua.reference,
                })
              }
              className="min-h-[38px] px-3 py-1.5 rounded-xl border border-emerald-200 dark:border-emerald-800 bg-emerald-50/75 dark:bg-emerald-950/60 text-xs font-semibold text-emerald-800 dark:text-emerald-300 inline-flex items-center gap-1.5"
            >
              <Share2 className="w-3.5 h-3.5" />
              <span>শেয়ার কার্ড</span>
            </button>
          )}
        </div>
      </article>
    );
  };

  return (
    <div className="space-y-5">
      {/* Header Banner */}
      <section className="rounded-3xl border border-emerald-200/80 dark:border-emerald-900/70 bg-gradient-to-br from-emerald-50 via-white to-amber-50/45 dark:from-[#12201C] dark:via-[#101A17] dark:to-[#171C15] p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="space-y-1.5 max-w-2xl">
            <p className="text-xs font-semibold text-emerald-700 dark:text-emerald-400">
              ইসলামিক পারিবারিক গাইড · কুরআন ও সহিহ সুন্নাহ ভিত্তিক
            </p>
            <h1 className="text-xl sm:text-2xl font-bold text-stone-900 dark:text-stone-100">
              পারিবারিক তরবিয়ত ও মা-বাবার হক
            </h1>
            <p className="text-xs sm:text-sm text-stone-600 dark:text-stone-300 leading-relaxed">
              মা-বাবার খেদমত, বয়স উপযোগী সন্তান প্রতিপালন, আত্মীয়তা রক্ষা এবং পরিবারের বরকতময় দোয়া ও দৈনন্দিন আমল।
            </p>
          </div>

          {onOpenMarital && (
            <button
              type="button"
              onClick={onOpenMarital}
              className="min-h-[42px] px-3.5 py-2 rounded-xl border border-rose-200 dark:border-rose-900/70 bg-white dark:bg-[#121C19] text-xs font-semibold text-rose-700 dark:text-rose-300 inline-flex items-center gap-1.5 shrink-0 hover:border-rose-400 transition-colors"
            >
              <Heart className="w-4 h-4" />
              <span>আদর্শ দাম্পত্য গাইড দেখুন</span>
            </button>
          )}
        </div>

        {/* Search + Bookmark Filter */}
        <div className="flex flex-col sm:flex-row gap-2.5">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="খুঁজুন... (যেমন: মায়ের মর্যাদা, সন্তান, প্রতিবেশী, দোয়া)"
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

          <button
            type="button"
            onClick={() => setShowBookmarkedOnly((prev) => !prev)}
            className={`min-h-[44px] px-4 py-2 rounded-xl border text-xs font-semibold inline-flex items-center justify-center gap-2 transition-colors ${
              showBookmarkedOnly
                ? 'border-amber-500 bg-amber-600 text-white'
                : 'border-stone-200 dark:border-emerald-900/70 bg-white dark:bg-[#0F1815] text-stone-700 dark:text-stone-200'
            }`}
          >
            <Bookmark className={`w-4 h-4 ${showBookmarkedOnly ? 'fill-current' : ''}`} />
            <span>সংরক্ষিত ({toBengaliDigits(bookmarks.length)})</span>
          </button>
        </div>

        {/* SubTabs */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          <button
            type="button"
            onClick={() => setSubTab('parents')}
            className={`min-h-[44px] px-3 py-2 rounded-xl border text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-1.5 transition-colors ${
              subTab === 'parents'
                ? 'border-emerald-700 bg-emerald-700 text-white'
                : 'border-stone-200 dark:border-emerald-900/70 bg-white dark:bg-[#0F1815] text-stone-700 dark:text-stone-200'
            }`}
          >
            <HandHeart className="w-4 h-4 shrink-0" />
            <span>মা-বাবার হক</span>
          </button>
          <button
            type="button"
            onClick={() => setSubTab('tarbiyah')}
            className={`min-h-[44px] px-3 py-2 rounded-xl border text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-1.5 transition-colors ${
              subTab === 'tarbiyah'
                ? 'border-emerald-700 bg-emerald-700 text-white'
                : 'border-stone-200 dark:border-emerald-900/70 bg-white dark:bg-[#0F1815] text-stone-700 dark:text-stone-200'
            }`}
          >
            <Sparkles className="w-4 h-4 shrink-0" />
            <span>সন্তান তরবিয়ত</span>
          </button>
          <button
            type="button"
            onClick={() => setSubTab('kinship')}
            className={`min-h-[44px] px-3 py-2 rounded-xl border text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-1.5 transition-colors ${
              subTab === 'kinship'
                ? 'border-emerald-700 bg-emerald-700 text-white'
                : 'border-stone-200 dark:border-emerald-900/70 bg-white dark:bg-[#0F1815] text-stone-700 dark:text-stone-200'
            }`}
          >
            <Users className="w-4 h-4 shrink-0" />
            <span>আত্মীয় ও প্রতিবেশী</span>
          </button>
          <button
            type="button"
            onClick={() => setSubTab('duas')}
            className={`min-h-[44px] px-3 py-2 rounded-xl border text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-1.5 transition-colors ${
              subTab === 'duas'
                ? 'border-emerald-700 bg-emerald-700 text-white'
                : 'border-stone-200 dark:border-emerald-900/70 bg-white dark:bg-[#0F1815] text-stone-700 dark:text-stone-200'
            }`}
          >
            <Home className="w-4 h-4 shrink-0" />
            <span>দোয়া ও চেকলিস্ট</span>
          </button>
        </div>
      </section>

      {/* Main Content */}
      {subTab === 'duas' && !normalizedQuery ? (
        <div className="space-y-5">
          {/* Today's Family Habit Checklist */}
          <section className="rounded-2xl border border-emerald-200/80 dark:border-emerald-900/70 bg-white dark:bg-[#121C19] p-4 sm:p-5 space-y-3.5 shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-base font-bold text-stone-900 dark:text-stone-100">
                  আজকের পারিবারিক আমল চেকলিস্ট
                </h2>
                <p className="text-xs text-stone-500 dark:text-stone-400">
                  প্রতিদিন ছোট ছোট এই অভ্যাসগুলো ঘরে বরকত ও ভালোবাসা বাড়ায়
                </p>
              </div>
              <span className="text-xs font-bold text-emerald-700 dark:text-emerald-300 tabular-nums">
                {toBengaliDigits(completedHabitCount)} / {toBengaliDigits(FAMILY_HABIT_CHECKLIST.length)} সম্পন্ন
              </span>
            </div>

            <div className="h-2 rounded-full bg-stone-100 dark:bg-emerald-950 overflow-hidden">
              <div
                className="h-full bg-emerald-600 transition-all duration-300"
                style={{
                  width: `${Math.round(
                    (completedHabitCount / FAMILY_HABIT_CHECKLIST.length) * 100
                  )}%`,
                }}
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
              {FAMILY_HABIT_CHECKLIST.map((habit) => {
                const isDone = Boolean(checkedHabits[habit.id]);
                return (
                  <button
                    key={habit.id}
                    type="button"
                    onClick={() => toggleHabit(habit.id)}
                    className={`min-h-[54px] text-left p-3 rounded-xl border flex items-start gap-3 transition-colors ${
                      isDone
                        ? 'border-emerald-400 dark:border-emerald-700 bg-emerald-50/75 dark:bg-emerald-950/45'
                        : 'border-stone-200 dark:border-emerald-950/70 bg-stone-50/70 dark:bg-[#0F1815] hover:border-emerald-500/50'
                    }`}
                  >
                    <span
                      className={`w-5 h-5 rounded-md border flex items-center justify-center shrink-0 mt-0.5 ${
                        isDone
                          ? 'bg-emerald-600 border-emerald-600 text-white'
                          : 'border-stone-300 dark:border-emerald-800 bg-white dark:bg-[#121C19]'
                      }`}
                    >
                      {isDone && <Check className="w-3.5 h-3.5" />}
                    </span>
                    <span className="min-w-0">
                      <span
                        className={`block text-xs sm:text-sm font-semibold ${
                          isDone
                            ? 'text-emerald-950 dark:text-emerald-100 line-through decoration-emerald-500/70'
                            : 'text-stone-800 dark:text-stone-100'
                        }`}
                      >
                        {habit.titleBn}
                      </span>
                      <span className="block text-[11px] text-stone-500 dark:text-stone-400 mt-0.5">
                        {habit.category} · {habit.subtitleBn}
                      </span>
                    </span>
                  </button>
                );
              })}
            </div>
          </section>

          <div className="space-y-3.5">{visibleDuas.map(renderDuaCard)}</div>
        </div>
      ) : (
        <div className="space-y-4">
          {visibleGuideItems.length > 0 ? (
            visibleGuideItems.map(renderGuideCard)
          ) : !normalizedQuery || visibleDuas.length === 0 ? (
            <div className="rounded-2xl border border-stone-200 dark:border-emerald-950/70 bg-white dark:bg-[#121C19] p-8 text-center text-sm text-stone-500 dark:text-stone-400">
              {showBookmarkedOnly
                ? 'এখনো কোনো বিষয় বুকমার্ক করা হয়নি।'
                : `“${searchQuery}” সম্পর্কিত কোনো তথ্য পাওয়া যায়নি।`}
            </div>
          ) : null}

          {normalizedQuery && visibleDuas.length > 0 && (
            <div className="space-y-3.5 pt-2">
              <h2 className="text-sm font-bold text-stone-800 dark:text-stone-200">
                পারিবারিক দোয়া থেকে ফলাফল
              </h2>
              {visibleDuas.map(renderDuaCard)}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
