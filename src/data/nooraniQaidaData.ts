export type MakhrajZoneId = 'jawf' | 'halq' | 'lisan' | 'shafatan' | 'khayshum';

export interface QaidaLetter {
  id: string;
  arabic: string;
  spokenArabic: string;
  nameBn: string;
  pronunciationBn: string;
  makhrajZone: MakhrajZoneId;
  makhrajBn: string;
  tipBn: string;
  sampleWordAr?: string;
  sampleWordBn?: string;
}

export interface QaidaExampleItem {
  id: string;
  arabic: string;
  spokenArabic: string;
  transliterationBn: string;
  meaningBn?: string;
  ruleBn: string;
  ayahAudioUrl?: string;
}

export interface QaidaLesson {
  id:
    | 'mufradat'
    | 'murakkabat'
    | 'similar_letters'
    | 'harakat'
    | 'tanween'
    | 'sukun_qalqalah'
    | 'tashdid_ghunnah'
    | 'noon_meem_rules'
    | 'madd'
    | 'takhti_spelling'
    | 'handwriting'
    | 'makhraj_map';
  order: number;
  titleBn: string;
  subtitleBn: string;
  introBn: string;
}

export interface MurakkabatFormRow {
  id: string;
  nameBn: string;
  isolated: string;
  initial: string;
  medial: string;
  final: string;
  spokenArabic: string;
  noteBn: string;
  nonConnectorLeft?: boolean;
}

export interface MurakkabatWordExample {
  id: string;
  letters: {ar: string; spoken: string; nameBn: string}[];
  joinedAr: string;
  spokenArabic: string;
  transliterationBn: string;
  meaningBn: string;
}

export interface SimilarLetterComparisonGroup {
  id: string;
  titleBn: string;
  focusBn: string;
  items: {
    id: string;
    arabic: string;
    spokenArabic: string;
    nameBn: string;
    makhrajHintBn: string;
    contrastWordAr: string;
    contrastWordBn: string;
  }[];
}

export interface TakhtiWordItem {
  id: string;
  fullWordAr: string;
  spokenArabic: string;
  transliterationBn: string;
  meaningBn: string;
  steps: {
    partAr: string;
    spokenArabic: string;
    spellingBn: string;
  }[];
  ayahAudioUrl?: string;
}

export interface TajweedQuizQuestion {
  id: string;
  promptBn: string;
  arabicExample: string;
  spokenArabic: string;
  correctOptionId: string;
  options: {id: string; labelBn: string}[];
  explanationBn: string;
}

export interface MakhrajZoneInfo {
  id: MakhrajZoneId;
  titleBn: string;
  arabicTitle: string;
  makhrajCountBn: string;
  descriptionBn: string;
  letters: string[];
  subPointsBn: string[];
  accentBg: string;
  accentText: string;
}

export const QAIDA_LESSONS: QaidaLesson[] = [
  {
    id: 'mufradat',
    order: 1,
    titleBn: 'হুরুফুল হিজা (২৯টি হরফ)',
    subtitleBn: 'আলিফ থেকে ইয়া — নাম ও উচ্চারণ',
    introBn:
      'প্রতিটি আরবি হরফে ট্যাপ করুন অথবা “সবগুলো ধারাবাহিকভাবে পড়ুন” চালু করে হাইলাইটিং অ্যানিমেশনসহ উচ্চারণ শিখুন।',
  },
  {
    id: 'murakkabat',
    order: 2,
    titleBn: 'মুরাক্কাবাত (যুক্তাক্ষরের রূপ)',
    subtitleBn: 'শুরু, মাঝ ও শেষ অবস্থায় হরফের রূপ',
    introBn:
      'কুরআনের শব্দে হরফগুলো একে অপরের সাথে যুক্ত হলে আকার বদলায়। প্রতিটি রূপ ও শব্দ গঠনের ধাপ ট্যাপ করে দেখুন।',
  },
  {
    id: 'similar_letters',
    order: 3,
    titleBn: 'একই রকম হরফের পার্থক্য',
    subtitleBn: 'ت/ط, ث/س/ص, ذ/ز/ظ, ق/ك, ح/ه তুলনা',
    introBn:
      'বাংলায় যেসব হরফের উচ্চারণ প্রায় কাছাকাছি শোনায়, পাশাপাশি অডিও শুনে তাদের সূক্ষ্ম পার্থক্য চিনে নিন।',
  },
  {
    id: 'harakat',
    order: 4,
    titleBn: 'হরকত (যবর, যের, পেশ)',
    subtitleBn: 'টান না দিয়ে দ্রুত ১ আলিফের কম উচ্চারণ',
    introBn:
      'যবর (َ) আ-কার, যের (ِ) ই-কার এবং পেশ (ُ) উ-কার ধ্বনি দেয়। যেকোনো হরফ বেছে নিজে মিলিয়ে শুনুন।',
  },
  {
    id: 'tanween',
    order: 5,
    titleBn: 'তানভীন (দুই যবর, যের, পেশ)',
    subtitleBn: 'শেষে নূন সাকিন যুক্ত ধ্বনি (আন, ইন, উন)',
    introBn:
      'তানভীন (ً ٍ ٌ) শব্দের শেষে আসে এবং এর উচ্চারণে একটি নূন সাকিন-এর ধ্বনি শোনা যায়।',
  },
  {
    id: 'sukun_qalqalah',
    order: 6,
    titleBn: 'জযম / সুকূন ও কলকলাহ',
    subtitleBn: 'থামা হরফ ও কুতুব জাদ্দিন (ق ط ب ج د)',
    introBn:
      'সাকিনযুক্ত (ْ) হরফ পূর্বের হরকতের সাথে মিলিয়ে পড়তে হয়। তবে ق ط ب ج د হরফে সাকিন হলে ধাক্কাসহ (কলকলাহ) পড়তে হয়।',
  },
  {
    id: 'tashdid_ghunnah',
    order: 7,
    titleBn: 'তাশদীদ ও ওয়াজিব গুন্নাহ',
    subtitleBn: 'দ্বিত্ব উচ্চারণ (ّ) এবং نّ ও مّ-এ নাকের সুর',
    introBn:
      'তাশদীদযুক্ত হরফ দুবার উচ্চারিত হয়—প্রথমবার থেমে এবং দ্বিতীয়বার হরকতসহ। نّ ও مّ হলে নাকের বাঁশি থেকে ১ আলিফ গুন্নাহ করতে হয়।',
  },
  {
    id: 'noon_meem_rules',
    order: 8,
    titleBn: 'নূন সাকিন ও মীম সাকিনের নিয়ম',
    subtitleBn: 'ইযহার, ইদগাম, ইকলাব ও ইখফা শিক্ষা',
    introBn:
      'তাজবিদের অন্যতম প্রধান ৪টি নিয়ম—ইযহার, ইদগাম, ইকলাব ও ইখফা কুরআনের উদাহরণ ও ক্বারীর তিলাওয়াতসহ শিখুন।',
  },
  {
    id: 'madd',
    order: 9,
    titleBn: 'মাদ্দ (দীর্ঘ টান শিক্ষা)',
    subtitleBn: '১ আলিফ, ৩–৪ আলিফ ও ৬ আলিফ টানের নিয়ম',
    introBn:
      'যবরের পর খালি আলিফ, যেরের পর ইয়া সাকিন ও পেশের পর ওয়াও সাকিন হলে ১ আলিফ মাদ্দ হয়। ~ চিহ্ন থাকলে ৩ থেকে ৬ আলিফ টানতে হয়।',
  },
  {
    id: 'takhti_spelling',
    order: 10,
    titleBn: 'তখতি ও বানান করে পড়া',
    subtitleBn: 'ধাপে ধাপে অক্ষর বানান করে কুরআনের শব্দ পড়া',
    introBn:
      '“বানান করে শুনুন” বাটনে চাপ দিলে প্রতিটি শব্দাংশ একে একে হাইলাইট হয়ে উচ্চারিত হবে এবং শেষে পুরো শব্দটি পড়া হবে।',
  },
  {
    id: 'handwriting',
    order: 11,
    titleBn: 'আঙুলে হরফ লেখা (ট্রেসিং)',
    subtitleBn: 'শিশুদের জন্য দাগের ওপর হাত ঘোরানোর অনুশীলন',
    introBn:
      'যেকোনো আরবি হরফ বেছে নিন এবং ডটেড গাইডের ওপর আঙুল বা মাউস ঘুরিয়ে আরবি লেখা ও উচ্চারণ অনুশীলন করুন।',
  },
  {
    id: 'makhraj_map',
    order: 12,
    titleBn: '১৭টি মাখরাজ ও পাঠভিত্তিক কুইজ',
    subtitleBn: 'ভিজ্যুয়াল ডায়াগ্রাম এবং শোনা ও তাজবিদ পরীক্ষা',
    introBn:
      'মুখ ও কণ্ঠনালীর ভিজ্যুয়াল মানচিত্রে ৫টি প্রধান অঞ্চল ও ১৭টি মাখরাজ দেখুন এবং শোনা-চেনা ও তাজবিদ কুইজে অংশ নিন।',
  },
];

export const MAKHRAJ_ZONES: MakhrajZoneInfo[] = [
  {
    id: 'jawf',
    titleBn: '১. আল-জাওফ (মুখের শূন্যস্থান)',
    arabicTitle: 'الْجَوْف',
    makhrajCountBn: '১টি মাখরাজ · মাদ্দের ৩ হরফ',
    descriptionBn:
      'মুখগহ্বর ও কণ্ঠনালীর ভেতরের ফাঁকা স্থান থেকে দীর্ঘ টান (মাদ্দ)-এর আওয়াজ বের হয়।',
    letters: ['ا', 'و', 'ي'],
    subPointsBn: ['যবরের বামে আলিফ, যেরের বামে ইয়া সাকিন, পেশের বামে ওয়াও সাকিন'],
    accentBg: 'bg-amber-50 dark:bg-amber-950/50 border-amber-200 dark:border-amber-900/70',
    accentText: 'text-amber-800 dark:text-amber-300',
  },
  {
    id: 'halq',
    titleBn: '২. আল-হালক (কণ্ঠনালী / গলা)',
    arabicTitle: 'الْحَلْق',
    makhrajCountBn: '৩টি মাখরাজ · ৬টি হরফ (ইযহারের হরফ)',
    descriptionBn:
      'কণ্ঠনালীর নিচ, মাঝ এবং ওপরের অংশ থেকে স্পষ্টভাবে ৬টি হরফ উচ্চারিত হয়।',
    letters: ['ء', 'ه', 'ع', 'ح', 'غ', 'خ'],
    subPointsBn: [
      'গলার শুরু (বুক সংলগ্ন): ء এবং ه',
      'গলার মাঝখান থেকে চেপে: ع এবং ح',
      'গলার শেষ (মুখের কাছাকাছি): غ এবং خ',
    ],
    accentBg: 'bg-emerald-50 dark:bg-emerald-950/50 border-emerald-200 dark:border-emerald-900/70',
    accentText: 'text-emerald-800 dark:text-emerald-300',
  },
  {
    id: 'lisan',
    titleBn: '৩. আল-লিসান (জিহ্বা)',
    arabicTitle: 'اللِّسَان',
    makhrajCountBn: '১০টি মাখরাজ · ১৮টি হরফ',
    descriptionBn:
      'জিহ্বার গোড়া, মধ্যভাগ, কিনারা এবং অগ্রভাগ তালু ও দাঁতের বিভিন্ন অংশে লেগে অধিকাংশ হরফ উচ্চারিত হয়।',
    letters: ['ق', 'ك', 'ج', 'ش', 'ي', 'ض', 'ل', 'ن', 'ر', 'ط', 'د', 'ت', 'ص', 'ز', 'س', 'ظ', 'ذ', 'ث'],
    subPointsBn: [
      'জিহ্বার গোড়া ও তালু: ق , ك',
      'জিহ্বার মাঝ ও উপরের তালু: ج , ش , ي',
      'জিহ্বার কিনারা ও উপরের মাড়ির দাঁত: ض',
      'জিহ্বার আগার কিনারা ও সামনের দাঁতের মাড়ি: ل , ن , ر',
      'জিহ্বার আগা ও সামনের উপরের দাঁতের গোড়া: ط , د , ت',
      'জিহ্বার আগা ও নিচের দাঁতের ভেতরের দিক: ص , ز , س (শিষযুক্ত)',
      'জিহ্বার ডগা ও সামনের উপরের দুই দাঁতের আগা: ظ , ذ , ث (নরম)',
    ],
    accentBg: 'bg-sky-50 dark:bg-sky-950/50 border-sky-200 dark:border-sky-900/70',
    accentText: 'text-sky-800 dark:text-sky-300',
  },
  {
    id: 'shafatan',
    titleBn: '৪. আশ-শাফাতান (দুই ঠোঁট)',
    arabicTitle: 'الشَّفَتَان',
    makhrajCountBn: '২টি মাখরাজ · ৪টি হরফ',
    descriptionBn:
      'দুই ঠোঁট একত্র করে অথবা নিচের ঠোঁটের পেট ও উপরের দাঁতের আগা ব্যবহার করে উচ্চারিত হয়।',
    letters: ['ف', 'و', 'ب', 'م'],
    subPointsBn: [
      'নিচের ঠোঁটের পেট ও উপরের সামনের দুই দাঁতের আগা: ف',
      'দুই ঠোঁট গোল করে (বাতাস রেখে): و',
      'দুই ঠোঁট মিলিয়ে: ب (ভেজা অংশ) ও م (শুকনা অংশ)',
    ],
    accentBg: 'bg-violet-50 dark:bg-violet-950/50 border-violet-200 dark:border-violet-900/70',
    accentText: 'text-violet-800 dark:text-violet-300',
  },
  {
    id: 'khayshum',
    titleBn: '৫. আল-খাইশূম (নাসিকামূল)',
    arabicTitle: 'الْخَيْشُوم',
    makhrajCountBn: '১টি মাখরাজ · গুন্নাহর স্থান',
    descriptionBn:
      'নাকের ভেতরের বাঁশি বা মূল অংশ থেকে গুন্নাহ (নাসিক্য সুর)-এর আওয়াজ বের হয়।',
    letters: ['نّ', 'مّ'],
    subPointsBn: ['নূন তাশদীদ (نّ), মীম তাশদীদ (مّ), ইখফা ও ইদগামে গুন্নাহ'],
    accentBg: 'bg-rose-50 dark:bg-rose-950/50 border-rose-200 dark:border-rose-900/70',
    accentText: 'text-rose-800 dark:text-rose-300',
  },
];

export const QAIDA_LETTERS: QaidaLetter[] = [
  {
    id: 'alif',
    arabic: 'ا',
    spokenArabic: 'أَلِفْ',
    nameBn: 'আলিফ',
    pronunciationBn: 'আলিফ',
    makhrajZone: 'jawf',
    makhrajBn: 'মুখগহ্বরের শূন্যস্থান থেকে (টানের ক্ষেত্রে) ও গলার শুরু (হামযাহ হলে)',
    tipBn: 'সোজা দাঁড়িয়ে থাকা হরফ; হরকত না থাকলে শুধু টানের কাজ করে।',
    sampleWordAr: 'أَحَدٌ',
    sampleWordBn: 'আহাদুন (এক)',
  },
  {
    id: 'ba',
    arabic: 'ب',
    spokenArabic: 'بَاءْ',
    nameBn: 'বা',
    pronunciationBn: 'বা',
    makhrajZone: 'shafatan',
    makhrajBn: 'দুই ঠোঁটের ভেজা অংশ একসাথে মিলিয়ে',
    tipBn: 'নিচে একটি নুকতা (বিন্দু) থাকে। কলকলাহর হরফ।',
    sampleWordAr: 'بِسْمِ',
    sampleWordBn: 'বিসমি (নামে)',
  },
  {
    id: 'ta',
    arabic: 'ت',
    spokenArabic: 'تَاءْ',
    nameBn: 'তা',
    pronunciationBn: 'তা (নরম বাংলা ত)',
    makhrajZone: 'lisan',
    makhrajBn: 'জিহ্বার আগা উপরের সামনের দুই দাঁতের গোড়ায় লাগিয়ে',
    tipBn: 'ওপরে দুটি নুকতা। ইংরেজি T-এর মতো শক্ত নয়, নরমভাবে পড়ুন।',
    sampleWordAr: 'تَبَّتْ',
    sampleWordBn: 'তাব্বাত',
  },
  {
    id: 'tha',
    arabic: 'ث',
    spokenArabic: 'ثَاءْ',
    nameBn: 'সা',
    pronunciationBn: 'সা (নরম, শিষ ছাড়া)',
    makhrajZone: 'lisan',
    makhrajBn: 'জিহ্বার ডগা সামনের উপরের দুই দাঁতের আগায় লাগিয়ে নরমভাবে',
    tipBn: 'ওপরে তিনটি নুকতা। বাংলা ছ/স-এর মতো শিস দেবেন না।',
    sampleWordAr: 'ثُمَّ',
    sampleWordBn: 'সুম্মা (অতঃপর)',
  },
  {
    id: 'jeem',
    arabic: 'ج',
    spokenArabic: 'جِيمْ',
    nameBn: 'জীম',
    pronunciationBn: 'জীম',
    makhrajZone: 'lisan',
    makhrajBn: 'জিহ্বার মধ্যভাগ সরাসরি উপরের তালুতে লাগিয়ে',
    tipBn: 'পেটের ভেতরে একটি নুকতা। শক্ত ‘জ’ ধ্বনি ও কলকলাহর হরফ।',
    sampleWordAr: 'جَاءَ',
    sampleWordBn: 'জা-আ (এলো)',
  },
  {
    id: 'ha',
    arabic: 'ح',
    spokenArabic: 'حَاءْ',
    nameBn: 'হা (বড় হা)',
    pronunciationBn: 'হা (গলা চেপে পরিষ্কার)',
    makhrajZone: 'halq',
    makhrajBn: 'কণ্ঠনালীর ঠিক মাঝখান থেকে একটু চেপে সূক্ষ্ম আওয়াজে',
    tipBn: 'কোনো নুকতা নেই। সাধারণ ‘হ’ নয়, গলার মাঝ থেকে বাতাসসহ বের হয়।',
    sampleWordAr: 'حَمْدُ',
    sampleWordBn: 'হামদু (প্রশংসা)',
  },
  {
    id: 'kha',
    arabic: 'خ',
    spokenArabic: 'خَاءْ',
    nameBn: 'খা',
    pronunciationBn: 'খ্বা (মোটা)',
    makhrajZone: 'halq',
    makhrajBn: 'কণ্ঠনালীর শেষ ভাগ (মুখের কাছাকাছি) থেকে একটু ঘর্ষণসহ মোটা করে',
    tipBn: 'ওপরে একটি নুকতা। সবসময় মোটা (তাফখীম) উচ্চারণ করতে হয়।',
    sampleWordAr: 'خَيْرٌ',
    sampleWordBn: 'খাইরুন (কল্যাণ)',
  },
  {
    id: 'dal',
    arabic: 'د',
    spokenArabic: 'دَالْ',
    nameBn: 'দাল',
    pronunciationBn: 'দাল (নরম বাংলা দ)',
    makhrajZone: 'lisan',
    makhrajBn: 'জিহ্বার আগা উপরের সামনের দুই দাঁতের গোড়ায় লাগিয়ে',
    tipBn: 'নুকতা নেই। বাংলা ‘দ’-এর মতো নরম; সাকিন হলে কলকলাহ হয়।',
    sampleWordAr: 'دِينِ',
    sampleWordBn: 'দীনি (দ্বীন)',
  },
  {
    id: 'dhal',
    arabic: 'ذ',
    spokenArabic: 'ذَالْ',
    nameBn: 'যাল',
    pronunciationBn: 'যাল (নরম)',
    makhrajZone: 'lisan',
    makhrajBn: 'জিহ্বার ডগা উপরের সামনের দুই দাঁতের আগায় লাগিয়ে নরমভাবে',
    tipBn: 'ওপরে একটি নুকতা। শিস দেওয়া যাবে না।',
    sampleWordAr: 'ذَٰلِكَ',
    sampleWordBn: 'যালিকা (ওটি)',
  },
  {
    id: 'ra',
    arabic: 'ر',
    spokenArabic: 'رَاءْ',
    nameBn: 'রা',
    pronunciationBn: 'রা',
    makhrajZone: 'lisan',
    makhrajBn: 'জিহ্বার আগার পিঠ উপরের দাঁতের মাড়িতে লাগিয়ে',
    tipBn: 'যবর বা পেশ থাকলে মোটা, যের থাকলে চিকন করে পড়া হয়।',
    sampleWordAr: 'رَبِّ',
    sampleWordBn: 'রাব্বি (প্রতিপালক)',
  },
  {
    id: 'zay',
    arabic: 'ز',
    spokenArabic: 'زَايْ',
    nameBn: 'যা (শিসযুক্ত)',
    pronunciationBn: 'যা / ঝা',
    makhrajZone: 'lisan',
    makhrajBn: 'জিহ্বার আগা নিচের সামনের দাঁতের ভেতরের পেটে লাগিয়ে',
    tipBn: 'ওপরে একটি নুকতা। ইংরেজি Z-এর মতো পরিষ্কার কম্পন ও শিস থাকবে।',
    sampleWordAr: 'زَكَاةً',
    sampleWordBn: 'যাকাতান (যাকাত)',
  },
  {
    id: 'seen',
    arabic: 'س',
    spokenArabic: 'سِينْ',
    nameBn: 'সীন',
    pronunciationBn: 'সীন',
    makhrajZone: 'lisan',
    makhrajBn: 'জিহ্বার আগা নিচের সামনের দাঁতের ভেতরের দিকের সাথে মিলিয়ে',
    tipBn: 'তিন দাঁতওয়ালা কিন্তু কোনো নুকতা নেই। পাতলা শিসের মতো ‘স’।',
    sampleWordAr: 'سَلَامٌ',
    sampleWordBn: 'সালামুন (শান্তি)',
  },
  {
    id: 'sheen',
    arabic: 'ش',
    spokenArabic: 'شِينْ',
    nameBn: 'শীন',
    pronunciationBn: 'শীন',
    makhrajZone: 'lisan',
    makhrajBn: 'জিহ্বার মধ্যভাগ উপরের তালুতে লাগিয়ে (বাতাস ছড়িয়ে)',
    tipBn: 'ওপরে তিনটি নুকতা। বাংলা ‘শ’-এর মতো।',
    sampleWordAr: 'شَمْسِ',
    sampleWordBn: 'শামসি (সূর্য)',
  },
  {
    id: 'sad',
    arabic: 'ص',
    spokenArabic: 'صَادْ',
    nameBn: 'সোয়াদ',
    pronunciationBn: 'সোয়াদ (মোটা স)',
    makhrajZone: 'lisan',
    makhrajBn: 'জিহ্বার আগা নিচের দাঁতের পেটে লাগিয়ে এবং জিহ্বার গোড়া উঁচু করে',
    tipBn: 'মুখ ভরে মোটা আওয়াজে উচ্চারিত শিসযুক্ত হরফ।',
    sampleWordAr: 'صِرَاطَ',
    sampleWordBn: 'সিরাতা (পথ)',
  },
  {
    id: 'dad',
    arabic: 'ض',
    spokenArabic: 'ضَادْ',
    nameBn: 'দোয়াদ',
    pronunciationBn: 'দোয়াদ (মোটা দ)',
    makhrajZone: 'lisan',
    makhrajBn: 'জিহ্বার কিনারা উপরের মাড়ির দাঁতের সাথে লাগিয়ে (ডান বা বাম দিক)',
    tipBn: 'ওপরে একটি নুকতা। বাংলা ‘জ’ নয়, ভারী দ-জাতীয় ধ্বনি।',
    sampleWordAr: 'ضَلَالٍ',
    sampleWordBn: 'দলা-লিন',
  },
  {
    id: 'ta_heavy',
    arabic: 'ط',
    spokenArabic: 'طَاءْ',
    nameBn: 'তোয়া',
    pronunciationBn: 'তোয়া (মোটা ত)',
    makhrajZone: 'lisan',
    makhrajBn: 'জিহ্বার আগা উপরের সামনের দাঁতের গোড়ায় এবং পেছন দিক তালুতে উঁচু করে',
    tipBn: 'খুবই ভারী ও মোটা হরফ। সাকিন অবস্থায় জোরালো কলকলাহ হয়।',
    sampleWordAr: 'طَيِّبًا',
    sampleWordBn: 'তাইয়্যিবান (পবিত্র)',
  },
  {
    id: 'dha_heavy',
    arabic: 'ظ',
    spokenArabic: 'ظَاءْ',
    nameBn: 'যোয়া',
    pronunciationBn: 'যোয়া (মোটা য)',
    makhrajZone: 'lisan',
    makhrajBn: 'জিহ্বার ডগা উপরের দুই দাঁতের আগায় ও জিহ্বার গোড়া উঁচু করে',
    tipBn: 'نরম কিন্তু মুখ ভরে মোটা করে উচ্চারণ করতে হয়।',
    sampleWordAr: 'ظُلُمَاتٍ',
    sampleWordBn: 'যুলুমাতিন (অন্ধকার)',
  },
  {
    id: 'ayn',
    arabic: 'ع',
    spokenArabic: 'عَيْنْ',
    nameBn: 'আইন',
    pronunciationBn: 'আইন (গলা থেকে)',
    makhrajZone: 'halq',
    makhrajBn: 'কণ্ঠনালীর ঠিক মাঝখান থেকে চেপে পরিষ্কার আওয়াজে',
    tipBn: 'নুকতা নেই। বাংলা ‘আ’ নয়, কণ্ঠের মাঝখান থেকে গম্ভীর ধ্বনি বের হয়।',
    sampleWordAr: 'عَلِيمٌ',
    sampleWordBn: 'আলীমুন (সর্বজ্ঞ)',
  },
  {
    id: 'ghayn',
    arabic: 'غ',
    spokenArabic: 'غَيْنْ',
    nameBn: 'গাইন',
    pronunciationBn: 'গ্বাইন (মোটা)',
    makhrajZone: 'halq',
    makhrajBn: 'কণ্ঠনালীর শেষ প্রান্ত (মুখের কাছাকাছি) থেকে গরগর ধ্বনিতে',
    tipBn: 'ওপরে একটি নুকতা। কুলি করার সময়ের মতো গলার ওপর দিক থেকে আসে।',
    sampleWordAr: 'غَفُورٌ',
    sampleWordBn: 'গাফূরুন (ক্ষমাশীল)',
  },
  {
    id: 'fa',
    arabic: 'ف',
    spokenArabic: 'فَاءْ',
    nameBn: 'ফা',
    pronunciationBn: 'ফা',
    makhrajZone: 'shafatan',
    makhrajBn: 'উপরের সামনের দুই দাঁতের আগা নিচের ঠোঁটের ভেতরের পেটে লাগিয়ে',
    tipBn: 'ওপরে একটি নুকতা। দুই ঠোঁট পুরো বন্ধ না করে বাতাস ছেড়ে ‘ফ’ বলুন।',
    sampleWordAr: 'فَلَقِ',
    sampleWordBn: 'ফালাকি (ভোর)',
  },
  {
    id: 'qaf',
    arabic: 'ق',
    spokenArabic: 'قَافْ',
    nameBn: 'ক্বফ',
    pronunciationBn: 'ক্বফ (গভীর ও মোটা ক)',
    makhrajZone: 'lisan',
    makhrajBn: 'জিহ্বার একেবারে গোড়া উপরের নরম তালুতে লাগিয়ে',
    tipBn: 'ওপরে দুটি নুকতা। কলকলাহর হরফ এবং গলার ভেতর থেকে মোটা ক।',
    sampleWordAr: 'قُلْ',
    sampleWordBn: 'ক্বুল (বলুন)',
  },
  {
    id: 'kaf',
    arabic: 'ك',
    spokenArabic: 'كَافْ',
    nameBn: 'কাফ',
    pronunciationBn: 'কাফ (পাতলা ক)',
    makhrajZone: 'lisan',
    makhrajBn: 'ق-এর একটু সামনে জিহ্বার গোড়া তালুতে লাগিয়ে পাতলা করে',
    tipBn: 'ক্বফ থেকে সামনে, তাই বাংলা ‘ক’-এর মতো পাতলা উচ্চারণ।',
    sampleWordAr: 'كِتَابٌ',
    sampleWordBn: 'কিতাবুন (কিতাব)',
  },
  {
    id: 'lam',
    arabic: 'ل',
    spokenArabic: 'لَامْ',
    nameBn: 'লাম',
    pronunciationBn: 'লাম',
    makhrajZone: 'lisan',
    makhrajBn: 'জিহ্বার ডগার কিনারা সামনের উপরের দাঁতের মাড়িতে লাগিয়ে',
    tipBn: 'নুকতা নেই। আল্লাহ শব্দে পূর্বে যবর/পেশ থাকলে লাম মোটা হয়।',
    sampleWordAr: 'لَهُ',
    sampleWordBn: 'লাহু (তাঁর জন্য)',
  },
  {
    id: 'meem',
    arabic: 'م',
    spokenArabic: 'مِيمْ',
    nameBn: 'মীম',
    pronunciationBn: 'মীম',
    makhrajZone: 'shafatan',
    makhrajBn: 'দুই ঠোঁটের শুকনা অংশ স্বাভাবিকভাবে মিলিয়ে',
    tipBn: 'তাশদীদ (مّ) বা ইখফা শাফাওয়ী হলে নাকের মাধ্যমে গুন্নাহ হয়।',
    sampleWordAr: 'مَلِكِ',
    sampleWordBn: 'মালিকি (অধিপতি)',
  },
  {
    id: 'noon',
    arabic: 'ن',
    spokenArabic: 'نُونْ',
    nameBn: 'নূন',
    pronunciationBn: 'নূন',
    makhrajZone: 'lisan',
    makhrajBn: 'জিহ্বার আগা উপরের দাঁতের মাড়িতে লাগিয়ে (গুন্নাহর সময় নাকসহ)',
    tipBn: 'ওপরে একটি নুকতা। সাকিন ও তানভীন হলে তাজবিদের গুরুত্বপূর্ণ নিয়ম আসে।',
    sampleWordAr: 'نَاسِ',
    sampleWordBn: 'নাসি (মানুষ)',
  },
  {
    id: 'waw',
    arabic: 'و',
    spokenArabic: 'وَاوْ',
    nameBn: 'ওয়াও',
    pronunciationBn: 'ওয়াও',
    makhrajZone: 'shafatan',
    makhrajBn: 'দুই ঠোঁট গোল করে সামনে বাড়িয়ে (ফাঁকা রেখে)',
    tipBn: 'বাংলা ‘ভ’ নয়, দুই ঠোঁট গোল করে ইংরেজি W-এর মতো ‘ওয়া’ বলুন।',
    sampleWordAr: 'وَقَبَ',
    sampleWordBn: 'ওয়াকাবা',
  },
  {
    id: 'ha_round',
    arabic: 'ه',
    spokenArabic: 'هَاءْ',
    nameBn: 'হা (গোল হা)',
    pronunciationBn: 'হা (বুক থেকে হালকা)',
    makhrajZone: 'halq',
    makhrajBn: 'কণ্ঠনালীর একেবারে শুরু (বুকের কাছাকাছি) থেকে গভীর ও প্রশস্ত বাতাসে',
    tipBn: 'ح থেকে আলাদা—এটি কণ্ঠের নিচ থেকে নরম ও উন্মুক্তভাবে উচ্চারিত হয়।',
    sampleWordAr: 'هُوَ',
    sampleWordBn: 'হুয়া (তিনি)',
  },
  {
    id: 'hamzah',
    arabic: 'ء',
    spokenArabic: 'هَمْزَةْ',
    nameBn: 'হামযাহ',
    pronunciationBn: 'হামযাহ',
    makhrajZone: 'halq',
    makhrajBn: 'কণ্ঠনালীর একেবারে নিচ থেকে ধাক্কাহীন স্পষ্ট আওয়াজে',
    tipBn: 'আলিফের ওপর বা নিচে হরকত/সাকিন থাকলে তাকে হামযাহ বলে।',
    sampleWordAr: 'إِنَّ',
    sampleWordBn: 'ইন্না (নিশ্চয়ই)',
  },
  {
    id: 'ya',
    arabic: 'ي',
    spokenArabic: 'يَاءْ',
    nameBn: 'ইয়া',
    pronunciationBn: 'ইয়া',
    makhrajZone: 'lisan',
    makhrajBn: 'জিহ্বার মধ্যভাগ উপরের তালুর কাছে তুলে (শক্ত স্পর্শ ছাড়া)',
    tipBn: 'নিচে দুটি নুকতা। পেশ/যেরের পর টান দেওয়ার ক্ষেত্রেও আসে।',
    sampleWordAr: 'يَوْمِ',
    sampleWordBn: 'ইয়াওমি (দিন)',
  },
];

export const TANWEEN_EXAMPLES: QaidaExampleItem[] = [
  {
    id: 'tn1',
    arabic: 'بً',
    spokenArabic: 'بًا',
    transliterationBn: 'বান (দুই যবর)',
    ruleBn: 'বা দুই যবর — বান',
  },
  {
    id: 'tn2',
    arabic: 'بٍ',
    spokenArabic: 'بٍ',
    transliterationBn: 'বিন (দুই যের)',
    ruleBn: 'বা দুই যের — বিন',
  },
  {
    id: 'tn3',
    arabic: 'بٌ',
    spokenArabic: 'بٌ',
    transliterationBn: 'বুন (দুই পেশ)',
    ruleBn: 'বা দুই পেশ — বুন',
  },
  {
    id: 'tn4',
    arabic: 'أَحَدٌ',
    spokenArabic: 'أَحَدٌ',
    transliterationBn: 'আহাদুন',
    meaningBn: 'একক (সূরা ইখলাস)',
    ruleBn: 'দাল দুই পেশ — দুন',
    ayahAudioUrl: 'https://cdn.islamic.network/quran/audio/128/ar.husary/6222.mp3',
  },
  {
    id: 'tn5',
    arabic: 'كِتَابًا',
    spokenArabic: 'كِتَابًا',
    transliterationBn: 'কিতাবান',
    meaningBn: 'লিখিত গ্রন্থ',
    ruleBn: 'বা দুই যবর — বান (থামলে ১ আলিফ মাদ্দ: কিতাবা)',
  },
  {
    id: 'tn6',
    arabic: 'يَوْمٍ',
    spokenArabic: 'يَوْمٍ',
    transliterationBn: 'ইয়াওমিন',
    meaningBn: 'এক দিন',
    ruleBn: 'মীম দুই যের — মিন',
  },
  {
    id: 'tn7',
    arabic: 'عَلِيمٌ حَكِيمٌ',
    spokenArabic: 'عَلِيمٌ حَكِيمٌ',
    transliterationBn: 'আলীমুন হাকীম',
    meaningBn: 'সর্বজ্ঞ ও প্রজ্ঞাময়',
    ruleBn: 'দুই পেশের পর ح থাকায় গুন্নাহ ছাড়া স্পষ্ট উচ্চারণ (ইযহার)',
  },
  {
    id: 'tn8',
    arabic: 'هُدًى لِّلْمُتَّقِينَ',
    spokenArabic: 'هُدًى لِلْمُتَّقِينَ',
    transliterationBn: 'হুদাল লিল মুত্তাক্বীন',
    meaningBn: 'মুত্তাকিদের জন্য পথনির্দেশ',
    ruleBn: 'দুই যবরের পর ل থাকায় ইদগাম বিলা গুন্নাহ',
  },
];

export const SUKUN_QALQALAH_EXAMPLES: QaidaExampleItem[] = [
  {
    id: 'sq1',
    arabic: 'أَبْ',
    spokenArabic: 'أَبْ',
    transliterationBn: 'আব্ (কলকলাহ)',
    ruleBn: 'ب-এ সাকিন থাকায় হালকা ধাক্কা দিয়ে পড়ুন',
  },
  {
    id: 'sq2',
    arabic: 'أَجْ',
    spokenArabic: 'أَجْ',
    transliterationBn: 'আজ্ (কলকলাহ)',
    ruleBn: 'ج-এ সাকিন থাকায় প্রতিধ্বনিসহ পড়ুন',
  },
  {
    id: 'sq3',
    arabic: 'أَدْ',
    spokenArabic: 'أَدْ',
    transliterationBn: 'আদ্ (কলকলাহ)',
    ruleBn: 'د-এ সাকিন — কলকলাহ',
  },
  {
    id: 'sq4',
    arabic: 'أَطْ',
    spokenArabic: 'أَطْ',
    transliterationBn: 'আত্ব্ (মোটা কলকলাহ)',
    ruleBn: 'ط-এ সাকিন — মোটা প্রতিধ্বনি',
  },
  {
    id: 'sq5',
    arabic: 'أَقْ',
    spokenArabic: 'أَقْ',
    transliterationBn: 'আক্ব্ (মোটা কলকলাহ)',
    ruleBn: 'ق-এ সাকিন — গভীর থেকে ধাক্কা',
  },
  {
    id: 'sq6',
    arabic: 'قُلْ هُوَ اللَّهُ أَحَدٌ',
    spokenArabic: 'قُلْ هُوَ اللَّهُ أَحَدٌ',
    transliterationBn: 'ক্বুল হুওয়াল্লা-হু আহাদ্',
    meaningBn: 'বলুন, তিনিই আল্লাহ একক',
    ruleBn: 'ল-এ সুকূন (قُلْ) এবং থামার কারণে د-এ বড় কলকলাহ',
    ayahAudioUrl: 'https://cdn.islamic.network/quran/audio/128/ar.husary/6222.mp3',
  },
  {
    id: 'sq7',
    arabic: 'لَمْ يَلِدْ وَلَمْ يُولَدْ',
    spokenArabic: 'لَمْ يَلِدْ وَلَمْ يُولَدْ',
    transliterationBn: 'লাম ইয়ালিদ ওয়া লাম ইয়ূলাদ্',
    meaningBn: 'তিনি কাউকে জন্ম দেননি ও কারও থেকে জন্ম নেননি',
    ruleBn: 'د-এ সুকূন ও থামার কারণে জোড়া কলকলাহ উদাহরণ',
    ayahAudioUrl: 'https://cdn.islamic.network/quran/audio/128/ar.husary/6224.mp3',
  },
];

export const TASHDID_GHUNNAH_EXAMPLES: QaidaExampleItem[] = [
  {
    id: 'tg1',
    arabic: 'إِنَّ',
    spokenArabic: 'إِنَّ',
    transliterationBn: 'ইন্-না (নাকের সুরে ধরে)',
    meaningBn: 'নিশ্চয়ই',
    ruleBn: 'نّ (নূন মুশাদ্দাদাহ) — ১ আলিফ পরিমাণ ওয়াজিব গুন্নাহ',
  },
  {
    id: 'tg2',
    arabic: 'ثُمَّ',
    spokenArabic: 'ثُمَّ',
    transliterationBn: 'সুম্-মা (নাকের সুরে ধরে)',
    meaningBn: 'অতঃপর',
    ruleBn: 'مّ (মীম মুশাদ্দাদাহ) — ১ আলিফ পরিমাণ ওয়াজিব গুন্নাহ',
  },
  {
    id: 'tg3',
    arabic: 'رَبِّ',
    spokenArabic: 'رَبِّ',
    transliterationBn: 'রাব্-বি',
    meaningBn: 'আমার প্রতিপালক',
    ruleBn: 'তাশদীদযুক্ত ب (গুন্নাহ নয়, দুইবার চাপ দিয়ে উচ্চারণ)',
  },
  {
    id: 'tg4',
    arabic: 'إِنَّا أَعْطَيْنَاكَ الْكَوْثَرَ',
    spokenArabic: 'إِنَّا أَعْطَيْنَاكَ الْكَوْثَرَ',
    transliterationBn: 'ইন্না- আ‘ত্বাইনা-কাল কাওসার',
    meaningBn: 'নিশ্চয়ই আমি আপনাকে কাওসার দান করেছি',
    ruleBn: 'نّ-এ গুন্নাহ ও ৩-৪ আলিফ মাদ্দে মুনফাসিল',
    ayahAudioUrl: 'https://cdn.islamic.network/quran/audio/128/ar.husary/6205.mp3',
  },
  {
    id: 'tg5',
    arabic: 'عَمَّ يَتَسَاءَلُونَ',
    spokenArabic: 'عَمَّ يَتَسَاءَلُونَ',
    transliterationBn: 'আম্মা ইয়াতাসা-আলূন',
    meaningBn: 'তারা পরস্পর কোন বিষয়ে জিজ্ঞাসাবাদ করছে?',
    ruleBn: 'مّ-এ ওয়াজিব গুন্নাহ ও পরবর্তী শব্দে ৪ আলিফ মাদ্দ',
    ayahAudioUrl: 'https://cdn.islamic.network/quran/audio/128/ar.husary/5673.mp3',
  },
];

export const MADD_EXAMPLES: QaidaExampleItem[] = [
  {
    id: 'md1',
    arabic: 'بَا · بِي · بُو',
    spokenArabic: 'بَا، بِي، بُو',
    transliterationBn: 'বা- · বী- · বূ- (১ আলিফ মাদ্দে আসলী)',
    ruleBn: 'যবর+আলিফ, যের+ইয়া সাকিন, পেশ+ওয়াও সাকিন = ১ আলিফ টান',
  },
  {
    id: 'md2',
    arabic: 'قَالَ · قِيلَ · يَقُولُ',
    spokenArabic: 'قَالَ، قِيلَ، يَقُولُ',
    transliterationBn: 'ক্বা-লা · ক্বী-লা · ইয়াক্বূ-লু',
    meaningBn: 'তিনি বললেন · বলা হলো · সে বলে',
    ruleBn: 'মাদ্দে আসলী (স্বাভাবিক ১ আলিফ টান)',
  },
  {
    id: 'md3',
    arabic: 'جَاءَ',
    spokenArabic: 'جَاءَ',
    transliterationBn: 'জা---আ (৪ আলিফ টান)',
    meaningBn: 'এসেছে',
    ruleBn: 'মাদ্দে মুত্তাসিল — একই শব্দে মাদ্দের পর হামযাহ (৪ আলিফ)',
  },
  {
    id: 'md4',
    arabic: 'إِذَا جَاءَ نَصْرُ اللَّهِ وَالْفَتْحُ',
    spokenArabic: 'إِذَا جَاءَ نَصْرُ اللَّهِ وَالْفَتْحُ',
    transliterationBn: 'ইযা- জা---আ নাসরুল্লাহি ওয়াল ফাতহ',
    meaningBn: 'যখন আসবে আল্লাহর সাহায্য ও বিজয়',
    ruleBn: 'إِذَا (১ আলিফ) ও جَاءَ (৪ আলিফ মাদ্দে মুত্তাসিল) ক্বারীর কণ্ঠে শুনুন',
    ayahAudioUrl: 'https://cdn.islamic.network/quran/audio/128/ar.husary/6214.mp3',
  },
  {
    id: 'md5',
    arabic: 'وَلَا الضَّالِّينَ',
    spokenArabic: 'وَلَا الضَّالِّينَ',
    transliterationBn: 'ওয়ালাদ-দোয়া------ল্লীন (৬ আলিফ)',
    meaningBn: 'এবং পথভ্রষ্টদের নয়',
    ruleBn: 'মাদ্দে লাযিম কালিমী মুসাক্কাল — মাদ্দের পর তাশদীদ (৬ আলিফ টান)',
  },
];

export const MURAKKABAT_FORMS: MurakkabatFormRow[] = [
  {
    id: 'mr_ba',
    nameBn: 'বা (ب)',
    isolated: 'ب',
    initial: 'بـ',
    medial: 'ـبـ',
    final: 'ـب',
    spokenArabic: 'بَاءْ',
    noteBn: 'নিচে ১ নুকতা — শুরু ও মাঝে ছোট দাঁতের মতো হয়',
  },
  {
    id: 'mr_jeem',
    nameBn: 'জীম (ج)',
    isolated: 'ج',
    initial: 'جـ',
    medial: 'ـجـ',
    final: 'ـج',
    spokenArabic: 'جِيمْ',
    noteBn: 'শুরু ও মাঝে নিচের গোল অংশ থাকে না, শুধু মাথা থাকে',
  },
  {
    id: 'mr_seen',
    nameBn: 'সীন (س)',
    isolated: 'س',
    initial: 'سـ',
    medial: 'ـسـ',
    final: 'ـس',
    spokenArabic: 'سِينْ',
    noteBn: '৩টি ছোট দাঁত রেখে পরের হরফে মিশে যায়',
  },
  {
    id: 'mr_ayn',
    nameBn: 'আইন (ع)',
    isolated: 'ع',
    initial: 'عـ',
    medial: 'ـعـ',
    final: 'ـع',
    spokenArabic: 'عَيْنْ',
    noteBn: 'মাঝখানে ও শেষে আইন-এর মাথা ভরাট ত্রিভুজের মতো দেখায়',
  },
  {
    id: 'mr_fa',
    nameBn: 'ফা (ف)',
    isolated: 'ف',
    initial: 'فـ',
    medial: 'ـفـ',
    final: 'ـف',
    spokenArabic: 'فَاءْ',
    noteBn: 'ওপরে ১ নুকতা — গোল মাথার নিচে গলা খোলা থাকে',
  },
  {
    id: 'mr_kaf',
    nameBn: 'কাফ (ك)',
    isolated: 'ك',
    initial: 'كـ',
    medial: 'ـكـ',
    final: 'ـك',
    spokenArabic: 'كَافْ',
    noteBn: 'শুরু ও মাঝে বাঁকা কোণ বিশিষ্ট রূপ নেয়',
  },
  {
    id: 'mr_lam',
    nameBn: 'লাম (ل)',
    isolated: 'ل',
    initial: 'لـ',
    medial: 'ـلـ',
    final: 'ـل',
    spokenArabic: 'لَامْ',
    noteBn: 'আলিফের মতো লম্বা হলেও পরের হরফের সাথে যুক্ত হয়',
  },
  {
    id: 'mr_meem',
    nameBn: 'মীম (م)',
    isolated: 'م',
    initial: 'مـ',
    medial: 'ـمـ',
    final: 'ـم',
    spokenArabic: 'مِيمْ',
    noteBn: 'ছোট গোল বৃত্তের মতো; শেষে নিচে লেজ নেমে আসে',
  },
  {
    id: 'mr_ha_round',
    nameBn: 'গোল হা (ه)',
    isolated: 'ه',
    initial: 'هـ',
    medial: 'ـهـ',
    final: 'ـه',
    spokenArabic: 'هَاءْ',
    noteBn: 'শুরুতে চোখের মতো, মাঝে প্রজাপতির মতো ও শেষে গোল হয়',
  },
  {
    id: 'mr_ya',
    nameBn: 'ইয়া (ي)',
    isolated: 'ي',
    initial: 'يـ',
    medial: 'ـيـ',
    final: 'ـي',
    spokenArabic: 'يَاءْ',
    noteBn: 'শুরু ও মাঝে নিচে ২ নুকতা থাকে, অনেকটা বা-এর মতো',
  },
  {
    id: 'mr_alif',
    nameBn: 'আলিফ (ا)',
    isolated: 'ا',
    initial: 'ا',
    medial: 'ـا',
    final: 'ـا',
    spokenArabic: 'أَلِفْ',
    noteBn: 'অসংযুক্ত হরফ — ডানে যুক্ত হয়, বামে কোনো হরফে যুক্ত হয় না',
    nonConnectorLeft: true,
  },
  {
    id: 'mr_dal',
    nameBn: 'দাল (د)',
    isolated: 'د',
    initial: 'د',
    medial: 'ـد',
    final: 'ـد',
    spokenArabic: 'دَالْ',
    noteBn: 'বামে যুক্ত হয় না; রেখা ধরে ডানে যুক্ত হতে পারে',
    nonConnectorLeft: true,
  },
  {
    id: 'mr_ra',
    nameBn: 'রা (ر)',
    isolated: 'ر',
    initial: 'ر',
    medial: 'ـر',
    final: 'ـر',
    spokenArabic: 'رَاءْ',
    noteBn: 'বামে যুক্ত হয় না — ধাল, যা ও ওয়াও-ও একই নিয়ম মানে',
    nonConnectorLeft: true,
  },
  {
    id: 'mr_waw',
    nameBn: 'ওয়াও (و)',
    isolated: 'و',
    initial: 'و',
    medial: 'ـو',
    final: 'ـو',
    spokenArabic: 'وَاوْ',
    noteBn: 'বামে যুক্ত হয় না; পরের হরফ আলাদা হয়ে শুরু হয়',
    nonConnectorLeft: true,
  },
];

export const MURAKKABAT_WORDS: MurakkabatWordExample[] = [
  {
    id: 'mw1',
    letters: [
      {ar: 'كَ', spoken: 'كَ', nameBn: 'কা'},
      {ar: 'تَ', spoken: 'تَ', nameBn: 'তা'},
      {ar: 'بَ', spoken: 'بَ', nameBn: 'বা'},
    ],
    joinedAr: 'كَتَبَ',
    spokenArabic: 'كَتَبَ',
    transliterationBn: 'কাতাবা',
    meaningBn: 'সে লিখেছে',
  },
  {
    id: 'mw2',
    letters: [
      {ar: 'عَ', spoken: 'عَ', nameBn: 'আ'},
      {ar: 'لِ', spoken: 'لِ', nameBn: 'লি'},
      {ar: 'مَ', spoken: 'مَ', nameBn: 'মা'},
    ],
    joinedAr: 'عَلِمَ',
    spokenArabic: 'عَلِمَ',
    transliterationBn: 'আলিমা',
    meaningBn: 'সে জেনেছে',
  },
  {
    id: 'mw3',
    letters: [
      {ar: 'حَ', spoken: 'حَ', nameBn: 'হা'},
      {ar: 'مِ', spoken: 'مِ', nameBn: 'মি'},
      {ar: 'دَ', spoken: 'دَ', nameBn: 'দা'},
    ],
    joinedAr: 'حَمِدَ',
    spokenArabic: 'حَمِدَ',
    transliterationBn: 'হামিদা',
    meaningBn: 'সে প্রশংসা করেছে',
  },
  {
    id: 'mw4',
    letters: [
      {ar: 'نَ', spoken: 'نَ', nameBn: 'না'},
      {ar: 'صَ', spoken: 'صَ', nameBn: 'স্বা'},
      {ar: 'رَ', spoken: 'رَ', nameBn: 'রা'},
    ],
    joinedAr: 'نَصَرَ',
    spokenArabic: 'نَصَرَ',
    transliterationBn: 'নাসারা',
    meaningBn: 'সে সাহায্য করেছে',
  },
  {
    id: 'mw5',
    letters: [
      {ar: 'جَ', spoken: 'جَ', nameBn: 'জা'},
      {ar: 'عَ', spoken: 'عَ', nameBn: 'আ'},
      {ar: 'لَ', spoken: 'لَ', nameBn: 'লা'},
    ],
    joinedAr: 'جَعَلَ',
    spokenArabic: 'جَعَلَ',
    transliterationBn: 'জাআলা',
    meaningBn: 'তিনি সৃষ্টি করেছেন / বানিয়েছেন',
  },
  {
    id: 'mw6',
    letters: [
      {ar: 'رَ', spoken: 'رَ', nameBn: 'রা'},
      {ar: 'سُ', spoken: 'سُ', nameBn: 'সু'},
      {ar: 'و', spoken: 'وَاوْ', nameBn: 'ওয়াও'},
      {ar: 'لٌ', spoken: 'لٌ', nameBn: 'লুন'},
    ],
    joinedAr: 'رَسُولٌ',
    spokenArabic: 'رَسُولٌ',
    transliterationBn: 'রাসূলুন',
    meaningBn: 'বার্তাবাহক (ر ও و বামে যুক্ত হয়নি)',
  },
];

export const SIMILAR_LETTER_GROUPS: SimilarLetterComparisonGroup[] = [
  {
    id: 'sim_ta_tta',
    titleBn: 'নরম ‘তা’ বনাম মোটা ‘তোয়া’',
    focusBn: 'ت হালকা ও পাতলা; ط জিহ্বার গোড়া তুলে মুখ ভরে মোটা হয়',
    items: [
      {
        id: 'sim_ta',
        arabic: 'ت',
        spokenArabic: 'تَاءْ',
        nameBn: 'তা (পাতলা)',
        makhrajHintBn: 'দাঁতের গোড়া থেকে নরম বাংলা ‘ত’-এর মতো',
        contrastWordAr: 'تِينِ',
        contrastWordBn: 'তীন (ডুমুর)',
      },
      {
        id: 'sim_tta',
        arabic: 'ط',
        spokenArabic: 'طَاءْ',
        nameBn: 'তোয়া (মোটা)',
        makhrajHintBn: 'মুখ ভরে ও জিহ্বার পেছন উঁচু করে ভারী',
        contrastWordAr: 'طِينٍ',
        contrastWordBn: 'ত্বীন (কাদামাটি)',
      },
    ],
  },
  {
    id: 'sim_sa_group',
    titleBn: '‘সা’, ‘সীন’ ও ‘সোয়াদ’-এর পার্থক্য',
    focusBn: 'ث শিস ছাড়া নরম; س পাতলা শিস; ص মোটা ও ভারী শিস',
    items: [
      {
        id: 'sim_tha',
        arabic: 'ث',
        spokenArabic: 'ثَاءْ',
        nameBn: 'সা (নরম)',
        makhrajHintBn: 'জিহ্বার ডগা সামনের দাঁতের আগায়, কোনো শিস নেই',
        contrastWordAr: 'ثُمَّ',
        contrastWordBn: 'সুম্মা (অতঃপর)',
      },
      {
        id: 'sim_seen',
        arabic: 'س',
        spokenArabic: 'سِينْ',
        nameBn: 'সীন (পাতলা শিস)',
        makhrajHintBn: 'নিচের দাঁতের ভেতর থেকে পরিষ্কার চিকন শিস',
        contrastWordAr: 'سَلَامٌ',
        contrastWordBn: 'সালামুন (শান্তি)',
      },
      {
        id: 'sim_sad',
        arabic: 'ص',
        spokenArabic: 'صَادْ',
        nameBn: 'সোয়াদ (মোটা শিস)',
        makhrajHintBn: 'জিহ্বার গোড়া উঁচু করে মুখ ভরে মোটা শিস',
        contrastWordAr: 'صِرَاطَ',
        contrastWordBn: 'সিরাতা (পথ)',
      },
    ],
  },
  {
    id: 'sim_za_group',
    titleBn: '‘যাল’, ‘যা’ ও ‘যোয়া’-এর পার্থক্য',
    focusBn: 'ذ শিসহীন নরম; ز কম্পনযুক্ত শিস; ظ মোটা ও নরম',
    items: [
      {
        id: 'sim_dhal',
        arabic: 'ذ',
        spokenArabic: 'ذَالْ',
        nameBn: 'যাল (নরম)',
        makhrajHintBn: 'জিহ্বার ডগা দাঁতের আগায় রেখে নরমভাবে',
        contrastWordAr: 'ذَٰلِكَ',
        contrastWordBn: 'যালিকা (ওটি)',
      },
      {
        id: 'sim_zay',
        arabic: 'ز',
        spokenArabic: 'زَايْ',
        nameBn: 'যা (শিসযুক্ত)',
        makhrajHintBn: 'ইংরেজি Z-এর মতো পরিষ্কার কম্পন ও শিস',
        contrastWordAr: 'زَكَاةً',
        contrastWordBn: 'যাকাতান (যাকাত)',
      },
      {
        id: 'sim_dha',
        arabic: 'ظ',
        spokenArabic: 'ظَاءْ',
        nameBn: 'যোয়া (মোটা)',
        makhrajHintBn: 'জিহ্বার ডগা দাঁতের আগায় রেখে ভারী ও মোটা',
        contrastWordAr: 'ظُلُمَاتٍ',
        contrastWordBn: 'যুলুমাতিন (অন্ধকার)',
      },
    ],
  },
  {
    id: 'sim_qaf_kaf',
    titleBn: 'মোটা ‘ক্বফ’ বনাম পাতলা ‘কাফ’',
    focusBn: 'ق গলার ভেতরের নরম তালু থেকে; ك একটু সামনে পাতলা তালু থেকে',
    items: [
      {
        id: 'sim_qaf',
        arabic: 'ق',
        spokenArabic: 'قَافْ',
        nameBn: 'ক্বফ (গভীর ও মোটা)',
        makhrajHintBn: 'জিহ্বার গোড়া পেছন তালুতে লাগিয়ে মোটা ক্ব',
        contrastWordAr: 'قَلْبٌ',
        contrastWordBn: 'ক্বালবুন (অন্তর)',
      },
      {
        id: 'sim_kaf',
        arabic: 'ك',
        spokenArabic: 'كَافْ',
        nameBn: 'কাফ (পাতলা)',
        makhrajHintBn: 'বাংলা ‘ক’-এর মতো সামনে থেকে পাতলা',
        contrastWordAr: 'كَلْبٌ',
        contrastWordBn: 'কালবুন (কুকুর — অর্থ বদলে যায়!)',
      },
    ],
  },
  {
    id: 'sim_ha_group',
    titleBn: 'গলার মাঝের ‘বড় হা’ বনাম বুকের ‘গোল হা’',
    focusBn: 'ح চেপে বাতাস বের করে; ه বুক থেকে হালকা খোলা আওয়াজে',
    items: [
      {
        id: 'sim_ha',
        arabic: 'ح',
        spokenArabic: 'حَاءْ',
        nameBn: 'বড় হা (ح)',
        makhrajHintBn: 'কণ্ঠনালীর মাঝখান চেপে তীক্ষ্ণ বাতাসে',
        contrastWordAr: 'حَمْدُ',
        contrastWordBn: 'হামদু (প্রশংসা)',
      },
      {
        id: 'sim_ha_round',
        arabic: 'ه',
        spokenArabic: 'هَاءْ',
        nameBn: 'গোল হা (ه)',
        makhrajHintBn: 'কণ্ঠের একেবারে নিচ থেকে নরম ও উন্মুক্ত',
        contrastWordAr: 'هُدًى',
        contrastWordBn: 'হুদান (পথনির্দেশ)',
      },
    ],
  },
  {
    id: 'sim_dal_dad',
    titleBn: 'নরম ‘দাল’ বনাম ভারী ‘দোয়াদ’',
    focusBn: 'د দাঁতের গোড়া থেকে নরম; ض জিহ্বার কিনারা মাড়িতে চেপে ভারী',
    items: [
      {
        id: 'sim_dal',
        arabic: 'د',
        spokenArabic: 'دَالْ',
        nameBn: 'দাল (নরম দ)',
        makhrajHintBn: 'বাংলা ‘দ’-এর মতো পাতলা উচ্চারণ',
        contrastWordAr: 'دِينِ',
        contrastWordBn: 'দীনি (দ্বীন)',
      },
      {
        id: 'sim_dad',
        arabic: 'ض',
        spokenArabic: 'ضَادْ',
        nameBn: 'দোয়াদ (মোটা দ)',
        makhrajHintBn: 'জিহ্বার পাশ উপরের মাড়ির দাঁতে চেপে ভারী ধ্বনি',
        contrastWordAr: 'ضَلَالٍ',
        contrastWordBn: 'দলা-লিন (পথভ্রষ্টতা)',
      },
    ],
  },
];

export const NOON_SAKIN_EXAMPLES: QaidaExampleItem[] = [
  {
    id: 'ns_izhar',
    arabic: 'فَصَلِّ لِرَبِّكَ وَانْحَرْ',
    spokenArabic: 'فَصَلِّ لِرَبِّكَ وَانْحَرْ',
    transliterationBn: 'ফাসাল্লি লিরাব্বিকা ওয়ানহার (ইযহার)',
    meaningBn: 'অতএব আপনার প্রতিপালকের উদ্দেশ্যে সালাত আদায় করুন এবং কুরবানি করুন',
    ruleBn: '১. ইযহার (৬ হরফ: ء ه ع ح غ خ) — وَانْحَرْ-এ নূন সাকিনের পর ح থাকায় গুন্নাহ ছাড়া স্পষ্ট উচ্চারণ',
    ayahAudioUrl: 'https://cdn.islamic.network/quran/audio/128/ar.husary/6206.mp3',
  },
  {
    id: 'ns_idgham_ghunnah',
    arabic: 'مَن يَقُولُ',
    spokenArabic: 'مَن يَقُولُ',
    transliterationBn: 'মাইঁ ইয়াক্বূলু (ইদগামে বা-গুন্নাহ)',
    meaningBn: 'যে বলে',
    ruleBn: '২ক. ইদগামে বা-গুন্নাহ (৪ হরফ: ي ن م و) — নূন সাকিনের পর ي থাকায় নাকের সুরে মিলিয়ে পড়ুন',
  },
  {
    id: 'ns_idgham_bila',
    arabic: 'وَلَمْ يَكُن لَّهُ كُفُوًا أَحَدٌ',
    spokenArabic: 'وَلَمْ يَكُن لَّهُ كُفُوًا أَحَدٌ',
    transliterationBn: 'ওয়া লাম ইয়াকুল লাহু কুফুওয়ান আহাদ্',
    meaningBn: 'এবং তাঁর সমতুল্য কেউই নেই',
    ruleBn: '২খ. ইদগামে বিলা-গুন্নাহ (ل ও ر) — يَكُن لَّهُ-তে নূন সাকিনের পর ل থাকায় গুন্নাহ ছাড়া মিলিয়ে পড়ুন; শেষে কُفُوًا أَحَدٌ-এ ইযহার',
    ayahAudioUrl: 'https://cdn.islamic.network/quran/audio/128/ar.husary/6225.mp3',
  },
  {
    id: 'ns_iqlab',
    arabic: 'كَلَّا ۖ لَيُنبَذَنَّ فِي الْحُطَمَةِ',
    spokenArabic: 'كَلَّا لَيُنبَذَنَّ فِي الْحُطَمَةِ',
    transliterationBn: 'কাল্লা- লাইয়ুম্বাযান্না ফিল হুত্বামাহ (ইকলাব)',
    meaningBn: 'কখনোই না, সে অবশ্যই নিক্ষিপ্ত হবে হুতামায়',
    ruleBn: '৩. ইকলাব (১ হরফ: ب) — নূন সাকিনের পর ب থাকায় নূন মীম (م)-এ রূপান্তরিত হয়ে গুন্নাহসহ পড়া হবে',
    ayahAudioUrl: 'https://cdn.islamic.network/quran/audio/128/ar.husary/6183.mp3',
  },
  {
    id: 'ns_ikhfa',
    arabic: 'مِن شَرِّ مَا خَلَقَ',
    spokenArabic: 'مِن شَرِّ مَا خَلَقَ',
    transliterationBn: 'মিং শাররি মা- খালাক্ব (ইখফা)',
    meaningBn: 'তিনি যা সৃষ্টি করেছেন তার অনিষ্ট থেকে',
    ruleBn: '৪. ইখফা (বাকি ১৫ হরফ: ت ث ج د ذ ز س ش ص ض ط ظ ف ق ك) — নূন সাকিনের পর ش থাকায় ১ আলিফ গোপন গুন্নাহ',
    ayahAudioUrl: 'https://cdn.islamic.network/quran/audio/128/ar.husary/6227.mp3',
  },
];

export const MEEM_SAKIN_EXAMPLES: QaidaExampleItem[] = [
  {
    id: 'ms_ikhfa',
    arabic: 'تَرْمِيهِم بِحِجَارَةٍ مِّن سِجِّيلٍ',
    spokenArabic: 'تَرْمِيهِم بِحِجَارَةٍ مِّن سِجِّيلٍ',
    transliterationBn: 'তারমীহিম্ বিহিজা-রাতিম্ মিং সিজ্জীল',
    meaningBn: 'তাদের ওপর পোড়ামাটির কঙ্কর নিক্ষেপ করেছিল',
    ruleBn: 'ইখফা শাফাওয়ী — মীম সাকিনের পর ب (تَرْمِيهِم بِحِجَارَةٍ) থাকায় ঠোঁট হালকা মিলিয়ে ১ আলিফ গুন্নাহ',
    ayahAudioUrl: 'https://cdn.islamic.network/quran/audio/128/ar.husary/6192.mp3',
  },
  {
    id: 'ms_idgham',
    arabic: 'لَهُم مَّغْفِرَةٌ',
    spokenArabic: 'لَهُم مَّغْفِرَةٌ',
    transliterationBn: 'লাহুম্ মাগফিরাতুন (ইদগামে শাফাওয়ী)',
    meaningBn: 'তাদের জন্য রয়েছে ক্ষমা',
    ruleBn: 'ইদগাম শাফাওয়ী — মীম সাকিনের পর আরেকটি م আসলে মিলিয়ে ১ আলিফ গুন্নাহ করতে হয়',
  },
  {
    id: 'ms_izhar',
    arabic: 'لَمْ يَلِدْ وَلَمْ يُولَدْ',
    spokenArabic: 'لَمْ يَلِدْ وَلَمْ يُولَدْ',
    transliterationBn: 'লাম ইয়ালিদ ওয়া লাম ইয়ূলাদ্ (ইযহারে শাফাওয়ী)',
    meaningBn: 'তিনি কাউকে জন্ম দেননি ও কারও থেকে জন্ম নেননি',
    ruleBn: 'ইযহার শাফাওয়ী — মীম সাকিনের পর ب ও م ছাড়া অন্য হরফ (ي) আসায় গুন্নাহ ছাড়া স্পষ্ট উচ্চারণ',
    ayahAudioUrl: 'https://cdn.islamic.network/quran/audio/128/ar.husary/6224.mp3',
  },
];

export const TAKHTI_WORDS: TakhtiWordItem[] = [
  {
    id: 'tk_bismi',
    fullWordAr: 'بِسْمِ',
    spokenArabic: 'بِسْمِ',
    transliterationBn: 'বিসমি',
    meaningBn: 'নামে (সূরা ফাতিহা ১:১)',
    steps: [
      {partAr: 'بِسْ', spokenArabic: 'بِسْ', spellingBn: 'বা যের সীন সাকিন = বিস্'},
      {partAr: 'مِ', spokenArabic: 'مِ', spellingBn: 'মীম যের = মি'},
    ],
  },
  {
    id: 'tk_hamdu',
    fullWordAr: 'حَمْدُ',
    spokenArabic: 'حَمْدُ',
    transliterationBn: 'হামদু',
    meaningBn: 'সমস্ত প্রশংসা',
    steps: [
      {partAr: 'حَمْ', spokenArabic: 'حَمْ', spellingBn: 'হা যবর মীম সাকিন = হাম্'},
      {partAr: 'دُ', spokenArabic: 'دُ', spellingBn: 'দাল পেশ = দু'},
    ],
  },
  {
    id: 'tk_rabbi',
    fullWordAr: 'رَبِّ',
    spokenArabic: 'رَبِّ',
    transliterationBn: 'রাব্বি',
    meaningBn: 'প্রতিপালক',
    steps: [
      {partAr: 'رَبْ', spokenArabic: 'رَبْ', spellingBn: 'রা যবর বা তাশদীদ = রাব্'},
      {partAr: 'بِ', spokenArabic: 'بِ', spellingBn: 'বা যের = বি'},
    ],
  },
  {
    id: 'tk_maliki',
    fullWordAr: 'مَلِكِ',
    spokenArabic: 'مَلِكِ',
    transliterationBn: 'মালিকি',
    meaningBn: 'অধিপতি / মালিক',
    steps: [
      {partAr: 'مَ', spokenArabic: 'مَ', spellingBn: 'মীম যবর = মা'},
      {partAr: 'لِ', spokenArabic: 'لِ', spellingBn: 'লাম যের = লি'},
      {partAr: 'كِ', spokenArabic: 'كِ', spellingBn: 'কাফ যের = কি'},
    ],
  },
  {
    id: 'tk_nabudu',
    fullWordAr: 'نَعْبُدُ',
    spokenArabic: 'نَعْبُدُ',
    transliterationBn: 'না‘বুদু',
    meaningBn: 'আমরা ইবাদত করি',
    steps: [
      {partAr: 'نَعْ', spokenArabic: 'نَعْ', spellingBn: 'নূন যবর আইন সাকিন = না‘'},
      {partAr: 'بُ', spokenArabic: 'بُ', spellingBn: 'বা পেশ = বু'},
      {partAr: 'دُ', spokenArabic: 'دُ', spellingBn: 'দাল পেশ = দু'},
    ],
  },
  {
    id: 'tk_ahadun',
    fullWordAr: 'أَحَدٌ',
    spokenArabic: 'أَحَدٌ',
    transliterationBn: 'আহাদুন',
    meaningBn: 'এক ও অদ্বিতীয় (সূরা ইখলাস)',
    steps: [
      {partAr: 'أَ', spokenArabic: 'أَ', spellingBn: 'হামযাহ যবর = আ'},
      {partAr: 'حَ', spokenArabic: 'حَ', spellingBn: 'হা যবর = হা'},
      {partAr: 'دٌ', spokenArabic: 'دٌ', spellingBn: 'দাল দুই পেশ = দুন'},
    ],
    ayahAudioUrl: 'https://cdn.islamic.network/quran/audio/128/ar.husary/6222.mp3',
  },
];

export const TAJWEED_QUIZ_QUESTIONS: TajweedQuizQuestion[] = [
  {
    id: 'tq1',
    promptBn: 'নিচের শব্দে দাল (د)-এর ওপর কোন নিয়ম প্রযোজ্য?',
    arabicExample: 'أَحَدْ',
    spokenArabic: 'أَحَدْ',
    correctOptionId: 'qalqalah',
    options: [
      {id: 'qalqalah', labelBn: 'কলকলাহ (প্রতিধ্বনি)'},
      {id: 'ghunnah', labelBn: 'ওয়াজিব গুন্নাহ'},
      {id: 'iqlab', labelBn: 'ইকলাব'},
      {id: 'madd_lazim', labelBn: '৬ আলিফ মাদ্দ'},
    ],
    explanationBn: 'ق ط ب ج د এই ৫টি হরফে সুকূন বা ওয়াকফ হলে কলকলাহ (হালকা ধাক্কা) হয়।',
  },
  {
    id: 'tq2',
    promptBn: 'إِنَّ শব্দে নূনের ওপর তাশদীদ (نّ) থাকায় কোন নিয়ম হবে?',
    arabicExample: 'إِنَّ',
    spokenArabic: 'إِنَّ',
    correctOptionId: 'ghunnah',
    options: [
      {id: 'izhar', labelBn: 'ইযহার (গুন্নাহ ছাড়া)'},
      {id: 'ghunnah', labelBn: 'ওয়াজিব গুন্নাহ (১ আলিফ নাকের সুর)'},
      {id: 'qalqalah', labelBn: 'কলকলাহ'},
      {id: 'bila', labelBn: 'ইদগাম বিলা গুন্নাহ'},
    ],
    explanationBn: 'نّ ও مّ হলো ওয়াজিব গুন্নাহর স্থান—নাকের বাঁশি থেকে ১ আলিফ ধরে পড়তে হয়।',
  },
  {
    id: 'tq3',
    promptBn: 'وَانْحَرْ-এ নূন সাকিনের পর ح আসায় এখানে কোন তাজবিদ নিয়ম হয়েছে?',
    arabicExample: 'وَانْحَرْ',
    spokenArabic: 'وَانْحَرْ',
    correctOptionId: 'izhar',
    options: [
      {id: 'ikhfa', labelBn: 'ইখফা'},
      {id: 'iqlab', labelBn: 'ইকলাব'},
      {id: 'izhar', labelBn: 'ইযহার (স্পষ্ট উচ্চারণ)'},
      {id: 'qalqalah', labelBn: 'কলকলাহ'},
    ],
    explanationBn: 'কণ্ঠনালীর ৬টি হরফ (ء ه ع ح غ خ)-এর কোনোটি নূন সাকিনের পর আসলে গুন্নাহ ছাড়া স্পষ্ট ইযহার হয়।',
  },
  {
    id: 'tq4',
    promptBn: 'لَيُنبَذَنَّ শব্দে নূন সাকিনের পর ب থাকায় কী নিয়ম হবে?',
    arabicExample: 'لَيُنبَذَنَّ',
    spokenArabic: 'لَيُنبَذَنَّ',
    correctOptionId: 'iqlab',
    options: [
      {id: 'iqlab', labelBn: 'ইকলাব (নূন মীম-এ বদলে গুন্নাহ)'},
      {id: 'izhar', labelBn: 'ইযহার'},
      {id: 'bila', labelBn: 'ইদগাম বিলা গুন্নাহ'},
      {id: 'madd', labelBn: 'মাদ্দে আসলী'},
    ],
    explanationBn: 'নূন সাকিন বা তানভীনের পর ب আসলে তা ছোট মীমে পরিবর্তন হয়ে গুন্নাহসহ পড়া হয় (ইকলাব)।',
  },
  {
    id: 'tq5',
    promptBn: 'مِن شَرِّ অংশে নূন সাকিনের পর ش থাকায় কোন নিয়ম প্রযোজ্য?',
    arabicExample: 'مِن شَرِّ',
    spokenArabic: 'مِن شَرِّ',
    correctOptionId: 'ikhfa',
    options: [
      {id: 'ikhfa', labelBn: 'ইখফা (নাকের সুরে গোপন করে)'},
      {id: 'izhar', labelBn: 'ইযহার'},
      {id: 'qalqalah', labelBn: 'কলকলাহ'},
      {id: 'idgham_la', labelBn: 'ইদগাম বিলা গুন্নাহ'},
    ],
    explanationBn: 'ইখফার ১৫টি হরফের অন্যতম হলো ش; তাই নূনের উচ্চারণ গোপন করে গুন্নাহসহ পড়তে হয়।',
  },
  {
    id: 'tq6',
    promptBn: 'مِن رَّبِّهِمْ শব্দে নূন সাকিনের পর ر থাকায় কোন তাজবিদ নিয়ম হবে?',
    arabicExample: 'مِن رَّبِّهِمْ',
    spokenArabic: 'مِن رَّبِّهِمْ',
    correctOptionId: 'idgham_bila',
    options: [
      {id: 'idgham_bi', labelBn: 'ইদগাম বা-গুন্নাহ'},
      {id: 'idgham_bila', labelBn: 'ইদগাম বিলা গুন্নাহ (গুন্নাহ ছাড়া মিলিয়ে পড়া)'},
      {id: 'iqlab', labelBn: 'ইকলাব'},
      {id: 'izhar', labelBn: 'ইযহার'},
    ],
    explanationBn: 'নূন সাকিন বা তানভীনের পর ل বা ر আসলে গুন্নাহ ছাড়া সরাসরি পরের হরফের সাথে মিলিয়ে পড়তে হয় (ইদগাম বিলা গুন্নাহ)।',
  },
  {
    id: 'tq7',
    promptBn: 'مَن يَقُولُ শব্দে নূন সাকিনের পর ي আসায় কী নিয়ম প্রযোজ্য?',
    arabicExample: 'مَن يَقُولُ',
    spokenArabic: 'مَن يَقُولُ',
    correctOptionId: 'idgham_bi',
    options: [
      {id: 'idgham_bi', labelBn: 'ইদগাম বা-গুন্নাহ (১ আলিফ গুন্নাহসহ মিলিয়ে পড়া)'},
      {id: 'izhar', labelBn: 'ইযহার'},
      {id: 'qalqalah', labelBn: 'কলকলাহ'},
      {id: 'idgham_bila', labelBn: 'ইদগাম বিলা গুন্নাহ'},
    ],
    explanationBn: 'ي ن م و (ইয়ানমূ) এই ৪টি হরফের কোনোটি নূন সাকিন বা তানভীনের পর আসলে গুন্নাহসহ মিলিয়ে পড়তে হয়।',
  },
  {
    id: 'tq8',
    promptBn: 'تَرْمِيهِم بِحِجَارَةٍ অংশে মীম সাকিনের পর ب থাকায় কোন নিয়ম হবে?',
    arabicExample: 'تَرْمِيهِم بِحِجَارَةٍ',
    spokenArabic: 'تَرْمِيهِم بِحِجَارَةٍ',
    correctOptionId: 'ikhfa_shafawi',
    options: [
      {id: 'ikhfa_shafawi', labelBn: 'ইখফায়ে শাফাবী (ঠোঁটে হালকা গুন্নাহ)'},
      {id: 'izhar_shafawi', labelBn: 'ইযহারে শাফাবী'},
      {id: 'qalqalah', labelBn: 'কলকলাহ'},
      {id: 'iqlab', labelBn: 'ইকলাব'},
    ],
    explanationBn: 'মীম সাকিনের (مْ) পর ب আসলে ঠোঁট দুটি হালকাভাবে চেপে ১ আলিফ গুন্নাহসহ পড়তে হয়—একে ইখফায়ে শাফাবী বলে।',
  },
  {
    id: 'tq9',
    promptBn: 'لَهُم مَّغْفِرَةٌ শব্দে মীম সাকিনের পর আরেকটি মীম (م) আসায় কী হবে?',
    arabicExample: 'لَهُم مَّغْفِرَةٌ',
    spokenArabic: 'لَهُم مَّغْفِرَةٌ',
    correctOptionId: 'idgham_shafawi',
    options: [
      {id: 'izhar_shafawi', labelBn: 'ইযহারে শাফাবী (গুন্নাহ ছাড়া)'},
      {id: 'idgham_shafawi', labelBn: 'ইদগামে শাফাবী (দুই মীম মিশে গুন্নাহসহ)'},
      {id: 'qalqalah', labelBn: 'কলকলাহ'},
      {id: 'ikhfa', labelBn: 'নূনের ইখফা'},
    ],
    explanationBn: 'মীম সাকিনের পর মীম আসলে উভয় মীম একত্রে তাশদীদযুক্ত হয়ে ১ আলিফ গুন্নাহসহ পড়া হয় (ইদগামে শাফাবী)।',
  },
  {
    id: 'tq10',
    promptBn: 'أَلَمْ تَرَ অংশে মীম সাকিনের পর ت আসায় কোন নিয়ম প্রযোজ্য?',
    arabicExample: 'أَلَمْ تَرَ',
    spokenArabic: 'أَلَمْ تَرَ',
    correctOptionId: 'izhar_shafawi',
    options: [
      {id: 'ikhfa_shafawi', labelBn: 'ইখফায়ে শাফাবী'},
      {id: 'idgham_shafawi', labelBn: 'ইদগামে শাফাবী'},
      {id: 'izhar_shafawi', labelBn: 'ইযহারে শাফাবী (গুন্নাহ ছাড়া স্পষ্ট)'},
      {id: 'madd_asli', labelBn: 'মাদ্দে আসলী'},
    ],
    explanationBn: 'মীম সাকিনের পর ب এবং م বাদে বাকি ২৬টি হরফের কোনোটি আসলে গুন্নাহ ছাড়া স্পষ্ট উচ্চারণ করতে হয় (ইযহারে শাফাবী)।',
  },
  {
    id: 'tq11',
    promptBn: 'قَالُوا শব্দে ক্বাফের পর আলিফ এবং লামের পর ওয়াও সাকিন থাকায় কত আলিফ টেনে পড়তে হবে?',
    arabicExample: 'قَالُوا',
    spokenArabic: 'قَالُوا',
    correctOptionId: 'madd_asli',
    options: [
      {id: 'madd_asli', labelBn: 'মাদ্দে আসলী / তবাঈ (১ আলিফ টান)'},
      {id: 'madd_lazim', labelBn: 'মাদ্দে লাযিম (৬ আলিফ)'},
      {id: 'no_madd', labelBn: 'কোনো টান নেই'},
      {id: 'qalqalah', labelBn: 'কলকলাহ'},
    ],
    explanationBn: 'যবরের পর খালি আলিফ, পেশের পর ওয়াও সাকিন ও যেরের পর ইয়া সাকিন—হামজা/সুকূন ছাড়া আসলে ১ আলিফ মাদ্দে আসলী হয়।',
  },
  {
    id: 'tq12',
    promptBn: 'جَاءَ শব্দে মাদ্দের হরফ (আলিফ) ও হামজা (ء) একই শব্দের ভেতর আসায় কোন মাদ্দ হবে?',
    arabicExample: 'جَاءَ',
    spokenArabic: 'جَاءَ',
    correctOptionId: 'madd_muttasil',
    options: [
      {id: 'madd_asli', labelBn: 'মাদ্দে আসলী (১ আলিফ)'},
      {id: 'madd_muttasil', labelBn: 'মাদ্দে ওয়াজিব মুত্তাসিল (৪-৫ আলিফ)'},
      {id: 'madd_munfasil', labelBn: 'মাদ্দে জায়েয মুনফাসিল'},
      {id: 'izhar', labelBn: 'ইযহার'},
    ],
    explanationBn: 'একই শব্দের মধ্যে মাদ্দের হরফের ঠিক পরেই হামজা আসলে তাকে মাদ্দে ওয়াজিব মুত্তাসিল বলে (৪-৫ আলিফ টান)।',
  },
  {
    id: 'tq13',
    promptBn: 'إِنَّا أَعْطَيْنَاكَ অংশে প্রথম শব্দের শেষে মাদ্দ ও পরের শব্দের শুরুতে হামজা থাকায় কোন মাদ্দ হয়েছে?',
    arabicExample: 'إِنَّا أَعْطَيْنَاكَ',
    spokenArabic: 'إِنَّا أَعْطَيْنَاكَ',
    correctOptionId: 'madd_munfasil',
    options: [
      {id: 'madd_muttasil', labelBn: 'মাদ্দে মুত্তাসিল'},
      {id: 'madd_munfasil', labelBn: 'মাদ্দে জায়েয মুনফাসিল (২ বা ৪-৫ আলিফ)'},
      {id: 'madd_lazim', labelBn: 'মাদ্দে লাযিম'},
      {id: 'iqlab', labelBn: 'ইকলাব'},
    ],
    explanationBn: 'মাদ্দের হরফ এক শব্দের শেষে এবং হামজা পরের শব্দের শুরুতে আলাদা হয়ে আসলে তাকে মাদ্দে জায়েয মুনফাসিল বলে।',
  },
  {
    id: 'tq14',
    promptBn: 'الضَّالِّينَ শব্দে মাদ্দের হরফের পর তাশদীদ (لّ) আসায় কত আলিফ টানতে হবে?',
    arabicExample: 'الضَّالِّينَ',
    spokenArabic: 'الضَّالِّينَ',
    correctOptionId: 'madd_lazim',
    options: [
      {id: 'madd_asli', labelBn: '১ আলিফ'},
      {id: 'madd_lazim', labelBn: 'মাদ্দে লাযিম (৬ আলিফ টান)'},
      {id: 'ghunnah', labelBn: 'শুধু গুন্নাহ'},
      {id: 'qalqalah', labelBn: 'কলকলাহ'},
    ],
    explanationBn: 'মাদ্দের হরফের পর আসলী সুকূন বা তাশদীদ আসলে মাদ্দে লাযিম হয় এবং তা সর্বাবস্থায় ৬ আলিফ টেনে পড়তে হয়।',
  },
  {
    id: 'tq15',
    promptBn: 'آمين বা الْمُسْتَقِيمْ-এর শেষে থামলে (ওয়াকফ করলে) যে মাদ্দ হয় তাকে কী বলে?',
    arabicExample: 'الْمُسْتَقِيمْ',
    spokenArabic: 'الْمُسْتَقِيمْ',
    correctOptionId: 'madd_arid',
    options: [
      {id: 'madd_arid', labelBn: 'মাদ্দে আরিদ লিস-সুকূন (২/৪/৬ আলিফ)'},
      {id: 'madd_muttasil', labelBn: 'মাদ্দে মুত্তাসিল'},
      {id: 'idgham', labelBn: 'ইদগাম'},
      {id: 'ikhfa', labelBn: 'ইখফা'},
    ],
    explanationBn: 'শব্দের শেষ অক্ষরে ওয়াকফের কারণে সাময়িক সুকূন হলে তার আগের মাদ্দের হরফে ২, ৪ বা ৬ আলিফ টানা যায় (মাদ্দে আরিদ)।',
  },
  {
    id: 'tq16',
    promptBn: 'خ ص ض غ ط ق ظ — এই ৭টি হরফকে তাজবিদে কী বলে এবং কীভাবে পড়তে হয়?',
    arabicExample: 'صِرَاطَ',
    spokenArabic: 'صِرَاطَ',
    correctOptionId: 'tafkheem',
    options: [
      {id: 'tafkheem', labelBn: 'হুরুফে মুস্তালিয়া (সবসময় মোটা বা পুর করে পড়া)'},
      {id: 'tarqeeq', labelBn: 'পাতলা বা বারীক করে পড়া'},
      {id: 'qalqalah', labelBn: 'কলকলাহ'},
      {id: 'shamsi', labelBn: 'হুরুফে শামসী'},
    ],
    explanationBn: '“খুসসা দগতিন কিয” (خ ص ض غ ط ق ظ) এই ৭টি হরফ সবসময় মুখ ভরে মোটা আওয়াজে (তাফখীম/পুর) পড়তে হয়।',
  },
  {
    id: 'tq17',
    promptBn: 'র-য়ের ওপর যবর বা পেশ থাকলে (যেমন: رَبِّ) র হরফটি কীভাবে পড়তে হবে?',
    arabicExample: 'رَبِّ',
    spokenArabic: 'رَبِّ',
    correctOptionId: 'ra_pur',
    options: [
      {id: 'ra_pur', labelBn: 'র মোটা (পুর/তাফখীম) করে পড়া'},
      {id: 'ra_barik', labelBn: 'র পাতলা (বারীক) করে পড়া'},
      {id: 'ghunnah', labelBn: 'নাকের সুরে গুন্নাহ করা'},
      {id: 'silent', labelBn: 'র উহ্য রাখা'},
    ],
    explanationBn: 'র হরফে যবর বা পেশ থাকলে মোটা করে পড়া হয়, আর র হরফে যের থাকলে (যেমন رِزْقًا) পাতলা বা বারীক করে পড়া হয়।',
  },
  {
    id: 'tq18',
    promptBn: 'عَبْدٌ ও يَجْعَلُونَ-এ যথাক্রমে ب ও ج সাকিনের ওপর কোন নিয়ম কার্যকর হয়?',
    arabicExample: 'يَجْعَلُونَ',
    spokenArabic: 'يَجْعَلُونَ',
    correctOptionId: 'qalqalah_sughra',
    options: [
      {id: 'qalqalah_sughra', labelBn: 'কলকলায়ে সুগরা (শব্দের মাঝে হালকা প্রতিধ্বনি)'},
      {id: 'izhar', labelBn: 'ইযহার'},
      {id: 'iqlab', labelBn: 'ইকলাব'},
      {id: 'madd_lazim', labelBn: '৬ আলিফ মাদ্দ'},
    ],
    explanationBn: 'ق ط ب ج د হরফ শব্দের মাঝখানে সাকিন হলে “কলকলায়ে সুগরা” এবং শব্দের শেষে ওয়াকফ করলে “কলকলায়ে কুবরা” হয়।',
  },
  {
    id: 'tq19',
    promptBn: 'الشَّمْسُ ও الرَّحْمٰنُ-এ আলিফ-লাম (ال)-এর লাম না পড়ে সরাসরি পরের হরফে তাশদীদ দিয়ে পড়া হয় কেন?',
    arabicExample: 'الشَّمْسُ',
    spokenArabic: 'الشَّمْسُ',
    correctOptionId: 'shamsi',
    options: [
      {id: 'qamari', labelBn: 'কামারী হরফ হওয়ায়'},
      {id: 'shamsi', labelBn: 'হুরুফে শামসী হওয়ায় লাম বিলীন হয়ে যায়'},
      {id: 'iqlab', labelBn: 'ইকলাবের কারণে'},
      {id: 'madd_arid', labelBn: 'মাদ্দে আরিদের কারণে'},
    ],
    explanationBn: 'শামসী ১৪টি হরফের আগে আলিফ-লাম আসলে লাম উচ্চারিত হয় না বরং পরের হরফে তাশদীদ হয়; আর কামারী ১৪ হরফে লাম স্পষ্ট পড়া হয় (যেমন الْقَمَرُ)।',
  },
  {
    id: 'tq20',
    promptBn: '“আল্লাহ” (اللّٰه) শব্দের লাম কখন মোটা (পুর) এবং কখন পাতলা (বারীক) পড়া হয়?',
    arabicExample: 'بِسْمِ اللّٰهِ / قُلْ هُوَ اللّٰهُ',
    spokenArabic: 'بِسْمِ اللّٰهِ',
    correctOptionId: 'lafz_allah',
    options: [
      {id: 'lafz_allah', labelBn: 'আগের হরফে যবর/পেশ থাকলে মোটা, আর যের থাকলে (যেমন بِسْمِ اللّٰهِ) পাতলা'},
      {id: 'always_thin', labelBn: 'সবসময় পাতলা'},
      {id: 'always_thick', labelBn: 'সবসময় মোটা'},
      {id: 'ghunnah', labelBn: 'নাকের সুরে গুন্নাহ'},
    ],
    explanationBn: 'শব্দের প্রথমদিকে বা যবর/পেশের পর আল্লাহ শব্দের লাম মোটা হয় (হুওয়াল্লা-হু), আর যেরের পর আসলে পাতলা হয় (বিসমিল্লা-হি)।',
  },
];

