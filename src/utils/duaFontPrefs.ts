export interface DuaFontPrefs {
  arabicLevel: number; // 0..4 (default 2)
  banglaLevel: number; // 0..4 (default 1)
}

const FONT_PREFS_KEY = 'noor_dua_font_prefs_v1';
export const DUA_FONT_PREFS_EVENT = 'noor_dua_font_prefs_changed';

export const DEFAULT_DUA_FONT_PREFS: DuaFontPrefs = {
  arabicLevel: 2,
  banglaLevel: 1,
};

export const ARABIC_FONT_CLASSES = [
  'text-lg sm:text-xl leading-[2.0]',
  'text-xl sm:text-2xl leading-[2.1]',
  'text-2xl sm:text-3xl leading-[2.2]',
  'text-3xl sm:text-4xl leading-[2.3]',
  'text-4xl sm:text-5xl leading-[2.35]',
] as const;

export const BANGLA_FONT_CLASSES = [
  'text-xs leading-relaxed',
  'text-xs sm:text-sm leading-relaxed',
  'text-sm sm:text-base leading-relaxed',
  'text-base sm:text-lg leading-relaxed',
  'text-lg sm:text-xl leading-relaxed',
] as const;

export const FONT_LEVEL_LABELS_BN = [
  'ছোট',
  'স্বাভাবিক',
  'মাঝারি',
  'বড়',
  'খুব বড়',
] as const;

function clampLevel(val: unknown, fallback: number): number {
  if (typeof val !== 'number' || !Number.isFinite(val)) return fallback;
  return Math.max(0, Math.min(4, Math.round(val)));
}

export function loadDuaFontPrefs(): DuaFontPrefs {
  try {
    const raw = localStorage.getItem(FONT_PREFS_KEY);
    if (!raw) return DEFAULT_DUA_FONT_PREFS;
    const parsed = JSON.parse(raw) as Partial<DuaFontPrefs>;
    return {
      arabicLevel: clampLevel(parsed.arabicLevel, DEFAULT_DUA_FONT_PREFS.arabicLevel),
      banglaLevel: clampLevel(parsed.banglaLevel, DEFAULT_DUA_FONT_PREFS.banglaLevel),
    };
  } catch {
    return DEFAULT_DUA_FONT_PREFS;
  }
}

export function saveDuaFontPrefs(prefs: DuaFontPrefs): DuaFontPrefs {
  const safe: DuaFontPrefs = {
    arabicLevel: clampLevel(prefs.arabicLevel, DEFAULT_DUA_FONT_PREFS.arabicLevel),
    banglaLevel: clampLevel(prefs.banglaLevel, DEFAULT_DUA_FONT_PREFS.banglaLevel),
  };
  try {
    localStorage.setItem(FONT_PREFS_KEY, JSON.stringify(safe));
    window.dispatchEvent(new Event(DUA_FONT_PREFS_EVENT));
  } catch {
    // ignore storage errors
  }
  return safe;
}
