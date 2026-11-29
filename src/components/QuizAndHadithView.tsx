import React, {useMemo, useState} from 'react';
import {
  Award,
  BookOpen,
  Check,
  Copy,
  Flame,
  HelpCircle,
  RefreshCw,
  Search,
  Shuffle,
} from 'lucide-react';
import {
  HADITH_COLLECTION,
  HadithCollectionItem,
  ISLAMIC_QUIZ_QUESTIONS,
  QUIZ_CATEGORIES,
  QuizCategory,
  QuizQuestion,
} from '../data/islamicQuizAndHadith';
import {toBengaliDigits} from '../utils/bengali';

const HIGH_SCORE_KEY = 'noor_quiz_highscore_v2';
const BEST_STREAK_KEY = 'noor_quiz_best_streak_v1';

type QuizCategoryFilter = 'সকল বিষয়' | QuizCategory;
type QuizRoundMode = 'quick10' | 'full';

function shuffleQuestions(items: QuizQuestion[]): QuizQuestion[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function buildQuizDeck(
  category: QuizCategoryFilter,
  mode: QuizRoundMode
): QuizQuestion[] {
  const pool =
    category === 'সকল বিষয়'
      ? ISLAMIC_QUIZ_QUESTIONS
      : ISLAMIC_QUIZ_QUESTIONS.filter((q) => q.category === category);
  const shuffled = shuffleQuestions(pool);
  return mode === 'quick10' ? shuffled.slice(0, Math.min(10, shuffled.length)) : shuffled;
}

export const QuizAndHadithView: React.FC = () => {
  const [subTab, setSubTab] = useState<'quiz' | 'hadith'>('quiz');

  // Quiz state
  const [quizCategory, setQuizCategory] = useState<QuizCategoryFilter>('সকল বিষয়');
  const [roundMode, setRoundMode] = useState<QuizRoundMode>('quick10');
  const [deck, setDeck] = useState<QuizQuestion[]>(() => buildQuizDeck('সকল বিষয়', 'quick10'));
  const [currentIdx, setCurrentIdx] = useState(0);
  const [selectedIdx, setSelectedIdx] = useState<number | null>(null);
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [finished, setFinished] = useState(false);

  const [highScorePct, setHighScorePct] = useState<number>(() => {
    try {
      const saved = Number(localStorage.getItem(HIGH_SCORE_KEY) || 0);
      return Number.isFinite(saved) ? saved : 0;
    } catch {
      return 0;
    }
  });
  const [bestStreak, setBestStreak] = useState<number>(() => {
    try {
      const saved = Number(localStorage.getItem(BEST_STREAK_KEY) || 0);
      return Number.isFinite(saved) ? saved : 0;
    } catch {
      return 0;
    }
  });

  // Hadith filter state
  const [hadithCategory, setHadithCategory] = useState<string>('সকল');
  const [hadithQuery, setHadithQuery] = useState('');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const currentQuestion = deck[currentIdx] || deck[0];

  const startNewRound = (nextCat: QuizCategoryFilter, nextMode: QuizRoundMode) => {
    setQuizCategory(nextCat);
    setRoundMode(nextMode);
    setDeck(buildQuizDeck(nextCat, nextMode));
    setCurrentIdx(0);
    setSelectedIdx(null);
    setScore(0);
    setStreak(0);
    setFinished(false);
  };

  const handleSelectOption = (optIdx: number) => {
    if (selectedIdx !== null || !currentQuestion) return;
    setSelectedIdx(optIdx);
    if (optIdx === currentQuestion.correctIndex) {
      setScore((prev) => prev + 1);
      setStreak((prev) => {
        const nextStreak = prev + 1;
        if (nextStreak > bestStreak) {
          setBestStreak(nextStreak);
          try {
            localStorage.setItem(BEST_STREAK_KEY, String(nextStreak));
          } catch {
            // ignore
          }
        }
        return nextStreak;
      });
    } else {
      setStreak(0);
    }
  };

  const handleNextQuestion = () => {
    if (currentIdx + 1 < deck.length) {
      setCurrentIdx((i) => i + 1);
      setSelectedIdx(null);
    } else {
      setFinished(true);
      const pct = deck.length > 0 ? Math.round((score / deck.length) * 100) : 0;
      if (pct > highScorePct) {
        setHighScorePct(pct);
        try {
          localStorage.setItem(HIGH_SCORE_KEY, String(pct));
        } catch {
          // ignore
        }
      }
    }
  };

  const categories = useMemo(
    () => ['সকল', ...Array.from(new Set(HADITH_COLLECTION.map((h) => h.category)))],
    []
  );

  const filteredHadiths = useMemo(() => {
    const q = hadithQuery.trim().toLowerCase();
    return HADITH_COLLECTION.filter((h) => {
      if (hadithCategory !== 'সকল' && h.category !== hadithCategory) return false;
      if (!q) return true;
      return (
        h.bangla.toLowerCase().includes(q) ||
        h.reference.toLowerCase().includes(q) ||
        h.category.toLowerCase().includes(q)
      );
    });
  }, [hadithCategory, hadithQuery]);

  const handleCopyHadith = async (item: HadithCollectionItem) => {
    const text = `${item.arabic}\n\n“${item.bangla}”\n— ${item.reference}`;
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(item.id);
      setTimeout(() => setCopiedId(null), 2000);
    } catch {
      // ignore clipboard errors
    }
  };

  const roundAccuracyPct =
    deck.length > 0 ? Math.round((score / deck.length) * 100) : 0;

  return (
    <div className="space-y-6">
      {/* Header & Tabs */}
      <section className="rounded-2xl border border-stone-200/90 dark:border-emerald-950/70 bg-white dark:bg-[#121C19] p-5 sm:p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <p className="text-xs font-medium text-emerald-700 dark:text-emerald-400">
              দ্বীনি জ্ঞান চর্চা ও সহীহ সুন্নাহ · মোট {toBengaliDigits(ISLAMIC_QUIZ_QUESTIONS.length)}টি কুইজ প্রশ্ন
            </p>
            <h1 className="text-xl sm:text-2xl font-bold text-stone-900 dark:text-stone-50 mt-0.5">
              ইসলামিক কুইজ ও হাদিস সংকলন
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-3 text-xs text-stone-600 dark:text-stone-300 tabular-nums">
            <span>
              সেরা নির্ভুলতা:{' '}
              <strong className="text-emerald-700 dark:text-emerald-400">
                {toBengaliDigits(highScorePct)}%
              </strong>
            </span>
            <span aria-hidden="true">·</span>
            <span className="inline-flex items-center gap-1">
              <Flame className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
              সেরা ধারা: <strong className="text-stone-900 dark:text-stone-100">{toBengaliDigits(bestStreak)}</strong>
            </span>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => setSubTab('quiz')}
            className={`min-h-[44px] flex items-center justify-center gap-2 px-4 py-2 rounded-xl border text-xs sm:text-sm font-medium transition-colors ${
              subTab === 'quiz'
                ? 'bg-emerald-700 border-emerald-700 text-white'
                : 'bg-stone-50 dark:bg-[#0F1815] border-stone-200 dark:border-emerald-900/70 text-stone-700 dark:text-stone-200'
            }`}
          >
            <HelpCircle className="w-4 h-4" />
            <span>ইসলামিক কুইজ ({toBengaliDigits(ISLAMIC_QUIZ_QUESTIONS.length)})</span>
          </button>
          <button
            type="button"
            onClick={() => setSubTab('hadith')}
            className={`min-h-[44px] flex items-center justify-center gap-2 px-4 py-2 rounded-xl border text-xs sm:text-sm font-medium transition-colors ${
              subTab === 'hadith'
                ? 'bg-emerald-700 border-emerald-700 text-white'
                : 'bg-stone-50 dark:bg-[#0F1815] border-stone-200 dark:border-emerald-900/70 text-stone-700 dark:text-stone-200'
            }`}
          >
            <BookOpen className="w-4 h-4" />
            <span>বাছাইকৃত হাদিস ({toBengaliDigits(HADITH_COLLECTION.length)})</span>
          </button>
        </div>
      </section>

      {subTab === 'quiz' ? (
        <div className="space-y-4">
          {/* Category & Round Mode Filter Bar */}
          <div className="rounded-2xl border border-stone-200/90 dark:border-emerald-950/70 bg-white dark:bg-[#121C19] p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs font-medium text-stone-600 dark:text-stone-300">
                বিষয় অনুযায়ী কুইজ বেছে নিন:
              </p>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => startNewRound(quizCategory, 'quick10')}
                  className={`min-h-[34px] inline-flex items-center gap-1 px-3 rounded-lg border text-xs font-medium transition-colors ${
                    roundMode === 'quick10'
                      ? 'bg-emerald-700 border-emerald-700 text-white'
                      : 'bg-stone-50 dark:bg-[#0F1815] border-stone-200 dark:border-emerald-900/70 text-stone-700 dark:text-stone-300'
                  }`}
                >
                  <Shuffle className="w-3 h-3" />
                  <span>১০টি র‍্যান্ডম</span>
                </button>
                <button
                  type="button"
                  onClick={() => startNewRound(quizCategory, 'full')}
                  className={`min-h-[34px] px-3 rounded-lg border text-xs font-medium transition-colors ${
                    roundMode === 'full'
                      ? 'bg-emerald-700 border-emerald-700 text-white'
                      : 'bg-stone-50 dark:bg-[#0F1815] border-stone-200 dark:border-emerald-900/70 text-stone-700 dark:text-stone-300'
                  }`}
                >
                  সব প্রশ্ন
                </button>
              </div>
            </div>

            <div className="flex flex-wrap gap-2">
              {(['সকল বিষয়', ...QUIZ_CATEGORIES] as QuizCategoryFilter[]).map((cat) => {
                const count =
                  cat === 'সকল বিষয়'
                    ? ISLAMIC_QUIZ_QUESTIONS.length
                    : ISLAMIC_QUIZ_QUESTIONS.filter((q) => q.category === cat).length;
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => startNewRound(cat, roundMode)}
                    className={`min-h-[36px] px-3 py-1.5 rounded-xl border text-xs font-medium transition-colors tabular-nums ${
                      quizCategory === cat
                        ? 'bg-emerald-700 border-emerald-700 text-white'
                        : 'bg-stone-50 dark:bg-[#0F1815] border-stone-200 dark:border-emerald-900/70 text-stone-700 dark:text-stone-300 hover:border-emerald-600/50'
                    }`}
                  >
                    {cat} ({toBengaliDigits(count)})
                  </button>
                );
              })}
            </div>
          </div>

          <section className="rounded-2xl border border-stone-200/90 dark:border-emerald-950/70 bg-white dark:bg-[#121C19] p-5 sm:p-6 space-y-5">
            {finished ? (
              <div className="text-center py-6 space-y-4 max-w-md mx-auto">
                <div className="w-14 h-14 rounded-2xl bg-emerald-50 dark:bg-emerald-950/70 text-emerald-700 dark:text-emerald-300 flex items-center justify-center mx-auto">
                  <Award className="w-7 h-7" />
                </div>
                <div className="space-y-1">
                  <p className="text-xs font-medium text-emerald-700 dark:text-emerald-400">
                    {quizCategory} · কুইজ সম্পন্ন হয়েছে
                  </p>
                  <h2 className="text-2xl font-bold text-stone-900 dark:text-stone-50 tabular-nums">
                    স্কোর: {toBengaliDigits(score)} / {toBengaliDigits(deck.length)} ({toBengaliDigits(roundAccuracyPct)}%)
                  </h2>
                  <p className="text-xs sm:text-sm text-stone-600 dark:text-stone-300">
                    {roundAccuracyPct >= 80
                      ? 'মাশাআল্লাহ! আপনার ইসলামিক জ্ঞান চমৎকার।'
                      : roundAccuracyPct >= 50
                        ? 'জাযাকাল্লাহু খাইরান! নিয়মিত চর্চা অব্যাহত রাখুন।'
                        : 'আরও পড়ুন ও জানতে থাকুন, ইনশাআল্লাহ পরের রাউন্ডে আরও ভালো করবেন।'}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => startNewRound(quizCategory, roundMode)}
                  className="min-h-[44px] inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-sm font-semibold transition-colors"
                >
                  <RefreshCw className="w-4 h-4" />
                  <span>নতুন সেট খেলুন</span>
                </button>
              </div>
            ) : (
              currentQuestion && (
                <>
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-stone-500 dark:text-stone-400 tabular-nums">
                    <span>
                      {currentQuestion.category} · প্রশ্ন {toBengaliDigits(currentIdx + 1)} /{' '}
                      {toBengaliDigits(deck.length)}
                    </span>
                    <div className="flex items-center gap-3">
                      <span>স্কোর: {toBengaliDigits(score)}</span>
                      {streak > 0 && (
                        <span className="inline-flex items-center gap-1 text-amber-700 dark:text-amber-300 font-semibold">
                          <Flame className="w-3.5 h-3.5" />
                          ধারা {toBengaliDigits(streak)}
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="h-2 w-full rounded-full bg-stone-100 dark:bg-emerald-950 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-emerald-600 dark:bg-emerald-400 transition-all duration-300"
                      style={{
                        width: `${Math.round(((currentIdx + 1) / deck.length) * 100)}%`,
                      }}
                    />
                  </div>

                  <h2 className="text-base sm:text-lg font-bold text-stone-900 dark:text-stone-100 leading-relaxed">
                    {currentQuestion.question}
                  </h2>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {currentQuestion.options.map((opt, idx) => {
                      const answered = selectedIdx !== null;
                      const isCorrect = idx === currentQuestion.correctIndex;
                      const isSelected = idx === selectedIdx;

                      let btnClass =
                        'bg-stone-50 dark:bg-[#0F1815] border-stone-200 dark:border-emerald-900/70 text-stone-800 dark:text-stone-200 hover:border-emerald-600/60';
                      if (answered) {
                        if (isCorrect) {
                          btnClass =
                            'bg-emerald-50 dark:bg-emerald-950/70 border-emerald-600 text-emerald-900 dark:text-emerald-100 font-semibold';
                        } else if (isSelected) {
                          btnClass =
                            'bg-rose-50 dark:bg-rose-950/50 border-rose-500 text-rose-900 dark:text-rose-200';
                        } else {
                          btnClass =
                            'bg-stone-50/50 dark:bg-[#0F1815]/50 border-stone-200/60 dark:border-emerald-950/40 text-stone-400';
                        }
                      }

                      return (
                        <button
                          key={opt}
                          type="button"
                          disabled={answered}
                          onClick={() => handleSelectOption(idx)}
                          className={`min-h-[48px] px-4 py-3 rounded-xl border text-left text-xs sm:text-sm transition-colors ${btnClass}`}
                        >
                          {toBengaliDigits(idx + 1)}. {opt}
                        </button>
                      );
                    })}
                  </div>

                  {selectedIdx !== null && (
                    <div className="rounded-xl bg-emerald-50/70 dark:bg-[#0E1A16] border border-emerald-200/70 dark:border-emerald-900/60 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div className="space-y-1">
                        <p className="text-xs font-semibold text-emerald-800 dark:text-emerald-300">
                          {selectedIdx === currentQuestion.correctIndex ? 'সঠিক উত্তর!' : 'ব্যাখ্যা'}
                        </p>
                        <p className="text-xs sm:text-sm text-stone-700 dark:text-stone-200 leading-relaxed">
                          {currentQuestion.explanation}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={handleNextQuestion}
                        className="min-h-[44px] px-5 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs sm:text-sm font-semibold whitespace-nowrap shrink-0 transition-colors"
                      >
                        {currentIdx + 1 < deck.length ? 'পরবর্তী প্রশ্ন' : 'ফলাফল দেখুন'}
                      </button>
                    </div>
                  )}
                </>
              )
            )}
          </section>
        </div>
      ) : (
        <div className="space-y-4">
          {/* Hadith Search & Category Strip */}
          <div className="rounded-2xl border border-stone-200/90 dark:border-emerald-950/70 bg-white dark:bg-[#121C19] p-4 space-y-3">
            <div className="relative">
              <Search className="w-4 h-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={hadithQuery}
                onChange={(e) => setHadithQuery(e.target.value)}
                placeholder="হাদিস বা গ্রন্থের নাম দিয়ে খুঁজুন..."
                className="w-full min-h-[44px] pl-10 pr-4 rounded-xl border border-stone-200 dark:border-emerald-900/70 bg-stone-50 dark:bg-[#0F1815] text-sm text-stone-900 dark:text-stone-100 placeholder:text-stone-400 focus:outline-none focus:border-emerald-600"
              />
            </div>

            <div className="flex flex-wrap gap-2">
              {categories.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setHadithCategory(cat)}
                  className={`min-h-[36px] px-3 py-1.5 rounded-xl border text-xs font-medium transition-colors ${
                    hadithCategory === cat
                      ? 'bg-emerald-700 border-emerald-700 text-white'
                      : 'bg-stone-50 dark:bg-[#0F1815] border-stone-200 dark:border-emerald-900/70 text-stone-600 dark:text-stone-300'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
          </div>

          {/* Hadith Cards */}
          <div className="space-y-3.5">
            {filteredHadiths.map((h) => (
              <article
                key={h.id}
                className="rounded-2xl border border-stone-200/90 dark:border-emerald-950/70 bg-white dark:bg-[#121C19] p-5 space-y-3"
              >
                <div className="flex items-center justify-between gap-2 text-xs text-stone-500 dark:text-stone-400">
                  <span className="font-medium text-emerald-700 dark:text-emerald-400">
                    {h.category} · {h.reference}
                  </span>
                  <button
                    type="button"
                    onClick={() => void handleCopyHadith(h)}
                    className="min-h-[34px] inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border border-stone-200 dark:border-emerald-900/70 text-xs text-stone-600 dark:text-stone-300 hover:bg-stone-100 dark:hover:bg-emerald-950/50 transition-colors"
                  >
                    {copiedId === h.id ? (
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
                </div>

                <p className="font-arabic text-xl sm:text-2xl text-right text-emerald-900 dark:text-emerald-200 leading-loose">
                  {h.arabic}
                </p>

                <p className="text-sm sm:text-base text-stone-800 dark:text-stone-200 leading-relaxed">
                  “{h.bangla}”
                </p>
              </article>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
