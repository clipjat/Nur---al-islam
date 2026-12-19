import React, {useEffect, useState} from 'react';
import {
  AlertTriangle,
  Database,
  FileText,
  Globe,
  Lock,
  Mail,
  MapPin,
  ShieldCheck,
  SlidersHorizontal,
} from 'lucide-react';
import {
  ADS_ANALYTICS_UPDATED_EVENT,
  AdConsentDiagnostics,
  getAdConsentDiagnostics,
  isNativeAdMobAvailable,
  openAdPrivacyOptionsForm,
} from '../services/adMobService';

type PolicyTab = 'privacy' | 'terms';

export const PrivacyAndTermsView: React.FC = () => {
  const [activeSection, setActiveSection] = useState<PolicyTab>('privacy');
  const [consentDiag, setConsentDiag] = useState<AdConsentDiagnostics>(() =>
    getAdConsentDiagnostics()
  );
  const [privacyNotice, setPrivacyNotice] = useState<string | null>(null);
  const nativeAvailable = isNativeAdMobAvailable();

  useEffect(() => {
    const syncConsent = () => setConsentDiag(getAdConsentDiagnostics());
    window.addEventListener(ADS_ANALYTICS_UPDATED_EVENT, syncConsent);
    return () => window.removeEventListener(ADS_ANALYTICS_UPDATED_EVENT, syncConsent);
  }, []);

  return (
    <div className="space-y-5">
      {/* Header & Section Switcher */}
      <div className="rounded-2xl border border-stone-200/90 dark:border-emerald-950/70 bg-white dark:bg-[#121C19] p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <span className="w-11 h-11 rounded-2xl bg-emerald-50 dark:bg-emerald-950/70 text-emerald-700 dark:text-emerald-300 flex items-center justify-center shrink-0">
              <ShieldCheck className="w-6 h-6" />
            </span>
            <div>
              <h1 className="text-xl sm:text-2xl font-bold text-stone-900 dark:text-stone-100">
                গোপনীয়তা নীতিমালা ও ব্যবহারের শর্তাবলি
              </h1>
              <p className="text-xs sm:text-sm text-stone-500 dark:text-stone-400 mt-0.5">
                Nur - al islam · সর্বশেষ হালনাগাদ: ডিসেম্বর ২০২৬
              </p>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2 p-1 rounded-2xl bg-stone-100 dark:bg-[#0D1512] border border-stone-200/80 dark:border-emerald-950/70 shrink-0">
            <button
              type="button"
              onClick={() => setActiveSection('privacy')}
              className={`min-h-[42px] inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold transition-all whitespace-nowrap ${
                activeSection === 'privacy'
                  ? 'bg-emerald-700 text-white shadow-sm'
                  : 'text-stone-600 dark:text-stone-300 hover:text-stone-900 dark:hover:text-white'
              }`}
            >
              <Lock className="w-4 h-4 shrink-0" />
              <span>গোপনীয়তা নীতিমালা</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveSection('terms')}
              className={`min-h-[42px] inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold transition-all whitespace-nowrap ${
                activeSection === 'terms'
                  ? 'bg-emerald-700 text-white shadow-sm'
                  : 'text-stone-600 dark:text-stone-300 hover:text-stone-900 dark:hover:text-white'
              }`}
            >
              <FileText className="w-4 h-4 shrink-0" />
              <span>ব্যবহারের শর্তাবলি</span>
            </button>
          </div>
        </div>
      </div>

      {activeSection === 'privacy' ? (
        <div className="space-y-4">
          <section className="rounded-2xl border border-stone-200/90 dark:border-emerald-950/70 bg-white dark:bg-[#121C19] p-5 sm:p-6 space-y-3">
            <h2 className="text-base sm:text-lg font-bold text-stone-900 dark:text-stone-100 flex items-center gap-2">
              <ShieldCheck className="w-5 h-5 text-emerald-700 dark:text-emerald-400 shrink-0" />
              <span>১. আমাদের গোপনীয়তার অঙ্গীকার</span>
            </h2>
            <p className="text-sm text-stone-600 dark:text-stone-300 leading-relaxed">
              <strong>Nur - al islam</strong> ব্যবহারকারীর ব্যক্তিগত তথ্যের গোপনীয়তাকে সর্বোচ্চ গুরুত্ব দেয়।
              এই অ্যাপটি ব্যবহারের জন্য কোনো অ্যাকাউন্ট খোলা, লগইন করা বা ব্যক্তিগত ফোন নম্বর/পাসওয়ার্ড দেওয়ার প্রয়োজন হয় না।
            </p>
          </section>

          <section className="rounded-2xl border border-stone-200/90 dark:border-emerald-950/70 bg-white dark:bg-[#121C19] p-5 sm:p-6 space-y-4">
            <h2 className="text-base sm:text-lg font-bold text-stone-900 dark:text-stone-100 flex items-center gap-2">
              <MapPin className="w-5 h-5 text-emerald-700 dark:text-emerald-400 shrink-0" />
              <span>২. ডিভাইস অনুমতি ও তথ্যের ব্যবহার</span>
            </h2>
            <div className="space-y-3 text-sm text-stone-600 dark:text-stone-300 leading-relaxed">
              <div className="rounded-xl bg-stone-50 dark:bg-[#0E1714] border border-stone-200/70 dark:border-emerald-950/60 p-4 space-y-1">
                <p className="font-semibold text-stone-900 dark:text-stone-100">
                  ক. অবস্থান (Location / GPS অনুমতি)
                </p>
                <p>
                  আপনার এলাকার সঠিক নামাজের সময়সূচি, সাহরী ও ইফতারের সময়, কিবলা কম্পাসের দিক এবং আশেপাশের মসজিদ দেখানোর জন্য কেবল আপনার অনুমতিক্রমে লোকেশন ব্যবহৃত হয়। আপনার লোকেশন কোনো কেন্দ্রীয় সার্ভারে সংরক্ষণ, ট্র্যাক বা কারো কাছে বিক্রি করা হয় না।
                </p>
              </div>

              <div className="rounded-xl bg-stone-50 dark:bg-[#0E1714] border border-stone-200/70 dark:border-emerald-950/60 p-4 space-y-1">
                <p className="font-semibold text-stone-900 dark:text-stone-100">
                  খ. স্থানীয় সংরক্ষণ (Local Storage ও IndexedDB)
                </p>
                <p>
                  আপনার প্রদর্শিত নাম, দৈনিক আমল ট্র্যাকার, সকাল-সন্ধ্যার আযকার অগ্রগতি, তাসবিহ গণনা, কাযা হিসাব, পছন্দের দোয়া ও কাস্টম অ্যালার্ম সাউন্ড সম্পূর্ণভাবে আপনার নিজস্ব ডিভাইসের লোকাল স্টোরেজে সংরক্ষিত থাকে।
                </p>
              </div>

              <div className="rounded-xl bg-stone-50 dark:bg-[#0E1714] border border-stone-200/70 dark:border-emerald-950/60 p-4 space-y-1">
                <p className="font-semibold text-stone-900 dark:text-stone-100">
                  গ. নোটিফিকেশন ও অ্যালার্ম অনুমতি
                </p>
                <p>
                  নামাজের ওয়াক্ত, সাহরী-ইফতার ও দৈনিক আমলের রিমাইন্ডার পাঠানোর জন্য নোটিফিকেশন অনুমতি ব্যবহার করা হয়। আপনি যেকোনো সময় অ্যাপের সেটিংস অথবা ফোনের সিস্টেম সেটিংস থেকে এটি বন্ধ করতে পারেন।
                </p>
              </div>
            </div>
          </section>

          <section className="rounded-2xl border border-stone-200/90 dark:border-emerald-950/70 bg-white dark:bg-[#121C19] p-5 sm:p-6 space-y-3">
            <h2 className="text-base sm:text-lg font-bold text-stone-900 dark:text-stone-100 flex items-center gap-2">
              <Globe className="w-5 h-5 text-emerald-700 dark:text-emerald-400 shrink-0" />
              <span>৩. তৃতীয় পক্ষের সেবা ও বিজ্ঞাপন (Third-Party Services)</span>
            </h2>
            <ul className="list-disc pl-5 space-y-2 text-sm text-stone-600 dark:text-stone-300 leading-relaxed">
              <li>
                <strong>বিজ্ঞাপন সেবা, Advertising ID ও Google Consent (UMP):</strong> অ্যাপটির বিনামূল্যে পরিচালনা ও উন্নয়ন বজায় রাখতে ব্যানার, ইন্টারস্টিশিয়াল, রিওয়ার্ডেড ও অ্যাপ-ওপেন বিজ্ঞাপন প্রদর্শনের জন্য Google AdMob/AdSense এবং Google User Messaging Platform (UMP Consent SDK) ব্যবহৃত হয়। Google-এর বিজ্ঞাপন SDK বিজ্ঞাপন প্রদর্শনের জন্য ডিভাইসের Advertising ID, সাধারণ ডিভাইস তথ্য ও সম্মতি-সংক্রান্ত পছন্দ তাদের নিজস্ব গোপনীয়তা নীতিমালা অনুযায়ী প্রক্রিয়াকরণ করতে পারে। প্রযোজ্য অঞ্চলে আপনি নিচের বাটন থেকে যেকোনো সময় ব্যক্তিগতকৃত বা সাধারণ বিজ্ঞাপনের সম্মতি পরিবর্তন করতে পারেন।
              </li>
              <li>
                <strong>মানচিত্র, এলাকা অনুসন্ধান ও মসজিদ লোকেটর:</strong> কিবলা দিক ও নিকটস্থ মসজিদ মানচিত্র প্রদর্শনে Google Maps / OpenStreetMap (OSM), স্যাটেলাইট ভিউয়ের জন্য <strong>ArcGIS / Esri World Imagery</strong> এবং এলাকার নাম অনুসন্ধান ও আশেপাশের মসজিদের তালিকা আনতে <strong>OpenStreetMap Nominatim ও Overpass API</strong> ব্যবহৃত হয়। এক্ষেত্রে কেবল আপনার তাৎক্ষণিক স্থানাঙ্ক বা অনুসন্ধানকৃত এলাকার নাম রিকোয়েস্ট হিসেবে পাঠানো হয় এবং কোনো ব্যক্তিগত পরিচয় বা ইতিহাস সংরক্ষণ করা হয় না।
              </li>
              <li>
                <strong>কুরআন অডিও, তাফসীর ও বাংলা-আরবি কণ্ঠ উচ্চারণ (TTS):</strong> কুরআন তিলাওয়াত ও অনুবাদ ডেটার জন্য AlQuran Cloud / Islamic Network CDN ও <strong>QuranicAudio</strong>, তাফসীর লোডের জন্য <strong>jsDelivr CDN (Tafsir API)</strong> এবং বাংলা অনুবাদ ও আরবি উচ্চারণ পাঠের জন্য ডিভাইসের Text-to-Speech-এর পাশাপাশি <strong>Google Translate TTS</strong> অডিও সেবা ব্যবহৃত হয়।
              </li>
            </ul>
            {(nativeAvailable || consentDiag.privacyOptionsRequired) && (
              <div className="pt-2 flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={async () => {
                    const res = await openAdPrivacyOptionsForm();
                    setConsentDiag(getAdConsentDiagnostics());
                    setPrivacyNotice(res.message);
                  }}
                  className="min-h-[40px] inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-emerald-600/40 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-200 hover:bg-emerald-100 dark:hover:bg-emerald-900/50 text-xs sm:text-sm font-semibold transition-colors"
                >
                  <SlidersHorizontal className="w-4 h-4 shrink-0" />
                  <span>বিজ্ঞাপন প্রাইভেসি পছন্দ (Google Consent)</span>
                </button>
                {privacyNotice && (
                  <p className="text-xs text-emerald-700 dark:text-emerald-300 font-medium">
                    {privacyNotice}
                  </p>
                )}
              </div>
            )}
          </section>

          <section className="rounded-2xl border border-stone-200/90 dark:border-emerald-950/70 bg-white dark:bg-[#121C19] p-5 sm:p-6 space-y-3">
            <h2 className="text-base sm:text-lg font-bold text-stone-900 dark:text-stone-100 flex items-center gap-2">
              <Database className="w-5 h-5 text-emerald-700 dark:text-emerald-400 shrink-0" />
              <span>৪. ডেটা নিয়ন্ত্রণ, ব্যাকআপ ও শিশুদের গোপনীয়তা</span>
            </h2>
            <ul className="list-disc pl-5 space-y-2 text-sm text-stone-600 dark:text-stone-300 leading-relaxed">
              <li>
                <strong>ব্যাকআপ ও মুছে ফেলা:</strong> আপনি সেটিংসের <em>ডেটা ব্যাকআপ ও রিস্টোর</em> অপশন ব্যবহার করে আপনার ডেটার ব্যাকআপ ফাইল ডাউনলোড করতে পারেন এবং চাইলে ডিভাইসের অ্যাপ ডেটা বা ব্রাউজার স্টোরেজ ক্লিয়ার করে সমস্ত তথ্য সম্পূর্ণ মুছে ফেলতে পারেন।
              </li>
              <li>
                <strong>শিশুদের গোপনীয়তা:</strong> এই অ্যাপটি ধর্মীয় ও শিক্ষামূলক উদ্দেশ্যে নির্মিত এবং ইচ্ছাকৃতভাবে ১৩ বছরের কম বয়সী শিশুদের কাছ থেকে কোনো ব্যক্তিগত শনাক্তযোগ্য তথ্য সংগ্রহ করে না।
              </li>
              <li>
                <strong>নীতিমালা পরিবর্তন:</strong> ভবিষ্যতে ফিচার বা আইনি প্রয়োজনে এই গোপনীয়তা নীতিমালা হালনাগাদ করা হতে পারে এবং পরিবর্তিত তারিখ এই পাতায় প্রদর্শিত হবে।
              </li>
            </ul>
          </section>

          <section className="rounded-2xl border border-stone-200/90 dark:border-emerald-950/70 bg-white dark:bg-[#121C19] p-5 sm:p-6 space-y-3">
            <h2 className="text-base sm:text-lg font-bold text-stone-900 dark:text-stone-100 flex items-center gap-2">
              <Mail className="w-5 h-5 text-emerald-700 dark:text-emerald-400 shrink-0" />
              <span>৫. যোগাযোগ ও সহায়তা (Contact &amp; Support)</span>
            </h2>
            <p className="text-sm text-stone-600 dark:text-stone-300 leading-relaxed">
              এই গোপনীয়তা নীতিমালা, Google Play Data Safety, বিজ্ঞাপন প্রাইভেসি কিংবা অ্যাপের যেকোনো তথ্য বা পরামর্শের জন্য ডেভেলপারের সাথে সরাসরি ইমেইলে যোগাযোগ করুন:
            </p>
            <div className="rounded-xl bg-stone-50 dark:bg-[#0E1714] border border-stone-200/70 dark:border-emerald-950/60 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <p className="text-xs text-stone-500 dark:text-stone-400">
                  ডেভেলপার সাপোর্ট ও প্রাইভেসি যোগাযোগ
                </p>
                <a
                  href="mailto:salimdis41@gmail.com"
                  className="text-sm sm:text-base font-bold text-emerald-700 dark:text-emerald-400 hover:underline break-all"
                >
                  salimdis41@gmail.com
                </a>
              </div>
              <a
                href="mailto:salimdis41@gmail.com"
                className="min-h-[38px] inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold transition-colors shrink-0"
              >
                <Mail className="w-3.5 h-3.5" />
                <span>ইমেইল পাঠান</span>
              </a>
            </div>
          </section>
        </div>
      ) : (
        <div className="space-y-4">
          <section className="rounded-2xl border border-stone-200/90 dark:border-emerald-950/70 bg-white dark:bg-[#121C19] p-5 sm:p-6 space-y-3">
            <h2 className="text-base sm:text-lg font-bold text-stone-900 dark:text-stone-100 flex items-center gap-2">
              <FileText className="w-5 h-5 text-emerald-700 dark:text-emerald-400 shrink-0" />
              <span>১. সেবার উদ্দেশ্য ও গ্রহণযোগ্যতা</span>
            </h2>
            <p className="text-sm text-stone-600 dark:text-stone-300 leading-relaxed">
              <strong>Nur - al islam</strong> অ্যাপটি ব্যবহারের মাধ্যমে আপনি নিচের শর্তাবলিতে সম্মতি প্রদান করছেন। এটি দৈনন্দিন ইবাদত, কুরআন-দোয়া পাঠ ও ইসলামিক জ্ঞান অর্জনের সহায়ক হিসেবে তৈরি করা হয়েছে।
            </p>
          </section>

          <section className="rounded-2xl border border-stone-200/90 dark:border-emerald-950/70 bg-white dark:bg-[#121C19] p-5 sm:p-6 space-y-3">
            <h2 className="text-base sm:text-lg font-bold text-stone-900 dark:text-stone-100 flex items-center gap-2">
              <AlertTriangle className="w-5 h-5 text-amber-600 dark:text-amber-400 shrink-0" />
              <span>২. সময়সূচি, ক্যালকুলেটর ও ফিকহী তথ্যের সতর্কতা</span>
            </h2>
            <ul className="list-disc pl-5 space-y-2 text-sm text-stone-600 dark:text-stone-300 leading-relaxed">
              <li>
                <strong>নামাজ, সাহরী-ইফতার ও হিজরি তারিখ:</strong> নামাজের ওয়াক্ত ও কিবলার দিক নির্ণয়ে আন্তর্জাতিক জ্যোতির্বৈজ্ঞানিক হিসাব পদ্ধতি (যেমন—করাচি, মুসলিম ওয়ার্ল্ড লীগ ইত্যাদি) ব্যবহৃত হয়। স্থানীয় চাঁদ দেখা ও মসজিদের জামাতের সময়ের সাথে মিলিয়ে সতর্কতামূলক ব্যবস্থা নেওয়ার পরামর্শ দেওয়া হচ্ছে।
              </li>
              <li>
                <strong>যাকাত, ফারায়েজ ও মাসআলা:</strong> যাকাত ও উত্তরাধিকার (ফারায়েজ) ক্যালকুলেটর এবং মাসআলা সেকশন সাধারণ প্রামাণিক ফিকহ অনুযায়ী সহায়তার জন্য দেওয়া হয়েছে। জটিল পারিবারিক, সম্পত্তি বণ্টন বা বিশেষ শরঈ বিষয়ে সরাসরি অভিজ্ঞ মুফতি বা আলেমের পরামর্শ গ্রহণ করা বাঞ্ছনীয়।
              </li>
              <li>
                <strong>কুরআন, হাদীস ও দোয়া:</strong> সকল আরবি আয়াত, দোয়া ও অনুবাদ সর্বোচ্চ সতর্কতার সাথে সংকলিত; তবুও কোনো মুদ্রণ বা টাইপোগ্রাফিক ত্রুটি চোখে পড়লে অনুগ্রহ করে যাচাই করে নেওয়ার অনুরোধ থাকল।
              </li>
            </ul>
          </section>

          <section className="rounded-2xl border border-stone-200/90 dark:border-emerald-950/70 bg-white dark:bg-[#121C19] p-5 sm:p-6 space-y-3">
            <h2 className="text-base sm:text-lg font-bold text-stone-900 dark:text-stone-100">
              ৩. মেধাস্বত্ব, অ্যালার্ম ও দায়বদ্ধতার সীমা
            </h2>
            <ul className="list-disc pl-5 space-y-2 text-sm text-stone-600 dark:text-stone-300 leading-relaxed">
              <li>
                <strong>ব্যক্তিগত ব্যবহার:</strong> অ্যাপের ডিজাইন, কন্টেন্ট সংকলন ও সফটওয়্যার কোড ব্যক্তিগত অ-বাণিজ্যিক ব্যবহারের জন্য উন্মুক্ত। অনুমতি ছাড়া বাণিজ্যিকভাবে পুনঃবিতরণ বা ক্লোন করা অনুমোদিত নয়।
              </li>
              <li>
                <strong>ডিভাইস ও নেটওয়ার্ক সীমাবদ্ধতা:</strong> ফোনের ব্যাটারি সেভার, ডু-নট-ডিস্টার্ব মোড, ব্রাউজার/সিস্টেম সীমাবদ্ধতা কিংবা ইন্টারনেট বিচ্ছিন্নতার কারণে কোনো অ্যালার্ম বা অডিও সময়মতো না বাজলে বা ম্যাপ লোড না হলে অ্যাপ কর্তৃপক্ষ দায়ী থাকবে না।
              </li>
              <li>
                <strong>শর্তাবলি হালনাগাদ:</strong> অ্যাপের মানোন্নয়ন ও স্টোরের নীতিমালা অনুযায়ী ব্যবহারের শর্তাবলি যেকোনো সময় পরিবর্তন বা পরিমার্জন করার অধিকার কর্তৃপক্ষ সংরক্ষণ করে।
              </li>
              <li>
                <strong>সাপোর্ট ও যোগাযোগ:</strong> ব্যবহার সংক্রান্ত কোনো অভিযোগ, পরামর্শ বা অনুবাদের ত্রুটি জানাতে ইমেইল করুন:{' '}
                <a
                  href="mailto:salimdis41@gmail.com"
                  className="font-semibold text-emerald-700 dark:text-emerald-400 hover:underline"
                >
                  salimdis41@gmail.com
                </a>
                ।
              </li>
            </ul>
          </section>
        </div>
      )}
    </div>
  );
};
