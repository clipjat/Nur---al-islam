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
    | 'harakat'
    | 'tanween'
    | 'sukun_qalqalah'
    | 'tashdid_ghunnah'
    | 'madd'
    | 'makhraj_map';
  order: number;
  titleBn: string;
  subtitleBn: string;
  introBn: string;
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
    subtitleBn: 'আলিফ থেকে ইয়া — সঠিক নাম ও উচ্চারণ',
    introBn:
      'প্রতিটি আরবি হরফের ওপর ট্যাপ করলে শুদ্ধ উচ্চারণ শোনা যাবে এবং নিচে সেই হরফের উচ্চারণস্থল (মাখরাজ) দেখাবে।',
  },
  {
    id: 'harakat',
    order: 2,
    titleBn: 'হরকত (যবর, যের, পেশ)',
    subtitleBn: 'টান না দিয়ে দ্রুত ১ আলিফের কম উচ্চারণ',
    introBn:
      'যবর (َ) আ-কার, যের (ِ) ই-কার এবং পেশ (ُ) উ-কার ধ্বনি দেয়। নিচে যেকোনো হরফ বেছে নিয়ে নিজে মিলিয়ে শুনুন।',
  },
  {
    id: 'tanween',
    order: 3,
    titleBn: 'তানভীন (দুই যবর, দুই যের, দুই পেশ)',
    subtitleBn: 'শেষে নূন সাকিন যুক্ত ধ্বনি (আন, ইন, উন)',
    introBn:
      'তানভীন (ً ٍ ٌ) শব্দের শেষে আসে এবং এর উচ্চারণে একটি নূন সাকিন-এর ধ্বনি শোনা যায়।',
  },
  {
    id: 'sukun_qalqalah',
    order: 4,
    titleBn: 'জযম / সুকূন ও কলকলাহ',
    subtitleBn: 'থামা হরফ ও কুতুব জাদ্দিন (ق ط ب ج د)',
    introBn:
      'সাকিনযুক্ত (ْ) হরফ পূর্বের হরকতের সাথে মিলিয়ে পড়তে হয়। তবে ق ط ب ج د হরফে সাকিন হলে ধাক্কা/প্রতিধ্বনিসহ (কলকলাহ) পড়তে হয়।',
  },
  {
    id: 'tashdid_ghunnah',
    order: 5,
    titleBn: 'তাশদীদ ও ওয়াজিব গুন্নাহ',
    subtitleBn: 'দ্বিত্ব উচ্চারণ (ّ) এবং نّ ও مّ-এ নাকের সুর',
    introBn:
      'তাশদীদযুক্ত হরফ দুবার উচ্চারিত হয়—প্রথমবার থেমে এবং দ্বিতীয়বার হরকতসহ। نّ ও مّ হলে নাকের বাঁশি থেকে ১ আলিফ পরিমাণ গুন্নাহ করতে হয়।',
  },
  {
    id: 'madd',
    order: 6,
    titleBn: 'মাদ্দ (দীর্ঘ টান শিক্ষা)',
    subtitleBn: '১ আলিফ, ৩–৪ আলিফ ও ৬ আলিফ টানের নিয়ম',
    introBn:
      'যবরের পর খালি আলিফ, যেরের পর ইয়া সাকিন ও পেশের পর ওয়াও সাকিন হলে ১ আলিফ মাদ্দ হয়। ~ চিহ্ন (মাদ্দ) থাকলে ৩ থেকে ৬ আলিফ টানতে হয়।',
  },
  {
    id: 'makhraj_map',
    order: 7,
    titleBn: '১৭টি মাখরাজ ও অনুশীলন কুইজ',
    subtitleBn: 'মুখ ও কণ্ঠনালীর মানচিত্র এবং হরফ চেনার পরীক্ষা',
    introBn:
      'মুখগহ্বর, কণ্ঠনালী, জিহ্বা, দুই ঠোঁট ও নাসিকামূল—এই ৫টি প্রধান অঞ্চলের অধীনে আরবি ২৯টি হরফের ১৭টি মাখরাজ সহজভাবে দেখুন ও অনুশীলন করুন।',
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
