import React, {useState} from 'react';
import {Check, Copy, Download, Image as ImageIcon, Palette, Sparkles} from 'lucide-react';
import {HADITH_COLLECTION} from '../data/islamicQuizAndHadith';

interface CardTheme {
  id: string;
  label: string;
  bgStart: string;
  bgEnd: string;
  accent: string;
  textColor: string;
  subColor: string;
}

const CARD_THEMES: CardTheme[] = [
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

interface CardPreset {
  id: string;
  badge: string;
  arabic: string;
  bangla: string;
  reference: string;
}

const CARD_PRESETS: CardPreset[] = [
  {
    id: 'jumuah',
    badge: 'জুমুআ মোবারক',
    arabic: 'اللَّهُمَّ صَلِّ عَلَىٰ مُحَمَّدٍ وَعَلَىٰ آلِ مُحَمَّدٍ',
    bangla:
      'আজ পবিত্র জুমুআর দিন — সূরা আল-কাহফ তিলাওয়াত করুন, বেশি বেশি দরূদ শরীফ পাঠ করুন এবং আসরের পর দোয়ায় মশগুল থাকুন।',
    reference: 'জুমুআর সুন্নাহ ও আমল',
  },
  {
    id: 'ayah-shukr',
    badge: 'কুরআনের বাণী',
    arabic: 'لَئِن شَكَرْتُمْ لَأَزِيدَنَّكُمْ',
    bangla: 'তোমরা যদি কৃতজ্ঞতা প্রকাশ করো, তবে অবশ্যই আমি তোমাদের নিয়ামত আরও বাড়িয়ে দেব।',
    reference: 'সূরা ইবরাহিম: ৭',
  },
  {
    id: 'ayah-dua',
    badge: 'রাব্বির রাহমত',
    arabic: 'فَإِنَّ مَعَ الْعُسْرِ يُسْرًا',
    bangla: 'নিশ্চয়ই কষ্টের সাথেই রয়েছে স্বস্তি ও প্রশান্তি।',
    reference: 'সূরা আল-ইনশিরাহ: ৫',
  },
  ...HADITH_COLLECTION.slice(0, 6).map((h) => ({
    id: h.id,
    badge: h.category,
    arabic: h.arabic,
    bangla: h.bangla,
    reference: h.reference,
  })),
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

export const IslamicCardMakerView: React.FC = () => {
  const [selectedTheme, setSelectedTheme] = useState<CardTheme>(CARD_THEMES[0]);
  const [badge, setBadge] = useState(CARD_PRESETS[0].badge);
  const [arabicText, setArabicText] = useState(CARD_PRESETS[0].arabic);
  const [banglaText, setBanglaText] = useState(CARD_PRESETS[0].bangla);
  const [reference, setReference] = useState(CARD_PRESETS[0].reference);
  const [copied, setCopied] = useState(false);
  const [downloaded, setDownloaded] = useState(false);

  const applyPreset = (p: CardPreset) => {
    setBadge(p.badge);
    setArabicText(p.arabic);
    setBanglaText(p.bangla);
    setReference(p.reference);
  };

  const handleCopyText = async () => {
    const content = [badge, arabicText, banglaText, `— ${reference}`, 'Nur - al islam']
      .filter(Boolean)
      .join('\n\n');
    try {
      await navigator.clipboard.writeText(content);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // ignore
    }
  };

  const handleDownloadPng = () => {
    const canvas = document.createElement('canvas');
    const size = 1080;
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Gradient background
    const grad = ctx.createLinearGradient(0, 0, size, size);
    grad.addColorStop(0, selectedTheme.bgStart);
    grad.addColorStop(1, selectedTheme.bgEnd);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);

    // Ornamental double border
    ctx.strokeStyle = `${selectedTheme.accent}66`;
    ctx.lineWidth = 4;
    ctx.strokeRect(48, 48, size - 96, size - 96);
    ctx.strokeStyle = `${selectedTheme.accent}33`;
    ctx.lineWidth = 2;
    ctx.strokeRect(66, 66, size - 132, size - 132);

    // Top badge
    ctx.fillStyle = selectedTheme.accent;
    ctx.font = '600 30px "Hind Siliguri", "Noto Sans Bengali", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(badge || 'ইসলামিক বাণী', size / 2, 155);

    // Arabic text
    let yCursor = 285;
    if (arabicText.trim()) {
      ctx.fillStyle = selectedTheme.subColor;
      ctx.font = '48px "Amiri", serif';
      const arLines = wrapCanvasText(ctx, arabicText, size - 200);
      for (const line of arLines.slice(0, 4)) {
        ctx.fillText(line, size / 2, yCursor);
        yCursor += 72;
      }
      yCursor += 30;
    }

    // Bangla body
    ctx.fillStyle = selectedTheme.textColor;
    ctx.font = '600 38px "Hind Siliguri", "Noto Sans Bengali", sans-serif';
    const bnLines = wrapCanvasText(ctx, `“${banglaText}”`, size - 190);
    for (const line of bnLines.slice(0, 7)) {
      ctx.fillText(line, size / 2, yCursor);
      yCursor += 58;
    }

    // Reference & Brand watermark
    ctx.fillStyle = selectedTheme.accent;
    ctx.font = '500 28px "Hind Siliguri", "Noto Sans Bengali", sans-serif';
    ctx.fillText(`— ${reference || 'সংকলিত'}`, size / 2, size - 165);

    ctx.fillStyle = `${selectedTheme.textColor}AA`;
    ctx.font = '600 24px "Hind Siliguri", sans-serif';
    ctx.fillText('Nur - al islam', size / 2, size - 102);

    const link = document.createElement('a');
    link.download = `nur-al-islam-card-${Date.now()}.png`;
    link.href = canvas.toDataURL('image/png');
    link.click();
    setDownloaded(true);
    setTimeout(() => setDownloaded(false), 2500);
  };

  return (
    <div className="space-y-6">
      <section className="rounded-2xl border border-stone-200/90 dark:border-emerald-950/70 bg-white dark:bg-[#121C19] p-5 sm:p-6 space-y-2">
        <div className="flex items-center gap-2 text-xs font-semibold text-emerald-700 dark:text-emerald-400">
          <ImageIcon className="w-4 h-4" />
          <span>জুমুআ, হাদিস ও আয়াত শেয়ার কার্ড</span>
        </div>
        <h1 className="text-xl sm:text-2xl font-bold text-stone-900 dark:text-stone-50">
          ইসলামিক স্ট্যাটাস ও কার্ড মেকার
        </h1>
        <p className="text-xs sm:text-sm text-stone-600 dark:text-stone-300">
          তৈরিকৃত বাণী বেছে নিন অথবা নিজের মতো লিখে সুন্দর টেমপ্লেটে ছবি হিসেবে ডাউনলোড ও শেয়ার করুন।
        </p>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Controls */}
        <section className="lg:col-span-6 rounded-2xl border border-stone-200/90 dark:border-emerald-950/70 bg-white dark:bg-[#121C19] p-5 space-y-4">
          <div className="space-y-2">
            <p className="text-xs font-semibold text-stone-600 dark:text-stone-300 flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-amber-500" />
              <span>রেডিমেড টেমপ্লেট বেছে নিন</span>
            </p>
            <div className="flex flex-wrap gap-1.5">
              {CARD_PRESETS.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => applyPreset(p)}
                  className="min-h-[34px] px-2.5 py-1 rounded-lg border border-stone-200 dark:border-emerald-900/70 bg-stone-50 dark:bg-[#0F1815] text-xs font-medium text-stone-700 dark:text-stone-200 hover:border-emerald-600/60 transition-colors"
                >
                  {p.badge}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-2">
            <p className="text-xs font-semibold text-stone-600 dark:text-stone-300 flex items-center gap-1.5">
              <Palette className="w-3.5 h-3.5 text-emerald-700 dark:text-emerald-400" />
              <span>রঙ ও থিম</span>
            </p>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {CARD_THEMES.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setSelectedTheme(t)}
                  className={`min-h-[40px] flex items-center gap-2 px-2.5 rounded-xl border text-xs font-medium transition-all ${
                    selectedTheme.id === t.id
                      ? 'border-emerald-600 ring-2 ring-emerald-500/30'
                      : 'border-stone-200 dark:border-emerald-900/70'
                  }`}
                >
                  <span
                    className="w-4 h-4 rounded-full shrink-0 border border-black/15"
                    style={{background: `linear-gradient(135deg, ${t.bgStart}, ${t.bgEnd})`}}
                  />
                  <span className="truncate">{t.label}</span>
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-3 pt-2 border-t border-stone-100 dark:border-emerald-950/60">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <label className="space-y-1 block">
                <span className="text-xs text-stone-500 dark:text-stone-400">শিরোনাম</span>
                <input
                  type="text"
                  value={badge}
                  onChange={(e) => setBadge(e.target.value)}
                  className="w-full min-h-[38px] px-3 rounded-xl border border-stone-200 dark:border-emerald-900/70 bg-stone-50 dark:bg-[#0F1815] text-xs"
                />
              </label>
              <label className="space-y-1 block">
                <span className="text-xs text-stone-500 dark:text-stone-400">সূত্র / রেফারেন্স</span>
                <input
                  type="text"
                  value={reference}
                  onChange={(e) => setReference(e.target.value)}
                  className="w-full min-h-[38px] px-3 rounded-xl border border-stone-200 dark:border-emerald-900/70 bg-stone-50 dark:bg-[#0F1815] text-xs"
                />
              </label>
            </div>

            <label className="space-y-1 block">
              <span className="text-xs text-stone-500 dark:text-stone-400">আরবি টেক্সট (ঐচ্ছিক)</span>
              <textarea
                rows={2}
                value={arabicText}
                onChange={(e) => setArabicText(e.target.value)}
                dir="rtl"
                className="w-full p-3 rounded-xl border border-stone-200 dark:border-emerald-900/70 bg-stone-50 dark:bg-[#0F1815] font-arabic text-base"
              />
            </label>

            <label className="space-y-1 block">
              <span className="text-xs text-stone-500 dark:text-stone-400">বাংলা বাণী / অর্থ</span>
              <textarea
                rows={3}
                value={banglaText}
                onChange={(e) => setBanglaText(e.target.value)}
                className="w-full p-3 rounded-xl border border-stone-200 dark:border-emerald-900/70 bg-stone-50 dark:bg-[#0F1815] text-xs sm:text-sm"
              />
            </label>
          </div>
        </section>

        {/* Live Preview + Actions */}
        <section className="lg:col-span-6 space-y-4">
          <div
            className="aspect-square w-full max-w-[460px] mx-auto rounded-3xl p-7 sm:p-10 flex flex-col items-center justify-between text-center shadow-lg relative overflow-hidden"
            style={{
              background: `linear-gradient(135deg, ${selectedTheme.bgStart}, ${selectedTheme.bgEnd})`,
              color: selectedTheme.textColor,
            }}
          >
            <div
              aria-hidden="true"
              className="absolute inset-4 rounded-2xl border pointer-events-none"
              style={{borderColor: `${selectedTheme.accent}55`}}
            />

            <span
              className="relative z-10 text-xs sm:text-sm font-semibold tracking-wide"
              style={{color: selectedTheme.accent}}
            >
              {badge || 'ইসলামিক বাণী'}
            </span>

            <div className="relative z-10 space-y-4 my-auto px-2">
              {arabicText.trim() && (
                <p
                  className="font-arabic text-xl sm:text-2xl leading-loose"
                  style={{color: selectedTheme.subColor}}
                >
                  {arabicText}
                </p>
              )}
              <p className="text-base sm:text-lg font-semibold leading-relaxed">
                “{banglaText}”
              </p>
            </div>

            <div className="relative z-10 space-y-1">
              <p
                className="text-xs sm:text-sm font-medium"
                style={{color: selectedTheme.accent}}
              >
                — {reference || 'সংকলিত'}
              </p>
              <p className="text-[11px] opacity-70">Nur - al islam</p>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={handleDownloadPng}
              className="min-h-[44px] inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-sm font-semibold transition-colors"
            >
              {downloaded ? <Check className="w-4 h-4" /> : <Download className="w-4 h-4" />}
              <span>{downloaded ? 'ডাউনলোড হয়েছে!' : 'ছবি ডাউনলোড (PNG)'}</span>
            </button>

            <button
              type="button"
              onClick={() => void handleCopyText()}
              className="min-h-[44px] inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-stone-200 dark:border-emerald-900/70 bg-white dark:bg-[#121C19] text-stone-700 dark:text-stone-200 text-sm font-medium hover:bg-stone-50 transition-colors"
            >
              {copied ? <Check className="w-4 h-4 text-emerald-600" /> : <Copy className="w-4 h-4" />}
              <span>{copied ? 'কপি হয়েছে' : 'টেক্সট কপি'}</span>
            </button>
          </div>
        </section>
      </div>
    </div>
  );
};
