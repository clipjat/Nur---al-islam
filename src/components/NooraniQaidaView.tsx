import React, {useCallback, useEffect, useMemo, useRef, useState} from 'react';
import {
  Award,
  BookOpen,
  CheckCircle2,
  Ear,
  GraduationCap,
  HelpCircle,
  Loader2,
  RefreshCw,
  Volume2,
  VolumeX,
} from 'lucide-react';
import {
  MADD_EXAMPLES,
  MAKHRAJ_ZONES,
  MakhrajZoneId,
  QAIDA_LESSONS,
  QAIDA_LETTERS,
  QaidaExampleItem,
  QaidaLesson,
  QaidaLetter,
  SUKUN_QALQALAH_EXAMPLES,
  TANWEEN_EXAMPLES,
  TASHDID_GHUNNAH_EXAMPLES,
} from '../data/nooraniQaidaData';
import {toBengaliDigits} from '../utils/bengali';
import {
  buildArabicTtsUrl,
  buildWebBanglaTtsUrl,
  hasNativeTtsSupport,
  peekArabicQaidaAudioSync,
  peekWebBanglaChunkSync,
  prefetchArabicQaidaAudio,
  prefetchWebBanglaChunk,
  speakNativeTts,
  speakWebArabicText,
  speakWebBengaliText,
  stopNativeTts,
  stopWebBengaliSpeech,
} from '../utils/quranAudioBridge';

const QAIDA_COMPLETED_KEY = 'noor_qaida_completed_lessons_v1';

const HARAKAT_PREVIEW_LETTERS = QAIDA_LETTERS.filter((l) => l.id !== 'alif').slice(0, 18);

const HARAKAT_FORMS: {
  id: 'fathah' | 'kasrah' | 'dammah';
  nameBn: string;
  mark: string;
  soundSuffixBn: string;
  vowelExampleBn: string;
}[] = [
  {
    id: 'fathah',
    nameBn: 'যবর (ফাতহাহ)',
    mark: '\u064E',
    soundSuffixBn: 'আ-কার (যেমন: বা, তা, সা)',
    vowelExampleBn: 'হালকা ও খোলা মুখে উচ্চারিত হয়',
  },
  {
    id: 'kasrah',
    nameBn: 'যের (কাসরাহ)',
    mark: '\u0650',
    soundSuffixBn: 'ই-কার (যেমন: বি, তি, সি)',
    vowelExampleBn: 'নিচের চোয়াল হালকা নামিয়ে পড়ুন',
  },
  {
    id: 'dammah',
    nameBn: 'পেশ (দাম্মাহ)',
    mark: '\u064F',
    soundSuffixBn: 'উ-কার (যেমন: বু, তু, সু)',
    vowelExampleBn: 'দুই ঠোঁট গোল করে পড়ুন',
  },
];

function loadCompletedLessons(): QaidaLesson['id'][] {
  try {
    const raw = localStorage.getItem(QAIDA_COMPLETED_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export const NooraniQaidaView: React.FC = () => {
  const [activeLessonId, setActiveLessonId] = useState<QaidaLesson['id']>('mufradat');
  const [selectedLetter, setSelectedLetter] = useState<QaidaLetter>(QAIDA_LETTERS[0]);
  const [selectedHarakatLetter, setSelectedHarakatLetter] = useState<QaidaLetter>(
    QAIDA_LETTERS[1] // ب
  );
  const [activeZoneId, setActiveZoneId] = useState<MakhrajZoneId>('halq');
  const [completedLessons, setCompletedLessons] = useState<QaidaLesson['id'][]>(() =>
    loadCompletedLessons()
  );
  const [slowMode, setSlowMode] = useState(true);
  const [playingKey, setPlayingKey] = useState<string | null>(null);
  const [loadingAudioKey, setLoadingAudioKey] = useState<string | null>(null);
  const [audioStatusNote, setAudioStatusNote] = useState<string | null>(null);

  // Quick audio recognition practice state (in Lesson 7 or quick check)
  const [quizTarget, setQuizTarget] = useState<QaidaLetter | null>(null);
  const [quizOptions, setQuizOptions] = useState<QaidaLetter[]>([]);
  const [quizChoiceId, setQuizChoiceId] = useState<string | null>(null);
  const [quizScore, setQuizScore] = useState(0);
  const [quizAttempts, setQuizAttempts] = useState(0);

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const playTokenRef = useRef(0);
  const activeAudioTokenRef = useRef(0);
  const fallbackHandledTokenRef = useRef(-1);
  const desiredRateRef = useRef(1);
  const activeFallbackMetaRef = useRef<{
    type: 'ar' | 'bn';
    text: string;
    rate: number;
  } | null>(null);

  const activeLesson = useMemo(
    () => QAIDA_LESSONS.find((l) => l.id === activeLessonId) || QAIDA_LESSONS[0],
    [activeLessonId]
  );

  const activeZone = useMemo(
    () => MAKHRAJ_ZONES.find((z) => z.id === activeZoneId) || MAKHRAJ_ZONES[1],
    [activeZoneId]
  );

  const stopAllQaidaAudio = useCallback(() => {
    playTokenRef.current += 1;
    activeFallbackMetaRef.current = null;
    stopWebBengaliSpeech();
    stopNativeTts();
    if (audioRef.current) {
      try {
        audioRef.current.pause();
        audioRef.current.removeAttribute('src');
        audioRef.current.load();
      } catch {
        // ignore
      }
    }
    setPlayingKey(null);
    setLoadingAudioKey(null);
  }, []);

  useEffect(() => {
    audioRef.current?.setAttribute('referrerpolicy', 'no-referrer');
    return () => {
      stopAllQaidaAudio();
    };
  }, [stopAllQaidaAudio]);

  // Warm first few basic Arabic letter pronunciations when Lesson 1 opens (web only; safe no-op on native)
  useEffect(() => {
    if (activeLessonId === 'mufradat') {
      QAIDA_LETTERS.slice(0, 6).forEach((l) => {
        void prefetchArabicQaidaAudio(l.spokenArabic);
      });
    }
  }, [activeLessonId]);

  const runQaidaSpeechFallback = useCallback(async (token: number) => {
    if (playTokenRef.current !== token) return;
    if (fallbackHandledTokenRef.current === token) return;
    fallbackHandledTokenRef.current = token;

    const meta = activeFallbackMetaRef.current;
    setLoadingAudioKey(null);
    if (!meta) {
      setPlayingKey(null);
      return;
    }

    if (meta.type === 'ar') {
      const spinTimer = window.setTimeout(() => {
        if (playTokenRef.current === token) setLoadingAudioKey(null);
      }, 260);
      let ok = await speakNativeTts(meta.text, 'ar-SA', meta.rate);
      window.clearTimeout(spinTimer);
      if (playTokenRef.current === token) setLoadingAudioKey(null);
      if (!ok && playTokenRef.current === token) {
        ok = await speakWebArabicText(meta.text, meta.rate);
      }
      if (playTokenRef.current === token) {
        if (!ok) {
          setAudioStatusNote(
            'উচ্চারণ অডিও লোড করা যায়নি; অনুগ্রহ করে ইন্টারনেট সংযোগ বা ডিভাইসের ভয়েস পরীক্ষা করুন।'
          );
        }
        setPlayingKey(null);
      }
      return;
    }

    const spinTimer = window.setTimeout(() => {
      if (playTokenRef.current === token) setLoadingAudioKey(null);
    }, 260);
    let ok = await speakNativeTts(meta.text, 'bn-BD', meta.rate);
    window.clearTimeout(spinTimer);
    if (playTokenRef.current === token) setLoadingAudioKey(null);
    if (!ok && playTokenRef.current === token) {
      const res = await speakWebBengaliText(meta.text, meta.rate);
      ok = res.spoken;
    }
    if (playTokenRef.current === token) {
      if (!ok) {
        setAudioStatusNote(
          'বাংলা গাইড অডিও চালু করা যায়নি; অনুগ্রহ করে ইন্টারনেট সংযোগ পরীক্ষা করুন।'
        );
      }
      setPlayingKey(null);
    }
  }, []);

  const playArabicSound = useCallback(
    (key: string, spokenArabic: string, directAudioUrl?: string) => {
      const audio = audioRef.current;
      playTokenRef.current += 1;
      const token = playTokenRef.current;
      activeAudioTokenRef.current = token;
      stopWebBengaliSpeech();
      stopNativeTts();

      const targetRate = directAudioUrl
        ? slowMode
          ? 0.88
          : 1.0
        : slowMode
          ? 0.9
          : 1.0;
      desiredRateRef.current = targetRate;
      activeFallbackMetaRef.current = {
        type: 'ar',
        text: spokenArabic,
        rate: targetRate,
      };

      setAudioStatusNote(null);
      setLoadingAudioKey(key);
      setPlayingKey(key);

      if ((!directAudioUrl && hasNativeTtsSupport()) || !audio) {
        void runQaidaSpeechFallback(token);
        return;
      }

      const cachedSrc = !directAudioUrl
        ? peekArabicQaidaAudioSync(spokenArabic)
        : null;
      const src = directAudioUrl || cachedSrc || buildArabicTtsUrl(spokenArabic);
      if (!directAudioUrl && !cachedSrc) {
        void prefetchArabicQaidaAudio(spokenArabic);
      }

      try {
        audio.pause();
        audio.currentTime = 0;
      } catch {
        // ignore reset errors before src change
      }
      audio.src = src;
      const playPromise = audio.play();
      if (playPromise && typeof playPromise.then === 'function') {
        playPromise
          .then(() => {
            if (playTokenRef.current === token) {
              setLoadingAudioKey(null);
            }
          })
          .catch((err) => {
            if ((err as DOMException)?.name === 'AbortError') return;
            void runQaidaSpeechFallback(token);
          });
      } else {
        setLoadingAudioKey(null);
      }
    },
    [slowMode, runQaidaSpeechFallback]
  );

  const playBengaliTip = useCallback(
    (key: string, tipText: string) => {
      const audio = audioRef.current;
      playTokenRef.current += 1;
      const token = playTokenRef.current;
      activeAudioTokenRef.current = token;
      stopWebBengaliSpeech();
      stopNativeTts();

      const targetRate = 0.96;
      desiredRateRef.current = targetRate;
      activeFallbackMetaRef.current = {
        type: 'bn',
        text: tipText,
        rate: targetRate,
      };

      setAudioStatusNote(null);
      setLoadingAudioKey(key);
      setPlayingKey(key);

      if (hasNativeTtsSupport() || !audio) {
        void runQaidaSpeechFallback(token);
        return;
      }

      const cachedSrc = peekWebBanglaChunkSync(tipText);
      const src = cachedSrc || buildWebBanglaTtsUrl(tipText);
      if (!cachedSrc) {
        void prefetchWebBanglaChunk(tipText);
      }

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
            if (playTokenRef.current === token) {
              setLoadingAudioKey(null);
            }
          })
          .catch((err) => {
            if ((err as DOMException)?.name === 'AbortError') return;
            void runQaidaSpeechFallback(token);
          });
      } else {
        setLoadingAudioKey(null);
      }
    },
    [runQaidaSpeechFallback]
  );

  const toggleLessonCompleted = (id: QaidaLesson['id']) => {
    setCompletedLessons((prev) => {
      const next = prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id];
      try {
        localStorage.setItem(QAIDA_COMPLETED_KEY, JSON.stringify(next));
      } catch {
        // ignore storage errors
      }
      return next;
    });
  };

  const generateNextListeningQuestion = useCallback(
    (autoPlay = true) => {
      const pool = QAIDA_LETTERS;
      const target = pool[Math.floor(Math.random() * pool.length)];
      const distractors: QaidaLetter[] = [];
      while (distractors.length < 3) {
        const cand = pool[Math.floor(Math.random() * pool.length)];
        if (cand.id !== target.id && !distractors.some((d) => d.id === cand.id)) {
          distractors.push(cand);
        }
      }
      const mixed = [target, ...distractors].sort(() => Math.random() - 0.5);
      setQuizTarget(target);
      setQuizOptions(mixed);
      setQuizChoiceId(null);
      if (autoPlay) {
        void playArabicSound(`quiz-${target.id}`, target.spokenArabic);
      }
    },
    [playArabicSound]
  );

  useEffect(() => {
    if (activeLessonId === 'makhraj_map' && !quizTarget) {
      generateNextListeningQuestion(false);
    }
  }, [activeLessonId, quizTarget, generateNextListeningQuestion]);

  const handleSelectQuizLetter = (letter: QaidaLetter) => {
    if (!quizTarget || quizChoiceId !== null) return;
    setQuizChoiceId(letter.id);
    setQuizAttempts((a) => a + 1);
    if (letter.id === quizTarget.id) {
      setQuizScore((s) => s + 1);
    }
  };

  const completionPct = Math.round((completedLessons.length / QAIDA_LESSONS.length) * 100);

  const renderExampleCards = (items: QaidaExampleItem[], prefix: string) => (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
      {items.map((item) => {
        const key = `${prefix}-${item.id}`;
        const isActive = playingKey === key;
        const isLoading = loadingAudioKey === key;
        return (
          <button
            key={item.id}
            type="button"
            onClick={() => void playArabicSound(key, item.spokenArabic, item.ayahAudioUrl)}
            className={`text-left rounded-2xl border p-4 transition-colors space-y-2 ${
              isActive
                ? 'border-emerald-600 bg-emerald-50/80 dark:bg-emerald-950/50 ring-2 ring-emerald-500/25'
                : 'border-stone-200/90 dark:border-emerald-950/70 bg-stone-50/60 dark:bg-[#0F1815] hover:border-emerald-600/50'
            }`}
          >
            <div className="flex items-start justify-between gap-2">
              <span
                dir="rtl"
                className="font-arabic text-2xl sm:text-3xl text-stone-900 dark:text-stone-100 leading-relaxed"
              >
                {item.arabic}
              </span>
              <span
                className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                  isActive
                    ? 'bg-emerald-700 text-white'
                    : 'bg-white dark:bg-[#121C19] border border-stone-200 dark:border-emerald-900/70 text-emerald-700 dark:text-emerald-400'
                }`}
              >
                {isLoading ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Volume2 className="w-4 h-4" />
                )}
              </span>
            </div>
            <div>
              <p className="text-sm font-bold text-emerald-800 dark:text-emerald-300">
                {item.transliterationBn}
              </p>
              {item.meaningBn && (
                <p className="text-xs text-stone-600 dark:text-stone-300 mt-0.5">
                  অর্থ: {item.meaningBn}
                </p>
              )}
              <p className="text-[11px] text-stone-500 dark:text-stone-400 mt-1 leading-relaxed">
                {item.ruleBn}
              </p>
              {item.ayahAudioUrl && (
                <p className="text-[11px] font-medium text-amber-700 dark:text-amber-300 mt-1">
                  ক্বারী আল-হুসারী-এর কণ্ঠে শুনতে ট্যাপ করুন
                </p>
              )}
            </div>
          </button>
        );
      })}
    </div>
  );

  return (
    <div className="space-y-5">
      {/* Header & Overall Progress */}
      <section className="rounded-2xl border border-stone-200/90 dark:border-emerald-950/70 bg-white dark:bg-[#121C19] p-5 sm:p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <p className="text-xs font-medium text-emerald-700 dark:text-emerald-400 flex items-center gap-1.5">
              <GraduationCap className="w-4 h-4" />
              <span>নূরানি ক্বায়দা ও ১৭ মাখরাজ · শিশু ও নতুন শিক্ষার্থীদের জন্য সহজ পাঠ</span>
            </p>
            <h1 className="text-xl sm:text-2xl font-bold text-stone-900 dark:text-stone-50 mt-0.5 text-balance">
              নূরানি ক্বায়দা ও শুদ্ধ আরবি উচ্চারণ শিক্ষা
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setSlowMode((s) => !s)}
              className={`min-h-[40px] px-3 rounded-xl border text-xs font-semibold transition-colors whitespace-nowrap ${
                slowMode
                  ? 'bg-emerald-50 dark:bg-emerald-950/60 border-emerald-300 dark:border-emerald-800 text-emerald-800 dark:text-emerald-300'
                  : 'border-stone-200 dark:border-emerald-900/70 text-stone-700 dark:text-stone-300'
              }`}
            >
              গতি: {slowMode ? 'ধীরে (শেখার জন্য)' : 'স্বাভাবিক'}
            </button>

            {playingKey && (
              <button
                type="button"
                onClick={stopAllQaidaAudio}
                className="min-h-[40px] inline-flex items-center gap-1.5 px-3 rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-900 text-rose-700 dark:text-rose-300 text-xs font-semibold whitespace-nowrap"
              >
                <VolumeX className="w-4 h-4" />
                <span>থামান</span>
              </button>
            )}
          </div>
        </div>

        {/* Lesson Progress Bar */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-xs text-stone-600 dark:text-stone-300 tabular-nums">
            <span>
              সম্পন্ন পাঠ: {toBengaliDigits(completedLessons.length)} /{' '}
              {toBengaliDigits(QAIDA_LESSONS.length)}
            </span>
            <span className="font-semibold text-emerald-700 dark:text-emerald-400">
              {toBengaliDigits(completionPct)}%
            </span>
          </div>
          <div className="h-2 w-full rounded-full bg-stone-100 dark:bg-emerald-950 overflow-hidden">
            <div
              className="h-full rounded-full bg-emerald-600 dark:bg-emerald-400 transition-all duration-300"
              style={{width: `${completionPct}%`}}
            />
          </div>
        </div>

        {/* Lesson Selector Strip */}
        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2">
          {QAIDA_LESSONS.map((lesson) => {
            const active = lesson.id === activeLessonId;
            const done = completedLessons.includes(lesson.id);
            return (
              <button
                key={lesson.id}
                type="button"
                onClick={() => setActiveLessonId(lesson.id)}
                className={`min-h-[48px] px-3 py-2 rounded-xl border text-left transition-colors flex flex-col justify-between gap-1 ${
                  active
                    ? 'bg-emerald-700 border-emerald-700 text-white'
                    : 'bg-stone-50 dark:bg-[#0F1815] border-stone-200 dark:border-emerald-900/70 text-stone-700 dark:text-stone-200 hover:border-emerald-600/50'
                }`}
              >
                <div className="flex items-center justify-between text-[11px] opacity-85 tabular-nums">
                  <span>পাঠ {toBengaliDigits(lesson.order)}</span>
                  {done && <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />}
                </div>
                <span className="text-xs font-semibold line-clamp-1">{lesson.titleBn}</span>
              </button>
            );
          })}
        </div>
      </section>

      {audioStatusNote && (
        <div className="rounded-xl border border-amber-200 dark:border-amber-900/70 bg-amber-50 dark:bg-amber-950/35 px-4 py-2.5 text-xs text-amber-900 dark:text-amber-200">
          {audioStatusNote}
        </div>
      )}

      {/* Active Lesson Content */}
      <section className="rounded-2xl border border-stone-200/90 dark:border-emerald-950/70 bg-white dark:bg-[#121C19] p-5 sm:p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-stone-100 dark:border-emerald-950/60 pb-4">
          <div>
            <h2 className="text-lg sm:text-xl font-bold text-stone-900 dark:text-stone-50">
              পাঠ {toBengaliDigits(activeLesson.order)}: {activeLesson.titleBn}
            </h2>
            <p className="text-xs sm:text-sm text-stone-600 dark:text-stone-300 mt-0.5">
              {activeLesson.introBn}
            </p>
          </div>
          <button
            type="button"
            onClick={() => toggleLessonCompleted(activeLesson.id)}
            className={`min-h-[40px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
              completedLessons.includes(activeLesson.id)
                ? 'bg-emerald-700 border-emerald-700 text-white'
                : 'border-stone-200 dark:border-emerald-900/70 bg-stone-50 dark:bg-[#0F1815] text-stone-700 dark:text-stone-200 hover:border-emerald-600/50'
            }`}
          >
            <CheckCircle2 className="w-4 h-4" />
            <span>
              {completedLessons.includes(activeLesson.id)
                ? 'পাঠ সম্পন্ন হয়েছে'
                : 'পাঠ সম্পন্ন চিহ্নিত করুন'}
            </span>
          </button>
        </div>

        {/* LESSON 1: 29 Letters */}
        {activeLessonId === 'mufradat' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            {/* RTL 29-letter grid */}
            <div className="lg:col-span-7">
              <div dir="rtl" className="grid grid-cols-4 sm:grid-cols-6 gap-2.5">
                {QAIDA_LETTERS.map((letter) => {
                  const isSelected = selectedLetter.id === letter.id;
                  const isPlayingThis = playingKey === `letter-${letter.id}`;
                  return (
                    <button
                      key={letter.id}
                      type="button"
                      onClick={() => {
                        setSelectedLetter(letter);
                        void playArabicSound(`letter-${letter.id}`, letter.spokenArabic);
                      }}
                      className={`min-h-[78px] rounded-2xl border p-2 flex flex-col items-center justify-center gap-1 transition-colors ${
                        isPlayingThis || isSelected
                          ? 'bg-emerald-700 border-emerald-700 text-white shadow-sm'
                          : 'bg-stone-50 dark:bg-[#0F1815] border-stone-200 dark:border-emerald-900/70 text-stone-900 dark:text-stone-100 hover:border-emerald-600/60'
                      }`}
                    >
                      <span className="font-arabic text-3xl leading-none">{letter.arabic}</span>
                      <span
                        dir="ltr"
                        className={`text-[11px] font-medium ${
                          isPlayingThis || isSelected
                            ? 'text-emerald-100'
                            : 'text-stone-500 dark:text-stone-400'
                        }`}
                      >
                        {letter.nameBn}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Selected Letter Makhraj Card */}
            <div className="lg:col-span-5 rounded-2xl border border-emerald-200/80 dark:border-emerald-900/70 bg-stone-50/70 dark:bg-[#0F1815] p-5 space-y-4">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-4">
                  <div className="w-16 h-16 rounded-2xl bg-emerald-700 text-white flex items-center justify-center font-arabic text-4xl shrink-0">
                    {selectedLetter.arabic}
                  </div>
                  <div>
                    <p className="text-xs font-medium text-emerald-700 dark:text-emerald-400">
                      নির্বাচিত হরফ
                    </p>
                    <h3 className="text-xl font-bold text-stone-900 dark:text-stone-50">
                      {selectedLetter.nameBn}
                    </h3>
                    <p className="text-xs text-stone-500 dark:text-stone-400">
                      উচ্চারণ: {selectedLetter.pronunciationBn}
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() =>
                    void playArabicSound(`letter-${selectedLetter.id}`, selectedLetter.spokenArabic)
                  }
                  className="min-h-[44px] min-w-[44px] px-3.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white inline-flex items-center gap-1.5 text-xs font-semibold transition-colors"
                >
                  {loadingAudioKey === `letter-${selectedLetter.id}` ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Volume2 className="w-4 h-4" />
                  )}
                  <span>শুনুন</span>
                </button>
              </div>

              <div className="space-y-2.5 pt-2 border-t border-stone-200/80 dark:border-emerald-950/60">
                <div>
                  <p className="text-xs font-semibold text-stone-800 dark:text-stone-200">
                    মাখরাজ (উচ্চারণস্থল):
                  </p>
                  <p className="text-sm text-stone-700 dark:text-stone-300 leading-relaxed mt-0.5">
                    {selectedLetter.makhrajBn}
                  </p>
                </div>

                <div>
                  <p className="text-xs font-semibold text-stone-800 dark:text-stone-200">
                    সহজ চেনার উপায় ও কৌশল:
                  </p>
                  <p className="text-xs sm:text-sm text-stone-600 dark:text-stone-300 leading-relaxed mt-0.5">
                    {selectedLetter.tipBn}
                  </p>
                </div>

                {selectedLetter.sampleWordAr && (
                  <div className="flex items-center justify-between gap-2 pt-2">
                    <div>
                      <p className="text-[11px] text-stone-500 dark:text-stone-400">কুরআনের উদাহরণ</p>
                      <p className="text-xs font-medium text-stone-700 dark:text-stone-200">
                        <span className="font-arabic text-xl text-emerald-800 dark:text-emerald-300 mr-2">
                          {selectedLetter.sampleWordAr}
                        </span>
                        {selectedLetter.sampleWordBn}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        void playArabicSound(
                          `sample-${selectedLetter.id}`,
                          selectedLetter.sampleWordAr!
                        )
                      }
                      className="min-h-[36px] px-3 rounded-lg border border-stone-200 dark:border-emerald-900/70 bg-white dark:bg-[#121C19] text-xs font-medium text-emerald-700 dark:text-emerald-300 inline-flex items-center gap-1"
                    >
                      <Volume2 className="w-3.5 h-3.5" />
                      <span>শব্দ শুনুন</span>
                    </button>
                  </div>
                )}

                <button
                  type="button"
                  onClick={() =>
                    void playBengaliTip(
                      `tip-${selectedLetter.id}`,
                      `${selectedLetter.nameBn}। মাখরাজ: ${selectedLetter.makhrajBn}। ${selectedLetter.tipBn}`
                    )
                  }
                  className="w-full min-h-[40px] mt-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl border border-stone-200 dark:border-emerald-900/70 bg-white dark:bg-[#121C19] text-xs font-semibold text-stone-700 dark:text-stone-200 hover:border-emerald-600/50"
                >
                  <Ear className="w-4 h-4 text-emerald-700 dark:text-emerald-400" />
                  <span>বাংলায় উচ্চারণ গাইড শুনুন</span>
                </button>
              </div>
            </div>
          </div>
        )}

        {/* LESSON 2: Harakat Interactive Builder */}
        {activeLessonId === 'harakat' && (
          <div className="space-y-5">
            <div>
              <p className="text-xs font-semibold text-stone-600 dark:text-stone-300 mb-2">
                ১. একটি হরফ বেছে নিন:
              </p>
              <div dir="rtl" className="flex flex-wrap gap-2">
                {HARAKAT_PREVIEW_LETTERS.map((l) => (
                  <button
                    key={l.id}
                    type="button"
                    onClick={() => setSelectedHarakatLetter(l)}
                    className={`min-h-[44px] min-w-[46px] px-2.5 rounded-xl border font-arabic text-2xl transition-colors ${
                      selectedHarakatLetter.id === l.id
                        ? 'bg-emerald-700 border-emerald-700 text-white'
                        : 'bg-stone-50 dark:bg-[#0F1815] border-stone-200 dark:border-emerald-900/70 text-stone-900 dark:text-stone-100'
                    }`}
                  >
                    {l.arabic}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {HARAKAT_FORMS.map((form) => {
                const combined = `${selectedHarakatLetter.arabic}${form.mark}`;
                const key = `harakat-${selectedHarakatLetter.id}-${form.id}`;
                const isActive = playingKey === key;
                return (
                  <button
                    key={form.id}
                    type="button"
                    onClick={() => void playArabicSound(key, combined)}
                    className={`rounded-2xl border p-5 text-left transition-colors space-y-3 ${
                      isActive
                        ? 'border-emerald-600 bg-emerald-50/80 dark:bg-emerald-950/50 ring-2 ring-emerald-500/25'
                        : 'border-stone-200/90 dark:border-emerald-950/70 bg-stone-50/60 dark:bg-[#0F1815] hover:border-emerald-600/50'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                        {form.nameBn}
                      </span>
                      <Volume2 className="w-4 h-4 text-emerald-700 dark:text-emerald-400" />
                    </div>
                    <p
                      dir="rtl"
                      className="font-arabic text-5xl text-center py-2 text-stone-900 dark:text-stone-50"
                    >
                      {combined}
                    </p>
                    <div className="space-y-0.5 text-center">
                      <p className="text-xs font-semibold text-stone-800 dark:text-stone-200">
                        {selectedHarakatLetter.nameBn} + {form.nameBn}
                      </p>
                      <p className="text-[11px] text-stone-500 dark:text-stone-400">
                        {form.soundSuffixBn} · {form.vowelExampleBn}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* LESSON 3: Tanween */}
        {activeLessonId === 'tanween' && renderExampleCards(TANWEEN_EXAMPLES, 'tanween')}

        {/* LESSON 4: Sukun & Qalqalah */}
        {activeLessonId === 'sukun_qalqalah' && (
          <div className="space-y-4">
            <div className="rounded-xl border border-rose-200/80 dark:border-rose-900/60 bg-rose-50/50 dark:bg-rose-950/25 p-3.5 text-xs sm:text-sm text-rose-900 dark:text-rose-200">
              <strong>কলকলাহ হরফ ৫টি (কুতুব জাদ্দিন):</strong>{' '}
              <span className="font-arabic text-xl mx-1">ق · ط · ب · ج · د</span> — এই ৫টি হরফে সাকিন (ْ) অথবা ওয়াকফ (থামা) হলে হালকা ধাক্কা দিয়ে পড়তে হয়।
            </div>
            {renderExampleCards(SUKUN_QALQALAH_EXAMPLES, 'sq')}
          </div>
        )}

        {/* LESSON 5: Tashdid & Ghunnah */}
        {activeLessonId === 'tashdid_ghunnah' && renderExampleCards(TASHDID_GHUNNAH_EXAMPLES, 'tg')}

        {/* LESSON 6: Madd */}
        {activeLessonId === 'madd' && renderExampleCards(MADD_EXAMPLES, 'madd')}

        {/* LESSON 7: Interactive 17 Makhraj Map & Listening Quiz */}
        {activeLessonId === 'makhraj_map' && (
          <div className="space-y-6">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
              {/* Interactive Vocal Tract SVG Diagram */}
              <div className="lg:col-span-5 rounded-2xl border border-stone-200/90 dark:border-emerald-950/70 bg-stone-50/70 dark:bg-[#0F1815] p-4 space-y-3">
                <p className="text-xs font-semibold text-stone-700 dark:text-stone-200">
                  মাখরাজের ৫টি প্রধান অঞ্চলে ট্যাপ করে দেখুন:
                </p>

                <svg
                  viewBox="0 0 320 260"
                  role="img"
                  aria-label="মুখ ও কণ্ঠনালীর মাখরাজ মানচিত্র"
                  className="w-full h-auto max-w-[320px] mx-auto"
                >
                  {/* Soft head/neck silhouette */}
                  <path
                    d="M110 30 C185 25, 255 60, 260 128 C264 180, 232 218, 200 232 L200 250 L95 250 L95 205 C62 195, 50 175, 52 152 L35 142 L55 122 C50 96, 62 42, 110 30 Z"
                    fill="none"
                    stroke="currentColor"
                    className="text-stone-300 dark:text-emerald-800"
                    strokeWidth="2.5"
                  />

                  {/* Interactive Zones */}
                  {[
                    {id: 'khayshum' as MakhrajZoneId, cx: 92, cy: 105, r: 22, label: 'নাসিকামূল'},
                    {id: 'shafatan' as MakhrajZoneId, cx: 56, cy: 158, r: 22, label: 'দুই ঠোঁট'},
                    {id: 'lisan' as MakhrajZoneId, cx: 128, cy: 156, r: 27, label: 'জিহ্বা'},
                    {id: 'jawf' as MakhrajZoneId, cx: 158, cy: 112, r: 24, label: 'মুখগহ্বর'},
                    {id: 'halq' as MakhrajZoneId, cx: 170, cy: 205, r: 27, label: 'কণ্ঠনালী'},
                  ].map((node) => {
                    const selected = activeZoneId === node.id;
                    return (
                      <g
                        key={node.id}
                        onClick={() => setActiveZoneId(node.id)}
                        className="cursor-pointer"
                      >
                        <circle
                          cx={node.cx}
                          cy={node.cy}
                          r={node.r}
                          className={
                            selected
                              ? 'fill-emerald-700 stroke-emerald-300'
                              : 'fill-emerald-100/90 dark:fill-emerald-950 stroke-emerald-600/60 hover:fill-emerald-200 dark:hover:fill-emerald-900'
                          }
                          strokeWidth={selected ? 3 : 1.5}
                        />
                        <text
                          x={node.cx}
                          y={node.cy + 4}
                          textAnchor="middle"
                          fontSize="10.5"
                          fontWeight="700"
                          className={
                            selected
                              ? 'fill-white'
                              : 'fill-emerald-900 dark:fill-emerald-200'
                          }
                        >
                          {node.label}
                        </text>
                      </g>
                    );
                  })}
                </svg>

                <div className="flex flex-wrap gap-1.5">
                  {MAKHRAJ_ZONES.map((z) => (
                    <button
                      key={z.id}
                      type="button"
                      onClick={() => setActiveZoneId(z.id)}
                      className={`min-h-[34px] px-2.5 rounded-lg border text-[11px] font-medium transition-colors ${
                        activeZoneId === z.id
                          ? 'bg-emerald-700 border-emerald-700 text-white'
                          : 'bg-white dark:bg-[#121C19] border-stone-200 dark:border-emerald-900/70 text-stone-700 dark:text-stone-300'
                      }`}
                    >
                      {z.titleBn.split(' ')[1]}
                    </button>
                  ))}
                </div>
              </div>

              {/* Zone Detail Panel */}
              <div className="lg:col-span-7 space-y-4">
                <div className={`rounded-2xl border p-5 space-y-3 ${activeZone.accentBg}`}>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <p className={`text-xs font-semibold ${activeZone.accentText}`}>
                        {activeZone.makhrajCountBn}
                      </p>
                      <h3 className="text-lg font-bold text-stone-900 dark:text-stone-50">
                        {activeZone.titleBn}
                      </h3>
                    </div>
                    <span className="font-arabic text-2xl text-stone-800 dark:text-stone-100">
                      {activeZone.arabicTitle}
                    </span>
                  </div>

                  <p className="text-xs sm:text-sm text-stone-700 dark:text-stone-200 leading-relaxed">
                    {activeZone.descriptionBn}
                  </p>

                  <ul className="space-y-1.5 text-xs sm:text-sm text-stone-800 dark:text-stone-200">
                    {activeZone.subPointsBn.map((pt) => (
                      <li key={pt} className="leading-relaxed">
                        • {pt}
                      </li>
                    ))}
                  </ul>

                  <div className="pt-2 border-t border-black/10 dark:border-white/10">
                    <p className="text-xs font-semibold text-stone-700 dark:text-stone-300 mb-2">
                      এই মাখরাজের হরফসমূহ (ট্যাপ করে শুনুন):
                    </p>
                    <div dir="rtl" className="flex flex-wrap gap-2">
                      {activeZone.letters.map((glyph) => {
                        const matched = QAIDA_LETTERS.find((l) => l.arabic === glyph);
                        const spoken =
                          glyph === 'نّ'
                            ? 'إِنَّ'
                            : glyph === 'مّ'
                              ? 'ثُمَّ'
                              : matched
                                ? matched.spokenArabic
                                : glyph;
                        const label =
                          glyph === 'نّ'
                            ? 'নূন গুন্নাহ (إِنَّ)'
                            : glyph === 'مّ'
                              ? 'মীম গুন্নাহ (ثُمَّ)'
                              : matched
                                ? matched.nameBn
                                : glyph;
                        return (
                          <button
                            key={glyph}
                            type="button"
                            onClick={() => playArabicSound(`zone-${glyph}`, spoken)}
                            className="min-h-[44px] px-3 py-1.5 rounded-xl bg-white dark:bg-[#121C19] border border-stone-200 dark:border-emerald-900/70 inline-flex items-center gap-2 hover:border-emerald-600 transition-colors"
                          >
                            <span className="font-arabic text-2xl text-stone-900 dark:text-stone-100">
                              {glyph}
                            </span>
                            <span dir="ltr" className="text-[11px] font-medium text-stone-500 dark:text-stone-400">
                              {label}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Interactive Audio Recognition Practice */}
            <div className="rounded-2xl border border-emerald-200/90 dark:border-emerald-900/70 bg-emerald-50/50 dark:bg-emerald-950/25 p-5 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <p className="text-xs font-semibold text-emerald-700 dark:text-emerald-400 flex items-center gap-1.5">
                    <HelpCircle className="w-4 h-4" />
                    <span>শিশু ও নতুনদের জন্য শোনা-চেনা অনুশীলন</span>
                  </p>
                  <h3 className="text-base sm:text-lg font-bold text-stone-900 dark:text-stone-50">
                    আওয়াজ শুনে সঠিক আরবি হরফটি চিহ্নিত করুন
                  </h3>
                </div>
                <div className="flex items-center gap-3 text-xs font-semibold text-stone-700 dark:text-stone-200 tabular-nums">
                  <span className="inline-flex items-center gap-1 text-emerald-700 dark:text-emerald-400">
                    <Award className="w-4 h-4" />
                    সঠিক: {toBengaliDigits(quizScore)} / {toBengaliDigits(quizAttempts)}
                  </span>
                </div>
              </div>

              {quizTarget && (
                <div className="space-y-4">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <button
                      type="button"
                      onClick={() =>
                        void playArabicSound(`quiz-${quizTarget.id}`, quizTarget.spokenArabic)
                      }
                      className="min-h-[44px] inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs sm:text-sm font-semibold transition-colors"
                    >
                      <Volume2 className="w-4 h-4" />
                      <span>হরফের আওয়াজ শুনুন</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => generateNextListeningQuestion(true)}
                      className="min-h-[44px] inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-stone-200 dark:border-emerald-900/70 bg-white dark:bg-[#121C19] text-stone-700 dark:text-stone-200 text-xs sm:text-sm font-medium hover:border-emerald-600/50 transition-colors"
                    >
                      <RefreshCw className="w-4 h-4" />
                      <span>পরবর্তী হরফ</span>
                    </button>
                  </div>

                  <div dir="rtl" className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    {quizOptions.map((opt) => {
                      const answered = quizChoiceId !== null;
                      const isCorrect = opt.id === quizTarget.id;
                      const isPicked = opt.id === quizChoiceId;
                      let cls =
                        'bg-white dark:bg-[#121C19] border-stone-200 dark:border-emerald-900/70 text-stone-900 dark:text-stone-100 hover:border-emerald-600';
                      if (answered) {
                        if (isCorrect) {
                          cls =
                            'bg-emerald-700 border-emerald-700 text-white';
                        } else if (isPicked) {
                          cls =
                            'bg-rose-50 dark:bg-rose-950/60 border-rose-500 text-rose-800 dark:text-rose-200';
                        } else {
                          cls =
                            'bg-white/60 dark:bg-[#121C19]/60 border-stone-200/60 text-stone-400';
                        }
                      }
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          disabled={answered}
                          onClick={() => handleSelectQuizLetter(opt)}
                          className={`min-h-[82px] rounded-2xl border p-3 flex flex-col items-center justify-center gap-1 transition-colors ${cls}`}
                        >
                          <span className="font-arabic text-4xl leading-none">{opt.arabic}</span>
                          {answered && (
                            <span dir="ltr" className="text-xs font-medium">
                              {opt.nameBn}
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>

                  {quizChoiceId && (
                    <p className="text-xs sm:text-sm font-medium text-stone-800 dark:text-stone-200">
                      {quizChoiceId === quizTarget.id
                        ? `মাশাআল্লাহ! সঠিক উত্তর: ${quizTarget.nameBn} — ${quizTarget.makhrajBn}`
                        : `সঠিক হরফ ছিল: ${quizTarget.nameBn} (${quizTarget.arabic}) — ${quizTarget.makhrajBn}`}
                    </p>
                  )}
                </div>
              )}
            </div>
          </div>
        )}
      </section>

      <audio
        ref={audioRef}
        preload="none"
        onLoadedMetadata={() => {
          const audio = audioRef.current;
          if (audio) {
            try {
              audio.playbackRate = desiredRateRef.current;
            } catch {
              // ignore playbackRate assignment errors on unsupported codecs
            }
          }
        }}
        onPlaying={() => {
          const audio = audioRef.current;
          if (audio) {
            try {
              audio.playbackRate = desiredRateRef.current;
            } catch {
              // ignore
            }
          }
          if (playTokenRef.current === activeAudioTokenRef.current) {
            setLoadingAudioKey(null);
          }
        }}
        onEnded={() => {
          if (playTokenRef.current === activeAudioTokenRef.current) {
            setPlayingKey(null);
            setLoadingAudioKey(null);
          }
        }}
        onError={() => {
          const token = activeAudioTokenRef.current;
          if (playTokenRef.current !== token) return;
          void runQaidaSpeechFallback(token);
        }}
      />
    </div>
  );
};
