import React from 'react';
import {
  ArrowRight,
  Bell,
  BellOff,
  Check,
  Clock,
  HandHeart,
  Sparkles,
} from 'lucide-react';
import {
  AppTab,
  CityLocation,
  ComputedPrayerSchedule,
  JumuahReminderConfig,
} from '../types/islamic';
import {formatShortTimeBn, toBengaliDigits} from '../utils/bengali';
import {formatReminderTimeBn} from '../utils/dailyAmalReminder';
import {JUMUAH_AMAL_ITEMS} from '../utils/jumuahReminder';
import {IslamicCornerFiligree} from './IslamicCornerFiligree';
import {LiveCountdownText} from './LiveCountdownText';

interface JumuahSpecialCardProps {
  now: Date;
  city: CityLocation;
  schedule: ComputedPrayerSchedule;
  use24Hour: boolean;
  jumuahChecklist: Record<string, boolean>;
  onToggleChecklistItem: (itemId: string) => void;
  jumuahConfig: JumuahReminderConfig;
  jumuahSettingsOpen: boolean;
  onToggleSettings: () => void;
  onUpdateJumuahConfig: (next: JumuahReminderConfig) => void;
  onTestJumuah: () => void;
  testingJumuah: boolean;
  jumuahStatusNotice: string | null;
  onNavigate: (
    tab: AppTab,
    options?: {surahId?: number; ayah?: number; searchQuery?: string}
  ) => void;
}

export const JumuahSpecialCard: React.FC<JumuahSpecialCardProps> = ({
  now,
  city,
  schedule,
  use24Hour,
  jumuahChecklist,
  onToggleChecklistItem,
  jumuahConfig,
  jumuahSettingsOpen,
  onToggleSettings,
  onUpdateJumuahConfig,
  onTestJumuah,
  testingJumuah,
  jumuahStatusNotice,
  onNavigate,
}) => {
  const nowMs = now.getTime();
  const asrMs = schedule.asr.getTime();
  const maghribMs = schedule.maghrib.getTime();

  const asrFormatted = formatShortTimeBn(schedule.asr, use24Hour, city.timeZone);
  const maghribFormatted = formatShortTimeBn(schedule.maghrib, use24Hour, city.timeZone);

  const isDuaWindowActive = nowMs >= asrMs && nowMs < maghribMs;
  const isBeforeAsr = nowMs < asrMs;

  const totalItems = JUMUAH_AMAL_ITEMS.length;
  const completedCount = JUMUAH_AMAL_ITEMS.reduce(
    (acc, item) => acc + (jumuahChecklist[item.id] ? 1 : 0),
    0
  );
  const progressPct = totalItems > 0 ? Math.round((completedCount / totalItems) * 100) : 0;

  return (
    <section
      aria-label="জুমুআর বিশেষ মোড"
      className="noor-dash-card relative overflow-hidden rounded-3xl border border-emerald-300/70 dark:border-emerald-700/60 bg-gradient-to-br from-[#F3FAF6] via-white to-[#FDF8EA] dark:from-[#0C211A] dark:via-[#101C18] dark:to-[#1A1A10] shadow-[0_6px_24px_-8px_rgba(6,95,70,0.18)] dark:shadow-[0_8px_28px_-10px_rgba(0,0,0,0.55)]"
      style={{animationDelay: '88ms'}}
    >
      <IslamicCornerFiligree tone="gold" />

      <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 items-stretch">
        {/* Main Content */}
        <div className="lg:col-span-8 p-5 sm:p-6 space-y-5">
          {/* Header */}
          <div className="space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-800 dark:text-emerald-300">
                <Sparkles className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />
                <span>জুমুআ মোবারক · শুক্রবারের বিশেষ মোড</span>
              </div>
              <span className="text-xs font-semibold text-amber-800 dark:text-amber-300 tabular-nums">
                সুন্নাহ অগ্রগতি: {toBengaliDigits(completedCount)}/{toBengaliDigits(totalItems)} ({toBengaliDigits(progressPct)}%)
              </span>
            </div>

            <h2 className="text-lg sm:text-2xl font-bold text-stone-900 dark:text-stone-50 tracking-tight text-balance">
              সূরা আল-কাহফ তিলাওয়াত ও জুমুআর বিশেষ আমল
            </h2>
            <p className="text-xs sm:text-sm text-stone-600 dark:text-stone-300 leading-relaxed max-w-2xl">
              আজ পবিত্র জুমুআর দিন ({city.nameBn})। রাসূলুল্লাহ (সা.) বলেছেন: যে ব্যক্তি জুমুআর দিনে সূরা আল-কাহফ তিলাওয়াত করবে, তার জন্য দুই জুমুআর মধ্যবর্তী সময় নূর দ্বারা আলোকিত থাকবে।
            </p>
          </div>

          {/* Primary Actions: Direct Surah Al-Kahf Link & Dua/Durood Link */}
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => onNavigate('quran', {surahId: 18})}
              className="noor-tactile-press min-h-[44px] inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 dark:bg-emerald-600 dark:hover:bg-emerald-500 text-white text-xs sm:text-sm font-semibold shadow-sm transition-colors whitespace-nowrap"
            >
              <span>সূরা আল-কাহফ পড়ুন</span>
              <ArrowRight className="w-4 h-4 shrink-0" />
            </button>

            <button
              type="button"
              onClick={() => onNavigate('duas')}
              className="noor-tactile-press min-h-[44px] inline-flex items-center gap-2 px-3.5 py-2.5 rounded-xl border border-amber-300/80 dark:border-amber-700/70 bg-amber-50/90 dark:bg-amber-950/35 text-amber-900 dark:text-amber-200 hover:bg-amber-100/80 dark:hover:bg-amber-950/55 text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap"
            >
              <HandHeart className="w-4 h-4 shrink-0" />
              <span>দোয়া ও দরূদ</span>
            </button>

            <button
              type="button"
              onClick={() =>
                onUpdateJumuahConfig({
                  ...jumuahConfig,
                  enabled: !jumuahConfig.enabled,
                })
              }
              className={`min-h-[44px] inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl border text-xs font-semibold transition-colors whitespace-nowrap ${
                jumuahConfig.enabled
                  ? 'bg-emerald-50 dark:bg-emerald-950/60 border-emerald-300 dark:border-emerald-800 text-emerald-800 dark:text-emerald-300'
                  : 'border-stone-200 dark:border-emerald-900/70 bg-white/70 dark:bg-[#0F1815] text-stone-700 dark:text-stone-300'
              }`}
            >
              {jumuahConfig.enabled ? (
                <Bell className="w-3.5 h-3.5 shrink-0" />
              ) : (
                <BellOff className="w-3.5 h-3.5 shrink-0" />
              )}
              <span>
                {jumuahConfig.enabled
                  ? `রিমাইন্ডার (${formatReminderTimeBn(jumuahConfig.hour, jumuahConfig.minute)})`
                  : 'রিমাইন্ডার চালু করুন'}
              </span>
            </button>
          </div>

          {/* Asr-to-Maghrib Dua Acceptance Window Reminder */}
          {isDuaWindowActive ? (
            <div
              role="status"
              className="rounded-2xl border border-amber-400/80 dark:border-amber-600/80 bg-gradient-to-r from-amber-100/90 via-amber-50/90 to-emerald-50/80 dark:from-amber-950/55 dark:via-amber-950/40 dark:to-emerald-950/35 p-4 space-y-2"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-xs sm:text-sm font-bold text-amber-900 dark:text-amber-200 inline-flex items-center gap-1.5">
                  <Clock className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />
                  <span>এখন দোয়া কবুলের বিশেষ মুহূর্ত চলছে (আসর–মাগরিব)</span>
                </p>
                <span className="text-xs sm:text-sm font-bold font-mono-nums tabular-nums text-emerald-900 dark:text-emerald-200">
                  মাগরিব পর্যন্ত বাকি{' '}
                  <LiveCountdownText targetTimeMs={maghribMs} />
                </span>
              </div>
              <p className="text-xs text-stone-700 dark:text-stone-300 leading-relaxed">
                আসরের পর থেকে মাগরিব ({maghribFormatted}) পর্যন্ত সময়টি জুমুআর দিনে দোয়া কবুলের অন্যতম উত্তম সময়। বেশি বেশি দোয়া, দরূদ ও ইস্তিগফার করুন।
              </p>
            </div>
          ) : isBeforeAsr ? (
            <div className="rounded-2xl border border-emerald-200/80 dark:border-emerald-900/70 bg-white/75 dark:bg-[#0D1A15]/80 p-4 space-y-1.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-xs sm:text-sm font-bold text-emerald-900 dark:text-emerald-200 inline-flex items-center gap-1.5">
                  <Clock className="w-4 h-4 text-emerald-700 dark:text-emerald-400 shrink-0" />
                  <span>আসর–মাগরিব দোয়া কবুলের সময়</span>
                </p>
                <span className="text-xs font-semibold font-mono-nums tabular-nums text-amber-800 dark:text-amber-300">
                  শুরু হতে বাকি <LiveCountdownText targetTimeMs={asrMs} />
                </span>
              </div>
              <p className="text-xs text-stone-600 dark:text-stone-300 leading-relaxed tabular-nums">
                আজকের বিশেষ সময়: <strong>{asrFormatted} – {maghribFormatted}</strong>। সূর্যাস্তের পূর্বের এই সময়টুকু একান্ত দোয়া, দরূদ ও ইস্তিগফারের জন্য আলাদা করে রাখুন।
              </p>
            </div>
          ) : (
            <div className="rounded-2xl border border-stone-200/80 dark:border-emerald-900/60 bg-white/65 dark:bg-[#0F1815]/80 p-3.5 space-y-1">
              <p className="text-xs font-semibold text-stone-800 dark:text-stone-200 inline-flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5 text-emerald-700 dark:text-emerald-400 shrink-0" />
                <span>আজকের আসর–মাগরিবের দোয়া কবুলের সময় ({asrFormatted} – {maghribFormatted}) সম্পন্ন হয়েছে</span>
              </p>
              <p className="text-[11px] text-stone-600 dark:text-stone-400">
                রাতের জিকির, দরূদ ও ইস্তিগফার অব্যাহত রাখুন। আল্লাহ আমাদের আজকের জুমুআর আমল কবুল করুন।
              </p>
            </div>
          )}

          {/* Jumu'ah Sunnah Checklist */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between gap-2 text-xs">
              <span className="font-bold text-stone-800 dark:text-stone-100">
                জুমুআর সুন্নাহ চেকলিস্ট
              </span>
              <button
                type="button"
                onClick={onToggleSettings}
                className="text-emerald-700 dark:text-emerald-400 font-medium hover:underline"
              >
                {jumuahSettingsOpen ? 'রিমাইন্ডার সেটিংস বন্ধ ▲' : 'রিমাইন্ডার সেটিংস ▼'}
              </button>
            </div>

            <div className="h-1.5 w-full rounded-full bg-stone-200/80 dark:bg-emerald-950 overflow-hidden">
              <div
                className="h-full rounded-full bg-emerald-600 dark:bg-emerald-400 transition-all duration-500 ease-out"
                style={{width: `${progressPct}%`}}
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {JUMUAH_AMAL_ITEMS.map((item) => {
                const done = Boolean(jumuahChecklist[item.id]);
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => onToggleChecklistItem(item.id)}
                    className={`min-h-[48px] flex items-center justify-between gap-2.5 px-3.5 py-2.5 rounded-xl border text-left transition-colors ${
                      done
                        ? 'bg-emerald-100/75 dark:bg-emerald-950/75 border-emerald-300/90 dark:border-emerald-700 text-emerald-950 dark:text-emerald-100'
                        : 'bg-white/85 dark:bg-[#0F1815] border-stone-200/80 dark:border-emerald-950/70 text-stone-800 dark:text-stone-200 hover:bg-emerald-50/60 dark:hover:bg-emerald-950/40'
                    }`}
                  >
                    <div className="min-w-0">
                      <p className={`text-xs font-semibold truncate ${done ? 'line-through opacity-80' : ''}`}>
                        {item.labelBn}
                      </p>
                      <p className="text-[10px] text-stone-500 dark:text-stone-400 truncate mt-0.5">
                        {item.subLabelBn}
                      </p>
                    </div>
                    <span
                      className={`w-5 h-5 rounded-md flex items-center justify-center shrink-0 border transition-colors ${
                        done
                          ? 'noor-check-pop bg-emerald-600 border-emerald-600 text-white'
                          : 'border-stone-300 dark:border-stone-600 bg-white dark:bg-transparent'
                      }`}
                    >
                      {done && <Check className="w-3.5 h-3.5" />}
                    </span>
                  </button>
                );
              })}
            </div>

            {completedCount === totalItems && totalItems > 0 && (
              <p className="text-xs font-semibold text-emerald-800 dark:text-emerald-300">
                মাশাআল্লাহ! আজকের জুমুআর সবগুলো সুন্নাহ সম্পন্ন করেছেন।
              </p>
            )}
          </div>

          {/* Collapsible Existing Reminder Controls */}
          {jumuahSettingsOpen && (
            <div className="rounded-xl border border-stone-200/80 dark:border-emerald-950/70 bg-white/85 dark:bg-[#0F1815] p-3.5 flex flex-wrap items-center justify-between gap-3 text-xs">
              <div className="flex flex-wrap items-center gap-3">
                <label className="inline-flex items-center gap-2 text-stone-700 dark:text-stone-300">
                  <span>সকালের রিমাইন্ডার:</span>
                  <input
                    type="time"
                    value={`${String(jumuahConfig.hour).padStart(2, '0')}:${String(
                      jumuahConfig.minute
                    ).padStart(2, '0')}`}
                    onChange={(e) => {
                      const [hh, mm] = e.target.value.split(':').map(Number);
                      if (!Number.isNaN(hh) && !Number.isNaN(mm)) {
                        onUpdateJumuahConfig({
                          ...jumuahConfig,
                          hour: hh,
                          minute: mm,
                        });
                      }
                    }}
                    className="min-h-[34px] px-2 rounded-lg border border-stone-200 dark:border-emerald-900/70 bg-white dark:bg-[#121C19] text-xs tabular-nums"
                  />
                </label>

                <label className="inline-flex items-center gap-2 text-stone-700 dark:text-stone-300 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={jumuahConfig.asrDuaReminder}
                    onChange={(e) =>
                      onUpdateJumuahConfig({
                        ...jumuahConfig,
                        asrDuaReminder: e.target.checked,
                      })
                    }
                    className="w-4 h-4 accent-emerald-700"
                  />
                  <span>আসরের পর দোয়ার সময় রিমাইন্ডার</span>
                </label>
              </div>

              <button
                type="button"
                disabled={testingJumuah}
                onClick={onTestJumuah}
                className="min-h-[34px] inline-flex items-center gap-1.5 px-3 rounded-lg border border-stone-200 dark:border-emerald-900/70 bg-white dark:bg-[#121C19] text-[11px] font-medium text-stone-700 dark:text-stone-200 hover:bg-stone-100"
              >
                <Bell className="w-3 h-3" />
                <span>{testingJumuah ? 'পাঠানো হচ্ছে...' : 'টেস্ট রিমাইন্ডার'}</span>
              </button>
            </div>
          )}

          {jumuahStatusNotice && (
            <p className="text-[11px] font-medium text-emerald-700 dark:text-emerald-300">
              {jumuahStatusNotice}
            </p>
          )}
        </div>

        {/* Right Calligraphy & Quick Surah Card */}
        <div className="lg:col-span-4 relative min-h-[160px] flex flex-col items-center justify-center p-6 bg-emerald-100/60 dark:bg-[#081A14] border-t lg:border-t-0 lg:border-l border-emerald-200/60 dark:border-emerald-900/50">
          <img
            src="/src/assets/images/quran_emerald_banner_1795730499414.jpg"
            alt="ইসলামিক জ্যামিতিক নকশা"
            referrerPolicy="no-referrer"
            className="absolute inset-0 w-full h-full object-cover opacity-35 dark:opacity-25"
          />
          <div className="absolute inset-0 bg-gradient-to-b from-emerald-50/35 via-emerald-50/10 to-emerald-100/35 dark:from-[#081A14]/45 dark:via-[#081A14]/20 dark:to-[#081A14]/50 pointer-events-none" />
          <div className="relative z-10 text-center flex flex-col items-center gap-2.5">
            <p className="text-[11px] font-semibold text-amber-800 dark:text-amber-300">
              জুমুআর নূর
            </p>
            <p className="font-arabic text-3xl sm:text-4xl font-bold leading-[2] text-emerald-950 dark:text-emerald-100 pb-1">
              سُورَةُ الْكَهْفِ
            </p>
            <p className="inline-block px-3.5 py-1 rounded-full bg-white/95 dark:bg-emerald-950/90 border border-emerald-300/70 dark:border-emerald-700/70 text-xs sm:text-[13px] font-semibold text-emerald-950 dark:text-emerald-100 tabular-nums shadow-xs">
              সূরা নং ১৮ · ১১০ আয়াত
            </p>
            <p className="text-[11px] text-stone-700 dark:text-stone-300 max-w-[210px] mx-auto leading-snug pt-0.5 tabular-nums">
              আজকের দোয়া কবুলের সময়: {asrFormatted} – {maghribFormatted}
            </p>
            <button
              type="button"
              onClick={() => onNavigate('quran', {surahId: 18})}
              className="mt-1 min-h-[38px] inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-white/95 dark:bg-emerald-950/85 border border-emerald-300/80 dark:border-emerald-700/70 text-emerald-900 dark:text-emerald-100 text-xs font-semibold hover:bg-white transition-colors"
            >
              <span>সরাসরি খুলুন</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>
    </section>
  );
};
