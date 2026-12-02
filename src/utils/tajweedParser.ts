export type TajweedRuleType =
  | 'normal'
  | 'ghunnah'
  | 'ikhfa'
  | 'idgham'
  | 'qalqalah'
  | 'madd';

export interface TajweedSegment {
  text: string;
  rule: TajweedRuleType;
}

export const TAJWEED_RULE_LEGEND: {
  rule: Exclude<TajweedRuleType, 'normal'>;
  labelBn: string;
  descBn: string;
  textClass: string;
  swatchClass: string;
}[] = [
  {
    rule: 'ghunnah',
    labelBn: 'গুন্নাহ (نّ / مّ)',
    descBn: 'নাসিক্য ধ্বনিসহ ১ আলিফ পরিমাণ ধরে পড়া',
    textClass: 'text-emerald-700 dark:text-emerald-400',
    swatchClass: 'bg-emerald-600 dark:bg-emerald-400',
  },
  {
    rule: 'ikhfa',
    labelBn: 'ইখফা ও ইকলাব',
    descBn: 'নাকের ভেতর গোপন করে বা মীমে রূপান্তর করে পড়া',
    textClass: 'text-sky-700 dark:text-sky-400',
    swatchClass: 'bg-sky-600 dark:bg-sky-400',
  },
  {
    rule: 'idgham',
    labelBn: 'ইদগাম',
    descBn: 'পরবর্তী হরফের সাথে মিলিয়ে পড়া',
    textClass: 'text-violet-700 dark:text-violet-400',
    swatchClass: 'bg-violet-600 dark:bg-violet-400',
  },
  {
    rule: 'qalqalah',
    labelBn: 'কলকলাহ (ق ط ب ج د)',
    descBn: 'সাকিন অবস্থায় ধাক্কা বা প্রতিধ্বনি দিয়ে উচ্চারণ',
    textClass: 'text-rose-700 dark:text-rose-400',
    swatchClass: 'bg-rose-600 dark:bg-rose-400',
  },
  {
    rule: 'madd',
    labelBn: 'মাদ্দ (দীর্ঘ টান)',
    descBn: '৩ থেকে ৬ আলিফ পরিমাণ টেনে পড়া',
    textClass: 'text-amber-700 dark:text-amber-400',
    swatchClass: 'bg-amber-600 dark:bg-amber-400',
  },
];

const QALQALAH_LETTERS = new Set(['ق', 'ط', 'ب', 'ج', 'د']);
const IKHFA_LETTERS = new Set([
  'ت',
  'ث',
  'ج',
  'د',
  'ذ',
  'ز',
  'س',
  'ش',
  'ص',
  'ض',
  'ط',
  'ظ',
  'ف',
  'ق',
  'ك',
]);
const IDGHAM_LETTERS = new Set(['ي', 'ن', 'م', 'و', 'ل', 'ر']);
const IZHAR_MUTLAQ_WORDS = new Set(['الدنيا', 'بنيان', 'صنوان', 'قنوان']);

const SHADDAH = '\u0651';
const SUKUN_PRIMARY = '\u0652';
const SUKUN_UTHMANI = '\u06E1';
const MADDAH_ABOVE = '\u0653';
const MADDAH_SMALL = '\u06E4';
const SMALL_HIGH_MEEM = '\u06E2';
const SMALL_LOW_MEEM = '\u06ED';
const TANWEEN_CHARS = new Set(['\u064B', '\u064C', '\u064D', '\u08F0', '\u08F1', '\u08F2']);
const HARAKAH_CHARS = new Set([
  '\u064E',
  '\u064F',
  '\u0650',
  '\u064B',
  '\u064C',
  '\u064D',
  '\u0652',
  '\u06E1',
  '\u0670',
]);

function isCombiningArabicMark(ch: string): boolean {
  if (!ch) return false;
  const code = ch.charCodeAt(0);
  return (
    (code >= 0x064b && code <= 0x065f) ||
    code === 0x0670 ||
    (code >= 0x06d6 && code <= 0x06ed) ||
    (code >= 0x08f0 && code <= 0x08f3)
  );
}

interface ArabicUnit {
  base: string;
  marks: string;
  full: string;
  isSpace: boolean;
}

function splitIntoArabicUnits(text: string): ArabicUnit[] {
  const units: ArabicUnit[] = [];
  let i = 0;
  while (i < text.length) {
    const ch = text[i];
    if (isCombiningArabicMark(ch) && units.length > 0) {
      units[units.length - 1].marks += ch;
      units[units.length - 1].full += ch;
      i += 1;
      continue;
    }
    let marks = '';
    let j = i + 1;
    while (j < text.length && isCombiningArabicMark(text[j])) {
      marks += text[j];
      j += 1;
    }
    units.push({
      base: ch,
      marks,
      full: ch + marks,
      isSpace: /\s/.test(ch),
    });
    i = j;
  }
  return units;
}

function normalizeWordLetters(units: ArabicUnit[], startIdx: number): string {
  let left = startIdx;
  while (left > 0 && !units[left - 1].isSpace) left -= 1;
  let right = startIdx;
  while (right + 1 < units.length && !units[right + 1].isSpace) right += 1;
  let word = '';
  for (let k = left; k <= right; k += 1) {
    const b = units[k].base;
    if (b >= '\u0621' && b <= '\u064A') {
      word += b;
    } else if (b === 'ٱ') {
      word += 'ا';
    }
  }
  return word;
}

function findNextSignificantLetter(
  units: ArabicUnit[],
  fromIdx: number
): {letter: string; idx: number; crossedSpace: boolean} | null {
  let crossedSpace = false;
  for (let i = fromIdx + 1; i < units.length; i += 1) {
    const u = units[i];
    if (u.isSpace) {
      crossedSpace = true;
      continue;
    }
    // Skip silent Alif / Wasla / Waqf symbols when looking for the articulated next consonant
    if (u.base === 'ا' && !u.marks.includes('\u064E') && !u.marks.includes('\u064F') && !u.marks.includes('\u0650')) {
      continue;
    }
    if (u.base === 'ٱ') continue;
    if (u.base >= '\u0621' && u.base <= '\u064A') {
      return {letter: u.base, idx: i, crossedSpace};
    }
    if (u.base >= '\u06D6' && u.base <= '\u06DC') {
      // Stop-sign symbol: do not carry assimilation across pause marks
      return null;
    }
  }
  return null;
}

function hasAnyMark(marks: string, targetChars: Set<string>): boolean {
  for (const ch of marks) {
    if (targetChars.has(ch)) return true;
  }
  return false;
}

function isNoonSakinah(unit: ArabicUnit): boolean {
  if (unit.base !== 'ن') return false;
  if (unit.marks.includes(SUKUN_PRIMARY) || unit.marks.includes(SUKUN_UTHMANI)) {
    return true;
  }
  // In Uthmani Mushaf, assimilated/hidden Noon carries NO vowel harakah
  return !hasAnyMark(unit.marks, HARAKAH_CHARS) && !unit.marks.includes(SHADDAH);
}

function isMeemSakinah(unit: ArabicUnit): boolean {
  if (unit.base !== 'م') return false;
  if (unit.marks.includes(SUKUN_PRIMARY) || unit.marks.includes(SUKUN_UTHMANI)) {
    return true;
  }
  return !hasAnyMark(unit.marks, HARAKAH_CHARS) && !unit.marks.includes(SHADDAH);
}

export function parseTajweedSegments(arabic: string): TajweedSegment[] {
  if (!arabic) return [];
  const units = splitIntoArabicUnits(arabic);
  const rules: TajweedRuleType[] = new Array(units.length).fill('normal');

  for (let i = 0; i < units.length; i += 1) {
    const u = units[i];
    if (u.isSpace) continue;

    // 1. Maddah (long elongation mark or Alif Maddah)
    if (
      u.base === 'آ' ||
      u.marks.includes(MADDAH_ABOVE) ||
      u.marks.includes(MADDAH_SMALL)
    ) {
      rules[i] = 'madd';
      continue;
    }

    // 2. Ghunnah Mushaddadah: Noon or Meem with Shaddah
    if ((u.base === 'ن' || u.base === 'م') && u.marks.includes(SHADDAH)) {
      rules[i] = 'ghunnah';
      continue;
    }

    // 3. Qalqalah: ق ط ب ج د with Sukun (never if Shaddah)
    if (
      QALQALAH_LETTERS.has(u.base) &&
      !u.marks.includes(SHADDAH) &&
      (u.marks.includes(SUKUN_PRIMARY) || u.marks.includes(SUKUN_UTHMANI))
    ) {
      rules[i] = 'qalqalah';
      continue;
    }

    // 4. Iqlab marker directly on Noon/Tanween (small meem \u06E2 or \u06ED)
    if (u.marks.includes(SMALL_HIGH_MEEM) || u.marks.includes(SMALL_LOW_MEEM)) {
      rules[i] = 'ikhfa';
      continue;
    }

    // 5. Noon Sakinah or Tanween rules (Iqlab, Ikhfa, Idgham)
    const isTanween = hasAnyMark(u.marks, TANWEEN_CHARS);
    if (isTanween || isNoonSakinah(u)) {
      const next = findNextSignificantLetter(units, i);
      if (next) {
        if (next.letter === 'ب') {
          rules[i] = 'ikhfa'; // Iqlab
          continue;
        }
        if (IKHFA_LETTERS.has(next.letter)) {
          rules[i] = 'ikhfa';
          continue;
        }
        if (IDGHAM_LETTERS.has(next.letter)) {
          const word = !next.crossedSpace ? normalizeWordLetters(units, i) : '';
          if (word && IZHAR_MUTLAQ_WORDS.has(word)) {
            continue;
          }
          rules[i] = 'idgham';
          continue;
        }
      }
    }

    // 6. Meem Sakinah rules (Ikhfa Shafawi before ب, Idgham Shafawi before م)
    if (isMeemSakinah(u)) {
      const next = findNextSignificantLetter(units, i);
      if (next) {
        if (next.letter === 'ب') {
          rules[i] = 'ikhfa';
          continue;
        }
        if (next.letter === 'م' && next.crossedSpace) {
          rules[i] = 'idgham';
          continue;
        }
      }
    }
  }

  // Merge adjacent units sharing the exact same rule so spans stay minimal
  const segments: TajweedSegment[] = [];
  for (let i = 0; i < units.length; i += 1) {
    const rule = rules[i];
    const last = segments[segments.length - 1];
    if (last && last.rule === rule) {
      last.text += units[i].full;
    } else {
      segments.push({text: units[i].full, rule});
    }
  }
  return segments;
}

export function getTajweedRuleClass(rule: TajweedRuleType): string {
  switch (rule) {
    case 'ghunnah':
      return 'text-emerald-700 dark:text-emerald-400';
    case 'ikhfa':
      return 'text-sky-700 dark:text-sky-400';
    case 'idgham':
      return 'text-violet-700 dark:text-violet-400';
    case 'qalqalah':
      return 'text-rose-700 dark:text-rose-400';
    case 'madd':
      return 'text-amber-700 dark:text-amber-400';
    default:
      return '';
  }
}
