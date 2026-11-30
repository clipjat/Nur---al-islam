import {SurahVerse} from '../types/islamic';
import {arabicToBengaliTransliteration} from './arabicToBengali';

export const QURAN_RESUME_STORAGE_KEY = 'noor_quran_resume_v1';
export const QURAN_RESUME_EVENT = 'noor-quran-resume-updated';

export interface QuranResumeState {
  lastReadSurahId: number;
  lastReadSurahNameBn: string;
  lastReadAyah: number;
  lastReadTotalAyahs: number;
  lastReadAt: number;
  lastAudioSurahId?: number;
  lastAudioSurahNameBn?: string;
  lastAudioTimeSec?: number;
  lastAudioReciterId?: string;
  lastAudioAt?: number;
}

export function loadQuranResumeState(): QuranResumeState | null {
  try {
    const raw = localStorage.getItem(QURAN_RESUME_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<QuranResumeState>;
    if (
      !parsed ||
      typeof parsed.lastReadSurahId !== 'number' ||
      typeof parsed.lastReadAyah !== 'number'
    ) {
      return null;
    }
    return {
      lastReadSurahId: parsed.lastReadSurahId,
      lastReadSurahNameBn: parsed.lastReadSurahNameBn || 'কুরআন মাজীদ',
      lastReadAyah: Math.max(1, parsed.lastReadAyah),
      lastReadTotalAyahs: Math.max(1, parsed.lastReadTotalAyahs || 7),
      lastReadAt: typeof parsed.lastReadAt === 'number' ? parsed.lastReadAt : Date.now(),
      lastAudioSurahId:
        typeof parsed.lastAudioSurahId === 'number' ? parsed.lastAudioSurahId : undefined,
      lastAudioSurahNameBn: parsed.lastAudioSurahNameBn,
      lastAudioTimeSec:
        typeof parsed.lastAudioTimeSec === 'number' ? parsed.lastAudioTimeSec : undefined,
      lastAudioReciterId: parsed.lastAudioReciterId,
      lastAudioAt: typeof parsed.lastAudioAt === 'number' ? parsed.lastAudioAt : undefined,
    };
  } catch {
    return null;
  }
}

function writeResumeState(next: QuranResumeState): void {
  try {
    localStorage.setItem(QURAN_RESUME_STORAGE_KEY, JSON.stringify(next));
    window.dispatchEvent(new Event(QURAN_RESUME_EVENT));
  } catch {
    // ignore storage errors
  }
}

export function saveLastReadPosition(params: {
  surahId: number;
  surahNameBn: string;
  ayah: number;
  totalAyahs: number;
}): QuranResumeState {
  const existing = loadQuranResumeState();
  const next: QuranResumeState = {
    ...existing,
    lastReadSurahId: params.surahId,
    lastReadSurahNameBn: params.surahNameBn,
    lastReadAyah: Math.max(1, Math.min(params.totalAyahs, params.ayah)),
    lastReadTotalAyahs: Math.max(1, params.totalAyahs),
    lastReadAt: Date.now(),
  };
  writeResumeState(next);
  return next;
}

export function saveLastAudioPosition(params: {
  surahId: number;
  surahNameBn: string;
  timeSec: number;
  reciterId: string;
}): void {
  const existing = loadQuranResumeState();
  const next: QuranResumeState = {
    lastReadSurahId: existing?.lastReadSurahId ?? params.surahId,
    lastReadSurahNameBn: existing?.lastReadSurahNameBn ?? params.surahNameBn,
    lastReadAyah: existing?.lastReadAyah ?? 1,
    lastReadTotalAyahs: existing?.lastReadTotalAyahs ?? 7,
    lastReadAt: existing?.lastReadAt ?? Date.now(),
    lastAudioSurahId: params.surahId,
    lastAudioSurahNameBn: params.surahNameBn,
    lastAudioTimeSec: Math.max(0, Math.floor(params.timeSec)),
    lastAudioReciterId: params.reciterId,
    lastAudioAt: Date.now(),
  };
  writeResumeState(next);
}

// In-memory session cache for fetched Surahs (online-first, no persistent offline dump)
const sessionSurahCache = new Map<number, SurahVerse[]>();

function stripLeadingBismillah(surahId: number, ayahNum: number, arabic: string): string {
  const withoutBom = arabic.replace(/^\uFEFF/, '');
  if (surahId === 1 || surahId === 9 || ayahNum !== 1) return withoutBom.trim();
  return withoutBom
    .replace(
      /^\s*ب[\u064B-\u0670]*س[\u064B-\u0670]*م[\u064B-\u0670]*\s+[ٱا]ل[\u064B-\u0670]*ل[\u064B-\u0670]*ه[\u064B-\u0670]*\s+[ٱا]لر[\u064B-\u0670]*ح[\u064B-\u0670]*م[\u064B-\u0670]*ن[\u064B-\u0670]*\s+[ٱا]لر[\u064B-\u0670]*ح[\u064B-\u0670]*ي[\u064B-\u0670]*م[\u064B-\u0670]*\s*/u,
      ''
    )
    .trim();
}

export function getCachedSurahVerses(surahId: number): SurahVerse[] | undefined {
  return sessionSurahCache.get(surahId);
}

interface AlQuranCloudEditionResponse {
  code: number;
  status: string;
  data: Array<{
    ayahs: Array<{
      numberInSurah: number;
      text: string;
    }>;
    edition: {
      identifier: string;
    };
  }>;
}

function isUsableBengaliTransliteration(text?: string): text is string {
  if (!text) return false;
  const trimmed = text.trim();
  if (!trimmed || trimmed.endsWith('...') || trimmed.endsWith('…')) return false;
  return !/[A-Za-z]/.test(trimmed);
}

export async function fetchFullSurahVerses(
  surahId: number,
  curatedVerses?: SurahVerse[]
): Promise<SurahVerse[]> {
  const cached = sessionSurahCache.get(surahId);
  if (cached && cached.length > 0) {
    return cached;
  }

  const res = await fetch(
    `https://api.alquran.cloud/v1/surah/${surahId}/editions/quran-uthmani,bn.bengali`
  );
  if (!res.ok) {
    throw new Error(`HTTP ${res.status}`);
  }
  const payload = (await res.json()) as AlQuranCloudEditionResponse;
  if (!payload || payload.code !== 200 || !Array.isArray(payload.data) || payload.data.length < 2) {
    throw new Error('Invalid API response');
  }

  const arabicEd =
    payload.data.find((d) => d.edition?.identifier === 'quran-uthmani') || payload.data[0];
  const bengaliEd =
    payload.data.find((d) => d.edition?.identifier === 'bn.bengali') || payload.data[1];

  const curatedMap = new Map<number, SurahVerse>(
    (curatedVerses || []).map((v) => [v.numberInSurah, v])
  );

  const merged: SurahVerse[] = arabicEd.ayahs.map((arAyah, index) => {
    const num = arAyah.numberInSurah;
    const curated = curatedMap.get(num);
    const cleanArabic = stripLeadingBismillah(surahId, num, arAyah.text);
    const bnText = bengaliEd?.ayahs[index]?.text || curated?.bengali || '';
    const trText = isUsableBengaliTransliteration(curated?.transliteration)
      ? curated.transliteration
      : arabicToBengaliTransliteration(cleanArabic);

    return {
      numberInSurah: num,
      arabic: cleanArabic,
      transliteration: trText,
      bengali: curated?.bengali || bnText,
    };
  });

  sessionSurahCache.set(surahId, merged);
  return merged;
}
