import React, {useEffect, useState} from 'react';
import {Check, Copy, Download, Image as ImageIcon, Palette, Share2, Sparkles} from 'lucide-react';
import {HADITH_COLLECTION} from '../data/islamicQuizAndHadith';
import {ShareCardPayload} from '../types/islamic';
import {
  CARD_THEMES,
  CardTheme,
  downloadIslamicCardFromDataUrl,
  renderIslamicCardToPngDataUrl,
  shareIslamicCardImage,
} from '../utils/shareIslamicCard';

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

export const IslamicCardMakerView: React.FC<{
  initialPayload?: ShareCardPayload | null;
}> = ({initialPayload}) => {
  const [selectedTheme, setSelectedTheme] = useState<CardTheme>(CARD_THEMES[0]);
  const [badge, setBadge] = useState(() => initialPayload?.badge || CARD_PRESETS[0].badge);
  const [arabicText, setArabicText] = useState(
    () => initialPayload?.arabic ?? CARD_PRESETS[0].arabic
  );
  const [banglaText, setBanglaText] = useState(() => initialPayload?.bangla || CARD_PRESETS[0].bangla);
  const [reference, setReference] = useState(
    () => initialPayload?.reference || CARD_PRESETS[0].reference
  );
  const [copied, setCopied] = useState(false);
  const [downloaded, setDownloaded] = useState(false);
  const [sharedStatus, setSharedStatus] = useState<string | null>(null);
  const [sharing, setSharing] = useState(false);

  useEffect(() => {
    if (!initialPayload) return;
    setBadge(initialPayload.badge);
    setArabicText(initialPayload.arabic || '');
    setBanglaText(initialPayload.bangla);
    setReference(initialPayload.reference);
  }, [initialPayload]);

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

  const handleDownloadPng = async () => {
    try {
      const dataUrl = await renderIslamicCardToPngDataUrl(
        {badge, arabic: arabicText, bangla: banglaText, reference},
        selectedTheme
      );
      downloadIslamicCardFromDataUrl(dataUrl);
      setDownloaded(true);
      setTimeout(() => setDownloaded(false), 2500);
    } catch {
      // ignore
    }
  };

  const handleShareImage = async () => {
    setSharing(true);
    setSharedStatus(null);
    const res = await shareIslamicCardImage(
      {badge, arabic: arabicText, bangla: banglaText, reference},
      selectedTheme
    );
    setSharing(false);
    if (res === 'shared') {
      setSharedStatus('শেয়ার মেনু খোলা হয়েছে!');
    } else if (res === 'downloaded') {
      setSharedStatus('সরাসরি শেয়ার সমর্থিত নয়, তাই ছবি PNG হিসেবে ডাউনলোড হয়েছে।');
    } else {
      setSharedStatus('ছবি শেয়ার করতে সমস্যা হয়েছে।');
    }
    setTimeout(() => setSharedStatus(null), 3200);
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
              disabled={sharing}
              onClick={() => void handleShareImage()}
              className="min-h-[44px] inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-sm font-semibold transition-colors"
            >
              <Share2 className="w-4 h-4" />
              <span>{sharing ? 'তৈরি হচ্ছে...' : 'ছবি শেয়ার করুন'}</span>
            </button>

            <button
              type="button"
              onClick={() => void handleDownloadPng()}
              className="min-h-[44px] inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-stone-200 dark:border-emerald-900/70 bg-white dark:bg-[#121C19] text-stone-800 dark:text-stone-100 text-sm font-semibold hover:bg-stone-50 transition-colors"
            >
              {downloaded ? <Check className="w-4 h-4 text-emerald-600" /> : <Download className="w-4 h-4" />}
              <span>{downloaded ? 'ডাউনলোড হয়েছে!' : 'ডাউনলোড (PNG)'}</span>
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
          {sharedStatus && (
            <p className="text-center text-xs font-medium text-emerald-700 dark:text-emerald-300">
              {sharedStatus}
            </p>
          )}
        </section>
      </div>
    </div>
  );
};
