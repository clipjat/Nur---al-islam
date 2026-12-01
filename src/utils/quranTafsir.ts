import {QURAN_SURAHS} from '../data/quranData';

export type TafsirSourceId = 'bengali-mokhtasar' | 'bn-tafsir-ahsanul-bayaan';

export interface TafsirEntry {
  sourceId: TafsirSourceId;
  sourceNameBn: string;
  text: string;
}

export const TAFSIR_SOURCES: {id: TafsirSourceId; labelBn: string}[] = [
  {id: 'bengali-mokhtasar', labelBn: 'সংক্ষিপ্ত তাফসির (আল-মুখতাসার)'},
  {id: 'bn-tafsir-ahsanul-bayaan', labelBn: 'তাফসির আহসানুল বায়ান'},
];

// Session-only memory cache (online-first, no bulk offline storage)
const tafsirSessionCache = new Map<string, TafsirEntry>();

export function getGlobalAyahNumber(surahId: number, ayahInSurah: number): number {
  let offset = 0;
  for (const s of QURAN_SURAHS) {
    if (s.id < surahId) {
      offset += s.totalAyahs;
    } else {
      break;
    }
  }
  return offset + Math.max(1, ayahInSurah);
}

export function getAyahAudioUrl(
  surahId: number,
  ayahInSurah: number,
  reciterId: string
): string {
  const globalNum = getGlobalAyahNumber(surahId, ayahInSurah);
  switch (reciterId) {
    case 'abdulbasit':
      return `https://cdn.islamic.network/quran/audio/64/ar.abdulbasitmurattal/${globalNum}.mp3`;
    case 'husary':
      return `https://cdn.islamic.network/quran/audio/128/ar.husary/${globalNum}.mp3`;
    case 'sudais':
      return `https://cdn.islamic.network/quran/audio/64/ar.abdurrahmaansudais/${globalNum}.mp3`;
    case 'alafasy':
    default:
      return `https://cdn.islamic.network/quran/audio/128/ar.alafasy/${globalNum}.mp3`;
  }
}

function getSourceLabel(sourceId: TafsirSourceId): string {
  return (
    TAFSIR_SOURCES.find((s) => s.id === sourceId)?.labelBn ||
    'সংক্ষিপ্ত তাফসির'
  );
}

function sanitizeTafsirText(raw: string): string {
  return raw
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+\n/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

export async function fetchAyahTafsir(
  surahId: number,
  ayahInSurah: number,
  preferredSource: TafsirSourceId = 'bengali-mokhtasar'
): Promise<TafsirEntry> {
  const primaryKey = `${preferredSource}:${surahId}:${ayahInSurah}`;
  const cached = tafsirSessionCache.get(primaryKey);
  if (cached) return cached;

  const fallbackSource: TafsirSourceId =
    preferredSource === 'bengali-mokhtasar'
      ? 'bn-tafsir-ahsanul-bayaan'
      : 'bengali-mokhtasar';

  const candidates: TafsirSourceId[] = [preferredSource, fallbackSource];

  for (const src of candidates) {
    const cacheKey = `${src}:${surahId}:${ayahInSurah}`;
    const existing = tafsirSessionCache.get(cacheKey);
    if (existing) return existing;

    try {
      const res = await fetch(
        `https://cdn.jsdelivr.net/gh/spa5k/tafsir_api@main/tafsir/${src}/${surahId}/${ayahInSurah}.json`
      );
      if (!res.ok) continue;
      const data = (await res.json()) as {text?: string};
      const clean = data?.text ? sanitizeTafsirText(data.text) : '';
      if (!clean) continue;

      const entry: TafsirEntry = {
        sourceId: src,
        sourceNameBn: getSourceLabel(src),
        text: clean,
      };
      tafsirSessionCache.set(cacheKey, entry);
      return entry;
    } catch {
      // try next source
    }
  }

  throw new Error('তাফসির লোড করা যায়নি। অনুগ্রহ করে ইন্টারনেট সংযোগ পরীক্ষা করুন।');
}
