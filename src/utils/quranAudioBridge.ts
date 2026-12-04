export type QuranAudioLanguageMode = 'arabic_only' | 'arabic_and_bangla';

export type NativePlayerPhase = 'idle' | 'buffering' | 'arabic' | 'bangla' | 'stream';

export interface NativeQuranAyahTrack {
  ayahNum: number;
  arabicAudioUrl: string;
  banglaText: string;
}

export interface NativeQuranPlayerState {
  mode: 'none' | 'stream' | 'playlist';
  isPlaying: boolean;
  isBuffering: boolean;
  phase: NativePlayerPhase;
  surahId: number;
  surahNameBn: string;
  reciterNameBn: string;
  ayahNum: number | null;
  includeBangla: boolean;
  currentTimeSec: number;
  durationSec: number;
  ayahRepeatCount?: number;
  rangeRepeatCount?: number;
  ayahRepeatIndex?: number;
  rangeLoopIndex?: number;
  playlistEnded?: boolean;
  streamCompleted?: boolean;
  completionSeq?: number;
  error?: string | null;
  ttsWarning?: string | null;
}

export interface NativeSurahQueueItem {
  surahId: number;
  surahNameBn: string;
  audioUrl: string;
}

export interface NoorQuranPlayerPlugin {
  playSurahStream?: (options: {
    surahId: number;
    surahNameBn: string;
    reciterNameBn: string;
    audioUrl: string;
    playbackRate: number;
    seekToSec?: number;
    repeatMode?: 'off' | 'one' | 'all';
    surahQueue?: NativeSurahQueueItem[];
  }) => Promise<{ok: boolean}>;
  playAyahPlaylist?: (options: {
    surahId: number;
    surahNameBn: string;
    reciterNameBn: string;
    startIndex: number;
    includeBangla: boolean;
    autoAdvance: boolean;
    repeatMode?: 'off' | 'one' | 'all';
    ayahRepeatCount?: number;
    rangeRepeatCount?: number;
    playbackRate: number;
    tracks: NativeQuranAyahTrack[];
  }) => Promise<{ok: boolean}>;
  pause?: () => Promise<{ok: boolean}>;
  resume?: () => Promise<{ok: boolean}>;
  next?: () => Promise<{ok: boolean}>;
  previous?: () => Promise<{ok: boolean}>;
  stop?: () => Promise<{ok: boolean}>;
  seekTo?: (options: {positionSec: number}) => Promise<{ok: boolean}>;
  setIncludeBangla?: (options: {enabled: boolean}) => Promise<{ok: boolean}>;
  setAutoAdvance?: (options: {enabled: boolean}) => Promise<{ok: boolean}>;
  setPlaybackRate?: (options: {rate: number}) => Promise<{ok: boolean}>;
  setRepeatMode?: (options: {mode: 'off' | 'one' | 'all'}) => Promise<{ok: boolean}>;
  setKeepScreenOn?: (options: {enabled: boolean}) => Promise<{ok: boolean}>;
  speakTts?: (options: {text: string; lang: string; rate?: number}) => Promise<{ok: boolean}>;
  prefetchTts?: (options: {text: string; lang: string}) => Promise<{ok: boolean}>;
  stopTts?: () => Promise<{ok: boolean}>;
  getState?: () => Promise<NativeQuranPlayerState>;
  addListener?: (
    eventName: string,
    cb: (state: NativeQuranPlayerState) => void
  ) => Promise<{remove: () => Promise<void>}> | {remove: () => void};
}

const QURAN_AUDIO_MODE_KEY = 'noor_quran_translation_audio';
const QURAN_KEEP_SCREEN_ON_KEY = 'noor_quran_keep_screen_on';
const QURAN_TAJWEED_KEY = 'noor_quran_tajweed_v1';

export function loadQuranAudioLanguageMode(): QuranAudioLanguageMode {
  try {
    const val = localStorage.getItem(QURAN_AUDIO_MODE_KEY);
    if (val === 'arabic_only') return 'arabic_only';
    return 'arabic_and_bangla';
  } catch {
    return 'arabic_and_bangla';
  }
}

export function saveQuranAudioLanguageMode(mode: QuranAudioLanguageMode): void {
  try {
    localStorage.setItem(QURAN_AUDIO_MODE_KEY, mode);
  } catch {
    // ignore storage errors
  }
}

export function loadQuranKeepScreenOn(): boolean {
  try {
    const val = localStorage.getItem(QURAN_KEEP_SCREEN_ON_KEY);
    if (val === 'false') return false;
    return true;
  } catch {
    return true;
  }
}

export function saveQuranKeepScreenOn(enabled: boolean): void {
  try {
    localStorage.setItem(QURAN_KEEP_SCREEN_ON_KEY, enabled ? 'true' : 'false');
  } catch {
    // ignore storage errors
  }
}

export function loadQuranTajweedEnabled(): boolean {
  try {
    const val = localStorage.getItem(QURAN_TAJWEED_KEY);
    if (val === 'false') return false;
    return true;
  } catch {
    return true;
  }
}

export function saveQuranTajweedEnabled(enabled: boolean): void {
  try {
    localStorage.setItem(QURAN_TAJWEED_KEY, enabled ? 'true' : 'false');
  } catch {
    // ignore storage errors
  }
}

export function cleanBengaliTextForTts(text: string): string {
  return text
    .replace(/[\u200B-\u200D\uFEFF\u0640]/g, '')
    .replace(/ﷺ/g, ' সাল্লাল্লাহু আলাইহি ওয়া সাল্লাম ')
    .replace(/\(\s*(?:সা[ঃ.]?|স\.|সাল্লাল্লাহু[^)]*)\s*\)/g, ', সাল্লাল্লাহু আলাইহি ওয়া সাল্লাম, ')
    .replace(/\(\s*(?:আ[ঃ.]?|আলাইহিস সালাম)\s*\)/g, ', আলাইহিস সালাম, ')
    .replace(/\(\s*(?:রা[ঃ.]?|রাদিয়াল্লাহু[^)]*)\s*\)/g, ', রাদিয়াল্লাহু আনহু, ')
    .replace(/\[[০-৯0-9]+\]|\([০-৯0-9]+\)/g, ' ')
    .replace(/[[\]]/g, ' ')
    .replace(/[()]/g, ', ')
    .replace(/[«»“”"'*_`~]/g, ' ')
    .replace(/\s*\/\s*/g, ' বা ')
    .replace(/[—–]+|--+|[:;]/g, ', ')
    .replace(/\.{2,}/g, '। ')
    .replace(/\s+([।?!,])/g, '$1')
    .replace(/([।?!,])/g, '$1 ')
    .replace(/,\s*,+/g, ',')
    .replace(/।\s*।+/g, '।')
    .replace(/\s+/g, ' ')
    .replace(/^[,\s]+/, '')
    .trim();
}

export function splitBengaliTtsChunks(text: string, maxLen = 175): string[] {
  const clean = cleanBengaliTextForTts(text);
  if (!clean) return [];
  if (clean.length <= maxLen) return [clean];

  const chunks: string[] = [];
  const sentences = clean.split(/(?<=[।?!;,])\s+/);
  let current = '';

  const pushLongSegment = (seg: string) => {
    const words = seg.split(' ');
    let buf = '';
    for (const w of words) {
      if (!w) continue;
      if (buf && buf.length + 1 + w.length > maxLen) {
        chunks.push(buf);
        buf = w;
      } else {
        buf = buf ? `${buf} ${w}` : w;
      }
    }
    if (buf) chunks.push(buf);
  };

  for (const s of sentences) {
    if (!s) continue;
    if (s.length > maxLen) {
      if (current) {
        chunks.push(current);
        current = '';
      }
      pushLongSegment(s);
      continue;
    }
    if (current && current.length + 1 + s.length > maxLen) {
      chunks.push(current);
      current = s;
    } else {
      current = current ? `${current} ${s}` : s;
    }
  }
  if (current) chunks.push(current);

  // Merge tiny trailing chunk with previous chunk when within server limit (<= 195 chars)
  if (chunks.length >= 2) {
    const last = chunks[chunks.length - 1];
    const prev = chunks[chunks.length - 2];
    if (last.length < 36 && prev.length + 1 + last.length <= 195) {
      chunks[chunks.length - 2] = `${prev} ${last}`;
      chunks.pop();
    }
  }

  return chunks;
}

function isNativePlatformRuntime(): boolean {
  return (
    typeof window !== 'undefined' &&
    Boolean(window.Capacitor?.isNativePlatform?.())
  );
}

export function buildWebBanglaTtsUrl(chunk: string): string {
  if (isNativePlatformRuntime()) {
    return `https://translate.googleapis.com/translate_tts?ie=UTF-8&tl=bn&client=tw-ob&q=${encodeURIComponent(chunk)}`;
  }
  return `/api/tts/bn?q=${encodeURIComponent(chunk)}`;
}

const banglaBlobUrlCache = new Map<string, string>();
const banglaInflightMap = new Map<string, Promise<string | null>>();
const MAX_BANGLA_BLOB_CACHE = 80;

export function peekWebBanglaChunkSync(chunk: string): string | null {
  const key = chunk.trim();
  if (!key) return null;
  const existing = banglaBlobUrlCache.get(key);
  if (existing) {
    banglaBlobUrlCache.delete(key);
    banglaBlobUrlCache.set(key, existing);
    return existing;
  }
  return null;
}

export function prefetchWebBanglaChunk(chunk: string): Promise<string | null> {
  const key = chunk.trim();
  if (!key || typeof window === 'undefined') return Promise.resolve(null);
  if (isNativePlatformRuntime()) {
    prefetchNativeTts(key, 'bn-BD');
    return Promise.resolve(null);
  }

  const existing = peekWebBanglaChunkSync(key);
  if (existing) {
    return Promise.resolve(existing);
  }

  const inflight = banglaInflightMap.get(key);
  if (inflight) return inflight;

  const task = fetch(buildWebBanglaTtsUrl(key), {referrerPolicy: 'no-referrer'})
    .then(async (res) => {
      if (!res.ok) return null;
      const blob = await res.blob();
      if (!blob || blob.size < 120) return null;
      const objUrl = URL.createObjectURL(blob);
      if (banglaBlobUrlCache.size >= MAX_BANGLA_BLOB_CACHE) {
        const oldestKey = banglaBlobUrlCache.keys().next().value;
        if (oldestKey !== undefined) {
          const oldUrl = banglaBlobUrlCache.get(oldestKey);
          banglaBlobUrlCache.delete(oldestKey);
          if (oldUrl) URL.revokeObjectURL(oldUrl);
        }
      }
      banglaBlobUrlCache.set(key, objUrl);
      return objUrl;
    })
    .catch(() => null)
    .finally(() => {
      banglaInflightMap.delete(key);
    });

  banglaInflightMap.set(key, task);
  return task;
}

export function prefetchWebBanglaChunks(chunks: string[]): void {
  for (const c of chunks.slice(0, 6)) {
    void prefetchWebBanglaChunk(c);
  }
}

export async function getWebBanglaAudioSrc(chunk: string): Promise<string> {
  const cached = peekWebBanglaChunkSync(chunk);
  if (cached) return cached;
  const blobUrl = await prefetchWebBanglaChunk(chunk);
  return blobUrl || buildWebBanglaTtsUrl(chunk);
}

// --- Arabic Pronunciation Audio Cache (for Noorani Qaida & Makhraj) ---

const arabicBlobUrlCache = new Map<string, string>();
const arabicInflightMap = new Map<string, Promise<string | null>>();
const MAX_ARABIC_BLOB_CACHE = 96;

export function buildArabicTtsUrl(text: string): string {
  if (isNativePlatformRuntime()) {
    return `https://translate.googleapis.com/translate_tts?ie=UTF-8&tl=ar&client=tw-ob&q=${encodeURIComponent(text)}`;
  }
  return `/api/tts/ar?q=${encodeURIComponent(text)}`;
}

export function peekArabicQaidaAudioSync(text: string): string | null {
  const key = text.trim();
  if (!key) return null;
  const existing = arabicBlobUrlCache.get(key);
  if (existing) {
    arabicBlobUrlCache.delete(key);
    arabicBlobUrlCache.set(key, existing);
    return existing;
  }
  return null;
}

export function prefetchArabicQaidaAudio(text: string): Promise<string | null> {
  const key = text.trim();
  if (!key || typeof window === 'undefined') return Promise.resolve(null);
  if (isNativePlatformRuntime()) {
    prefetchNativeTts(key, 'ar-SA');
    return Promise.resolve(null);
  }

  const existing = peekArabicQaidaAudioSync(key);
  if (existing) {
    return Promise.resolve(existing);
  }

  const inflight = arabicInflightMap.get(key);
  if (inflight) return inflight;

  const task = fetch(buildArabicTtsUrl(key), {referrerPolicy: 'no-referrer'})
    .then(async (res) => {
      if (!res.ok) return null;
      const blob = await res.blob();
      if (!blob || blob.size < 120) return null;
      const objUrl = URL.createObjectURL(blob);
      if (arabicBlobUrlCache.size >= MAX_ARABIC_BLOB_CACHE) {
        const oldestKey = arabicBlobUrlCache.keys().next().value;
        if (oldestKey !== undefined) {
          const oldUrl = arabicBlobUrlCache.get(oldestKey);
          arabicBlobUrlCache.delete(oldestKey);
          if (oldUrl) URL.revokeObjectURL(oldUrl);
        }
      }
      arabicBlobUrlCache.set(key, objUrl);
      return objUrl;
    })
    .catch(() => null)
    .finally(() => {
      arabicInflightMap.delete(key);
    });

  arabicInflightMap.set(key, task);
  return task;
}

export async function getArabicQaidaAudioSrc(text: string): Promise<string> {
  const cached = peekArabicQaidaAudioSync(text);
  if (cached) return cached;
  const blobUrl = await prefetchArabicQaidaAudio(text);
  return blobUrl || buildArabicTtsUrl(text);
}

export function hasNativeTtsSupport(): boolean {
  return Boolean(getNativeQuranPlayerPlugin()?.speakTts);
}

export function prefetchNativeTts(text: string, lang: 'bn-BD' | 'ar-SA'): void {
  const clean = text.trim();
  if (!clean) return;
  const plugin = getNativeQuranPlayerPlugin();
  if (plugin?.prefetchTts) {
    void plugin.prefetchTts({text: clean, lang}).catch(() => {});
  }
}

export async function speakNativeTts(
  text: string,
  lang: 'bn-BD' | 'ar-SA',
  rate = 0.95
): Promise<boolean> {
  const clean = text.trim();
  if (!clean) return false;
  const plugin = getNativeQuranPlayerPlugin();
  if (!plugin?.speakTts) return false;
  try {
    const res = await plugin.speakTts({text: clean, lang, rate});
    return Boolean(res?.ok);
  } catch {
    return false;
  }
}

export function stopNativeTts(): void {
  const plugin = getNativeQuranPlayerPlugin();
  if (plugin?.stopTts) {
    void plugin.stopTts().catch(() => {});
  }
}

export function cleanArabicTextForTts(text: string): string {
  return text
    .replace(/[\u200B-\u200D\uFEFF\u0640]/g, '')
    .replace(/\([^)]*\)/g, ' ')
    .replace(/[۝۞۩·•]+/g, '، ')
    .replace(/[ۚۖۗۘۙۛۜ]/g, '، ')
    .replace(/\s+([،؛.؟!])/g, '$1')
    .replace(/([،؛.؟!])\s*([،؛.؟!])+/g, '$1')
    .replace(/([،؛.؟!])/g, '$1 ')
    .replace(/\s+/g, ' ')
    .replace(/^[،؛.\s]+/, '')
    .trim();
}

export function splitArabicTtsChunks(text: string, maxLen = 155): string[] {
  const clean = cleanArabicTextForTts(text);
  if (!clean) return [];
  if (clean.length <= maxLen) return [clean];

  const chunks: string[] = [];
  const clauses = clean.split(/(?<=[،؛.؟!])\s+/);
  let current = '';

  const pushLongClause = (seg: string) => {
    const words = seg.split(' ');
    let buf = '';
    for (const w of words) {
      if (!w) continue;
      if (buf && buf.length + 1 + w.length > maxLen) {
        chunks.push(buf);
        buf = w;
      } else {
        buf = buf ? `${buf} ${w}` : w;
      }
    }
    if (buf) chunks.push(buf);
  };

  for (const c of clauses) {
    if (!c) continue;
    if (c.length > maxLen) {
      if (current) {
        chunks.push(current);
        current = '';
      }
      pushLongClause(c);
      continue;
    }
    if (current && current.length + 1 + c.length > maxLen) {
      chunks.push(current);
      current = c;
    } else {
      current = current ? `${current} ${c}` : c;
    }
  }
  if (current) chunks.push(current);

  if (chunks.length >= 2) {
    const last = chunks[chunks.length - 1];
    const prev = chunks[chunks.length - 2];
    if (last.length < 24 && prev.length + 1 + last.length <= maxLen + 15) {
      chunks[chunks.length - 2] = `${prev} ${last}`;
      chunks.pop();
    }
  }

  return chunks;
}

export function speakWebArabicText(text: string, rate = 0.88): Promise<boolean> {
  if (!isWebSpeechSynthesisSupported()) return Promise.resolve(false);
  const clean = cleanArabicTextForTts(text);
  if (!clean) return Promise.resolve(false);
  stopWebBengaliSpeech();

  return new Promise((resolve) => {
    let settled = false;
    let started = false;
    let startWatchdog: number | null = null;
    let fallbackTimer: number | null = null;

    const finish = (ok: boolean) => {
      if (settled) return;
      settled = true;
      if (startWatchdog !== null) window.clearTimeout(startWatchdog);
      if (fallbackTimer !== null) window.clearTimeout(fallbackTimer);
      resolve(ok);
    };

    try {
      const utterance = new SpeechSynthesisUtterance(clean);
      const voices = window.speechSynthesis.getVoices() || [];
      const arVoice =
        voices.find((v) => v.lang.toLowerCase() === 'ar-sa') ||
        voices.find((v) => v.lang.toLowerCase().startsWith('ar'));
      if (arVoice) {
        utterance.voice = arVoice;
        utterance.lang = arVoice.lang;
      } else {
        utterance.lang = 'ar-SA';
      }
      utterance.rate = Math.max(0.65, Math.min(1.25, rate));
      utterance.onstart = () => {
        started = true;
        if (startWatchdog !== null) {
          window.clearTimeout(startWatchdog);
          startWatchdog = null;
        }
      };
      utterance.onend = () => finish(true);
      utterance.onerror = () => finish(false);

      startWatchdog = window.setTimeout(() => {
        if (!started) {
          try {
            window.speechSynthesis.cancel();
          } catch {
            // ignore
          }
          finish(false);
        }
      }, 1800);

      const estimatedMs = Math.max(10000, Math.min(40000, clean.length * 160));
      fallbackTimer = window.setTimeout(() => {
        finish(started);
      }, estimatedMs);

      window.speechSynthesis.speak(utterance);
    } catch {
      finish(false);
    }
  });
}

let cachedNativePlayerPlugin: NoorQuranPlayerPlugin | null = null;

export function getNativeQuranPlayerPlugin(): NoorQuranPlayerPlugin | null {
  if (typeof window === 'undefined') return null;
  const cap = window.Capacitor;
  if (!cap?.isNativePlatform?.()) return null;

  if (cachedNativePlayerPlugin) {
    return cachedNativePlayerPlugin;
  }

  const existing = cap.Plugins?.NoorQuranPlayer as NoorQuranPlayerPlugin | undefined;
  if (existing && typeof existing.playAyahPlaylist === 'function') {
    cachedNativePlayerPlugin = existing;
    return existing;
  }

  const headers = Array.isArray(cap.PluginHeaders) ? cap.PluginHeaders : null;
  const headerExists = headers ? headers.some((h) => h?.name === 'NoorQuranPlayer') : false;

  if (headerExists && typeof cap.registerPlugin === 'function') {
    try {
      const registered = cap.registerPlugin<NoorQuranPlayerPlugin>('NoorQuranPlayer');
      if (registered && typeof registered.playAyahPlaylist === 'function') {
        cap.Plugins = cap.Plugins || {};
        cap.Plugins.NoorQuranPlayer = registered;
        cachedNativePlayerPlugin = registered;
        return registered;
      }
    } catch {
      // fall through
    }
  }

  return null;
}

export function isNativeQuranPlayerSupported(): boolean {
  return Boolean(getNativeQuranPlayerPlugin());
}

export function subscribeNativeQuranPlayerState(
  onState: (state: NativeQuranPlayerState) => void
): () => void {
  const plugin = getNativeQuranPlayerPlugin();
  if (!plugin || typeof window === 'undefined') return () => {};

  let removed = false;
  let handleRef: {remove?: () => void | Promise<void>} | null = null;

  try {
    if (typeof plugin.addListener === 'function') {
      const maybePromise = plugin.addListener('playerState', (state) => {
        if (!removed && state) onState(state);
      });
      if (maybePromise && typeof (maybePromise as Promise<{remove: () => Promise<void>}>).then === 'function') {
        void (maybePromise as Promise<{remove: () => Promise<void>}>).then((h) => {
          if (removed) {
            void h?.remove?.();
          } else {
            handleRef = h;
          }
        });
      } else if (maybePromise && typeof (maybePromise as {remove?: () => void}).remove === 'function') {
        handleRef = maybePromise as {remove: () => void};
      }
    }
  } catch {
    // ignore listener errors
  }

  return () => {
    removed = true;
    try {
      void handleRef?.remove?.();
    } catch {
      // ignore
    }
  };
}

// --- Web Browser Fallback: Bengali SpeechSynthesis & MediaSession ---

let activeSpeechCancel: (() => void) | null = null;

export function isWebSpeechSynthesisSupported(): boolean {
  return typeof window !== 'undefined' && 'speechSynthesis' in window && typeof SpeechSynthesisUtterance !== 'undefined';
}

export function stopWebBengaliSpeech(): void {
  if (activeSpeechCancel) {
    const cancelFn = activeSpeechCancel;
    activeSpeechCancel = null;
    cancelFn();
  }
  if (isWebSpeechSynthesisSupported()) {
    try {
      window.speechSynthesis.cancel();
    } catch {
      // ignore
    }
  }
}

export function speakWebBengaliText(
  text: string,
  rate = 1
): Promise<{spoken: boolean; reason?: 'unsupported' | 'cancelled' | 'error'}> {
  if (!isWebSpeechSynthesisSupported()) {
    return Promise.resolve({spoken: false, reason: 'unsupported'});
  }
  const clean = text.trim();
  if (!clean) {
    return Promise.resolve({spoken: false, reason: 'error'});
  }

  stopWebBengaliSpeech();

  return new Promise((resolve) => {
    let settled = false;
    let started = false;
    let startWatchdog: number | null = null;
    let fallbackTimer: number | null = null;

    const finish = (res: {spoken: boolean; reason?: 'unsupported' | 'cancelled' | 'error'}) => {
      if (settled) return;
      settled = true;
      if (startWatchdog !== null) window.clearTimeout(startWatchdog);
      if (fallbackTimer !== null) window.clearTimeout(fallbackTimer);
      if (activeSpeechCancel === cancelSpeech) {
        activeSpeechCancel = null;
      }
      resolve(res);
    };

    const cancelSpeech = () => {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // ignore
      }
      finish({spoken: false, reason: 'cancelled'});
    };

    activeSpeechCancel = cancelSpeech;

    try {
      const utterance = new SpeechSynthesisUtterance(clean);
      const voices = window.speechSynthesis.getVoices() || [];
      const bnVoice =
        voices.find((v) => v.lang.toLowerCase() === 'bn-bd') ||
        voices.find((v) => v.lang.toLowerCase() === 'bn-in') ||
        voices.find((v) => v.lang.toLowerCase().startsWith('bn'));

      if (bnVoice) {
        utterance.voice = bnVoice;
        utterance.lang = bnVoice.lang;
      } else {
        utterance.lang = 'bn-BD';
      }

      utterance.rate = Math.max(0.75, Math.min(1.4, rate));
      utterance.pitch = 1;

      utterance.onstart = () => {
        started = true;
        if (startWatchdog !== null) {
          window.clearTimeout(startWatchdog);
          startWatchdog = null;
        }
      };
      utterance.onend = () => finish({spoken: true});
      utterance.onerror = () => finish({spoken: false, reason: 'error'});

      // If browser never starts speech within 1.8s (common on mobile WebView), fail fast so next ayah doesn't hang
      startWatchdog = window.setTimeout(() => {
        if (!started) {
          try {
            window.speechSynthesis.cancel();
          } catch {
            // ignore
          }
          finish({spoken: false, reason: 'unsupported'});
        }
      }, 1800);

      const estimatedMs = Math.max(12000, Math.min(45000, clean.length * 140));
      fallbackTimer = window.setTimeout(() => {
        finish({spoken: started, reason: started ? undefined : 'error'});
      }, estimatedMs);

      window.speechSynthesis.speak(utterance);
    } catch {
      finish({spoken: false, reason: 'error'});
    }
  });
}

export function updateWebMediaSession(options: {
  title: string;
  artist: string;
  album?: string;
  isPlaying: boolean;
  onPlay?: () => void;
  onPause?: () => void;
  onPrev?: () => void;
  onNext?: () => void;
  onStop?: () => void;
}): void {
  if (typeof navigator === 'undefined' || !('mediaSession' in navigator)) return;
  try {
    const ms = navigator.mediaSession;
    if (typeof MediaMetadata !== 'undefined') {
      ms.metadata = new MediaMetadata({
        title: options.title,
        artist: options.artist,
        album: options.album || 'Nur - al islam Player',
        artwork: [
          {src: '/pwa-192x192.png', sizes: '192x192', type: 'image/png'},
          {src: '/pwa-512x512.png', sizes: '512x512', type: 'image/png'},
        ],
      });
    }
    ms.playbackState = options.isPlaying ? 'playing' : 'paused';
    ms.setActionHandler('play', options.onPlay || null);
    ms.setActionHandler('pause', options.onPause || null);
    ms.setActionHandler('previoustrack', options.onPrev || null);
    ms.setActionHandler('nexttrack', options.onNext || null);
    ms.setActionHandler('stop', options.onStop || null);
  } catch {
    // ignore unsupported mediaSession actions
  }
}

export function clearWebMediaSession(): void {
  if (typeof navigator === 'undefined' || !('mediaSession' in navigator)) return;
  try {
    navigator.mediaSession.playbackState = 'none';
    navigator.mediaSession.setActionHandler('play', null);
    navigator.mediaSession.setActionHandler('pause', null);
    navigator.mediaSession.setActionHandler('previoustrack', null);
    navigator.mediaSession.setActionHandler('nexttrack', null);
    navigator.mediaSession.setActionHandler('stop', null);
  } catch {
    // ignore
  }
}
