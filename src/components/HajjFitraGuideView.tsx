import React, {useState} from 'react';
import {CalendarDays, Compass, Scale} from 'lucide-react';
import {toBengaliDigits} from '../utils/bengali';

type GuideTab = 'umrah' | 'hajj' | 'fitra_qurbani';

const UMRAH_STEPS: {step: number; title: string; detail: string}[] = [
  {
    step: 1,
    title: 'ইহরাম বাঁধা (মীকাত অতিক্রমের আগে)',
    detail: 'গোসল ও পবিত্রতা অর্জন করে পুরুষরা ২টি সেলাইবিহীন সাদা কাপড় (ইজার ও রিদা) পরবেন; নারীরা সাধারণ শালীন পোশাক পরবেন। মীকাত অতিক্রমের আগে ২ রাকাত নফল পড়ে উমরাহর নিয়ত ও তালবিয়াহ পাঠ শুরু করবেন।',
  },
  {
    step: 2,
    title: 'কাবা শরীফ তাওয়াফ করা (৭ চক্কর)',
    detail: 'মসজিদুল হারামে প্রবেশ করে হাজরে আসওয়াদ বরাবর থেকে কাবাকে বাম পাশে রেখে ৭ চক্কর তাওয়াফ করা। পুরুষদের প্রথম ৩ চক্করে রমল (বীরদর্পে চলা) ও ইজতিবা (ডান কাঁধ খোলা রাখা) সুন্নাত।',
  },
  {
    step: 3,
    title: 'মাকামে ইব্রাহীমের পেছনে ২ রাকাত নামাজ',
    detail: 'তাওয়াফ শেষে মাকামে ইব্রাহীমের পেছনে (বা হারামের যেকোনো স্থানে) ২ রাকাত ওয়াজিবুত তাওয়াফ পড়া এবং যমযমের পানি পান করা।',
  },
  {
    step: 4,
    title: 'সাফা ও মারওয়া সাঈ করা (৭ চক্কর)',
    detail: 'সাফা পাহাড় থেকে শুরু করে মারওয়া পর্যন্ত ১ চক্কর এবং মারওয়া থেকে সাফা পর্যন্ত ২য় চক্কর—এভাবে মারওয়া পাহাড়ে ৭ম চক্কর শেষ করা।',
  },
  {
    step: 5,
    title: 'হলক বা কসর করা (মাথা মুণ্ডন/চুল ছাঁটা)',
    detail: 'পুরুষরা সম্পূর্ণ মাথা মুণ্ডন (হলক—উত্তম) অথবা চারপাশের চুল ছোট করবেন (কসর)। নারীরা চুলের আগা থেকে আঙ্গুলের এক কর পরিমাণ কাটবেন। এর মাধ্যমেই ইহরাম থেকে হালাল হয়ে উমরাহ সম্পন্ন হয়।',
  },
];

const HAJJ_5_DAYS: {day: string; title: string; detail: string}[] = [
  {
    day: '৮ জিলহজ (ইয়াওমুত তারবিয়াহ)',
    title: 'ইহরাম ও মিনায় অবস্থান',
    detail: 'মক্কা থেকে হজের নিয়তে ইহরাম বেঁধে মিনায় যাওয়া এবং যোহর, আসর, মাগরিব, ইশা ও ৯ তারিখের ফজর মিনায় আদায় করা।',
  },
  {
    day: '৯ জিলহজ (ইয়াওমুল আরাফাহ)',
    title: 'আরাফাতের ময়দানে উকূফ (ফরজ) ও মুযদালিফায় রাত্রিযাপন',
    detail: 'ফজরের পর মিনা থেকে আরাফাতে গমন, যোহর-আসর একত্রে পড়া ও সূর্যাস্ত পর্যন্ত জিকির-দোয়ায় মগ্ন থাকা। সূর্যাস্তের পর মুযদালিফায় গিয়ে মাগরিব ও ইশা একত্রে পড়া, রাত্রিযাপন এবং কঙ্কর সংগ্রহ করা।',
  },
  {
    day: '১০ জিলহজ (ইয়াওমুন নাহর / কুরবানির দিন)',
    title: 'বড় জামারায় কঙ্কর নিক্ষেপ, কুরবানি, হলক ও তাওয়াফে যিয়ারত',
    detail: 'ফজরের পর মিনায় ফিরে বড় জামারায় (জামারায়ে আকাবাহ) ৭টি কঙ্কর নিক্ষেপ, তামাত্তু ও কিরান হাজীদের দমে শোকর কুরবানি, মাথা মুণ্ডন/চুল ছাঁটা এবং কাবা শরীফে তাওয়াফে যিয়ারত (ফরজ তাওয়াফ) ও সাঈ করা।',
  },
  {
    day: '১১ ও ১২ জিলহজ (আইয়ামুত তাশরীক)',
    title: 'তিন জামারায় কঙ্কর নিক্ষেপ ও মিনায় অবস্থান',
    detail: 'দুপুর (যাওয়াল) এর পর ধারাবাহিকভাবে ছোট, মধ্যম ও বড় জামারায় ৭টি করে মোট ২১টি কঙ্কর নিক্ষেপ করা। ১২ জিলহজ সূর্যাস্তের আগে মিনা ত্যাগ করা বৈধ; থাকলে ১৩ তারিখেও কঙ্কর মারতে হবে।',
  },
  {
    day: 'মক্কা ত্যাগের পূর্বে',
    title: 'বিদায়ী তাওয়াফ (তাওয়াফে ওয়াদা)',
    detail: 'মীকাতের বাইরের হাজীদের জন্য মক্কা ত্যাগের আগে বিদায়ী তাওয়াফ করা ওয়াজিব। তবে নারীদের ঋতুস্রাব অবস্থায় বিদায়ী তাওয়াফ মাফ।',
  },
];

export const HajjFitraGuideView: React.FC = () => {
  const [tab, setTab] = useState<GuideTab>('umrah');
  const [familyCount, setFamilyCount] = useState('4');
  const [fitraPerPerson, setFitraPerPerson] = useState('115');

  const totalFitra = Math.max(0, (Number(familyCount) || 0) * (Number(fitraPerPerson) || 0));

  const tabs: {id: GuideTab; label: string; icon: React.ReactNode}[] = [
    {id: 'umrah', label: 'উমরাহ গাইড', icon: <Compass className="w-4 h-4" />},
    {id: 'hajj', label: 'হজ গাইড', icon: <CalendarDays className="w-4 h-4" />},
    {id: 'fitra_qurbani', label: 'ফিতরা ও কুরবানি', icon: <Scale className="w-4 h-4" />},
  ];

  return (
    <div className="space-y-6">
      {/* Header & Tabs */}
      <section className="rounded-2xl border border-stone-200/90 dark:border-emerald-950/70 bg-white dark:bg-[#121C19] p-5 sm:p-6 space-y-4">
        <div>
          <p className="text-xs font-medium text-emerald-700 dark:text-emerald-400">
            হারামাইন ও বাৎসরিক ফরজ-ওয়াজিব আমল
          </p>
          <h1 className="text-xl sm:text-2xl font-bold text-stone-900 dark:text-stone-50 mt-0.5">
            হজ, উমরাহ, ফিতরা ও কুরবানি গাইড
          </h1>
        </div>

        <div className="grid grid-cols-3 gap-2">
          {tabs.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`min-h-[44px] flex items-center justify-center gap-2 px-3 py-2 rounded-xl border text-xs sm:text-sm font-medium transition-colors ${
                tab === t.id
                  ? 'bg-emerald-700 border-emerald-700 text-white'
                  : 'bg-stone-50 dark:bg-[#0F1815] border-stone-200 dark:border-emerald-900/70 text-stone-700 dark:text-stone-200'
              }`}
            >
              {t.icon}
              <span className="truncate">{t.label}</span>
            </button>
          ))}
        </div>
      </section>

      {tab === 'umrah' && (
        <div className="space-y-5">
          {/* Talbiyah Card */}
          <section className="rounded-2xl border border-emerald-200/80 dark:border-emerald-900/70 bg-emerald-50/70 dark:bg-[#0E1A16] p-5 space-y-2.5">
            <p className="text-xs font-semibold text-emerald-800 dark:text-emerald-300">
              তালবিয়াহ (ইহরামের পর বেশি বেশি পাঠ্য)
            </p>
            <p className="font-arabic text-xl sm:text-2xl text-right text-emerald-950 dark:text-emerald-100 leading-loose">
              لَبَّيْكَ اللَّهُمَّ لَبَّيْكَ، لَبَّيْكَ لَا شَرِيكَ لَكَ لَبَّيْكَ، إِنَّ الْحَمْدَ وَالنِّعْمَةَ لَكَ وَالْمُلْكَ، لَا شَرِيكَ لَكَ
            </p>
            <p className="text-xs sm:text-sm text-stone-700 dark:text-stone-300 leading-relaxed">
              উচ্চারণ: লাব্বাইক আল্লাহুম্মা লাব্বাইক, লাব্বাইকা লা শারীকা লাকা লাব্বাইক, ইন্নাল হামদা ওয়ান-নি’মাতা লাকা ওয়াল মুলক, লা শারীকা লাক।
            </p>
          </section>

          <section className="rounded-2xl border border-stone-200/90 dark:border-emerald-950/70 bg-white dark:bg-[#121C19] p-5 space-y-3">
            <h2 className="text-base font-bold text-stone-900 dark:text-stone-100">
              উমরাহ আদায়ের ধারাবাহিক {toBengaliDigits(UMRAH_STEPS.length)}টি ধাপ
            </h2>
            {UMRAH_STEPS.map((s) => (
              <div
                key={s.step}
                className="rounded-xl bg-stone-50 dark:bg-[#0F1815] border border-stone-200/70 dark:border-emerald-950/60 p-4 space-y-1"
              >
                <p className="text-sm font-bold text-emerald-800 dark:text-emerald-300">
                  {toBengaliDigits(s.step)}. {s.title}
                </p>
                <p className="text-xs sm:text-sm text-stone-600 dark:text-stone-300 leading-relaxed">
                  {s.detail}
                </p>
              </div>
            ))}
          </section>
        </div>
      )}

      {tab === 'hajj' && (
        <div className="space-y-5">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            <section className="rounded-2xl border border-stone-200/90 dark:border-emerald-950/70 bg-white dark:bg-[#121C19] p-5 space-y-2.5">
              <h2 className="text-base font-bold text-stone-900 dark:text-stone-100">
                হজের ৩টি ফরজ
              </h2>
              <ol className="text-xs sm:text-sm text-stone-700 dark:text-stone-300 space-y-1.5 list-decimal pl-4 leading-relaxed">
                <li>ইহরাম বাঁধা (হজের নিয়তসহ)।</li>
                <li>৯ জিলহজ আরাফাতের ময়দানে অবস্থান করা (উকূফে আরাফাহ)।</li>
                <li>তাওয়াফে যিয়ারত (১০–১২ জিলহজের মধ্যে কাবা তাওয়াফ)।</li>
              </ol>
            </section>

            <section className="rounded-2xl border border-stone-200/90 dark:border-emerald-950/70 bg-white dark:bg-[#121C19] p-5 space-y-2.5">
              <h2 className="text-base font-bold text-stone-900 dark:text-stone-100">
                হজের প্রধান ওয়াজিবসমূহ
              </h2>
              <ul className="text-xs sm:text-sm text-stone-700 dark:text-stone-300 space-y-1.5 list-disc pl-4 leading-relaxed">
                <li>মুযদালিফায় অবস্থান করা।</li>
                <li>সাফা ও মারওয়ার মাঝে ৭ চক্কর সাঈ করা।</li>
                <li>১০, ১১ ও ১২ জিলহজ জামারায় কঙ্কর নিক্ষেপ করা।</li>
                <li>হলক (মাথা মুণ্ডন) বা কসর করা।</li>
                <li>তামাত্তু ও কিরান হাজীদের দমে শোকর (কুরবানি) দেওয়া ও বিদায়ী তাওয়াফ করা।</li>
              </ul>
            </section>
          </div>

          <section className="rounded-2xl border border-stone-200/90 dark:border-emerald-950/70 bg-white dark:bg-[#121C19] p-5 space-y-3">
            <h2 className="text-base font-bold text-stone-900 dark:text-stone-100">
              হজের ৫ দিনের আমলসূচি (৮–১২ জিলহজ)
            </h2>
            {HAJJ_5_DAYS.map((d) => (
              <div
                key={d.day}
                className="rounded-xl bg-stone-50 dark:bg-[#0F1815] border border-stone-200/70 dark:border-emerald-950/60 p-4 space-y-1"
              >
                <p className="text-xs font-semibold text-amber-700 dark:text-amber-300">{d.day}</p>
                <h3 className="text-sm font-bold text-stone-900 dark:text-stone-100">{d.title}</h3>
                <p className="text-xs sm:text-sm text-stone-600 dark:text-stone-300 leading-relaxed">
                  {d.detail}
                </p>
              </div>
            ))}
          </section>
        </div>
      )}

      {tab === 'fitra_qurbani' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 items-start">
          {/* Sadaqatul Fitr Rules + Quick Calculator */}
          <section className="rounded-2xl border border-stone-200/90 dark:border-emerald-950/70 bg-white dark:bg-[#121C19] p-5 space-y-4">
            <h2 className="text-base font-bold text-stone-900 dark:text-stone-100">
              সদকাতুল ফিতর (ফিতরা) এর মাসআলা ও হিসাব
            </h2>
            <ul className="text-xs sm:text-sm text-stone-700 dark:text-stone-300 space-y-1.5 list-disc pl-4 leading-relaxed">
              <li>ঈদুল ফিতরের দিন সুবহে সাদিকের সময় প্রয়োজনের অতিরিক্ত নিসাব পরিমাণ সম্পদ (সাড়ে ৫২ তোলা রূপার সমমূল্য) থাকলে ফিতরা ওয়াজিব হয়।</li>
              <li>পরিবারের কর্তা নিজের এবং অধীনস্থ নাবালেগ সন্তানদের পক্ষ থেকে ফিতরা আদায় করবেন।</li>
              <li>গমের হিসাবে অর্ধ সা’ (প্রায় ১ কেজি ৬৫০ গ্রাম) অথবা খেজুর, যব, পনির ও কিসমিসের হিসাবে ১ সা’ (প্রায় ৩ কেজি ৩০০ গ্রাম) বা এর বাজারমূল্য আদায় করতে হয়।</li>
              <li>ঈদের নামাজে যাওয়ার আগেই ফিতরা আদায় করা সর্বোত্তম।</li>
            </ul>

            <div className="rounded-xl bg-stone-50 dark:bg-[#0F1815] border border-stone-200/70 dark:border-emerald-950/60 p-4 space-y-3">
              <p className="text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                সহজ ফিতরা হিসাব ক্যালকুলেটর
              </p>
              <div className="grid grid-cols-2 gap-3">
                <label className="space-y-1">
                  <span className="text-xs text-stone-600 dark:text-stone-400 block">
                    পরিবারের সদস্য
                  </span>
                  <input
                    type="number"
                    min={1}
                    max={50}
                    value={familyCount}
                    onChange={(e) => setFamilyCount(e.target.value)}
                    className="w-full min-h-[40px] px-3 rounded-xl border border-stone-200 dark:border-emerald-900/70 bg-white dark:bg-[#121C19] text-sm text-stone-900 dark:text-stone-100 tabular-nums"
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-xs text-stone-600 dark:text-stone-400 block">
                    জনপ্রতি ফিতরা (৳)
                  </span>
                  <input
                    type="number"
                    min={0}
                    value={fitraPerPerson}
                    onChange={(e) => setFitraPerPerson(e.target.value)}
                    className="w-full min-h-[40px] px-3 rounded-xl border border-stone-200 dark:border-emerald-900/70 bg-white dark:bg-[#121C19] text-sm text-stone-900 dark:text-stone-100 tabular-nums"
                  />
                </label>
              </div>
              <div className="flex items-center justify-between pt-1 border-t border-stone-200/70 dark:border-emerald-950/60">
                <span className="text-xs text-stone-600 dark:text-stone-300">মোট প্রদেয় ফিতরা</span>
                <span className="text-lg font-bold text-emerald-700 dark:text-emerald-400 tabular-nums">
                  ৳ {toBengaliDigits(totalFitra.toLocaleString('en-US'))}
                </span>
              </div>
            </div>
          </section>

          {/* Qurbani Rules */}
          <section className="rounded-2xl border border-stone-200/90 dark:border-emerald-950/70 bg-white dark:bg-[#121C19] p-5 space-y-4">
            <h2 className="text-base font-bold text-stone-900 dark:text-stone-100">
              কুরবানির গুরুত্বপূর্ণ মাসআলা ও শর্ত
            </h2>
            <ul className="text-xs sm:text-sm text-stone-700 dark:text-stone-300 space-y-2 list-disc pl-4 leading-relaxed">
              <li><span className="font-semibold text-stone-900 dark:text-stone-100">কাদের ওপর ওয়াজিব:</span> ১০ জিলহজ ফজর থেকে ১২ জিলহজ সূর্যাস্তের মধ্যে প্রাপ্তবয়স্ক, সুস্থমস্তিষ্ক ও মুকিম মুসলিমের কাছে প্রয়োজনের অতিরিক্ত নিসাব পরিমাণ সম্পদ থাকলে কুরবানি ওয়াজিব।</li>
              <li><span className="font-semibold text-stone-900 dark:text-stone-100">কুরবানির সময়:</span> ১০ জিলহজ ঈদের নামাজের পর থেকে ১২ জিলহজ সূর্যাস্ত পর্যন্ত।</li>
              <li><span className="font-semibold text-stone-900 dark:text-stone-100">পশুর বয়সসীমা:</span> ছাগল, ভেড়া ও দুম্বা কমপক্ষে ১ বছর; গরু ও মহিষ কমপক্ষে ২ বছর; উট কমপক্ষে ৫ বছর পূর্ণ হতে হবে।</li>
              <li><span className="font-semibold text-stone-900 dark:text-stone-100">ভাগে কুরবানি:</span> ছাগল/ভেড়া ১ জনের নামে; গরু, মহিষ ও উটে সর্বোচ্চ ৭ জন পর্যন্ত শরীক হতে পারবেন (প্রত্যেকের নিয়ত আল্লাহর সন্তুষ্টি হতে হবে)।</li>
              <li><span className="font-semibold text-stone-900 dark:text-stone-100">গোশত বণ্টন:</span> ৩ ভাগ করা মুস্তাহাব—নিজের পরিবার, আত্মীয়-স্বজন ও দরিদ্র-মিসকিনদের জন্য। কসাইকে পারিশ্রমিক হিসেবে গোশত দেওয়া জায়েজ নয়।</li>
            </ul>
          </section>
        </div>
      )}
    </div>
  );
};
