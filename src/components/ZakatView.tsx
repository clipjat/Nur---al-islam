import React, {useEffect, useMemo, useState} from 'react';
import {
  BookOpenCheck,
  Calculator,
  CheckCircle2,
  Coins,
  Info,
  RotateCcw,
  Scale,
  Wallet,
} from 'lucide-react';
import {toBengaliDigits} from '../utils/bengali';

type NisabStandard = 'silver' | 'gold';

interface ZakatFormState {
  nisabStandard: NisabStandard;
  silverPricePerBhori: number;
  goldPricePerBhori: number;
  cashAndBank: string;
  goldValue: string;
  silverValue: string;
  businessStock: string;
  investmentsAndReceivables: string;
  debtsAndLiabilities: string;
  paidAmount: string;
}

const ZAKAT_STORAGE_KEY = 'noor_zakat_calculator_v1';

// Standard Hanafi / Majority Fiqh Nisab weights:
// Silver = 52.5 Tola / Bhori (~612.36 grams)
// Gold = 7.5 Tola / Bhori (~87.48 grams)
const SILVER_NISAB_BHORI = 52.5;
const GOLD_NISAB_BHORI = 7.5;

const DEFAULT_ZAKAT_STATE: ZakatFormState = {
  nisabStandard: 'silver',
  silverPricePerBhori: 2400,
  goldPricePerBhori: 145000,
  cashAndBank: '',
  goldValue: '',
  silverValue: '',
  businessStock: '',
  investmentsAndReceivables: '',
  debtsAndLiabilities: '',
  paidAmount: '',
};

const ZAKAT_EIGHT_RECIPIENTS = [
  {
    titleBn: '১. ফকির (নিঃস্ব)',
    descBn: 'যার কাছে একদমই সম্পদ নেই বা মৌলিক প্রয়োজন মেটানোর মতো সামর্থ্য নেই।',
  },
  {
    titleBn: '২. মিসকিন (অভাবগ্রস্ত)',
    descBn: 'যার কিছু আয় বা সম্পদ আছে, তবে প্রয়োজনীয় জীবনযাত্রার ব্যয় নির্বাহ হয় না।',
  },
  {
    titleBn: '৩. আমিল (যাকাত আদায়কারী)',
    descBn: 'ইসলামী ব্যবস্থাপনায় যাকাত সংগ্রহ ও বণ্টনের কাজে নিয়োজিত কর্মী।',
  },
  {
    titleBn: '৪. মুআল্লাফাতুল কুলুব (হৃদয় জয়ের জন্য)',
    descBn: 'নবমুসলিম বা ইসলামের প্রতি আকৃষ্ট ব্যক্তিদের সহায়তা ও মনোবল বৃদ্ধির জন্য।',
  },
  {
    titleBn: '৫. দাসমুক্তি / বন্দীমুক্তি',
    descBn: 'অন্যায়ভাবে বন্দী বা ঋণের শৃঙ্খলে আবদ্ধ মানুষকে মুক্ত করার কাজে।',
  },
  {
    titleBn: '৬. ঋণগ্রস্ত ব্যক্তি',
    descBn: 'বৈধ ও প্রয়োজনীয় কাজে ঋণগ্রস্ত হয়ে পরিশোধে অক্ষম ব্যক্তি।',
  },
  {
    titleBn: '৭. ফি সাবিলিল্লাহ (আল্লাহর পথে)',
    descBn: 'দ্বীন প্রতিষ্ঠা, দাওয়াহ ও সত্যের পথে পরিচালিত কল্যাণকর প্রচেষ্টায়।',
  },
  {
    titleBn: '৮. ইবনুস সাবীল (অসহায় মুসাফির)',
    descBn: 'সফরে গিয়ে অর্থকষ্টে পড়া ব্যক্তি, নিজ বাড়িতে সম্পদ থাকলেও সফরে নিঃস্ব।',
  },
];

function parseAmount(val: string): number {
  const cleaned = val.replace(/[^\d.]/g, '');
  const n = Number(cleaned);
  return Number.isFinite(n) && n > 0 ? n : 0;
}

function formatTaka(amount: number): string {
  const rounded = Math.round(amount);
  const formatted = rounded.toLocaleString('en-US');
  return `${toBengaliDigits(formatted)} ৳`;
}

export const ZakatView: React.FC = () => {
  const [form, setForm] = useState<ZakatFormState>(() => {
    try {
      const saved = localStorage.getItem(ZAKAT_STORAGE_KEY);
      if (saved) {
        return {...DEFAULT_ZAKAT_STATE, ...JSON.parse(saved)};
      }
    } catch {
      // ignore storage errors
    }
    return DEFAULT_ZAKAT_STATE;
  });

  const [bhoriHelperType, setBhoriHelperType] = useState<'gold' | 'silver'>('gold');
  const [bhoriHelperWeight, setBhoriHelperWeight] = useState<string>('');
  const [showHelper, setShowHelper] = useState(false);

  useEffect(() => {
    try {
      localStorage.setItem(ZAKAT_STORAGE_KEY, JSON.stringify(form));
    } catch {
      // ignore storage errors
    }
  }, [form]);

  const nisabThreshold = useMemo(() => {
    if (form.nisabStandard === 'silver') {
      return Math.max(0, form.silverPricePerBhori) * SILVER_NISAB_BHORI;
    }
    return Math.max(0, form.goldPricePerBhori) * GOLD_NISAB_BHORI;
  }, [form.nisabStandard, form.silverPricePerBhori, form.goldPricePerBhori]);

  const totalAssets = useMemo(() => {
    return (
      parseAmount(form.cashAndBank) +
      parseAmount(form.goldValue) +
      parseAmount(form.silverValue) +
      parseAmount(form.businessStock) +
      parseAmount(form.investmentsAndReceivables)
    );
  }, [
    form.cashAndBank,
    form.goldValue,
    form.silverValue,
    form.businessStock,
    form.investmentsAndReceivables,
  ]);

  const totalDebts = useMemo(() => parseAmount(form.debtsAndLiabilities), [form.debtsAndLiabilities]);
  const netZakatableWealth = Math.max(0, totalAssets - totalDebts);
  const isEligible = nisabThreshold > 0 && netZakatableWealth >= nisabThreshold;
  const zakatPayable = isEligible ? netZakatableWealth * 0.025 : 0;
  const shortfallToNisab = Math.max(0, nisabThreshold - netZakatableWealth);

  const paidAmountNum = parseAmount(form.paidAmount);
  const remainingZakat = Math.max(0, zakatPayable - paidAmountNum);

  const updateField = <K extends keyof ZakatFormState>(key: K, value: ZakatFormState[K]) => {
    setForm((prev) => ({...prev, [key]: value}));
  };

  const handleApplyBhoriHelper = () => {
    const weight = parseAmount(bhoriHelperWeight);
    if (weight <= 0) return;
    if (bhoriHelperType === 'gold') {
      const val = Math.round(weight * Math.max(0, form.goldPricePerBhori));
      updateField('goldValue', String(val));
    } else {
      const val = Math.round(weight * Math.max(0, form.silverPricePerBhori));
      updateField('silverValue', String(val));
    }
    setBhoriHelperWeight('');
    setShowHelper(false);
  };

  const handleResetAmounts = () => {
    setForm((prev) => ({
      ...prev,
      cashAndBank: '',
      goldValue: '',
      silverValue: '',
      businessStock: '',
      investmentsAndReceivables: '',
      debtsAndLiabilities: '',
      paidAmount: '',
    }));
  };

  return (
    <div className="space-y-6">
      {/* Header & Nisab Reference Card */}
      <section className="rounded-2xl border border-stone-200/90 dark:border-emerald-950/70 bg-white dark:bg-[#121C19] p-5 sm:p-6 space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-1">
            <h1 className="text-xl sm:text-2xl font-bold text-stone-900 dark:text-stone-100">
              যাকাত ক্যালকুলেটর ও নিসাব গাইড
            </h1>
            <p className="text-xs sm:text-sm text-stone-600 dark:text-stone-400">
              সোনা, রুপা, নগদ অর্থ ও ব্যবসার সম্পদের ওপর ২.৫% হারে সঠিক যাকাত হিসাব করুন।
            </p>
          </div>
          <button
            type="button"
            onClick={handleResetAmounts}
            className="min-h-[40px] inline-flex items-center gap-1.5 px-3.5 rounded-xl border border-stone-200 dark:border-emerald-900/70 text-xs font-medium text-stone-700 dark:text-stone-300 hover:bg-stone-100 dark:hover:bg-emerald-950/50 transition-colors whitespace-nowrap"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>হিসাব রিসেট</span>
          </button>
        </div>

        {/* Nisab Standard & Market Rate Selector */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 pt-3 border-t border-stone-100 dark:border-emerald-950/60">
          <div className="lg:col-span-5 space-y-2">
            <span className="block text-xs font-semibold text-stone-700 dark:text-stone-300">
              নিসাবের মানদণ্ড নির্বাচন করুন
            </span>
            <div className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-stone-100 dark:bg-[#0F1815]">
              <button
                type="button"
                onClick={() => updateField('nisabStandard', 'silver')}
                className={`min-h-[40px] px-3 rounded-lg text-xs font-semibold transition-colors ${
                  form.nisabStandard === 'silver'
                    ? 'bg-emerald-700 text-white shadow-sm'
                    : 'text-stone-600 dark:text-stone-300 hover:text-stone-900'
                }`}
              >
                রুপা (৫২.৫ ভরি)
              </button>
              <button
                type="button"
                onClick={() => updateField('nisabStandard', 'gold')}
                className={`min-h-[40px] px-3 rounded-lg text-xs font-semibold transition-colors ${
                  form.nisabStandard === 'gold'
                    ? 'bg-emerald-700 text-white shadow-sm'
                    : 'text-stone-600 dark:text-stone-300 hover:text-stone-900'
                }`}
              >
                সোনা (৭.৫ ভরি)
              </button>
            </div>
            <p className="text-[11px] text-stone-500 dark:text-stone-400 leading-relaxed">
              হানাফি মাজহাব ও অধিকাংশ ফকিহ দরিদ্রদের উপকারার্থে রুপার নিসাব (৫২.৫ তোলা / ৬১২.৩৬ গ্রাম) অনুসরণের পরামর্শ দেন।
            </p>
          </div>

          <div className="lg:col-span-4 grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-stone-600 dark:text-stone-300 mb-1">
                রুপার দর (প্রতি ভরি ৳)
              </label>
              <input
                type="number"
                min={0}
                value={form.silverPricePerBhori || ''}
                onChange={(e) => updateField('silverPricePerBhori', Number(e.target.value) || 0)}
                className="w-full min-h-[42px] px-3 rounded-xl border border-stone-200 dark:border-emerald-900/70 bg-stone-50 dark:bg-[#0F1815] text-sm font-medium tabular-nums text-stone-900 dark:text-stone-100"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-stone-600 dark:text-stone-300 mb-1">
                সোনার দর (প্রতি ভরি ৳)
              </label>
              <input
                type="number"
                min={0}
                value={form.goldPricePerBhori || ''}
                onChange={(e) => updateField('goldPricePerBhori', Number(e.target.value) || 0)}
                className="w-full min-h-[42px] px-3 rounded-xl border border-stone-200 dark:border-emerald-900/70 bg-stone-50 dark:bg-[#0F1815] text-sm font-medium tabular-nums text-stone-900 dark:text-stone-100"
              />
            </div>
          </div>

          <div className="lg:col-span-3 rounded-xl bg-emerald-50/80 dark:bg-emerald-950/50 border border-emerald-200/80 dark:border-emerald-900/60 p-3.5 flex flex-col justify-center">
            <span className="text-[11px] font-medium text-emerald-800 dark:text-emerald-300">
              বর্তমান নিসাব সীমা ({form.nisabStandard === 'silver' ? 'রুপা' : 'সোনা'})
            </span>
            <span className="text-lg font-bold text-emerald-900 dark:text-emerald-100 tabular-nums mt-0.5">
              {formatTaka(nisabThreshold)}
            </span>
            <span className="text-[11px] text-emerald-700/80 dark:text-emerald-400 mt-0.5">
              স্থানীয় বাজারদর অনুযায়ী পরিবর্তনযোগ্য
            </span>
          </div>
        </div>
      </section>

      {/* Main Calculator Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Assets & Liabilities Form */}
        <section className="lg:col-span-7 rounded-2xl border border-stone-200/90 dark:border-emerald-950/70 bg-white dark:bg-[#121C19] p-5 sm:p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-stone-100 dark:border-emerald-950/60">
            <div className="flex items-center gap-2">
              <Wallet className="w-4 h-4 text-emerald-700 dark:text-emerald-400" />
              <h2 className="text-base font-bold text-stone-900 dark:text-stone-100">
                যাকাতযোগ্য সম্পদ ও দায়ের বিবরণ
              </h2>
            </div>
            <button
              type="button"
              onClick={() => setShowHelper(!showHelper)}
              className="min-h-[36px] inline-flex items-center gap-1.5 px-3 rounded-lg bg-stone-100 dark:bg-[#0F1815] text-xs font-medium text-emerald-700 dark:text-emerald-300 hover:bg-stone-200 dark:hover:bg-emerald-950/60 transition-colors"
            >
              <Scale className="w-3.5 h-3.5" />
              <span>ভরি থেকে টাকা হিসাব</span>
            </button>
          </div>

          {showHelper && (
            <div className="rounded-xl bg-stone-50 dark:bg-[#0F1815] border border-stone-200 dark:border-emerald-900/60 p-4 space-y-3">
              <p className="text-xs font-semibold text-stone-800 dark:text-stone-200">
                ভরি অনুযায়ী সোনা বা রুপার মূল্য স্বয়ংক্রিয়ভাবে বসান
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                <select
                  value={bhoriHelperType}
                  onChange={(e) => setBhoriHelperType(e.target.value as 'gold' | 'silver')}
                  className="min-h-[40px] px-3 rounded-lg border border-stone-200 dark:border-emerald-900/70 bg-white dark:bg-[#121C19] text-xs font-medium"
                >
                  <option value="gold">সোনা (ভরি প্রতি {formatTaka(form.goldPricePerBhori)})</option>
                  <option value="silver">রুপা (ভরি প্রতি {formatTaka(form.silverPricePerBhori)})</option>
                </select>
                <input
                  type="number"
                  min={0}
                  step="0.1"
                  value={bhoriHelperWeight}
                  onChange={(e) => setBhoriHelperWeight(e.target.value)}
                  placeholder="ওজন (ভরি, যেমন: ২.৫)"
                  className="min-h-[40px] px-3 rounded-lg border border-stone-200 dark:border-emerald-900/70 bg-white dark:bg-[#121C19] text-xs tabular-nums"
                />
                <button
                  type="button"
                  onClick={handleApplyBhoriHelper}
                  className="min-h-[40px] px-4 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold transition-colors"
                >
                  মূল্য বসিয়ে দিন
                </button>
              </div>
            </div>
          )}

          <div className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-stone-700 dark:text-stone-200 mb-1.5">
                ১. নগদ টাকা, ব্যাংক ব্যালেন্স ও মোবাইল ওয়ালেট (৳)
              </label>
              <input
                type="number"
                min={0}
                inputMode="decimal"
                value={form.cashAndBank}
                onChange={(e) => updateField('cashAndBank', e.target.value)}
                placeholder="যেমন: ১৫০০০০ (হাতে নগদ, ব্যাংক, বিকাশ/নগদ, ডিপিএস)"
                className="w-full min-h-[44px] px-3.5 rounded-xl border border-stone-200 dark:border-emerald-900/70 bg-stone-50 dark:bg-[#0F1815] text-sm tabular-nums text-stone-900 dark:text-stone-100"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-stone-700 dark:text-stone-200 mb-1.5">
                  ২. স্বর্ণের বর্তমান বিক্রয়মূল্য (৳)
                </label>
                <input
                  type="number"
                  min={0}
                  inputMode="decimal"
                  value={form.goldValue}
                  onChange={(e) => updateField('goldValue', e.target.value)}
                  placeholder="অলংকার বা স্বর্ণের মূল্য"
                  className="w-full min-h-[44px] px-3.5 rounded-xl border border-stone-200 dark:border-emerald-900/70 bg-stone-50 dark:bg-[#0F1815] text-sm tabular-nums text-stone-900 dark:text-stone-100"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-stone-700 dark:text-stone-200 mb-1.5">
                  ৩. রুপার বর্তমান বিক্রয়মূল্য (৳)
                </label>
                <input
                  type="number"
                  min={0}
                  inputMode="decimal"
                  value={form.silverValue}
                  onChange={(e) => updateField('silverValue', e.target.value)}
                  placeholder="রুপার অলংকার বা মূল্য"
                  className="w-full min-h-[44px] px-3.5 rounded-xl border border-stone-200 dark:border-emerald-900/70 bg-stone-50 dark:bg-[#0F1815] text-sm tabular-nums text-stone-900 dark:text-stone-100"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-stone-700 dark:text-stone-200 mb-1.5">
                  ৪. ব্যবসায়িক পণ্য / স্টকের মূল্য (৳)
                </label>
                <input
                  type="number"
                  min={0}
                  inputMode="decimal"
                  value={form.businessStock}
                  onChange={(e) => updateField('businessStock', e.target.value)}
                  placeholder="বিক্রয়যোগ্য পণ্যের বর্তমান মূল্য"
                  className="w-full min-h-[44px] px-3.5 rounded-xl border border-stone-200 dark:border-emerald-900/70 bg-stone-50 dark:bg-[#0F1815] text-sm tabular-nums text-stone-900 dark:text-stone-100"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-stone-700 dark:text-stone-200 mb-1.5">
                  ৫. শেয়ার, সঞ্চয় ও প্রাপ্য ঋণ (৳)
                </label>
                <input
                  type="number"
                  min={0}
                  inputMode="decimal"
                  value={form.investmentsAndReceivables}
                  onChange={(e) => updateField('investmentsAndReceivables', e.target.value)}
                  placeholder="ফেরত পাওয়ার যোগ্য পাওনা বা বিনিয়োগ"
                  className="w-full min-h-[44px] px-3.5 rounded-xl border border-stone-200 dark:border-emerald-900/70 bg-stone-50 dark:bg-[#0F1815] text-sm tabular-nums text-stone-900 dark:text-stone-100"
                />
              </div>
            </div>

            <div className="pt-3 border-t border-stone-100 dark:border-emerald-950/60">
              <label className="block text-xs font-semibold text-rose-700 dark:text-rose-300 mb-1.5">
                বাদযোগ্য তাৎক্ষণিক ঋণ, দেনা ও বকেয়া বিল (৳)
              </label>
              <input
                type="number"
                min={0}
                inputMode="decimal"
                value={form.debtsAndLiabilities}
                onChange={(e) => updateField('debtsAndLiabilities', e.target.value)}
                placeholder="যেমন: পরিশোধযোগ্য দেনা বা চলতি বছরের কিস্তি"
                className="w-full min-h-[44px] px-3.5 rounded-xl border border-rose-200/80 dark:border-rose-900/60 bg-rose-50/40 dark:bg-rose-950/20 text-sm tabular-nums text-stone-900 dark:text-stone-100"
              />
            </div>
          </div>
        </section>

        {/* Right: Calculation Summary & Distribution Tracker */}
        <aside className="lg:col-span-5 space-y-4">
          <section className="rounded-2xl border border-stone-200/90 dark:border-emerald-950/70 bg-white dark:bg-[#121C19] p-5 sm:p-6 space-y-5">
            <div className="flex items-center gap-2 pb-3 border-b border-stone-100 dark:border-emerald-950/60">
              <Calculator className="w-4 h-4 text-emerald-700 dark:text-emerald-400" />
              <h2 className="text-base font-bold text-stone-900 dark:text-stone-100">
                চূড়ান্ত যাকাতের হিসাব
              </h2>
            </div>

            <div className="space-y-2.5 text-sm">
              <div className="flex items-center justify-between py-1">
                <span className="text-stone-600 dark:text-stone-400">মোট যাকাতযোগ্য সম্পদ</span>
                <span className="font-semibold text-stone-900 dark:text-stone-100 tabular-nums">
                  {formatTaka(totalAssets)}
                </span>
              </div>
              <div className="flex items-center justify-between py-1">
                <span className="text-stone-600 dark:text-stone-400">বাদযোগ্য ঋণ ও দায়</span>
                <span className="font-semibold text-rose-700 dark:text-rose-400 tabular-nums">
                  − {formatTaka(totalDebts)}
                </span>
              </div>
              <div className="flex items-center justify-between pt-2.5 border-t border-stone-100 dark:border-emerald-950/60">
                <span className="font-semibold text-stone-800 dark:text-stone-200">নিট যাকাতযোগ্য সম্পদ</span>
                <span className="text-base font-bold text-stone-900 dark:text-stone-50 tabular-nums">
                  {formatTaka(netZakatableWealth)}
                </span>
              </div>
            </div>

            {/* Result Card */}
            {isEligible ? (
              <div className="rounded-2xl bg-emerald-700 dark:bg-emerald-800 text-white p-5 space-y-2">
                <div className="flex items-center gap-2 text-xs font-medium text-emerald-100">
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span>নিসাব পূর্ণ হয়েছে · আপনার ওপর যাকাত ফরজ</span>
                </div>
                <p className="text-xs text-emerald-100/90 pt-1">মোট প্রদেয় যাকাত (২.৫%)</p>
                <p className="text-3xl font-bold tracking-tight tabular-nums">
                  {formatTaka(zakatPayable)}
                </p>
                <p className="text-[11px] text-emerald-100/80 leading-relaxed pt-1">
                  শর্ত: উক্ত নিসাব পরিমাণ সম্পদ পূর্ণ ১ চান্দ্র বছর (হাওল) আপনার মালিকানায় থাকতে হবে।
                </p>
              </div>
            ) : (
              <div className="rounded-2xl bg-stone-50 dark:bg-[#0F1815] border border-stone-200 dark:border-emerald-900/60 p-5 space-y-2">
                <div className="flex items-center gap-2 text-xs font-semibold text-stone-700 dark:text-stone-300">
                  <Info className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />
                  <span>এখনো নিসাব পরিমাণ সম্পদ পূর্ণ হয়নি</span>
                </div>
                <p className="text-xs text-stone-600 dark:text-stone-400 leading-relaxed tabular-nums">
                  {netZakatableWealth === 0
                    ? 'উপরে আপনার সম্পদের তথ্য লিখলে স্বয়ংক্রিয়ভাবে হিসাব দেখা যাবে।'
                    : `নিসাব সীমা (${formatTaka(nisabThreshold)}) পূর্ণ হতে আরও ${formatTaka(shortfallToNisab)} প্রয়োজন। তবে সামর্থ্য অনুযায়ী নফল সদকা করতে পারেন।`}
                </p>
              </div>
            )}

            {/* Zakat Distribution Tracker */}
            {isEligible && (
              <div className="pt-3 border-t border-stone-100 dark:border-emerald-950/60 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-stone-800 dark:text-stone-200 flex items-center gap-1.5">
                    <Coins className="w-3.5 h-3.5 text-emerald-700 dark:text-emerald-400" />
                    <span>যাকাত আদায় ও বিতরণ ট্র্যাকার</span>
                  </span>
                </div>
                <div>
                  <label className="block text-[11px] text-stone-500 dark:text-stone-400 mb-1">
                    এ পর্যন্ত আদায়কৃত যাকাত (৳)
                  </label>
                  <input
                    type="number"
                    min={0}
                    inputMode="decimal"
                    value={form.paidAmount}
                    onChange={(e) => updateField('paidAmount', e.target.value)}
                    placeholder="যত টাকা ইতোমধ্যে বণ্টন করেছেন"
                    className="w-full min-h-[40px] px-3 rounded-xl border border-stone-200 dark:border-emerald-900/70 bg-stone-50 dark:bg-[#0F1815] text-sm tabular-nums"
                  />
                </div>
                <div className="flex items-center justify-between text-xs pt-1">
                  <span className="text-stone-600 dark:text-stone-400">বাকি প্রদেয় যাকাত</span>
                  <span className="font-bold text-emerald-700 dark:text-emerald-300 tabular-nums">
                    {formatTaka(remainingZakat)}
                  </span>
                </div>
              </div>
            )}
          </section>

          {/* Important Rules Note */}
          <section className="rounded-2xl border border-stone-200/90 dark:border-emerald-950/70 bg-white dark:bg-[#121C19] p-5 space-y-2.5">
            <h3 className="text-sm font-bold text-stone-900 dark:text-stone-100">
              যাকাত হিসাবের প্রয়োজনীয় মাসআলা
            </h3>
            <ul className="space-y-1.5 text-xs text-stone-600 dark:text-stone-300 leading-relaxed list-disc pl-4">
              <li>বসবাসের বাড়ি, ব্যবহৃত আসবাবপত্র, ব্যক্তিগত গাড়ি ও নিত্যপ্রয়োজনীয় সামগ্রীতে যাকাত ফরজ নয়।</li>
              <li>সোনা-রুপা, নগদ টাকা ও ব্যবসার মালের সম্মিলিত মূল্য নিসাব পরিমাণ হলে যাকাত দিতে হয়।</li>
              <li>সঠিক নিয়মে বছরের একটি নির্দিষ্ট চান্দ্র তারিখ (যেমন ১ রমজান) নির্ধারণ করে প্রতি বছর হিসাব করা উত্তম।</li>
            </ul>
          </section>
        </aside>
      </div>

      {/* 8 Quranic Categories of Zakat Recipients */}
      <section className="rounded-2xl border border-stone-200/90 dark:border-emerald-950/70 bg-white dark:bg-[#121C19] p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-stone-100 dark:border-emerald-950/60">
          <div className="flex items-center gap-2">
            <BookOpenCheck className="w-4 h-4 text-emerald-700 dark:text-emerald-400" />
            <h2 className="text-base sm:text-lg font-bold text-stone-900 dark:text-stone-100">
              যাকাত ব্যয়ের ৮টি কুরআনিক খাত
            </h2>
          </div>
          <span className="text-xs text-stone-500 dark:text-stone-400">
            সূরা আত-তাওবাহ, আয়াত: ৬০
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {ZAKAT_EIGHT_RECIPIENTS.map((item) => (
            <div
              key={item.titleBn}
              className="rounded-xl border border-stone-200/80 dark:border-emerald-950/60 bg-stone-50/70 dark:bg-[#0F1815] p-3.5 space-y-1"
            >
              <p className="text-xs sm:text-sm font-bold text-emerald-800 dark:text-emerald-300">
                {item.titleBn}
              </p>
              <p className="text-xs text-stone-600 dark:text-stone-400 leading-relaxed">
                {item.descBn}
              </p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
};
