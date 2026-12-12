import React, {useEffect, useMemo, useRef, useState} from 'react';
import {
  Award,
  BookOpen,
  Check,
  CheckCircle2,
  RotateCcw,
  Search,
  Share2,
  Sparkles,
  Square,
  Star,
  Volume2,
  X,
} from 'lucide-react';
import {
  KIDS_ADAB_HABITS,
  KIDS_KALIMAS,
  KIDS_QUIZ_QUESTIONS,
  KIDS_STORIES,
} from '../data/kidsIslamicData';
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

interface KidsIslamicViewProps {
  initialSearchQuery?: string;
  onShareCard?: (payload: ShareCardPayload) => void;
}

type KidsSubTab = 'kalima' | 'adab' | 'stories' | 'quiz';

const KIDS_PROGRESS_KEY = 'noor_kids_progress_v1';

interface KidsProgressState {
  dateKey: string;
  doneHabitsToday: Record<string, boolean>;
  quizBestScore: number;
  bonusQuizStars: number;
  storiesReadIds: string[];
}

function getTodayKey(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(
    d.getDate()
  ).padStart(2, '0')}`;
}

function loadKidsProgress(): KidsProgressState {
  const today = getTodayKey();
  try {
    const raw = localStorage.getItem(KIDS_PROGRESS_KEY);
    if (!raw) {
      return {
        dateKey: today,
        doneHabitsToday: {},
        quizBestScore: 0,
        bonusQuizStars: 0,
        storiesReadIds: [],
      };
    }
    const parsed = JSON.parse(raw) as KidsProgressState;
    return {
      dateKey: today,
      doneHabitsToday: parsed.dateKey === today && parsed.doneHabitsToday ? parsed.doneHabitsToday : {},
      quizBestScore: parsed.quizBestScore || 0,
      bonusQuizStars: parsed.bonusQuizStars || 0,
      storiesReadIds: Array.isArray(parsed.storiesReadIds) ? parsed.storiesReadIds : [],
    };
  } catch {
    return {
      dateKey: today,
      doneHabitsToday: {},
      quizBestScore: 0,
      bonusQuizStars: 0,
      storiesReadIds: [],
    };
  }
}

export const KidsIslamicView: React.FC<KidsIslamicViewProps> = ({
  initialSearchQuery = '',
  onShareCard,
}) => {
  const [subTab, setSubTab] = useState<KidsSubTab>('kalima');
  const [searchQuery, setSearchQuery] = useState(initialSearchQuery);
  const [progress, setProgress] = useState<KidsProgressState>(loadKidsProgress);

  // Quiz state
  const [quizIndex, setQuizIndex] = useState(0);
  const [selectedOption, setSelectedOption] = useState<number | null>(null);
  const [quizScore, setQuizScore] = useState(0);
  const [quizFinished, setQuizFinished] = useState(false);

  // Bengali TTS state
  const ttsAudioRef = useRef<HTMLAudioElement | null>(null);
  const ttsTokenRef = useRef(0);
  const ttsQueueRef = useRef<{chunks: string[]; idx: number; itemId: string} | null>(null);
  const [speakingId, setSpeakingId] = useState<string | null>(null);

  useEffect(() => {
    if (initialSearchQuery) {
      setSearchQuery(initialSearchQuery);
      const q = initialSearchQuery.toLowerCase();
      if (q.includes('গল্প') || q.includes('পাখি') || q.includes('রাখাল')) {
        setSubTab('stories');
      } else if (q.includes('কুইজ')) {
        setSubTab('quiz');
      } else if (q.includes('আদব') || q.includes('সালাম')) {
        setSubTab('adab');
      } else {
        setSubTab('kalima');
      }
    }
  }, [initialSearchQuery]);

  const saveProgress = (next: KidsProgressState) => {
    setProgress(next);
    try {
      localStorage.setItem(KIDS_PROGRESS_KEY, JSON.stringify(next));
    } catch {
      // ignore storage errors
    }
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
    if (speakingId === itemId) {
      stopTts();
      return;
    }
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

  const toggleHabit = (id: string) => {
    const nextDone = {...progress.doneHabitsToday, [id]: !progress.doneHabitsToday[id]};
    saveProgress({...progress, doneHabitsToday: nextDone});
  };

  const markStoryRead = (id: string) => {
    if (progress.storiesReadIds.includes(id)) return;
    saveProgress({...progress, storiesReadIds: [...progress.storiesReadIds, id]});
  };

  const todayAdabStars = useMemo(
    () =>
      KIDS_ADAB_HABITS.reduce(
        (sum, item) => sum + (progress.doneHabitsToday[item.id] ? item.stars : 0),
        0
      ),
    [progress.doneHabitsToday]
  );

  const totalStars = todayAdabStars + progress.storiesReadIds.length * 2 + progress.bonusQuizStars;

  const normalizedQuery = searchQuery.trim().toLowerCase();

  const filteredKalimas = useMemo(() => {
    if (!normalizedQuery) return KIDS_KALIMAS;
    return KIDS_KALIMAS.filter((k) =>
      `${k.titleBn} ${k.subtitleBn} ${k.pronunciationBn} ${k.meaningBn} ${k.kidLessonBn}`
        .toLowerCase()
        .includes(normalizedQuery)
    );
  }, [normalizedQuery]);

  const filteredAdab = useMemo(() => {
    if (!normalizedQuery) return KIDS_ADAB_HABITS;
    return KIDS_ADAB_HABITS.filter((a) =>
      `${a.titleBn} ${a.duaOrSunnahBn} ${a.explanationBn}`.toLowerCase().includes(normalizedQuery)
    );
  }, [normalizedQuery]);

  const filteredStories = useMemo(() => {
    if (!normalizedQuery) return KIDS_STORIES;
    return KIDS_STORIES.filter((s) =>
      `${s.titleBn} ${s.heroNameBn} ${s.storyParagraphsBn.join(' ')} ${s.moralBn}`
        .toLowerCase()
        .includes(normalizedQuery)
    );
  }, [normalizedQuery]);

  const currentQuestion = KIDS_QUIZ_QUESTIONS[quizIndex];

  const handleSelectOption = (optionIdx: number) => {
    if (selectedOption !== null) return;
    setSelectedOption(optionIdx);
    const isCorrect = optionIdx === currentQuestion.correctIndex;
    if (isCorrect) {
      setQuizScore((s) => s + 1);
    }
  };

  const handleNextQuestion = () => {
    if (quizIndex + 1 < KIDS_QUIZ_QUESTIONS.length) {
      setQuizIndex((i) => i + 1);
      setSelectedOption(null);
      return;
    }

    setQuizFinished(true);
    const best = Math.max(progress.quizBestScore, quizScore);
    const earnedBonus = Math.max(progress.bonusQuizStars, quizScore);
    saveProgress({
      ...progress,
      quizBestScore: best,
      bonusQuizStars: earnedBonus,
    });
  };

  const handleResetQuiz = () => {
    setQuizIndex(0);
    setSelectedOption(null);
    setQuizScore(0);
    setQuizFinished(false);
  };

  return (
    <div className="space-y-5">
      {/* Header Banner */}
      <section className="rounded-3xl border border-amber-200/80 dark:border-emerald-900/70 bg-gradient-to-br from-amber-50/85 via-white to-emerald-50/75 dark:from-[#12201C] dark:via-[#101A17] dark:to-[#181B12] p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="space-y-1.5 max-w-2xl">
            <p className="text-xs font-semibold text-amber-700 dark:text-amber-400">
              সোনামণিদের ইসলামি শিক্ষা · Kids Islamic Corner
            </p>
            <h1 className="text-xl sm:text-2xl font-bold text-stone-900 dark:text-stone-100">
              ছোটদের কালেমা, আদব, গল্প ও কুইজ
            </h1>
            <p className="text-xs sm:text-sm text-stone-600 dark:text-stone-300 leading-relaxed">
              আনন্দময় পরিবেশে শিশুদের জন্য সহজ ভাষায় কালেমা, দৈনন্দিন সুন্নাহ অভ্যাস, নবীজি ﷺ ও সাহাবীদের গল্প এবং মজার কুইজ।
            </p>
          </div>

          <div className="rounded-2xl border border-amber-300/80 dark:border-amber-800/70 bg-white/90 dark:bg-[#0F1815] px-4 py-2.5 flex items-center gap-2.5 shrink-0">
            <div className="w-9 h-9 rounded-xl bg-amber-100 dark:bg-amber-950/60 text-amber-600 dark:text-amber-300 flex items-center justify-center">
              <Star className="w-5 h-5 fill-current" />
            </div>
            <div>
              <p className="text-[11px] font-medium text-stone-500 dark:text-stone-400">
                অর্জিত তারা (Stars)
              </p>
              <p className="text-base font-bold text-stone-900 dark:text-stone-100 tabular-nums">
                {toBengaliDigits(totalStars)}টি
              </p>
            </div>
          </div>
        </div>

        {/* Search Input */}
        <div className="relative">
          <Search className="w-4 h-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="খুঁজুন... (যেমন: কালেমা, সালাম, পাখির গল্প, রাখাল)"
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

        {/* SubTabs */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          <button
            type="button"
            onClick={() => setSubTab('kalima')}
            className={`min-h-[44px] px-3 py-2 rounded-xl border text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-1.5 transition-colors ${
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
            onClick={() => setSubTab('adab')}
            className={`min-h-[44px] px-3 py-2 rounded-xl border text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-1.5 transition-colors ${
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
            onClick={() => setSubTab('stories')}
            className={`min-h-[44px] px-3 py-2 rounded-xl border text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-1.5 transition-colors ${
              subTab === 'stories'
                ? 'border-emerald-700 bg-emerald-700 text-white'
                : 'border-stone-200 dark:border-emerald-900/70 bg-white dark:bg-[#0F1815] text-stone-700 dark:text-stone-200'
            }`}
          >
            <BookOpen className="w-4 h-4 shrink-0" />
            <span>নবীজির গল্প</span>
          </button>

          <button
            type="button"
            onClick={() => setSubTab('quiz')}
            className={`min-h-[44px] px-3 py-2 rounded-xl border text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-1.5 transition-colors ${
              subTab === 'quiz'
                ? 'border-emerald-700 bg-emerald-700 text-white'
                : 'border-stone-200 dark:border-emerald-900/70 bg-white dark:bg-[#0F1815] text-stone-700 dark:text-stone-200'
            }`}
          >
            <Award className="w-4 h-4 shrink-0" />
            <span>মজার কুইজ</span>
          </button>
        </div>
      </section>

      {/* Kalima Tab */}
      {subTab === 'kalima' && (
        <div className="space-y-4">
          {filteredKalimas.map((k) => {
            const isSpeaking = speakingId === k.id;
            const ttsText = `${k.titleBn}। উচ্চারণ: ${k.pronunciationBn}। অর্থ: ${k.meaningBn}। ছোটদের শিক্ষা: ${k.kidLessonBn}`;
            return (
              <article
                key={k.id}
                className="rounded-2xl border border-stone-200/90 dark:border-emerald-950/70 bg-white dark:bg-[#121C19] p-4 sm:p-5 space-y-3 shadow-sm"
              >
                <div>
                  <p className="text-[11px] font-semibold text-emerald-700 dark:text-emerald-400">
                    {k.subtitleBn}
                  </p>
                  <h2 className="text-base sm:text-lg font-bold text-stone-900 dark:text-stone-100 mt-0.5">
                    {k.titleBn}
                  </h2>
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
        </div>
      )}

      {/* Daily Adab Checklist Tab */}
      {subTab === 'adab' && (
        <div className="space-y-4">
          <div className="rounded-2xl border border-amber-200/80 dark:border-emerald-900/70 bg-white dark:bg-[#121C19] p-4 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-bold text-stone-900 dark:text-stone-100">
                আজকের ভালো অভ্যাস ও স্টার কালেকশন
              </h2>
              <p className="text-xs text-stone-500 dark:text-stone-400">
                প্রতিটি ভালো কাজ করে ট্যাপ করলেই আজকের স্টার যোগ হবে
              </p>
            </div>
            <span className="text-sm font-bold text-amber-600 dark:text-amber-300 tabular-nums">
              আজকে {toBengaliDigits(todayAdabStars)}টি স্টার অর্জিত
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {filteredAdab.map((habit) => {
              const isDone = Boolean(progress.doneHabitsToday[habit.id]);
              return (
                <button
                  key={habit.id}
                  type="button"
                  onClick={() => toggleHabit(habit.id)}
                  className={`text-left rounded-2xl border p-4 space-y-2 transition-colors ${
                    isDone
                      ? 'border-emerald-500 bg-emerald-50/75 dark:bg-emerald-950/45'
                      : 'border-stone-200/90 dark:border-emerald-950/70 bg-white dark:bg-[#121C19] hover:border-emerald-500/60'
                  }`}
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
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Stories Tab */}
      {subTab === 'stories' && (
        <div className="space-y-4">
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
                      {story.ageTagBn} · {story.heroNameBn}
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
                    <span>{isRead ? 'পড়া সম্পন্ন (+২ তারা)' : 'পড়া শেষ করেছি (+২ তারা)'}</span>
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

      {/* Interactive Kids Quiz Tab */}
      {subTab === 'quiz' && (
        <section className="rounded-2xl border border-stone-200/90 dark:border-emerald-950/70 bg-white dark:bg-[#121C19] p-5 space-y-4 shadow-sm">
          {!quizFinished ? (
            <>
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-semibold text-stone-600 dark:text-stone-300">
                <span>
                  প্রশ্ন {toBengaliDigits(quizIndex + 1)} /{' '}
                  {toBengaliDigits(KIDS_QUIZ_QUESTIONS.length)}
                </span>
                <span className="text-emerald-700 dark:text-emerald-400 tabular-nums">
                  স্কোর: {toBengaliDigits(quizScore)}
                </span>
              </div>

              <div className="h-2 rounded-full bg-stone-100 dark:bg-emerald-950 overflow-hidden">
                <div
                  className="h-full bg-emerald-600 transition-all duration-300"
                  style={{
                    width: `${Math.round(((quizIndex + 1) / KIDS_QUIZ_QUESTIONS.length) * 100)}%`,
                  }}
                />
              </div>

              <h2 className="text-base sm:text-lg font-bold text-stone-900 dark:text-stone-100 pt-1">
                {currentQuestion.questionBn}
              </h2>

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
                      {opt}
                    </button>
                  );
                })}
              </div>

              {selectedOption !== null && (
                <div className="rounded-xl border border-emerald-200 dark:border-emerald-900/70 bg-emerald-50/60 dark:bg-[#0F1815] p-3.5 space-y-2.5">
                  <p className="text-xs font-bold text-emerald-800 dark:text-emerald-300">
                    {selectedOption === currentQuestion.correctIndex
                      ? 'মাশাআল্লাহ! একদম সঠিক উত্তর!'
                      : 'চমৎকার চেষ্টা! সঠিক তথ্যটি জেনে নাও:'}
                  </p>
                  <p className="text-xs sm:text-sm text-stone-700 dark:text-stone-200 leading-relaxed">
                    {currentQuestion.explanationBn}
                  </p>
                  <button
                    type="button"
                    onClick={handleNextQuestion}
                    className="min-h-[42px] px-4 py-2 rounded-xl bg-emerald-700 text-white text-xs sm:text-sm font-semibold"
                  >
                    {quizIndex + 1 < KIDS_QUIZ_QUESTIONS.length
                      ? 'পরবর্তী প্রশ্ন'
                      : 'ফলাফল দেখো'}
                  </button>
                </div>
              )}
            </>
          ) : (
            <div className="text-center py-4 space-y-3">
              <div className="w-14 h-14 rounded-2xl bg-amber-100 dark:bg-amber-950/60 text-amber-600 dark:text-amber-300 flex items-center justify-center mx-auto">
                <Award className="w-8 h-8" />
              </div>
              <h2 className="text-lg sm:text-xl font-bold text-stone-900 dark:text-stone-100">
                মাশাআল্লাহ! কুইজ সম্পন্ন হয়েছে
              </h2>
              <p className="text-sm text-stone-600 dark:text-stone-300">
                তোমার স্কোর: <strong className="text-emerald-700 dark:text-emerald-300">{toBengaliDigits(quizScore)}</strong> /{' '}
                {toBengaliDigits(KIDS_QUIZ_QUESTIONS.length)} (সর্বোচ্চ: {toBengaliDigits(progress.quizBestScore)})
              </p>
              <button
                type="button"
                onClick={handleResetQuiz}
                className="min-h-[44px] px-5 py-2.5 rounded-xl bg-emerald-700 text-white text-sm font-semibold inline-flex items-center gap-2"
              >
                <RotateCcw className="w-4 h-4" />
                <span>আবার খেলো</span>
              </button>
            </div>
          )}
        </section>
      )}
    </div>
  );
};
