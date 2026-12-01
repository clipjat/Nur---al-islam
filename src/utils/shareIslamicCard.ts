import {ShareCardPayload} from '../types/islamic';

export interface CardTheme {
  id: string;
  label: string;
  bgStart: string;
  bgEnd: string;
  accent: string;
  textColor: string;
  subColor: string;
}

export const CARD_THEMES: CardTheme[] = [
  {
    id: 'emerald-night',
    label: 'গভীর পান্না',
    bgStart: '#06281E',
    bgEnd: '#0D4A36',
    accent: '#FBBF24',
    textColor: '#FFFFFF',
    subColor: '#A7F3D0',
  },
  {
    id: 'royal-teal',
    label: 'নীল-সবুজ',
    bgStart: '#0B2530',
    bgEnd: '#0F4C5C',
    accent: '#FCD34D',
    textColor: '#FFFFFF',
    subColor: '#BAE6FD',
  },
  {
    id: 'warm-parchment',
    label: 'সোনালী কাগজ',
    bgStart: '#FAF6EE',
    bgEnd: '#EFE6D2',
    accent: '#065F46',
    textColor: '#1C1917',
    subColor: '#047857',
  },
  {
    id: 'midnight-gold',
    label: 'রাতের সোনালী',
    bgStart: '#141414',
    bgEnd: '#26211A',
    accent: '#F59E0B',
    textColor: '#FAF8F5',
    subColor: '#FDE68A',
  },
];

function wrapCanvasText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string[] {
  const words = text.trim().split(/\s+/);
  const lines: string[] = [];
  let current = '';

  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (ctx.measureText(candidate).width <= maxWidth) {
      current = candidate;
    } else {
      if (current) lines.push(current);
      current = word;
    }
  }
  if (current) lines.push(current);
  return lines;
}

export async function renderIslamicCardToPngDataUrl(
  payload: ShareCardPayload,
  theme: CardTheme
): Promise<string> {
  if (typeof document !== 'undefined' && 'fonts' in document) {
    try {
      await document.fonts.ready;
    } catch {
      // ignore font loading failures
    }
  }

  const canvas = document.createElement('canvas');
  const size = 1080;
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D unsupported');

  // Gradient background
  const grad = ctx.createLinearGradient(0, 0, size, size);
  grad.addColorStop(0, theme.bgStart);
  grad.addColorStop(1, theme.bgEnd);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  // Subtle radial highlight
  const glow = ctx.createRadialGradient(size / 2, size * 0.36, 40, size / 2, size * 0.45, 520);
  glow.addColorStop(0, `${theme.accent}18`);
  glow.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, size, size);

  // Ornamental double border
  ctx.strokeStyle = `${theme.accent}66`;
  ctx.lineWidth = 4;
  ctx.strokeRect(48, 48, size - 96, size - 96);
  ctx.strokeStyle = `${theme.accent}33`;
  ctx.lineWidth = 2;
  ctx.strokeRect(66, 66, size - 132, size - 132);

  // Corner diamonds
  const corners = [
    [66, 66],
    [size - 66, 66],
    [66, size - 66],
    [size - 66, size - 66],
  ];
  ctx.fillStyle = `${theme.accent}99`;
  for (const [cx, cy] of corners) {
    ctx.beginPath();
    ctx.moveTo(cx, cy - 8);
    ctx.lineTo(cx + 8, cy);
    ctx.lineTo(cx, cy + 8);
    ctx.lineTo(cx - 8, cy);
    ctx.closePath();
    ctx.fill();
  }

  // Top label
  ctx.fillStyle = theme.accent;
  ctx.font = '600 30px "Hind Siliguri", "Noto Sans Bengali", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(payload.badge || 'ইসলামিক বাণী', size / 2, 152);

  // Pre-measure vertical layout to center gracefully
  const arabicTrimmed = (payload.arabic || '').trim();
  const banglaTrimmed = (payload.bangla || '').trim();

  ctx.font = arabicTrimmed.length > 140 ? '40px "Amiri", serif' : '46px "Amiri", serif';
  const arFont = ctx.font;
  const arLines = arabicTrimmed ? wrapCanvasText(ctx, arabicTrimmed, size - 200).slice(0, 5) : [];

  ctx.font = banglaTrimmed.length > 180 ? '600 32px "Hind Siliguri", "Noto Sans Bengali", sans-serif' : '600 38px "Hind Siliguri", "Noto Sans Bengali", sans-serif';
  const bnFont = ctx.font;
  const bnLines = banglaTrimmed
    ? wrapCanvasText(ctx, `“${banglaTrimmed}”`, size - 180).slice(0, 8)
    : [];

  const arLineH = arabicTrimmed.length > 140 ? 64 : 74;
  const bnLineH = banglaTrimmed.length > 180 ? 48 : 56;
  const blockHeight =
    (arLines.length > 0 ? arLines.length * arLineH + 28 : 0) + bnLines.length * bnLineH;
  const availableCenterY = 530;
  let yCursor = Math.max(245, availableCenterY - blockHeight / 2);

  if (arLines.length > 0) {
    ctx.fillStyle = theme.subColor;
    ctx.font = arFont;
    for (const line of arLines) {
      ctx.fillText(line, size / 2, yCursor);
      yCursor += arLineH;
    }
    yCursor += 28;
  }

  if (bnLines.length > 0) {
    ctx.fillStyle = theme.textColor;
    ctx.font = bnFont;
    for (const line of bnLines) {
      ctx.fillText(line, size / 2, yCursor);
      yCursor += bnLineH;
    }
  }

  // Reference & Brand footer
  ctx.fillStyle = theme.accent;
  ctx.font = '500 28px "Hind Siliguri", "Noto Sans Bengali", sans-serif';
  ctx.fillText(`— ${payload.reference || 'সংকলিত'}`, size / 2, size - 165);

  ctx.fillStyle = `${theme.textColor}AA`;
  ctx.font = '600 24px "Hind Siliguri", sans-serif';
  ctx.fillText('Nur - al islam', size / 2, size - 102);

  return canvas.toDataURL('image/png');
}

function dataUrlToFile(dataUrl: string, filename: string): File {
  const [header, base64] = dataUrl.split(',');
  const mimeMatch = header.match(/data:(.*?);/);
  const mime = mimeMatch ? mimeMatch[1] : 'image/png';
  const bin = atob(base64);
  const arr = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i += 1) {
    arr[i] = bin.charCodeAt(i);
  }
  return new File([arr], filename, {type: mime});
}

interface NativeSharePluginLike {
  shareCardImage?: (options: {
    base64: string;
    fileName: string;
    title: string;
    text: string;
  }) => Promise<{shared: boolean}>;
}

function getNativeSharePlugin(): NativeSharePluginLike | null {
  if (typeof window === 'undefined') return null;
  const cap = window.Capacitor;
  if (!cap?.isNativePlatform?.()) return null;
  const plugins = cap.Plugins as Record<string, unknown> | undefined;
  const plugin = plugins?.NoorPrayerWidget as NativeSharePluginLike | undefined;
  if (plugin && typeof plugin.shareCardImage === 'function') return plugin;
  const hasHeader = cap.PluginHeaders?.some((h) => h.name === 'NoorPrayerWidget');
  if (hasHeader && typeof cap.registerPlugin === 'function') {
    return cap.registerPlugin<NativeSharePluginLike>('NoorPrayerWidget');
  }
  return null;
}

export async function shareIslamicCardImage(
  payload: ShareCardPayload,
  theme: CardTheme
): Promise<'shared' | 'downloaded' | 'failed'> {
  try {
    const dataUrl = await renderIslamicCardToPngDataUrl(payload, theme);
    const fileName = `nur-al-islam-${Date.now()}.png`;
    const shareText = [payload.badge, payload.arabic, payload.bangla, `— ${payload.reference}`, 'Nur - al islam']
      .filter(Boolean)
      .join('\n\n');

    // 1. Native Android Capacitor direct image share
    const nativePlugin = getNativeSharePlugin();
    if (nativePlugin?.shareCardImage) {
      const base64 = dataUrl.split(',')[1] || '';
      if (base64) {
        try {
          const res = await nativePlugin.shareCardImage({
            base64,
            fileName,
            title: payload.badge || 'Nur - al islam',
            text: shareText,
          });
          if (res?.shared) return 'shared';
        } catch {
          // fallback to Web Share / Download
        }
      }
    }

    // 2. Web Share API with PNG File
    const file = dataUrlToFile(dataUrl, fileName);
    if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
      const canShareFile =
        typeof navigator.canShare === 'function' ? navigator.canShare({files: [file]}) : false;
      if (canShareFile) {
        try {
          await navigator.share({
            files: [file],
            title: payload.badge || 'Nur - al islam',
            text: `${payload.bangla} — ${payload.reference}`,
          });
          return 'shared';
        } catch (err) {
          if ((err as DOMException)?.name === 'AbortError') {
            return 'shared';
          }
        }
      }
    }

    // 3. Direct PNG download fallback
    const link = document.createElement('a');
    link.download = fileName;
    link.href = dataUrl;
    link.click();
    return 'downloaded';
  } catch {
    return 'failed';
  }
}

export function downloadIslamicCardFromDataUrl(dataUrl: string, prefix = 'nur-al-islam-card'): void {
  const link = document.createElement('a');
  link.download = `${prefix}-${Date.now()}.png`;
  link.href = dataUrl;
  link.click();
}
