const MUQATTAAT_MAP: Record<string, string> = {
  'الم': 'আলিফ-লা-ম মীম',
  'المص': 'আলিফ-লা-ম মীম সা-দ',
  'الر': 'আলিফ-লা-ম রা',
  'المر': 'আলিফ-লা-ম মীম রা',
  'كهيعص': 'কা-ফ হা ইয়া আইন সা-দ',
  'طه': 'ত্বা-হা',
  'طسم': 'ত্বা-সীন মীম',
  'طس': 'ত্বা-সীন',
  'يس': 'ইয়া-সীন',
  'ص': 'সা-দ',
  'حم': 'হা-মীম',
  'عسق': 'আইন সীন কা-ফ',
  'ق': 'কা-ফ',
  'ن': 'নূন',
};

const SUN_LETTERS = new Set([
  'ت',
  'ث',
  'د',
  'ذ',
  'ر',
  'ز',
  'س',
  'ش',
  'ص',
  'ض',
  'ط',
  'ظ',
  'ل',
  'ن',
]);

const CONSONANT_BASE: Record<string, string> = {
  ب: 'ব',
  ت: 'ত',
  ث: 'স',
  ج: 'জ',
  ح: 'হ',
  خ: 'খ',
  د: 'দ',
  ذ: 'য',
  ر: 'র',
  ز: 'য',
  س: 'স',
  ش: 'শ',
  ص: 'স',
  ض: 'দ',
  ط: 'ত',
  ظ: 'য',
  غ: 'গ',
  ف: 'ফ',
  ق: 'ক',
  ك: 'ক',
  ل: 'ল',
  م: 'ম',
  ن: 'ন',
  ه: 'হ',
  ة: 'ত',
};

// Natural Bengali doubled-consonant conjuncts (যুক্তবর্ণ) for Arabic Shadda
const BENGALI_SHADDA_MAP: Record<string, string> = {
  ব: 'ব্ব',
  ত: 'ত্ত',
  দ: 'দ্দ',
  ন: 'ন্ন',
  ম: 'ম্ম',
  ল: 'ল্ল',
  ক: 'ক্ক',
  জ: 'জ্জ',
  স: 'স্স',
  শ: 'শশ',
  র: 'রর',
  ফ: 'ফফ',
  খ: 'খখ',
  গ: 'গগ',
  য: 'যয',
  হ: 'হহ',
};

const SHADDA = '\u0651';
const SUKUN = '\u0652';
const FATHA = '\u064E';
const KASRA = '\u0650';
const DAMMA = '\u064F';
const FATHATAN = '\u064B';
const DAMMATAN = '\u064C';
const KASRATAN = '\u064D';
const MADDAH = '\u0653';
const HAMZA_ABOVE = '\u0654';
const HAMZA_BELOW = '\u0655';
const KHANJARIYA = '\u0670';
const ROUND_ZERO = '\u06DF';
const RECT_ZERO = '\u06E0';
const HIGH_MEEM = '\u06E2';
const LOW_MEEM = '\u06ED';
const SMALL_WAW = '\u06E5';
const SMALL_YA = '\u06E6';
const SMALL_HIGH_ZERO_SUKUN = '\u06E1';

const DIACRITICS = new Set([
  FATHA,
  KASRA,
  DAMMA,
  FATHATAN,
  DAMMATAN,
  KASRATAN,
  SHADDA,
  SUKUN,
  SMALL_HIGH_ZERO_SUKUN,
  MADDAH,
  HAMZA_ABOVE,
  HAMZA_BELOW,
  KHANJARIYA,
  ROUND_ZERO,
  RECT_ZERO,
  HIGH_MEEM,
  LOW_MEEM,
  SMALL_WAW,
  SMALL_YA,
  '\u06D6',
  '\u06D7',
  '\u06D8',
  '\u06D9',
  '\u06DA',
  '\u06DB',
  '\u06DC',
  '\u06DE',
  '\u06E3',
  '\u06E4',
  '\u06E7',
  '\u06E8',
  '\u06E9',
  '\u06EA',
  '\u06EB',
  '\u06EC',
]);

interface ParsedUnit {
  base: string;
  vowel: 'a' | 'i' | 'u' | 'an' | 'in' | 'un' | 'sukun' | 'none';
  shadda: boolean;
  khanjariya: boolean;
  maddah: boolean;
  silent: boolean;
  rectZero: boolean;
  iqlabMeem: boolean;
  smallWaw: boolean;
  smallYa: boolean;
  imalah: boolean;
}

function stripNonLetterQuranMarks(input: string): string {
  return input
    .replace(/\u0640[\u0654\u0655]/g, 'ء')
    .replace(/[\uFEFF\u0640\u06D6-\u06DC\u06DD\u06DE\u06E9]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function stripAllDiacritics(word: string): string {
  return [...word]
    .filter((ch) => !DIACRITICS.has(ch))
    .join('')
    .replace(/ٱ/g, 'ا');
}

function parseArabicWord(word: string): ParsedUnit[] {
  const units: ParsedUnit[] = [];
  const chars = [...word];

  for (let i = 0; i < chars.length; i++) {
    const ch = chars[i];
    if (DIACRITICS.has(ch)) {
      const prev = units[units.length - 1];
      if (!prev) continue;
      if (ch === FATHA) prev.vowel = 'a';
      else if (ch === KASRA) prev.vowel = 'i';
      else if (ch === DAMMA) prev.vowel = 'u';
      else if (ch === FATHATAN) prev.vowel = 'an';
      else if (ch === KASRATAN) prev.vowel = 'in';
      else if (ch === DAMMATAN) prev.vowel = 'un';
      else if (ch === SUKUN || ch === SMALL_HIGH_ZERO_SUKUN) prev.vowel = 'sukun';
      else if (ch === SHADDA) prev.shadda = true;
      else if (ch === KHANJARIYA) prev.khanjariya = true;
      else if (ch === MADDAH) prev.maddah = true;
      else if (ch === ROUND_ZERO) prev.silent = true;
      else if (ch === RECT_ZERO) prev.rectZero = true;
      else if (ch === HIGH_MEEM) prev.iqlabMeem = true;
      else if (ch === SMALL_WAW) prev.smallWaw = true;
      else if (ch === SMALL_YA) prev.smallYa = true;
      else if (ch === '\u06EA') prev.imalah = true;
      continue;
    }

    units.push({
      base: ch,
      vowel: 'none',
      shadda: false,
      khanjariya: false,
      maddah: false,
      silent: false,
      rectZero: false,
      iqlabMeem: false,
      smallWaw: false,
      smallYa: false,
      imalah: false,
    });
  }

  return units;
}

function isHamzaCarrier(base: string): boolean {
  return (
    base === 'ء' ||
    base === 'أ' ||
    base === 'إ' ||
    base === 'آ' ||
    base === 'ؤ' ||
    base === 'ئ'
  );
}

function standaloneVowel(v: 'a' | 'i' | 'u', long = false): string {
  if (v === 'a') return long ? 'আ-' : 'আ';
  if (v === 'i') return long ? 'ঈ' : 'ই';
  return long ? 'ঊ' : 'উ';
}

function vowelMatra(v: 'a' | 'i' | 'u', long = false): string {
  if (v === 'a') return long ? 'া-' : 'া';
  if (v === 'i') return long ? 'ী' : 'ি';
  return long ? 'ূ' : 'ু';
}

function isEndBoundary(units: ParsedUnit[], idx: number): boolean {
  for (let j = idx + 1; j < units.length; j++) {
    if (!units[j].silent) return false;
  }
  return true;
}

function firstSoundingUnit(units: ParsedUnit[]): ParsedUnit | undefined {
  return units.find((u) => !u.silent);
}

function getWordEndingVowel(units: ParsedUnit[]): 'a' | 'i' | 'u' | null {
  for (let i = units.length - 1; i >= 0; i--) {
    const u = units[i];
    if (u.silent) continue;
    if (u.vowel === 'a' || u.vowel === 'i' || u.vowel === 'u') return u.vowel;
    if (u.khanjariya) return 'a';
    if (u.base === 'ا' || u.base === 'ى') return 'a';
    if (u.base === 'ي' && u.vowel === 'none') return 'i';
    if (u.base === 'و' && u.vowel === 'none') return 'u';
    return null;
  }
  return null;
}

function wordEndsWithAssimilableNunOrTanween(units: ParsedUnit[]): boolean {
  for (let i = units.length - 1; i >= 0; i--) {
    const u = units[i];
    if (u.silent) continue;
    if ((u.base === 'ا' || u.base === 'ى') && i > 0 && units[i - 1].vowel === 'an') return true;
    if (u.vowel === 'an' || u.vowel === 'in' || u.vowel === 'un') return true;
    if (u.base === 'ن' && (u.vowel === 'sukun' || u.vowel === 'none') && !u.shadda) return true;
    return false;
  }
  return false;
}

function wordEndsWithMeemSakinah(units: ParsedUnit[]): boolean {
  for (let i = units.length - 1; i >= 0; i--) {
    const u = units[i];
    if (u.silent) continue;
    return u.base === 'م' && (u.vowel === 'sukun' || u.vowel === 'none') && !u.shadda;
  }
  return false;
}

interface WordContext {
  prevWordEndedWithVowel: 'a' | 'i' | 'u' | null;
  prevWordEndedWithNunOrTanween: boolean;
  prevWordEndedWithMeemSakinah: boolean;
  isLastWordInAyah: boolean;
  nextWordFirstUnit?: ParsedUnit;
}

interface TransliteratedWordResult {
  attachPrefixToPrev?: string;
  text: string;
  endedWithVowel: 'a' | 'i' | 'u' | null;
  endedWithNunOrTanween: boolean;
}

function transliterateWord(rawWord: string, ctx: WordContext): TransliteratedWordResult {
  const bare = stripAllDiacritics(rawWord);
  if (MUQATTAAT_MAP[bare]) {
    return {
      text: MUQATTAAT_MAP[bare],
      endedWithVowel: null,
      endedWithNunOrTanween: false,
    };
  }

  const units = parseArabicWord(rawWord);
  if (units.length === 0) {
    return {text: '', endedWithVowel: null, endedWithNunOrTanween: false};
  }

  const endedWithNunOrTanween = wordEndsWithAssimilableNunOrTanween(units);

  // Special handling for Allah forms
  if (bare === 'الله' || bare === 'اللهم') {
    const isAllahuMma = bare === 'اللهم';
    const lastU = units[units.length - 1];
    let endSuffix = '';
    if (isAllahuMma) {
      endSuffix = ctx.isLastWordInAyah ? 'ম্ম' : lastU.vowel === 'a' ? 'ম্মা' : 'ম্ম';
    } else if (ctx.isLastWordInAyah) {
      endSuffix = 'হ';
    } else {
      endSuffix =
        lastU.vowel === 'a'
          ? 'হা'
          : lastU.vowel === 'i'
            ? 'হি'
            : lastU.vowel === 'u'
              ? 'হু'
              : 'হ';
    }
    if (ctx.prevWordEndedWithVowel) {
      return {
        attachPrefixToPrev: `ল্লা-${endSuffix}`,
        text: '',
        endedWithVowel:
          lastU.vowel === 'a' || lastU.vowel === 'i' || lastU.vowel === 'u' ? lastU.vowel : null,
        endedWithNunOrTanween: false,
      };
    }
    return {
      text: `আল্লা-${endSuffix}`,
      endedWithVowel:
        lastU.vowel === 'a' || lastU.vowel === 'i' || lastU.vowel === 'u' ? lastU.vowel : null,
      endedWithNunOrTanween: false,
    };
  }

  if (bare === 'لله') {
    const lastU = units[units.length - 1];
    const endSuffix = ctx.isLastWordInAyah
      ? 'হ'
      : lastU.vowel === 'i'
        ? 'হি'
        : lastU.vowel === 'a'
          ? 'হা'
          : lastU.vowel === 'u'
            ? 'হু'
            : 'হ';
    return {
      text: `লিল্লা-${endSuffix}`,
      endedWithVowel:
        lastU.vowel === 'a' || lastU.vowel === 'i' || lastU.vowel === 'u' ? lastU.vowel : null,
      endedWithNunOrTanween: false,
    };
  }

  if (bare === 'بالله' || bare === 'والله' || bare === 'تالله' || bare === 'فالله') {
    const first = bare[0];
    const lastU = units[units.length - 1];
    const endSuffix = ctx.isLastWordInAyah
      ? 'হ'
      : lastU.vowel === 'i'
        ? 'হি'
        : lastU.vowel === 'a'
          ? 'হা'
          : lastU.vowel === 'u'
            ? 'হু'
            : 'হ';
    const prefix =
      first === 'ب' ? 'বিল্লা-' : first === 'و' ? 'ওয়াল্লা-' : first === 'ت' ? 'তাল্লা-' : 'ফাল্লা-';
    return {
      text: `${prefix}${endSuffix}`,
      endedWithVowel:
        lastU.vowel === 'a' || lastU.vowel === 'i' || lastU.vowel === 'u' ? lastU.vowel : null,
      endedWithNunOrTanween: false,
    };
  }

  let out = '';
  let attachPrefixToPrev: string | undefined;

  const tanweenSuffix = (
    stem: string,
    nextFirstBase: string | undefined,
    _iqlab?: boolean,
    isEnd?: boolean
  ): string => {
    if (isEnd && ctx.isLastWordInAyah) {
      // Waqf at end of ayah
      return stem;
    }
    if (nextFirstBase === 'ب') return `${stem}ম`;
    if (nextFirstBase === 'م') return `${stem}ম`;
    if (nextFirstBase === 'و') return `${stem}ওঁ`;
    if (nextFirstBase === 'ي') return `${stem}ইঁ`;
    if (nextFirstBase === 'ل') return `${stem}ল`;
    if (nextFirstBase === 'ر') return `${stem}র`;
    return `${stem}ন`;
  };

  const emitConsonantWithVowel = (
    consonantBn: string,
    vowel: ParsedUnit['vowel'],
    opts: {
      isLong?: boolean;
      shadda?: boolean;
      isAyn?: boolean;
      isEnd?: boolean;
      iqlab?: boolean;
      suppressInitialShadda?: boolean;
    } = {}
  ) => {
    const nextFirst = ctx.nextWordFirstUnit?.base;
    const shouldWaqfDropShort = Boolean(opts.isEnd && ctx.isLastWordInAyah && !opts.isLong);

    if (opts.isAyn) {
      if (opts.shadda && !opts.suppressInitialShadda) {
        out += '’';
      }
      if (vowel === 'sukun' || vowel === 'none' || shouldWaqfDropShort) {
        if (vowel === 'an' && shouldWaqfDropShort) {
          out += 'আ';
        } else if (shouldWaqfDropShort && (vowel === 'a' || vowel === 'i' || vowel === 'u')) {
          out += vowel === 'a' ? 'আ' : vowel === 'i' ? 'ই' : 'উ';
        } else {
          out += '’';
        }
        return;
      }
      if (vowel === 'a') out += standaloneVowel('a', opts.isLong && !opts.isEnd);
      else if (vowel === 'i') out += standaloneVowel('i', opts.isLong);
      else if (vowel === 'u') out += standaloneVowel('u', opts.isLong);
      else if (vowel === 'an') out += tanweenSuffix('আ', nextFirst, opts.iqlab, opts.isEnd);
      else if (vowel === 'in') out += tanweenSuffix('ই', nextFirst, opts.iqlab, opts.isEnd);
      else if (vowel === 'un') out += tanweenSuffix('উ', nextFirst, opts.iqlab, opts.isEnd);
      return;
    }

    let base = consonantBn;
    if (opts.shadda && !opts.suppressInitialShadda) {
      base = BENGALI_SHADDA_MAP[base] || `${base}${base}`;
    }

    if (vowel === 'sukun' || vowel === 'none') {
      out += base;
      return;
    }

    if (shouldWaqfDropShort && (vowel === 'a' || vowel === 'i' || vowel === 'u' || vowel === 'in' || vowel === 'un')) {
      // Waqf at end of ayah: drop short final vowel (e.g., الرَّحِيمِ -> রাহীম, أَحَدٌ -> আহাদ)
      out += base;
      return;
    }

    if (shouldWaqfDropShort && vowel === 'an') {
      // Fathatan at Waqf becomes Madd Alif 'া' (e.g., شَدِيدًا -> শাদীদা)
      out += `${base}া`;
      return;
    }

    if (vowel === 'a' || vowel === 'i' || vowel === 'u') {
      out += base + vowelMatra(vowel, Boolean(opts.isLong && !(vowel === 'a' && opts.isEnd)));
      return;
    }

    const shortM = vowel === 'an' ? 'া' : vowel === 'in' ? 'ি' : 'ু';
    out += tanweenSuffix(base + shortM, nextFirst, opts.iqlab, opts.isEnd);
  };

  for (let i = 0; i < units.length; i++) {
    const u = units[i];
    const next = units[i + 1];
    const next2 = units[i + 2];

    if (u.silent) continue;

    // 1. Alif Wasla (ٱ)
    if (u.base === 'ٱ') {
      if (next && next.base === 'ل') {
        const afterLam = next2;
        // ٱلَّذِينَ / ٱلَّذِى / ٱلَّتِى (Lam itself carries Shadda + vowel)
        if (next.shadda && next.vowel !== 'none' && next.vowel !== 'sukun') {
          if (i === 0 && ctx.prevWordEndedWithVowel) {
            attachPrefixToPrev = 'ল';
          } else if (i === 0 && !ctx.prevWordEndedWithVowel) {
            out += 'আ';
          }
          continue;
        }
        const isSun =
          afterLam &&
          SUN_LETTERS.has(afterLam.base) &&
          (afterLam.shadda || next.vowel === 'none');
        if (next.vowel === 'none' && isSun) {
          if (i === 0 && ctx.prevWordEndedWithVowel) {
            const sunBn = CONSONANT_BASE[afterLam.base] || '';
            attachPrefixToPrev = sunBn;
            i++;
            continue;
          }
          if (i === 0 && !ctx.prevWordEndedWithVowel) {
            const sunBn = CONSONANT_BASE[afterLam.base] || '';
            if (afterLam.base === 'ل') {
              out += 'আল';
            } else {
              out += `আ${sunBn}-`;
            }
            i++;
            continue;
          }
          i++;
          continue;
        } else if (next.vowel === 'sukun' || next.vowel === 'none') {
          if (i === 0 && ctx.prevWordEndedWithVowel) {
            attachPrefixToPrev = 'ল';
          } else if (i === 0 && !ctx.prevWordEndedWithVowel) {
            out += 'আল';
          } else {
            out += 'ল';
          }
          i++;
          continue;
        }
      }

      if (i === 0 && !ctx.prevWordEndedWithVowel) {
        const third = units[i + 3];
        out += third && third.vowel === 'u' ? 'উ' : 'ই';
      } else if (
        i === 0 &&
        ctx.prevWordEndedWithVowel &&
        next &&
        (next.vowel === 'sukun' || next.vowel === 'none') &&
        CONSONANT_BASE[next.base]
      ) {
        // Attach the sukun consonant after Alif-Wasla to previous word (e.g. وَقَالَ ٱرْكَبُوا -> ওয়াকা-লার কাবূ)
        attachPrefixToPrev = CONSONANT_BASE[next.base];
        i++;
      }
      continue;
    }

    // 2. Definite article starting with regular Alif (ا) + Lam (ل) at start of word
    if (i === 0 && u.base === 'ا' && u.vowel === 'none' && next && next.base === 'ل') {
      if (next.vowel === 'none' && next2 && SUN_LETTERS.has(next2.base) && next2.shadda) {
        if (next2.base === 'ل') {
          out += 'আল';
        } else {
          out += `আ${CONSONANT_BASE[next2.base] || ''}-`;
        }
        i++;
        continue;
      }
      if (next.vowel === 'sukun') {
        out += 'আল';
        i++;
        continue;
      }
    }

    // 3. Bare Alif (ا) or Alif Maqsura (ى) without consonant function
    if (u.base === 'ا' || (u.base === 'ى' && !u.shadda && u.vowel === 'none')) {
      if (u.vowel === 'none' && !u.shadda && !u.khanjariya) {
        if (i > 0 && units[i - 1].vowel === 'an') {
          continue;
        }
        if (i === 0) {
          out += 'আ';
        }
        continue;
      }
      if (u.base === 'ى' && u.khanjariya && u.vowel === 'none') {
        continue;
      }
    }

    // 4. Uthmani Waw-as-Alif seat (وٰ)
    if (u.base === 'و' && u.vowel === 'none' && !u.shadda && u.khanjariya) {
      continue;
    }

    // 5. Long vowel (Madd) & small markers lookahead
    let effectiveVowel = u.vowel;
    let isLong = false;
    let consumedNext = false;

    if (u.khanjariya) {
      if (effectiveVowel === 'none') effectiveVowel = 'a';
      isLong = true;
    }
    if (u.maddah) {
      if (effectiveVowel === 'none') effectiveVowel = 'a';
      isLong = true;
    }
    if (u.smallWaw && (effectiveVowel === 'u' || effectiveVowel === 'none')) {
      effectiveVowel = 'u';
      isLong = true;
    }
    if (u.smallYa && (effectiveVowel === 'i' || effectiveVowel === 'none')) {
      effectiveVowel = 'i';
      isLong = true;
    }

    if (effectiveVowel === 'a' && next && !next.silent) {
      if (
        (next.base === 'ا' && next.vowel === 'none' && !next.shadda && !next.rectZero) ||
        (next.base === 'ى' && next.vowel === 'none' && !next.shadda) ||
        (next.base === 'و' && next.vowel === 'none' && next.khanjariya && !next.shadda)
      ) {
        isLong = true;
        consumedNext = true;
      }
    } else if (effectiveVowel === 'i' && next && !next.silent) {
      if (
        (next.base === 'ي' || next.base === 'ى') &&
        (next.vowel === 'none' || next.vowel === 'sukun') &&
        !next.shadda
      ) {
        isLong = true;
        consumedNext = true;
      }
    } else if (effectiveVowel === 'u' && next && !next.silent) {
      if (
        next.base === 'و' &&
        (next.vowel === 'none' || next.vowel === 'sukun') &&
        !next.shadda
      ) {
        isLong = true;
        consumedNext = true;
      }
    }

    const effectiveEnd = consumedNext ? isEndBoundary(units, i + 1) : isEndBoundary(units, i);
    const suppressInitialShadda =
      (i === 0 && ctx.prevWordEndedWithNunOrTanween) ||
      (i === 0 && ctx.prevWordEndedWithMeemSakinah && u.base === 'م' && u.shadda) ||
      Boolean(
        u.shadda &&
          i === 1 &&
          units[0].base === 'ٱ' &&
          u.base === 'ل' &&
          ctx.prevWordEndedWithVowel
      ) ||
      Boolean(
        u.shadda &&
          i === 2 &&
          (units[0].base === 'ٱ' || (units[0].base === 'ا' && units[0].vowel === 'none')) &&
          units[1].base === 'ل' &&
          units[1].vowel === 'none' &&
          SUN_LETTERS.has(u.base)
      );

    // 6. Diphthong checks
    const isDiphthongYa =
      effectiveVowel === 'a' &&
      !consumedNext &&
      next &&
      !next.silent &&
      (next.base === 'ي' || next.base === 'ى') &&
      next.vowel === 'sukun' &&
      !next.shadda;

    const isDiphthongWaw =
      effectiveVowel === 'a' &&
      !consumedNext &&
      next &&
      !next.silent &&
      next.base === 'و' &&
      next.vowel === 'sukun' &&
      !next.shadda;

    // 7. Waw (و)
    if (u.base === 'و') {
      if (u.vowel === 'none' && !u.shadda && !u.khanjariya) {
        continue;
      }
      const shouldWaqf = effectiveEnd && ctx.isLastWordInAyah && !isLong;
      if (u.shadda && !suppressInitialShadda) {
        const prevUnit = units[i - 1];
        const joiner = prevUnit?.vowel === 'u' ? 'উওয়' : 'ওওয়';
        if (shouldWaqf && effectiveVowel !== 'an') {
          out += prevUnit?.vowel === 'u' ? 'উও' : 'ওও';
        } else if (effectiveVowel === 'a') {
          out += `${joiner}${isLong && !effectiveEnd ? 'া-' : 'া'}`;
        } else if (effectiveVowel === 'i') {
          out += `${joiner}${isLong ? 'ী' : 'ি'}`;
        } else if (effectiveVowel === 'u') {
          out += `${joiner}${isLong ? 'ূ' : 'ু'}`;
        } else if (effectiveVowel === 'an' || effectiveVowel === 'in' || effectiveVowel === 'un') {
          const m = effectiveVowel === 'an' ? 'া' : effectiveVowel === 'in' ? 'ি' : 'ু';
          out += tanweenSuffix(`${joiner}${m}`, ctx.nextWordFirstUnit?.base, u.iqlabMeem, effectiveEnd);
        } else {
          out += 'ও';
        }
      } else if (effectiveVowel === 'a') {
        out += isDiphthongYa
          ? 'ওয়াই'
          : isDiphthongWaw
            ? 'ওয়াও'
            : `ওয়${isLong && !effectiveEnd ? 'া-' : 'া'}`;
        if (isDiphthongYa || isDiphthongWaw) i++;
      } else if (effectiveVowel === 'i') {
        out += isLong ? 'উঈ' : 'উই';
      } else if (effectiveVowel === 'u') {
        out += isLong ? 'ঊ' : 'উ';
      } else if (effectiveVowel === 'an' || effectiveVowel === 'in' || effectiveVowel === 'un') {
        if (shouldWaqf && effectiveVowel === 'an') {
          out += 'ওয়া';
        } else {
          const stem = effectiveVowel === 'an' ? 'ওয়া' : effectiveVowel === 'in' ? 'উই' : 'উ';
          out += tanweenSuffix(stem, ctx.nextWordFirstUnit?.base, u.iqlabMeem, effectiveEnd);
        }
      } else {
        out += 'ও';
      }
      if (consumedNext) i++;
      continue;
    }

    // 8. Ya (ي) or Uthmani consonant Alif Maqsura (ى with shadda/vowel, e.g. ٱلْحَىُّ)
    if (u.base === 'ي' || (u.base === 'ى' && (u.shadda || u.vowel !== 'none'))) {
      if (u.vowel === 'none' && !u.shadda) {
        continue;
      }
      const prevUnit = units[i - 1];
      const useBengaliY =
        i > 0 &&
        prevUnit &&
        prevUnit.base !== 'و' &&
        prevUnit.base !== 'ف' &&
        prevUnit.base !== 'ب' &&
        prevUnit.base !== 'ل' &&
        (prevUnit.vowel === 'a' ||
          prevUnit.vowel === 'i' ||
          prevUnit.vowel === 'u' ||
          prevUnit.base === 'ا' ||
          prevUnit.khanjariya);

      if (u.shadda && !suppressInitialShadda) {
        const stem = out.endsWith('ি') || out.endsWith('ই') ? 'য়্য' : 'ইয়্য';
        if (effectiveVowel === 'a') {
          out += `${stem}${isLong && !effectiveEnd ? 'া-' : 'া'}`;
        } else if (effectiveVowel === 'i') {
          out += `${stem}${isLong ? 'ী' : 'ি'}`;
        } else if (effectiveVowel === 'u') {
          out += `${stem}${isLong ? 'ূ' : 'ু'}`;
        } else if (effectiveVowel === 'an' || effectiveVowel === 'in' || effectiveVowel === 'un') {
          if (effectiveEnd && ctx.isLastWordInAyah && effectiveVowel === 'an') {
            out += `${stem}া`;
          } else {
            const m = effectiveVowel === 'an' ? 'া' : effectiveVowel === 'in' ? 'ি' : 'ু';
            out += tanweenSuffix(`${stem}${m}`, ctx.nextWordFirstUnit?.base, u.iqlabMeem, effectiveEnd);
          }
        } else {
          out += stem;
        }
      } else {
        const yCons = useBengaliY ? 'য়' : 'ইয়';
        if (isDiphthongYa) {
          out += `${yCons}াই`;
          i++;
        } else if (isDiphthongWaw) {
          out += `${yCons}াও`;
          i++;
        } else if (effectiveVowel === 'a') {
          out += `${yCons}${isLong && !effectiveEnd ? 'া-' : 'া'}`;
        } else if (effectiveVowel === 'i') {
          out += useBengaliY ? (isLong ? 'য়ী' : 'য়ি') : isLong ? 'ইয়ী' : 'ইয়ি';
        } else if (effectiveVowel === 'u') {
          out += `${yCons}${isLong ? 'ূ' : 'ু'}`;
        } else if (effectiveVowel === 'an' || effectiveVowel === 'in' || effectiveVowel === 'un') {
          if (effectiveEnd && ctx.isLastWordInAyah && effectiveVowel === 'an') {
            out += `${yCons}া`;
          } else {
            const m = effectiveVowel === 'an' ? 'া' : effectiveVowel === 'in' ? 'ি' : 'ু';
            out += tanweenSuffix(`${yCons}${m}`, ctx.nextWordFirstUnit?.base, u.iqlabMeem, effectiveEnd);
          }
        } else {
          out += 'ই';
        }
      }
      if (consumedNext) i++;
      continue;
    }

    // 9. Hamza & Carriers
    if (isHamzaCarrier(u.base)) {
      let v = effectiveVowel;
      let longFlag = isLong;
      if (u.base === 'آ') {
        v = 'a';
        longFlag = true;
      }
      if (u.base === 'إ' && v === 'none') v = 'i';
      if (u.base === 'أ' && v === 'none') v = 'a';

      if (v === 'sukun') {
        out += '’';
      } else if (v === 'none') {
        // silent carrier
      } else if (isDiphthongYa) {
        out += 'আই';
        i++;
      } else if (isDiphthongWaw) {
        out += 'আও';
        i++;
      } else if (v === 'a' || v === 'i' || v === 'u') {
        out += standaloneVowel(v, longFlag && !(v === 'a' && effectiveEnd));
      } else if (v === 'an' || v === 'in' || v === 'un') {
        if (effectiveEnd && ctx.isLastWordInAyah && v === 'an') {
          out += 'আ';
        } else if (effectiveEnd && ctx.isLastWordInAyah) {
          out += '’';
        } else {
          const s = v === 'an' ? 'আ' : v === 'in' ? 'ই' : 'উ';
          out += tanweenSuffix(s, ctx.nextWordFirstUnit?.base, u.iqlabMeem, effectiveEnd);
        }
      }
      if (consumedNext) i++;
      continue;
    }

    // 10. Ayn (ع)
    if (u.base === 'ع') {
      if (isDiphthongYa) {
        out += 'আই';
        i++;
      } else if (isDiphthongWaw) {
        out += 'আও';
        i++;
      } else {
        emitConsonantWithVowel('', effectiveVowel, {
          isLong,
          shadda: u.shadda,
          isAyn: true,
          isEnd: effectiveEnd,
          iqlab: u.iqlabMeem,
          suppressInitialShadda,
        });
      }
      if (consumedNext) i++;
      continue;
    }

    // 11. Ta Marbuta (ة) at end of Ayah -> Waqf 'হ'
    if (u.base === 'ة' && effectiveEnd && ctx.isLastWordInAyah) {
      out += 'হ';
      continue;
    }

    // 11.5. Imalah special case (مَجْر۪ىٰهَا in Surah 11:41)
    if (u.imalah) {
      const bnCons = CONSONANT_BASE[u.base] || '';
      out += `${bnCons}ে`;
      if (next && next.base === 'ى' && next.khanjariya) {
        i++;
      }
      continue;
    }

    // 11.6. Idgham Mutajanisayn: silent د before تّ (e.g. عَبَدتُّمْ), silent ط before ت (e.g. بَسَطتَّ)
    if (
      (u.base === 'د' || u.base === 'ط') &&
      (u.vowel === 'sukun' || u.vowel === 'none') &&
      !u.shadda &&
      next &&
      next.base === 'ت'
    ) {
      if (u.base === 'د' && next.shadda) {
        continue;
      }
    }

    // 12. Nun Sakinah (نْ / bare ن) Tajweed
    if (u.base === 'ن' && (u.vowel === 'sukun' || u.vowel === 'none') && !u.shadda) {
      const nextChar =
        next && !next.silent ? next.base : isEndBoundary(units, i) ? ctx.nextWordFirstUnit?.base : undefined;
      if (nextChar === 'ب') {
        out += 'ম';
        continue;
      }
      if (nextChar === 'م') {
        out += 'ম';
        continue;
      }
      if (nextChar === 'و') {
        out += 'ওঁ';
        continue;
      }
      if (nextChar === 'ي') {
        out += 'ইঁ';
        continue;
      }
      if (nextChar === 'ل') {
        out += 'ল';
        continue;
      }
      if (nextChar === 'ر') {
        out += 'র';
        continue;
      }
      out += 'ন';
      continue;
    }

    // 13. Standard Arabic consonants
    const bnCons = CONSONANT_BASE[u.base];
    if (bnCons) {
      if (isDiphthongYa) {
        const doubled =
          u.shadda && !suppressInitialShadda ? BENGALI_SHADDA_MAP[bnCons] || `${bnCons}${bnCons}` : bnCons;
        out += `${doubled}াই`;
        i++;
      } else if (isDiphthongWaw) {
        const doubled =
          u.shadda && !suppressInitialShadda ? BENGALI_SHADDA_MAP[bnCons] || `${bnCons}${bnCons}` : bnCons;
        out += `${doubled}াও`;
        i++;
      } else {
        emitConsonantWithVowel(bnCons, effectiveVowel, {
          isLong,
          shadda: u.shadda,
          isEnd: effectiveEnd,
          iqlab: u.iqlabMeem,
          suppressInitialShadda,
        });
      }
      if (consumedNext) i++;
      continue;
    }
  }

  const cleaned = out.replace(/-+$/g, '').replace(/--+/g, '-');
  return {
    attachPrefixToPrev,
    text: cleaned,
    endedWithVowel: getWordEndingVowel(units),
    endedWithNunOrTanween,
  };
}

export function arabicToBengaliTransliteration(arabicText: string): string {
  const normalized = stripNonLetterQuranMarks(arabicText);
  if (!normalized) return '';

  const words = normalized.split(' ').filter(Boolean);
  const parsedWords = words.map((w) => parseArabicWord(w));
  const result: string[] = [];

  let prevWordEndedWithVowel: 'a' | 'i' | 'u' | null = null;
  let prevWordEndedWithNunOrTanween = false;
  let prevWordEndedWithMeemSakinah = false;

  for (let idx = 0; idx < words.length; idx++) {
    const word = words[idx];
    const currentUnits = parsedWords[idx];
    const nextUnits = idx + 1 < parsedWords.length ? parsedWords[idx + 1] : undefined;
    const nextWordFirstUnit = nextUnits ? firstSoundingUnit(nextUnits) : undefined;

    const {attachPrefixToPrev, text, endedWithVowel, endedWithNunOrTanween} = transliterateWord(
      word,
      {
        prevWordEndedWithVowel,
        prevWordEndedWithNunOrTanween,
        prevWordEndedWithMeemSakinah,
        isLastWordInAyah: idx === words.length - 1,
        nextWordFirstUnit,
      }
    );

    if (attachPrefixToPrev && result.length > 0) {
      result[result.length - 1] = `${result[result.length - 1]}${attachPrefixToPrev}`;
    }
    if (text) {
      result.push(text);
    }

    prevWordEndedWithVowel = endedWithVowel;
    prevWordEndedWithNunOrTanween = endedWithNunOrTanween;
    prevWordEndedWithMeemSakinah = wordEndsWithMeemSakinah(currentUnits);
  }

  return result.join(' ').replace(/\s+/g, ' ').trim();
}
