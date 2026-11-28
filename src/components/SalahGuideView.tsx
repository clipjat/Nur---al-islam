import React, {useState} from 'react';
import {BookOpenCheck, Droplets, Sparkles} from 'lucide-react';
import {toBengaliDigits} from '../utils/bengali';

type GuideSection = 'wudu' | 'ghusl' | 'salah';

const WUDU_STEPS: {step: number; title: string; detail: string}[] = [
  {
    step: 1,
    title: 'নিয়ত ও বিসমিল্লাহ পাঠ',
    detail: 'মনে মনে পবিত্রতা অর্জনের নিয়ত করে “বিসমিল্লাহির রাহমানির রাহীম” বলে শুরু করা।',
  },
  {
    step: 2,
    title: 'দুই হাতের কবজি পর্যন্ত ধৌত করা',
    detail: 'আঙ্গুলের ফাঁক খিলালসহ উভয় হাত কবজি পর্যন্ত ৩ বার ভালোভাবে ধোয়া।',
  },
  {
    step: 3,
    title: 'কুলি ও নাকে পানি দেওয়া',
    detail: 'ডান হাতে পানি নিয়ে ৩ বার কুলি করা (রোজা না থাকলে গড়গড়া) এবং ডান হাতে নাকে পানি দিয়ে বাম হাতের কনিষ্ঠা আঙ্গুল দিয়ে নাক পরিষ্কার করা।',
  },
  {
    step: 4,
    title: 'সমস্ত মুখমণ্ডল ধৌত করা (ফরজ)',
    detail: 'কপালের চুলের গোড়া থেকে থুতনির নিচ পর্যন্ত এবং এক কানের লতি থেকে অপর কানের লতি পর্যন্ত ৩ বার ধোয়া।',
  },
  {
    step: 5,
    title: 'কনুইসহ দুই হাত ধোয়া (ফরজ)',
    detail: 'প্রথমে ডান হাত ও পরে বাম হাত আঙ্গুলের ডগা থেকে কনুইসহ ৩ বার ভালোভাবে ধোয়া।',
  },
  {
    step: 6,
    title: 'মাথা, কান ও ঘাড় মাসেহ করা',
    detail: 'ভেজা হাত দিয়ে পুরো মাথা একবার মাসেহ করা (১/৪ অংশ মাসেহ করা ফরজ), তারপর শাহাদাত আঙ্গুলি কানের ভেতরে ও বুড়ো আঙ্গুলি কানের পেছনে ঘোরানো।',
  },
  {
    step: 7,
    title: 'টাখনুসহ দুই পা ধোয়া (ফরজ)',
    detail: 'প্রথমে ডান পা ও পরে বাম পা আঙ্গুল খিলালসহ টাখনু পর্যন্ত ৩ বার ধোয়া।',
  },
];

const SALAH_STEPS: {title: string; detail: string; arabic?: string; bn?: string}[] = [
  {
    title: '১. কিবলামুখী হয়ে দাঁড়ানো ও নিয়ত করা',
    detail: 'পবিত্র জায়গায় জায়নামাজ বিছিয়ে কাবা শরীফের দিকে মুখ করে দাঁড়িয়ে মনের মধ্যে নির্দিষ্ট নামাজের নিয়ত করা।',
  },
  {
    title: '২. তাকবীরে তাহরীমা ও হাত বাঁধা',
    detail: 'দুই হাত কান বরাবর (নারীরা কাঁধ বরাবর) তুলে “আল্লাহু আকবার” বলে নাভির নিচে (বা বুকে) ডান হাত বাম হাতের ওপর রাখা।',
  },
  {
    title: '৩. ছানা, আউযুবিল্লাহ ও বিসমিল্লাহ',
    arabic: 'سُبْحَانَكَ اللَّهُمَّ وَبِحَمْدِكَ وَتَبَارَكَ اسْمُكَ وَتَعَالَى جَدُّكَ وَلَا إِلَهَ غَيْرُكَ',
    bn: 'সুবহানাকাল্লাহুম্মা ওয়া বিহামদিকা ওয়া তাবারাকাসমুকা ওয়া তাআলা জাদ্দুকা ওয়া লা ইলাহা গাইরুক।',
    detail: 'প্রথম রাকাতে ছানা পড়ে আউযুবিল্লাহ ও বিসমিল্লাহ পড়তে হবে।',
  },
  {
    title: '৪. সূরা ফাতিহা ও অন্য সূরা মেলানো (কিরাত)',
    detail: 'সূরা ফাতিহা পড়ে “আমীন” বলা এবং প্রথম দুই রাকাতে (সুন্নাত/নফলে সব রাকাতে) কুরআন থেকে কমপক্ষে ছোট ৩ আয়াত বা বড় ১ আয়াত পড়া।',
  },
  {
    title: '৫. রুকু ও রুকু থেকে সোজা হয়ে দাঁড়ানো (কওমা)',
    arabic: 'سُبْحَانَ رَبِّيَ الْعَظِيمِ · سَمِعَ اللَّهُ لِمَنْ حَمِدَهُ · رَبَّنَا وَلَكَ الْحَمْدُ',
    bn: 'সুবহানা রাব্বিয়াল আযীম (৩ বার) · সামিআল্লাহু লিমান হামিদাহ · রাব্বানা ওয়া লাকাল হামদ।',
    detail: 'পিঠ সোজা রেখে দুই হাত দিয়ে হাঁটু চেপে রুকু করা, এরপর পুরোপুরি সোজা হয়ে দাঁড়ানো।',
  },
  {
    title: '৬. দুই সিজদা ও মাঝের বৈঠক (জালসা)',
    arabic: 'سُبْحَانَ رَبِّيَ الْأَعْلَى',
    bn: 'সুবহানা রাব্বিয়াল আ’লা (কমপক্ষে ৩ বার)।',
    detail: 'নাক, কপাল, দুই হাতের তালু, দুই হাঁটু ও পায়ের আঙ্গুল মাটিতে স্থির রেখে সিজদা করা। দুই সিজদার মাঝখানে সোজা হয়ে বসে “রাব্বিগফিরলী” পড়া।',
  },
  {
    title: '৭. তাশাহহুদ (আত্তাহিয়্যাতু), দরূদ ও দোয়া মাসূরা',
    detail: '২ রাকাতের বৈঠকে শুধু আত্তাহিয়্যাতু পড়ে ৩য় রাকাতের জন্য দাঁড়ানো। শেষ বৈঠকে আত্তাহিয়্যাতু, দরূদ শরীফ ও দোয়া মাসূরা পড়ে প্রথমে ডানে ও পরে বামে “আসসালামু আলাইকুম ওয়া রাহমাতুল্লাহ” বলে সালাম ফেরানো।',
  },
];

export const SalahGuideView: React.FC = () => {
  const [section, setSection] = useState<GuideSection>('wudu');

  const tabs: {id: GuideSection; label: string; icon: React.ReactNode}[] = [
    {id: 'wudu', label: 'ওজুর নিয়ম', icon: <Droplets className="w-4 h-4" />},
    {id: 'ghusl', label: 'গোসল ও তায়াম্মুম', icon: <Sparkles className="w-4 h-4" />},
    {id: 'salah', label: 'নামাজ শিক্ষা', icon: <BookOpenCheck className="w-4 h-4" />},
  ];

  return (
    <div className="space-y-6">
      {/* Header & Section Tabs */}
      <section className="rounded-2xl border border-stone-200/90 dark:border-emerald-950/70 bg-white dark:bg-[#121C19] p-5 sm:p-6 space-y-4">
        <div>
          <p className="text-xs font-medium text-emerald-700 dark:text-emerald-400">
            পবিত্রতা ও ইবাদতের পূর্ণাঙ্গ নির্দেশিকা
          </p>
          <h1 className="text-xl sm:text-2xl font-bold text-stone-900 dark:text-stone-50 mt-0.5">
            ওজু, গোসল ও নামাজ শিক্ষা গাইড
          </h1>
        </div>

        <div className="grid grid-cols-3 gap-2">
          {tabs.map((t) => {
            const active = section === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setSection(t.id)}
                className={`min-h-[44px] flex items-center justify-center gap-2 px-3 py-2 rounded-xl border text-xs sm:text-sm font-medium transition-colors ${
                  active
                    ? 'bg-emerald-700 border-emerald-700 text-white'
                    : 'bg-stone-50 dark:bg-[#0F1815] border-stone-200 dark:border-emerald-900/70 text-stone-700 dark:text-stone-200 hover:bg-stone-100 dark:hover:bg-emerald-950/50'
                }`}
              >
                {t.icon}
                <span className="truncate">{t.label}</span>
              </button>
            );
          })}
        </div>
      </section>

      {section === 'wudu' && (
        <div className="space-y-5">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            <section className="lg:col-span-7 rounded-2xl border border-stone-200/90 dark:border-emerald-950/70 bg-white dark:bg-[#121C19] p-5 space-y-4">
              <h2 className="text-base font-bold text-stone-900 dark:text-stone-100">
                ধারাবাহিক ওজুর নিয়ম ({toBengaliDigits(WUDU_STEPS.length)} ধাপ)
              </h2>
              <div className="space-y-3">
                {WUDU_STEPS.map((s) => (
                  <div
                    key={s.step}
                    className="rounded-xl bg-stone-50 dark:bg-[#0F1815] border border-stone-200/70 dark:border-emerald-950/60 p-3.5 space-y-1"
                  >
                    <p className="text-sm font-semibold text-emerald-800 dark:text-emerald-300">
                      {toBengaliDigits(s.step)}. {s.title}
                    </p>
                    <p className="text-xs sm:text-sm text-stone-600 dark:text-stone-300 leading-relaxed">
                      {s.detail}
                    </p>
                  </div>
                ))}
              </div>
            </section>

            <aside className="lg:col-span-5 space-y-5">
              <div className="rounded-2xl border border-stone-200/90 dark:border-emerald-950/70 bg-white dark:bg-[#121C19] p-5 space-y-2.5">
                <h2 className="text-base font-bold text-stone-900 dark:text-stone-100">
                  ওজুর ৪টি ফরজ
                </h2>
                <ol className="space-y-1.5 text-xs sm:text-sm text-stone-700 dark:text-stone-300 list-decimal pl-4 leading-relaxed">
                  <li>সমস্ত মুখমণ্ডল একবার ধৌত করা।</li>
                  <li>কনুইসহ উভয় হাত একবার ধৌত করা।</li>
                  <li>মাথার এক-চতুর্থাংশ মাসেহ করা।</li>
                  <li>টাখনুসহ উভয় পা একবার ধৌত করা।</li>
                </ol>
              </div>

              <div className="rounded-2xl border border-stone-200/90 dark:border-emerald-950/70 bg-white dark:bg-[#121C19] p-5 space-y-2.5">
                <h2 className="text-base font-bold text-stone-900 dark:text-stone-100">
                  ওজু ভঙ্গের ৭টি কারণ
                </h2>
                <ul className="space-y-1.5 text-xs sm:text-sm text-stone-700 dark:text-stone-300 list-disc pl-4 leading-relaxed">
                  <li>পায়খানা বা প্রস্রাবের রাস্তা দিয়ে কোনো কিছু নির্গত হওয়া (বায়ু বা তরল)।</li>
                  <li>শরীরের যেকোনো স্থান থেকে রক্ত বা পুঁজ বের হয়ে গড়িয়ে পড়া।</li>
                  <li>মুখ ভরে বমি হওয়া।</li>
                  <li>থুতুর সাথে সমপরিমাণ বা বেশি রক্ত আসা।</li>
                  <li>চিত, কাত বা কোনো কিছুতে হেলান দিয়ে ঘুমানো।</li>
                  <li>বেহুঁশ, পাগল বা অজ্ঞান হয়ে যাওয়া।</li>
                  <li>রুকু-সিজদা বিশিষ্ট নামাজে প্রাপ্তবয়স্ক ব্যক্তির অট্টহাসি দেওয়া।</li>
                </ul>
              </div>

              <div className="rounded-2xl border border-emerald-200/80 dark:border-emerald-900/70 bg-emerald-50/70 dark:bg-[#0E1A16] p-5 space-y-2">
                <p className="text-xs font-semibold text-emerald-800 dark:text-emerald-300">
                  ওজু শেষের দোয়া (সহীহ মুসলিম)
                </p>
                <p className="font-arabic text-xl text-right text-emerald-950 dark:text-emerald-100 leading-loose">
                  أَشْهَدُ أَنْ لَا إِلَهَ إِلَّا اللَّهُ وَحْدَهُ لَا شَرِيكَ لَهُ وَأَشْهَدُ أَنَّ مُحَمَّدًا عَبْدُهُ وَرَسُولُهُ
                </p>
                <p className="text-xs text-stone-700 dark:text-stone-300 leading-relaxed">
                  উচ্চারণ: আশহাদু আল্লা ইলাহা ইল্লাল্লাহু ওয়াহদাহু লা শারীকা লাহু, ওয়া আশহাদু আন্না মুহাম্মাদান আবদুহু ওয়া রাসূলুহু। (এরপর “আল্লাহুম্মাজআলনী মিনাত-তাউওয়াবীনা ওয়াজআলনী মিনাল মুতাতাহহিরীন” পড়া)।
                </p>
              </div>
            </aside>
          </div>
        </div>
      )}

      {section === 'ghusl' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          <section className="rounded-2xl border border-stone-200/90 dark:border-emerald-950/70 bg-white dark:bg-[#121C19] p-5 space-y-4">
            <h2 className="text-base font-bold text-stone-900 dark:text-stone-100">
              ফরজ গোসলের ৩টি ফরজ ও সুন্নাত নিয়ম
            </h2>
            <div className="rounded-xl bg-emerald-50/70 dark:bg-[#0E1A16] border border-emerald-200/70 dark:border-emerald-900/60 p-4 space-y-1.5">
              <p className="text-xs font-semibold text-emerald-800 dark:text-emerald-300">
                গোসলের ৩টি ফরজ
              </p>
              <ol className="text-xs sm:text-sm text-stone-700 dark:text-stone-200 space-y-1 list-decimal pl-4">
                <li>ভালোভাবে গড়গড়াসহ কুলি করা (রোজা অবস্থায় গড়গড়া ছাড়া)।</li>
                <li>নাকের নরম জায়গা পর্যন্ত পানি পৌঁছানো।</li>
                <li>সমস্ত শরীরে এমনভাবে পানি পৌঁছানো যেন চুল পরিমাণ জায়গাও শুকনো না থাকে।</li>
              </ol>
            </div>
            <div className="space-y-2 text-xs sm:text-sm text-stone-700 dark:text-stone-300 leading-relaxed">
              <p className="font-semibold text-stone-900 dark:text-stone-100">
                সুন্নাত পদ্ধতি:
              </p>
              <ol className="list-decimal pl-4 space-y-1.5">
                <li>নিয়ত করে প্রথমে উভয় হাত কবজি পর্যন্ত ৩ বার ধোয়া।</li>
                <li>লজ্জাস্থান এবং শরীরে কোথাও নাপাকি থাকলে তা ধুয়ে পরিষ্কার করা।</li>
                <li>নামাজের ওজুর মতো পূর্ণ ওজু করা (জায়গায় পানি জমে থাকলে পা ধোয়া শেষে রাখা)।</li>
                <li>প্রথমে মাথায় ৩ বার পানি ঢেলে চুলের গোড়া ভালোভাবে ভিজানো।</li>
                <li>এরপর ডান কাঁধে ৩ বার ও বাম কাঁধে ৩ বার পানি ঢেলে পুরো শরীর ভালোভাবে ঘষে ধৌত করা।</li>
              </ol>
            </div>
          </section>

          <section className="rounded-2xl border border-stone-200/90 dark:border-emerald-950/70 bg-white dark:bg-[#121C19] p-5 space-y-4">
            <h2 className="text-base font-bold text-stone-900 dark:text-stone-100">
              তায়াম্মুমের নিয়ম ও ফরজ
            </h2>
            <p className="text-xs sm:text-sm text-stone-600 dark:text-stone-300 leading-relaxed">
              পানি না পাওয়া গেলে অথবা রোগ বা তীব্র শীতের কারণে পানি ব্যবহার ক্ষতিকর হলে পবিত্র মাটি, বালি, চুনা বা পাথর দিয়ে তায়াম্মুম করা বৈধ।
            </p>
            <div className="rounded-xl bg-stone-50 dark:bg-[#0F1815] border border-stone-200/70 dark:border-emerald-950/60 p-4 space-y-1.5">
              <p className="text-xs font-semibold text-stone-800 dark:text-stone-200">
                তায়াম্মুমের ৩টি ফরজ
              </p>
              <ol className="text-xs sm:text-sm text-stone-700 dark:text-stone-300 space-y-1 list-decimal pl-4">
                <li>পবিত্রতা অর্জনের (ওজু বা গোসলের) নিয়ত করা।</li>
                <li>পবিত্র মাটিতে উভয় হাত মেরে ঝেড়ে সমস্ত মুখমণ্ডল মাসেহ করা।</li>
                <li>দ্বিতীয়বার মাটিতে হাত মেরে ঝেড়ে উভয় হাত কনুইসহ মাসেহ করা।</li>
              </ol>
            </div>
            <p className="text-xs text-stone-500 dark:text-stone-400 leading-relaxed">
              তায়াম্মুম করার পর পানি পাওয়া গেলে বা ওজর দূর হলে তায়াম্মুম ভেঙে যায়; এছাড়া ওজু ভঙ্গের সকল কারণে তায়াম্মুমও ভেঙে যায়।
            </p>
          </section>
        </div>
      )}

      {section === 'salah' && (
        <div className="space-y-5">
          <section className="rounded-2xl border border-stone-200/90 dark:border-emerald-950/70 bg-white dark:bg-[#121C19] p-5 space-y-4">
            <h2 className="text-base font-bold text-stone-900 dark:text-stone-100">
              নামাজ আদায়ের পূর্ণাঙ্গ ধাপসমূহ
            </h2>
            <div className="space-y-3">
              {SALAH_STEPS.map((s) => (
                <div
                  key={s.title}
                  className="rounded-xl bg-stone-50 dark:bg-[#0F1815] border border-stone-200/70 dark:border-emerald-950/60 p-4 space-y-2"
                >
                  <h3 className="text-sm font-bold text-emerald-800 dark:text-emerald-300">
                    {s.title}
                  </h3>
                  {s.arabic && (
                    <p className="font-arabic text-xl text-right text-emerald-950 dark:text-emerald-100 leading-loose">
                      {s.arabic}
                    </p>
                  )}
                  {s.bn && (
                    <p className="text-xs font-medium text-stone-800 dark:text-stone-200">
                      {s.bn}
                    </p>
                  )}
                  <p className="text-xs sm:text-sm text-stone-600 dark:text-stone-300 leading-relaxed">
                    {s.detail}
                  </p>
                </div>
              ))}
            </div>
          </section>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            <section className="rounded-2xl border border-stone-200/90 dark:border-emerald-950/70 bg-white dark:bg-[#121C19] p-5 space-y-3">
              <h2 className="text-base font-bold text-stone-900 dark:text-stone-100">
                ৫ ওয়াক্ত নামাজের রাকাত সংখ্যা
              </h2>
              <div className="space-y-2 text-xs sm:text-sm text-stone-700 dark:text-stone-300">
                <p>· ফজর (৪ রাকাত): ২ রাকাত সুন্নাত (মুয়াক্কাদা) + ২ রাকাত ফরজ</p>
                <p>· যোহর (১২ রাকাত): ৪ সুন্নাত + ৪ ফরজ + ২ সুন্নাত + ২ নফল</p>
                <p>· আসর (৮ রাকাত): ৪ সুন্নাত (গায়রে মুয়াক্কাদা) + ৪ ফরজ</p>
                <p>· মাগরিব (৭ রাকাত): ৩ ফরজ + ২ সুন্নাত + ২ নফল</p>
                <p>· ইশা (১৫/১৭ রাকাত): ৪ সুন্নাত + ৪ ফরজ + ২ সুন্নাত + ২ নফল + ৩ বিতর + ২ নফল</p>
                <p>· জুমুআ (শুক্রবার): ৪ কাবলাল জুমুআ + ২ ফরজ + ৪ বাদাল জুমুআ + ২ সুন্নাত</p>
              </div>
            </section>

            <section className="rounded-2xl border border-stone-200/90 dark:border-emerald-950/70 bg-white dark:bg-[#121C19] p-5 space-y-3">
              <h2 className="text-base font-bold text-stone-900 dark:text-stone-100">
                সাহু সিজদা (ভুল সংশোধনের নিয়ম)
              </h2>
              <p className="text-xs sm:text-sm text-stone-700 dark:text-stone-300 leading-relaxed">
                নামাজের কোনো ওয়াজিব ভুলবশত ছুটে গেলে বা রাকাত সংখ্যায় সন্দেহ হলে শেষ বৈঠকে আত্তাহিয়্যাতু পড়ে শুধু ডান দিকে সালাম ফেরাতে হবে, এরপর পরপর ২টি সিজদা করে বসে আবার আত্তাহিয়্যাতু, দরূদ ও দোয়া মাসূরা পড়ে উভয় দিকে সালাম ফেরাতে হবে। ফরজ ছুটে গেলে সাহু সিজদায় নামাজ শুদ্ধ হয় না, পুনরায় পড়তে হয়।
              </p>
            </section>
          </div>
        </div>
      )}
    </div>
  );
};
