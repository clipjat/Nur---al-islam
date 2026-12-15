import React, {useEffect, useMemo, useState} from 'react';
import {
  Bell,
  BellOff,
  Check,
  MapPin,
  Moon,
  Pin,
  Search,
  SlidersHorizontal,
  Sun,
  X,
} from 'lucide-react';
import {AppTab, CityLocation} from '../types/islamic';
import {
  HIJRI_OFFSET_UPDATED_EVENT,
  getHijriDateBn,
  loadHijriDayOffset,
  toBengaliDigits,
} from '../utils/bengali';
import {PWAInstallButton} from './PWAInstallButton';

const PINNED_FEATURES_STORAGE_KEY = 'noor_pinned_menu_features_v1';
const DEFAULT_PINNED_TABS: AppTab[] = ['quran', 'qaida', 'tasbih'];
const MAX_PINNED_TABS = 6;

export interface MobileNavItemConfig {
  id: AppTab;
  label: string;
  icon: React.ReactNode;
}

interface FeatureVisualMeta {
  accentClass: string;
  keywords: string;
}

const FEATURE_META_BY_ID: Record<AppTab, FeatureVisualMeta> = {
  dashboard: {
    accentClass: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/75 dark:text-emerald-300',
    keywords: 'home dashboard হোম ড্যাশবোর্ড',
  },
  prayers: {
    accentClass: 'bg-sky-50 text-sky-700 dark:bg-sky-950/70 dark:text-sky-300',
    keywords: 'namaz prayer waqt সময় নামাজ',
  },
  qibla: {
    accentClass: 'bg-amber-50 text-amber-700 dark:bg-amber-950/70 dark:text-amber-300',
    keywords: 'qibla compass দিক কিবলা',
  },
  quran: {
    accentClass: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/75 dark:text-emerald-300',
    keywords: 'quran surah তিলাওয়াত সূরা কুরআন',
  },
  qaida: {
    accentClass: 'bg-teal-50 text-teal-700 dark:bg-teal-950/75 dark:text-teal-300',
    keywords: 'qaida makhraj নূরানি ক্বায়দা মাখরাজ আরবি হরফ',
  },
  tasbih: {
    accentClass: 'bg-amber-50 text-amber-700 dark:bg-amber-950/70 dark:text-amber-300',
    keywords: 'tasbih zikr জিকির তাসবিহ',
  },
  adhkar: {
    accentClass: 'bg-rose-50 text-rose-700 dark:bg-rose-950/70 dark:text-rose-300',
    keywords: 'adhkar morning evening সকাল সন্ধ্যা আযকার',
  },
  duas: {
    accentClass: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/75 dark:text-emerald-300',
    keywords: 'dua দোয়া মাসনূন',
  },
  asmaulhusna: {
    accentClass: 'bg-amber-50 text-amber-700 dark:bg-amber-950/70 dark:text-amber-300',
    keywords: 'asmaul husna allah 99 names আল্লাহর ৯৯ নাম',
  },
  qaza: {
    accentClass: 'bg-violet-50 text-violet-700 dark:bg-violet-950/70 dark:text-violet-300',
    keywords: 'qaza tracker কাযা নামাজ রোজা',
  },
  salahguide: {
    accentClass: 'bg-teal-50 text-teal-700 dark:bg-teal-950/75 dark:text-teal-300',
    keywords: 'salah janazah wudu নামাজ জানাযা ওজু',
  },
  quizhadith: {
    accentClass: 'bg-sky-50 text-sky-700 dark:bg-sky-950/70 dark:text-sky-300',
    keywords: 'quiz hadith কুইজ হাদিস সহিহ',
  },
  hajjguide: {
    accentClass: 'bg-amber-50 text-amber-700 dark:bg-amber-950/70 dark:text-amber-300',
    keywords: 'hajj umrah fitra qurbani হজ উমরাহ ফিতরা কুরবানি',
  },
  calendar: {
    accentClass: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/75 dark:text-emerald-300',
    keywords: 'hijri calendar হিজরি ক্যালেন্ডার তারিখ',
  },
  sunnah: {
    accentClass: 'bg-amber-50 text-amber-700 dark:bg-amber-950/70 dark:text-amber-300',
    keywords: 'sunnah nafal tahajjud ishraq সুন্নাহ নফল তাহাজ্জুদ',
  },
  faraid: {
    accentClass: 'bg-violet-50 text-violet-700 dark:bg-violet-950/70 dark:text-violet-300',
    keywords: 'faraid miraj inheritance উত্তরাধিকার ফারায়েজ মীরাস',
  },
  seerah: {
    accentClass: 'bg-teal-50 text-teal-700 dark:bg-teal-950/75 dark:text-teal-300',
    keywords: 'seerah prophets সীরাত নবীগণের জীবনী',
  },
  masail: {
    accentClass: 'bg-sky-50 text-sky-700 dark:bg-sky-950/70 dark:text-sky-300',
    keywords: 'masail fatwa মাসআলা ফতোয়া',
  },
  cardmaker: {
    accentClass: 'bg-rose-50 text-rose-700 dark:bg-rose-950/70 dark:text-rose-300',
    keywords: 'card maker ইসলামিক কার্ড তৈরি',
  },
  ramadan: {
    accentClass: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/75 dark:text-emerald-300',
    keywords: 'ramadan sehri iftar রমজান সাহরী ইফতার রোজা',
  },
  zakat: {
    accentClass: 'bg-amber-50 text-amber-700 dark:bg-amber-950/70 dark:text-amber-300',
    keywords: 'zakat calculator nisab যাকাত নিসাব',
  },
  mosques: {
    accentClass: 'bg-teal-50 text-teal-700 dark:bg-teal-950/75 dark:text-teal-300',
    keywords: 'mosque masjid map স্থানীয় মসজিদ',
  },
  journal: {
    accentClass: 'bg-amber-50 text-amber-700 dark:bg-amber-950/70 dark:text-amber-300',
    keywords: 'dua diary sadaqah দোয়ার ডায়েরি সদকা দান',
  },
  safar: {
    accentClass: 'bg-sky-50 text-sky-700 dark:bg-sky-950/70 dark:text-sky-300',
    keywords: 'safar qasr jama অসুস্থ চেয়ার নামাজ সফর কসর',
  },
  babynames: {
    accentClass: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/75 dark:text-emerald-300',
    keywords: 'baby names শিশুর নাম অর্থ বালক বালিকা',
  },
  marital: {
    accentClass: 'bg-rose-50 text-rose-700 dark:bg-rose-950/70 dark:text-rose-300',
    keywords: 'marital husband wife family স্বামী স্ত্রী দাম্পত্য সম্পর্ক বিয়ে মোহরানা তালাক',
  },
  ruqyah: {
    accentClass: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/75 dark:text-emerald-300',
    keywords: 'ruqyah mental peace anxiety protection রুকইয়াহ শারইয়্যাহ দুশ্চিন্তা মানসিক প্রশান্তি বদনজর',
  },
  family: {
    accentClass: 'bg-teal-50 text-teal-700 dark:bg-teal-950/75 dark:text-teal-300',
    keywords: 'family parents tarbiyah children মা বাবা হক সন্তান প্রতিপালন তরবিয়ত আত্মীয়',
  },
  kids: {
    accentClass: 'bg-amber-50 text-amber-700 dark:bg-amber-950/70 dark:text-amber-300',
    keywords: 'kids islamic corner kalima story quiz ছোটদের ইসলামি শিক্ষা কালেমা গল্প কুইজ আদব',
  },
  privacy: {
    accentClass: 'bg-stone-100 text-stone-700 dark:bg-emerald-950/60 dark:text-stone-300',
    keywords: 'privacy terms গোপনীয়তা শর্তাবলি',
  },
};

function loadPinnedTabs(): AppTab[] {
  try {
    const raw = localStorage.getItem(PINNED_FEATURES_STORAGE_KEY);
    if (!raw) return DEFAULT_PINNED_TABS;
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      return parsed.slice(0, MAX_PINNED_TABS);
    }
    return DEFAULT_PINNED_TABS;
  } catch {
    return DEFAULT_PINNED_TABS;
  }
}

interface MobileAllFeaturesSheetProps {
  isOpen: boolean;
  onClose: () => void;
  navItems: MobileNavItemConfig[];
  activeTab: AppTab;
  onNavigate: (tab: AppTab) => void;
  onOpenSettings: () => void;
  city: CityLocation;
  now: Date;
  isDark: boolean;
  onToggleDark: () => void;
  alarmEnabled: boolean;
  onToggleAlarm: () => void;
}

export const MobileAllFeaturesSheet: React.FC<MobileAllFeaturesSheetProps> = ({
  isOpen,
  onClose,
  navItems,
  activeTab,
  onNavigate,
  onOpenSettings,
  city,
  now,
  isDark,
  onToggleDark,
  alarmEnabled,
  onToggleAlarm,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [isEditingPins, setIsEditingPins] = useState(false);
  const [pinnedTabs, setPinnedTabs] = useState<AppTab[]>(() => loadPinnedTabs());

  useEffect(() => {
    if (!isOpen) {
      setSearchQuery('');
      setIsEditingPins(false);
    }
  }, [isOpen]);

  const togglePinTab = (id: AppTab) => {
    setPinnedTabs((prev) => {
      let next: AppTab[];
      if (prev.includes(id)) {
        next = prev.filter((item) => item !== id);
      } else {
        next = prev.length >= MAX_PINNED_TABS ? [...prev.slice(1), id] : [...prev, id];
      }
      try {
        localStorage.setItem(PINNED_FEATURES_STORAGE_KEY, JSON.stringify(next));
      } catch {
        // ignore storage errors
      }
      return next;
    });
  };

  const [hijriOffset, setHijriOffset] = useState<number>(() => loadHijriDayOffset());

  useEffect(() => {
    const syncOffset = () => setHijriOffset(loadHijriDayOffset());
    window.addEventListener(HIJRI_OFFSET_UPDATED_EVENT, syncOffset);
    window.addEventListener('storage', syncOffset);
    return () => {
      window.removeEventListener(HIJRI_OFFSET_UPDATED_EVENT, syncOffset);
      window.removeEventListener('storage', syncOffset);
    };
  }, []);

  const hijri = useMemo(
    () => getHijriDateBn(now, city.timeZone, hijriOffset),
    [now, city.timeZone, hijriOffset]
  );

  const normalizedQuery = searchQuery.trim().toLowerCase();

  const filteredItems = useMemo(() => {
    if (!normalizedQuery) return navItems;
    return navItems.filter((item) => {
      const meta = FEATURE_META_BY_ID[item.id];
      return (
        item.label.toLowerCase().includes(normalizedQuery) ||
        meta.keywords.toLowerCase().includes(normalizedQuery)
      );
    });
  }, [navItems, normalizedQuery]);

  const pinnedItems = useMemo(
    () =>
      pinnedTabs
        .map((id) => navItems.find((item) => item.id === id))
        .filter((item): item is MobileNavItemConfig => Boolean(item)),
    [navItems, pinnedTabs]
  );

  if (!isOpen) return null;

  const renderTileButton = (item: MobileNavItemConfig, inPinnedSection = false) => {
    const isActive = activeTab === item.id;
    const isPinned = pinnedTabs.includes(item.id);
    const meta = FEATURE_META_BY_ID[item.id];

    return (
      <button
        key={`${inPinnedSection ? 'pinned' : 'all'}-${item.id}`}
        type="button"
        onClick={() => {
          if (isEditingPins) {
            togglePinTab(item.id);
            return;
          }
          onNavigate(item.id);
        }}
        className={`relative min-h-[94px] flex flex-col items-center justify-center gap-2 px-2 py-2.5 rounded-2xl border text-center transition-colors ${
          isEditingPins && isPinned
            ? 'bg-emerald-50/90 dark:bg-emerald-950/60 border-emerald-500 text-emerald-950 dark:text-emerald-100'
            : isActive && !isEditingPins
              ? 'bg-emerald-700 border-emerald-700 text-white shadow-sm'
              : 'bg-stone-50/85 dark:bg-[#0F1815] border-stone-200/90 dark:border-emerald-950/60 text-stone-800 dark:text-stone-100 hover:border-emerald-600/50'
        }`}
      >
        {(isEditingPins || (isPinned && !inPinnedSection)) && (
          <span
            className={`absolute top-1.5 right-1.5 w-5 h-5 rounded-full flex items-center justify-center ${
              isPinned
                ? isActive && !isEditingPins
                  ? 'bg-white/20 text-white'
                  : 'bg-emerald-600 text-white'
                : 'bg-stone-200/80 dark:bg-emerald-950 text-stone-400'
            }`}
            aria-hidden="true"
          >
            {isEditingPins && isPinned ? (
              <Check className="w-3 h-3" />
            ) : (
              <Pin className="w-2.5 h-2.5" />
            )}
          </span>
        )}

        <span
          className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 transition-colors ${
            isActive && !isEditingPins ? 'bg-white/20 text-white' : meta.accentClass
          }`}
        >
          {item.icon}
        </span>

        <span
          className={`text-[11px] sm:text-xs font-medium leading-snug break-words text-balance ${
            isActive && !isEditingPins ? 'text-white' : 'text-stone-800 dark:text-stone-100'
          }`}
        >
          {item.label}
        </span>
      </button>
    );
  };

  return (
    <div
      className="lg:hidden fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-end"
      onClick={onClose}
    >
      <div
        className="w-full rounded-t-3xl bg-white dark:bg-[#121C19] border-t border-stone-200 dark:border-emerald-900 px-4 pt-3 pb-5 space-y-4 max-h-[88vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Drag Handle */}
        <div className="w-10 h-1 rounded-full bg-stone-300 dark:bg-emerald-900 mx-auto" />

        {/* Sheet Header */}
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-base font-bold text-stone-900 dark:text-stone-100">
            সকল ফিচার ও সেটিংস
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl text-stone-500 hover:bg-stone-100 dark:hover:bg-emerald-950/50"
            aria-label="মেনু বন্ধ করুন"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Quick Status & Instant Controls Card */}
        <div className="rounded-2xl border border-emerald-200/80 dark:border-emerald-900/70 bg-emerald-50/55 dark:bg-[#0F1815] p-3.5 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="inline-flex items-center gap-1.5 font-semibold text-emerald-800 dark:text-emerald-300">
              <MapPin className="w-3.5 h-3.5 shrink-0" />
              <span>{city.nameBn}</span>
            </span>
            <span className="text-stone-600 dark:text-stone-300 font-medium">
              {hijri.formatted}
            </span>
          </div>

          <div className="grid grid-cols-3 gap-2">
            <button
              type="button"
              onClick={onToggleDark}
              className="min-h-[42px] px-2 py-1.5 rounded-xl border border-stone-200 dark:border-emerald-900/70 bg-white dark:bg-[#121C19] text-stone-800 dark:text-stone-100 text-[11px] font-semibold inline-flex items-center justify-center gap-1.5 transition-colors"
            >
              {isDark ? (
                <Sun className="w-3.5 h-3.5 text-amber-500 shrink-0" />
              ) : (
                <Moon className="w-3.5 h-3.5 text-emerald-700 shrink-0" />
              )}
              <span>{isDark ? 'লাইট মোড' : 'ডার্ক মোড'}</span>
            </button>

            <button
              type="button"
              onClick={onToggleAlarm}
              className={`min-h-[42px] px-2 py-1.5 rounded-xl border text-[11px] font-semibold inline-flex items-center justify-center gap-1.5 transition-colors ${
                alarmEnabled
                  ? 'border-emerald-300 dark:border-emerald-800 bg-emerald-700 text-white'
                  : 'border-stone-200 dark:border-emerald-900/70 bg-white dark:bg-[#121C19] text-stone-600 dark:text-stone-300'
              }`}
            >
              {alarmEnabled ? (
                <Bell className="w-3.5 h-3.5 shrink-0" />
              ) : (
                <BellOff className="w-3.5 h-3.5 shrink-0" />
              )}
              <span>{alarmEnabled ? 'এলার্ম চালু' : 'এলার্ম বন্ধ'}</span>
            </button>

            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenSettings();
              }}
              className="min-h-[42px] px-2 py-1.5 rounded-xl border border-stone-200 dark:border-emerald-900/70 bg-white dark:bg-[#121C19] text-stone-800 dark:text-stone-100 text-[11px] font-semibold inline-flex items-center justify-center gap-1.5 transition-colors"
            >
              <SlidersHorizontal className="w-3.5 h-3.5 text-emerald-700 dark:text-emerald-400 shrink-0" />
              <span>সেটিংস</span>
            </button>
          </div>
        </div>

        {/* Instant Feature Search Box */}
        <div className="relative">
          <Search className="w-4 h-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="ফিচার খুঁজুন... (যেমন: ক্বায়দা, হাদিস, যাকাত)"
            className="w-full min-h-[44px] pl-10 pr-10 py-2 rounded-xl border border-stone-200 dark:border-emerald-900/70 bg-stone-50 dark:bg-[#0F1815] text-sm text-stone-900 dark:text-stone-100 placeholder:text-stone-400 focus:outline-none focus:border-emerald-600"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              aria-label="সার্চ মুছুন"
              className="w-8 h-8 rounded-lg flex items-center justify-center text-stone-400 hover:text-stone-700 dark:hover:text-stone-200 absolute right-1.5 top-1/2 -translate-y-1/2"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* Pinned Favorite Features Section */}
        {!normalizedQuery && (
          <div className="space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 text-xs font-bold text-stone-800 dark:text-stone-200">
                <Pin className="w-3.5 h-3.5 text-emerald-700 dark:text-emerald-400" />
                <span>
                  প্রিয় ফিচার ({toBengaliDigits(pinnedItems.length)}/{toBengaliDigits(MAX_PINNED_TABS)})
                </span>
              </div>
              <button
                type="button"
                onClick={() => setIsEditingPins((e) => !e)}
                className={`min-h-[32px] px-2.5 rounded-lg border text-[11px] font-semibold transition-colors ${
                  isEditingPins
                    ? 'bg-emerald-700 border-emerald-700 text-white'
                    : 'border-stone-200 dark:border-emerald-900/70 bg-stone-50 dark:bg-[#0F1815] text-emerald-700 dark:text-emerald-300'
                }`}
              >
                {isEditingPins ? 'সম্পন্ন' : 'পিন বদলান'}
              </button>
            </div>

            {isEditingPins && (
              <p className="text-[11px] text-emerald-800 dark:text-emerald-300">
                নিচের যেকোনো ফিচারে ট্যাপ করে প্রিয় তালিকায় পিন বা আনপিন করুন।
              </p>
            )}

            {pinnedItems.length > 0 ? (
              <div className="grid grid-cols-3 gap-2.5">
                {pinnedItems.map((item) => renderTileButton(item, true))}
              </div>
            ) : (
              <p className="text-xs text-stone-500 dark:text-stone-400 py-2">
                এখনো কোনো প্রিয় ফিচার পিন করা হয়নি। “পিন বদলান” চাপ দিয়ে বেছে নিন।
              </p>
            )}
          </div>
        )}

        {/* All Features 3-Column Icon-Card Grid */}
        <div className="space-y-2.5">
          <div className="flex items-center justify-between text-xs font-bold text-stone-800 dark:text-stone-200">
            <span>{normalizedQuery ? 'খোঁজার ফলাফল' : 'সব ফিচার'}</span>
            <span className="text-[11px] font-normal text-stone-500 dark:text-stone-400 tabular-nums">
              {toBengaliDigits(filteredItems.length)}টি
            </span>
          </div>

          {filteredItems.length > 0 ? (
            <div className="grid grid-cols-3 gap-2.5">
              {filteredItems.map((item) => renderTileButton(item, false))}
            </div>
          ) : (
            <div className="rounded-2xl border border-stone-200 dark:border-emerald-950/60 bg-stone-50 dark:bg-[#0F1815] p-5 text-center text-xs text-stone-500 dark:text-stone-400">
              “{searchQuery}” নামে কোনো ফিচার পাওয়া যায়নি।
            </div>
          )}
        </div>

        {/* Install & Full Settings Footer */}
        <div className="space-y-2.5 pt-1">
          <PWAInstallButton onAction={onClose} />
          <button
            type="button"
            onClick={() => {
              onClose();
              onOpenSettings();
            }}
            className="w-full min-h-[46px] flex items-center justify-center gap-2 rounded-xl bg-stone-900 dark:bg-emerald-700 text-white text-sm font-medium"
          >
            <SlidersHorizontal className="w-4 h-4" />
            <span>ড্যাশবোর্ড ও এলার্ম সেটিংস</span>
          </button>
        </div>
      </div>
    </div>
  );
};
