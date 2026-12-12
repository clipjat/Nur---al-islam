import React, {useState} from 'react';
import {Check, Copy, Download, LayoutTemplate, Palette, Share2, Sparkles, X} from 'lucide-react';
import {ShareCardPayload} from '../types/islamic';
import {
  CARD_FRAME_PRESETS,
  CARD_THEMES,
  CardFrameStyle,
  CardTheme,
  downloadIslamicCardFromDataUrl,
  renderIslamicCardToPngDataUrl,
  shareIslamicCardImage,
} from '../utils/shareIslamicCard';
import {setNativeBannerSuppressedForModal} from '../services/adMobService';

interface QuickShareCardModalProps {
  payload: ShareCardPayload | null;
  onClose: () => void;
  onCustomizeInCardMaker?: (payload: ShareCardPayload) => void;
}

export const QuickShareCardModal: React.FC<QuickShareCardModalProps> = ({
  payload,
  onClose,
  onCustomizeInCardMaker,
}) => {
  const [selectedFrame, setSelectedFrame] = useState<CardFrameStyle>('golden-emerald');
  const [selectedTheme, setSelectedTheme] = useState<CardTheme>(CARD_THEMES[0]);
  const [includeArabic, setIncludeArabic] = useState(true);
  const [busyAction, setBusyAction] = useState<'share' | 'download' | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  React.useEffect(() => {
    if (!payload) return;
    setNotice(null);
    void setNativeBannerSuppressedForModal(true);
    return () => {
      void setNativeBannerSuppressedForModal(false);
    };
  }, [payload]);

  React.useEffect(() => {
    if (!payload) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [payload, onClose]);

  if (!payload) return null;

  const effectivePayload: ShareCardPayload = {
    ...payload,
    arabic: includeArabic ? payload.arabic : undefined,
  };

  const handleSelectFramePreset = (frame: (typeof CARD_FRAME_PRESETS)[number]) => {
    setSelectedFrame(frame.id);
    const recommended = CARD_THEMES.find((t) => t.id === frame.recommendedThemeId);
    if (recommended) {
      setSelectedTheme(recommended);
    }
  };

  const handleDirectShare = async () => {
    setBusyAction('share');
    setNotice(null);
    const result = await shareIslamicCardImage(effectivePayload, selectedTheme, selectedFrame);
    setBusyAction(null);
    if (result === 'shared') {
      setNotice('শেয়ার মেনু খোলা হয়েছে!');
    } else if (result === 'downloaded') {
      setNotice('সরাসরি শেয়ার সমর্থিত নয়, তাই ছবিটি PNG হিসেবে ডাউনলোড হয়েছে।');
    } else {
      setNotice('ছবি তৈরি করতে সমস্যা হয়েছে। আবার চেষ্টা করুন।');
    }
  };

  const handleDownload = async () => {
    setBusyAction('download');
    setNotice(null);
    try {
      const dataUrl = await renderIslamicCardToPngDataUrl(
        effectivePayload,
        selectedTheme,
        selectedFrame
      );
      downloadIslamicCardFromDataUrl(dataUrl, 'nur-al-islam-ayah');
      setNotice('ছবিটি PNG হিসেবে ডাউনলোড হয়েছে!');
    } catch {
      setNotice('ছবি ডাউনলোড করতে সমস্যা হয়েছে।');
    } finally {
      setBusyAction(null);
    }
  };

  const handleCopyText = async () => {
    const text = [
      effectivePayload.badge,
      effectivePayload.arabic,
      effectivePayload.bangla,
      `— ${effectivePayload.reference}`,
      'Nur - al islam',
    ]
      .filter(Boolean)
      .join('\n\n');
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // ignore
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="quick-share-card-title"
      className="fixed inset-0 z-50 bg-black/55 backdrop-blur-sm flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-3xl border border-stone-200 dark:border-emerald-900 bg-white dark:bg-[#121C19] text-stone-900 dark:text-stone-100 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="sticky top-0 z-10 flex items-center justify-between px-5 py-4 bg-white/95 dark:bg-[#121C19]/95 backdrop-blur-md border-b border-stone-100 dark:border-emerald-950/70">
          <div className="flex items-center gap-2">
            <Share2 className="w-4 h-4 text-emerald-700 dark:text-emerald-400" />
            <h2 id="quick-share-card-title" className="text-base font-bold">
              ছবি হিসেবে কার্ড শেয়ার করুন
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="বন্ধ করুন"
            className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl text-stone-500 hover:bg-stone-100 dark:hover:bg-emerald-950/50"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 space-y-4">
          {/* Card Live Preview */}
          <div
            className="aspect-square w-full max-w-[360px] mx-auto rounded-2xl p-6 flex flex-col items-center justify-between text-center shadow-lg relative overflow-hidden"
            style={{
              background: `linear-gradient(135deg, ${selectedTheme.bgStart}, ${selectedTheme.bgEnd})`,
              color: selectedTheme.textColor,
            }}
          >
            {/* Frame-Specific Ornamental Preview Overlay */}
            <svg
              aria-hidden="true"
              viewBox="0 0 360 360"
              className="absolute inset-0 w-full h-full pointer-events-none"
            >
              {selectedFrame === 'minimal-white' && (
                <g fill="none" stroke={selectedTheme.accent}>
                  <rect x="16" y="16" width="328" height="328" rx="10" strokeOpacity="0.35" strokeWidth="1" />
                  <line x1="150" y1="54" x2="210" y2="54" strokeOpacity="0.65" strokeWidth="1.5" />
                  <line x1="155" y1="306" x2="205" y2="306" strokeOpacity="0.65" strokeWidth="1.5" />
                </g>
              )}
              {selectedFrame === 'golden-emerald' && (
                <g fill="none" stroke={selectedTheme.accent}>
                  <rect x="14" y="14" width="332" height="332" rx="12" strokeOpacity="0.55" strokeWidth="1.5" />
                  <path
                    d="M 34 330 L 34 115 Q 34 40 180 28 Q 326 40 326 115 L 326 330 Z"
                    strokeOpacity="0.32"
                    strokeWidth="1.2"
                  />
                </g>
              )}
              {selectedFrame === 'night-noor' && (
                <g>
                  <rect
                    x="14"
                    y="14"
                    width="332"
                    height="332"
                    rx="12"
                    fill="none"
                    stroke={selectedTheme.accent}
                    strokeOpacity="0.45"
                    strokeWidth="1.2"
                  />
                  <path
                    d="M 110 75 A 80 80 0 0 1 250 75"
                    fill="none"
                    stroke={selectedTheme.accent}
                    strokeOpacity="0.24"
                    strokeWidth="1"
                  />
                  <circle cx="52" cy="54" r="1.6" fill={selectedTheme.accent} fillOpacity="0.45" />
                  <circle cx="308" cy="60" r="1.8" fill={selectedTheme.accent} fillOpacity="0.45" />
                </g>
              )}
              {selectedFrame === 'calligraphy-border' && (
                <g>
                  <rect
                    x="14"
                    y="14"
                    width="332"
                    height="332"
                    rx="10"
                    fill="none"
                    stroke={selectedTheme.accent}
                    strokeOpacity="0.58"
                    strokeWidth="1.6"
                  />
                  <rect
                    x="21"
                    y="21"
                    width="318"
                    height="318"
                    rx="6"
                    fill="none"
                    stroke={selectedTheme.accent}
                    strokeOpacity="0.3"
                    strokeWidth="1"
                  />
                  {[
                    [21, 21],
                    [339, 21],
                    [21, 339],
                    [339, 339],
                  ].map(([cx, cy], idx) => (
                    <g key={idx} transform={`translate(${cx} ${cy})`}>
                      <rect x="-4" y="-4" width="8" height="8" fill={selectedTheme.accent} fillOpacity="0.75" />
                      <rect
                        x="-4"
                        y="-4"
                        width="8"
                        height="8"
                        transform="rotate(45)"
                        fill={selectedTheme.accent}
                        fillOpacity="0.75"
                      />
                    </g>
                  ))}
                  <line
                    x1="130"
                    y1="54"
                    x2="230"
                    y2="54"
                    stroke={selectedTheme.accent}
                    strokeOpacity="0.48"
                    strokeWidth="1.2"
                  />
                </g>
              )}
            </svg>

            <span
              className="relative z-10 text-xs font-semibold tracking-wide"
              style={{color: selectedTheme.accent}}
            >
              {effectivePayload.badge}
            </span>

            <div className="relative z-10 space-y-3 my-auto px-2 max-h-[220px] overflow-hidden">
              {effectivePayload.arabic && (
                <p
                  className="font-arabic text-lg sm:text-xl leading-loose line-clamp-4"
                  style={{color: selectedTheme.subColor}}
                >
                  {effectivePayload.arabic}
                </p>
              )}
              <p className="text-sm sm:text-base font-semibold leading-relaxed line-clamp-5">
                “{effectivePayload.bangla}”
              </p>
            </div>

            <div className="relative z-10 space-y-0.5">
              <p className="text-xs font-medium" style={{color: selectedTheme.accent}}>
                — {effectivePayload.reference}
              </p>
              <p className="text-[10px] opacity-70">Nur - al islam</p>
            </div>
          </div>

          {/* 4 Curated Islamic Frame Presets */}
          <div className="space-y-2">
            <span className="text-xs font-semibold text-stone-600 dark:text-stone-300 flex items-center gap-1.5">
              <LayoutTemplate className="w-3.5 h-3.5 text-emerald-700 dark:text-emerald-400" />
              <span>নান্দনিক ইসলামিক ফ্রেম প্রিসেট (১-ট্যাপ)</span>
            </span>
            <div className="grid grid-cols-2 gap-2">
              {CARD_FRAME_PRESETS.map((frame) => {
                const isSelected = selectedFrame === frame.id;
                return (
                  <button
                    key={frame.id}
                    type="button"
                    onClick={() => handleSelectFramePreset(frame)}
                    className={`min-h-[48px] px-3 py-2 rounded-xl border text-left transition-all ${
                      isSelected
                        ? 'border-emerald-600 ring-2 ring-emerald-500/25 bg-emerald-50/55 dark:bg-emerald-950/35'
                        : 'border-stone-200 dark:border-emerald-900/70 bg-stone-50/60 dark:bg-[#0F1815]'
                    }`}
                  >
                    <p className="text-xs font-bold text-stone-900 dark:text-stone-100 leading-tight">
                      {frame.labelBn}
                    </p>
                    <p className="text-[10px] text-stone-500 dark:text-stone-400 mt-0.5 truncate">
                      {frame.subtitleBn}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Theme Picker + Arabic Toggle */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-stone-600 dark:text-stone-300 flex items-center gap-1.5">
                <Palette className="w-3.5 h-3.5 text-emerald-700 dark:text-emerald-400" />
                <span>রঙ পরিবর্তন</span>
              </span>
              {payload.arabic && (
                <label className="inline-flex items-center gap-2 text-xs text-stone-700 dark:text-stone-300 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={includeArabic}
                    onChange={(e) => setIncludeArabic(e.target.checked)}
                    className="w-4 h-4 accent-emerald-700"
                  />
                  <span>আরবি টেক্সট রাখুন</span>
                </label>
              )}
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {CARD_THEMES.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setSelectedTheme(t)}
                  className={`min-h-[38px] flex items-center gap-2 px-2.5 rounded-xl border text-xs font-medium transition-all ${
                    selectedTheme.id === t.id
                      ? 'border-emerald-600 ring-2 ring-emerald-500/30 bg-emerald-50/40 dark:bg-emerald-950/30'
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

          {notice && (
            <p className="rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 px-3.5 py-2 text-xs font-medium text-emerald-800 dark:text-emerald-200">
              {notice}
            </p>
          )}

          {/* Actions */}
          <div className="flex flex-wrap items-center gap-2.5 pt-1">
            <button
              type="button"
              disabled={busyAction !== null}
              onClick={() => void handleDirectShare()}
              className="flex-1 min-h-[44px] inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-sm font-semibold transition-colors whitespace-nowrap"
            >
              <Share2 className="w-4 h-4" />
              <span>{busyAction === 'share' ? 'তৈরি হচ্ছে...' : 'ছবি শেয়ার করুন'}</span>
            </button>

            <button
              type="button"
              disabled={busyAction !== null}
              onClick={() => void handleDownload()}
              className="min-h-[44px] inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl border border-stone-200 dark:border-emerald-900/70 bg-stone-50 dark:bg-[#0F1815] text-stone-800 dark:text-stone-200 hover:bg-stone-100 dark:hover:bg-emerald-950/50 text-xs sm:text-sm font-medium transition-colors whitespace-nowrap"
            >
              <Download className="w-4 h-4" />
              <span>PNG</span>
            </button>

            <button
              type="button"
              onClick={() => void handleCopyText()}
              className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-xl border border-stone-200 dark:border-emerald-900/70 bg-stone-50 dark:bg-[#0F1815] text-stone-700 dark:text-stone-200 hover:bg-stone-100 dark:hover:bg-emerald-950/50 transition-colors"
              aria-label="টেক্সট কপি করুন"
              title="টেক্সট কপি করুন"
            >
              {copied ? <Check className="w-4 h-4 text-emerald-600" /> : <Copy className="w-4 h-4" />}
            </button>
          </div>

          {onCustomizeInCardMaker && (
            <button
              type="button"
              onClick={() => {
                onCustomizeInCardMaker(effectivePayload);
                onClose();
              }}
              className="w-full min-h-[40px] inline-flex items-center justify-center gap-1.5 rounded-xl border border-emerald-600/30 text-xs font-semibold text-emerald-700 dark:text-emerald-300 hover:bg-emerald-50 dark:hover:bg-emerald-950/40 transition-colors"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>কার্ড মেকারে গিয়ে নিজের মতো সাজান →</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
