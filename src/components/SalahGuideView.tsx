import React, {useEffect, useMemo, useRef, useState} from 'react';
import {
  BookOpenCheck,
  Check,
  CheckCircle2,
  Circle,
  Copy,
  Droplets,
  HeartHandshake,
  ListChecks,
  Search,
  Sparkles,
  Volume2,
  Square,
  X,
} from 'lucide-react';
import {toBengaliDigits} from '../utils/bengali';
import {
  SALAH_DUAS,
  SALAH_DUA_PHASES,
  SalahDuaItem,
  SalahDuaPhase,
} from '../data/salahDuasData';
import {
  buildArabicTtsUrl,
  hasNativeTtsSupport,
  peekArabicQaidaAudioSync,
  prefetchArabicQaidaAudio,
  prefetchNativeTts,
  speakNativeTts,
  speakWebArabicText,
  splitArabicTtsChunks,
  stopNativeTts,
  stopWebBengaliSpeech,
} from '../utils/quranAudioBridge';

type GuideSection = 'wudu' | 'ghusl' | 'salah' | 'janazah';
type SalahSubTab = 'duas' | 'rules';

const SALAH_MEMORIZED_KEY = 'noor_salah_duas_memorized_v1';

function loadMemorizedIds(): string[] {
  try {
    const raw = localStorage.getItem(SALAH_MEMORIZED_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((x) => typeof x === 'string') : [];
  } catch {
    return [];
  }
}

function saveMemorizedIds(ids: string[]): void {
  try {
    localStorage.setItem(SALAH_MEMORIZED_KEY, JSON.stringify(ids));
  } catch {
    // ignore storage errors
  }
}

const WUDU_STEPS: {step: number; title: string; detail: string}[] = [
  {
    step: 1,
    title: 'নিয়ত ও বিসমিল্লাহ পাঠ',
    detail: 'মনে মনে পবিত্রতা অর্জনের নিয়ত করে “বিসমিল্লাহির রাহমানির রাহীম” বলে শুরু করা।',
  },
  {
    step: 2,
    title: 'দুই হাতের কবজি পর্যন্ত ধৌত করা',
    detail: 'আঙ্গুলের ফাঁক খিলালসহ উভয় হাত কবজি পর্যন্ত ৩ বার ভালোভাবে ধোয়া।',
  },
  {
    step: 3,
    title: 'কুলি ও নাকে পানি দেওয়া',
    detail: 'ডান হাতে পানি নিয়ে ৩ বার কুলি করা (রোজা না থাকলে গড়গড়া) এবং ডান হাতে নাকে পানি দিয়ে বাম হাতের কনিষ্ঠা আঙ্গুল দিয়ে নাক পরিষ্কার করা।',
  },
  {
    step: 4,
    title: 'সমস্ত মুখমণ্ডল ধৌত করা (ফরজ)',
    detail: 'কপালের চুলের গোড়া থেকে থুতনির নিচ পর্যন্ত এবং এক কানের লতি থেকে অপর কানের লতি পর্যন্ত ৩ বার ধোয়া।',
  },
  {
    step: 5,
    title: 'কনুইসহ দুই হাত ধোয়া (ফরজ)',
    detail: 'প্রথমে ডান হাত ও পরে বাম হাত আঙ্গুলের ডগা থেকে কনুইসহ ৩ বার ভালোভাবে ধোয়া।',
  },
  {
    step: 6,
    title: 'মাথা, কান ও ঘাড় মাসেহ করা',
    detail: 'ভেজা হাত দিয়ে পুরো মাথা একবার মাসেহ করা (১/৪ অংশ মাসেহ করা ফরজ), তারপর শাহাদাত আঙ্গুলি কানের ভেতরে ও বুড়ো আঙ্গুলি কানের পেছনে ঘোরানো।',
  },
  {
    step: 7,
    title: 'টাখনুসহ দুই পা ধোয়া (ফরজ)',
    detail: 'প্রথমে ডান পা ও পরে বাম পা আঙ্গুল খিলালসহ টাখনু পর্যন্ত ৩ বার ধোয়া।',
  },
];

const SALAH_STEPS: {
  title: string;
  detail: string;
  arabic?: string;
  bn?: string;
  phase?: SalahDuaPhase;
}[] = [
  {
    title: '১. কিবলামুখী হয়ে দাঁড়ানো ও নিয়ত করা',
    detail: 'পবিত্র জায়গায় জায়নামাজ বিছিয়ে কাবা শরীফের দিকে মুখ করে দাঁড়িয়ে মনের মধ্যে নির্দিষ্ট নামাজের নিয়ত করা।',
    phase: 'শুরু ও কিয়াম',
  },
  {
    title: '২. তাকবীরে তাহরীমা ও হাত বাঁধা',
    detail: 'দুই হাত কান বরাবর (নারীরা কাঁধ বরাবর) তুলে “আল্লাহু আকবার” বলে নাভির নিচে (বা বুকে) ডান হাত বাম হাতের ওপর রাখা।',
    phase: 'শুরু ও কিয়াম',
  },
  {
    title: '৩. ছানা, আউযুবিল্লাহ ও বিসমিল্লাহ',
    arabic: 'سُبْحَانَكَ اللَّهُمَّ وَبِحَمْدِكَ وَتَبَارَكَ اسْمُكَ وَتَعَالَى جَدُّكَ وَلَا إِلَهَ غَيْرُكَ',
    bn: 'সুবহানাকাল্লাহুম্মা ওয়া বিহামদিকা ওয়া তাবারাকাসমুকা ওয়া তাআলা জাদ্দুকা ওয়া লা ইলাহা গাইরুক।',
    detail: 'প্রথম রাকাতে ছানা পড়ে আউযুবিল্লাহ ও বিসমিল্লাহ পড়তে হবে।',
    phase: 'শুরু ও কিয়াম',
  },
  {
    title: '৪. সূরা ফাতিহা ও অন্য সূরা মেলানো (কিরাত)',
    detail: 'সূরা ফাতিহা পড়ে “আমীন” বলা এবং প্রথম দুই রাকাতে (সুন্নাত/নফলে সব রাকাতে) কুরআন থেকে কমপক্ষে ছোট ৩ আয়াত বা বড় ১ আয়াত পড়া।',
    phase: 'শুরু ও কিয়াম',
  },
  {
    title: '৫. রুকু ও রুকু থেকে সোজা হয়ে দাঁড়ানো (কওমা)',
    arabic: 'سُبْحَانَ رَبِّيَ الْعَظِيمِ · سَمِعَ اللَّهُ لِمَنْ حَمِدَهُ · رَبَّنَا وَلَكَ الْحَمْدُ',
    bn: 'সুবহানা রাব্বিয়াল আযীম (৩ বার) · সামিআল্লাহু লিমান হামিদাহ · রাব্বানা ওয়া লাকাল হামদ।',
    detail: 'পিঠ সোজা রেখে দুই হাত দিয়ে হাঁটু চেপে রুকু করা, এরপর পুরোপুরি সোজা হয়ে দাঁড়ানো।',
    phase: 'রুকু ও সিজদা',
  },
  {
    title: '৬. দুই সিজদা ও মাঝের বৈঠক (জালসা)',
    arabic: 'سُبْحَانَ رَبِّيَ الْأَعْلَى',
    bn: 'সুবহানা রাব্বিয়াল আ’লা (কমপক্ষে ৩ বার)।',
    detail: 'নাক, কপাল, দুই হাতের তালু, দুই হাঁটু ও পায়ের আঙ্গুল মাটিতে স্থির রেখে সিজদা করা। দুই সিজদার মাঝখানে সোজা হয়ে বসে “রাব্বিগফিরলী” পড়া।',
    phase: 'রুকু ও সিজদা',
  },
  {
    title: '৭. তাশাহহুদ (আত্তাহিয়্যাতু), দরূদ ও দোয়া মাসূরা',
    detail: '২ রাকাতের বৈঠকে শুধু আত্তাহিয়্যাতু পড়ে ৩য় রাকাতের জন্য দাঁড়ানো। শেষ বৈঠকে আত্তাহিয়্যাতু, দরূদ শরীফ ও দোয়া মাসূরা পড়ে প্রথমে ডানে ও পরে বামে “আসসালামু আলাইকুম ওয়া রাহমাতুল্লাহ” বলে সালাম ফেরানো।',
    phase: 'বৈঠক ও সালাম',
  },
];

export const SalahGuideView: React.FC = () => {
  const [section, setSection] = useState<GuideSection>('wudu');
  const [salahSubTab, setSalahSubTab] = useState<SalahSubTab>('duas');
  const [duaPhase, setDuaPhase] = useState<'সবগুলো' | SalahDuaPhase>('সবগুলো');
  const [duaSearch, setDuaSearch] = useState('');
  const [onlyUnmemorized, setOnlyUnmemorized] = useState(false);
  const [memorizedIds, setMemorizedIds] = useState<string[]>(() => loadMemorizedIds());
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [playingId, setPlayingId] = useState<string | null>(null);
  const [audioError, setAudioError] = useState<{id: string; message: string} | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const chunksRef = useRef<string[]>([]);
  const activeItemIdRef = useRef<string | null>(null);
  const playSeqRef = useRef(0);

  const getOrCreateAudio = (): HTMLAudioElement => {
    if (!audioRef.current) {
      audioRef.current = new Audio();
    }
    return audioRef.current;
  };

  const stopAudioPlayback = () => {
    playSeqRef.current += 1;
    chunksRef.current = [];
    activeItemIdRef.current = null;
    if (audioRef.current) {
      audioRef.current.onended = null;
      audioRef.current.onerror = null;
      try {
        audioRef.current.pause();
        audioRef.current.removeAttribute('src');
      } catch {
        // ignore audio reset error
      }
    }
    stopNativeTts();
    stopWebBengaliSpeech();
    setPlayingId(null);
  };

  useEffect(() => {
    return () => {
      playSeqRef.current += 1;
      if (audioRef.current) {
        audioRef.current.onended = null;
        audioRef.current.onerror = null;
        try {
          audioRef.current.pause();
          audioRef.current.removeAttribute('src');
        } catch {
          // ignore
        }
        audioRef.current = null;
      }
      stopNativeTts();
      stopWebBengaliSpeech();
    };
  }, []);

  const toggleMemorized = (id: string) => {
    setMemorizedIds((prev) => {
      const next = prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id];
      saveMemorizedIds(next);
      return next;
    });
  };

  const handleCopyDua = async (item: SalahDuaItem) => {
    const text = `${toBengaliDigits(item.order)}. ${item.titleBn}\nকখন পড়বেন: ${item.timingBn}\n${item.arabic}\nউচ্চারণ: ${item.pronunciationBn}\nঅর্থ: ${item.meaningBn}\nসূত্র: ${item.reference}`;
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(item.id);
      window.setTimeout(() => {
        setCopiedId((cur) => (cur === item.id ? null : cur));
      }, 1800);
    } catch {
      // Clipboard permission unavailable
    }
  };

  const fallbackSpeakChunks = async (startIdx: number, seq: number, itemId: string) => {
    const chunks = chunksRef.current;
    for (let i = startIdx; i < chunks.length; i++) {
      if (playSeqRef.current !== seq) return;
      const ok = await speakWebArabicText(chunks[i], 0.85);
      if (playSeqRef.current !== seq) return;
      if (!ok) {
        setAudioError({
          id: itemId,
          message:
            'আরবি অডিও চালু করা যায়নি; অনুগ্রহ করে ইন্টারনেট সংযোগ বা ডিভাইসের ভয়েস পরীক্ষা করুন।',
        });
        setPlayingId(null);
        return;
      }
    }
    if (playSeqRef.current === seq) {
      setPlayingId(null);
    }
  };

  const playArabicChunkAt = (idx: number, seq: number, itemId: string) => {
    if (playSeqRef.current !== seq) return;
    const chunks = chunksRef.current;
    if (idx >= chunks.length) {
      setPlayingId(null);
      return;
    }

    const chunk = chunks[idx];
    const cachedSrc = peekArabicQaidaAudioSync(chunk);
    const src = cachedSrc || buildArabicTtsUrl(chunk);

    for (let k = idx + 1; k < Math.min(chunks.length, idx + 4); k++) {
      void prefetchArabicQaidaAudio(chunks[k]);
    }

    const audio = getOrCreateAudio();
    audio.onended = () => {
      if (playSeqRef.current === seq) {
        playArabicChunkAt(idx + 1, seq, itemId);
      }
    };
    audio.onerror = () => {
      if (playSeqRef.current === seq) {
        void fallbackSpeakChunks(idx, seq, itemId);
      }
    };

    try {
      audio.pause();
    } catch {
      // ignore
    }
    audio.src = src;
    audio.playbackRate = 0.92;
    const playPromise = audio.play();
    if (playPromise && typeof playPromise.catch === 'function') {
      playPromise.catch((err) => {
        if ((err as DOMException)?.name === 'AbortError') return;
        if (playSeqRef.current === seq) {
          void fallbackSpeakChunks(idx, seq, itemId);
        }
      });
    }
  };

  const handlePlayArabic = (item: SalahDuaItem) => {
    if (playingId === item.id) {
      stopAudioPlayback();
      return;
    }
    stopAudioPlayback();
    setAudioError(null);

    const chunks = splitArabicTtsChunks(item.arabic, 155);
    if (chunks.length === 0) return;

    const seq = ++playSeqRef.current;
    chunksRef.current = chunks;
    activeItemIdRef.current = item.id;
    setPlayingId(item.id);

    if (hasNativeTtsSupport()) {
      void (async () => {
        for (let i = 0; i < chunks.length; i++) {
          if (playSeqRef.current !== seq) return;
          if (i + 1 < chunks.length) {
            prefetchNativeTts(chunks[i + 1], 'ar-SA');
          }
          const ok = await speakNativeTts(chunks[i], 'ar-SA', 0.85);
          if (playSeqRef.current !== seq) return;
          if (!ok) {
            playArabicChunkAt(i, seq, item.id);
            return;
          }
        }
        if (playSeqRef.current === seq) {
          setPlayingId(null);
        }
      })();
      return;
    }

    playArabicChunkAt(0, seq, item.id);
  };

  const phaseCounts = useMemo(() => {
    const counts: Record<string, number> = {'সবগুলো': SALAH_DUAS.length};
    for (const d of SALAH_DUAS) {
      counts[d.phase] = (counts[d.phase] || 0) + 1;
    }
    return counts;
  }, []);

  const filteredSalahDuas = useMemo(() => {
    const q = duaSearch.trim().toLowerCase();
    return SALAH_DUAS.filter((d) => {
      const matchesPhase = duaPhase === 'সবগুলো' || d.phase === duaPhase;
      const matchesMem = !onlyUnmemorized || !memorizedIds.includes(d.id);
      const matchesSearch =
        !q ||
        d.titleBn.toLowerCase().includes(q) ||
        d.timingBn.toLowerCase().includes(q) ||
        d.pronunciationBn.toLowerCase().includes(q) ||
        d.meaningBn.toLowerCase().includes(q) ||
        d.phase.toLowerCase().includes(q) ||
        d.reference.toLowerCase().includes(q) ||
        d.arabic.includes(q);
      return matchesPhase && matchesMem && matchesSearch;
    });
  }, [duaPhase, onlyUnmemorized, memorizedIds, duaSearch]);

  const memorizedCount = useMemo(
    () => SALAH_DUAS.filter((d) => memorizedIds.includes(d.id)).length,
    [memorizedIds]
  );
  const memorizedPct = Math.round((memorizedCount / SALAH_DUAS.length) * 100);

  const tabs: {id: GuideSection; label: string; icon: React.ReactNode}[] = [
    {id: 'wudu', label: 'ওজুর নিয়ম', icon: <Droplets className="w-4 h-4" />},
    {id: 'ghusl', label: 'গোসল ও তায়াম্মুম', icon: <Sparkles className="w-4 h-4" />},
    {id: 'salah', label: 'নামাজ শিক্ষা', icon: <BookOpenCheck className="w-4 h-4" />},
    {id: 'janazah', label: 'জানাযা ও দাফন', icon: <HeartHandshake className="w-4 h-4" />},
  ];

  return (
    <div className="space-y-6">
      {/* Header & Section Tabs */}
      <section className="rounded-2xl border border-stone-200/90 dark:border-emerald-950/70 bg-white dark:bg-[#121C19] p-5 sm:p-6 space-y-4">
        <div>
          <p className="text-xs font-medium text-emerald-700 dark:text-emerald-400">
            পবিত্রতা ও ইবাদতের পূর্ণাঙ্গ নির্দেশিকা
          </p>
          <h1 className="text-xl sm:text-2xl font-bold text-stone-900 dark:text-stone-50 mt-0.5">
            ওজু, গোসল, নামাজ ও জানাযা গাইড
          </h1>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          {tabs.map((t) => {
            const active = section === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => {
                  stopAudioPlayback();
                  setSection(t.id);
                }}
                className={`min-h-[44px] flex items-center justify-center gap-2 px-3 py-2 rounded-xl border text-xs sm:text-sm font-medium transition-colors ${
                  active
                    ? 'bg-emerald-700 border-emerald-700 text-white'
                    : 'bg-stone-50 dark:bg-[#0F1815] border-stone-200 dark:border-emerald-900/70 text-stone-700 dark:text-stone-200 hover:bg-stone-100 dark:hover:bg-emerald-950/50'
                }`}
              >
                {t.icon}
                <span className="truncate">{t.label}</span>
              </button>
            );
          })}
        </div>
      </section>

      {section === 'wudu' && (
        <div className="space-y-5">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            <section className="lg:col-span-7 rounded-2xl border border-stone-200/90 dark:border-emerald-950/70 bg-white dark:bg-[#121C19] p-5 space-y-4">
              <h2 className="text-base font-bold text-stone-900 dark:text-stone-100">
                ধারাবাহিক ওজুর নিয়ম ({toBengaliDigits(WUDU_STEPS.length)} ধাপ)
              </h2>
              <div className="space-y-3">
                {WUDU_STEPS.map((s) => (
                  <div
                    key={s.step}
                    className="rounded-xl bg-stone-50 dark:bg-[#0F1815] border border-stone-200/70 dark:border-emerald-950/60 p-3.5 space-y-1"
                  >
                    <p className="text-sm font-semibold text-emerald-800 dark:text-emerald-300">
                      {toBengaliDigits(s.step)}. {s.title}
                    </p>
                    <p className="text-xs sm:text-sm text-stone-600 dark:text-stone-300 leading-relaxed">
                      {s.detail}
                    </p>
                  </div>
                ))}
              </div>
            </section>

            <aside className="lg:col-span-5 space-y-5">
              <div className="rounded-2xl border border-stone-200/90 dark:border-emerald-950/70 bg-white dark:bg-[#121C19] p-5 space-y-2.5">
                <h2 className="text-base font-bold text-stone-900 dark:text-stone-100">
                  ওজুর ৪টি ফরজ
                </h2>
                <ol className="space-y-1.5 text-xs sm:text-sm text-stone-700 dark:text-stone-300 list-decimal pl-4 leading-relaxed">
                  <li>সমস্ত মুখমণ্ডল একবার ধৌত করা।</li>
                  <li>কনুইসহ উভয় হাত একবার ধৌত করা।</li>
                  <li>মাথার এক-চতুর্থাংশ মাসেহ করা।</li>
                  <li>টাখনুসহ উভয় পা একবার ধৌত করা।</li>
                </ol>
              </div>

              <div className="rounded-2xl border border-stone-200/90 dark:border-emerald-950/70 bg-white dark:bg-[#121C19] p-5 space-y-2.5">
                <h2 className="text-base font-bold text-stone-900 dark:text-stone-100">
                  ওজু ভঙ্গের ৭টি কারণ
                </h2>
                <ul className="space-y-1.5 text-xs sm:text-sm text-stone-700 dark:text-stone-300 list-disc pl-4 leading-relaxed">
                  <li>পায়খানা বা প্রস্রাবের রাস্তা দিয়ে কোনো কিছু নির্গত হওয়া (বায়ু বা তরল)।</li>
                  <li>শরীরের যেকোনো স্থান থেকে রক্ত বা পুঁজ বের হয়ে গড়িয়ে পড়া।</li>
                  <li>মুখ ভরে বমি হওয়া।</li>
                  <li>থুতুর সাথে সমপরিমাণ বা বেশি রক্ত আসা।</li>
                  <li>চিত, কাত বা কোনো কিছুতে হেলান দিয়ে ঘুমানো।</li>
                  <li>বেহুঁশ, পাগল বা অজ্ঞান হয়ে যাওয়া।</li>
                  <li>রুকু-সিজদা বিশিষ্ট নামাজে প্রাপ্তবয়স্ক ব্যক্তির অট্টহাসি দেওয়া।</li>
                </ul>
              </div>

              <div className="rounded-2xl border border-emerald-200/80 dark:border-emerald-900/70 bg-emerald-50/70 dark:bg-[#0E1A16] p-5 space-y-2">
                <p className="text-xs font-semibold text-emerald-800 dark:text-emerald-300">
                  ওজু শেষের দোয়া (সহীহ মুসলিম ও তিরমিযী)
                </p>
                <p className="font-arabic text-xl text-right text-emerald-950 dark:text-emerald-100 leading-loose">
                  أَشْهَدُ أَنْ لَا إِلَهَ إِلَّا اللَّهُ وَحْدَهُ لَا شَرِيكَ لَهُ وَأَشْهَدُ أَنَّ مُحَمَّدًا عَبْدُهُ وَرَسُولُهُ، اللَّهُمَّ اجْعَلْنِي مِنَ التَّوَّابِينَ وَاجْعَلْنِي مِنَ الْمُتَطَهِّرِينَ
                </p>
                <p className="text-xs text-stone-700 dark:text-stone-300 leading-relaxed">
                  <strong>উচ্চারণ:</strong> আশহাদু আল্লা ইলাহা ইল্লাল্লাহু ওয়াহদাহু লা শারীকা লাহু, ওয়া আশহাদু আন্না মুহাম্মাদান আবদুহু ওয়া রাসূলুহু। আল্লাহুম্মাজআলনী মিনাত-তাউওয়াবীনা ওয়াজআলনী মিনাল মুতাতাহহিরীন।
                </p>
                <p className="text-xs text-stone-600 dark:text-stone-300 leading-relaxed">
                  <strong>অর্থ:</strong> আমি সাক্ষ্য দিচ্ছি আল্লাহ ছাড়া কোনো উপাস্য নেই, তিনি এক ও অদ্বিতীয় এবং মুহাম্মদ (সা.) তাঁর বান্দা ও রাসূল। হে আল্লাহ! আমাকে তওবাকারীদের এবং পবিত্রতা অর্জনকারীদের অন্তর্ভুক্ত করুন।
                </p>
              </div>
            </aside>
          </div>
        </div>
      )}

      {section === 'ghusl' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          <section className="rounded-2xl border border-stone-200/90 dark:border-emerald-950/70 bg-white dark:bg-[#121C19] p-5 space-y-4">
            <h2 className="text-base font-bold text-stone-900 dark:text-stone-100">
              ফরজ গোসলের ৩টি ফরজ ও সুন্নাত নিয়ম
            </h2>
            <div className="rounded-xl bg-emerald-50/70 dark:bg-[#0E1A16] border border-emerald-200/70 dark:border-emerald-900/60 p-4 space-y-1.5">
              <p className="text-xs font-semibold text-emerald-800 dark:text-emerald-300">
                গোসলের ৩টি ফরজ
              </p>
              <ol className="text-xs sm:text-sm text-stone-700 dark:text-stone-200 space-y-1 list-decimal pl-4">
                <li>ভালোভাবে গড়গড়াসহ কুলি করা (রোজা অবস্থায় গড়গড়া ছাড়া)।</li>
                <li>নাকের নরম জায়গা পর্যন্ত পানি পৌঁছানো।</li>
                <li>সমস্ত শরীরে এমনভাবে পানি পৌঁছানো যেন চুল পরিমাণ জায়গাও শুকনো না থাকে।</li>
              </ol>
            </div>
            <div className="space-y-2 text-xs sm:text-sm text-stone-700 dark:text-stone-300 leading-relaxed">
              <p className="font-semibold text-stone-900 dark:text-stone-100">
                সুন্নাত পদ্ধতি:
              </p>
              <ol className="list-decimal pl-4 space-y-1.5">
                <li>নিয়ত করে প্রথমে উভয় হাত কবজি পর্যন্ত ৩ বার ধোয়া।</li>
                <li>লজ্জাস্থান এবং শরীরে কোথাও নাপাকি থাকলে তা ধুয়ে পরিষ্কার করা।</li>
                <li>নামাজের ওজুর মতো পূর্ণ ওজু করা (জায়গায় পানি জমে থাকলে পা ধোয়া শেষে রাখা)।</li>
                <li>প্রথমে মাথায় ৩ বার পানি ঢেলে চুলের গোড়া ভালোভাবে ভিজানো।</li>
                <li>এরপর ডান কাঁধে ৩ বার ও বাম কাঁধে ৩ বার পানি ঢেলে পুরো শরীর ভালোভাবে ঘষে ধৌত করা।</li>
              </ol>
            </div>
          </section>

          <section className="rounded-2xl border border-stone-200/90 dark:border-emerald-950/70 bg-white dark:bg-[#121C19] p-5 space-y-4">
            <h2 className="text-base font-bold text-stone-900 dark:text-stone-100">
              তায়াম্মুমের নিয়ম ও ফরজ
            </h2>
            <p className="text-xs sm:text-sm text-stone-600 dark:text-stone-300 leading-relaxed">
              পানি না পাওয়া গেলে অথবা রোগ বা তীব্র শীতের কারণে পানি ব্যবহার ক্ষতিকর হলে পবিত্র মাটি, বালি, চুনা বা পাথর দিয়ে তায়াম্মুম করা বৈধ।
            </p>
            <div className="rounded-xl bg-stone-50 dark:bg-[#0F1815] border border-stone-200/70 dark:border-emerald-950/60 p-4 space-y-1.5">
              <p className="text-xs font-semibold text-stone-800 dark:text-stone-200">
                তায়াম্মুমের ৩টি ফরজ
              </p>
              <ol className="text-xs sm:text-sm text-stone-700 dark:text-stone-300 space-y-1 list-decimal pl-4">
                <li>পবিত্রতা অর্জনের (ওজু বা গোসলের) নিয়ত করা।</li>
                <li>পবিত্র মাটিতে উভয় হাত মেরে ঝেড়ে সমস্ত মুখমণ্ডল মাসেহ করা।</li>
                <li>দ্বিতীয়বার মাটিতে হাত মেরে ঝেড়ে উভয় হাত কনুইসহ মাসেহ করা।</li>
              </ol>
            </div>
            <p className="text-xs text-stone-500 dark:text-stone-400 leading-relaxed">
              তায়াম্মুম করার পর পানি পাওয়া গেলে বা ওজর দূর হলে তায়াম্মুম ভেঙে যায়; এছাড়া ওজু ভঙ্গের সকল কারণে তায়াম্মুমও ভেঙে যায়।
            </p>
          </section>
        </div>
      )}

      {section === 'salah' && (
        <div className="space-y-5">
          {/* Salah Sub-Navigation */}
          <div className="rounded-2xl border border-stone-200/90 dark:border-emerald-950/70 bg-white dark:bg-[#121C19] p-3 grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => setSalahSubTab('duas')}
              className={`min-h-[44px] flex items-center justify-center gap-2 px-3 py-2.5 rounded-xl border text-xs sm:text-sm font-semibold transition-colors ${
                salahSubTab === 'duas'
                  ? 'bg-emerald-700 border-emerald-700 text-white'
                  : 'bg-stone-50 dark:bg-[#0F1815] border-stone-200 dark:border-emerald-900/70 text-stone-700 dark:text-stone-200 hover:bg-stone-100 dark:hover:bg-emerald-950/50'
              }`}
            >
              <ListChecks className="w-4 h-4 shrink-0" />
              <span className="truncate">
                নামাজে ব্যবহৃত দোয়া ({toBengaliDigits(SALAH_DUAS.length)})
              </span>
            </button>
            <button
              type="button"
              onClick={() => {
                stopAudioPlayback();
                setSalahSubTab('rules');
              }}
              className={`min-h-[44px] flex items-center justify-center gap-2 px-3 py-2.5 rounded-xl border text-xs sm:text-sm font-semibold transition-colors ${
                salahSubTab === 'rules'
                  ? 'bg-emerald-700 border-emerald-700 text-white'
                  : 'bg-stone-50 dark:bg-[#0F1815] border-stone-200 dark:border-emerald-900/70 text-stone-700 dark:text-stone-200 hover:bg-stone-100 dark:hover:bg-emerald-950/50'
              }`}
            >
              <BookOpenCheck className="w-4 h-4 shrink-0" />
              <span className="truncate">নামাজের নিয়ম ও রাকাত</span>
            </button>
          </div>

          {salahSubTab === 'duas' && (
            <div className="space-y-5">
              {/* Organized Duas Header, Progress, Search & Phase Filter */}
              <section className="rounded-2xl border border-stone-200/90 dark:border-emerald-950/70 bg-white dark:bg-[#121C19] p-5 space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <h2 className="text-base sm:text-lg font-bold text-stone-900 dark:text-stone-100">
                      নামাজে ব্যবহৃত দোয়া ও তাসবিহ (ধারাবাহিক ক্রম)
                    </h2>
                    <p className="text-xs sm:text-sm text-stone-500 dark:text-stone-400 mt-0.5">
                      তাকবীরে তাহরীমা থেকে সালাম পর্যন্ত প্রতিটি ধাপের দোয়া, কখন পড়তে হবে ও হাদীস সূত্রসহ সাজানো
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setOnlyUnmemorized((v) => !v)}
                    className={`min-h-[40px] inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                      onlyUnmemorized
                        ? 'bg-amber-50 dark:bg-amber-950/40 border-amber-300 dark:border-amber-800 text-amber-800 dark:text-amber-300'
                        : 'bg-stone-50 dark:bg-[#0F1815] border-stone-200 dark:border-emerald-900/70 text-stone-700 dark:text-stone-200 hover:bg-stone-100 dark:hover:bg-emerald-950/40'
                    }`}
                  >
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                    <span>
                      {onlyUnmemorized
                        ? `মুখস্থ বাকি (${toBengaliDigits(SALAH_DUAS.length - memorizedCount)})`
                        : `মুখস্থ: ${toBengaliDigits(memorizedCount)}/${toBengaliDigits(SALAH_DUAS.length)}`}
                    </span>
                  </button>
                </div>

                {/* Memorization Progress Bar */}
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs text-stone-600 dark:text-stone-400">
                    <span>শেখা ও মুখস্থের অগ্রগতি</span>
                    <span className="font-semibold text-emerald-700 dark:text-emerald-400 tabular-nums">
                      {toBengaliDigits(memorizedPct)}% ({toBengaliDigits(memorizedCount)} / {toBengaliDigits(SALAH_DUAS.length)})
                    </span>
                  </div>
                  <div className="h-2 w-full rounded-full bg-stone-100 dark:bg-[#0F1815] overflow-hidden">
                    <div
                      className="h-full rounded-full bg-emerald-600 dark:bg-emerald-500 transition-all duration-300"
                      style={{width: `${memorizedPct}%`}}
                    />
                  </div>
                </div>

                {/* Search Input */}
                <div className="relative">
                  <Search className="w-4 h-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    value={duaSearch}
                    onChange={(e) => setDuaSearch(e.target.value)}
                    placeholder="দোয়ার নাম, কখন পড়তে হবে বা অর্থ লিখুন (যেমন: ছানা, রুকু, তাশাহহুদ, কুনূত)..."
                    aria-label="নামাজের দোয়া খুঁজুন"
                    className="w-full min-h-[44px] pl-10 pr-10 rounded-xl border border-stone-200 dark:border-emerald-900/70 bg-stone-50 dark:bg-[#0F1815] text-sm text-stone-900 dark:text-stone-100 placeholder:text-stone-400 focus:outline-none focus:ring-2 focus:ring-emerald-600"
                  />
                  {duaSearch && (
                    <button
                      type="button"
                      onClick={() => setDuaSearch('')}
                      aria-label="অনুসন্ধান মুছুন"
                      className="absolute right-2 top-1/2 -translate-y-1/2 min-h-[36px] min-w-[36px] flex items-center justify-center rounded-lg text-stone-500 hover:bg-stone-200/70 dark:hover:bg-emerald-950/60"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  )}
                </div>

                {/* Stage Filter Buttons */}
                <div className="flex flex-wrap gap-2">
                  {SALAH_DUA_PHASES.map((phase) => {
                    const active = duaPhase === phase;
                    return (
                      <button
                        key={phase}
                        type="button"
                        onClick={() => setDuaPhase(phase)}
                        className={`min-h-[40px] px-3.5 py-1.5 rounded-xl border text-xs sm:text-sm font-medium transition-colors ${
                          active
                            ? 'bg-emerald-700 border-emerald-700 text-white'
                            : 'bg-stone-50 dark:bg-[#0F1815] border-stone-200 dark:border-emerald-900/70 text-stone-700 dark:text-stone-200 hover:bg-stone-100 dark:hover:bg-emerald-950/50'
                        }`}
                      >
                        {phase} ({toBengaliDigits(phaseCounts[phase] || 0)})
                      </button>
                    );
                  })}
                </div>
              </section>

              {/* Chronological Salah Dua Cards */}
              {filteredSalahDuas.length === 0 ? (
                <section className="rounded-2xl border border-stone-200/90 dark:border-emerald-950/70 bg-white dark:bg-[#121C19] p-8 text-center space-y-3">
                  <p className="text-sm text-stone-600 dark:text-stone-300">
                    {onlyUnmemorized && memorizedCount === SALAH_DUAS.length
                      ? 'মাশাআল্লাহ! নামাজের সকল দোয়াই আপনার মুখস্থ তালিকায় চিহ্নিত রয়েছে।'
                      : 'খোঁজা অনুযায়ী কোনো দোয়া পাওয়া যায়নি।'}
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setDuaPhase('সবগুলো');
                      setDuaSearch('');
                      setOnlyUnmemorized(false);
                    }}
                    className="min-h-[40px] px-4 py-2 rounded-xl bg-emerald-700 text-white text-xs font-semibold hover:bg-emerald-800 transition-colors"
                  >
                    সব দোয়া দেখুন
                  </button>
                </section>
              ) : (
                <div className="space-y-4">
                  {filteredSalahDuas.map((item) => {
                    const isMemorized = memorizedIds.includes(item.id);
                    const isCopied = copiedId === item.id;
                    const isPlaying = playingId === item.id;

                    return (
                      <article
                        key={item.id}
                        className={`rounded-2xl border p-5 space-y-3.5 transition-colors ${
                          isMemorized
                            ? 'border-emerald-300/80 dark:border-emerald-800/70 bg-emerald-50/30 dark:bg-[#101E19]'
                            : 'border-stone-200/90 dark:border-emerald-950/70 bg-white dark:bg-[#121C19]'
                        }`}
                      >
                        {/* Card Header & Interactive Actions */}
                        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                          <div className="space-y-1">
                            <p className="text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                              ধাপ {toBengaliDigits(item.order)} · {item.phase}
                            </p>
                            <h3 className="text-base sm:text-lg font-bold text-stone-900 dark:text-stone-50">
                              {item.titleBn}
                            </h3>
                            <p className="text-xs text-stone-600 dark:text-stone-400 leading-relaxed">
                              <strong className="text-stone-700 dark:text-stone-300">কখন পড়বেন:</strong>{' '}
                              {item.timingBn}
                            </p>
                          </div>

                          <div className="flex flex-wrap items-center gap-2 shrink-0">
                            <button
                              type="button"
                              onClick={() => handlePlayArabic(item)}
                              aria-label={`${item.titleBn} আরবি উচ্চারণ শুনুন`}
                              className={`min-h-[40px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs font-medium transition-colors ${
                                isPlaying
                                  ? 'bg-emerald-700 border-emerald-700 text-white'
                                  : 'bg-stone-50 dark:bg-[#0F1815] border-stone-200 dark:border-emerald-900/70 text-stone-700 dark:text-stone-200 hover:bg-stone-100 dark:hover:bg-emerald-950/50'
                              }`}
                            >
                              {isPlaying ? (
                                <Square className="w-3.5 h-3.5 fill-current" />
                              ) : (
                                <Volume2 className="w-3.5 h-3.5" />
                              )}
                              <span>{isPlaying ? 'থামুন' : 'শুনুন'}</span>
                            </button>

                            <button
                              type="button"
                              onClick={() => toggleMemorized(item.id)}
                              className={`min-h-[40px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs font-medium transition-colors ${
                                isMemorized
                                  ? 'bg-emerald-50 dark:bg-emerald-950/50 border-emerald-300 dark:border-emerald-800 text-emerald-800 dark:text-emerald-300'
                                  : 'bg-stone-50 dark:bg-[#0F1815] border-stone-200 dark:border-emerald-900/70 text-stone-700 dark:text-stone-200 hover:bg-stone-100 dark:hover:bg-emerald-950/50'
                              }`}
                            >
                              {isMemorized ? (
                                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                              ) : (
                                <Circle className="w-3.5 h-3.5" />
                              )}
                              <span>{isMemorized ? 'মুখস্থ হয়েছে' : 'মুখস্থ চিহ্ন'}</span>
                            </button>

                            <button
                              type="button"
                              onClick={() => void handleCopyDua(item)}
                              aria-label={`${item.titleBn} কপি করুন`}
                              className="min-h-[40px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-stone-200 dark:border-emerald-900/70 bg-stone-50 dark:bg-[#0F1815] text-xs font-medium text-stone-700 dark:text-stone-200 hover:bg-stone-100 dark:hover:bg-emerald-950/50 transition-colors"
                            >
                              {isCopied ? (
                                <Check className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                              ) : (
                                <Copy className="w-3.5 h-3.5" />
                              )}
                              <span>{isCopied ? 'কপি হয়েছে' : 'কপি'}</span>
                            </button>
                          </div>
                        </div>

                        {audioError?.id === item.id && (
                          <p className="text-xs text-rose-700 dark:text-rose-300 bg-rose-50 dark:bg-rose-950/30 border border-rose-200/80 dark:border-rose-900/60 rounded-xl px-3.5 py-2">
                            {audioError.message}
                          </p>
                        )}

                        {/* Arabic Text */}
                        <div className="rounded-xl bg-stone-50/90 dark:bg-[#0F1815] border border-stone-200/60 dark:border-emerald-950/60 p-4">
                          <p
                            dir="rtl"
                            className="font-arabic text-xl sm:text-2xl text-right text-emerald-950 dark:text-emerald-100 leading-[2.2]"
                          >
                            {item.arabic}
                          </p>
                        </div>

                        {/* Bangla Pronunciation & Meaning */}
                        <div className="space-y-2 text-xs sm:text-sm leading-relaxed">
                          <p className="text-stone-800 dark:text-stone-200">
                            <strong className="text-emerald-800 dark:text-emerald-300">উচ্চারণ:</strong>{' '}
                            {item.pronunciationBn}
                          </p>
                          <p className="text-stone-700 dark:text-stone-300">
                            <strong className="text-stone-900 dark:text-stone-100">অর্থ:</strong>{' '}
                            {item.meaningBn}
                          </p>
                          {item.noteBn && (
                            <p className="text-xs text-amber-800 dark:text-amber-300/90 pt-0.5">
                              <strong>দ্রষ্টব্য:</strong> {item.noteBn}
                            </p>
                          )}
                        </div>

                        {/* Plain Reference Line (no static pill) */}
                        <p className="text-xs text-stone-500 dark:text-stone-400 pt-1 border-t border-stone-100 dark:border-emerald-950/60">
                          সূত্র: {item.reference}
                        </p>
                      </article>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {salahSubTab === 'rules' && (
            <div className="space-y-5">
              <section className="rounded-2xl border border-stone-200/90 dark:border-emerald-950/70 bg-white dark:bg-[#121C19] p-5 space-y-4">
                <h2 className="text-base font-bold text-stone-900 dark:text-stone-100">
                  নামাজ আদায়ের পূর্ণাঙ্গ ধাপসমূহ
                </h2>
                <div className="space-y-3">
                  {SALAH_STEPS.map((s) => (
                    <div
                      key={s.title}
                      className="rounded-xl bg-stone-50 dark:bg-[#0F1815] border border-stone-200/70 dark:border-emerald-950/60 p-4 space-y-2"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <h3 className="text-sm font-bold text-emerald-800 dark:text-emerald-300">
                          {s.title}
                        </h3>
                        {s.phase && (
                          <button
                            type="button"
                            onClick={() => {
                              setDuaPhase(s.phase!);
                              setSalahSubTab('duas');
                            }}
                            className="text-xs font-semibold text-emerald-700 dark:text-emerald-400 hover:underline min-h-[32px] px-1"
                          >
                            সংশ্লিষ্ট দোয়া দেখুন →
                          </button>
                        )}
                      </div>
                      {s.arabic && (
                        <p className="font-arabic text-xl text-right text-emerald-950 dark:text-emerald-100 leading-loose">
                          {s.arabic}
                        </p>
                      )}
                      {s.bn && (
                        <p className="text-xs font-medium text-stone-800 dark:text-stone-200">
                          {s.bn}
                        </p>
                      )}
                      <p className="text-xs sm:text-sm text-stone-600 dark:text-stone-300 leading-relaxed">
                        {s.detail}
                      </p>
                    </div>
                  ))}
                </div>
              </section>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                <section className="rounded-2xl border border-stone-200/90 dark:border-emerald-950/70 bg-white dark:bg-[#121C19] p-5 space-y-3">
                  <h2 className="text-base font-bold text-stone-900 dark:text-stone-100">
                    ৫ ওয়াক্ত নামাজের রাকাত সংখ্যা
                  </h2>
                  <div className="space-y-2 text-xs sm:text-sm text-stone-700 dark:text-stone-300">
                    <p>· ফজর (৪ রাকাত): ২ রাকাত সুন্নাত (মুয়াক্কাদা) + ২ রাকাত ফরজ</p>
                    <p>· যোহর (১২ রাকাত): ৪ সুন্নাত + ৪ ফরজ + ২ সুন্নাত + ২ নফল</p>
                    <p>· আসর (৮ রাকাত): ৪ সুন্নাত (গায়রে মুয়াক্কাদা) + ৪ ফরজ</p>
                    <p>· মাগরিব (৭ রাকাত): ৩ ফরজ + ২ সুন্নাত + ২ নফল</p>
                    <p>· ইশা (১৫/১৭ রাকাত): ৪ সুন্নাত + ৪ ফরজ + ২ সুন্নাত + ২ নফল + ৩ বিতর + ২ নফল</p>
                    <p>· জুমুআ (শুক্রবার): ৪ কাবলাল জুমুআ + ২ ফরজ + ৪ বাদাল জুমুআ + ২ সুন্নাত</p>
                  </div>
                </section>

                <section className="rounded-2xl border border-stone-200/90 dark:border-emerald-950/70 bg-white dark:bg-[#121C19] p-5 space-y-3">
                  <h2 className="text-base font-bold text-stone-900 dark:text-stone-100">
                    সাহু সিজদা (ভুল সংশোধনের নিয়ম)
                  </h2>
                  <p className="text-xs sm:text-sm text-stone-700 dark:text-stone-300 leading-relaxed">
                    নামাজের কোনো ওয়াজিব ভুলবশত ছুটে গেলে বা রাকাত সংখ্যায় সন্দেহ হলে শেষ বৈঠকে আত্তাহিয়্যাতু পড়ে শুধু ডান দিকে সালাম ফেরাতে হবে, এরপর পরপর ২টি সিজদা করে বসে আবার আত্তাহিয়্যাতু, দরূদ ও দোয়া মাসূরা পড়ে উভয় দিকে সালাম ফেরাতে হবে। ফরজ ছুটে গেলে সাহু সিজদায় নামাজ শুদ্ধ হয় না, পুনরায় পড়তে হয়।
                  </p>
                </section>
              </div>
            </div>
          )}
        </div>
      )}
      {section === 'janazah' && (
        <div className="space-y-5">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            <section className="rounded-2xl border border-stone-200/90 dark:border-emerald-950/70 bg-white dark:bg-[#121C19] p-5 space-y-3">
              <h2 className="text-base font-bold text-stone-900 dark:text-stone-100">
                মুমূর্ষু ব্যক্তির সেবা ও মৃত্যু-পরবর্তী করণীয়
              </h2>
              <ul className="text-xs sm:text-sm text-stone-700 dark:text-stone-300 space-y-2 list-disc pl-4 leading-relaxed">
                <li>
                  <strong>তালকীন:</strong> মুমূর্ষু ব্যক্তির পাশে বসে নম্রভাবে “লা ইলাহা ইল্লাল্লাহ” পড়তে থাকা (জোর না করে স্মরণ করিয়ে দেওয়া)।
                </li>
                <li>
                  <strong>ইন্তেকালের পর:</strong> চোখ বন্ধ করে দেওয়া, থুতনি কাপড় দিয়ে হালকা বেঁধে দেওয়া, জোড়াগুলো নরম করে চাদর দিয়ে ঢেকে দেওয়া এবং “ইন্নালিল্লাহি ওয়া ইন্না ইলাইহি রাজিউন” পড়া।
                </li>
                <li>
                  <strong>মৃতের গোসল ও কাফন:</strong> বরই পাতা মিশ্রিত হালকা গরম পানি দিয়ে ওজু ও সুন্নাত অনুযায়ী ৩/৫ বার গোসল দিয়ে সুগন্ধি লাগানো। পুরুষের সুন্নাত কাফন ৩টি কাপড় (ইজার, কামিস ও লিফাফা) এবং নারীর জন্য ৫টি কাপড়।
                </li>
              </ul>
            </section>

            <section className="rounded-2xl border border-stone-200/90 dark:border-emerald-950/70 bg-white dark:bg-[#121C19] p-5 space-y-3">
              <h2 className="text-base font-bold text-stone-900 dark:text-stone-100">
                জানাযার নামাজের নিয়ম (৪ তাকবীর · ফরজে কিফায়া)
              </h2>
              <ol className="text-xs sm:text-sm text-stone-700 dark:text-stone-300 space-y-2 list-decimal pl-4 leading-relaxed">
                <li>কাতার সোজা করে কিবলামুখী হয়ে দাঁড়িয়ে জানাযার নিয়ত করা।</li>
                <li>
                  <strong>১ম তাকবীর (“আল্লাহু আকবার”):</strong> কান পর্যন্ত হাত তুলে নাভির নিচে বেঁধে জানাযার ছানা পড়া —{' '}
                  <em>সুবহানাকা আল্লাহুম্মা ওয়া বিহামদিকা ওয়া তাবারাকাসমুকা ওয়া তাআলা জাদ্দুকা ওয়া জাল্লা ছানাউকা ওয়ালা ইলাহা গাইরুক</em>।
                </li>
                <li><strong>২য় তাকবীর:</strong> হাত না তুলে “আল্লাহু আকবার” বলে দরূদে ইবরাহিম পড়া।</li>
                <li><strong>৩য় তাকবীর:</strong> “আল্লাহু আকবার” বলে প্রাপ্তবয়স্ক বা শিশুর নির্দিষ্ট জানাযার দোয়া পড়া।</li>
                <li><strong>৪র্থ তাকবীর ও সালাম:</strong> “আল্লাহু আকবার” বলে ডানে ও বামে সালাম ফিরিয়ে নামাজ শেষ করা।</li>
              </ol>
            </section>
          </div>

          <section className="rounded-2xl border border-emerald-200/80 dark:border-emerald-900/70 bg-emerald-50/60 dark:bg-[#0E1A16] p-5 space-y-4">
            <h2 className="text-base font-bold text-emerald-900 dark:text-emerald-200">
              জানাযার নামাজের দোয়া (৩য় তাকবীরের পর)
            </h2>
            <div className="space-y-2">
              <p className="text-xs font-semibold text-emerald-800 dark:text-emerald-300">
                প্রাপ্তবয়স্ক পুরুষ ও নারীর জন্য দোয়া:
              </p>
              <p className="font-arabic text-xl text-right text-stone-900 dark:text-stone-100 leading-loose">
                اللَّهُمَّ اغْفِرْ لِحَيِّنَا وَمَيِّتِنَا وَشَاهِدِنَا وَغَائِبِنَا وَصَغِيرِنَا وَكَبِيرِنَا وَذَكَرِنَا وَأُنْثَانَا، اللَّهُمَّ مَنْ أَحْيَيْتَهُ مِنَّا فَأَحْيِهِ عَلَى الْإِسْلَامِ وَمَنْ تَوَفَّيْتَهُ مِنَّا فَتَوَفَّهُ عَلَى الْإِيمَانِ
              </p>
              <p className="text-xs sm:text-sm text-stone-700 dark:text-stone-200 leading-relaxed">
                <strong>উচ্চারণ:</strong> আল্লাহুম্মাগফির লিহাইয়্যিনা ওয়া মাইয়্যিতিনা ওয়া শা-হিদিনা ওয়া গা-ইবিনা ওয়া সাগীরিনা ওয়া কাবীরিনা ওয়া যাকারিনা ওয়া উনসা-না। আল্লাহুম্মা মান আহইয়াইতাহু মিন্না ফাআহয়িহী আলাল ইসলা-ম, ওয়া মান তাওয়াফফাইতাহু মিন্না ফাতাওয়াফফাহু আলাল ঈমা-ন।
              </p>
              <p className="text-xs text-stone-600 dark:text-stone-300 leading-relaxed">
                <strong>অর্থ:</strong> হে আল্লাহ! আমাদের জীবিত ও মৃত, উপস্থিত ও অনুপস্থিত, ছোট ও বড় এবং পুরুষ ও নারী সকলকে ক্ষমা করুন। হে আল্লাহ! আমাদের মধ্যে যাকে আপনি জীবিত রাখেন তাকে ইসলামের ওপর জীবিত রাখুন এবং যাকে মৃত্যু দান করেন তাকে ঈমানের ওপর মৃত্যু দান করুন।
              </p>
            </div>

            <div className="pt-3 border-t border-emerald-200/60 dark:border-emerald-900/50 space-y-2">
              <p className="text-xs font-semibold text-emerald-800 dark:text-emerald-300">
                নাবালেগ শিশুর জানাযার দোয়া (ছেলে হলে “লাহু” ও মেয়ে হলে “লাহা”):
              </p>
              <p className="font-arabic text-xl text-right text-stone-900 dark:text-stone-100 leading-loose">
                اللَّهُمَّ اجْعَلْهُ (اجْعَلْهَا) لَنَا فَرَطًا وَاجْعَلْهُ لَنَا أَجْرًا وَذُخْرًا وَاجْعَلْهُ لَنَا شَافِعًا وَمُشَفَّعًا
              </p>
              <p className="text-xs sm:text-sm text-stone-700 dark:text-stone-200 leading-relaxed">
                <strong>উচ্চারণ:</strong> আল্লাহুম্মাজআলহু (মেয়ে হলে: জআলহা) লানা ফারাতাও ওয়াজআলহু লানা আজরাও ওয়া যুখরাও ওয়াজআলহু লানা শা-ফিআও ওয়া মুশাফফাআ।
              </p>
              <p className="text-xs text-stone-600 dark:text-stone-300 leading-relaxed">
                <strong>অর্থ:</strong> হে আল্লাহ! আপনি তাকে আমাদের জন্য অগ্রগামী (আখিরাতের পাথেয়) বানিয়ে দিন, আমাদের জন্য প্রতিদান ও সঞ্চয় বানিয়ে দিন এবং তাকে আমাদের জন্য সুপারিশকারী ও কবুলকৃত সুপারিশকারী বানিয়ে দিন।
              </p>
            </div>
          </section>

          <section className="rounded-2xl border border-stone-200/90 dark:border-emerald-950/70 bg-white dark:bg-[#121C19] p-5 space-y-3">
            <h2 className="text-base font-bold text-stone-900 dark:text-stone-100">
              দাফন ও কবর জিয়ারতের দোয়া
            </h2>
            <div className="space-y-1.5">
              <p className="text-xs font-semibold text-emerald-800 dark:text-emerald-300">
                কবরে রাখার ও মাটি দেওয়ার দোয়া:
              </p>
              <p className="font-arabic text-lg text-right text-emerald-900 dark:text-emerald-200 leading-loose">
                بِسْمِ اللَّهِ وَعَلَىٰ مِلَّةِ رَسُولِ اللَّهِ · مِنْهَا خَلَقْنَاكُمْ وَفِيهَا نُعِيدُكُمْ وَمِنْهَا نُخْرِجُكُمْ تَارَةً أُخْرَىٰ
              </p>
              <p className="text-xs sm:text-sm text-stone-600 dark:text-stone-300 leading-relaxed">
                <strong>উচ্চারণ:</strong> কবরে রাখার সময়: <em>বিসমিল্লাহি ওয়া আলা মিল্লাতি রাসূলিল্লাহ</em>। ৩ মুঠো মাটি দেওয়ার সময়: <em>মিনহা খালাকনাকুম ওয়া ফীহা নুঈদুকুম ওয়া মিনহা নুখরিজুকুম তা-রাতান উখরা</em> (অর্থ: মাটি থেকেই তোমাদের সৃষ্টি করেছি, তাতেই ফিরিয়ে দেব এবং তা থেকেই পুনরায় বের করে আনব)।
              </p>
            </div>
            <div className="pt-2 border-t border-stone-100 dark:border-emerald-950/60 space-y-1.5">
              <p className="text-xs font-semibold text-emerald-800 dark:text-emerald-300">
                কবরস্থানে প্রবেশ ও জিয়ারতের পূর্ণাঙ্গ দোয়া (সহীহ মুসলিম: ৯৭৫):
              </p>
              <p className="font-arabic text-lg text-right text-emerald-900 dark:text-emerald-200 leading-loose">
                السَّلَامُ عَلَيْكُمْ أَهْلَ الدِّيَارِ مِنَ الْمُؤْمِنِينَ وَالْمُسْلِمِينَ، وَإِنَّا إِنْ شَاءَ اللَّهُ بِكُمْ لَاحِقُونَ، نَسْأَلُ اللَّهَ لَنَا وَلَكُمُ الْعَافِيَةَ
              </p>
              <p className="text-xs sm:text-sm text-stone-600 dark:text-stone-300 leading-relaxed">
                <strong>উচ্চারণ:</strong> আসসালা-মু আলাইকুম আহলাদ দিয়ারি মিনাল মু’মিনীনা ওয়াল মুসলিমীন, ওয়া ইন্না ইন শা-আল্লাহু বিকুম লা-হিকূন, নাসআলুল্লা-হা লানা ওয়া লাকুমুল আ-ফিয়াহ।
              </p>
              <p className="text-xs text-stone-600 dark:text-stone-300 leading-relaxed">
                <strong>অর্থ:</strong> হে কবরবাসী মুমিন ও মুসলিমগণ! আপনাদের ওপর শান্তি বর্ষিত হোক। ইনশাআল্লাহ আমরাও আপনাদের সাথে মিলিত হব। আমরা আল্লাহর নিকট আমাদের ও আপনাদের সবার জন্য নিরাপত্তা ও ক্ষমা প্রার্থনা করছি।
              </p>
            </div>
          </section>
        </div>
      )}
    </div>
  );
};
