import React, {useMemo, useState} from 'react';
import {Award, BookOpen, Check, Copy, HelpCircle, RefreshCw, Search} from 'lucide-react';
import {toBengaliDigits} from '../utils/bengali';

interface QuizQuestion {
  id: number;
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

interface HadithCollectionItem {
  id: string;
  category: string;
  arabic: string;
  bangla: string;
  reference: string;
}

const QUIZ_QUESTIONS: QuizQuestion[] = [
  {
    id: 1,
    question: 'পবিত্র কুরআনের কোন সূরায় “বিসমিল্লাহির রাহমানির রাহীম” নেই?',
    options: ['সূরা আল-আনফাল', 'সূরা আত-তাওবাহ', 'সূরা আল-মুমতাহিনা', 'সূরা আল-ফীল'],
    correctIndex: 1,
    explanation: 'সূরা আত-তাওবাহ (সূরা নং ৯) এর শুরুতে বিসমিল্লাহ নেই। আর সূরা নামলের ৩০ নম্বর আয়াতে ২য় বার বিসমিল্লাহ রয়েছে।',
  },
  {
    id: 2,
    question: 'ইসলামের সর্বপ্রথম মুয়াজ্জিন কে ছিলেন?',
    options: ['হযরত আবু বকর (রা.)', 'হযরত বেলাল (রা.)', 'হযরত যায়েদ (রা.)', 'হযরত সালমান ফারসি (রা.)'],
    correctIndex: 1,
    explanation: 'মদিনায় মসজিদে নববীতে রাসূলুল্লাহ (সা.)-এর নির্দেশে হযরত বেলাল ইবনে রাবাহ (রা.) সর্বপ্রথম আজান দিয়েছিলেন।',
  },
  {
    id: 3,
    question: 'পবিত্র কুরআনের সবচেয়ে ছোট সূরা কোনটি?',
    options: ['সূরা ইখলাস', 'সূরা নাস', 'সূরা কাউসার', 'সূরা আসর'],
    correctIndex: 2,
    explanation: 'সূরা আল-কাউসার মাত্র ৩টি আয়াত বিশিষ্ট কুরআনের ক্ষুদ্রতম সূরা।',
  },
  {
    id: 4,
    question: 'কত হিজরিতে পবিত্র রমজানের রোজা ফরজ হয়?',
    options: ['১ম হিজরি', '২য় হিজরি', '৪র্থ হিজরি', '৫ম হিজরি'],
    correctIndex: 1,
    explanation: 'হিজরতের দ্বিতীয় বর্ষে শাবান মাসে রমজান মাসের রোজা ফরজ করা হয়।',
  },
  {
    id: 5,
    question: '“খাতামুন নাবিয়্যীন” শব্দের অর্থ কী?',
    options: ['প্রথম নবী', 'নবীদের শিক্ষক', 'সর্বশেষ নবী', 'শ্রেষ্ঠ বাদশাহ'],
    correctIndex: 2,
    explanation: 'সূরা আহযাবের ৪০ নম্বর আয়াতে রাসূলুল্লাহ (সা.)-কে খাতামুন নাবিয়্যীন বা সর্বশেষ নবী বলা হয়েছে।',
  },
  {
    id: 6,
    question: 'যাকাত ফরজ হওয়ার জন্য রূপার নিসাব পরিমাণ কত তোলা/ভরি?',
    options: ['সাড়ে ৭ ভরি', 'সাড়ে ৫২ তোলা', '২৫ তোলা', '৪০ তোলা'],
    correctIndex: 1,
    explanation: 'স্বর্ণের নিসাব সাড়ে ৭ ভরি (৮৭.৪৮ গ্রাম) এবং রূপার নিসাব সাড়ে ৫২ তোলা (৬১২.৩৬ গ্রাম)।',
  },
  {
    id: 7,
    question: 'কোন সূরাকে “কুরআনের হৃদয়” (ক্বলবুল কুরআন) বলা হয়?',
    options: ['সূরা আর-রাহমান', 'সূরা মুলক', 'সূরা ইয়াসীন', 'সূরা কাহফ'],
    correctIndex: 2,
    explanation: 'হাদীসে সূরা ইয়াসীনকে কুরআনের হৃদয় হিসেবে বর্ণনা করা হয়েছে।',
  },
  {
    id: 8,
    question: 'মিরাজের রাতে রাসূলুল্লাহ (সা.) প্রথম পর্যায়ে কয় ওয়াক্ত নামাজের আদেশ পেয়েছিলেন?',
    options: ['৫ ওয়াক্ত', '১০ ওয়াক্ত', '২৫ ওয়াক্ত', '৫০ ওয়াক্ত'],
    correctIndex: 3,
    explanation: 'প্রথমে ৫০ ওয়াক্ত নামাজ ফরজ করা হয়েছিল, পরে তা কমিয়ে ৫ ওয়াক্ত করা হয় তবে সওয়াব ৫০ ওয়াক্তের সমান রাখা হয়।',
  },
  {
    id: 9,
    question: '“আসমাউল হুসনা” বলতে কী বোঝায়?',
    options: ['ফেরেশতাদের নাম', 'আল্লাহর সুন্দরতম গুণবাচক নামসমূহ', 'জান্নাতের দরজা', 'নবীগণের উপাধি'],
    correctIndex: 1,
    explanation: 'আসমাউল হুসনা অর্থ আল্লাহ তাআলার ৯৯টি উত্তম ও সুন্দরতম গুণবাচক নাম।',
  },
  {
    id: 10,
    question: 'কিবলা পরিবর্তন করে বায়তুল মুকাদ্দাস থেকে কাবা শরীফের দিকে ফেরার আদেশ কোন মাসে নাজিল হয়?',
    options: ['মহররম', 'শাবান', 'রমজান', 'জিলহজ'],
    correctIndex: 1,
    explanation: '২য় হিজরির শাবান মাসে যোহর বা আসর নামাজরত অবস্থায় কিবলা পরিবর্তনের ওহী নাজিল হয়।',
  },
  {
    id: 11,
    question: 'বদরের যুদ্ধ কত হিজরিতে সংঘটিত হয়েছিল?',
    options: ['১ম হিজরি', '২য় হিজরি', '৩য় হিজরি', '৮ম হিজরি'],
    correctIndex: 1,
    explanation: '২য় হিজরির ১৭ রমজান ঐতিহাসিক বদর যুদ্ধ সংঘটিত হয়, যেখানে ৩১৩ জন সাহাবী অংশ নেন।',
  },
  {
    id: 12,
    question: 'হজের সবচেয়ে গুরুত্বপূর্ণ ফরজ রুকন কোনটি, যা ছাড়া হজ আদায় হয় না?',
    options: ['সাফা-মারওয়া সাঈ', 'আরাফাতের ময়দানে অবস্থান', 'মিনা গমন', 'কঙ্কর নিক্ষেপ'],
    correctIndex: 1,
    explanation: 'রাসূলুল্লাহ (সা.) বলেছেন: “আল-হাজ্জু আরাফাহ” অর্থাৎ ৯ জিলহজ আরাফাতের ময়দানে অবস্থান করাই হজের মূল রুকন।',
  },
];

const HADITH_COLLECTION: HadithCollectionItem[] = [
  {
    id: 'h1',
    category: 'নিয়ত ও ঈমান',
    arabic: 'إِنَّمَا الأَعْمَالُ بِالنِّيَّاتِ، وَإِنَّمَا لِكُلِّ امْرِئٍ مَا نَوَى',
    bangla: 'সকল কাজের ফলাফল নিয়তের ওপর নির্ভরশীল। আর প্রত্যেক ব্যক্তি তাই পাবে, যা সে নিয়ত করবে।',
    reference: 'সহীহ বুখারী: ১ · সহীহ মুসলিম: ১৯০৭',
  },
  {
    id: 'h2',
    category: 'চরিত্র ও আচরণ',
    arabic: 'الْمُسْلِمُ مَنْ سَلِمَ الْمُسْلِمُونَ مِنْ لِسَانِهِ وَيَدِهِ',
    bangla: 'প্রকৃত মুসলিম সেই ব্যক্তি, যার জিহ্বা ও হাত থেকে অন্য মুসলিমরা নিরাপদ থাকে।',
    reference: 'সহীহ বুখারী: ১০',
  },
  {
    id: 'h3',
    category: 'কুরআন ও ইলম',
    arabic: 'خَيْرُكُمْ مَنْ تَعَلَّمَ الْقُرْآنَ وَعَلَّمَهُ',
    bangla: 'তোমাদের মধ্যে সর্বোত্তম সেই ব্যক্তি, যে নিজে কুরআন শিক্ষা করে এবং অপরকে শিক্ষা দেয়।',
    reference: 'সহীহ বুখারী: ৫০২৭',
  },
  {
    id: 'h4',
    category: 'দোয়া ও জিকির',
    arabic: 'كَلِمَتَانِ خَفِيفَتَانِ عَلَى اللِّسَانِ، ثَقِيلَتَانِ فِي الْمِيزَانِ، حَبِيبَتَانِ إِلَى الرَّحْمَنِ: سُبْحَانَ اللَّهِ وَبِحَمْدِهِ، سُبْحَانَ اللَّهِ الْعَظِيمِ',
    bangla: 'দুটি বাক্য উচ্চারণে খুবই সহজ, আমলনামায় অত্যন্ত ভারী এবং আল্লাহর নিকট অতীব প্রিয়: সুবহানাল্লাহি ওয়া বিহামদিহি, সুবহানাল্লাহিল আযীম।',
    reference: 'সহীহ বুখারী: ৬৪০৬',
  },
  {
    id: 'h5',
    category: 'দয়া ও সহানুভূতি',
    arabic: 'مَنْ لَا يَرْحَمِ النَّاسَ لَا يَرْحَمْهُ اللَّهُ',
    bangla: 'যে ব্যক্তি মানুষের প্রতি দয়া করে না, আল্লাহও তার প্রতি দয়া করেন না।',
    reference: 'সহীহ বুখারী: ৭৩৭৬ · সহীহ মুসলিম: ২৩১৯',
  },
  {
    id: 'h6',
    category: 'পিতামাতা ও পরিবার',
    arabic: 'خَيْرُكُمْ خَيْرُكُمْ لِأَهْلِهِ، وَأَنَا خَيْرُكُمْ لِأَهْلِي',
    bangla: 'তোমাদের মধ্যে সেই ব্যক্তিই সর্বোত্তম, যে তার পরিবারের কাছে উত্তম। আর আমি তোমাদের মধ্যে আমার পরিবারের কাছে সর্বোত্তম।',
    reference: 'জামে তিরমিযী: ৩৮৯৫',
  },
  {
    id: 'h7',
    category: 'সদকা ও দান',
    arabic: 'مَا نَقَصَتْ صَدَقَةٌ مِنْ مَالٍ',
    bangla: 'সদকা (দান) করলে কখনো সম্পদ কমে না (বরং আল্লাহ তাতে বরকত বাড়িয়ে দেন)।',
    reference: 'সহীহ মুসলিম: ২৫৮৮',
  },
  {
    id: 'h8',
    category: 'নামাজ ও পবিত্রতা',
    arabic: 'الطُّهُورُ شَطْرُ الْإِيمَانِ',
    bangla: 'পবিত্রতা হলো ঈমানের অর্ধেক।',
    reference: 'সহীহ মুসলিম: ২২৩',
  },
];

const HIGH_SCORE_KEY = 'noor_quiz_highscore_v1';

export const QuizAndHadithView: React.FC = () => {
  const [subTab, setSubTab] = useState<'quiz' | 'hadith'>('quiz');

  // Quiz state
  const [currentIdx, setCurrentIdx] = useState(0);
  const [selectedIdx, setSelectedIdx] = useState<number | null>(null);
  const [score, setScore] = useState(0);
  const [finished, setFinished] = useState(false);
  const [highScore, setHighScore] = useState<number>(() => {
    try {
      const saved = Number(localStorage.getItem(HIGH_SCORE_KEY) || 0);
      return Number.isFinite(saved) ? saved : 0;
    } catch {
      return 0;
    }
  });

  // Hadith filter state
  const [hadithCategory, setHadithCategory] = useState<string>('সকল');
  const [hadithQuery, setHadithQuery] = useState('');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const currentQuestion = QUIZ_QUESTIONS[currentIdx];

  const handleSelectOption = (optIdx: number) => {
    if (selectedIdx !== null) return;
    setSelectedIdx(optIdx);
    if (optIdx === currentQuestion.correctIndex) {
      setScore((prev) => prev + 1);
    }
  };

  const handleNextQuestion = () => {
    if (currentIdx + 1 < QUIZ_QUESTIONS.length) {
      setCurrentIdx((i) => i + 1);
      setSelectedIdx(null);
    } else {
      setFinished(true);
      if (score > highScore) {
        setHighScore(score);
        try {
          localStorage.setItem(HIGH_SCORE_KEY, String(score));
        } catch {
          // ignore
        }
      }
    }
  };

  const handleRestartQuiz = () => {
    setCurrentIdx(0);
    setSelectedIdx(null);
    setScore(0);
    setFinished(false);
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

  return (
    <div className="space-y-6">
      {/* Header & Tabs */}
      <section className="rounded-2xl border border-stone-200/90 dark:border-emerald-950/70 bg-white dark:bg-[#121C19] p-5 sm:p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <p className="text-xs font-medium text-emerald-700 dark:text-emerald-400">
              দ্বীনি জ্ঞান চর্চা ও সহীহ সুন্নাহ
            </p>
            <h1 className="text-xl sm:text-2xl font-bold text-stone-900 dark:text-stone-50 mt-0.5">
              ইসলামিক কুইজ ও হাদিস সংকলন
            </h1>
          </div>

          <div className="text-xs text-stone-600 dark:text-stone-300 tabular-nums">
            সর্বোচ্চ কুইজ স্কোর: <span className="font-bold text-emerald-700 dark:text-emerald-400">{toBengaliDigits(highScore)}/{toBengaliDigits(QUIZ_QUESTIONS.length)}</span>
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
            <span>ইসলামিক কুইজ</span>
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
        <section className="rounded-2xl border border-stone-200/90 dark:border-emerald-950/70 bg-white dark:bg-[#121C19] p-5 sm:p-6 space-y-5">
          {finished ? (
            <div className="text-center py-6 space-y-4 max-w-md mx-auto">
              <div className="w-14 h-14 rounded-2xl bg-emerald-50 dark:bg-emerald-950/70 text-emerald-700 dark:text-emerald-300 flex items-center justify-center mx-auto">
                <Award className="w-7 h-7" />
              </div>
              <div className="space-y-1">
                <p className="text-xs font-medium text-emerald-700 dark:text-emerald-400">
                  কুইজ সম্পন্ন হয়েছে
                </p>
                <h2 className="text-2xl font-bold text-stone-900 dark:text-stone-50 tabular-nums">
                  আপনার স্কোর: {toBengaliDigits(score)} / {toBengaliDigits(QUIZ_QUESTIONS.length)}
                </h2>
                <p className="text-xs sm:text-sm text-stone-600 dark:text-stone-300">
                  {score >= 10
                    ? 'মাশাআল্লাহ! আপনার ইসলামিক জ্ঞান চমৎকার।'
                    : score >= 6
                      ? 'জাযাকাল্লাহু খাইরান! চর্চা অব্যাহত রাখুন।'
                      : 'আরও পড়ুন ও জানতে থাকুন, ইনশাআল্লাহ আরও ভালো করবেন।'}
                </p>
              </div>
              <button
                type="button"
                onClick={handleRestartQuiz}
                className="min-h-[44px] inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-sm font-semibold transition-colors"
              >
                <RefreshCw className="w-4 h-4" />
                <span>পুনরায় শুরু করুন</span>
              </button>
            </div>
          ) : (
            <>
              <div className="flex items-center justify-between text-xs text-stone-500 dark:text-stone-400 tabular-nums">
                <span>
                  প্রশ্ন {toBengaliDigits(currentIdx + 1)} / {toBengaliDigits(QUIZ_QUESTIONS.length)}
                </span>
                <span>বর্তমান স্কোর: {toBengaliDigits(score)}</span>
              </div>

              <div className="h-2 w-full rounded-full bg-stone-100 dark:bg-emerald-950 overflow-hidden">
                <div
                  className="h-full rounded-full bg-emerald-600 dark:bg-emerald-400 transition-all duration-300"
                  style={{
                    width: `${Math.round(((currentIdx + 1) / QUIZ_QUESTIONS.length) * 100)}%`,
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
                    {currentIdx + 1 < QUIZ_QUESTIONS.length ? 'পরবর্তী প্রশ্ন' : 'ফলাফল দেখুন'}
                  </button>
                </div>
              )}
            </>
          )}
        </section>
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
