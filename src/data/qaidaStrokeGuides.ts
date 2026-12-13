export interface LetterStrokeGuide {
  /** Normalized 0..100 SVG path strings in drawing order (right-to-left) */
  strokes: string[];
  /** Dot (nuqta) coordinates in 0..100 viewBox */
  dots?: {x: number; y: number}[];
  /** Short Bengali handwriting direction hint */
  hintBn: string;
}

export const QAIDA_STROKE_GUIDES: Record<string, LetterStrokeGuide> = {
  alif: {
    strokes: ['M 50 18 L 50 82'],
    hintBn: 'ওপর থেকে সোজা নিচে টানুন।',
  },
  ba: {
    strokes: ['M 78 46 Q 78 66 50 66 Q 22 66 22 46'],
    dots: [{x: 50, y: 78}],
    hintBn: 'ডান থেকে বাঁ দিকে নৌকার মতো বাঁকিয়ে শেষে নিচে ১টি নুকতা দিন।',
  },
  ta: {
    strokes: ['M 78 46 Q 78 66 50 66 Q 22 66 22 46'],
    dots: [
      {x: 56, y: 40},
      {x: 44, y: 40},
    ],
    hintBn: 'ডান থেকে বাঁয়ে বাঁকা দাগ টেনে মাঝের ওপরে ২টি নুকতা দিন।',
  },
  tha: {
    strokes: ['M 78 46 Q 78 66 50 66 Q 22 66 22 46'],
    dots: [
      {x: 50, y: 31},
      {x: 57, y: 42},
      {x: 43, y: 42},
    ],
    hintBn: 'ডান থেকে বাঁয়ে নৌকার মতো টেনে ওপরে ত্রিভুজাকারে ৩টি নুকতা দিন।',
  },
  jeem: {
    strokes: ['M 36 30 Q 52 24 68 30 Q 44 46 34 62 Q 36 82 68 78'],
    dots: [{x: 52, y: 60}],
    hintBn: 'ওপরে ডানমুখী মাথা এঁকে পেট গোল করে নিচে নামান; পেটের মাঝে ১টি নুকতা।',
  },
  ha: {
    strokes: ['M 36 30 Q 52 24 68 30 Q 44 46 34 62 Q 36 82 68 78'],
    hintBn: 'জীম-এর মতোই বাঁকা করে লিখুন—কিন্তু কোনো নুকতা হবে না।',
  },
  kha: {
    strokes: ['M 36 30 Q 52 24 68 30 Q 44 46 34 62 Q 36 82 68 78'],
    dots: [{x: 52, y: 19}],
    hintBn: 'হা-এর মতো এঁকে মাথার ঠিক ওপরে ১টি নুকতা দিন।',
  },
  dal: {
    strokes: ['M 44 28 Q 66 40 64 58 Q 52 68 34 66'],
    hintBn: 'ওপর থেকে ডান দিকে ঝুঁকে নিচে নেমে বাঁ দিকে ঘুরুন।',
  },
  dhal: {
    strokes: ['M 44 28 Q 66 40 64 58 Q 52 68 34 66'],
    dots: [{x: 54, y: 20}],
    hintBn: 'দাল-এর মতো এঁকে ওপরে ১টি নুকতা দিন।',
  },
  ra: {
    strokes: ['M 60 36 Q 60 66 32 76'],
    hintBn: 'ওপর থেকে নিচে নেমে বাঁ দিকে হালকা বাঁকা হয়ে নামুন।',
  },
  zay: {
    strokes: ['M 60 36 Q 60 66 32 76'],
    dots: [{x: 56, y: 24}],
    hintBn: 'রা-এর মতো নিচে বাঁকিয়ে ওপরে ১টি নুকতা দিন।',
  },
  seen: {
    strokes: ['M 78 44 Q 74 58 66 46 Q 60 58 54 46 Q 52 78 36 78 Q 22 78 24 54'],
    hintBn: 'ডানে ছোট ২টি দাঁত তৈরি করে বড় গোল পেট নিয়ে বাঁ দিকে উঠুন।',
  },
  sheen: {
    strokes: ['M 78 44 Q 74 58 66 46 Q 60 58 54 46 Q 52 78 36 78 Q 22 78 24 54'],
    dots: [
      {x: 66, y: 26},
      {x: 73, y: 36},
      {x: 59, y: 36},
    ],
    hintBn: 'সীন-এর মতো ৩টি দাঁত ও গোল পেট এঁকে দাঁতের ওপরে ৩টি নুকতা দিন।',
  },
  sad: {
    strokes: [
      'M 54 52 Q 66 32 80 42 Q 82 54 64 54 L 52 54',
      'M 52 46 Q 52 78 36 78 Q 22 78 24 52',
    ],
    hintBn: 'ডানে পাতার মতো গোল মাথা এঁকে নিচে নামিয়ে বড় গোল বাটি টানুন।',
  },
  dad: {
    strokes: [
      'M 54 52 Q 66 32 80 42 Q 82 54 64 54 L 52 54',
      'M 52 46 Q 52 78 36 78 Q 22 78 24 52',
    ],
    dots: [{x: 68, y: 25}],
    hintBn: 'সোয়াদ-এর মতো এঁকে ডান মাথার ওপরে ১টি নুকতা দিন।',
  },
  ta_heavy: {
    strokes: [
      'M 42 58 Q 56 36 72 48 Q 74 60 54 60 L 28 60',
      'M 50 20 L 50 58',
    ],
    hintBn: 'নিচে চ্যাপ্টা গোল লুপ এঁকে বাঁয়ে টানুন, তারপর ওপর থেকে সোজা খাড়া দাগ নামান।',
  },
  dha_heavy: {
    strokes: [
      'M 42 58 Q 56 36 72 48 Q 74 60 54 60 L 28 60',
      'M 50 20 L 50 58',
    ],
    dots: [{x: 66, y: 28}],
    hintBn: 'তোয়া-এর মতো এঁকে লুপের ওপরে ১টি নুকতা দিন।',
  },
  ayn: {
    strokes: ['M 60 28 Q 42 26 42 40 Q 44 48 64 46 Q 34 56 34 74 Q 40 86 68 80'],
    hintBn: 'ওপরে ছোট অর্ধবৃত্ত ‘c’ এঁকে নিচে বড় গোল পেট তৈরি করুন।',
  },
  ghayn: {
    strokes: ['M 60 28 Q 42 26 42 40 Q 44 48 64 46 Q 34 56 34 74 Q 40 86 68 80'],
    dots: [{x: 50, y: 18}],
    hintBn: 'আইন-এর মতো এঁকে ছোট মাথার ওপরে ১টি নুকতা দিন।',
  },
  fa: {
    strokes: ['M 66 44 A 9 9 0 1 1 74 34 Q 76 62 50 62 Q 24 62 24 48'],
    dots: [{x: 70, y: 21}],
    hintBn: 'ডানে ছোট গোল মাথা ঘুরিয়ে নিচে বাঁ দিকে লম্বা নৌকা টানুন; ওপরে ১টি নুকতা।',
  },
  qaf: {
    strokes: ['M 64 40 A 9 9 0 1 1 70 30 Q 72 78 46 78 Q 24 78 26 52'],
    dots: [
      {x: 60, y: 20},
      {x: 48, y: 20},
    ],
    hintBn: 'ডানে ছোট গোল মাথা দিয়ে নিচে গভীর গোল পেট এঁকে ওপরে ২টি নুকতা দিন।',
  },
  kaf: {
    strokes: [
      'M 70 22 L 70 58 Q 68 68 48 68 Q 26 68 26 54',
      'M 54 36 Q 44 40 52 46 Q 42 50 54 52',
    ],
    hintBn: 'ওপর থেকে খাড়া নেমে বাঁয়ে লম্বা টান দিন; ভেতরে ছোট হামযাহ চিহ্ন আঁকুন।',
  },
  lam: {
    strokes: ['M 66 20 L 66 64 Q 64 80 46 80 Q 28 80 30 58'],
    hintBn: 'ডানে ওপর থেকে লম্বা খাড়া নেমে নিচে বাটির মতো বাঁ দিকে ঘোরান।',
  },
  meem: {
    strokes: ['M 62 42 Q 76 32 74 46 Q 68 54 54 50 L 34 50 L 34 82'],
    hintBn: 'ডানে ছোট গোল মাথা তৈরি করে বাঁয়ে টেনে সোজা নিচে দাগ নামান।',
  },
  noon: {
    strokes: ['M 74 42 Q 74 78 50 78 Q 26 78 26 42'],
    dots: [{x: 50, y: 40}],
    hintBn: 'ডান থেকে বাঁ দিকে গভীর বাটির মতো গোল করে মাঝে ১টি নুকতা দিন।',
  },
  waw: {
    strokes: ['M 54 44 A 10 10 0 1 1 64 34 Q 66 66 34 76'],
    hintBn: 'ওপরে ছোট গোল মাথা ঘুরিয়ে নিচে রা-এর মতো বাঁ দিকে নামিয়ে দিন।',
  },
  ha_round: {
    strokes: ['M 50 28 Q 74 42 66 66 Q 50 74 34 62 Q 30 42 50 28'],
    hintBn: 'ওপর থেকে ঘুরিয়ে সুন্দর গোল বৃত্তের মতো মিলিয়ে দিন।',
  },
  hamzah: {
    strokes: ['M 58 34 Q 40 32 42 46 Q 48 54 62 52 L 36 66'],
    hintBn: 'ছোট অর্ধবৃত্ত এঁকে নিচে বাঁ দিকে হালকা তির্যক দাগ টানুন।',
  },
  ya: {
    strokes: ['M 66 36 Q 42 36 44 48 Q 52 54 70 54 Q 68 78 44 78 Q 24 78 26 56'],
    dots: [
      {x: 56, y: 86},
      {x: 44, y: 86},
    ],
    hintBn: 'হাঁসের গলার মতো ডানে বাঁকিয়ে নিচে বড় পেট ঘোরান; নিচে ২টি নুকতা দিন।',
  },
};

/** Bengali phonetic guide for Harakat combinations (Fathah, Kasrah, Dammah) */
export const HARAKAT_PHONETICS_BN: Record<
  string,
  {fathah: string; kasrah: string; dammah: string}
> = {
  ba: {fathah: 'বা', kasrah: 'বি', dammah: 'বু'},
  ta: {fathah: 'তা', kasrah: 'তি', dammah: 'তু'},
  tha: {fathah: 'সা (নরম)', kasrah: 'সি (নরম)', dammah: 'সু (নরম)'},
  jeem: {fathah: 'জা', kasrah: 'জি', dammah: 'জু'},
  ha: {fathah: 'হা (গলা চেপে)', kasrah: 'হি (গলা চেপে)', dammah: 'হু (গলা চেপে)'},
  kha: {fathah: 'খ্বা (মোটা)', kasrah: 'খ্বি (মোটা)', dammah: 'খ্বু (মোটা)'},
  dal: {fathah: 'দা', kasrah: 'দি', dammah: 'দু'},
  dhal: {fathah: 'যা (নরম)', kasrah: 'যি (নরম)', dammah: 'যু (নরম)'},
  ra: {fathah: 'রা (মোটা)', kasrah: 'রি (চিকন)', dammah: 'রু (মোটা)'},
  zay: {fathah: 'যা (শিসসহ)', kasrah: 'যি (শিসসহ)', dammah: 'যু (শিসসহ)'},
  seen: {fathah: 'সা', kasrah: 'সি', dammah: 'সু'},
  sheen: {fathah: 'শা', kasrah: 'শি', dammah: 'শু'},
  sad: {fathah: 'স্বা (মোটা)', kasrah: 'স্বি (মোটা)', dammah: 'স্বু (মোটা)'},
  dad: {fathah: 'দোয়া (মোটা দ)', kasrah: 'দ্বি (মোটা)', dammah: 'দ্বু (মোটা)'},
  ta_heavy: {fathah: 'ত্বা (মোটা ত)', kasrah: 'ত্বি (মোটা)', dammah: 'ত্বু (মোটা)'},
  dha_heavy: {fathah: 'যোয়া (মোটা)', kasrah: 'য্বি (মোটা)', dammah: 'য্বু (মোটা)'},
  ayn: {fathah: 'আ (কণ্ঠ থেকে)', kasrah: 'ই (কণ্ঠ থেকে)', dammah: 'উ (কণ্ঠ থেকে)'},
  ghayn: {fathah: 'গ্বা (মোটা)', kasrah: 'গ্বি (মোটা)', dammah: 'গ্বু (মোটা)'},
  fa: {fathah: 'ফা', kasrah: 'ফি', dammah: 'ফু'},
  qaf: {fathah: 'ক্বা (গভীর)', kasrah: 'ক্বি (গভীর)', dammah: 'ক্বু (গভীর)'},
  kaf: {fathah: 'কা', kasrah: 'কি', dammah: 'কু'},
  lam: {fathah: 'লা', kasrah: 'লি', dammah: 'লু'},
  meem: {fathah: 'মা', kasrah: 'মি', dammah: 'মু'},
  noon: {fathah: 'না', kasrah: 'নি', dammah: 'নু'},
  waw: {fathah: 'ওয়া', kasrah: 'ওয়ি', dammah: 'উ / ওয়ু'},
  ha_round: {fathah: 'হা (হালকা)', kasrah: 'হি (হালকা)', dammah: 'হু (হালকা)'},
  hamzah: {fathah: 'আ', kasrah: 'ই', dammah: 'উ'},
  ya: {fathah: 'ইয়া', kasrah: 'ই', dammah: 'ইউ'},
};
