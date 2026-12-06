import React, {useCallback, useEffect, useMemo, useRef, useState} from 'react';
import {
  Bell,
  Check,
  CheckCircle2,
  Copy,
  Flame,
  ListFilter,
  Moon,
  Pause,
  Play,
  RotateCcw,
  SkipForward,
  Square,
  Sunrise,
  Volume2,
} from 'lucide-react';
import {EVENING_ADHKAR, MORNING_ADHKAR} from '../data/adhkarData';
import {AdhkarItem, AdhkarPeriod, SmartNotificationConfig} from '../types/islamic';
import {getDatePartsInTimeZone, toBengaliDigits} from '../utils/bengali';
import {requestDailyReminderPermission} from '../utils/dailyAmalReminder';
import {
  SMART_NOTIF_UPDATED_EVENT,
  cancelTodayNightCheckInIfRecorded,
  loadSmartNotificationConfig,
  saveSmartNotificationConfig,
} from '../utils/smartNotifications';

interface AdhkarViewProps {
  now: Date;
  timeZone: string;
}

const STORAGE_KEY = 'noor_adhkar_progress_v1';

type AdhkarProgressMap = Record<string, Record<string, number>>;
type FilterMode = 'all' | 'remaining' | 'completed';

function formatDateKey(d: Date, timeZone?: string): string {
  const {year, month, day} = getDatePartsInTimeZone(d, timeZone);
  return `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

function getPrevDateKey(dateKey: string): string {
  const [y, m, d] = dateKey.split('-').map(Number);
  const dt = new Date(Date.UTC(y, (m || 1) - 1, d || 1));
  dt.setUTCDate(dt.getUTCDate() - 1);
  return `${dt.getUTCFullYear()}-${String(dt.getUTCMonth() + 1).padStart(2, '0')}-${String(
    dt.getUTCDate()
  ).padStart(2, '0')}`;
}

function loadProgress(): AdhkarProgressMap {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

function splitArabicSegments(text: string): string[] {
  const cleaned = text.replace(/۝/g, '।').replace(/\s+/g, ' ').trim();
  const rawParts = cleaned
    .split(/(?<=[،.؛।!؟])\s+/)
    .map((s) => s.replace(/।/g, '').trim())
    .filter(Boolean);
  return rawParts.length > 0 ? rawParts : [cleaned.replace(/।/g, '')];
}

export const AdhkarView: React.FC<AdhkarViewProps> = ({now, timeZone}) => {
  const initialPeriod: AdhkarPeriod =
    getDatePartsInTimeZone(now, timeZone).hour < 15 ? 'morning' : 'evening';

  const [period, setPeriod] = useState<AdhkarPeriod>(initialPeriod);
  const [progressByDate, setProgressByDate] = useState<AdhkarProgressMap>(() =>
    loadProgress()
  );
  const [filterMode, setFilterMode] = useState<FilterMode>('all');
  const [showPronunciation, setShowPronunciation] = useState(true);
  const [arabicSize, setArabicSize] = useState<'md' | 'lg' | 'xl'>('lg');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [confirmResetToday, setConfirmResetToday] = useState(false);
  const [smartNotifConfig, setSmartNotifConfig] = useState<SmartNotificationConfig>(() =>
    loadSmartNotificationConfig()
  );
  const [adhkarReminderNotice, setAdhkarReminderNotice] = useState<string | null>(null);

  // Audio playback state
  const [playingId, setPlayingId] = useState<string | null>(null);
  const [isPaused, setIsPaused] = useState(false);
  const [playbackMode, setPlaybackMode] = useState<'audio' | 'tts' | null>(null);
  const [playbackSpeed, setPlaybackSpeed] = useState<0.85 | 1 | 1.25>(1);
  const [autoPlayNext, setAutoPlayNext] = useState(true);
  const [audioNotice, setAudioNotice] = useState<string | null>(null);

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const playSessionRef = useRef<number>(0);
  const autoPlayNextRef = useRef(autoPlayNext);
  autoPlayNextRef.current = autoPlayNext;
  const playbackSpeedRef = useRef(playbackSpeed);
  playbackSpeedRef.current = playbackSpeed;

  const todayKey = useMemo(() => formatDateKey(now, timeZone), [now, timeZone]);
  const legacyTodayKey = useMemo(() => {
    const {year, month, day} = getDatePartsInTimeZone(now, timeZone);
    return `${year}-${month}-${day}`;
  }, [now, timeZone]);

  const todayCounts = useMemo(() => {
    return progressByDate[todayKey] || progressByDate[legacyTodayKey] || {};
  }, [progressByDate, todayKey, legacyTodayKey]);

  const items = useMemo(
    () => (period === 'morning' ? MORNING_ADHKAR : EVENING_ADHKAR),
    [period]
  );

  const itemsRef = useRef<AdhkarItem[]>(items);
  itemsRef.current = items;

  // Listen for backup restore / cross-tab updates
  useEffect(() => {
    const sync = () => setProgressByDate(loadProgress());
    const syncSmart = () => setSmartNotifConfig(loadSmartNotificationConfig());
    window.addEventListener('storage', sync);
    window.addEventListener(SMART_NOTIF_UPDATED_EVENT, syncSmart);
    return () => {
      window.removeEventListener('storage', sync);
      window.removeEventListener(SMART_NOTIF_UPDATED_EVENT, syncSmart);
    };
  }, []);

  const handleTogglePeriodReminder = async () => {
    setAdhkarReminderNotice(null);
    const key = period === 'morning' ? 'morningAdhkarEnabled' : 'eveningAdhkarEnabled';
    const nextEnabled = !smartNotifConfig[key];
    if (nextEnabled) {
      const perm = await requestDailyReminderPermission();
      if (perm !== 'granted') {
        setAdhkarReminderNotice(
          'রিমাইন্ডার পেতে ফোনের বা ব্রাউজারের নোটিফিকেশন অনুমতি দিন।'
        );
      }
    }
    const nextConfig: SmartNotificationConfig = {
      ...smartNotifConfig,
      [key]: nextEnabled,
    };
    setSmartNotifConfig(nextConfig);
    saveSmartNotificationConfig(nextConfig);
    setAdhkarReminderNotice(
      nextEnabled
        ? period === 'morning'
          ? 'সকালের আযকারের নীরব রিমাইন্ডার চালু হয়েছে (ফজরের ২৫ মি. পর)।'
          : 'সন্ধ্যার আযকারের নীরব রিমাইন্ডার চালু হয়েছে (আসরের ২৫ মি. পর)।'
        : period === 'morning'
          ? 'সকালের আযকার রিমাইন্ডার বন্ধ করা হয়েছে।'
          : 'সন্ধ্যার আযকার রিমাইন্ডার বন্ধ করা হয়েছে।'
    );
  };

  const persistProgress = useCallback(
    (updater: (prev: AdhkarProgressMap) => AdhkarProgressMap) => {
      setProgressByDate((prev) => {
        const next = updater(prev);
        try {
          localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
          void cancelTodayNightCheckInIfRecorded(new Date(), timeZone);
        } catch {
          // ignore storage quota errors
        }
        return next;
      });
    },
    [timeZone]
  );

  const stopPlayback = useCallback(() => {
    playSessionRef.current += 1;
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.src = '';
      audioRef.current = null;
    }
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    setPlayingId(null);
    setIsPaused(false);
    setPlaybackMode(null);
  }, []);

  // Cleanup audio on unmount or period switch
  useEffect(() => {
    return () => {
      stopPlayback();
    };
  }, [stopPlayback, period]);

  const speakArabicSegments = useCallback(
    (
      item: AdhkarItem,
      sessionId: number,
      onComplete: () => void
    ) => {
      if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
        setAudioNotice(
          'আপনার ব্রাউজারে আরবি ভয়েস (Speech Synthesis) সমর্থিত নয়। তবে কুরআনের সূরা ও আয়াতুল কুরসীর অডিও চালু থাকবে।'
        );
        if (sessionId === playSessionRef.current) {
          setPlayingId(null);
          setIsPaused(false);
          setPlaybackMode(null);
        }
        return;
      }

      const synth = window.speechSynthesis;
      synth.cancel();

      const segments = splitArabicSegments(item.arabic);
      const voices = synth.getVoices();
      const arabicVoice =
        voices.find((v) => v.lang.toLowerCase() === 'ar-sa') ||
        voices.find((v) => v.lang.toLowerCase().startsWith('ar'));

      if (voices.length > 0 && !arabicVoice) {
        setAudioNotice(
          'ডিভাইসে আরবি TTS ভয়েস ইনস্টল না থাকায় ব্রাউজারের ডিফল্ট ভয়েস ব্যবহৃত হচ্ছে। কুরআনের সূরাগুলোতে সরাসরি তিলাওয়াত শুনতে পারবেন।'
        );
      } else {
        setAudioNotice(null);
      }

      setPlaybackMode('tts');
      setPlayingId(item.id);
      setIsPaused(false);

      let index = 0;
      const speakNextSegment = () => {
        if (sessionId !== playSessionRef.current) return;
        if (index >= segments.length) {
          onComplete();
          return;
        }
        const utter = new SpeechSynthesisUtterance(segments[index]);
        utter.lang = arabicVoice?.lang || 'ar-SA';
        if (arabicVoice) utter.voice = arabicVoice;
        utter.rate = playbackSpeedRef.current;

        utter.onend = () => {
          if (sessionId !== playSessionRef.current) return;
          index += 1;
          speakNextSegment();
        };
        utter.onerror = () => {
          if (sessionId !== playSessionRef.current) return;
          setAudioNotice(
            'এই ডিভাইসে ভয়েস প্লেব্যাক চালু করা যায়নি। নিচে আরবি ও বাংলা উচ্চারণ দেখে পাঠ করুন।'
          );
          stopPlayback();
        };

        synth.speak(utter);
      };

      speakNextSegment();
    },
    [stopPlayback]
  );

  const playItem = useCallback(
    (item: AdhkarItem) => {
      // Toggle pause/resume if clicking the currently active item
      if (playingId === item.id) {
        if (playbackMode === 'audio' && audioRef.current) {
          if (isPaused) {
            void audioRef.current.play();
            setIsPaused(false);
          } else {
            audioRef.current.pause();
            setIsPaused(true);
          }
          return;
        }
        if (playbackMode === 'tts' && 'speechSynthesis' in window) {
          if (isPaused) {
            window.speechSynthesis.resume();
            setIsPaused(false);
          } else {
            window.speechSynthesis.pause();
            setIsPaused(true);
          }
          return;
        }
      }

      // Start fresh playback
      stopPlayback();
      const sessionId = playSessionRef.current;
      setAudioNotice(null);

      const handleItemFinished = () => {
        if (sessionId !== playSessionRef.current) return;
        if (autoPlayNextRef.current) {
          const list = itemsRef.current;
          const idx = list.findIndex((it) => it.id === item.id);
          if (idx >= 0 && idx + 1 < list.length) {
            playItem(list[idx + 1]);
            return;
          }
        }
        setPlayingId(null);
        setIsPaused(false);
        setPlaybackMode(null);
      };

      if (item.quranAudioUrl) {
        const audio = new Audio(item.quranAudioUrl);
        audio.playbackRate = playbackSpeedRef.current;
        audioRef.current = audio;
        setPlayingId(item.id);
        setIsPaused(false);
        setPlaybackMode('audio');

        audio.onended = () => {
          handleItemFinished();
        };
        audio.onerror = () => {
          if (sessionId !== playSessionRef.current) return;
          audioRef.current = null;
          speakArabicSegments(item, sessionId, handleItemFinished);
        };

        audio.play().catch(() => {
          if (sessionId !== playSessionRef.current) return;
          audioRef.current = null;
          speakArabicSegments(item, sessionId, handleItemFinished);
        });
      } else {
        speakArabicSegments(item, sessionId, handleItemFinished);
      }
    },
    [isPaused, playbackMode, playingId, speakArabicSegments, stopPlayback]
  );

  // Sync playback rate live if user switches speed while audio is playing
  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.playbackRate = playbackSpeed;
    }
  }, [playbackSpeed]);

  const handlePlayAllOrToggle = () => {
    if (playingId) {
      const currentItem = items.find((i) => i.id === playingId);
      if (currentItem) {
        playItem(currentItem);
        return;
      }
    }
    const firstPending =
      items.find((i) => (todayCounts[i.id] || 0) < i.targetCount) || items[0];
    if (firstPending) {
      playItem(firstPending);
    }
  };

  const handlePlayNext = () => {
    if (!playingId) {
      if (items[0]) playItem(items[0]);
      return;
    }
    const idx = items.findIndex((i) => i.id === playingId);
    const nextItem = items[(idx + 1) % items.length];
    if (nextItem) playItem(nextItem);
  };

  const updateItemCount = (item: AdhkarItem, delta: number) => {
    persistProgress((prev) => {
      const dayMap = {...(prev[todayKey] || prev[legacyTodayKey] || {})};
      const cur = dayMap[item.id] || 0;
      const nextVal = Math.max(0, Math.min(item.targetCount, cur + delta));
      dayMap[item.id] = nextVal;
      return {...prev, [todayKey]: dayMap};
    });
  };

  const toggleItemComplete = (item: AdhkarItem) => {
    persistProgress((prev) => {
      const dayMap = {...(prev[todayKey] || prev[legacyTodayKey] || {})};
      const cur = dayMap[item.id] || 0;
      dayMap[item.id] = cur >= item.targetCount ? 0 : item.targetCount;
      return {...prev, [todayKey]: dayMap};
    });
  };

  const handleResetPeriodToday = () => {
    persistProgress((prev) => {
      const dayMap = {...(prev[todayKey] || prev[legacyTodayKey] || {})};
      for (const item of items) {
        delete dayMap[item.id];
      }
      return {...prev, [todayKey]: dayMap};
    });
    setConfirmResetToday(false);
  };

  const handleCopy = async (item: AdhkarItem) => {
    const text = `${item.titleBn}\n${item.arabic}\nউচ্চারণ: ${item.pronunciationBn}\nঅর্থ: ${item.meaningBn}\nফযিলত: ${item.virtueBn}\n(${item.reference})`;
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(item.id);
      setTimeout(() => setCopiedId(null), 1800);
    } catch {
      // Clipboard blocked
    }
  };

  const stats = useMemo(() => {
    const countDone = (list: AdhkarItem[]) =>
      list.filter((i) => (todayCounts[i.id] || 0) >= i.targetCount).length;

    const morningDone = countDone(MORNING_ADHKAR);
    const eveningDone = countDone(EVENING_ADHKAR);
    const activeList = period === 'morning' ? MORNING_ADHKAR : EVENING_ADHKAR;
    const activeDone = period === 'morning' ? morningDone : eveningDone;
    const activePercent = Math.round((activeDone / activeList.length) * 100);

    const totalRecitationsDone = activeList.reduce(
      (sum, item) => sum + Math.min(todayCounts[item.id] || 0, item.targetCount),
      0
    );
    const totalRecitationsTarget = activeList.reduce(
      (sum, item) => sum + item.targetCount,
      0
    );

    // Streak: consecutive days where user completed >= 5 items in a day
    const dayCompletedEnough = (dk: string) => {
      const map = progressByDate[dk];
      if (!map) return false;
      const allItems = [...MORNING_ADHKAR, ...EVENING_ADHKAR];
      const completedItems = allItems.filter(
        (it) => (map[it.id] || 0) >= it.targetCount
      ).length;
      return completedItems >= 5;
    };

    let streakDays = 0;
    let cursor = todayKey;
    if (!dayCompletedEnough(cursor)) {
      cursor = getPrevDateKey(cursor);
    }
    for (let i = 0; i < 365; i += 1) {
      if (dayCompletedEnough(cursor)) {
        streakDays += 1;
        cursor = getPrevDateKey(cursor);
      } else {
        break;
      }
    }

    return {
      morningDone,
      morningTotal: MORNING_ADHKAR.length,
      eveningDone,
      eveningTotal: EVENING_ADHKAR.length,
      activeDone,
      activeTotal: activeList.length,
      activePercent,
      totalRecitationsDone,
      totalRecitationsTarget,
      streakDays,
    };
  }, [period, todayCounts, progressByDate, todayKey]);

  const filteredItems = useMemo(() => {
    return items.filter((item) => {
      const cur = todayCounts[item.id] || 0;
      const done = cur >= item.targetCount;
      if (filterMode === 'remaining') return !done;
      if (filterMode === 'completed') return done;
      return true;
    });
  }, [items, todayCounts, filterMode]);

  const activePlayingItem = useMemo(
    () => items.find((i) => i.id === playingId) || null,
    [items, playingId]
  );

  const arabicTextClass =
    arabicSize === 'xl'
      ? 'text-2xl sm:text-3xl leading-[2.3]'
      : arabicSize === 'lg'
        ? 'text-xl sm:text-2xl leading-[2.2]'
        : 'text-lg sm:text-xl leading-[2.1]';

  return (
    <div className="space-y-5">
      {/* Header & Period Switcher */}
      <div className="rounded-2xl border border-stone-200/90 dark:border-emerald-950/70 bg-white dark:bg-[#121C19] p-5 space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 text-xs font-semibold text-emerald-700 dark:text-emerald-400">
              <span>দৈনিক রূহানী আমল ও সুরক্ষা</span>
              <span aria-hidden="true">·</span>
              <span className="inline-flex items-center gap-1 tabular-nums">
                <Flame className="w-3.5 h-3.5 text-amber-500" />
                ধারাবাহিকতা {toBengaliDigits(stats.streakDays)} দিন
              </span>
            </div>
            <h1 className="text-xl sm:text-2xl font-bold text-stone-900 dark:text-stone-100 mt-1">
              সকাল ও সন্ধ্যার মাসনূন আযকার
            </h1>
            <p className="text-xs sm:text-sm text-stone-500 dark:text-stone-400 mt-0.5">
              অডিও প্লেব্যাক, তাসবিহ গণনা ও দৈনিক অগ্রগতি ট্র্যাকিংসহ প্রামাণিক যিকিরসমূহ
            </p>
          </div>

          {/* Morning / Evening Segmented Toggle */}
          <div className="grid grid-cols-2 gap-2 p-1 rounded-2xl bg-stone-100 dark:bg-[#0D1512] border border-stone-200/80 dark:border-emerald-950/70 shrink-0">
            <button
              type="button"
              onClick={() => {
                setPeriod('morning');
                setConfirmResetToday(false);
              }}
              className={`min-h-[44px] flex items-center justify-center gap-2 px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold transition-all whitespace-nowrap ${
                period === 'morning'
                  ? 'bg-emerald-700 text-white shadow-sm'
                  : 'text-stone-600 dark:text-stone-300 hover:text-stone-900 dark:hover:text-white'
              }`}
            >
              <Sunrise className="w-4 h-4 shrink-0" />
              <span>সকাল ({toBengaliDigits(stats.morningDone)}/{toBengaliDigits(stats.morningTotal)})</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setPeriod('evening');
                setConfirmResetToday(false);
              }}
              className={`min-h-[44px] flex items-center justify-center gap-2 px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold transition-all whitespace-nowrap ${
                period === 'evening'
                  ? 'bg-emerald-700 text-white shadow-sm'
                  : 'text-stone-600 dark:text-stone-300 hover:text-stone-900 dark:hover:text-white'
              }`}
            >
              <Moon className="w-4 h-4 shrink-0" />
              <span>সন্ধ্যা ({toBengaliDigits(stats.eveningDone)}/{toBengaliDigits(stats.eveningTotal)})</span>
            </button>
          </div>
        </div>

        {/* Optional Silent Adhkar Reminder Bar */}
        <div className="flex flex-wrap items-center justify-between gap-2.5 rounded-xl border border-stone-200/80 dark:border-emerald-950/60 bg-stone-50/80 dark:bg-[#0F1815] px-3.5 py-2.5">
          <div className="flex items-center gap-2 min-w-0">
            <Bell className="w-4 h-4 text-emerald-700 dark:text-emerald-400 shrink-0" />
            <div className="min-w-0">
              <p className="text-xs font-semibold text-stone-800 dark:text-stone-200">
                {period === 'morning'
                  ? 'সকালের আযকার নীরব রিমাইন্ডার (ফজরের ২৫ মি. পর)'
                  : 'সন্ধ্যার আযকার নীরব রিমাইন্ডার (আসরের ২৫ মি. পর)'}
              </p>
              {adhkarReminderNotice && (
                <p className="text-[11px] text-emerald-700 dark:text-emerald-300">
                  {adhkarReminderNotice}
                </p>
              )}
            </div>
          </div>
          <button
            type="button"
            onClick={() => void handleTogglePeriodReminder()}
            className={`min-h-[34px] px-3 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
              (period === 'morning'
                ? smartNotifConfig.morningAdhkarEnabled
                : smartNotifConfig.eveningAdhkarEnabled)
                ? 'bg-emerald-700 text-white hover:bg-emerald-800'
                : 'bg-white dark:bg-[#121C19] border border-stone-200 dark:border-emerald-900/70 text-stone-700 dark:text-stone-200 hover:bg-stone-100 dark:hover:bg-emerald-950/50'
            }`}
          >
            {(period === 'morning'
              ? smartNotifConfig.morningAdhkarEnabled
              : smartNotifConfig.eveningAdhkarEnabled)
              ? 'চালু আছে'
              : 'চালু করুন'}
          </button>
        </div>

        {/* Daily Progress Summary Bar */}
        <div className="rounded-xl border border-emerald-200/80 dark:border-emerald-900/60 bg-emerald-50/70 dark:bg-emerald-950/30 p-4 space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs sm:text-sm">
            <div className="flex items-center gap-2 font-semibold text-emerald-950 dark:text-emerald-200 tabular-nums">
              <CheckCircle2 className="w-4 h-4 text-emerald-700 dark:text-emerald-400 shrink-0" />
              <span>
                {period === 'morning' ? 'আজকের সকালের অগ্রগতি' : 'আজকের সন্ধ্যার অগ্রগতি'}:{' '}
                {toBengaliDigits(stats.activeDone)} / {toBengaliDigits(stats.activeTotal)}টি আযকার সম্পন্ন
              </span>
            </div>
            <div className="flex items-center gap-3 text-xs text-emerald-800 dark:text-emerald-300 tabular-nums">
              <span>
                মোট পাঠ: {toBengaliDigits(stats.totalRecitationsDone)} /{' '}
                {toBengaliDigits(stats.totalRecitationsTarget)} বার
              </span>
              <span className="font-bold">{toBengaliDigits(stats.activePercent)}%</span>
            </div>
          </div>

          <div className="h-2.5 w-full rounded-full bg-emerald-200/70 dark:bg-emerald-950 overflow-hidden">
            <div
              className="h-full rounded-full bg-emerald-700 dark:bg-emerald-500 transition-all duration-300"
              style={{width: `${stats.activePercent}%`}}
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-[11px] text-stone-600 dark:text-stone-400">
            <span>
              {period === 'morning'
                ? 'সর্বোত্তম সময়: ফজরের সালাতের পর থেকে সূর্যোদয় পর্যন্ত (বেলা গড়ালেও পড়া যায়)'
                : 'সর্বোত্তম সময়: আসরের পর থেকে মাগরিবের পূর্ব পর্যন্ত (সন্ধ্যাতেও পড়া যায়)'}
            </span>
            {stats.activeDone > 0 && (
              <div>
                {!confirmResetToday ? (
                  <button
                    type="button"
                    onClick={() => setConfirmResetToday(true)}
                    className="inline-flex items-center gap-1 text-stone-500 hover:text-rose-600 dark:text-stone-400 dark:hover:text-rose-400 font-medium transition-colors"
                  >
                    <RotateCcw className="w-3 h-3" />
                    <span>আজকের হিসাব রিসেট</span>
                  </button>
                ) : (
                  <span className="inline-flex items-center gap-2">
                    <span className="text-rose-600 dark:text-rose-400 font-medium">নিশ্চিত?</span>
                    <button
                      type="button"
                      onClick={handleResetPeriodToday}
                      className="px-2 py-0.5 rounded bg-rose-600 text-white font-semibold"
                    >
                      হ্যাঁ, রিসেট
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmResetToday(false)}
                      className="px-2 py-0.5 rounded bg-stone-200 dark:bg-stone-800 text-stone-700 dark:text-stone-300"
                    >
                      না
                    </button>
                  </span>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Audio Player Control Bar */}
        <div className="rounded-xl border border-stone-200/90 dark:border-emerald-900/60 bg-stone-50/90 dark:bg-[#0E1714] p-3.5 sm:p-4 space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <span
                className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                  playingId && !isPaused
                    ? 'bg-emerald-700 text-white animate-pulse'
                    : 'bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300'
                }`}
              >
                <Volume2 className="w-5 h-5" />
              </span>
              <div className="min-w-0">
                <p className="text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                  {playingId
                    ? isPaused
                      ? 'বিরতি দেওয়া হয়েছে'
                      : playbackMode === 'audio'
                        ? 'কুরআন তিলাওয়াত চলছে (শাইখ আফাসী)'
                        : 'আরবি অডিও আবৃত্তি চলছে'
                    : 'অডিও প্লেব্যাক প্লেয়ার'}
                </p>
                <p className="text-sm font-bold text-stone-900 dark:text-stone-100 truncate">
                  {activePlayingItem
                    ? activePlayingItem.titleBn
                    : `${period === 'morning' ? 'সকালের' : 'সন্ধ্যার'} সবগুলো আযকার শুনতে প্লে চাপুন`}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={handlePlayAllOrToggle}
                className="min-h-[40px] inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap"
              >
                {playingId && !isPaused ? (
                  <>
                    <Pause className="w-4 h-4" />
                    <span>বিরতি</span>
                  </>
                ) : (
                  <>
                    <Play className="w-4 h-4" />
                    <span>{playingId ? 'চালু করুন' : 'সব শুনুন'}</span>
                  </>
                )}
              </button>

              {playingId && (
                <>
                  <button
                    type="button"
                    onClick={handlePlayNext}
                    className="min-h-[40px] inline-flex items-center gap-1 px-3 py-1.5 rounded-xl border border-stone-200 dark:border-emerald-900/70 bg-white dark:bg-[#121C19] text-stone-700 dark:text-stone-200 text-xs font-medium hover:bg-stone-100 dark:hover:bg-emerald-950/40 transition-colors"
                    aria-label="পরবর্তী যিকির শুনুন"
                  >
                    <SkipForward className="w-4 h-4" />
                    <span>পরবর্তী</span>
                  </button>
                  <button
                    type="button"
                    onClick={stopPlayback}
                    className="min-h-[40px] inline-flex items-center gap-1 px-3 py-1.5 rounded-xl border border-rose-200 dark:border-rose-900/70 bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300 text-xs font-medium"
                    aria-label="অডিও বন্ধ করুন"
                  >
                    <Square className="w-3.5 h-3.5" />
                    <span>থামান</span>
                  </button>
                </>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-stone-200/80 dark:border-emerald-950/70 text-xs">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setAutoPlayNext((v) => !v)}
                className={`px-2.5 py-1 rounded-lg border font-medium transition-colors ${
                  autoPlayNext
                    ? 'bg-emerald-700/10 border-emerald-600/40 text-emerald-800 dark:text-emerald-300'
                    : 'border-stone-200 dark:border-emerald-900/70 text-stone-500 dark:text-stone-400'
                }`}
              >
                অটো-প্লে পরপর: {autoPlayNext ? 'চালু' : 'বন্ধ'}
              </button>
            </div>

            <div className="flex items-center gap-1.5">
              <span className="text-stone-500 dark:text-stone-400">গতি:</span>
              {([0.85, 1, 1.25] as const).map((spd) => (
                <button
                  key={spd}
                  type="button"
                  onClick={() => setPlaybackSpeed(spd)}
                  className={`px-2 py-1 rounded-lg font-medium tabular-nums transition-colors ${
                    playbackSpeed === spd
                      ? 'bg-emerald-700 text-white'
                      : 'bg-white dark:bg-[#121C19] border border-stone-200 dark:border-emerald-900/70 text-stone-600 dark:text-stone-300'
                  }`}
                >
                  {toBengaliDigits(spd)}x
                </button>
              ))}
            </div>
          </div>

          {audioNotice && (
            <div className="rounded-lg bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/70 px-3 py-2 text-xs text-amber-900 dark:text-amber-200">
              {audioNotice}
            </div>
          )}
        </div>

        {/* Filter & Reading Controls */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-1.5 flex-wrap">
            <ListFilter className="w-4 h-4 text-stone-400 mr-1" />
            {(
              [
                {id: 'all', label: `সবগুলো (${toBengaliDigits(items.length)})`},
                {
                  id: 'remaining',
                  label: `বাকি আছে (${toBengaliDigits(stats.activeTotal - stats.activeDone)})`,
                },
                {id: 'completed', label: `সম্পন্ন (${toBengaliDigits(stats.activeDone)})`},
              ] as const
            ).map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setFilterMode(f.id)}
                className={`min-h-[36px] px-3 py-1 rounded-xl text-xs font-medium border transition-colors ${
                  filterMode === f.id
                    ? 'bg-emerald-700 border-emerald-700 text-white'
                    : 'bg-stone-50 dark:bg-[#0F1815] border-stone-200 dark:border-emerald-900/70 text-stone-700 dark:text-stone-300'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setShowPronunciation((v) => !v)}
              className={`min-h-[36px] px-3 py-1 rounded-xl text-xs font-medium border transition-colors ${
                showPronunciation
                  ? 'border-emerald-600/40 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-300'
                  : 'border-stone-200 dark:border-emerald-900/70 text-stone-600 dark:text-stone-300'
              }`}
            >
              বাংলা উচ্চারণ: {showPronunciation ? 'দৃশ্যমান' : 'লুকানো'}
            </button>

            <div className="inline-flex items-center rounded-xl border border-stone-200 dark:border-emerald-900/70 overflow-hidden">
              {(
                [
                  {id: 'md', label: 'A-'},
                  {id: 'lg', label: 'A'},
                  {id: 'xl', label: 'A+'},
                ] as const
              ).map((sz) => (
                <button
                  key={sz.id}
                  type="button"
                  onClick={() => setArabicSize(sz.id)}
                  className={`min-h-[34px] px-2.5 text-xs font-semibold transition-colors ${
                    arabicSize === sz.id
                      ? 'bg-emerald-700 text-white'
                      : 'bg-white dark:bg-[#0F1815] text-stone-600 dark:text-stone-300'
                  }`}
                >
                  {sz.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Adhkar Cards List */}
      {filteredItems.length === 0 ? (
        <div className="rounded-2xl border border-stone-200/90 dark:border-emerald-950/70 bg-white dark:bg-[#121C19] p-10 text-center space-y-2">
          <CheckCircle2 className="w-10 h-10 text-emerald-600 dark:text-emerald-400 mx-auto" />
          <p className="text-base font-bold text-stone-900 dark:text-stone-100">
            {filterMode === 'remaining'
              ? 'মাশাআল্লাহ! এই সময়ের সবগুলো আযকার সম্পন্ন হয়েছে।'
              : 'এখনো কোনো আযকার সম্পন্ন হিসেবে চিহ্নিত হয়নি।'}
          </p>
          <button
            type="button"
            onClick={() => setFilterMode('all')}
            className="mt-2 px-4 py-2 rounded-xl bg-emerald-700 text-white text-xs font-semibold"
          >
            সবগুলো আযকার দেখুন
          </button>
        </div>
      ) : (
        <div className="space-y-4">
          {filteredItems.map((item, idx) => {
            const currentCount = todayCounts[item.id] || 0;
            const isCompleted = currentCount >= item.targetCount;
            const isPlayingThis = playingId === item.id;
            const itemPct = Math.min(
              100,
              Math.round((currentCount / item.targetCount) * 100)
            );

            return (
              <article
                key={item.id}
                className={`rounded-2xl border p-5 sm:p-6 space-y-4 transition-all ${
                  isPlayingThis
                    ? 'border-emerald-600 dark:border-emerald-500 ring-2 ring-emerald-500/20 bg-white dark:bg-[#121C19]'
                    : isCompleted
                      ? 'border-emerald-300/90 dark:border-emerald-800/80 bg-emerald-50/40 dark:bg-emerald-950/20'
                      : 'border-stone-200/90 dark:border-emerald-950/70 bg-white dark:bg-[#121C19]'
                }`}
              >
                {/* Card Header */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="flex items-start gap-3">
                    <span
                      className={`w-8 h-8 rounded-xl text-xs font-bold flex items-center justify-center shrink-0 tabular-nums ${
                        isCompleted
                          ? 'bg-emerald-700 text-white'
                          : 'bg-stone-100 dark:bg-[#0D1512] text-stone-700 dark:text-stone-300'
                      }`}
                    >
                      {isCompleted ? (
                        <Check className="w-4 h-4" />
                      ) : (
                        toBengaliDigits(idx + 1)
                      )}
                    </span>
                    <div>
                      <h2 className="text-base sm:text-lg font-bold text-stone-900 dark:text-stone-100">
                        {item.titleBn}
                      </h2>
                      <div className="flex flex-wrap items-center gap-2 mt-0.5 text-xs text-stone-500 dark:text-stone-400">
                        <span>পাঠের সংখ্যা: {toBengaliDigits(item.targetCount)} বার</span>
                        {item.quranAudioUrl && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="text-emerald-700 dark:text-emerald-400 font-medium">
                              তিলাওয়াত অডিও যুক্ত
                            </span>
                          </>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Audio & Copy Actions */}
                  <div className="flex items-center gap-2 self-end sm:self-center shrink-0">
                    <button
                      type="button"
                      onClick={() => playItem(item)}
                      className={`min-h-[40px] inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-semibold border transition-colors ${
                        isPlayingThis && !isPaused
                          ? 'bg-emerald-700 border-emerald-700 text-white'
                          : 'border-emerald-600/40 bg-emerald-50 dark:bg-emerald-950/50 text-emerald-800 dark:text-emerald-300 hover:bg-emerald-100 dark:hover:bg-emerald-900/50'
                      }`}
                    >
                      {isPlayingThis && !isPaused ? (
                        <>
                          <Pause className="w-3.5 h-3.5" />
                          <span>বিরতি</span>
                        </>
                      ) : (
                        <>
                          <Play className="w-3.5 h-3.5" />
                          <span>{isPlayingThis ? 'চালু করুন' : 'শুনুন'}</span>
                        </>
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={() => handleCopy(item)}
                      aria-label="দোয়া কপি করুন"
                      className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl border border-stone-200 dark:border-emerald-900/70 text-stone-600 dark:text-stone-300 hover:bg-stone-100 dark:hover:bg-emerald-950/40 transition-colors"
                    >
                      {copiedId === item.id ? (
                        <Check className="w-4 h-4 text-emerald-600" />
                      ) : (
                        <Copy className="w-4 h-4" />
                      )}
                    </button>
                  </div>
                </div>

                {/* Arabic Text */}
                <p
                  dir="rtl"
                  className={`font-arabic text-right text-stone-900 dark:text-stone-50 bg-stone-50/90 dark:bg-[#0E1714] rounded-xl p-4 sm:p-5 border border-stone-100 dark:border-emerald-950/60 ${arabicTextClass}`}
                >
                  {item.arabic}
                </p>

                {/* Pronunciation & Meaning */}
                <div className="space-y-2.5 text-sm leading-relaxed">
                  {showPronunciation && (
                    <p className="text-stone-700 dark:text-stone-300">
                      <span className="font-semibold text-stone-900 dark:text-stone-100">
                        উচ্চারণ:{' '}
                      </span>
                      {item.pronunciationBn}
                    </p>
                  )}
                  <p className="text-stone-600 dark:text-stone-300">
                    <span className="font-semibold text-stone-900 dark:text-stone-100">
                      অর্থ:{' '}
                    </span>
                    {item.meaningBn}
                  </p>
                </div>

                {/* Virtue & Reference */}
                <div className="rounded-xl bg-amber-50/60 dark:bg-amber-950/25 border border-amber-200/70 dark:border-amber-900/50 px-3.5 py-2.5 text-xs text-amber-950 dark:text-amber-200 space-y-1">
                  <p>
                    <span className="font-semibold">ফযিলত: </span>
                    {item.virtueBn}
                  </p>
                  <p className="text-[11px] text-amber-800/80 dark:text-amber-300/80">
                    সূত্র: {item.reference}
                  </p>
                </div>

                {/* Interactive Counter & Completion Footer */}
                <div className="pt-2 border-t border-stone-200/80 dark:border-emerald-950/70 space-y-2.5">
                  {item.targetCount > 1 && (
                    <div className="h-1.5 w-full rounded-full bg-stone-200 dark:bg-emerald-950 overflow-hidden">
                      <div
                        className="h-full rounded-full bg-emerald-600 dark:bg-emerald-500 transition-all duration-200"
                        style={{width: `${itemPct}%`}}
                      />
                    </div>
                  )}

                  <div className="flex flex-wrap items-center justify-between gap-2.5">
                    <div className="flex items-center gap-2 flex-wrap">
                      <button
                        type="button"
                        onClick={() => updateItemCount(item, 1)}
                        disabled={isCompleted}
                        className={`min-h-[44px] inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs sm:text-sm font-bold transition-all tabular-nums ${
                          isCompleted
                            ? 'bg-emerald-700 text-white cursor-default'
                            : 'bg-emerald-700 hover:bg-emerald-800 active:scale-[0.98] text-white'
                        }`}
                      >
                        {isCompleted ? (
                          <>
                            <CheckCircle2 className="w-4 h-4" />
                            <span>
                              সম্পন্ন ({toBengaliDigits(currentCount)} /{' '}
                              {toBengaliDigits(item.targetCount)})
                            </span>
                          </>
                        ) : (
                          <span>
                            +১ গণনা ({toBengaliDigits(currentCount)} /{' '}
                            {toBengaliDigits(item.targetCount)})
                          </span>
                        )}
                      </button>

                      {item.targetCount >= 10 && !isCompleted && (
                        <button
                          type="button"
                          onClick={() => updateItemCount(item, 10)}
                          className="min-h-[44px] px-3 py-2 rounded-xl border border-emerald-600/40 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-300 text-xs font-bold tabular-nums hover:bg-emerald-100 dark:hover:bg-emerald-900/40 transition-colors"
                        >
                          +১০
                        </button>
                      )}
                    </div>

                    <button
                      type="button"
                      onClick={() => toggleItemComplete(item)}
                      className={`min-h-[40px] px-3.5 py-1.5 rounded-xl border text-xs font-semibold transition-colors ${
                        isCompleted
                          ? 'border-stone-200 dark:border-emerald-900/70 text-stone-600 dark:text-stone-300 hover:bg-stone-100 dark:hover:bg-emerald-950/40'
                          : 'border-emerald-600/40 text-emerald-800 dark:text-emerald-300 hover:bg-emerald-50 dark:hover:bg-emerald-950/40'
                      }`}
                    >
                      {isCompleted ? 'রিসেট করুন' : 'সম্পন্ন চিহ্নিত করুন'}
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
};
