import {ShareCardPayload} from '../types/islamic';

export type CardPatternType = 'geometric' | 'arch' | 'starlight' | 'flora' | 'minimal';
export type CardFrameStyle = 'calligraphy-border' | 'golden-emerald' | 'minimal-white' | 'night-noor';

export interface CardFramePreset {
  id: CardFrameStyle;
  labelBn: string;
  subtitleBn: string;
  recommendedThemeId: string;
}

export const CARD_FRAME_PRESETS: CardFramePreset[] = [
  {
    id: 'calligraphy-border',
    labelBn: 'ক্যালিগ্রাফি বর্ডার',
    subtitleBn: 'আলঙ্কারিক ফ্রেম ও রোজেট',
    recommendedThemeId: 'warm-parchment',
  },
  {
    id: 'golden-emerald',
    labelBn: 'গোল্ডেন এমেরাল্ড',
    subtitleBn: 'পান্না ও সোনালী মিহরাব',
    recommendedThemeId: 'emerald-night',
  },
  {
    id: 'minimal-white',
    labelBn: 'মিনিমাল হোয়াইট',
    subtitleBn: 'পরিচ্ছন্ন আধুনিক কার্ড',
    recommendedThemeId: 'pearl-silver',
  },
  {
    id: 'night-noor',
    labelBn: 'রাতের নূর',
    subtitleBn: 'চাঁদ-তারা ও ইন্ডিগো',
    recommendedThemeId: 'andalus-sapphire',
  },
];

export interface CardTheme {
  id: string;
  label: string;
  bgStart: string;
  bgEnd: string;
  accent: string;
  textColor: string;
  subColor: string;
  pattern?: CardPatternType;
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
    pattern: 'geometric',
  },
  {
    id: 'royal-teal',
    label: 'নীল-সবুজ',
    bgStart: '#0B2530',
    bgEnd: '#0F4C5C',
    accent: '#FCD34D',
    textColor: '#FFFFFF',
    subColor: '#BAE6FD',
    pattern: 'arch',
  },
  {
    id: 'warm-parchment',
    label: 'সোনালী কাগজ',
    bgStart: '#FAF6EE',
    bgEnd: '#EFE6D2',
    accent: '#065F46',
    textColor: '#1C1917',
    subColor: '#047857',
    pattern: 'geometric',
  },
  {
    id: 'midnight-gold',
    label: 'রাতের সোনালী',
    bgStart: '#141414',
    bgEnd: '#26211A',
    accent: '#F59E0B',
    textColor: '#FAF8F5',
    subColor: '#FDE68A',
    pattern: 'starlight',
  },
  {
    id: 'madinah-ivory',
    label: 'মদিনা আইভরি',
    bgStart: '#FCFBF7',
    bgEnd: '#EDE6D6',
    accent: '#B45309',
    textColor: '#112A20',
    subColor: '#065F46',
    pattern: 'arch',
  },
  {
    id: 'kaaba-kiswah',
    label: 'কিসওয়াহ কালো',
    bgStart: '#0A0B0D',
    bgEnd: '#1C1912',
    accent: '#F59E0B',
    textColor: '#FAF7F0',
    subColor: '#FDE68A',
    pattern: 'geometric',
  },
  {
    id: 'fajr-horizon',
    label: 'ফজর আভা',
    bgStart: '#0C1A2E',
    bgEnd: '#1D3E5E',
    accent: '#FCD34D',
    textColor: '#F8FAFC',
    subColor: '#BAE6FD',
    pattern: 'starlight',
  },
  {
    id: 'maghrib-amber',
    label: 'গোধূলি অ্যাম্বার',
    bgStart: '#1F1624',
    bgEnd: '#4B241D',
    accent: '#FDBA74',
    textColor: '#FFF7ED',
    subColor: '#FED7AA',
    pattern: 'arch',
  },
  {
    id: 'andalus-sapphire',
    label: 'আন্দালুস নীল',
    bgStart: '#0B1938',
    bgEnd: '#16356B',
    accent: '#FBBF24',
    textColor: '#F8FAFC',
    subColor: '#BFDBFE',
    pattern: 'geometric',
  },
  {
    id: 'damascus-rose',
    label: 'দামেশক গোলাপি',
    bgStart: '#2A141E',
    bgEnd: '#4C2031',
    accent: '#FDE68A',
    textColor: '#FFF1F2',
    subColor: '#FBCFE8',
    pattern: 'flora',
  },
  {
    id: 'olive-sand',
    label: 'যয়তুন ও বালুকা',
    bgStart: '#F5F0E5',
    bgEnd: '#E3DAC5',
    accent: '#92400E',
    textColor: '#1E2E20',
    subColor: '#2F5233',
    pattern: 'flora',
  },
  {
    id: 'pearl-silver',
    label: 'মুক্তা রুপালি',
    bgStart: '#F6F8FB',
    bgEnd: '#E2E8F0',
    accent: '#0F766E',
    textColor: '#0F172A',
    subColor: '#1E3A5F',
    pattern: 'minimal',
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

function drawThemePatternOnCanvas(
  ctx: CanvasRenderingContext2D,
  size: number,
  theme: CardTheme
): void {
  const pattern = theme.pattern || 'geometric';
  ctx.save();
  ctx.strokeStyle = `${theme.accent}24`;
  ctx.fillStyle = `${theme.accent}22`;

  if (pattern === 'geometric') {
    // 8-pointed Rub el Hizb inspired center watermark
    const cx = size / 2;
    const cy = size / 2;
    const r = 210;
    ctx.lineWidth = 2;
    ctx.strokeRect(cx - r, cy - r, r * 2, r * 2);
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(Math.PI / 4);
    ctx.strokeRect(-r, -r, r * 2, r * 2);
    ctx.restore();
  } else if (pattern === 'arch') {
    // Subtle Mihrab arch framing inside canvas
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(140, size - 110);
    ctx.lineTo(140, 360);
    ctx.quadraticCurveTo(140, 150, size / 2, 110);
    ctx.quadraticCurveTo(size - 140, 150, size - 140, 360);
    ctx.lineTo(size - 140, size - 110);
    ctx.stroke();
  } else if (pattern === 'starlight') {
    // Subtle crescent & celestial stars in upper sky area
    const stars = [
      [190, 195, 4],
      [285, 130, 3],
      [810, 145, 3.5],
      [895, 220, 4.5],
      [215, 860, 3],
      [865, 840, 3.5],
    ];
    for (const [sx, sy, sr] of stars) {
      ctx.beginPath();
      ctx.arc(sx, sy, sr, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(size / 2, 220, 145, Math.PI * 1.12, Math.PI * 1.88);
    ctx.stroke();
  } else if (pattern === 'flora') {
    // Delicate symmetrical corner arcs
    ctx.lineWidth = 2;
    const radii = [120, 165];
    for (const r of radii) {
      ctx.beginPath();
      ctx.arc(66, 66, r, 0, Math.PI / 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(size - 66, size - 66, r, Math.PI, Math.PI * 1.5);
      ctx.stroke();
    }
  }

  ctx.restore();
}

function drawFrameDecorOnCanvas(
  ctx: CanvasRenderingContext2D,
  size: number,
  theme: CardTheme,
  frameStyle: CardFrameStyle
): void {
  if (frameStyle === 'minimal-white') {
    // Clean single hairline frame + refined top/bottom accent lines
    ctx.strokeStyle = `${theme.accent}48`;
    ctx.lineWidth = 2.5;
    ctx.strokeRect(56, 56, size - 112, size - 112);

    ctx.strokeStyle = `${theme.accent}90`;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(size / 2 - 70, 182);
    ctx.lineTo(size / 2 + 70, 182);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(size / 2 - 52, size - 208);
    ctx.lineTo(size / 2 + 52, size - 208);
    ctx.stroke();
    return;
  }

  if (frameStyle === 'golden-emerald') {
    // Rich Mihrab arch + double border + subtle gold corners
    ctx.strokeStyle = `${theme.accent}88`;
    ctx.lineWidth = 4;
    ctx.strokeRect(46, 46, size - 92, size - 92);

    ctx.strokeStyle = `${theme.accent}44`;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(96, size - 88);
    ctx.lineTo(96, 330);
    ctx.quadraticCurveTo(96, 120, size / 2, 86);
    ctx.quadraticCurveTo(size - 96, 120, size - 96, 330);
    ctx.lineTo(size - 96, size - 88);
    ctx.closePath();
    ctx.stroke();
    return;
  }

  if (frameStyle === 'night-noor') {
    // Celestial arch + corner stars + crescent highlight
    ctx.strokeStyle = `${theme.accent}60`;
    ctx.lineWidth = 3;
    ctx.strokeRect(50, 50, size - 100, size - 100);

    ctx.save();
    ctx.strokeStyle = `${theme.accent}35`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(size / 2, 230, 175, Math.PI * 1.15, Math.PI * 1.85);
    ctx.stroke();

    // Small crescent near top center
    ctx.fillStyle = `${theme.accent}CC`;
    ctx.beginPath();
    ctx.arc(size / 2, 102, 14, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = theme.bgStart;
    ctx.beginPath();
    ctx.arc(size / 2 + 5, 99, 11.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    return;
  }

  // Default: 'calligraphy-border' (ornate double border + 8-point corner rosettes)
  ctx.strokeStyle = `${theme.accent}7A`;
  ctx.lineWidth = 4.5;
  ctx.strokeRect(46, 46, size - 92, size - 92);
  ctx.strokeStyle = `${theme.accent}40`;
  ctx.lineWidth = 2;
  ctx.strokeRect(66, 66, size - 132, size - 132);

  // Corner 8-point Rub-el-Hizb inspired rosettes
  const corners = [
    [66, 66],
    [size - 66, 66],
    [66, size - 66],
    [size - 66, size - 66],
  ];
  for (const [cx, cy] of corners) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.fillStyle = `${theme.accent}CC`;
    ctx.fillRect(-10, -10, 20, 20);
    ctx.rotate(Math.PI / 4);
    ctx.fillRect(-10, -10, 20, 20);
    ctx.fillStyle = theme.bgStart;
    ctx.beginPath();
    ctx.arc(0, 0, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Ornamental calligraphy flourish line under top badge
  ctx.strokeStyle = `${theme.accent}70`;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(size / 2 - 110, 178);
  ctx.lineTo(size / 2 + 110, 178);
  ctx.stroke();
}

export async function renderIslamicCardToPngDataUrl(
  payload: ShareCardPayload,
  theme: CardTheme,
  frameStyle: CardFrameStyle = 'calligraphy-border'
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
  if (frameStyle !== 'minimal-white') {
    const glow = ctx.createRadialGradient(size / 2, size * 0.36, 40, size / 2, size * 0.45, 520);
    glow.addColorStop(0, `${theme.accent}1A`);
    glow.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, size, size);
  }

  // Theme ornamental motif (skip heavy watermark in minimal-white)
  if (frameStyle !== 'minimal-white') {
    drawThemePatternOnCanvas(ctx, size, theme);
  }

  // Frame border & corner ornaments
  drawFrameDecorOnCanvas(ctx, size, theme, frameStyle);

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
  theme: CardTheme,
  frameStyle: CardFrameStyle = 'calligraphy-border'
): Promise<'shared' | 'downloaded' | 'failed'> {
  try {
    const dataUrl = await renderIslamicCardToPngDataUrl(payload, theme, frameStyle);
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
