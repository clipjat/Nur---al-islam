import React, {useEffect, useMemo, useRef, useState} from 'react';
import {
  ArrowRight,
  Award,
  Baby,
  Bookmark,
  BookMarked,
  BookOpen,
  Calendar,
  Clock,
  Compass,
  GraduationCap,
  HandHeart,
  Heart,
  HeartHandshake,
  HeartPulse,
  HelpCircle,
  History,
  Luggage,
  MapPin,
  Milestone,
  NotebookPen,
  RotateCw,
  Scale,
  Search,
  ShieldCheck,
  Sparkles,
  Sunrise,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import {EVENING_ADHKAR, MORNING_ADHKAR} from '../data/adhkarData';
import {ASMA_UL_HUSNA} from '../data/asmaUlHusna';
import {ISLAMIC_BABY_NAMES} from '../data/babyNamesData';
import {DAILY_DUAS, DAILY_HADITHS, ZIKR_PRESETS} from '../data/duasAndZikr';
import {FAMILY_DUAS, FAMILY_GUIDE_ITEMS} from '../data/familyTarbiyahData';
import {HADITH_COLLECTION} from '../data/islamicQuizAndHadith';
import {
  KIDS_ADAB_HABITS,
  KIDS_DAILY_DUAS,
  KIDS_ISLAM_BASICS,
  KIDS_KALIMAS,
  KIDS_SHORT_SURAHS,
  KIDS_STORIES,
} from '../data/kidsIslamicData';
import {QURAN_SURAHS} from '../data/quranData';
import {RUQYAH_ITEMS} from '../data/ruqyahData';
import sahihHadithsRaw from '../data/sahihHadiths.json';
import {SALAH_DUAS} from '../data/salahDuasData';
import {
  MEN_VS_WOMEN_SALAH,
  SALAH_BREAKERS,
  SALAH_FARZ_INSIDE,
  SALAH_FARZ_OUTSIDE,
  SALAH_WAJIB_LIST,
  SPECIAL_SALAH_GUIDES,
} from '../data/salahExtendedData';
import {
  MARITAL_CONFLICT_AND_MASAIL,
  MARITAL_DUAS,
  MARITAL_FOUNDATIONS,
  SPOUSE_RIGHTS,
} from '../data/maritalHarmonyData';
import {
  MASAIL_COLLECTION,
  PROPHETS_BIO,
  PROPHET_FAMILY_MEMBERS,
  SAHABA_PROFILES,
  SEERAH_HISTORICAL_PLACES,
  SEERAH_TIMELINE,
  SHAMAYEL_PROPHET_TRAITS,
} from '../data/seerahAndMasailData';
import {setNativeBannerSuppressedForModal} from '../services/adMobService';
import {AppTab} from '../types/islamic';
import {toBengaliDigits} from '../utils/bengali';
import {loadDuaFavorites} from '../utils/dailyAmalReminder';
import {loadQuranResumeState} from '../utils/quranResume';
import {getTasbihSummaryStats, loadTasbihHistory} from '../utils/tasbihHistory';

interface DailySahihHadithRecord {
  id: string;
  category: string;
  collection: string;
  grade: string;
  narrator: string;
  arabic: string;
  transliteration?: string;
  bangla: string;
  reference: string;
  lessonBn: string;
}

const DAILY_SAHIH_HADITHS = sahihHadithsRaw as DailySahihHadithRecord[];

const SEARCH_HISTORY_KEY = 'noor_global_search_history_v1';
const ASMA_FAVORITES_KEY = 'noor_asma_favorites_v1';
const QURAN_BOOKMARKS_KEY = 'noor_quran_bookmarks';

type SearchScope = 'all' | 'personal' | 'quran' | 'duas' | 'knowledge';

export interface GlobalSearchNavigateOptions {
  surahId?: number;
  ayah?: number;
  searchQuery?: string;
  subTab?:
    | 'quiz'
    | 'hadith'
    | 'salah-duas'
    | 'salah-rules'
    | 'salah-special'
    | 'salah-quiz';
}

interface GlobalSearchModalProps {
  isOpen: boolean;
  onClose: () => void;
  onNavigate: (tab: AppTab, options?: GlobalSearchNavigateOptions) => void;
  timeZone?: string;
}

interface SearchResultItem {
  id: string;
  group: 'personal' | 'quran' | 'duas' | 'knowledge';
  badge: string;
  title: string;
  subtitle: string;
  isPersonalFavorite?: boolean;
  tab: AppTab;
  navOptions?: GlobalSearchNavigateOptions;
  icon: React.ReactNode;
}

const APP_TOOLS_INDEX: {
  id: AppTab;
  title: string;
  subtitle: string;
  keywords: string;
  icon: React.ReactNode;
}[] = [
  {
    id: 'prayers',
    title: 'নামাজের সময়সূচি ও এলার্ম',
    subtitle: '৫ ওয়াক্ত নামাজ, সূর্যোদয় ও কাস্টম আজান এলার্ম',
    keywords: 'নামাজ ওয়াক্ত ফজর যোহর আসর মাগরিব ইশা এলার্ম আজান prayer time alarm',
    icon: <Clock className="w-4 h-4" />,
  },
  {
    id: 'qibla',
    title: 'কিবলা কম্পাস ও দূরত্ব',
    subtitle: 'কাবা শরীফের সঠিক দিক ও লাইভ কম্পাস',
    keywords: 'কিবলা কাবা কম্পাস দিক মক্কা qibla compass',
    icon: <Compass className="w-4 h-4" />,
  },
  {
    id: 'adhkar',
    title: 'সকাল ও সন্ধ্যার আযকার',
    subtitle: 'অডিও প্লেব্যাক ও দৈনিক আযকার অগ্রগতি',
    keywords: 'সকাল সন্ধ্যা আযকার জিকির সুরক্ষা অডিও adhkar morning evening',
    icon: <Sunrise className="w-4 h-4" />,
  },
  {
    id: 'tasbih',
    title: 'ডিজিটাল তাসবিহ ও জিকির',
    subtitle: 'তাসবিহ কাউন্টার ও দৈনিক জিকির লগ',
    keywords: 'তাসবিহ জিকির সুবহানাল্লাহ আলহামদুলিল্লাহ আল্লাহু আকবার tasbih zikr',
    icon: <RotateCw className="w-4 h-4" />,
  },
  {
    id: 'qaza',
    title: 'কাযা নামাজ ও রোজা হিসাব',
    subtitle: 'বকেয়া ফরজ নামাজ ও রোজার হিসাব ট্র্যাকার',
    keywords: 'কাযা নামাজ রোজা হিসাব ট্র্যাকার qaza',
    icon: <Bookmark className="w-4 h-4" />,
  },
  {
    id: 'zakat',
    title: 'যাকাত ক্যালকুলেটর',
    subtitle: 'সোনা-রূপা, নগদ টাকা ও ব্যবসার যাকাত হিসাব',
    keywords: 'যাকাত নিসাব সোনা রূপা সম্পদ ক্যালকুলেটর zakat',
    icon: <Scale className="w-4 h-4" />,
  },
  {
    id: 'faraid',
    title: 'উত্তরাধিকার (ফারায়েজ) ক্যালকুলেটর',
    subtitle: 'ইসলামী মীরাস ও সম্পত্তি বণ্টন হিসাব',
    keywords: 'ফারায়েজ উত্তরাধিকার মীরাস ওয়ারিশ সম্পত্তি বণ্টন faraid inheritance',
    icon: <Scale className="w-4 h-4" />,
  },
  {
    id: 'qaida',
    title: 'নূরানি ক্বায়দা ও মাখরাজ শিক্ষা',
    subtitle: 'আরবি ২৯ হরফ, হরকত, তাজবিদ ও ১৭টি মাখরাজ উচ্চারণ',
    keywords: 'নূরানি ক্বায়দা মাখরাজ আরবি হরফ তাজবিদ আলিফ বা qaida makhraj tajweed',
    icon: <GraduationCap className="w-4 h-4" />,
  },
  {
    id: 'salahguide',
    title: 'ওজু, নামাজ ও জানাযা গাইড',
    subtitle: 'নামাজ শিক্ষা, জানাযা ও কাফন-দাফনের নিয়ম',
    keywords: 'ওজু নামাজ জানাযা কাফন দাফন নিয়ম গাইড salah janazah wudu',
    icon: <BookOpen className="w-4 h-4" />,
  },
  {
    id: 'ramadan',
    title: 'রমজান ক্যালেন্ডার ও সাহরী-ইফতার',
    subtitle: 'সাহরী-ইফতার সময়সূচি, রোজা ট্র্যাকার ও এলার্ম',
    keywords: 'রমজান সাহরী ইফতার রোজা তারাবীহ কদর ramadan sehri iftar',
    icon: <Calendar className="w-4 h-4" />,
  },
  {
    id: 'hajjguide',
    title: 'হজ, উমরাহ, ফিতরা ও কুরবানি গাইড',
    subtitle: 'তাওয়াফ, সাঈ, ইহরাম, ফিতরা ও কুরবানির মাসআলা',
    keywords: 'হজ উমরাহ ফিতরা কুরবানি তাওয়াফ মিনা আরাফা hajj umrah qurbani',
    icon: <Compass className="w-4 h-4" />,
  },
  {
    id: 'calendar',
    title: 'হিজরি ক্যালেন্ডার ও তারিখ রূপান্তর',
    subtitle: 'ইসলামিক মাসিক ক্যালেন্ডার ও হিজরি-গ্রেগরিয়ান কনভার্টার',
    keywords: 'হিজরি ক্যালেন্ডার আরবি তারিখ মাস কনভার্টার hijri calendar',
    icon: <Calendar className="w-4 h-4" />,
  },
  {
    id: 'sunnah',
    title: 'সুন্নাহ ও নফল ওয়াক্ত',
    subtitle: 'ইশরাক, চাশত, তাহাজ্জুদ ও নিষিদ্ধ ওয়াক্ত',
    keywords: 'সুন্নাহ নফল ইশরাক তাহাজ্জুদ আওয়াবিন চাশত নিষিদ্ধ ওয়াক্ত sunnah nafl',
    icon: <Sunrise className="w-4 h-4" />,
  },
  {
    id: 'quizhadith',
    title: 'ইসলামিক কুইজ ও হাদিস সংকলন',
    subtitle: 'জ্ঞান যাচাই কুইজ ও সহীহ হাদীস ভান্ডার',
    keywords: 'কুইজ প্রশ্ন হাদীস লিডারবোর্ড quiz hadith',
    icon: <HelpCircle className="w-4 h-4" />,
  },
  {
    id: 'cardmaker',
    title: 'ইসলামিক কার্ড মেকার',
    subtitle: 'আয়াত ও হাদিসের সুন্দর পোস্টার কার্ড তৈরি ও ডাউনলোড',
    keywords: 'কার্ড মেকার পোস্টার ছবি ডাউনলোড শেয়ার card maker',
    icon: <Sparkles className="w-4 h-4" />,
  },
  {
    id: 'mosques',
    title: 'স্থানীয় মসজিদ লোকেটর',
    subtitle: 'আপনার আশেপাশের মসজিদ খুঁজুন ম্যাপে',
    keywords: 'মসজিদ ম্যাপ কাছাকাছি লোকেশন mosque finder map',
    icon: <MapPin className="w-4 h-4" />,
  },
  {
    id: 'journal',
    title: 'ব্যক্তিগত দোয়ার ডায়েরি ও সদকা ট্র্যাকার',
    subtitle: 'একান্ত মুনাজাত লিখে রাখুন ও সদকার হিসাব করুন',
    keywords: 'দোয়ার ডায়েরি সদকা দান ট্র্যাকার ব্যক্তিগত মুনাজাত dua diary sadaqah',
    icon: <NotebookPen className="w-4 h-4" />,
  },
  {
    id: 'safar',
    title: 'সফর (কসর-জমা) ও অসুস্থের নামাজ',
    subtitle: 'ভ্রমণ দূরত্ব অনুযায়ী কসর হিসাব ও চেয়ারে/ইশারায় নামাজ',
    keywords: 'সফর কসর জমা মুসাফির অসুস্থ চেয়ারে নামাজ safar qasr jama sick',
    icon: <Luggage className="w-4 h-4" />,
  },
  {
    id: 'babynames',
    title: 'ইসলামি শিশুদের নাম অভিধান',
    subtitle: 'অর্থসহ ছেলে ও মেয়েদের কুরআনিক ও সাহাবীদের নাম',
    keywords: 'শিশুর নাম ছেলে মেয়ে অর্থ আরবি কুরআনিক baby names',
    icon: <Baby className="w-4 h-4" />,
  },
  {
    id: 'marital',
    title: 'আদর্শ দাম্পত্য (স্বামী-স্ত্রীর সম্পর্ক)',
    subtitle: 'পারস্পরিক হক, রাগ নিয়ন্ত্রণ, সম্পর্ক অবনতি রোধ ও দোয়া',
    keywords: 'স্বামী স্ত্রী দাম্পত্য সম্পর্ক বিয়ে মোহরানা তালাক কলহ ভালোবাসা marital family',
    icon: <HeartHandshake className="w-4 h-4" />,
  },
  {
    id: 'ruqyah',
    title: 'রুকইয়াহ শারইয়্যাহ ও মানসিক প্রশান্তি',
    subtitle: 'কুরআনি সুরক্ষা, দুশ্চিন্তা মুক্তির দোয়া ও শান্ত শ্বাস-জিকির',
    keywords: 'রুকইয়াহ বদনজর দুশ্চিন্তা মানসিক প্রশান্তি আয়াতুল কুরসি তিন কুল ruqyah peace',
    icon: <HeartPulse className="w-4 h-4" />,
  },
  {
    id: 'family',
    title: 'পারিবারিক তরবিয়ত ও মা-বাবার হক',
    subtitle: 'মা-বাবার খেদমত, সন্তান প্রতিপালন, আত্মীয়তা ও পারিবারিক দোয়া',
    keywords: 'মা বাবা হক সন্তান তরবিয়ত প্রতিবেশী আত্মীয় দোয়া family parents tarbiyah',
    icon: <Users className="w-4 h-4" />,
  },
  {
    id: 'kids',
    title: 'ছোটদের ইসলামি শিক্ষা (Kids Corner)',
    subtitle: 'কালেমা, সুন্নাহ-আদব, গল্প, কুইজ, লিডারবোর্ড, লেভেল ও ডেইলি চ্যালেঞ্জ রিমাইন্ডার',
    keywords: 'ছোটদের শিক্ষা কালেমা গল্প কুইজ আদব বাচ্চাদের মেডেল ব্যাজ পয়েন্ট স্টার অর্জন লিডারবোর্ড লেভেল টাইটেল রিমাইন্ডার পুশ নোটিফিকেশন ডেইলি চ্যালেঞ্জ notification reminder leaderboard level kids islamic corner',
    icon: <Award className="w-4 h-4" />,
  },
  {
    id: 'privacy',
    title: 'গোপনীয়তা নীতিমালা ও শর্তাবলি',
    subtitle: 'Privacy Policy, ডেটা সুরক্ষা ও ব্যবহারের শর্তাবলি',
    keywords: 'গোপনীয়তা নীতিমালা শর্তাবলি প্রাইভেসি পলিসি privacy policy terms',
    icon: <ShieldCheck className="w-4 h-4" />,
  },
];

const POPULAR_CHIPS = [
  'আয়াতুল কুরসী',
  'তাশাহহুদ',
  'দোয়ায়ে কুনূত',
  'ঈদের নামাজ',
  'তাহাজ্জুদ',
  'ইসতিখারা',
  'সায়্যিদুল ইস্তিগফার',
  'নিয়ত',
];

function loadRecentQueries(): string[] {
  try {
    const raw = localStorage.getItem(SEARCH_HISTORY_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed)
      ? parsed.filter((x): x is string => typeof x === 'string').slice(0, 8)
      : [];
  } catch {
    return [];
  }
}

function saveRecentQuery(q: string): string[] {
  const clean = q.trim();
  if (clean.length < 2) return loadRecentQueries();
  const prev = loadRecentQueries().filter(
    (item) => item.toLowerCase() !== clean.toLowerCase()
  );
  const next = [clean, ...prev].slice(0, 8);
  try {
    localStorage.setItem(SEARCH_HISTORY_KEY, JSON.stringify(next));
  } catch {
    // ignore
  }
  return next;
}

function loadNumberArray(key: string): number[] {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((n): n is number => typeof n === 'number') : [];
  } catch {
    return [];
  }
}

export const GlobalSearchModal: React.FC<GlobalSearchModalProps> = ({
  isOpen,
  onClose,
  onNavigate,
  timeZone = 'Asia/Dhaka',
}) => {
  const [query, setQuery] = useState('');
  const [scope, setScope] = useState<SearchScope>('all');
  const [recentQueries, setRecentQueries] = useState<string[]>(() => loadRecentQueries());
  const [selectedIndex, setSelectedIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    void setNativeBannerSuppressedForModal(true);
    setRecentQueries(loadRecentQueries());
    setSelectedIndex(0);
    const timer = window.setTimeout(() => {
      inputRef.current?.focus();
    }, 60);
    return () => {
      window.clearTimeout(timer);
      void setNativeBannerSuppressedForModal(false);
    };
  }, [isOpen]);

  const personalSnapshot = useMemo(() => {
    if (!isOpen) {
      return {
        resume: null,
        quranBookmarks: [] as number[],
        duaFavorites: [] as string[],
        asmaFavorites: [] as number[],
        tasbihToday: 0,
      };
    }
    const resume = loadQuranResumeState();
    const quranBookmarks = loadNumberArray(QURAN_BOOKMARKS_KEY);
    const duaFavorites = loadDuaFavorites();
    const asmaFavorites = loadNumberArray(ASMA_FAVORITES_KEY);
    const tasbihStats = getTasbihSummaryStats(loadTasbihHistory(), timeZone);
    return {
      resume,
      quranBookmarks,
      duaFavorites,
      asmaFavorites,
      tasbihToday: tasbihStats.todayTotal,
    };
  }, [isOpen, timeZone]);

  const results = useMemo<SearchResultItem[]>(() => {
    if (!isOpen) return [];
    const q = query.trim().toLowerCase();
    const items: SearchResultItem[] = [];

    const bookmarkSet = new Set(personalSnapshot.quranBookmarks);
    const duaFavSet = new Set(personalSnapshot.duaFavorites);
    const asmaFavSet = new Set(personalSnapshot.asmaFavorites);

    // When query is empty, show rich Personal Shortcuts
    if (!q) {
      if (personalSnapshot.resume) {
        const r = personalSnapshot.resume;
        items.push({
          id: 'personal-resume',
          group: 'personal',
          badge: 'সর্বশেষ পাঠ (রিজিউম)',
          title: `সূরা ${r.lastReadSurahNameBn} · আয়াত ${toBengaliDigits(r.lastReadAyah)}`,
          subtitle: `${toBengaliDigits(r.lastReadTotalAyahs)} আয়াতের মধ্যে ${toBengaliDigits(
            Math.round((r.lastReadAyah / r.lastReadTotalAyahs) * 100)
          )}% সম্পন্ন`,
          isPersonalFavorite: true,
          tab: 'quran',
          navOptions: {surahId: r.lastReadSurahId, ayah: r.lastReadAyah},
          icon: <History className="w-4 h-4" />,
        });
      }

      for (const surahId of personalSnapshot.quranBookmarks.slice(0, 4)) {
        const s = QURAN_SURAHS.find((item) => item.id === surahId);
        if (s) {
          items.push({
            id: `personal-surah-${s.id}`,
            group: 'personal',
            badge: 'বুকমার্ক করা সূরা',
            title: `${toBengaliDigits(s.id)}. সূরা ${s.nameBn} (${s.nameAr})`,
            subtitle: `${s.meaningBn} · ${toBengaliDigits(s.totalAyahs)} আয়াত`,
            isPersonalFavorite: true,
            tab: 'quran',
            navOptions: {surahId: s.id},
            icon: <Bookmark className="w-4 h-4" />,
          });
        }
      }

      for (const duaId of personalSnapshot.duaFavorites.slice(0, 4)) {
        const d = DAILY_DUAS.find((item) => item.id === duaId);
        if (d) {
          items.push({
            id: `personal-dua-${d.id}`,
            group: 'personal',
            badge: 'প্রিয় দোয়া',
            title: d.titleBn,
            subtitle: `${d.category} · ${d.reference}`,
            isPersonalFavorite: true,
            tab: 'duas',
            navOptions: {searchQuery: d.titleBn},
            icon: <Heart className="w-4 h-4" />,
          });
        }
      }

      if (personalSnapshot.tasbihToday > 0) {
        items.push({
          id: 'personal-tasbih-today',
          group: 'personal',
          badge: 'আজকের জিকির লগ',
          title: `আজ মোট ${toBengaliDigits(personalSnapshot.tasbihToday)} বার তাসবিহ পড়েছেন`,
          subtitle: 'জিকির ও তাসবিহ কাউন্টারে যান',
          isPersonalFavorite: true,
          tab: 'tasbih',
          icon: <RotateCw className="w-4 h-4" />,
        });
      }

      return items.filter((item) => scope === 'all' || item.group === scope);
    }

    // Active query search
    // 1. Personal Resume & Bookmarks match
    if (
      personalSnapshot.resume &&
      (personalSnapshot.resume.lastReadSurahNameBn.toLowerCase().includes(q) ||
        'রিজিউম সর্বশেষ পঠিত resume'.includes(q))
    ) {
      const r = personalSnapshot.resume;
      items.push({
        id: 'match-resume',
        group: 'personal',
        badge: 'সর্বশেষ পাঠ (রিজিউম)',
        title: `সূরা ${r.lastReadSurahNameBn} · আয়াত ${toBengaliDigits(r.lastReadAyah)}`,
        subtitle: 'যেখান থেকে পড়া শেষ করেছিলেন সেখান থেকে চালিয়ে যান',
        isPersonalFavorite: true,
        tab: 'quran',
        navOptions: {surahId: r.lastReadSurahId, ayah: r.lastReadAyah},
        icon: <History className="w-4 h-4" />,
      });
    }

    // 2. All 114 Quran Surahs + embedded verses
    let quranMatches = 0;
    for (const s of QURAN_SURAHS) {
      const isBookmarked = bookmarkSet.has(s.id);
      const matchesMeta =
        s.nameBn.toLowerCase().includes(q) ||
        s.meaningBn.toLowerCase().includes(q) ||
        s.nameAr.includes(q) ||
        (s.featuredNote?.toLowerCase().includes(q) ?? false) ||
        toBengaliDigits(s.id) === q ||
        String(s.id) === q;

      if (matchesMeta) {
        items.push({
          id: `surah-${s.id}`,
          group: isBookmarked ? 'personal' : 'quran',
          badge: isBookmarked ? 'বুকমার্ক সূরা' : `সূরা ${toBengaliDigits(s.id)}`,
          title: `${toBengaliDigits(s.id)}. ${s.nameBn} (${s.nameAr})`,
          subtitle: `${s.meaningBn} · ${s.revelationType} · ${toBengaliDigits(s.totalAyahs)} আয়াত`,
          isPersonalFavorite: isBookmarked,
          tab: 'quran',
          navOptions: {surahId: s.id},
          icon: <BookOpen className="w-4 h-4" />,
        });
        quranMatches += 1;
      }

      if (s.verses && q.length >= 3 && quranMatches < 18) {
        for (const v of s.verses) {
          if (
            v.bengali.toLowerCase().includes(q) ||
            v.transliteration.toLowerCase().includes(q)
          ) {
            items.push({
              id: `ayah-${s.id}-${v.numberInSurah}`,
              group: 'quran',
              badge: `কুরআন · ${s.nameBn}:${toBengaliDigits(v.numberInSurah)}`,
              title: v.bengali.slice(0, 95) + (v.bengali.length > 95 ? '...' : ''),
              subtitle: `সূরা ${s.nameBn}, আয়াত ${toBengaliDigits(v.numberInSurah)}`,
              tab: 'quran',
              navOptions: {surahId: s.id, ayah: v.numberInSurah},
              icon: <BookOpen className="w-4 h-4" />,
            });
            quranMatches += 1;
            break;
          }
        }
      }
    }

    // 3. Daily Duas
    for (const d of DAILY_DUAS) {
      if (
        d.titleBn.toLowerCase().includes(q) ||
        d.meaningBn.toLowerCase().includes(q) ||
        d.pronunciationBn.toLowerCase().includes(q) ||
        d.category.toLowerCase().includes(q) ||
        d.reference.toLowerCase().includes(q) ||
        d.arabic.includes(q)
      ) {
        const isFav = duaFavSet.has(d.id);
        items.push({
          id: `dua-${d.id}`,
          group: isFav ? 'personal' : 'duas',
          badge: isFav ? 'প্রিয় দোয়া' : d.category,
          title: d.titleBn,
          subtitle: d.meaningBn.slice(0, 90) + (d.meaningBn.length > 90 ? '...' : ''),
          isPersonalFavorite: isFav,
          tab: 'duas',
          navOptions: {searchQuery: d.titleBn},
          icon: <HandHeart className="w-4 h-4" />,
        });
      }
    }

    // 3b. 18 Chronological Salah Duas (নামাজ শিক্ষা)
    for (const sd of SALAH_DUAS) {
      if (
        sd.titleBn.toLowerCase().includes(q) ||
        sd.timingBn.toLowerCase().includes(q) ||
        sd.pronunciationBn.toLowerCase().includes(q) ||
        sd.meaningBn.toLowerCase().includes(q) ||
        sd.phase.toLowerCase().includes(q) ||
        sd.reference.toLowerCase().includes(q) ||
        (sd.noteBn?.toLowerCase().includes(q) ?? false) ||
        sd.arabic.includes(q)
      ) {
        items.push({
          id: `salah-dua-${sd.id}`,
          group: 'duas',
          badge: `নামাজের দোয়া · ${sd.phase}`,
          title: `${toBengaliDigits(sd.order)}. ${sd.titleBn}`,
          subtitle: `${sd.timingBn} · ${sd.reference}`,
          tab: 'salahguide',
          navOptions: {
            subTab: 'salah-duas',
            searchQuery: sd.titleBn,
          },
          icon: <BookOpen className="w-4 h-4" />,
        });
      }
    }

    // 4. Morning & Evening Adhkar (29)
    for (const a of [...MORNING_ADHKAR, ...EVENING_ADHKAR]) {
      if (
        a.titleBn.toLowerCase().includes(q) ||
        a.meaningBn.toLowerCase().includes(q) ||
        a.virtueBn.toLowerCase().includes(q)
      ) {
        items.push({
          id: `adhkar-${a.id}`,
          group: 'duas',
          badge: a.period === 'morning' ? 'সকালের আযকার' : 'সন্ধ্যার আযকার',
          title: a.titleBn,
          subtitle: a.virtueBn,
          tab: 'adhkar',
          icon: <Sunrise className="w-4 h-4" />,
        });
      }
    }

    // 5. Zikr Presets
    for (const z of ZIKR_PRESETS) {
      if (
        z.titleBn.toLowerCase().includes(q) ||
        z.meaningBn.toLowerCase().includes(q)
      ) {
        items.push({
          id: `zikr-${z.id}`,
          group: 'duas',
          badge: 'তাসবিহ যিকির',
          title: `${z.titleBn} (${z.arabic})`,
          subtitle: z.meaningBn,
          tab: 'tasbih',
          icon: <RotateCw className="w-4 h-4" />,
        });
      }
    }

    // 6. Asma ul Husna (99 Names)
    for (const name of ASMA_UL_HUSNA) {
      if (
        name.transliterationBn.toLowerCase().includes(q) ||
        name.meaningBn.toLowerCase().includes(q) ||
        name.arabic.includes(q)
      ) {
        const isFav = asmaFavSet.has(name.number);
        items.push({
          id: `asma-${name.number}`,
          group: isFav ? 'personal' : 'knowledge',
          badge: isFav ? 'প্রিয় নাম · আসমাউল হুসনা' : `আল্লাহর নাম #${toBengaliDigits(name.number)}`,
          title: `${name.transliterationBn} (${name.arabic})`,
          subtitle: name.meaningBn,
          isPersonalFavorite: isFav,
          tab: 'asmaulhusna',
          navOptions: {searchQuery: name.transliterationBn},
          icon: <Sparkles className="w-4 h-4" />,
        });
      }
    }

    // 6b. Islamic Baby Names
    for (const bName of ISLAMIC_BABY_NAMES) {
      if (
        bName.nameBn.toLowerCase().includes(q) ||
        bName.meaningBn.toLowerCase().includes(q) ||
        bName.nameAr.includes(q)
      ) {
        items.push({
          id: `babyname-${bName.id}`,
          group: 'knowledge',
          badge: `শিশুর নাম · ${bName.gender === 'boy' ? 'বালক' : 'বালিকা'}`,
          title: `${bName.nameBn} (${bName.nameAr})`,
          subtitle: `অর্থ: ${bName.meaningBn} · ${bName.category}`,
          tab: 'babynames',
          navOptions: {searchQuery: bName.nameBn},
          icon: <Baby className="w-4 h-4" />,
        });
      }
    }

    for (const f of MARITAL_FOUNDATIONS) {
      if (
        f.titleBn.toLowerCase().includes(q) ||
        f.summaryBn.toLowerCase().includes(q) ||
        f.detailedGuideBn.some((p) => p.toLowerCase().includes(q)) ||
        f.practicalTipBn.toLowerCase().includes(q)
      ) {
        items.push({
          id: `marital-f-${f.id}`,
          group: 'knowledge',
          badge: `আদর্শ দাম্পত্য · ${f.tagBn}`,
          title: f.titleBn,
          subtitle: f.summaryBn.slice(0, 85) + (f.summaryBn.length > 85 ? '...' : ''),
          tab: 'marital',
          navOptions: {searchQuery: f.titleBn},
          icon: <HeartHandshake className="w-4 h-4" />,
        });
      }
    }

    for (const r of SPOUSE_RIGHTS) {
      if (
        r.titleBn.toLowerCase().includes(q) ||
        r.summaryBn.toLowerCase().includes(q) ||
        r.modernPitfallBn.toLowerCase().includes(q) ||
        r.islamicSolutionBn.toLowerCase().includes(q)
      ) {
        items.push({
          id: `marital-r-${r.id}`,
          group: 'knowledge',
          badge: r.category,
          title: r.titleBn,
          subtitle: r.summaryBn.slice(0, 85) + (r.summaryBn.length > 85 ? '...' : ''),
          tab: 'marital',
          navOptions: {searchQuery: r.titleBn},
          icon: <Scale className="w-4 h-4" />,
        });
      }
    }

    for (const c of MARITAL_CONFLICT_AND_MASAIL) {
      if (
        c.titleBn.toLowerCase().includes(q) ||
        c.modernRealityBn.toLowerCase().includes(q) ||
        c.solutionStepsBn.some((s) => s.toLowerCase().includes(q))
      ) {
        items.push({
          id: `marital-c-${c.id}`,
          group: 'knowledge',
          badge: `দাম্পত্য সমাধান · ${c.category}`,
          title: c.titleBn,
          subtitle: c.modernRealityBn.slice(0, 85) + (c.modernRealityBn.length > 85 ? '...' : ''),
          tab: 'marital',
          navOptions: {searchQuery: c.titleBn},
          icon: <HeartHandshake className="w-4 h-4" />,
        });
      }
    }

    for (const d of MARITAL_DUAS) {
      if (
        d.titleBn.toLowerCase().includes(q) ||
        d.pronunciationBn.toLowerCase().includes(q) ||
        d.meaningBn.toLowerCase().includes(q)
      ) {
        items.push({
          id: `marital-d-${d.id}`,
          group: 'duas',
          badge: 'দাম্পত্য দোয়া',
          title: d.titleBn,
          subtitle: d.meaningBn.slice(0, 85) + (d.meaningBn.length > 85 ? '...' : ''),
          tab: 'marital',
          navOptions: {searchQuery: d.titleBn},
          icon: <HandHeart className="w-4 h-4" />,
        });
      }
    }

    // 6c. Ruqyah & Peace Guide
    for (const rq of RUQYAH_ITEMS) {
      if (
        rq.titleBn.toLowerCase().includes(q) ||
        rq.meaningBn.toLowerCase().includes(q) ||
        rq.benefitBn.toLowerCase().includes(q) ||
        rq.category.toLowerCase().includes(q)
      ) {
        items.push({
          id: `ruqyah-${rq.id}`,
          group: 'duas',
          badge: `রুকইয়াহ · ${rq.category}`,
          title: rq.titleBn,
          subtitle: rq.meaningBn.slice(0, 85) + (rq.meaningBn.length > 85 ? '...' : ''),
          tab: 'ruqyah',
          navOptions: {searchQuery: rq.titleBn},
          icon: <HeartPulse className="w-4 h-4" />,
        });
      }
    }

    // 6d. Family Tarbiyah & Parents Rights
    for (const fg of FAMILY_GUIDE_ITEMS) {
      if (
        fg.titleBn.toLowerCase().includes(q) ||
        fg.summaryBn.toLowerCase().includes(q) ||
        fg.actionPointsBn.some((pt) => pt.toLowerCase().includes(q))
      ) {
        items.push({
          id: `family-g-${fg.id}`,
          group: 'knowledge',
          badge: `পারিবারিক গাইড · ${fg.category}`,
          title: fg.titleBn,
          subtitle: fg.summaryBn.slice(0, 85) + (fg.summaryBn.length > 85 ? '...' : ''),
          tab: 'family',
          navOptions: {searchQuery: fg.titleBn},
          icon: <Users className="w-4 h-4" />,
        });
      }
    }

    for (const fd of FAMILY_DUAS) {
      if (
        fd.titleBn.toLowerCase().includes(q) ||
        fd.meaningBn.toLowerCase().includes(q) ||
        fd.pronunciationBn.toLowerCase().includes(q)
      ) {
        items.push({
          id: `family-d-${fd.id}`,
          group: 'duas',
          badge: 'পারিবারিক দোয়া',
          title: fd.titleBn,
          subtitle: fd.meaningBn.slice(0, 85) + (fd.meaningBn.length > 85 ? '...' : ''),
          tab: 'family',
          navOptions: {searchQuery: fd.titleBn},
          icon: <HandHeart className="w-4 h-4" />,
        });
      }
    }

    // 6e. Kids Islamic Corner
    for (const kk of KIDS_KALIMAS) {
      if (
        kk.titleBn.toLowerCase().includes(q) ||
        kk.meaningBn.toLowerCase().includes(q) ||
        kk.kidLessonBn.toLowerCase().includes(q)
      ) {
        items.push({
          id: `kids-k-${kk.id}`,
          group: 'knowledge',
          badge: 'ছোটদের কালেমা',
          title: kk.titleBn,
          subtitle: kk.meaningBn.slice(0, 85) + (kk.meaningBn.length > 85 ? '...' : ''),
          tab: 'kids',
          navOptions: {searchQuery: kk.titleBn},
          icon: <Award className="w-4 h-4" />,
        });
      }
    }

    for (const ks of KIDS_STORIES) {
      if (
        ks.titleBn.toLowerCase().includes(q) ||
        ks.moralBn.toLowerCase().includes(q) ||
        ks.heroNameBn.toLowerCase().includes(q)
      ) {
        items.push({
          id: `kids-s-${ks.id}`,
          group: 'knowledge',
          badge: 'ছোটদের গল্প',
          title: ks.titleBn,
          subtitle: ks.moralBn.slice(0, 85) + (ks.moralBn.length > 85 ? '...' : ''),
          tab: 'kids',
          navOptions: {searchQuery: ks.titleBn},
          icon: <Award className="w-4 h-4" />,
        });
      }
    }

    for (const kss of KIDS_SHORT_SURAHS) {
      if (
        kss.titleBn.toLowerCase().includes(q) ||
        kss.meaningTitleBn.toLowerCase().includes(q) ||
        kss.benefitBn.toLowerCase().includes(q)
      ) {
        items.push({
          id: `kids-surah-${kss.id}`,
          group: 'knowledge',
          badge: 'ছোটদের সূরা',
          title: kss.titleBn,
          subtitle: kss.benefitBn.slice(0, 85) + (kss.benefitBn.length > 85 ? '...' : ''),
          tab: 'kids',
          navOptions: {searchQuery: kss.titleBn},
          icon: <BookOpen className="w-4 h-4" />,
        });
      }
    }

    for (const kd of KIDS_DAILY_DUAS) {
      if (
        kd.titleBn.toLowerCase().includes(q) ||
        kd.occasionBn.toLowerCase().includes(q) ||
        kd.meaningBn.toLowerCase().includes(q)
      ) {
        items.push({
          id: `kids-dua-${kd.id}`,
          group: 'duas',
          badge: `ছোটদের দোয়া · ${kd.occasionBn}`,
          title: kd.titleBn,
          subtitle: kd.meaningBn.slice(0, 85) + (kd.meaningBn.length > 85 ? '...' : ''),
          tab: 'kids',
          navOptions: {searchQuery: kd.titleBn},
          icon: <HandHeart className="w-4 h-4" />,
        });
      }
    }

    for (const kb of KIDS_ISLAM_BASICS) {
      if (
        kb.titleBn.toLowerCase().includes(q) ||
        kb.shortDescBn.toLowerCase().includes(q) ||
        kb.keyFactBn.toLowerCase().includes(q)
      ) {
        items.push({
          id: `kids-basic-${kb.id}`,
          group: 'knowledge',
          badge: `ছোটদের শিক্ষা · ${kb.group}`,
          title: kb.titleBn,
          subtitle: kb.shortDescBn.slice(0, 85) + (kb.shortDescBn.length > 85 ? '...' : ''),
          tab: 'kids',
          navOptions: {searchQuery: kb.titleBn},
          icon: <Sparkles className="w-4 h-4" />,
        });
      }
    }

    for (const ka of KIDS_ADAB_HABITS) {
      if (
        ka.titleBn.toLowerCase().includes(q) ||
        ka.duaOrSunnahBn.toLowerCase().includes(q) ||
        ka.explanationBn.toLowerCase().includes(q)
      ) {
        items.push({
          id: `kids-adab-${ka.id}`,
          group: 'knowledge',
          badge: `ছোটদের সুন্নাহ ও আদব${ka.category ? ` · ${ka.category}` : ''}`,
          title: ka.titleBn,
          subtitle: ka.explanationBn.slice(0, 85) + (ka.explanationBn.length > 85 ? '...' : ''),
          tab: 'kids',
          navOptions: {searchQuery: ka.titleBn},
          icon: <Sparkles className="w-4 h-4" />,
        });
      }
    }

    // 7. Masail, Seerah, Prophets, Hadiths
    for (const m of MASAIL_COLLECTION) {
      if (
        m.questionBn.toLowerCase().includes(q) ||
        m.answerBn.toLowerCase().includes(q) ||
        m.category.toLowerCase().includes(q)
      ) {
        items.push({
          id: `masail-${m.id}`,
          group: 'knowledge',
          badge: `মাসআলা · ${m.category}`,
          title: m.questionBn,
          subtitle: m.answerBn.slice(0, 90) + (m.answerBn.length > 90 ? '...' : ''),
          tab: 'masail',
          navOptions: {searchQuery: m.questionBn},
          icon: <BookMarked className="w-4 h-4" />,
        });
      }
    }

    for (const s of SEERAH_TIMELINE) {
      if (
        s.titleBn.toLowerCase().includes(q) ||
        s.summaryBn.toLowerCase().includes(q) ||
        s.era.toLowerCase().includes(q) ||
        s.locationBn.toLowerCase().includes(q) ||
        s.lessonBn.toLowerCase().includes(q)
      ) {
        items.push({
          id: `seerah-${s.id}`,
          group: 'knowledge',
          badge: `সীরাত · ${s.era}`,
          title: s.titleBn,
          subtitle: `${s.periodBn} · ${s.locationBn}`,
          tab: 'seerah',
          icon: <Milestone className="w-4 h-4" />,
        });
      }
    }

    for (const p of PROPHETS_BIO) {
      if (
        p.nameBn.toLowerCase().includes(q) ||
        p.nameAr.toLowerCase().includes(q) ||
        p.titleBn.toLowerCase().includes(q) ||
        p.summaryBn.toLowerCase().includes(q) ||
        p.communityBn.toLowerCase().includes(q) ||
        p.eraBn.toLowerCase().includes(q) ||
        p.miraclesBn.some((m) => m.toLowerCase().includes(q)) ||
        p.detailedStoryBn.some((para) => para.toLowerCase().includes(q))
      ) {
        items.push({
          id: `prophet-${p.id}`,
          group: 'knowledge',
          badge: 'নবীগণের জীবনী',
          title: `${p.nameBn} (${p.nameAr})`,
          subtitle: `${p.titleBn} · ${p.quranRef}`,
          tab: 'seerah',
          icon: <Milestone className="w-4 h-4" />,
        });
      }
    }

    for (const trait of SHAMAYEL_PROPHET_TRAITS) {
      if (
        trait.titleBn.toLowerCase().includes(q) ||
        trait.descriptionBn.toLowerCase().includes(q)
      ) {
        items.push({
          id: `shamayel-${trait.id}`,
          group: 'knowledge',
          badge: 'শামায়েলে নবী (সা.)',
          title: trait.titleBn,
          subtitle: trait.descriptionBn.slice(0, 85) + (trait.descriptionBn.length > 85 ? '...' : ''),
          tab: 'seerah',
          icon: <Sparkles className="w-4 h-4" />,
        });
      }
    }

    for (const member of PROPHET_FAMILY_MEMBERS) {
      if (
        member.nameBn.toLowerCase().includes(q) ||
        member.relationBn.toLowerCase().includes(q) ||
        member.highlightBn.toLowerCase().includes(q)
      ) {
        items.push({
          id: `prophet-family-${member.id}`,
          group: 'knowledge',
          badge: 'আহলে বাইত ও পরিবার',
          title: member.nameBn,
          subtitle: `${member.relationBn} · ${member.highlightBn.slice(0, 70)}`,
          tab: 'seerah',
          icon: <Heart className="w-4 h-4" />,
        });
      }
    }

    for (const sahabi of SAHABA_PROFILES) {
      if (
        sahabi.nameBn.toLowerCase().includes(q) ||
        sahabi.titleBn.toLowerCase().includes(q) ||
        sahabi.summaryBn.toLowerCase().includes(q)
      ) {
        items.push({
          id: `sahaba-${sahabi.id}`,
          group: 'knowledge',
          badge: 'বিশিষ্ট সাহাবী',
          title: sahabi.nameBn,
          subtitle: `${sahabi.titleBn} · ${sahabi.eraNoteBn}`,
          tab: 'seerah',
          icon: <Milestone className="w-4 h-4" />,
        });
      }
    }

    for (const place of SEERAH_HISTORICAL_PLACES) {
      if (
        place.nameBn.toLowerCase().includes(q) ||
        place.regionBn.toLowerCase().includes(q) ||
        place.significanceBn.toLowerCase().includes(q)
      ) {
        items.push({
          id: `seerah-place-${place.id}`,
          group: 'knowledge',
          badge: 'ঐতিহাসিক স্থান',
          title: place.nameBn,
          subtitle: `${place.regionBn} · ${place.significanceBn.slice(0, 75)}`,
          tab: 'seerah',
          icon: <MapPin className="w-4 h-4" />,
        });
      }
    }

    // 7b. Special Salah Guides & Salah Rules (বিশেষ নামাজের নিয়ম ও ফরজ-ওয়াজিব)
    for (const guide of SPECIAL_SALAH_GUIDES) {
      const stepsText = guide.steps.join(' ').toLowerCase();
      if (
        guide.titleBn.toLowerCase().includes(q) ||
        guide.rulingBn.toLowerCase().includes(q) ||
        guide.rakatSummaryBn.toLowerCase().includes(q) ||
        guide.reference.toLowerCase().includes(q) ||
        stepsText.includes(q) ||
        (guide.duaMeaningBn?.toLowerCase().includes(q) ?? false) ||
        (guide.duaPronunciationBn?.toLowerCase().includes(q) ?? false)
      ) {
        items.push({
          id: `special-salah-${guide.id}`,
          group: 'knowledge',
          badge: 'বিশেষ নামাজের নিয়ম',
          title: guide.titleBn,
          subtitle: `${guide.rulingBn} · ${guide.rakatSummaryBn}`,
          tab: 'salahguide',
          navOptions: {subTab: 'salah-special'},
          icon: <BookOpen className="w-4 h-4" />,
        });
      }
    }

    const salahRulesIndex = [
      {
        id: 'salah-rules-farz',
        title: 'নামাজের ১৪ ফরজ (বাইরে ৭টি ও ভেতরে ৭টি)',
        subtitle: SALAH_FARZ_OUTSIDE.concat(SALAH_FARZ_INSIDE)
          .map((item) => item.title)
          .join(', '),
        keywords: `${SALAH_FARZ_OUTSIDE.map((i) => `${i.title} ${i.detail}`).join(' ')} ${SALAH_FARZ_INSIDE.map((i) => `${i.title} ${i.detail}`).join(' ')} নামাজের ফরজ সতর কিবলা তাকবীর কিয়াম কিরাত রুকু সিজদা আখেরি বৈঠক`,
      },
      {
        id: 'salah-rules-wajib',
        title: 'নামাজের ওয়াজিবসমূহ (১৪টি)',
        subtitle: 'সূরা ফাতিহা, সূরা মেলানো, তাদিলে আরকান, সাহু সিজদা ও সালাম',
        keywords: `${SALAH_WAJIB_LIST.join(' ')} নামাজের ওয়াজিব সাহু সিজদা কওমা জালসা বিতর কুনূত`,
      },
      {
        id: 'salah-rules-breakers',
        title: 'নামাজ ভঙ্গের কারণসমূহ (১৯টি)',
        subtitle: 'কথা বলা, আমলে কাসীর, খাওয়া-পান, অট্টহাসি ও ওজু ভঙ্গের বিধান',
        keywords: `${SALAH_BREAKERS.join(' ')} নামাজ ভঙ্গের কারণ নষ্ট হওয়া`,
      },
      {
        id: 'salah-rules-gender',
        title: 'পুরুষ ও নারীর নামাজের প্রামাণিক পার্থক্য',
        subtitle: 'তাকবীর, হাত বাঁধা, রুকু, সিজদা, বৈঠক ও আজান-ইকামতের নিয়ম',
        keywords: `${MEN_VS_WOMEN_SALAH.map((r) => `${r.topic} ${r.menBn} ${r.womenBn}`).join(' ')} পুরুষ নারী মহিলার নামাজ পার্থক্য`,
      },
    ];

    for (const rule of salahRulesIndex) {
      if (
        rule.title.toLowerCase().includes(q) ||
        rule.subtitle.toLowerCase().includes(q) ||
        rule.keywords.toLowerCase().includes(q)
      ) {
        items.push({
          id: rule.id,
          group: 'knowledge',
          badge: 'নামাজের নিয়মকানুন',
          title: rule.title,
          subtitle: rule.subtitle.slice(0, 95) + (rule.subtitle.length > 95 ? '...' : ''),
          tab: 'salahguide',
          navOptions: {subTab: 'salah-rules'},
          icon: <BookOpen className="w-4 h-4" />,
        });
      }
    }

    // 7c. Daily Sahih Hadiths (sahihHadiths.json + HADITH_COLLECTION + DAILY_HADITHS, deduplicated)
    const seenHadithArabicKeys = new Set<string>();

    for (const sh of DAILY_SAHIH_HADITHS) {
      if (
        sh.bangla.toLowerCase().includes(q) ||
        (sh.transliteration || '').toLowerCase().includes(q) ||
        sh.arabic.includes(q) ||
        sh.category.toLowerCase().includes(q) ||
        sh.narrator.toLowerCase().includes(q) ||
        sh.collection.toLowerCase().includes(q) ||
        sh.grade.toLowerCase().includes(q) ||
        sh.reference.toLowerCase().includes(q) ||
        sh.lessonBn.toLowerCase().includes(q)
      ) {
        const arabicKey = sh.arabic.trim().slice(0, 28);
        seenHadithArabicKeys.add(arabicKey);
        items.push({
          id: `daily-hadith-${sh.id}`,
          group: 'knowledge',
          badge: `ডেইলি হাদিস · ${sh.category}`,
          title: sh.bangla.slice(0, 95) + (sh.bangla.length > 95 ? '...' : ''),
          subtitle: `${sh.collection} · ${sh.grade} · ${sh.reference}`,
          tab: 'quizhadith',
          navOptions: {
            subTab: 'hadith',
            searchQuery: sh.bangla.slice(0, 42),
          },
          icon: <HelpCircle className="w-4 h-4" />,
        });
      }
    }

    for (const h of HADITH_COLLECTION) {
      const arabicKey = h.arabic.trim().slice(0, 28);
      if (seenHadithArabicKeys.has(arabicKey)) continue;
      if (
        h.bangla.toLowerCase().includes(q) ||
        h.transliteration.toLowerCase().includes(q) ||
        h.arabic.includes(q) ||
        h.category.toLowerCase().includes(q) ||
        h.narrator.toLowerCase().includes(q) ||
        h.collection.toLowerCase().includes(q) ||
        h.grade.toLowerCase().includes(q) ||
        h.reference.toLowerCase().includes(q) ||
        h.lessonBn.toLowerCase().includes(q)
      ) {
        seenHadithArabicKeys.add(arabicKey);
        items.push({
          id: `hadith-${h.id}`,
          group: 'knowledge',
          badge: `হাদীস · ${h.category}`,
          title: h.bangla.slice(0, 95) + (h.bangla.length > 95 ? '...' : ''),
          subtitle: `${h.collection} · ${h.grade} · ${h.reference}`,
          tab: 'quizhadith',
          navOptions: {
            subTab: 'hadith',
            searchQuery: h.bangla.slice(0, 45),
          },
          icon: <HelpCircle className="w-4 h-4" />,
        });
      }
    }

    for (const dh of DAILY_HADITHS) {
      const arabicKey = dh.arabic.trim().slice(0, 28);
      if (seenHadithArabicKeys.has(arabicKey)) continue;
      if (
        dh.textBn.toLowerCase().includes(q) ||
        dh.arabic.includes(q) ||
        dh.source.toLowerCase().includes(q)
      ) {
        seenHadithArabicKeys.add(arabicKey);
        items.push({
          id: `short-daily-hadith-${dh.source}`,
          group: 'knowledge',
          badge: 'ডেইলি হাদিস',
          title: dh.textBn.slice(0, 95) + (dh.textBn.length > 95 ? '...' : ''),
          subtitle: dh.source,
          tab: 'quizhadith',
          navOptions: {
            subTab: 'hadith',
            searchQuery: dh.textBn.slice(0, 32),
          },
          icon: <HelpCircle className="w-4 h-4" />,
        });
      }
    }

    // 8. App Tools & Modules
    for (const tool of APP_TOOLS_INDEX) {
      if (
        tool.title.toLowerCase().includes(q) ||
        tool.subtitle.toLowerCase().includes(q) ||
        tool.keywords.toLowerCase().includes(q)
      ) {
        items.push({
          id: `tool-${tool.id}`,
          group: 'knowledge',
          badge: 'অ্যাপ ফিচার ও টুল',
          title: tool.title,
          subtitle: tool.subtitle,
          tab: tool.id,
          icon: tool.icon,
        });
      }
    }

    const scoped = items.filter((item) => scope === 'all' || item.group === scope);
    // Prioritize personal favorites first
    scoped.sort((a, b) => Number(Boolean(b.isPersonalFavorite)) - Number(Boolean(a.isPersonalFavorite)));
    return scoped.slice(0, 35);
  }, [isOpen, query, scope, personalSnapshot]);

  const handleSelectItem = (item: SearchResultItem) => {
    if (query.trim().length >= 2) {
      setRecentQueries(saveRecentQuery(query));
    }
    onClose();
    onNavigate(item.tab, item.navOptions);
  };

  useEffect(() => {
    setSelectedIndex(0);
  }, [query, scope]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        setSelectedIndex((prev) =>
          results.length > 0 ? (prev + 1) % results.length : 0
        );
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setSelectedIndex((prev) =>
          results.length > 0 ? (prev - 1 + results.length) % results.length : 0
        );
      } else if (e.key === 'Enter' && results[selectedIndex]) {
        e.preventDefault();
        handleSelectItem(results[selectedIndex]);
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, onClose, results, selectedIndex]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center bg-black/55 backdrop-blur-sm p-3 sm:p-6 pt-8 sm:pt-14"
      role="dialog"
      aria-modal="true"
      aria-label="পার্সোনাল গ্লোবাল সার্চ"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl rounded-3xl border border-stone-200 dark:border-emerald-900 bg-white dark:bg-[#121C19] text-stone-900 dark:text-stone-100 shadow-2xl overflow-hidden flex flex-col max-h-[84vh]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Search Input Header */}
        <div className="p-4 border-b border-stone-100 dark:border-emerald-950/70 space-y-3">
          <div className="flex items-center gap-2.5">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-emerald-700 dark:text-emerald-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                ref={inputRef}
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="সূরা, দোয়া, নামাজের নিয়ম, হাদিস, মাসআলা বা বুকমার্ক খুঁজুন..."
                className="w-full min-h-[46px] pl-10 pr-9 rounded-2xl border border-stone-200 dark:border-emerald-900/70 bg-stone-50 dark:bg-[#0F1815] text-sm text-stone-900 dark:text-stone-100 placeholder:text-stone-400 focus:outline-none focus:ring-2 focus:ring-emerald-600"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => setQuery('')}
                  aria-label="সার্চ লেখা মুছুন"
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-stone-400 hover:text-stone-600"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>
            <button
              type="button"
              onClick={onClose}
              className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-2xl border border-stone-200 dark:border-emerald-900/70 text-stone-500 hover:bg-stone-100 dark:hover:bg-emerald-950/50"
              aria-label="বন্ধ করুন"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Scope Filter Pills */}
          <div className="flex items-center gap-1.5 flex-wrap">
            {(
              [
                {id: 'all', label: 'সবগুলো'},
                {id: 'personal', label: 'আমার পার্সোনাল'},
                {id: 'quran', label: 'কুরআন (১১৪ সূরা)'},
                {id: 'duas', label: 'দোয়া ও আযকার'},
                {id: 'knowledge', label: 'মাসআলা ও টুলস'},
              ] as const
            ).map((pill) => (
              <button
                key={pill.id}
                type="button"
                onClick={() => setScope(pill.id)}
                className={`px-3 py-1 rounded-xl text-xs font-medium border transition-colors ${
                  scope === pill.id
                    ? 'bg-emerald-700 border-emerald-700 text-white'
                    : 'bg-stone-50 dark:bg-[#0F1815] border-stone-200 dark:border-emerald-900/70 text-stone-600 dark:text-stone-300'
                }`}
              >
                {pill.label}
              </button>
            ))}
          </div>
        </div>

        {/* Results / Suggestions Body */}
        <div className="overflow-y-auto p-4 space-y-5">
          {/* Recent & Popular Chips when query is empty */}
          {!query.trim() && (
            <div className="space-y-4">
              {recentQueries.length > 0 && (
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-xs text-stone-500 dark:text-stone-400">
                    <span className="font-semibold">সাম্প্রতিক অনুসন্ধান</span>
                    <button
                      type="button"
                      onClick={() => {
                        try {
                          localStorage.removeItem(SEARCH_HISTORY_KEY);
                        } catch {
                          // ignore
                        }
                        setRecentQueries([]);
                      }}
                      className="inline-flex items-center gap-1 text-[11px] hover:text-rose-600"
                    >
                      <Trash2 className="w-3 h-3" />
                      <span>ইতিহাস মুছুন</span>
                    </button>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {recentQueries.map((rq) => (
                      <button
                        key={rq}
                        type="button"
                        onClick={() => setQuery(rq)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-stone-100 dark:bg-[#0F1815] hover:bg-emerald-50 dark:hover:bg-emerald-950/50 text-xs text-stone-700 dark:text-stone-300 border border-stone-200/80 dark:border-emerald-950/70"
                      >
                        <History className="w-3 h-3 text-stone-400" />
                        <span>{rq}</span>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <div className="space-y-2">
                <p className="text-xs font-semibold text-stone-500 dark:text-stone-400">
                  দ্রুত খুঁজুন
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {POPULAR_CHIPS.map((chip) => (
                    <button
                      key={chip}
                      type="button"
                      onClick={() => setQuery(chip)}
                      className="px-3 py-1.5 rounded-xl bg-emerald-50/70 dark:bg-emerald-950/40 hover:bg-emerald-100 dark:hover:bg-emerald-900/50 text-xs font-medium text-emerald-800 dark:text-emerald-300 border border-emerald-200/70 dark:border-emerald-900/60"
                    >
                      {chip}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* Matched / Personal List */}
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs text-stone-500 dark:text-stone-400">
              <span className="font-semibold">
                {query.trim()
                  ? `অনুসন্ধানের ফলাফল (${toBengaliDigits(results.length)})`
                  : 'আপনার পার্সোনাল শর্টকাট'}
              </span>
              {results.length > 0 && (
                <span className="hidden sm:inline text-[11px]">
                  Enter চাপলে খোলা যাবে
                </span>
              )}
            </div>

            {results.length === 0 ? (
              <div className="rounded-2xl border border-stone-200/80 dark:border-emerald-950/60 p-8 text-center space-y-1.5">
                <Search className="w-8 h-8 text-stone-400 mx-auto" />
                <p className="text-sm font-semibold text-stone-800 dark:text-stone-200">
                  {query.trim()
                    ? 'কোনো ফলাফল পাওয়া যায়নি'
                    : 'এখনো কোনো বুকমার্ক বা রিজিউম সংরক্ষিত নেই'}
                </p>
                <p className="text-xs text-stone-500 dark:text-stone-400">
                  {query.trim()
                    ? 'অন্য কোনো বাংলা বা আরবি শব্দ লিখে চেষ্টা করুন।'
                    : 'ওপরের সার্চ বক্সে সূরা, দোয়া বা যেকোনো বিষয় লিখে খুঁজুন।'}
                </p>
              </div>
            ) : (
              <div className="space-y-1.5">
                {results.map((item, idx) => {
                  const active = idx === selectedIndex;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onMouseEnter={() => setSelectedIndex(idx)}
                      onClick={() => handleSelectItem(item)}
                      className={`w-full flex items-center justify-between gap-3 p-3 rounded-2xl border text-left transition-colors ${
                        active
                          ? 'bg-emerald-50 dark:bg-emerald-950/60 border-emerald-400 dark:border-emerald-700'
                          : 'bg-stone-50/70 dark:bg-[#0F1815] border-stone-200/70 dark:border-emerald-950/60 hover:bg-stone-100 dark:hover:bg-emerald-950/40'
                      }`}
                    >
                      <div className="flex items-start gap-3 min-w-0">
                        <span
                          className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 mt-0.5 ${
                            item.isPersonalFavorite
                              ? 'bg-amber-100 dark:bg-amber-950/70 text-amber-700 dark:text-amber-300'
                              : 'bg-emerald-100/80 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300'
                          }`}
                        >
                          {item.icon}
                        </span>
                        <div className="min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span
                              className={`text-[10px] font-semibold px-2 py-0.5 rounded-md ${
                                item.isPersonalFavorite
                                  ? 'bg-amber-100 dark:bg-amber-950/70 text-amber-800 dark:text-amber-200'
                                  : 'bg-stone-200/80 dark:bg-emerald-950 text-stone-700 dark:text-emerald-300'
                              }`}
                            >
                              {item.badge}
                            </span>
                          </div>
                          <p className="text-sm font-semibold text-stone-900 dark:text-stone-100 truncate mt-1">
                            {item.title}
                          </p>
                          <p className="text-xs text-stone-500 dark:text-stone-400 truncate">
                            {item.subtitle}
                          </p>
                        </div>
                      </div>
                      <ArrowRight className="w-4 h-4 text-stone-400 shrink-0" />
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
