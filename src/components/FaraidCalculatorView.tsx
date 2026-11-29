import React, {useMemo, useState} from 'react';
import {AlertCircle, Calculator, Info, Scale} from 'lucide-react';
import {toBengaliDigits} from '../utils/bengali';

type DeceasedGender = 'male' | 'female';

interface ShareRow {
  id: string;
  heirBn: string;
  count: number;
  ruleBn: string;
  fractionLabel: string;
  totalShareRatio: number; // 0..1
  blockedReason?: string;
}

function formatMoneyBn(amount: number): string {
  const rounded = Math.round(amount);
  return `৳ ${toBengaliDigits(rounded.toLocaleString('en-US'))}`;
}

export const FaraidCalculatorView: React.FC = () => {
  const [totalEstateStr, setTotalEstateStr] = useState('1000000');
  const [debtStr, setDebtStr] = useState('0');
  const [wasiyatStr, setWasiyatStr] = useState('0');
  const [deceasedGender, setDeceasedGender] = useState<DeceasedGender>('male');

  const [hasSpouse, setHasSpouse] = useState(true);
  const [wifeCount, setWifeCount] = useState(1);
  const [hasFather, setHasFather] = useState(true);
  const [hasMother, setHasMother] = useState(true);
  const [sons, setSons] = useState(2);
  const [daughters, setDaughters] = useState(1);
  const [brothers, setBrothers] = useState(0);
  const [sisters, setSisters] = useState(0);

  const calculation = useMemo(() => {
    const gross = Math.max(0, Number(totalEstateStr) || 0);
    const debt = Math.max(0, Number(debtStr) || 0);
    const afterDebt = Math.max(0, gross - debt);
    const rawWasiyat = Math.max(0, Number(wasiyatStr) || 0);
    const maxWasiyat = afterDebt / 3;
    const wasiyatApplied = Math.min(rawWasiyat, maxWasiyat);
    const wasiyatCapped = rawWasiyat > maxWasiyat + 0.01;
    const netEstate = Math.max(0, afterDebt - wasiyatApplied);

    const hasChildren = sons > 0 || daughters > 0;
    const siblingCount = brothers + sisters;

    const shares: ShareRow[] = [];
    const blocked: ShareRow[] = [];

    // 1. Spouse fixed share (does not participate in Radd)
    let spouseShare = 0;
    if (hasSpouse) {
      if (deceasedGender === 'male') {
        spouseShare = hasChildren ? 1 / 8 : 1 / 4;
        shares.push({
          id: 'wife',
          heirBn: wifeCount > 1 ? `স্ত্রী (${toBengaliDigits(wifeCount)} জন একত্রে)` : 'স্ত্রী',
          count: wifeCount,
          ruleBn: hasChildren ? 'সন্তান থাকায় ১/৮ অংশ (বণ্টনযোগ্য)' : 'সন্তান না থাকায় ১/৪ অংশ',
          fractionLabel: hasChildren ? '১/৮' : '১/৪',
          totalShareRatio: spouseShare,
        });
      } else {
        spouseShare = hasChildren ? 1 / 4 : 1 / 2;
        shares.push({
          id: 'husband',
          heirBn: 'স্বামী',
          count: 1,
          ruleBn: hasChildren ? 'সন্তান থাকায় ১/৪ অংশ' : 'সন্তান না থাকায় ১/২ অংশ',
          fractionLabel: hasChildren ? '১/৪' : '১/২',
          totalShareRatio: spouseShare,
        });
      }
    }

    // 2. Mother fixed share
    let motherShare = 0;
    if (hasMother) {
      const motherOneSixth = hasChildren || siblingCount >= 2;
      if (motherOneSixth) {
        motherShare = 1 / 6;
        shares.push({
          id: 'mother',
          heirBn: 'মাতা',
          count: 1,
          ruleBn: hasChildren
            ? 'সন্তান থাকায় ১/৬ অংশ'
            : 'একাধিক ভাই-বোন থাকায় ১/৬ অংশ',
          fractionLabel: '১/৬',
          totalShareRatio: motherShare,
        });
      } else if (!hasChildren && hasFather && hasSpouse) {
        // Umariyyatayn case: 1/3 of remainder after spouse
        motherShare = (1 - spouseShare) / 3;
        shares.push({
          id: 'mother',
          heirBn: 'মাতা',
          count: 1,
          ruleBn: 'স্বামী/স্ত্রী ও পিতা থাকায় অবশিষ্টের ১/৩ (উমারিয়্যাতাইন মাসআলা)',
          fractionLabel: 'অবশিষ্টের ১/৩',
          totalShareRatio: motherShare,
        });
      } else {
        motherShare = 1 / 3;
        shares.push({
          id: 'mother',
          heirBn: 'মাতা',
          count: 1,
          ruleBn: 'সন্তান ও একাধিক ভাই-বোন না থাকায় ১/৩ অংশ',
          fractionLabel: '১/৩',
          totalShareRatio: motherShare,
        });
      }
    }

    // 3. Father fixed share (when sons > 0 -> 1/6; daughters only -> 1/6 + Asabah; no children -> Asabah)
    let fatherFixedShare = 0;
    if (hasFather && hasChildren) {
      fatherFixedShare = 1 / 6;
      shares.push({
        id: 'father',
        heirBn: 'পিতা',
        count: 1,
        ruleBn: sons > 0 ? 'পুত্র থাকায় নির্ধারিত ১/৬ অংশ' : 'কেবল কন্যা থাকায় ১/৬ + অবশিষ্টাংশ (আসাবাহ)',
        fractionLabel: sons > 0 ? '১/৬' : '১/৬ + আসাবাহ',
        totalShareRatio: fatherFixedShare,
      });
    }

    // 4. Daughters fixed share if no sons
    let daughtersFixedShare = 0;
    if (daughters > 0 && sons === 0) {
      daughtersFixedShare = daughters === 1 ? 1 / 2 : 2 / 3;
      shares.push({
        id: 'daughters',
        heirBn: daughters === 1 ? 'কন্যা (১ জন)' : `কন্যা (${toBengaliDigits(daughters)} জন)`,
        count: daughters,
        ruleBn: daughters === 1 ? 'একমাত্র কন্যা হিসেবে ১/২ অংশ' : 'একাধিক কন্যা হিসেবে ২/৩ অংশ',
        fractionLabel: daughters === 1 ? '১/২' : '২/৩',
        totalShareRatio: daughtersFixedShare,
      });
    }

    // 5. Sisters fixed share if no father, no children, and no brothers
    let sistersFixedShare = 0;
    const siblingsBlocked = hasFather || sons > 0;
    const sistersAsabahWithDaughters = !siblingsBlocked && daughters > 0 && brothers === 0 && sisters > 0;

    if (siblingsBlocked && siblingCount > 0) {
      blocked.push({
        id: 'blocked-siblings',
        heirBn: `আপন ভাই/বোন (${toBengaliDigits(siblingCount)} জন)`,
        count: siblingCount,
        ruleBn: 'বঞ্চিত (মাহরুম)',
        fractionLabel: '০',
        totalShareRatio: 0,
        blockedReason: sons > 0 ? 'পুত্র সন্তান থাকায় ভাই-বোন অংশ পাবেন না' : 'পিতা জীবিত থাকায় ভাই-বোন অংশ পাবেন না',
      });
    } else if (!siblingsBlocked && brothers === 0 && sisters > 0 && daughters === 0) {
      sistersFixedShare = sisters === 1 ? 1 / 2 : 2 / 3;
      shares.push({
        id: 'sisters',
        heirBn: sisters === 1 ? 'আপন বোন (১ জন)' : `আপন বোন (${toBengaliDigits(sisters)} জন)`,
        count: sisters,
        ruleBn: sisters === 1 ? 'একজন আপন বোন হিসেবে ১/২ অংশ' : 'একাধিক আপন বোন হিসেবে ২/৩ অংশ',
        fractionLabel: sisters === 1 ? '১/২' : '২/৩',
        totalShareRatio: sistersFixedShare,
      });
    }

    // Sum fixed shares so far
    const totalFixed = shares.reduce((sum, s) => sum + s.totalShareRatio, 0);
    let wasAwl = false;
    let wasRadd = false;

    if (totalFixed > 1.00001) {
      // Awl (আওল): normalize all fixed shares proportionally
      wasAwl = true;
      for (const s of shares) {
        s.totalShareRatio = s.totalShareRatio / totalFixed;
      }
    } else {
      const residue = Math.max(0, 1 - totalFixed);

      if (residue > 0.00001) {
        if (sons > 0) {
          // Sons + Daughters share residue 2:1
          const totalUnits = sons * 2 + daughters;
          const sonRatio = residue * ((sons * 2) / totalUnits);
          shares.push({
            id: 'sons',
            heirBn: sons === 1 ? 'পুত্র (১ জন)' : `পুত্র (${toBengaliDigits(sons)} জন)`,
            count: sons,
            ruleBn: daughters > 0 ? 'আসাবাহ (কন্যার দ্বিগুণ হারে অবশিষ্টের অংশ)' : 'আসাবাহ হিসেবে অবশিষ্ট সম্পূর্ণ অংশ',
            fractionLabel: 'অবশিষ্ট (আসাবাহ)',
            totalShareRatio: sonRatio,
          });
          if (daughters > 0) {
            const daughterRatio = residue * (daughters / totalUnits);
            shares.push({
              id: 'daughters',
              heirBn: daughters === 1 ? 'কন্যা (১ জন)' : `কন্যা (${toBengaliDigits(daughters)} জন)`,
              count: daughters,
              ruleBn: 'আসাবাহ বিল-গাইর (পুত্রের সাথে ২:১ অনুপাতে)',
              fractionLabel: 'অবশিষ্ট (২:১)',
              totalShareRatio: daughterRatio,
            });
          }
        } else if (hasFather) {
          // Father takes residue as Asabah
          const fatherRow = shares.find((s) => s.id === 'father');
          if (fatherRow) {
            fatherRow.totalShareRatio += residue;
          } else {
            shares.push({
              id: 'father',
              heirBn: 'পিতা',
              count: 1,
              ruleBn: 'পুত্র/কন্যা না থাকায় আসাবাহ হিসেবে অবশিষ্ট অংশ',
              fractionLabel: 'আসাবাহ (অবশিষ্ট)',
              totalShareRatio: residue,
            });
          }
        } else if (!siblingsBlocked && brothers > 0) {
          const totalUnits = brothers * 2 + sisters;
          const broRatio = residue * ((brothers * 2) / totalUnits);
          shares.push({
            id: 'brothers',
            heirBn: brothers === 1 ? 'আপন ভাই (১ জন)' : `আপন ভাই (${toBengaliDigits(brothers)} জন)`,
            count: brothers,
            ruleBn: sisters > 0 ? 'আসাবাহ (বোনের দ্বিগুণ হারে অবশিষ্ট)' : 'আসাবাহ হিসেবে অবশিষ্ট অংশ',
            fractionLabel: 'অবশিষ্ট (আসাবাহ)',
            totalShareRatio: broRatio,
          });
          if (sisters > 0) {
            shares.push({
              id: 'sisters',
              heirBn: sisters === 1 ? 'আপন বোন (১ জন)' : `আপন বোন (${toBengaliDigits(sisters)} জন)`,
              count: sisters,
              ruleBn: 'ভাইয়ের সাথে ২:১ অনুপাতে অবশিষ্ট',
              fractionLabel: 'অবশিষ্ট (২:১)',
              totalShareRatio: residue * (sisters / totalUnits),
            });
          }
        } else if (sistersAsabahWithDaughters) {
          shares.push({
            id: 'sisters',
            heirBn: sisters === 1 ? 'আপন বোন (১ জন)' : `আপন বোন (${toBengaliDigits(sisters)} জন)`,
            count: sisters,
            ruleBn: 'কন্যাদের সাথে আসাবাহ মাআল গাইর (অবশিষ্ট অংশ)',
            fractionLabel: 'অবশিষ্ট (আসাবাহ)',
            totalShareRatio: residue,
          });
        } else {
          // Radd (রাদ্দ): return residue proportionally to non-spouse blood heirs
          const nonSpouseShares = shares.filter((s) => s.id !== 'wife' && s.id !== 'husband');
          const nonSpouseSum = nonSpouseShares.reduce((acc, s) => acc + s.totalShareRatio, 0);
          if (nonSpouseSum > 0) {
            wasRadd = true;
            const targetTotalForNonSpouse = 1 - spouseShare;
            for (const s of nonSpouseShares) {
              s.totalShareRatio = (s.totalShareRatio / nonSpouseSum) * targetTotalForNonSpouse;
            }
          }
        }
      }
    }

    const totalDistributedRatio = shares.reduce((acc, s) => acc + s.totalShareRatio, 0);
    const unallocatedRatio = Math.max(0, 1 - totalDistributedRatio);

    return {
      gross,
      debt,
      wasiyatApplied,
      wasiyatCapped,
      netEstate,
      shares,
      blocked,
      wasAwl,
      wasRadd,
      unallocatedRatio,
    };
  }, [
    totalEstateStr,
    debtStr,
    wasiyatStr,
    deceasedGender,
    hasSpouse,
    wifeCount,
    hasFather,
    hasMother,
    sons,
    daughters,
    brothers,
    sisters,
  ]);

  return (
    <div className="space-y-6">
      <section className="rounded-2xl border border-stone-200/90 dark:border-emerald-950/70 bg-white dark:bg-[#121C19] p-5 sm:p-6 space-y-2">
        <div className="flex items-center gap-2 text-xs font-semibold text-emerald-700 dark:text-emerald-400">
          <Scale className="w-4 h-4" />
          <span>ইসলামী উত্তরাধিকার আইন · কুরআন ও সুন্নাহ ভিত্তিক</span>
        </div>
        <h1 className="text-xl sm:text-2xl font-bold text-stone-900 dark:text-stone-50">
          ফারায়েজ ও সম্পত্তি বণ্টন ক্যালকুলেটর
        </h1>
        <p className="text-xs sm:text-sm text-stone-600 dark:text-stone-300 leading-relaxed">
          মৃত ব্যক্তির ঋণ, কাফন-দাফন ও বৈধ ওসিয়ত (সর্বোচ্চ ১/৩ অংশ) বাদ দিয়ে জীবিত নিকটাত্মীয়দের মধ্যে শরয়ি অংশ নির্ণয় করুন।
        </p>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Inputs */}
        <section className="lg:col-span-5 rounded-2xl border border-stone-200/90 dark:border-emerald-950/70 bg-white dark:bg-[#121C19] p-5 space-y-5">
          <div className="space-y-3">
            <h2 className="text-sm font-bold text-stone-900 dark:text-stone-100 flex items-center gap-2">
              <Calculator className="w-4 h-4 text-emerald-700 dark:text-emerald-400" />
              <span>মোট সম্পদ ও দায়-দেনা</span>
            </h2>

            <div className="space-y-2.5">
              <label className="block space-y-1">
                <span className="text-xs text-stone-600 dark:text-stone-400">
                  মোট সম্পদের মূল্য (৳)
                </span>
                <input
                  type="number"
                  min={0}
                  value={totalEstateStr}
                  onChange={(e) => setTotalEstateStr(e.target.value)}
                  className="w-full min-h-[42px] px-3 rounded-xl border border-stone-200 dark:border-emerald-900/70 bg-stone-50 dark:bg-[#0F1815] text-sm font-semibold tabular-nums"
                />
              </label>

              <div className="grid grid-cols-2 gap-2.5">
                <label className="block space-y-1">
                  <span className="text-xs text-stone-600 dark:text-stone-400">
                    ঋণ ও দাফন খরচ (৳)
                  </span>
                  <input
                    type="number"
                    min={0}
                    value={debtStr}
                    onChange={(e) => setDebtStr(e.target.value)}
                    className="w-full min-h-[40px] px-3 rounded-xl border border-stone-200 dark:border-emerald-900/70 bg-stone-50 dark:bg-[#0F1815] text-xs font-medium tabular-nums"
                  />
                </label>
                <label className="block space-y-1">
                  <span className="text-xs text-stone-600 dark:text-stone-400">
                    ওসিয়ত (সর্বোচ্চ ১/৩)
                  </span>
                  <input
                    type="number"
                    min={0}
                    value={wasiyatStr}
                    onChange={(e) => setWasiyatStr(e.target.value)}
                    className="w-full min-h-[40px] px-3 rounded-xl border border-stone-200 dark:border-emerald-900/70 bg-stone-50 dark:bg-[#0F1815] text-xs font-medium tabular-nums"
                  />
                </label>
              </div>
              {calculation.wasiyatCapped && (
                <p className="text-[11px] text-amber-700 dark:text-amber-300">
                  শরীয়াহ অনুযায়ী ওসিয়ত ঋণ-পরবর্তী সম্পদের সর্বোচ্চ এক-তৃতীয়াংশ পর্যন্ত কার্যকর করা হয়েছে।
                </p>
              )}
            </div>
          </div>

          <div className="space-y-3 pt-4 border-t border-stone-100 dark:border-emerald-950/60">
            <h2 className="text-sm font-bold text-stone-900 dark:text-stone-100">
              মৃত ব্যক্তি ও জীবিত ওয়ারিশগণ
            </h2>

            <div className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-stone-100 dark:bg-[#0F1815]">
              {(
                [
                  {id: 'male' as DeceasedGender, label: 'মৃত ব্যক্তি: পুরুষ'},
                  {id: 'female' as DeceasedGender, label: 'মৃত ব্যক্তি: নারী'},
                ] as const
              ).map((g) => (
                <button
                  key={g.id}
                  type="button"
                  onClick={() => setDeceasedGender(g.id)}
                  className={`min-h-[36px] rounded-lg text-xs font-medium transition-colors ${
                    deceasedGender === g.id
                      ? 'bg-emerald-700 text-white shadow-sm'
                      : 'text-stone-600 dark:text-stone-300'
                  }`}
                >
                  {g.label}
                </button>
              ))}
            </div>

            {/* Spouse, Father, Mother toggles */}
            <div className="space-y-2">
              <div className="flex items-center justify-between p-3 rounded-xl border border-stone-200/80 dark:border-emerald-950/60 bg-stone-50/70 dark:bg-[#0F1815]">
                <label className="flex items-center gap-2 text-xs sm:text-sm font-medium cursor-pointer">
                  <input
                    type="checkbox"
                    checked={hasSpouse}
                    onChange={(e) => setHasSpouse(e.target.checked)}
                    className="w-4 h-4 accent-emerald-700"
                  />
                  <span>{deceasedGender === 'male' ? 'জীবিত স্ত্রী' : 'জীবিত স্বামী'}</span>
                </label>
                {hasSpouse && deceasedGender === 'male' && (
                  <select
                    value={wifeCount}
                    onChange={(e) => setWifeCount(Number(e.target.value))}
                    className="min-h-[32px] px-2 rounded-lg border border-stone-200 dark:border-emerald-900/70 bg-white dark:bg-[#121C19] text-xs"
                  >
                    {[1, 2, 3, 4].map((n) => (
                      <option key={n} value={n}>
                        {toBengaliDigits(n)} জন স্ত্রী
                      </option>
                    ))}
                  </select>
                )}
              </div>

              <div className="grid grid-cols-2 gap-2">
                <label className="flex items-center gap-2 p-3 rounded-xl border border-stone-200/80 dark:border-emerald-950/60 bg-stone-50/70 dark:bg-[#0F1815] text-xs sm:text-sm font-medium cursor-pointer">
                  <input
                    type="checkbox"
                    checked={hasFather}
                    onChange={(e) => setHasFather(e.target.checked)}
                    className="w-4 h-4 accent-emerald-700"
                  />
                  <span>জীবিত পিতা</span>
                </label>
                <label className="flex items-center gap-2 p-3 rounded-xl border border-stone-200/80 dark:border-emerald-950/60 bg-stone-50/70 dark:bg-[#0F1815] text-xs sm:text-sm font-medium cursor-pointer">
                  <input
                    type="checkbox"
                    checked={hasMother}
                    onChange={(e) => setHasMother(e.target.checked)}
                    className="w-4 h-4 accent-emerald-700"
                  />
                  <span>জীবিত মাতা</span>
                </label>
              </div>
            </div>

            {/* Numeric counters for Sons, Daughters, Brothers, Sisters */}
            <div className="grid grid-cols-2 gap-2.5">
              {(
                [
                  {label: 'পুত্র সংখ্যা', value: sons, setter: setSons},
                  {label: 'কন্যা সংখ্যা', value: daughters, setter: setDaughters},
                  {label: 'আপন ভাই', value: brothers, setter: setBrothers},
                  {label: 'আপন বোন', value: sisters, setter: setSisters},
                ] as const
              ).map((item) => (
                <div
                  key={item.label}
                  className="rounded-xl border border-stone-200/80 dark:border-emerald-950/60 bg-stone-50/70 dark:bg-[#0F1815] p-2.5 space-y-1.5"
                >
                  <span className="text-[11px] font-medium text-stone-500 dark:text-stone-400 block">
                    {item.label}
                  </span>
                  <div className="flex items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => item.setter(Math.max(0, item.value - 1))}
                      className="w-8 h-8 rounded-lg border border-stone-200 dark:border-emerald-900 bg-white dark:bg-[#121C19] font-bold text-sm"
                    >
                      −
                    </button>
                    <span className="text-sm font-bold tabular-nums">
                      {toBengaliDigits(item.value)}
                    </span>
                    <button
                      type="button"
                      onClick={() => item.setter(Math.min(20, item.value + 1))}
                      className="w-8 h-8 rounded-lg border border-stone-200 dark:border-emerald-900 bg-white dark:bg-[#121C19] font-bold text-sm"
                    >
                      +
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Right Result Breakdown */}
        <section className="lg:col-span-7 space-y-4">
          <div className="rounded-2xl border border-emerald-200/80 dark:border-emerald-900/70 bg-emerald-50/70 dark:bg-[#0E1A16] p-5 flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-xs font-medium text-emerald-800 dark:text-emerald-300">
                বণ্টনযোগ্য নিট সম্পত্তি (ঋণ ও ওসিয়ত পরবর্তী)
              </p>
              <p className="text-2xl font-bold text-stone-900 dark:text-stone-50 tabular-nums mt-0.5">
                {formatMoneyBn(calculation.netEstate)}
              </p>
            </div>
            {(calculation.wasAwl || calculation.wasRadd) && (
              <span className="text-xs font-medium text-amber-800 dark:text-amber-300">
                {calculation.wasAwl
                  ? 'আওল নীতি (সমানুপাতিক সমন্বয়) প্রয়োগ হয়েছে'
                  : 'রাদ্দ নীতি (অতিরিক্ত অংশ ওয়ারিশদের মাঝে বণ্টিত) প্রয়োগ হয়েছে'}
              </span>
            )}
          </div>

          <div className="rounded-2xl border border-stone-200/90 dark:border-emerald-950/70 bg-white dark:bg-[#121C19] overflow-hidden">
            <div className="px-5 py-3.5 border-b border-stone-100 dark:border-emerald-950/60 flex items-center justify-between">
              <h2 className="text-sm sm:text-base font-bold text-stone-900 dark:text-stone-100">
                ওয়ারিশদের শরয়ি অংশ ও হিসাব
              </h2>
            </div>

            {calculation.shares.length === 0 ? (
              <div className="p-6 text-center text-xs sm:text-sm text-stone-500 dark:text-stone-400">
                কমপক্ষে একজন জীবিত ওয়ারিশ নির্বাচন করুন।
              </div>
            ) : (
              <div className="divide-y divide-stone-100 dark:divide-emerald-950/60">
                {calculation.shares.map((row) => {
                  const pct = (row.totalShareRatio * 100).toFixed(2);
                  const totalAmt = calculation.netEstate * row.totalShareRatio;
                  const perPersonAmt = row.count > 1 ? totalAmt / row.count : totalAmt;
                  return (
                    <div key={row.id} className="p-4 sm:px-5 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                      <div className="space-y-0.5">
                        <p className="text-sm font-bold text-stone-900 dark:text-stone-100">
                          {row.heirBn}
                        </p>
                        <p className="text-xs text-stone-500 dark:text-stone-400">
                          {row.fractionLabel} · {row.ruleBn}
                        </p>
                      </div>
                      <div className="sm:text-right tabular-nums">
                        <p className="text-base font-bold text-emerald-700 dark:text-emerald-400">
                          {formatMoneyBn(totalAmt)}{' '}
                          <span className="text-xs font-medium text-stone-500 dark:text-stone-400">
                            ({toBengaliDigits(pct)}%)
                          </span>
                        </p>
                        {row.count > 1 && (
                          <p className="text-[11px] text-stone-500 dark:text-stone-400">
                            জনপ্রতি: {formatMoneyBn(perPersonAmt)}
                          </p>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {calculation.blocked.length > 0 && (
            <div className="rounded-2xl border border-amber-200/80 dark:border-amber-900/60 bg-amber-50/50 dark:bg-amber-950/20 p-4 space-y-1.5">
              <p className="text-xs font-semibold text-amber-800 dark:text-amber-300 flex items-center gap-1.5">
                <AlertCircle className="w-4 h-4" />
                <span>হাজব (বঞ্চিত হওয়ার বিধান)</span>
              </p>
              {calculation.blocked.map((b) => (
                <p key={b.id} className="text-xs text-stone-700 dark:text-stone-300">
                  <strong>{b.heirBn}:</strong> {b.blockedReason}
                </p>
              ))}
            </div>
          )}

          {calculation.unallocatedRatio > 0.01 && (
            <div className="rounded-xl border border-stone-200 dark:border-emerald-950/60 bg-stone-50 dark:bg-[#0F1815] p-3.5 text-xs text-stone-600 dark:text-stone-300">
              শুধু স্বামী বা স্ত্রী থাকায় অবশিষ্ট {toBengaliDigits((calculation.unallocatedRatio * 100).toFixed(2))}% সম্পদ পরবর্তী রক্তসম্পর্কীয় আত্মীয়দের (যাভিল আরহাম / আসাবাহ) মধ্যে বণ্টিত হবে।
            </div>
          )}

          <div className="rounded-2xl border border-stone-200/80 dark:border-emerald-950/60 bg-white dark:bg-[#121C19] p-4 flex items-start gap-2.5 text-xs text-stone-600 dark:text-stone-300 leading-relaxed">
            <Info className="w-4 h-4 text-emerald-700 dark:text-emerald-400 shrink-0 mt-0.5" />
            <span>
              এই ক্যালকুলেটরটি প্রাথমিক ও সর্বাধিক প্রচলিত ফারায়েজ কাঠামোর ওপর ভিত্তি করে তৈরি। দাদা-দাদী, বৈমাত্রেয় ভাই-বোন বা নাতি-নাতনির জটিল পারিবারিক অবস্থায় চূড়ান্ত বণ্টনের আগে বিজ্ঞ মুফতি বা আলেমের পরামর্শ নেওয়া উত্তম।
            </span>
          </div>
        </section>
      </div>
    </div>
  );
};
