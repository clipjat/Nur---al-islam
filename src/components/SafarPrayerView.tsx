import React, {useMemo, useState} from 'react';
import {
  Accessibility,
  AlertCircle,
  CheckCircle2,
  Compass,
  Luggage,
  Plane,
  RefreshCw,
} from 'lucide-react';
import {MazhabType} from '../types/islamic';
import {toBengaliDigits} from '../utils/bengali';
import {IslamicCornerFiligree} from './IslamicCornerFiligree';

interface SafarPrayerViewProps {
  initialMazhab?: MazhabType;
}

const HANAFI_QASR_THRESHOLD_KM = 77.25; // ~48 shar'i miles

export const SafarPrayerView: React.FC<SafarPrayerViewProps> = ({
  initialMazhab = 'hanafi',
}) => {
  const [subTab, setSubTab] = useState<'safar' | 'sick'>('safar');
  const [mazhab, setMazhab] = useState<MazhabType>(initialMazhab);
  const [unit, setUnit] = useState<'km' | 'miles'>('km');
  const [distanceInput, setDistanceInput] = useState<number>(120);
  const [stayDays, setStayDays] = useState<number>(3);

  const distanceKm = useMemo(
    () => (unit === 'km' ? distanceInput : distanceInput * 1.60934),
    [distanceInput, unit]
  );

  const distanceMiles = useMemo(
    () => (unit === 'miles' ? distanceInput : distanceInput / 1.60934),
    [distanceInput, unit]
  );

  const stayThresholdDays = mazhab === 'hanafi' ? 15 : 4;
  const meetsDistance = distanceKm >= HANAFI_QASR_THRESHOLD_KM;
  const meetsStayLimit = stayDays < stayThresholdDays;
  const isMusafir = meetsDistance && meetsStayLimit;

  const qasrRulingReason = useMemo(() => {
    if (!meetsDistance) {
      return `আপনার যাত্রার দূরত্ব ${toBengaliDigits(
        distanceKm.toFixed(1)
      )} কি.মি., যা শরঈ সফরের ন্যূনতম দূরত্ব (${toBengaliDigits(77.25)} কি.মি. বা ৪৮ মাইল)-এর কম। তাই আপনি মুকিম থাকবেন এবং পূর্ণ নামাজ আদায় করবেন।`;
    }
    if (!meetsStayLimit) {
      return mazhab === 'hanafi'
        ? `দূরত্ব ${toBengaliDigits(distanceKm.toFixed(1))} কি.মি. হলেও গন্তব্যে ১৫ দিন বা তার বেশি অবস্থানের নিয়ত করলে আপনি মুকিম হিসেবে গণ্য হবেন। তাই পূর্ণ নামাজ পড়তে হবে।`
        : `শাফেয়ী মাজহাব অনুযায়ী যাতায়াতের দিন বাদে ৪ দিন বা তার বেশি অবস্থানের নিয়ত থাকলে মুকিম হিসেবে পূর্ণ নামাজ পড়তে হবে।`;
    }
    return mazhab === 'hanafi'
      ? `আপনার সফর ৭৭.২৫ কি.মি.-এর বেশি এবং গন্তব্যে ১৫ দিনের কম থাকার নিয়ত রয়েছে। তাই গন্তব্যের উদ্দেশ্যে নিজের শহরের সীমানা অতিক্রম করার পর থেকেই কসর (৪ রাকাত ফরজ → ২ রাকাত) পড়া ওয়াজিব।`
      : `শাফেয়ী মাজহাব অনুযায়ী ৮০.৬ কি.মি. (~৪৮ মাইল) ও ৪ দিনের কম অবস্থানে কসর পড়া সুন্নাহ/উত্তম এবং প্রয়োজনে দুই ওয়াক্ত নামাজ জমা (একত্রে) করা বৈধ।`;
  }, [distanceKm, mazhab, meetsDistance, meetsStayLimit]);

  const prayerBreakdown = [
    {
      nameBn: 'ফজর',
      muqimRakat: '২ রাকাত ফরজ',
      musafirRakat: '২ রাকাত ফরজ (অপরিবর্তিত)',
      sunnahNote: 'ফজরের ২ রাকাত সুন্নাহ সফরেও গুরুত্ব সহকারে পড়া উত্তম।',
    },
    {
      nameBn: 'যোহর',
      muqimRakat: '৪ রাকাত ফরজ',
      musafirRakat: isMusafir ? '২ রাকাত ফরজ (কসর)' : '৪ রাকাত ফরজ',
      sunnahNote: isMusafir
        ? 'চলমান পথে সুন্নাহ ছাড়া যাবে; নিরাপদ ও স্থির অবস্থায় পড়া ভালো।'
        : 'সাধারণ নিয়ম অনুযায়ী সুন্নাহ পড়বেন।',
    },
    {
      nameBn: 'আসর',
      muqimRakat: '৪ রাকাত ফরজ',
      musafirRakat: isMusafir ? '২ রাকাত ফরজ (কসর)' : '৪ রাকাত ফরজ',
      sunnahNote: 'কসর অবস্থায় ২ রাকাত ফরজ আদায় করবেন।',
    },
    {
      nameBn: 'মাগরিব',
      muqimRakat: '৩ রাকাত ফরজ',
      musafirRakat: '৩ রাকাত ফরজ (কসর হয় না)',
      sunnahNote: 'মাগরিবের ৩ রাকাত সর্বাবস্থায় পূর্ণই পড়তে হয়।',
    },
    {
      nameBn: 'ইশা ও বিতর',
      muqimRakat: '৪ ফরজ + ৩ বিতর',
      musafirRakat: isMusafir ? '২ ফরজ (কসর) + ৩ বিতর' : '৪ ফরজ + ৩ বিতর',
      sunnahNote: isMusafir
        ? 'ইশার ৪ রাকাত ফরজ কসর করে ২ রাকাত; তবে হানাফি মতে ৩ রাকাত বিতর পূর্ণ পড়তে হয়।'
        : 'সাধারণ নিয়ম অনুযায়ী পড়বেন।',
    },
  ];

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="relative overflow-hidden rounded-2xl border border-stone-200/80 dark:border-emerald-950/70 bg-gradient-to-br from-white via-white to-sky-50/70 dark:from-[#121C19] dark:via-[#121C19] dark:to-emerald-950/35 p-5 sm:p-6 space-y-4">
        <IslamicCornerFiligree tone="emerald" />
        <div className="relative z-10 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <h1 className="text-xl sm:text-2xl font-bold text-stone-900 dark:text-stone-100">
              সফর (কসর-জমা) ও অসুস্থ অবস্থায় নামাজ
            </h1>
            <p className="text-xs sm:text-sm text-stone-600 dark:text-stone-300">
              ভ্রমণ দূরত্ব ও অবস্থান অনুযায়ী কসরের সঠিক হিসাব এবং চেয়ারে/শুয়ে নামাজের প্রামাণিক গাইড
            </p>
          </div>

          <div
            role="tablist"
            aria-label="সফর ও অসুস্থের নামাজ মোড"
            className="inline-flex rounded-xl bg-stone-100 dark:bg-[#0F1815] p-1 border border-stone-200/80 dark:border-emerald-900/70 shrink-0"
          >
            <button
              type="button"
              role="tab"
              aria-selected={subTab === 'safar'}
              onClick={() => setSubTab('safar')}
              className={`min-h-[40px] inline-flex items-center gap-2 px-3.5 rounded-lg text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap ${
                subTab === 'safar'
                  ? 'bg-emerald-700 text-white shadow-sm'
                  : 'text-stone-700 dark:text-stone-300'
              }`}
            >
              <Luggage className="w-4 h-4" />
              <span>সফর ও কসর</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={subTab === 'sick'}
              onClick={() => setSubTab('sick')}
              className={`min-h-[40px] inline-flex items-center gap-2 px-3.5 rounded-lg text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap ${
                subTab === 'sick'
                  ? 'bg-emerald-700 text-white shadow-sm'
                  : 'text-stone-700 dark:text-stone-300'
              }`}
            >
              <Accessibility className="w-4 h-4" />
              <span>অসুস্থ অবস্থায় নামাজ</span>
            </button>
          </div>
        </div>
      </div>

      {subTab === 'safar' ? (
        <div className="space-y-6">
          {/* Interactive Calculator + Live Verdict */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <div className="lg:col-span-6 rounded-2xl border border-stone-200/90 dark:border-emerald-950/70 bg-white dark:bg-[#121C19] p-5 space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-base font-bold text-stone-900 dark:text-stone-100">
                  আপনার সফরের তথ্য দিন
                </h2>

                <div className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-stone-100 dark:bg-[#0F1815]">
                  <button
                    type="button"
                    onClick={() => setMazhab('hanafi')}
                    className={`min-h-[34px] px-3 rounded-lg text-xs font-semibold ${
                      mazhab === 'hanafi'
                        ? 'bg-white dark:bg-emerald-700 text-stone-900 dark:text-white shadow-sm'
                        : 'text-stone-600 dark:text-stone-400'
                    }`}
                  >
                    হানাফি
                  </button>
                  <button
                    type="button"
                    onClick={() => setMazhab('shafi')}
                    className={`min-h-[34px] px-3 rounded-lg text-xs font-semibold ${
                      mazhab === 'shafi'
                        ? 'bg-white dark:bg-emerald-700 text-stone-900 dark:text-white shadow-sm'
                        : 'text-stone-600 dark:text-stone-400'
                    }`}
                  >
                    শাফেয়ী / জুমহুর
                  </button>
                </div>
              </div>

              {/* Distance Input */}
              <div className="space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <label className="text-xs font-semibold text-stone-700 dark:text-stone-300">
                    একমুখী যাত্রার দূরত্ব
                  </label>
                  <div className="inline-flex rounded-lg border border-stone-200 dark:border-emerald-900/70 overflow-hidden text-[11px]">
                    <button
                      type="button"
                      onClick={() => {
                        if (unit !== 'km') {
                          setDistanceInput(Math.round(distanceInput * 1.60934));
                          setUnit('km');
                        }
                      }}
                      className={`px-2.5 py-1 font-semibold ${
                        unit === 'km'
                          ? 'bg-emerald-700 text-white'
                          : 'bg-stone-50 dark:bg-[#0F1815] text-stone-600 dark:text-stone-300'
                      }`}
                    >
                      কি.মি.
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        if (unit !== 'miles') {
                          setDistanceInput(Math.round(distanceInput / 1.60934));
                          setUnit('miles');
                        }
                      }}
                      className={`px-2.5 py-1 font-semibold ${
                        unit === 'miles'
                          ? 'bg-emerald-700 text-white'
                          : 'bg-stone-50 dark:bg-[#0F1815] text-stone-600 dark:text-stone-300'
                      }`}
                    >
                      মাইল
                    </button>
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  <input
                    type="number"
                    min={0}
                    max={20000}
                    value={distanceInput}
                    onChange={(e) => setDistanceInput(Math.max(0, Number(e.target.value) || 0))}
                    className="w-28 min-h-[42px] px-3 rounded-xl border border-stone-200 dark:border-emerald-900/70 bg-stone-50 dark:bg-[#0F1815] text-sm font-bold tabular-nums text-stone-900 dark:text-stone-100"
                  />
                  <input
                    type="range"
                    min={0}
                    max={unit === 'km' ? 500 : 310}
                    value={Math.min(unit === 'km' ? 500 : 310, distanceInput)}
                    onChange={(e) => setDistanceInput(Number(e.target.value))}
                    aria-label="দূরত্ব স্লাইডার"
                    className="flex-1 accent-emerald-700 cursor-pointer"
                  />
                </div>

                <div className="flex flex-wrap gap-1.5">
                  {[50, 80, 150, 300].map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => {
                        setUnit('km');
                        setDistanceInput(preset);
                      }}
                      className="min-h-[30px] px-2.5 rounded-lg border border-stone-200 dark:border-emerald-900/70 bg-stone-50 dark:bg-[#0F1815] text-[11px] font-medium text-stone-700 dark:text-stone-300 hover:bg-emerald-50 dark:hover:bg-emerald-950/40 tabular-nums"
                    >
                      {toBengaliDigits(preset)} কি.মি.
                    </button>
                  ))}
                </div>

                <p className="text-[11px] text-stone-500 dark:text-stone-400 tabular-nums">
                  রূপান্তরিত দূরত্ব: {toBengaliDigits(distanceKm.toFixed(1))} কি.মি. (
                  {toBengaliDigits(distanceMiles.toFixed(1))} মাইল) · কসরের সীমা: ≥{' '}
                  {toBengaliDigits(77.25)} কি.মি.
                </p>
              </div>

              {/* Stay Duration Input */}
              <div className="space-y-2">
                <label className="block text-xs font-semibold text-stone-700 dark:text-stone-300">
                  গন্তব্যে অবস্থানের নিয়ত (দিন)
                </label>
                <div className="flex items-center gap-3">
                  <input
                    type="number"
                    min={1}
                    max={365}
                    value={stayDays}
                    onChange={(e) => setStayDays(Math.max(1, Number(e.target.value) || 1))}
                    className="w-28 min-h-[42px] px-3 rounded-xl border border-stone-200 dark:border-emerald-900/70 bg-stone-50 dark:bg-[#0F1815] text-sm font-bold tabular-nums text-stone-900 dark:text-stone-100"
                  />
                  <div className="flex flex-wrap gap-1.5">
                    {[1, 3, 7, 15].map((d) => (
                      <button
                        key={d}
                        type="button"
                        onClick={() => setStayDays(d)}
                        className={`min-h-[34px] px-2.5 rounded-lg border text-xs font-medium tabular-nums ${
                          stayDays === d
                            ? 'bg-emerald-700 border-emerald-700 text-white'
                            : 'bg-stone-50 dark:bg-[#0F1815] border-stone-200 dark:border-emerald-900/70 text-stone-700 dark:text-stone-300'
                        }`}
                      >
                        {toBengaliDigits(d)} দিন
                      </button>
                    ))}
                  </div>
                </div>
                <p className="text-[11px] text-stone-500 dark:text-stone-400 tabular-nums">
                  {mazhab === 'hanafi'
                    ? 'হানাফি মতে: গন্তব্যে ১৫ দিনের কম অবস্থানের নিয়ত থাকলে মুসাফির গণ্য হবেন।'
                    : 'শাফেয়ী মতে: যাতায়াতের দিন বাদে ৪ দিনের কম অবস্থানের নিয়ত থাকলে মুসাফির।'}
                </p>
              </div>
            </div>

            {/* Live Verdict + Rak'at Breakdown */}
            <div className="lg:col-span-6 space-y-4">
              <div
                className={`rounded-2xl border p-5 space-y-2.5 ${
                  isMusafir
                    ? 'border-emerald-400 dark:border-emerald-700 bg-emerald-50/80 dark:bg-emerald-950/35'
                    : 'border-amber-300/80 dark:border-amber-800/70 bg-amber-50/70 dark:bg-amber-950/20'
                }`}
              >
                <div className="flex items-start gap-3">
                  <span
                    className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                      isMusafir ? 'bg-emerald-700 text-white' : 'bg-amber-700 text-white'
                    }`}
                  >
                    {isMusafir ? (
                      <CheckCircle2 className="w-5 h-5" />
                    ) : (
                      <AlertCircle className="w-5 h-5" />
                    )}
                  </span>
                  <div className="space-y-1">
                    <p className="text-xs font-semibold text-stone-600 dark:text-stone-300">
                      শরঈ ফলাফল ({mazhab === 'hanafi' ? 'হানাফি ফিকহ' : 'শাফেয়ী ফিকহ'})
                    </p>
                    <h2 className="text-lg sm:text-xl font-bold text-stone-900 dark:text-stone-50">
                      {isMusafir
                        ? 'আপনি মুসাফির — কসর নামাজ আদায় করবেন'
                        : 'আপনি মুকিম — পূর্ণ নামাজ আদায় করবেন'}
                    </h2>
                    <p className="text-xs sm:text-sm text-stone-700 dark:text-stone-300 leading-relaxed">
                      {qasrRulingReason}
                    </p>
                  </div>
                </div>
              </div>

              <div className="rounded-2xl border border-stone-200/90 dark:border-emerald-950/70 bg-white dark:bg-[#121C19] p-5 space-y-3">
                <h3 className="text-sm font-bold text-stone-900 dark:text-stone-100">
                  ওয়াক্ত অনুযায়ী রাকাত বিন্যাস
                </h3>
                <div className="divide-y divide-stone-100 dark:divide-emerald-950/60">
                  {prayerBreakdown.map((row) => (
                    <div key={row.nameBn} className="py-2.5 first:pt-1 last:pb-1 space-y-0.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-sm font-bold text-stone-900 dark:text-stone-100">
                          {row.nameBn}
                        </span>
                        <span
                          className={`text-xs sm:text-sm font-bold tabular-nums ${
                            isMusafir && row.musafirRakat.includes('কসর')
                              ? 'text-emerald-700 dark:text-emerald-400'
                              : 'text-stone-700 dark:text-stone-200'
                          }`}
                        >
                          {row.musafirRakat}
                        </span>
                      </div>
                      <p className="text-[11px] text-stone-500 dark:text-stone-400">
                        {row.sunnahNote}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Jama & Traveler Practical Rules */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="rounded-2xl border border-stone-200/80 dark:border-emerald-950/70 bg-white dark:bg-[#121C19] p-5 space-y-2">
              <div className="flex items-center gap-2 text-emerald-700 dark:text-emerald-400 font-bold text-sm">
                <RefreshCw className="w-4 h-4" />
                <span>দুই নামাজ একত্রে (জমা) করার নিয়ম</span>
              </div>
              <p className="text-xs text-stone-600 dark:text-stone-300 leading-relaxed">
                <strong>জমা হাকীকী বা সুরী (হানাফি ও সর্বসম্মত):</strong> যোহরের শেষ সময়ে যোহর পড়ে কিছুক্ষণ অপেক্ষা করে আসরের ওয়াক্ত শুরু হলেই আসর পড়া (একইভাবে মাগরিব ও ইশা)।
              </p>
              <p className="text-xs text-stone-600 dark:text-stone-300 leading-relaxed">
                <strong>জমা তাকদীম/তা'খীর (শাফেয়ী/হাম্বলি):</strong> সফর বা অতি জরুরি অবস্থায় যোহরের সময়ে আসর (তাকদীম) অথবা আসরের সময়ে যোহর (তা'খীর) একসাথে পড়া বৈধ।
              </p>
            </div>

            <div className="rounded-2xl border border-stone-200/80 dark:border-emerald-950/70 bg-white dark:bg-[#121C19] p-5 space-y-2">
              <div className="flex items-center gap-2 text-amber-700 dark:text-amber-400 font-bold text-sm">
                <Plane className="w-4 h-4" />
                <span>বাস, ট্রেন ও বিমানে নামাজ</span>
              </div>
              <p className="text-xs text-stone-600 dark:text-stone-300 leading-relaxed">
                সম্ভব হলে গাড়ি থামিয়ে বা ট্রেন/বিমানের নির্দিষ্ট স্থানে দাঁড়িয়ে কেবলামুখী হয়ে ফরজ আদায় করবেন। যানবাহন থেকে নামা অসম্ভব হলে এবং ওয়াক্ত চলে যাওয়ার আশঙ্কা থাকলে সিটে বসে কেবলামুখী হয়ে (অথবা সম্ভব না হলে যেদিকে সম্ভব) ইশারায় ফরজ পড়ে নেবেন (ওয়াজিব হলে পরে সতর্কতামূলক পুনরায় পড়া উত্তম)। নফল নামাজ চলন্ত বাহনে বসে ইশারায় পড়া সর্বসম্মতভাবে বৈধ।
              </p>
            </div>

            <div className="rounded-2xl border border-stone-200/80 dark:border-emerald-950/70 bg-white dark:bg-[#121C19] p-5 space-y-2">
              <div className="flex items-center gap-2 text-sky-700 dark:text-sky-400 font-bold text-sm">
                <Compass className="w-4 h-4" />
                <span>মুকিম ইমাম ও মুসাফির মুক্তাদি</span>
              </div>
              <p className="text-xs text-stone-600 dark:text-stone-300 leading-relaxed">
                মুসাফির ব্যক্তি যদি স্থানীয় মুকিম ইমামের পেছনে জামাতে শরিক হন, তবে তাকেও ইমামের অনুসরণে পূর্ণ ৪ রাকাতই পড়তে হবে। আর যদি মুসাফির ব্যক্তি ইমামতি করেন, তবে তিনি ২ রাকাত শেষে সালাম ফেরাবেন এবং স্থানীয় মুকিম মুক্তাদিরা দাঁড়িয়ে বাকি ২ রাকাত একা পূর্ণ করবেন।
              </p>
            </div>
          </div>
        </div>
      ) : (
        /* SICK / CHAIR / LYING PRAYER GUIDE */
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {[
            {
              step: '১',
              title: 'দাঁড়াতে অক্ষম হলে — বসে নামাজ',
              rule: 'ইমরান ইবনে হুসাইন (রা.)-কে রাসূল (সা.) বলেন: “দাঁড়িয়ে নামাজ পড়ো; না পারলে বসে পড়ো; আর তাও না পারলে কাত হয়ে শুয়ে পড়ো।” (সহীহ বুখারী)',
              detail:
                'কেউ দাঁড়িয়ে রুকু-সিজদা করতে না পারলে বা দাঁড়ালে রোগ বেড়ে যাওয়ার প্রবল আশঙ্কা থাকলে মেঝেতে বসে স্বাভাবিক রুকু ও সিজদা করবেন।',
            },
            {
              step: '২',
              title: 'মাটিতে সিজদা করতে না পারলে — চেয়ার ও ইশারায় নামাজ',
              rule: 'ইশারার ক্ষেত্রে সিজদার ঝুঁকি রুকুর চেয়ে বেশি নিচু হওয়া জরুরি।',
              detail:
                'দাঁড়াতে সক্ষম হলেও মাটিতে সিজদা করতে না পারলে চেয়ারে বসে পড়বেন (অথবা দাঁড়িয়ে কিরাত পড়ে রুকু-সিজদার সময় চেয়ারে বসে ইশারা করবেন)। সামনে টেবিল বা বালিশ উঁচু করে সিজদা করা আবশ্যক নয়; মাথা ঝুঁকিয়ে ইশারাই যথেষ্ট।',
            },
            {
              step: '৩',
              title: 'বসতেও সম্পূর্ণ অক্ষম হলে — শুয়ে ইশারায় নামাজ',
              rule: 'মুখ বা বুক কেবলার দিকে রেখে চিৎ হয়ে (পা কেবলার দিকে, মাথায় সামান্য বালিশ দিয়ে উঁচু করে) বা ডান কাতে শুয়ে নামাজ আদায় করবেন।',
              detail:
                'শুয়ে নামাজের সময় মাথার ইশারায় রুকু (কম ঝুঁকিয়ে) ও সিজদা (বেশি ঝুঁকিয়ে) আদায় করবেন। মাথা নাড়াতেও অক্ষম হলে চোখ বা অন্তরের নিয়তে নামাজ চলবে—হুঁশ থাকা পর্যন্ত নামাজ মাফ নয়।',
            },
            {
              step: '৪',
              title: 'অসুস্থ অবস্থায় ওযু ও তায়াম্মুমের সহজ বিধান',
              rule: 'পানি ব্যবহারে অসুখ বাড়ার ভয় থাকলে তায়াম্মুম জায়েজ।',
              detail:
                'পানি ব্যবহার করলে ক্ষতির আশঙ্কা থাকলে পবিত্র মাটি বা মাটি-জাতীয় বস্তুতে (যেমন ধুলাবালিযুক্ত দেয়াল/ইট) দুই হাত স্পর্শ করে মুখ ও কনুই পর্যন্ত হাত মাসেহ করে তায়াম্মুম করবেন। ব্যান্ডেজ বা প্লাস্টারের ওপর ভেজা হাত দিয়ে মাসেহ করলেই চলবে।',
            },
          ].map((card) => (
            <div
              key={card.step}
              className="rounded-2xl border border-stone-200/80 dark:border-emerald-950/70 bg-white dark:bg-[#121C19] p-5 space-y-2.5"
            >
              <div className="flex items-center gap-2.5">
                <span className="w-7 h-7 rounded-lg bg-emerald-700 text-white text-xs font-bold flex items-center justify-center shrink-0 tabular-nums">
                  {card.step}
                </span>
                <h2 className="text-base font-bold text-stone-900 dark:text-stone-100">
                  {card.title}
                </h2>
              </div>
              <p className="text-xs font-semibold text-emerald-800 dark:text-emerald-300 bg-emerald-50/70 dark:bg-emerald-950/40 rounded-xl px-3 py-2">
                {card.rule}
              </p>
              <p className="text-xs sm:text-sm text-stone-600 dark:text-stone-300 leading-relaxed">
                {card.detail}
              </p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
