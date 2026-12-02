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
    descBn: 'সাকিন বা আয়াত শেষে থামার সময় ধাক্কা দিয়ে উচ্চারণ',
    textClass: 'text-rose-700 dark:text-rose-400',
    swatchClass: 'bg-rose-600 dark:bg-rose-400',
  },
  {
    rule: 'madd',
    labelBn: 'মাদ্দ (টানের হরফ ও চিহ্ন)',
    descBn: '১ থেকে ৬ আলিফ পরিমাণ টেনে পড়া (লাযিম, আরিদ, মুত্তাসিল, খাড়া যবর)',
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
const HAMZA_LETTERS = new Set(['ء', 'أ', 'إ', 'ؤ', 'ئ', 'آ']);

const FATHAH = '\u064E';
const DAMMAH = '\u064F';
const KASRAH = '\u0650';
const DAGGER_ALIF = '\u0670';
const SHADDAH = '\u0651';
const SUKUN_PRIMARY = '\u0652';
const SUKUN_UTHMANI = '\u06E1';
const MADDAH_ABOVE = '\u0653';
const MADDAH_SMALL = '\u06E4';
const SMALL_HIGH_MEEM = '\u06E2';
const SMALL_LOW_MEEM = '\u06ED';
const SILENT_ZERO_HIGH = '\u06DF';
const SILENT_RECT_ZERO = '\u06E0';
const TANWEEN_CHARS = new Set(['\u064B', '\u064C', '\u064D', '\u08F0', '\u08F1', '\u08F2']);
const HARAKAH_CHARS = new Set([
  FATHAH,
  DAMMAH,
  KASRAH,
  '\u064B',
  '\u064C',
  '\u064D',
  SUKUN_PRIMARY,
  SUKUN_UTHMANI,
  DAGGER_ALIF,
]);
const VOWEL_OR_SHADDAH_OR_HAMZA = new Set([
  FATHAH,
  DAMMAH,
  KASRAH,
  '\u064B',
  '\u064C',
  '\u064D',
  '\u08F0',
  '\u08F1',
  '\u08F2',
  SHADDAH,
  '\u0654',
  '\u0655',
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

function isArabicLetterBase(ch: string): boolean {
  return (ch >= '\u0621' && ch <= '\u064A') || ch === 'ٱ';
}

function isWaqfPauseBase(ch: string): boolean {
  return ch >= '\u06D6' && ch <= '\u06DD';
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
    if (isWaqfPauseBase(u.base)) {
      return null;
    }
    // Skip silent Alif / Wasla when looking for the articulated next consonant
    if (
      u.base === 'ا' &&
      !u.marks.includes(FATHAH) &&
      !u.marks.includes(DAMMAH) &&
      !u.marks.includes(KASRAH)
    ) {
      continue;
    }
    if (u.base === 'ٱ') continue;
    if (u.base >= '\u0621' && u.base <= '\u064A') {
      return {letter: u.base, idx: i, crossedSpace};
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

function isPureMaddLetter(units: ArabicUnit[], idx: number): boolean {
  if (idx <= 0) return false;
  const u = units[idx];
  const prev = units[idx - 1];
  if (prev.isSpace || !isArabicLetterBase(prev.base)) return false;
  if (hasAnyMark(u.marks, VOWEL_OR_SHADDAH_OR_HAMZA)) return false;
  if (u.marks.includes(SILENT_ZERO_HIGH) || u.marks.includes(SILENT_RECT_ZERO)) {
    return false;
  }

  if (u.base === 'ا') {
    if (u.marks.includes(SUKUN_PRIMARY) || u.marks.includes(SUKUN_UTHMANI)) return false;
    if (prev.base === 'ا' || prev.base === 'ٱ' || prev.base === 'و') return false;
    return prev.marks.includes(FATHAH);
  }
  if (u.base === 'ي') {
    return prev.marks.includes(KASRAH);
  }
  if (u.base === 'و') {
    return prev.marks.includes(DAMMAH);
  }
  return false;
}

function isPureLeenLetter(units: ArabicUnit[], idx: number): boolean {
  if (idx <= 0) return false;
  const u = units[idx];
  const prev = units[idx - 1];
  if (prev.isSpace || !isArabicLetterBase(prev.base)) return false;
  if (u.base !== 'ي' && u.base !== 'و') return false;
  if (hasAnyMark(u.marks, VOWEL_OR_SHADDAH_OR_HAMZA)) return false;
  return (
    prev.marks.includes(FATHAH) &&
    (u.marks.includes(SUKUN_PRIMARY) || u.marks.includes(SUKUN_UTHMANI))
  );
}

function findClauseStopIndices(units: ArabicUnit[]): number[] {
  const stopIndices: number[] = [];
  let lastLetterIdx = -1;

  for (let i = 0; i < units.length; i += 1) {
    const u = units[i];
    if (isWaqfPauseBase(u.base)) {
      if (lastLetterIdx >= 0) {
        stopIndices.push(lastLetterIdx);
        lastLetterIdx = -1;
      }
      continue;
    }
    if (isArabicLetterBase(u.base)) {
      lastLetterIdx = i;
    }
  }
  if (lastLetterIdx >= 0) {
    stopIndices.push(lastLetterIdx);
  }
  return stopIndices;
}

export function parseTajweedSegments(arabic: string): TajweedSegment[] {
  if (!arabic) return [];
  const units = splitIntoArabicUnits(arabic);
  const rules: TajweedRuleType[] = new Array(units.length).fill('normal');

  for (let i = 0; i < units.length; i += 1) {
    const u = units[i];
    if (u.isSpace) continue;

    // 1. Explicit Maddah (long elongation mark or Alif Maddah)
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

    // 3. Dagger Alif (Khara Zabar) natural Madd
    if (u.marks.includes(DAGGER_ALIF)) {
      rules[i] = 'madd';
      continue;
    }

    // 4. Madd Lazim (elongation followed by Shaddah/Sukun in same word) & Madd Muttasil/Munfasil (followed by Hamza)
    if (isPureMaddLetter(units, i)) {
      if (i + 1 < units.length && !units[i + 1].isSpace) {
        const nextUnit = units[i + 1];
        if (
          isArabicLetterBase(nextUnit.base) &&
          (nextUnit.marks.includes(SHADDAH) ||
            nextUnit.marks.includes(SUKUN_PRIMARY) ||
            nextUnit.marks.includes(SUKUN_UTHMANI))
        ) {
          rules[i] = 'madd';
          continue;
        }
      }
      const nextArticulated = findNextSignificantLetter(units, i);
      if (nextArticulated && HAMZA_LETTERS.has(nextArticulated.letter)) {
        rules[i] = 'madd';
        continue;
      }
    }

    // 5. Qalqalah: ق ط ب ج د with Sukun (never if Shaddah mid-word)
    if (
      QALQALAH_LETTERS.has(u.base) &&
      !u.marks.includes(SHADDAH) &&
      (u.marks.includes(SUKUN_PRIMARY) || u.marks.includes(SUKUN_UTHMANI))
    ) {
      rules[i] = 'qalqalah';
      continue;
    }

    // 6. Noon Sakinah or Tanween rules (Iqlab, Ikhfa, Idgham)
    const isTanween = hasAnyMark(u.marks, TANWEEN_CHARS);
    const hasIqlabMeem =
      u.marks.includes(SMALL_HIGH_MEEM) || u.marks.includes(SMALL_LOW_MEEM);
    if (isTanween || isNoonSakinah(u) || hasIqlabMeem) {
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
      } else if (hasIqlabMeem) {
        rules[i] = 'ikhfa';
        continue;
      }
    }

    // 8. Meem Sakinah rules (Ikhfa Shafawi before ب, Idgham Shafawi before م)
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

  // 9. Waqf / End-of-Ayah rules: Qalqalah on stopped letter & Madd Arid lis-Sukun / Madd Leen
  const stopIndices = findClauseStopIndices(units);
  for (const stopIdx of stopIndices) {
    const stopUnit = units[stopIdx];
    const isSilentTrailingAlif =
      stopUnit.base === 'ا' && !hasAnyMark(stopUnit.marks, HARAKAH_CHARS);

    if (!isSilentTrailingAlif) {
      if (QALQALAH_LETTERS.has(stopUnit.base) && rules[stopIdx] === 'normal') {
        rules[stopIdx] = 'qalqalah';
      }
      if (stopIdx - 1 >= 0 && !units[stopIdx - 1].isSpace) {
        const prevIdx = stopIdx - 1;
        if (
          rules[prevIdx] === 'normal' &&
          (isPureMaddLetter(units, prevIdx) || isPureLeenLetter(units, prevIdx))
        ) {
          rules[prevIdx] = 'madd';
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
