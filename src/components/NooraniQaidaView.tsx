import React, {useCallback, useEffect, useMemo, useRef, useState} from 'react';
import {
  Award,
  CheckCircle2,
  Ear,
  GraduationCap,
  HelpCircle,
  Loader2,
  PenTool,
  Play,
  RefreshCw,
  Repeat,
  Sparkles,
  Square,
  Volume2,
  VolumeX,
} from 'lucide-react';
import {
  MADD_EXAMPLES,
  MAKHRAJ_ZONES,
  MEEM_SAKIN_EXAMPLES,
  MURAKKABAT_FORMS,
  MURAKKABAT_WORDS,
  MakhrajZoneId,
  MurakkabatWordExample,
  NOON_SAKIN_EXAMPLES,
  QAIDA_LESSONS,
  QAIDA_LETTERS,
  QaidaExampleItem,
  QaidaLesson,
  QaidaLetter,
  SIMILAR_LETTER_GROUPS,
  SUKUN_QALQALAH_EXAMPLES,
  TAJWEED_QUIZ_QUESTIONS,
  TAKHTI_WORDS,
  TANWEEN_EXAMPLES,
  TASHDID_GHUNNAH_EXAMPLES,
  TakhtiWordItem,
} from '../data/nooraniQaidaData';
import {HARAKAT_PHONETICS_BN, QAIDA_STROKE_GUIDES} from '../data/qaidaStrokeGuides';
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
import {MakhrajVisualDiagram} from './MakhrajVisualDiagram';
import {QaidaTracingCanvas} from './QaidaTracingCanvas';
import {syncQaidaAchievementMilestones} from '../utils/kidsAchievements';

const QAIDA_COMPLETED_KEY = 'noor_qaida_completed_lessons_v1';

const HARAKAT_PREVIEW_LETTERS = QAIDA_LETTERS.filter((l) => l.id !== 'alif').slice(0, 18);

const SIMILAR_QUIZ_POOL: QaidaLetter[] = QAIDA_LETTERS.filter((l) =>
  ['ta', 'ta_heavy', 'tha', 'seen', 'sad', 'dhal', 'zay', 'dha_heavy', 'qaf', 'kaf', 'ha', 'ha_round', 'dal', 'dad'].includes(
    l.id
  )
);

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

const ActiveAudioWaveBars: React.FC<{light?: boolean}> = ({light = false}) => (
  <span className="inline-flex items-end gap-[2px] h-3.5 shrink-0" aria-hidden="true">
    <span
      className={`qaida-wave-bar w-[2.5px] h-full rounded-full ${
        light ? 'bg-amber-200' : 'bg-emerald-600 dark:bg-emerald-400'
      }`}
      style={{animationDelay: '0ms'}}
    />
    <span
      className={`qaida-wave-bar w-[2.5px] h-full rounded-full ${
        light ? 'bg-white' : 'bg-amber-500 dark:bg-amber-400'
      }`}
      style={{animationDelay: '150ms'}}
    />
    <span
      className={`qaida-wave-bar w-[2.5px] h-full rounded-full ${
        light ? 'bg-amber-200' : 'bg-emerald-600 dark:bg-emerald-400'
      }`}
      style={{animationDelay: '300ms'}}
    />
  </span>
);

type QuizMode = 'letters' | 'similar' | 'tajweed';

type SpeechSpeed = 0.75 | 0.9 | 1.0;
type RepeatCount = 1 | 2 | 3;

const MAKHRAJ_ZONE_SHORT_BN: Record<MakhrajZoneId, string> = {
  jawf: 'মুখের শূন্যস্থান (আল-জাওফ)',
  halq: 'কণ্ঠনালী / গলা (আল-হালক)',
  lisan: 'জিহ্বা ও দাঁত (আল-লিসান)',
  shafatan: 'দুই ঠোঁট (আশ-শাফাতান)',
  khayshum: 'নাসিকামূল (আল-খাইশূম)',
};

export const NooraniQaidaView: React.FC = () => {
  const [activeLessonId, setActiveLessonId] = useState<QaidaLesson['id']>('mufradat');
  const [selectedLetter, setSelectedLetter] = useState<QaidaLetter>(QAIDA_LETTERS[0]);
  const [selectedHarakatLetter, setSelectedHarakatLetter] = useState<QaidaLetter>(
    QAIDA_LETTERS[1]
  );
  const [tracingLetter, setTracingLetter] = useState<QaidaLetter>(QAIDA_LETTERS[0]);
  const [activeZoneId, setActiveZoneId] = useState<MakhrajZoneId>('halq');
  const [completedLessons, setCompletedLessons] = useState<QaidaLesson['id'][]>(() =>
    loadCompletedLessons()
  );
  const [speechSpeed, setSpeechSpeed] = useState<SpeechSpeed>(0.9);
  const [repeatPracticeCount, setRepeatPracticeCount] = useState<RepeatCount>(1);
  const [repeatProgress, setRepeatProgress] = useState<{
    key: string;
    current: number;
    total: number;
  } | null>(null);
  const [heroAnimSeq, setHeroAnimSeq] = useState(0);
  const [playingKey, setPlayingKey] = useState<string | null>(null);
  const [loadingAudioKey, setLoadingAudioKey] = useState<string | null>(null);
  const [audioStatusNote, setAudioStatusNote] = useState<string | null>(null);
  const [activeSequenceTag, setActiveSequenceTag] = useState<string | null>(null);

  // Quiz state (Lesson 12)
  const [quizMode, setQuizMode] = useState<QuizMode>('letters');
  const [quizTarget, setQuizTarget] = useState<QaidaLetter | null>(null);
  const [quizOptions, setQuizOptions] = useState<QaidaLetter[]>([]);
  const [quizChoiceId, setQuizChoiceId] = useState<string | null>(null);
  const [tajweedIndex, setTajweedIndex] = useState(0);
  const [tajweedChoiceId, setTajweedChoiceId] = useState<string | null>(null);
  const [quizScore, setQuizScore] = useState(0);
  const [quizAttempts, setQuizAttempts] = useState(0);

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const letterButtonRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const playTokenRef = useRef(0);
  const activeAudioTokenRef = useRef(0);
  const fallbackHandledTokenRef = useRef(-1);
  const sequenceRunIdRef = useRef(0);
  const playResolverRef = useRef<((completed: boolean) => void) | null>(null);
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

  const resolvePendingPlayback = useCallback((completed: boolean) => {
    const resolver = playResolverRef.current;
    playResolverRef.current = null;
    if (resolver) resolver(completed);
  }, []);

  const stopAllQaidaAudio = useCallback(() => {
    sequenceRunIdRef.current += 1;
    playTokenRef.current += 1;
    activeFallbackMetaRef.current = null;
    setActiveSequenceTag(null);
    setRepeatProgress(null);
    resolvePendingPlayback(false);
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
  }, [resolvePendingPlayback]);

  useEffect(() => {
    audioRef.current?.setAttribute('referrerpolicy', 'no-referrer');
    return () => {
      stopAllQaidaAudio();
    };
  }, [stopAllQaidaAudio]);

  useEffect(() => {
    if (activeLessonId === 'mufradat') {
      QAIDA_LETTERS.forEach((l, idx) => {
        window.setTimeout(() => {
          void prefetchArabicQaidaAudio(l.spokenArabic);
        }, idx * 45);
      });
    } else if (activeLessonId === 'harakat') {
      HARAKAT_FORMS.forEach((f) => {
        void prefetchArabicQaidaAudio(`${selectedHarakatLetter.arabic}${f.mark}`);
      });
    } else if (activeLessonId === 'similar_letters') {
      SIMILAR_LETTER_GROUPS[0]?.items.forEach((item) => {
        void prefetchArabicQaidaAudio(item.spokenArabic);
      });
    } else if (activeLessonId === 'tanween') {
      TANWEEN_EXAMPLES.slice(0, 5).forEach((item) => {
        if (!item.ayahAudioUrl) void prefetchArabicQaidaAudio(item.spokenArabic);
      });
    }
  }, [activeLessonId, selectedHarakatLetter.arabic]);

  const runQaidaSpeechFallback = useCallback(
    async (token: number) => {
      if (playTokenRef.current !== token) return;
      if (fallbackHandledTokenRef.current === token) return;
      fallbackHandledTokenRef.current = token;

      const meta = activeFallbackMetaRef.current;
      setLoadingAudioKey(null);
      if (!meta) {
        setPlayingKey(null);
        resolvePendingPlayback(false);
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
          resolvePendingPlayback(ok);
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
        resolvePendingPlayback(ok);
      }
    },
    [resolvePendingPlayback]
  );

  const applyAudioRateAndPitch = (audio: HTMLAudioElement, rate: number) => {
    try {
      const pitchAudio = audio as HTMLAudioElement & {
        preservesPitch?: boolean;
        mozPreservesPitch?: boolean;
        webkitPreservesPitch?: boolean;
      };
      pitchAudio.preservesPitch = true;
      pitchAudio.mozPreservesPitch = true;
      pitchAudio.webkitPreservesPitch = true;
      audio.playbackRate = rate;
    } catch {
      // ignore
    }
  };

  const playSingleArabicPass = useCallback(
    (
      key: string,
      spokenArabic: string,
      directAudioUrl?: string
    ): Promise<boolean> => {
      resolvePendingPlayback(false);

      const audio = audioRef.current;
      playTokenRef.current += 1;
      const token = playTokenRef.current;
      activeAudioTokenRef.current = token;
      stopWebBengaliSpeech();
      stopNativeTts();

      const targetRate = speechSpeed;
      desiredRateRef.current = targetRate;
      activeFallbackMetaRef.current = {
        type: 'ar',
        text: spokenArabic,
        rate: targetRate,
      };

      setAudioStatusNote(null);
      setLoadingAudioKey(key);
      setPlayingKey(key);
      setHeroAnimSeq((s) => s + 1);

      return new Promise<boolean>((resolve) => {
        playResolverRef.current = resolve;

        if (!audio) {
          void runQaidaSpeechFallback(token);
          return;
        }

        const cachedSrc = !directAudioUrl ? peekArabicQaidaAudioSync(spokenArabic) : null;
        const src = directAudioUrl || cachedSrc || buildArabicTtsUrl(spokenArabic);
        if (!directAudioUrl && !cachedSrc) {
          void prefetchArabicQaidaAudio(spokenArabic);
        }

        try {
          audio.pause();
          audio.currentTime = 0;
        } catch {
          // ignore
        }
        audio.src = src;
        applyAudioRateAndPitch(audio, targetRate);
        const playPromise = audio.play();
        if (playPromise && typeof playPromise.then === 'function') {
          playPromise
            .then(() => {
              if (playTokenRef.current === token) {
                setLoadingAudioKey(null);
                applyAudioRateAndPitch(audio, targetRate);
              }
            })
            .catch((err) => {
              if ((err as DOMException)?.name === 'AbortError') return;
              void runQaidaSpeechFallback(token);
            });
        } else {
          setLoadingAudioKey(null);
        }
      });
    },
    [speechSpeed, runQaidaSpeechFallback, resolvePendingPlayback]
  );

  const playArabicSound = useCallback(
    async (
      key: string,
      spokenArabic: string,
      directAudioUrl?: string,
      fromSequence = false
    ): Promise<boolean> => {
      if (fromSequence) {
        return playSingleArabicPass(key, spokenArabic, directAudioUrl);
      }

      sequenceRunIdRef.current += 1;
      const runId = sequenceRunIdRef.current;
      setActiveSequenceTag(null);
      setRepeatProgress(null);

      if (repeatPracticeCount === 1) {
        return playSingleArabicPass(key, spokenArabic, directAudioUrl);
      }

      let allOk = true;
      for (let rep = 1; rep <= repeatPracticeCount; rep += 1) {
        if (sequenceRunIdRef.current !== runId) {
          allOk = false;
          break;
        }
        setRepeatProgress({key, current: rep, total: repeatPracticeCount});
        const ok = await playSingleArabicPass(key, spokenArabic, directAudioUrl);
        if (!ok || sequenceRunIdRef.current !== runId) {
          allOk = ok;
          break;
        }
        if (rep < repeatPracticeCount) {
          const cont = await new Promise<boolean>((res) => {
            window.setTimeout(() => res(sequenceRunIdRef.current === runId), 420);
          });
          if (!cont) {
            allOk = false;
            break;
          }
        }
      }
      if (sequenceRunIdRef.current === runId) {
        setRepeatProgress(null);
      }
      return allOk;
    },
    [playSingleArabicPass, repeatPracticeCount]
  );

  const playBengaliTip = useCallback(
    (key: string, tipText: string) => {
      sequenceRunIdRef.current += 1;
      setActiveSequenceTag(null);
      resolvePendingPlayback(false);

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
    [runQaidaSpeechFallback, resolvePendingPlayback]
  );

  const waitBetweenSteps = (ms: number, runId: number) =>
    new Promise<boolean>((resolve) => {
      window.setTimeout(() => {
        resolve(sequenceRunIdRef.current === runId);
      }, ms);
    });

  const startAutoSequence = useCallback(
    async (
      tag: string,
      steps: {
        key: string;
        spokenArabic: string;
        ayahAudioUrl?: string;
        onBeforePlay?: () => void;
      }[]
    ) => {
      if (activeSequenceTag === tag) {
        stopAllQaidaAudio();
        return;
      }
      stopAllQaidaAudio();
      const runId = sequenceRunIdRef.current;
      setActiveSequenceTag(tag);

      for (let i = 0; i < steps.length; i += 1) {
        if (sequenceRunIdRef.current !== runId) break;
        const step = steps[i];
        step.onBeforePlay?.();

        const nextStep = steps[i + 1];
        if (nextStep && !nextStep.ayahAudioUrl) {
          void prefetchArabicQaidaAudio(nextStep.spokenArabic);
        }

        const ok = await playArabicSound(step.key, step.spokenArabic, step.ayahAudioUrl, true);
        if (!ok || sequenceRunIdRef.current !== runId) break;

        if (i < steps.length - 1) {
          const cont = await waitBetweenSteps(340, runId);
          if (!cont) break;
        }
      }

      if (sequenceRunIdRef.current === runId) {
        setActiveSequenceTag(null);
        setPlayingKey(null);
      }
    },
    [activeSequenceTag, playArabicSound, stopAllQaidaAudio]
  );

  const handleAutoRead29Letters = () => {
    const startIdx = Math.max(
      0,
      QAIDA_LETTERS.findIndex((l) => l.id === selectedLetter.id)
    );
    const ordered =
      startIdx === QAIDA_LETTERS.length - 1
        ? QAIDA_LETTERS
        : QAIDA_LETTERS.slice(startIdx);

    void startAutoSequence(
      'mufradat-all',
      ordered.map((l) => ({
        key: `letter-${l.id}`,
        spokenArabic: l.spokenArabic,
        onBeforePlay: () => {
          setSelectedLetter(l);
          letterButtonRefs.current[l.id]?.scrollIntoView({
            block: 'nearest',
            behavior: 'smooth',
          });
        },
      }))
    );
  };

  const handlePlayMurakkabatWordSteps = (word: MurakkabatWordExample) => {
    void startAutoSequence(`mw-${word.id}`, [
      ...word.letters.map((lt, idx) => ({
        key: `mw-${word.id}-part-${idx}`,
        spokenArabic: lt.spoken,
      })),
      {
        key: `mw-${word.id}-full`,
        spokenArabic: word.spokenArabic,
      },
    ]);
  };

  const handlePlayTakhtiWordSteps = (word: TakhtiWordItem) => {
    void startAutoSequence(`tk-${word.id}`, [
      ...word.steps.map((st, idx) => ({
        key: `tk-${word.id}-step-${idx}`,
        spokenArabic: st.spokenArabic,
      })),
      {
        key: `tk-${word.id}-full`,
        spokenArabic: word.spokenArabic,
        ayahAudioUrl: word.ayahAudioUrl,
      },
    ]);
  };

  const toggleLessonCompleted = (id: QaidaLesson['id']) => {
    setCompletedLessons((prev) => {
      const next = prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id];
      try {
        localStorage.setItem(QAIDA_COMPLETED_KEY, JSON.stringify(next));
      } catch {
        // ignore storage errors
      }
      window.setTimeout(() => {
        syncQaidaAchievementMilestones();
      }, 0);
      return next;
    });
  };

  const generateNextListeningQuestion = useCallback(
    (autoPlay = true, modeOverride?: QuizMode) => {
      const effectiveMode = modeOverride || quizMode;
      const pool = effectiveMode === 'similar' ? SIMILAR_QUIZ_POOL : QAIDA_LETTERS;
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
    [playArabicSound, quizMode]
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

  const handleSwitchLesson = (id: QaidaLesson['id']) => {
    stopAllQaidaAudio();
    setActiveLessonId(id);
  };

  const completionPct = Math.round((completedLessons.length / QAIDA_LESSONS.length) * 100);

  const renderExampleCards = (items: QaidaExampleItem[], prefix: string) => (
    <div className="space-y-3">
      <div className="flex justify-end">
        <button
          type="button"
          onClick={() =>
            void startAutoSequence(
              `seq-${prefix}`,
              items.map((item) => ({
                key: `${prefix}-${item.id}`,
                spokenArabic: item.spokenArabic,
                ayahAudioUrl: item.ayahAudioUrl,
              }))
            )
          }
          className={`min-h-[40px] inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border text-xs font-semibold transition-colors ${
            activeSequenceTag === `seq-${prefix}`
              ? 'bg-rose-600 border-rose-600 text-white'
              : 'bg-emerald-50 dark:bg-emerald-950/50 border-emerald-200 dark:border-emerald-900/70 text-emerald-800 dark:text-emerald-300 hover:border-emerald-600'
          }`}
        >
          {activeSequenceTag === `seq-${prefix}` ? (
            <>
              <Square className="w-3.5 h-3.5 fill-current" />
              <span>ধারাবাহিক পাঠ থামান</span>
            </>
          ) : (
            <>
              <Play className="w-3.5 h-3.5 fill-current" />
              <span>সব উদাহরণ ধারাবাহিকভাবে শুনুন</span>
            </>
          )}
        </button>
      </div>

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
                  ? 'qaida-active-card border-amber-500 bg-emerald-50/90 dark:bg-emerald-950/70 shadow-md'
                  : 'border-stone-200/90 dark:border-emerald-950/70 bg-stone-50/60 dark:bg-[#0F1815] hover:border-emerald-600/50'
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <span
                  dir="rtl"
                  className={`font-arabic text-2xl sm:text-3xl leading-relaxed transition-colors ${
                    isActive
                      ? 'text-emerald-900 dark:text-amber-200'
                      : 'text-stone-900 dark:text-stone-100'
                  }`}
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
                  ) : isActive ? (
                    <ActiveAudioWaveBars light />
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
    </div>
  );

  const activeTajweedQ = TAJWEED_QUIZ_QUESTIONS[tajweedIndex % TAJWEED_QUIZ_QUESTIONS.length];

  return (
    <div className="space-y-5">
      {/* Header & Overall Progress */}
      <section className="rounded-2xl border border-stone-200/90 dark:border-emerald-950/70 bg-white dark:bg-[#121C19] p-5 sm:p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <p className="text-xs font-medium text-emerald-700 dark:text-emerald-400 flex items-center gap-1.5">
              <GraduationCap className="w-4 h-4" />
              <span>নূরানি ক্বায়দা, মুরাক্কাবাত, তখতি, লেখা ও ১৭ মাখরাজ</span>
            </p>
            <h1 className="text-xl sm:text-2xl font-bold text-stone-900 dark:text-stone-50 mt-0.5 text-balance">
              নূরানি ক্বায়দা ও শুদ্ধ আরবি উচ্চারণ শিক্ষা
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {/* 3-tier Speech Speed Control */}
            <div className="inline-flex items-center p-1 rounded-xl border border-stone-200 dark:border-emerald-900/70 bg-stone-50 dark:bg-[#0F1815]">
              {(
                [
                  {val: 0.75 as SpeechSpeed, label: '০.৭৫x ধীরে'},
                  {val: 0.9 as SpeechSpeed, label: '০.৯০x সহজ'},
                  {val: 1.0 as SpeechSpeed, label: '১.০x স্বাভাবিক'},
                ] as const
              ).map((sp) => (
                <button
                  key={sp.val}
                  type="button"
                  onClick={() => setSpeechSpeed(sp.val)}
                  className={`min-h-[34px] px-2.5 rounded-lg text-[11px] font-semibold transition-colors whitespace-nowrap tabular-nums ${
                    speechSpeed === sp.val
                      ? 'bg-emerald-700 text-white shadow-sm'
                      : 'text-stone-600 dark:text-stone-300 hover:text-stone-900 dark:hover:text-stone-100'
                  }`}
                >
                  {sp.label}
                </button>
              ))}
            </div>

            {/* Repeat Practice Selector (1x / 2x / 3x) */}
            <button
              type="button"
              onClick={() =>
                setRepeatPracticeCount((c) => (c === 1 ? 2 : c === 2 ? 3 : 1))
              }
              title="শোনা ও বলো পুনরাবৃত্তি মোড"
              className={`min-h-[40px] px-3 rounded-xl border text-xs font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap tabular-nums ${
                repeatPracticeCount > 1
                  ? 'bg-amber-50 dark:bg-amber-950/50 border-amber-300 dark:border-amber-800 text-amber-800 dark:text-amber-200'
                  : 'border-stone-200 dark:border-emerald-900/70 bg-white dark:bg-[#0F1815] text-stone-700 dark:text-stone-300'
              }`}
            >
              <Repeat className="w-3.5 h-3.5" />
              <span>পুনরাবৃত্তি: {toBengaliDigits(repeatPracticeCount)}x</span>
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

        {/* 12-Lesson Grid Selector */}
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-2">
          {QAIDA_LESSONS.map((lesson) => {
            const active = lesson.id === activeLessonId;
            const done = completedLessons.includes(lesson.id);
            return (
              <button
                key={lesson.id}
                type="button"
                onClick={() => handleSwitchLesson(lesson.id)}
                className={`min-h-[52px] px-3 py-2 rounded-xl border text-left transition-colors flex flex-col justify-between gap-1 ${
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

        {/* LESSON 1: 29 Letters with Highlighting Auto-Read & Live Makhraj Spotlight */}
        {activeLessonId === 'mufradat' && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs text-stone-500 dark:text-stone-400">
                ডান থেকে বামে সাজানো ২৯টি হরফ · ট্যাপ করলে সোনালী আলো, অ্যানিমেশন ও শব্দ-তরঙ্গে উচ্চারণ হবে
              </p>
              <button
                type="button"
                onClick={handleAutoRead29Letters}
                className={`min-h-[42px] inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold transition-colors ${
                  activeSequenceTag === 'mufradat-all'
                    ? 'bg-rose-600 hover:bg-rose-700 text-white'
                    : 'bg-emerald-700 hover:bg-emerald-800 text-white'
                }`}
              >
                {activeSequenceTag === 'mufradat-all' ? (
                  <>
                    <Square className="w-4 h-4 fill-current" />
                    <span>ধারাবাহিক পাঠ থামান</span>
                  </>
                ) : (
                  <>
                    <Play className="w-4 h-4 fill-current" />
                    <span>সবগুলো ধারাবাহিকভাবে পড়ুন</span>
                  </>
                )}
              </button>
            </div>

            {activeSequenceTag === 'mufradat-all' && (
              <div className="rounded-xl border border-emerald-200/80 dark:border-emerald-900/70 bg-emerald-50/60 dark:bg-emerald-950/35 px-4 py-2.5 space-y-1.5">
                <div className="flex items-center justify-between text-xs font-semibold text-emerald-800 dark:text-emerald-200 tabular-nums">
                  <span className="inline-flex items-center gap-1.5">
                    <ActiveAudioWaveBars />
                    <span>চলমান পাঠ: {selectedLetter.nameBn} ({selectedLetter.arabic})</span>
                  </span>
                  <span>
                    {toBengaliDigits(
                      Math.max(
                        1,
                        QAIDA_LETTERS.findIndex((l) => l.id === selectedLetter.id) + 1
                      )
                    )}{' '}
                    / {toBengaliDigits(QAIDA_LETTERS.length)}
                  </span>
                </div>
                <div className="h-1.5 w-full rounded-full bg-emerald-200/70 dark:bg-emerald-950 overflow-hidden">
                  <div
                    className="h-full bg-emerald-600 dark:bg-emerald-400 transition-all duration-300"
                    style={{
                      width: `${Math.round(
                        ((QAIDA_LETTERS.findIndex((l) => l.id === selectedLetter.id) + 1) /
                          QAIDA_LETTERS.length) *
                          100
                      )}%`,
                    }}
                  />
                </div>
              </div>
            )}

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
              {/* RTL 29-letter grid */}
              <div className="lg:col-span-7">
                <div dir="rtl" className="grid grid-cols-4 sm:grid-cols-6 gap-2.5">
                  {QAIDA_LETTERS.map((letter, idx) => {
                    const isSelected = selectedLetter.id === letter.id;
                    const isPlayingThis = playingKey === `letter-${letter.id}`;
                    return (
                      <button
                        key={letter.id}
                        ref={(el) => {
                          letterButtonRefs.current[letter.id] = el;
                        }}
                        type="button"
                        onClick={() => {
                          setSelectedLetter(letter);
                          void playArabicSound(`letter-${letter.id}`, letter.spokenArabic);
                        }}
                        style={{animationDelay: `${Math.min(idx * 16, 380)}ms`}}
                        className={`qaida-letter-enter noor-tactile-press min-h-[80px] rounded-2xl border p-2 flex flex-col items-center justify-center gap-1 transition-colors ${
                          isPlayingThis
                            ? 'qaida-active-card bg-emerald-700 border-amber-400 text-white shadow-md'
                            : isSelected
                              ? 'bg-emerald-700 border-emerald-700 text-white shadow-sm'
                              : 'bg-stone-50 dark:bg-[#0F1815] border-stone-200 dark:border-emerald-900/70 text-stone-900 dark:text-stone-100 hover:border-emerald-600/60'
                        }`}
                      >
                        <div className="flex items-center gap-1.5">
                          <span
                            key={isPlayingThis ? `pop-${letter.id}-${heroAnimSeq}` : letter.id}
                            className={`font-arabic text-3xl leading-none ${
                              isPlayingThis ? 'qaida-hero-bounce' : ''
                            }`}
                          >
                            {letter.arabic}
                          </span>
                          {isPlayingThis && <ActiveAudioWaveBars light />}
                        </div>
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

              {/* Selected Letter Makhraj Spotlight Card */}
              <div
                className={`lg:col-span-5 rounded-2xl border p-5 space-y-4 transition-colors ${
                  playingKey === `letter-${selectedLetter.id}`
                    ? 'border-amber-500/80 bg-emerald-50/75 dark:bg-emerald-950/40'
                    : 'border-emerald-200/80 dark:border-emerald-900/70 bg-stone-50/70 dark:bg-[#0F1815]'
                }`}
              >
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-4">
                    <div
                      key={`${selectedLetter.id}-${heroAnimSeq}`}
                      className={`w-16 h-16 rounded-2xl bg-emerald-700 text-white flex items-center justify-center font-arabic text-4xl shrink-0 shadow-sm ${
                        playingKey === `letter-${selectedLetter.id}`
                          ? 'qaida-active-card qaida-hero-bounce'
                          : 'qaida-hero-bounce'
                      }`}
                    >
                      {selectedLetter.arabic}
                    </div>
                    <div>
                      <p className="text-xs font-medium text-emerald-700 dark:text-emerald-400 flex items-center gap-1.5">
                        <span>নির্বাচিত হরফ</span>
                        {playingKey === `letter-${selectedLetter.id}` && <ActiveAudioWaveBars />}
                        {repeatProgress?.key === `letter-${selectedLetter.id}` && (
                          <span className="text-[11px] font-bold text-amber-700 dark:text-amber-300 tabular-nums">
                            ({toBengaliDigits(repeatProgress.current)}/{toBengaliDigits(repeatProgress.total)})
                          </span>
                        )}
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
                    className="min-h-[44px] min-w-[44px] px-3.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white inline-flex items-center gap-1.5 text-xs font-semibold transition-colors shrink-0"
                  >
                    {loadingAudioKey === `letter-${selectedLetter.id}` ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <Volume2 className="w-4 h-4" />
                    )}
                    <span>শুনুন</span>
                  </button>
                </div>

                {/* Live Makhraj Zone & Nuqta Articulation Strip */}
                <div className="rounded-xl border border-emerald-200/80 dark:border-emerald-900/60 bg-white/85 dark:bg-[#121C19] p-3 flex items-center justify-between gap-2">
                  <div className="space-y-0.5 min-w-0">
                    <p className="text-[11px] font-semibold text-emerald-700 dark:text-emerald-400">
                      মাখরাজ অঞ্চল · {MAKHRAJ_ZONE_SHORT_BN[selectedLetter.makhrajZone]}
                    </p>
                    <p className="text-[11px] text-stone-500 dark:text-stone-400">
                      {(QAIDA_STROKE_GUIDES[selectedLetter.id]?.dots?.length ?? 0) > 0
                        ? `নুকতা (বিন্দু): ${toBengaliDigits(
                            QAIDA_STROKE_GUIDES[selectedLetter.id]?.dots?.length ?? 0
                          )}টি`
                        : 'নুকতা ছাড়া হরফ'}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setActiveZoneId(selectedLetter.makhrajZone);
                      handleSwitchLesson('makhraj_map');
                    }}
                    className="min-h-[34px] px-2.5 rounded-lg border border-emerald-200 dark:border-emerald-800 bg-emerald-50/75 dark:bg-emerald-950/50 text-[11px] font-semibold text-emerald-800 dark:text-emerald-300 shrink-0"
                  >
                    মুখের ছবি দেখুন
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
                    <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
                      <div>
                        <p className="text-[11px] text-stone-500 dark:text-stone-400">
                          কুরআনের উদাহরণ
                        </p>
                        <p className="text-xs font-medium text-stone-700 dark:text-stone-200">
                          <span className="font-arabic text-xl text-emerald-800 dark:text-emerald-300 mr-2">
                            {selectedLetter.sampleWordAr}
                          </span>
                          {selectedLetter.sampleWordBn}
                        </p>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() =>
                            void startAutoSequence(`combo-${selectedLetter.id}`, [
                              {
                                key: `letter-${selectedLetter.id}`,
                                spokenArabic: selectedLetter.spokenArabic,
                              },
                              {
                                key: `sample-${selectedLetter.id}`,
                                spokenArabic: selectedLetter.sampleWordAr!,
                              },
                            ])
                          }
                          className={`min-h-[38px] px-2.5 rounded-lg border text-xs font-semibold inline-flex items-center gap-1 transition-colors ${
                            activeSequenceTag === `combo-${selectedLetter.id}`
                              ? 'bg-rose-600 border-rose-600 text-white'
                              : 'border-amber-300 dark:border-amber-800 bg-amber-50/75 dark:bg-amber-950/40 text-amber-800 dark:text-amber-200'
                          }`}
                        >
                          <Sparkles className="w-3.5 h-3.5" />
                          <span>একসাথে</span>
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            void playArabicSound(
                              `sample-${selectedLetter.id}`,
                              selectedLetter.sampleWordAr!
                            )
                          }
                          className={`min-h-[38px] px-3 rounded-lg border text-xs font-medium inline-flex items-center gap-1.5 transition-colors ${
                            playingKey === `sample-${selectedLetter.id}`
                              ? 'qaida-active-card bg-emerald-700 border-amber-400 text-white'
                              : 'border-stone-200 dark:border-emerald-900/70 bg-white dark:bg-[#121C19] text-emerald-700 dark:text-emerald-300'
                          }`}
                        >
                          <Volume2 className="w-3.5 h-3.5" />
                          <span>শব্দ</span>
                        </button>
                      </div>
                    </div>
                  )}

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() =>
                        void playBengaliTip(
                          `tip-${selectedLetter.id}`,
                          `${selectedLetter.nameBn}। মাখরাজ: ${selectedLetter.makhrajBn}। ${selectedLetter.tipBn}`
                        )
                      }
                      className="min-h-[42px] inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl border border-stone-200 dark:border-emerald-900/70 bg-white dark:bg-[#121C19] text-xs font-semibold text-stone-700 dark:text-stone-200 hover:border-emerald-600/50"
                    >
                      <Ear className="w-4 h-4 text-emerald-700 dark:text-emerald-400" />
                      <span>বাংলায় গাইড শুনুন</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setTracingLetter(selectedLetter);
                        handleSwitchLesson('handwriting');
                      }}
                      className="min-h-[42px] inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl border border-emerald-200 dark:border-emerald-800/80 bg-emerald-50/70 dark:bg-emerald-950/50 text-xs font-semibold text-emerald-800 dark:text-emerald-300 hover:border-emerald-600"
                    >
                      <PenTool className="w-4 h-4" />
                      <span>অ্যানিমেশনসহ লিখুন</span>
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* LESSON 2: Murakkabat (Joined Letter Shapes & Word Assembly) */}
        {activeLessonId === 'murakkabat' && (
          <div className="space-y-6">
            <div className="rounded-xl border border-amber-200/80 dark:border-amber-900/60 bg-amber-50/55 dark:bg-amber-950/25 p-3.5 text-xs sm:text-sm text-amber-900 dark:text-amber-200">
              <strong>মনে রাখবেন:</strong> ৬টি হরফ (<span className="font-arabic text-lg mx-1">ا · د · ذ · ر · ز · و</span>) কেবল ডানের হরফের সাথে যুক্ত হয়, কখনো বামের (পরবর্তী) হরফের সাথে যুক্ত হয় না।
            </div>

            <div>
              <h3 className="text-sm sm:text-base font-bold text-stone-900 dark:text-stone-100 mb-3">
                শব্দের শুরু, মাঝ ও শেষ অবস্থায় হরফের রূপ (ট্যাপ করে শুনুন)
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {MURAKKABAT_FORMS.map((row) => {
                  const key = `mr-${row.id}`;
                  const isActive = playingKey === key;
                  return (
                    <button
                      key={row.id}
                      type="button"
                      onClick={() => void playArabicSound(key, row.spokenArabic)}
                      className={`text-left rounded-2xl border p-4 space-y-3 transition-colors ${
                        isActive
                          ? 'qaida-active-card border-amber-500 bg-emerald-50/85 dark:bg-emerald-950/60'
                          : 'border-stone-200/90 dark:border-emerald-950/70 bg-stone-50/60 dark:bg-[#0F1815] hover:border-emerald-600/50'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-bold text-emerald-800 dark:text-emerald-300">
                          {row.nameBn}
                        </span>
                        {isActive ? (
                          <ActiveAudioWaveBars />
                        ) : (
                          <Volume2 className="w-4 h-4 text-emerald-700 dark:text-emerald-400" />
                        )}
                      </div>

                      <div dir="rtl" className="grid grid-cols-4 gap-1.5 text-center">
                        {[
                          {label: 'স্বতন্ত্র', val: row.isolated},
                          {label: 'শুরু', val: row.initial},
                          {label: 'মাঝ', val: row.medial},
                          {label: 'শেষ', val: row.final},
                        ].map((pos) => (
                          <div
                            key={pos.label}
                            className="rounded-xl border border-stone-200/80 dark:border-emerald-900/60 bg-white dark:bg-[#121C19] py-2 px-1"
                          >
                            <p className="font-arabic text-2xl leading-snug text-stone-900 dark:text-stone-100">
                              {pos.val}
                            </p>
                            <p dir="ltr" className="text-[10px] text-stone-500 dark:text-stone-400">
                              {pos.label}
                            </p>
                          </div>
                        ))}
                      </div>

                      <p className="text-[11px] text-stone-600 dark:text-stone-300 leading-relaxed">
                        {row.noteBn}
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="space-y-3 pt-2 border-t border-stone-100 dark:border-emerald-950/60">
              <h3 className="text-sm sm:text-base font-bold text-stone-900 dark:text-stone-100">
                বিচ্ছিন্ন হরফ থেকে যুক্ত শব্দ গঠন (ধাপে ধাপে হাইলাইটসহ শুনুন)
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                {MURAKKABAT_WORDS.map((word) => {
                  const fullKey = `mw-${word.id}-full`;
                  const isFullPlaying = playingKey === fullKey;
                  const isSeqRunning = activeSequenceTag === `mw-${word.id}`;
                  return (
                    <div
                      key={word.id}
                      className="rounded-2xl border border-stone-200/90 dark:border-emerald-950/70 bg-stone-50/60 dark:bg-[#0F1815] p-4 space-y-3"
                    >
                      <div dir="rtl" className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-1.5">
                          {word.letters.map((lt, idx) => {
                            const partKey = `mw-${word.id}-part-${idx}`;
                            const activePart = playingKey === partKey;
                            return (
                              <React.Fragment key={partKey}>
                                <button
                                  type="button"
                                  onClick={() => void playArabicSound(partKey, lt.spoken)}
                                  className={`min-h-[48px] min-w-[46px] px-2.5 rounded-xl border font-arabic text-2xl transition-colors ${
                                    activePart
                                      ? 'qaida-active-card bg-emerald-700 border-amber-400 text-white'
                                      : 'bg-white dark:bg-[#121C19] border-stone-200 dark:border-emerald-900/70 text-stone-900 dark:text-stone-100'
                                  }`}
                                >
                                  {lt.ar}
                                </button>
                                {idx < word.letters.length - 1 && (
                                  <span dir="ltr" className="text-xs font-bold text-stone-400">
                                    +
                                  </span>
                                )}
                              </React.Fragment>
                            );
                          })}
                          <span dir="ltr" className="text-sm font-bold text-stone-400 mx-1">
                            =
                          </span>
                        </div>

                        <button
                          type="button"
                          onClick={() => void playArabicSound(fullKey, word.spokenArabic)}
                          className={`min-h-[54px] px-4 rounded-xl border font-arabic text-3xl transition-colors ${
                            isFullPlaying
                              ? 'qaida-active-card qaida-word-merge bg-emerald-700 border-amber-400 text-white'
                              : 'bg-emerald-50 dark:bg-emerald-950/60 border-emerald-300 dark:border-emerald-800 text-emerald-900 dark:text-emerald-200'
                          }`}
                        >
                          {word.joinedAr}
                        </button>
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                        <div>
                          <p className="text-xs font-bold text-emerald-800 dark:text-emerald-300">
                            {word.transliterationBn}
                          </p>
                          <p className="text-[11px] text-stone-500 dark:text-stone-400">
                            অর্থ: {word.meaningBn}
                          </p>
                        </div>

                        <button
                          type="button"
                          onClick={() => handlePlayMurakkabatWordSteps(word)}
                          className={`min-h-[38px] px-3 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 transition-colors ${
                            isSeqRunning
                              ? 'bg-rose-600 text-white'
                              : 'bg-emerald-700 hover:bg-emerald-800 text-white'
                          }`}
                        >
                          {isSeqRunning ? (
                            <>
                              <Square className="w-3.5 h-3.5 fill-current" />
                              <span>থামান</span>
                            </>
                          ) : (
                            <>
                              <Play className="w-3.5 h-3.5 fill-current" />
                              <span>ধাপে ধাপে পড়ুন</span>
                            </>
                          )}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {/* LESSON 3: Similar-Sounding Letter Comparisons */}
        {activeLessonId === 'similar_letters' && (
          <div className="space-y-4">
            {SIMILAR_LETTER_GROUPS.map((group) => {
              const isGroupRunning = activeSequenceTag === `cmp-${group.id}`;
              return (
                <div
                  key={group.id}
                  className="rounded-2xl border border-stone-200/90 dark:border-emerald-950/70 bg-stone-50/50 dark:bg-[#0F1815] p-4 sm:p-5 space-y-3.5"
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div>
                      <h3 className="text-base font-bold text-stone-900 dark:text-stone-50">
                        {group.titleBn}
                      </h3>
                      <p className="text-xs text-stone-600 dark:text-stone-300 mt-0.5">
                        {group.focusBn}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        void startAutoSequence(
                          `cmp-${group.id}`,
                          group.items.map((item) => ({
                            key: `cmp-${group.id}-${item.id}`,
                            spokenArabic: item.spokenArabic,
                          }))
                        )
                      }
                      className={`min-h-[40px] px-3.5 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 shrink-0 transition-colors ${
                        isGroupRunning
                          ? 'bg-rose-600 text-white'
                          : 'bg-emerald-700 hover:bg-emerald-800 text-white'
                      }`}
                    >
                      {isGroupRunning ? (
                        <>
                          <Square className="w-3.5 h-3.5 fill-current" />
                          <span>তুলনা থামান</span>
                        </>
                      ) : (
                        <>
                          <Play className="w-3.5 h-3.5 fill-current" />
                          <span>পাশাপাশি তুলনা শুনুন</span>
                        </>
                      )}
                    </button>
                  </div>

                  <div
                    className={`grid grid-cols-1 ${
                      group.items.length === 3 ? 'md:grid-cols-3' : 'md:grid-cols-2'
                    } gap-3`}
                  >
                    {group.items.map((item) => {
                      const letterKey = `cmp-${group.id}-${item.id}`;
                      const wordKey = `cmp-word-${group.id}-${item.id}`;
                      const isLetterPlaying = playingKey === letterKey;
                      const isWordPlaying = playingKey === wordKey;
                      return (
                        <div
                          key={item.id}
                          className={`rounded-2xl border p-4 space-y-3 transition-colors ${
                            isLetterPlaying
                              ? 'qaida-active-card border-amber-500 bg-emerald-50/90 dark:bg-emerald-950/65'
                              : 'border-stone-200 dark:border-emerald-900/70 bg-white dark:bg-[#121C19]'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <button
                              type="button"
                              onClick={() => void playArabicSound(letterKey, item.spokenArabic)}
                              className="flex items-center gap-3 text-left"
                            >
                              <span
                                className={`w-14 h-14 rounded-2xl flex items-center justify-center font-arabic text-3xl shrink-0 transition-colors ${
                                  isLetterPlaying
                                    ? 'bg-emerald-700 text-white'
                                    : 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-200 border border-emerald-200 dark:border-emerald-800'
                                }`}
                              >
                                {item.arabic}
                              </span>
                              <div>
                                <p className="text-sm font-bold text-stone-900 dark:text-stone-100 flex items-center gap-1.5">
                                  <span>{item.nameBn}</span>
                                  {isLetterPlaying && <ActiveAudioWaveBars />}
                                </p>
                                <p className="text-[11px] text-stone-500 dark:text-stone-400 leading-snug mt-0.5">
                                  {item.makhrajHintBn}
                                </p>
                              </div>
                            </button>

                            <button
                              type="button"
                              onClick={() => void playArabicSound(letterKey, item.spokenArabic)}
                              aria-label={`${item.nameBn} শুনুন`}
                              className="min-h-[40px] min-w-[40px] rounded-xl border border-stone-200 dark:border-emerald-900/70 flex items-center justify-center text-emerald-700 dark:text-emerald-300 shrink-0"
                            >
                              <Volume2 className="w-4 h-4" />
                            </button>
                          </div>

                          <button
                            type="button"
                            onClick={() => void playArabicSound(wordKey, item.contrastWordAr)}
                            className={`w-full min-h-[42px] px-3 py-1.5 rounded-xl border flex items-center justify-between gap-2 text-xs transition-colors ${
                              isWordPlaying
                                ? 'qaida-active-card border-amber-500 bg-emerald-700 text-white'
                                : 'border-stone-200/80 dark:border-emerald-900/60 bg-stone-50 dark:bg-[#0F1815] text-stone-700 dark:text-stone-200 hover:border-emerald-600/50'
                            }`}
                          >
                            <span>{item.contrastWordBn}</span>
                            <span className="font-arabic text-xl leading-none">
                              {item.contrastWordAr}
                            </span>
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* LESSON 4: Harakat Interactive Builder */}
        {activeLessonId === 'harakat' && (
          <div className="space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
              <div className="space-y-2">
                <p className="text-xs font-semibold text-stone-600 dark:text-stone-300">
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

              <button
                type="button"
                onClick={() =>
                  void startAutoSequence(
                    `harakat-seq-${selectedHarakatLetter.id}`,
                    HARAKAT_FORMS.map((form) => ({
                      key: `harakat-${selectedHarakatLetter.id}-${form.id}`,
                      spokenArabic: `${selectedHarakatLetter.arabic}${form.mark}`,
                    }))
                  )
                }
                className={`min-h-[42px] px-4 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 shrink-0 transition-colors ${
                  activeSequenceTag === `harakat-seq-${selectedHarakatLetter.id}`
                    ? 'bg-rose-600 text-white'
                    : 'bg-emerald-700 hover:bg-emerald-800 text-white'
                }`}
              >
                {activeSequenceTag === `harakat-seq-${selectedHarakatLetter.id}` ? (
                  <>
                    <Square className="w-3.5 h-3.5 fill-current" />
                    <span>থামান</span>
                  </>
                ) : (
                  <>
                    <Play className="w-3.5 h-3.5 fill-current" />
                    <span>৩টি হরকত পরপর শুনুন</span>
                  </>
                )}
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {HARAKAT_FORMS.map((form) => {
                const combined = `${selectedHarakatLetter.arabic}${form.mark}`;
                const key = `harakat-${selectedHarakatLetter.id}-${form.id}`;
                const isActive = playingKey === key;
                const phoneticBn =
                  HARAKAT_PHONETICS_BN[selectedHarakatLetter.id]?.[form.id] ||
                  `${selectedHarakatLetter.nameBn}`;
                return (
                  <button
                    key={form.id}
                    type="button"
                    onClick={() => void playArabicSound(key, combined)}
                    className={`noor-tactile-press rounded-2xl border p-5 text-left transition-colors space-y-3 ${
                      isActive
                        ? 'qaida-active-card border-amber-500 bg-emerald-50/85 dark:bg-emerald-950/60 shadow-md'
                        : 'border-stone-200/90 dark:border-emerald-950/70 bg-stone-50/60 dark:bg-[#0F1815] hover:border-emerald-600/50'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                        {form.nameBn}
                      </span>
                      {isActive ? (
                        <ActiveAudioWaveBars />
                      ) : (
                        <Volume2 className="w-4 h-4 text-emerald-700 dark:text-emerald-400" />
                      )}
                    </div>
                    <p
                      key={`${combined}-${isActive ? heroAnimSeq : 'idle'}`}
                      dir="rtl"
                      className={`qaida-harakat-animate font-arabic text-5xl text-center py-2 text-stone-900 dark:text-stone-50 ${
                        isActive ? 'qaida-hero-bounce text-emerald-800 dark:text-amber-300' : ''
                      }`}
                    >
                      {combined}
                    </p>
                    <div className="space-y-1 text-center">
                      <p className="text-sm font-bold text-emerald-800 dark:text-emerald-300">
                        উচ্চারণ: {phoneticBn}
                      </p>
                      <p className="text-xs font-semibold text-stone-700 dark:text-stone-200">
                        {selectedHarakatLetter.nameBn} + {form.nameBn}
                      </p>
                      <p className="text-[11px] text-stone-500 dark:text-stone-400">
                        {form.vowelExampleBn}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* LESSON 5: Tanween */}
        {activeLessonId === 'tanween' && renderExampleCards(TANWEEN_EXAMPLES, 'tanween')}

        {/* LESSON 6: Sukun & Qalqalah */}
        {activeLessonId === 'sukun_qalqalah' && (
          <div className="space-y-4">
            <div className="rounded-xl border border-rose-200/80 dark:border-rose-900/60 bg-rose-50/50 dark:bg-rose-950/25 p-3.5 text-xs sm:text-sm text-rose-900 dark:text-rose-200">
              <strong>কলকলাহ হরফ ৫টি (কুতুব জাদ্দিন):</strong>{' '}
              <span className="font-arabic text-xl mx-1">ق · ط · ب · ج · د</span> — এই ৫টি হরফে সাকিন (ْ) অথবা ওয়াকফ (থামা) হলে হালকা ধাক্কা দিয়ে পড়তে হয়।
            </div>
            {renderExampleCards(SUKUN_QALQALAH_EXAMPLES, 'sq')}
          </div>
        )}

        {/* LESSON 7: Tashdid & Ghunnah */}
        {activeLessonId === 'tashdid_ghunnah' && renderExampleCards(TASHDID_GHUNNAH_EXAMPLES, 'tg')}

        {/* LESSON 8: Noon Sakin & Meem Sakin 4 Rules */}
        {activeLessonId === 'noon_meem_rules' && (
          <div className="space-y-6">
            <div className="space-y-3">
              <div>
                <h3 className="text-sm sm:text-base font-bold text-stone-900 dark:text-stone-100">
                  নূন সাকিন (نْ) ও তানভীনের (ً ٍ ٌ) ৪টি তাজবিদ নিয়ম
                </h3>
                <p className="text-xs text-stone-500 dark:text-stone-400">
                  ইযহার · ইদগাম (বা-গুন্নাহ ও বিলা-গুন্নাহ) · ইকলাব · ইখফা
                </p>
              </div>
              {renderExampleCards(NOON_SAKIN_EXAMPLES, 'noon')}
            </div>

            <div className="space-y-3 pt-4 border-t border-stone-100 dark:border-emerald-950/60">
              <div>
                <h3 className="text-sm sm:text-base font-bold text-stone-900 dark:text-stone-100">
                  মীম সাকিনের (مْ) ৩টি শাফাওয়ী নিয়ম
                </h3>
                <p className="text-xs text-stone-500 dark:text-stone-400">
                  ইখফা শাফাওয়ী · ইদগাম শাফাওয়ী · ইযহার শাফাওয়ী
                </p>
              </div>
              {renderExampleCards(MEEM_SAKIN_EXAMPLES, 'meem')}
            </div>
          </div>
        )}

        {/* LESSON 9: Madd */}
        {activeLessonId === 'madd' && renderExampleCards(MADD_EXAMPLES, 'madd')}

        {/* LESSON 10: Takhti / Syllable Spelling Practice */}
        {activeLessonId === 'takhti_spelling' && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {TAKHTI_WORDS.map((word) => {
              const isWordSeq = activeSequenceTag === `tk-${word.id}`;
              const fullKey = `tk-${word.id}-full`;
              const isFullActive = playingKey === fullKey;
              const activeStepIndex = word.steps.findIndex(
                (_, idx) => playingKey === `tk-${word.id}-step-${idx}`
              );
              return (
                <div
                  key={word.id}
                  className="rounded-2xl border border-stone-200/90 dark:border-emerald-950/70 bg-stone-50/60 dark:bg-[#0F1815] p-4 sm:p-5 space-y-3.5"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="text-sm font-bold text-emerald-800 dark:text-emerald-300">
                        {word.transliterationBn}
                      </p>
                      <p className="text-xs text-stone-500 dark:text-stone-400">
                        অর্থ: {word.meaningBn}
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() =>
                        void playArabicSound(fullKey, word.spokenArabic, word.ayahAudioUrl)
                      }
                      className={`min-h-[52px] px-4 rounded-xl border font-arabic text-3xl transition-colors inline-flex items-center gap-2 ${
                        isFullActive
                          ? 'qaida-active-card qaida-word-merge bg-emerald-700 border-amber-400 text-white'
                          : 'bg-white dark:bg-[#121C19] border-emerald-300 dark:border-emerald-800 text-emerald-900 dark:text-emerald-200'
                      }`}
                    >
                      <span>{word.fullWordAr}</span>
                      {isFullActive && <ActiveAudioWaveBars light />}
                    </button>
                  </div>

                  {/* Spelling Steps Tiles */}
                  <div dir="rtl" className="flex flex-wrap items-center gap-2">
                    {word.steps.map((st, idx) => {
                      const stepKey = `tk-${word.id}-step-${idx}`;
                      const isStepActive = playingKey === stepKey;
                      return (
                        <button
                          key={stepKey}
                          type="button"
                          onClick={() => void playArabicSound(stepKey, st.spokenArabic)}
                          className={`min-h-[54px] px-3.5 py-2 rounded-xl border text-center transition-colors ${
                            isStepActive
                              ? 'qaida-active-card qaida-hero-bounce bg-emerald-700 border-amber-400 text-white'
                              : 'bg-white dark:bg-[#121C19] border-stone-200 dark:border-emerald-900/70 text-stone-900 dark:text-stone-100 hover:border-emerald-600/50'
                          }`}
                        >
                          <p className="font-arabic text-2xl leading-none">{st.partAr}</p>
                        </button>
                      );
                    })}
                  </div>

                  {/* Bengali Breakdown Strip */}
                  <div className="space-y-1">
                    {word.steps.map((st, idx) => (
                      <p
                        key={`${word.id}-desc-${idx}`}
                        className={`text-xs transition-colors ${
                          activeStepIndex === idx
                            ? 'font-bold text-emerald-800 dark:text-amber-300'
                            : 'text-stone-600 dark:text-stone-300'
                        }`}
                      >
                        {toBengaliDigits(idx + 1)}. {st.spellingBn}
                      </p>
                    ))}
                  </div>

                  <button
                    type="button"
                    onClick={() => handlePlayTakhtiWordSteps(word)}
                    className={`w-full min-h-[42px] rounded-xl text-xs font-semibold inline-flex items-center justify-center gap-2 transition-colors ${
                      isWordSeq
                        ? 'bg-rose-600 hover:bg-rose-700 text-white'
                        : 'bg-emerald-700 hover:bg-emerald-800 text-white'
                    }`}
                  >
                    {isWordSeq ? (
                      <>
                        <Square className="w-3.5 h-3.5 fill-current" />
                        <span>বানান থামান</span>
                      </>
                    ) : (
                      <>
                        <Play className="w-3.5 h-3.5 fill-current" />
                        <span>বানান করে শুনুন (ধাপে ধাপে হাইলাইট)</span>
                      </>
                    )}
                  </button>
                </div>
              );
            })}
          </div>
        )}

        {/* LESSON 11: Finger Tracing Canvas */}
        {activeLessonId === 'handwriting' && (
          <QaidaTracingCanvas
            letters={QAIDA_LETTERS}
            selectedLetter={tracingLetter}
            onSelectLetter={setTracingLetter}
            onPlayLetter={(letter) =>
              void playArabicSound(`trace-${letter.id}`, letter.spokenArabic)
            }
            isPlaying={playingKey === `trace-${tracingLetter.id}`}
            isLoadingAudio={loadingAudioKey === `trace-${tracingLetter.id}`}
          />
        )}

        {/* LESSON 12: Interactive 17 Makhraj Visual Diagram & Multi-Mode Quiz */}
        {activeLessonId === 'makhraj_map' && (
          <div className="space-y-6">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
              {/* Interactive Vocal Tract SVG Diagram */}
              <div className="lg:col-span-5 rounded-2xl border border-stone-200/90 dark:border-emerald-950/70 bg-stone-50/70 dark:bg-[#0F1815] p-4 space-y-3">
                <p className="text-xs font-semibold text-stone-700 dark:text-stone-200">
                  মাখরাজের ৫টি প্রধান অঞ্চলে ট্যাপ করে ভিজ্যুয়াল অবস্থান দেখুন:
                </p>

                <MakhrajVisualDiagram
                  activeZoneId={activeZoneId}
                  onSelectZone={setActiveZoneId}
                  isReciting={Boolean(playingKey?.startsWith('zone-'))}
                />

                <div className="flex flex-wrap gap-1.5">
                  {MAKHRAJ_ZONES.map((z) => (
                    <button
                      key={z.id}
                      type="button"
                      onClick={() => setActiveZoneId(z.id)}
                      className={`min-h-[36px] px-2.5 rounded-lg border text-[11px] font-medium transition-colors ${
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
                        const isZoneLetterPlaying = playingKey === `zone-${glyph}`;
                        return (
                          <button
                            key={glyph}
                            type="button"
                            onClick={() => void playArabicSound(`zone-${glyph}`, spoken)}
                            className={`min-h-[44px] px-3 py-1.5 rounded-xl border inline-flex items-center gap-2 transition-colors ${
                              isZoneLetterPlaying
                                ? 'qaida-active-card bg-emerald-700 border-amber-400 text-white'
                                : 'bg-white dark:bg-[#121C19] border-stone-200 dark:border-emerald-900/70 hover:border-emerald-600'
                            }`}
                          >
                            <span className="font-arabic text-2xl">{glyph}</span>
                            <span
                              dir="ltr"
                              className={`text-[11px] font-medium ${
                                isZoneLetterPlaying
                                  ? 'text-emerald-100'
                                  : 'text-stone-500 dark:text-stone-400'
                              }`}
                            >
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

            {/* Upgraded 3-Mode Interactive Quiz */}
            <div className="rounded-2xl border border-emerald-200/90 dark:border-emerald-900/70 bg-emerald-50/50 dark:bg-emerald-950/25 p-5 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <p className="text-xs font-semibold text-emerald-700 dark:text-emerald-400 flex items-center gap-1.5">
                    <HelpCircle className="w-4 h-4" />
                    <span>পাঠভিত্তিক অনুশীলন ও শোনা-চেনা পরীক্ষা</span>
                  </p>
                  <h3 className="text-base sm:text-lg font-bold text-stone-900 dark:text-stone-50">
                    কুইজের ধরন বেছে নিজেকে যাচাই করুন
                  </h3>
                </div>
                <div className="flex items-center gap-3 text-xs font-semibold text-stone-700 dark:text-stone-200 tabular-nums">
                  <span className="inline-flex items-center gap-1 text-emerald-700 dark:text-emerald-400">
                    <Award className="w-4 h-4" />
                    সঠিক: {toBengaliDigits(quizScore)} / {toBengaliDigits(quizAttempts)}
                  </span>
                </div>
              </div>

              {/* Quiz Mode Switcher */}
              <div className="flex flex-wrap gap-2">
                {[
                  {id: 'letters' as QuizMode, label: 'সব হরফ (২৯টি)'},
                  {id: 'similar' as QuizMode, label: 'কাছাকাছি হরফ (ت/ط · ق/ك)'},
                  {id: 'tajweed' as QuizMode, label: 'তাজবিদ নিয়ম কুইজ'},
                ].map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => {
                      setQuizMode(m.id);
                      if (m.id !== 'tajweed') {
                        generateNextListeningQuestion(false, m.id);
                      } else {
                        setTajweedChoiceId(null);
                      }
                    }}
                    className={`min-h-[38px] px-3.5 rounded-xl border text-xs font-semibold transition-colors ${
                      quizMode === m.id
                        ? 'bg-emerald-700 border-emerald-700 text-white'
                        : 'bg-white dark:bg-[#121C19] border-stone-200 dark:border-emerald-900/70 text-stone-700 dark:text-stone-200'
                    }`}
                  >
                    {m.label}
                  </button>
                ))}
              </div>

              {/* Audio Recognition Modes (letters & similar) */}
              {quizMode !== 'tajweed' && quizTarget && (
                <div className="space-y-4">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <button
                      type="button"
                      onClick={() =>
                        void playArabicSound(`quiz-${quizTarget.id}`, quizTarget.spokenArabic)
                      }
                      className={`min-h-[44px] inline-flex items-center gap-2 px-4 py-2 rounded-xl text-white text-xs sm:text-sm font-semibold transition-colors ${
                        playingKey === `quiz-${quizTarget.id}`
                          ? 'qaida-active-card bg-amber-600'
                          : 'bg-emerald-700 hover:bg-emerald-800'
                      }`}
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
                          cls = 'bg-emerald-700 border-emerald-700 text-white';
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

              {/* Tajweed Rule Quiz */}
              {quizMode === 'tajweed' && activeTajweedQ && (
                <div className="space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-stone-200 dark:border-emerald-900/70 bg-white dark:bg-[#121C19] p-4">
                    <div className="space-y-1">
                      <p className="text-xs font-semibold text-stone-500 dark:text-stone-400 tabular-nums">
                        প্রশ্ন {toBengaliDigits((tajweedIndex % TAJWEED_QUIZ_QUESTIONS.length) + 1)} /{' '}
                        {toBengaliDigits(TAJWEED_QUIZ_QUESTIONS.length)}
                      </p>
                      <p className="text-sm font-bold text-stone-900 dark:text-stone-100">
                        {activeTajweedQ.promptBn}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        void playArabicSound(
                          `tq-${activeTajweedQ.id}`,
                          activeTajweedQ.spokenArabic
                        )
                      }
                      className={`min-h-[48px] px-4 rounded-xl border font-arabic text-3xl inline-flex items-center gap-2 transition-colors ${
                        playingKey === `tq-${activeTajweedQ.id}`
                          ? 'qaida-active-card bg-emerald-700 border-amber-400 text-white'
                          : 'bg-emerald-50 dark:bg-emerald-950/60 border-emerald-300 dark:border-emerald-800 text-emerald-900 dark:text-emerald-200'
                      }`}
                    >
                      <span>{activeTajweedQ.arabicExample}</span>
                      <Volume2 className="w-4 h-4 shrink-0" />
                    </button>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {activeTajweedQ.options.map((opt) => {
                      const answered = tajweedChoiceId !== null;
                      const isCorrect = opt.id === activeTajweedQ.correctOptionId;
                      const isPicked = opt.id === tajweedChoiceId;
                      let cls =
                        'bg-white dark:bg-[#121C19] border-stone-200 dark:border-emerald-900/70 text-stone-800 dark:text-stone-100 hover:border-emerald-600';
                      if (answered) {
                        if (isCorrect) {
                          cls = 'bg-emerald-700 border-emerald-700 text-white';
                        } else if (isPicked) {
                          cls =
                            'bg-rose-50 dark:bg-rose-950/60 border-rose-500 text-rose-800 dark:text-rose-200';
                        } else {
                          cls = 'bg-white/60 dark:bg-[#121C19]/60 border-stone-200/60 text-stone-400';
                        }
                      }
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          disabled={answered}
                          onClick={() => {
                            if (tajweedChoiceId !== null) return;
                            setTajweedChoiceId(opt.id);
                            setQuizAttempts((a) => a + 1);
                            if (opt.id === activeTajweedQ.correctOptionId) {
                              setQuizScore((s) => s + 1);
                            }
                          }}
                          className={`min-h-[48px] px-4 py-2.5 rounded-xl border text-left text-xs sm:text-sm font-semibold transition-colors ${cls}`}
                        >
                          {opt.labelBn}
                        </button>
                      );
                    })}
                  </div>

                  {tajweedChoiceId && (
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
                      <p className="text-xs sm:text-sm text-stone-800 dark:text-stone-200 font-medium">
                        {activeTajweedQ.explanationBn}
                      </p>
                      <button
                        type="button"
                        onClick={() => {
                          setTajweedChoiceId(null);
                          setTajweedIndex((i) => (i + 1) % TAJWEED_QUIZ_QUESTIONS.length);
                        }}
                        className="min-h-[42px] px-4 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold inline-flex items-center gap-1.5 shrink-0"
                      >
                        <RefreshCw className="w-3.5 h-3.5" />
                        <span>পরবর্তী প্রশ্ন</span>
                      </button>
                    </div>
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
            applyAudioRateAndPitch(audio, desiredRateRef.current);
          }
        }}
        onPlaying={() => {
          const audio = audioRef.current;
          if (audio) {
            applyAudioRateAndPitch(audio, desiredRateRef.current);
          }
          if (playTokenRef.current === activeAudioTokenRef.current) {
            setLoadingAudioKey(null);
          }
        }}
        onEnded={() => {
          if (playTokenRef.current === activeAudioTokenRef.current) {
            setPlayingKey(null);
            setLoadingAudioKey(null);
            resolvePendingPlayback(true);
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
