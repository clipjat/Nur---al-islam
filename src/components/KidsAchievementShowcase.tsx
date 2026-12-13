import React, {useMemo, useState} from 'react';
import {
  ArrowUpCircle,
  Award,
  BookOpen,
  BookOpenCheck,
  Check,
  Compass,
  Crown,
  Droplets,
  Edit3,
  Flame,
  GraduationCap,
  Heart,
  HelpCircle,
  Lock,
  Medal,
  Moon,
  Share2,
  ShieldCheck,
  Sparkles,
  Star,
  Sun,
  Trash2,
  Trophy,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import {ShareCardPayload} from '../types/islamic';
import {toBengaliDigits} from '../utils/bengali';
import {
  KIDS_LEVEL_RANKS,
  KidsAchievementMedal,
  KidsAchievementSummary,
  KidsAvatarKey,
  KidsLevelRank,
  KidsProfileLeaderboardEntry,
  KidsQuizLeaderboardEntry,
  KidsSpecialTitle,
  MedalIconKey,
  MedalTier,
} from '../utils/kidsAchievements';

export type ShowcaseSection = 'all' | 'titles' | 'leaderboard' | 'medals';

export const KID_AVATAR_OPTIONS: {key: KidsAvatarKey; labelBn: string}[] = [
  {key: 'star', labelBn: 'তারা'},
  {key: 'crescent', labelBn: 'চাঁদ'},
  {key: 'book', labelBn: 'কুরআন'},
  {key: 'trophy', labelBn: 'ট্রফি'},
  {key: 'sparkles', labelBn: 'আলো'},
  {key: 'shield', labelBn: 'ঢাল'},
];

export function KidAvatarIcon({
  avatarKey,
  className = 'w-5 h-5',
}: {
  avatarKey: KidsAvatarKey;
  className?: string;
}) {
  switch (avatarKey) {
    case 'crescent':
      return <Moon className={className} />;
    case 'book':
      return <BookOpen className={className} />;
    case 'trophy':
      return <Trophy className={className} />;
    case 'sparkles':
      return <Sparkles className={className} />;
    case 'shield':
      return <ShieldCheck className={className} />;
    case 'star':
    default:
      return <Star className={className} />;
  }
}

export function MedalIcon({
  iconKey,
  className = 'w-5 h-5',
}: {
  iconKey: MedalIconKey;
  className?: string;
}) {
  switch (iconKey) {
    case 'sparkles':
      return <Sparkles className={className} />;
    case 'shield':
      return <ShieldCheck className={className} />;
    case 'book':
      return <BookOpenCheck className={className} />;
    case 'heart':
      return <Heart className={className} />;
    case 'droplets':
      return <Droplets className={className} />;
    case 'sunnah':
      return <Sun className={className} />;
    case 'compass':
      return <Compass className={className} />;
    case 'help':
      return <HelpCircle className={className} />;
    case 'trophy':
      return <Trophy className={className} />;
    case 'graduation':
      return <GraduationCap className={className} />;
    case 'flame':
      return <Flame className={className} />;
    case 'crown':
      return <Crown className={className} />;
    default:
      return <Award className={className} />;
  }
}

function getTierStyles(
  tier: MedalTier,
  unlocked: boolean
): {
  card: string;
  iconBox: string;
  tierLabel: string;
  tierText: string;
  bar: string;
  badgePill: string;
} {
  if (!unlocked) {
    return {
      card: 'border-stone-200/90 dark:border-emerald-950/70 bg-stone-50/70 dark:bg-[#0F1815]/80',
      iconBox: 'bg-stone-200/80 dark:bg-emerald-950/80 text-stone-500 dark:text-stone-400',
      tierLabel:
        tier === 'bronze'
          ? 'ব্রোঞ্জ'
          : tier === 'silver'
            ? 'রৌপ্য'
            : tier === 'gold'
              ? 'স্বর্ণ'
              : 'মরকত গৌরব',
      tierText: 'text-stone-500 dark:text-stone-400',
      bar: 'bg-emerald-600 dark:bg-emerald-500',
      badgePill: 'border-stone-200 dark:border-emerald-900 bg-stone-100 dark:bg-[#0F1815] text-stone-500 dark:text-stone-400',
    };
  }

  switch (tier) {
    case 'bronze':
      return {
        card: 'border-orange-300/90 dark:border-orange-800/70 bg-gradient-to-br from-orange-50/90 via-white to-amber-50/60 dark:from-[#1E1712] dark:via-[#121C19] dark:to-[#181511]',
        iconBox:
          'bg-orange-100 dark:bg-orange-950/70 text-orange-700 dark:text-orange-300 ring-2 ring-orange-300/70 dark:ring-orange-700/60',
        tierLabel: 'ব্রোঞ্জ',
        tierText: 'text-orange-700 dark:text-orange-300',
        bar: 'bg-orange-500',
        badgePill:
          'border-orange-300 dark:border-orange-800 bg-orange-50 dark:bg-orange-950/60 text-orange-800 dark:text-orange-200',
      };
    case 'silver':
      return {
        card: 'border-sky-300/90 dark:border-sky-800/70 bg-gradient-to-br from-sky-50/90 via-white to-slate-50 dark:from-[#121B22] dark:via-[#121C19] dark:to-[#111920]',
        iconBox:
          'bg-sky-100 dark:bg-sky-950/70 text-sky-700 dark:text-sky-300 ring-2 ring-sky-300/70 dark:ring-sky-700/60',
        tierLabel: 'রৌপ্য',
        tierText: 'text-sky-700 dark:text-sky-300',
        bar: 'bg-sky-500',
        badgePill:
          'border-sky-300 dark:border-sky-800 bg-sky-50 dark:bg-sky-950/60 text-sky-800 dark:text-sky-200',
      };
    case 'gold':
      return {
        card: 'border-amber-300 dark:border-amber-700/75 bg-gradient-to-br from-amber-50 via-white to-yellow-50/60 dark:from-[#211B10] dark:via-[#121C19] dark:to-[#1B180F]',
        iconBox:
          'bg-amber-100 dark:bg-amber-950/75 text-amber-700 dark:text-amber-300 ring-2 ring-amber-300/80 dark:ring-amber-600/70',
        tierLabel: 'স্বর্ণ',
        tierText: 'text-amber-700 dark:text-amber-300',
        bar: 'bg-amber-500',
        badgePill:
          'border-amber-300 dark:border-amber-700 bg-amber-50 dark:bg-amber-950/60 text-amber-800 dark:text-amber-200',
      };
    case 'emerald':
      return {
        card: 'border-emerald-400 dark:border-emerald-700/80 bg-gradient-to-br from-emerald-50 via-white to-amber-50/50 dark:from-[#0E231B] dark:via-[#121C19] dark:to-[#141F17]',
        iconBox:
          'bg-emerald-100 dark:bg-emerald-950/80 text-emerald-700 dark:text-emerald-300 ring-2 ring-emerald-400/75 dark:ring-emerald-600/75',
        tierLabel: 'গৌরব',
        tierText: 'text-emerald-700 dark:text-emerald-300',
        bar: 'bg-emerald-600',
        badgePill:
          'border-emerald-400 dark:border-emerald-700 bg-emerald-50 dark:bg-emerald-950/65 text-emerald-800 dark:text-emerald-200',
      };
  }
}

export const MedalUnlockCelebrationBanner: React.FC<{
  medals: KidsAchievementMedal[];
  dailyChestUnlocked?: boolean;
  upgradedLevel?: KidsLevelRank | null;
  unlockedTitle?: KidsSpecialTitle | null;
  onDismiss: () => void;
  onShareCard?: (payload: ShareCardPayload) => void;
}> = ({
  medals,
  dailyChestUnlocked = false,
  upgradedLevel = null,
  unlockedTitle = null,
  onDismiss,
  onShareCard,
}) => {
  if (medals.length === 0 && !dailyChestUnlocked && !upgradedLevel && !unlockedTitle) return null;

  const primaryMedal = medals[0];

  return (
    <div
      role="status"
      aria-live="polite"
      className="animate-noor-enter rounded-2xl border-2 border-amber-300 dark:border-amber-700/80 bg-gradient-to-r from-amber-50 via-white to-emerald-50 dark:from-[#1F1A10] dark:via-[#131F1B] dark:to-[#10211A] p-4 shadow-md"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-start gap-3">
          <div className="w-11 h-11 rounded-2xl bg-amber-100 dark:bg-amber-950/75 text-amber-600 dark:text-amber-300 flex items-center justify-center shrink-0 ring-2 ring-amber-300/80 dark:ring-amber-700/70">
            {upgradedLevel ? (
              <ArrowUpCircle className="w-6 h-6" />
            ) : unlockedTitle ? (
              <MedalIcon iconKey={unlockedTitle.icon} className="w-6 h-6" />
            ) : primaryMedal ? (
              <MedalIcon iconKey={primaryMedal.icon} className="w-6 h-6" />
            ) : (
              <Trophy className="w-6 h-6" />
            )}
          </div>
          <div className="space-y-1">
            <p className="text-[11px] font-bold text-amber-700 dark:text-amber-300">
              {upgradedLevel
                ? 'মাশাআল্লাহ! নতুন লেভেলে উন্নীত হয়েছ'
                : unlockedTitle
                  ? 'নতুন বিশেষ টাইটেল ও ব্যাজ আনলক!'
                  : 'মাশাআল্লাহ! নতুন অর্জন আনলক হয়েছে'}
            </p>
            {upgradedLevel && (
              <h3 className="text-sm sm:text-base font-bold text-stone-900 dark:text-stone-100">
                স্তর {toBengaliDigits(upgradedLevel.levelNo)}: {upgradedLevel.titleBn} (
                {upgradedLevel.badgeLabelBn})
              </h3>
            )}
            {unlockedTitle && (
              <h3 className="text-sm sm:text-base font-bold text-stone-900 dark:text-stone-100">
                {unlockedTitle.titleBn} · {unlockedTitle.badgeBn}
              </h3>
            )}
            {primaryMedal && (
              <h3 className="text-sm sm:text-base font-bold text-stone-900 dark:text-stone-100">
                {primaryMedal.titleBn}
                {medals.length > 1
                  ? ` (+আরও ${toBengaliDigits(medals.length - 1)}টি মেডেল)`
                  : ''}
              </h3>
            )}
            {dailyChestUnlocked && (
              <p className="text-xs font-semibold text-emerald-700 dark:text-emerald-300">
                আজকের ৩টি চ্যালেঞ্জ সম্পূর্ণ! +২৫ বোনাস পয়েন্ট ও +২ তারা যোগ হয়েছে।
              </p>
            )}
            {(primaryMedal || unlockedTitle || upgradedLevel) && (
              <p className="text-xs text-stone-600 dark:text-stone-300">
                {upgradedLevel
                  ? upgradedLevel.subtitleBn
                  : unlockedTitle
                    ? unlockedTitle.descriptionBn
                    : primaryMedal?.descriptionBn}
              </p>
            )}
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          {(primaryMedal || upgradedLevel || unlockedTitle) && onShareCard && (
            <button
              type="button"
              onClick={() =>
                onShareCard({
                  badge: upgradedLevel
                    ? `লেভেল ${toBengaliDigits(upgradedLevel.levelNo)} · ${upgradedLevel.titleBn}`
                    : unlockedTitle
                      ? `বিশেষ টাইটেল · ${unlockedTitle.titleBn}`
                      : `অর্জিত মেডেল · ${primaryMedal?.titleBn ?? ''}`,
                  bangla: upgradedLevel
                    ? `আলহামদুলিল্লাহ! ছোটদের ইসলামি শিক্ষায় স্তর ${toBengaliDigits(
                        upgradedLevel.levelNo
                      )} (${upgradedLevel.titleBn}) অর্জন করেছি!`
                    : unlockedTitle
                      ? `আলহামদুলিল্লাহ! স্টার ও মেডেল দিয়ে “${unlockedTitle.titleBn}” টাইটেল ও ব্যাজ আনলক করেছি!`
                      : `আলহামদুলিল্লাহ! “${primaryMedal?.titleBn ?? ''}” অর্জন সম্পন্ন করেছি — ${
                          primaryMedal?.criteriaBn ?? ''
                        }`,
                  reference: 'ছোটদের ইসলামি শিক্ষা ও কুইজ · Nur - al islam',
                })
              }
              className="min-h-[36px] px-3 py-1.5 rounded-xl border border-emerald-300 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/60 text-xs font-semibold text-emerald-800 dark:text-emerald-300 inline-flex items-center gap-1"
            >
              <Share2 className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">শেয়ার</span>
            </button>
          )}
          <button
            type="button"
            onClick={onDismiss}
            aria-label="বার্তা বন্ধ করুন"
            className="w-9 h-9 rounded-xl border border-stone-200 dark:border-emerald-900/70 bg-white/80 dark:bg-[#0F1815] text-stone-500 dark:text-stone-300 flex items-center justify-center hover:text-stone-800 dark:hover:text-white"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
};

export const KidsAchievementShowcase: React.FC<{
  summary: KidsAchievementSummary;
  playerName: string;
  playerAvatar: KidsAvatarKey;
  profileBoard: KidsProfileLeaderboardEntry[];
  quizBoard: KidsQuizLeaderboardEntry[];
  activeSection?: ShowcaseSection;
  onSectionChange?: (section: ShowcaseSection) => void;
  onUpgradeLevel: () => void;
  onUnlockOrEquipTitle: (titleId: string) => void;
  onUpdateIdentity: (name: string, avatar: KidsAvatarKey) => void;
  onSwitchOrAddProfile: (name: string, avatar: KidsAvatarKey) => void;
  onClearQuizBoard: () => void;
  onShareCard?: (payload: ShareCardPayload) => void;
  onJumpToMission?: (missionId: 'habits' | 'learning' | 'quiz') => void;
}> = ({
  summary,
  playerName,
  playerAvatar,
  profileBoard,
  quizBoard,
  activeSection: controlledSection,
  onSectionChange,
  onUpgradeLevel,
  onUnlockOrEquipTitle,
  onUpdateIdentity,
  onSwitchOrAddProfile,
  onClearQuizBoard,
  onShareCard,
  onJumpToMission,
}) => {
  const [internalSection, setInternalSection] = useState<ShowcaseSection>('all');
  const section = controlledSection ?? internalSection;
  const setSection = (next: ShowcaseSection) => {
    setInternalSection(next);
    onSectionChange?.(next);
  };

  const [medalFilter, setMedalFilter] = useState<'all' | 'unlocked' | 'locked'>('all');
  const [boardTab, setBoardTab] = useState<'overall' | 'quiz'>('overall');
  const [quizSort, setQuizSort] = useState<'top' | 'recent'>('top');
  const [confirmClearQuiz, setConfirmClearQuiz] = useState(false);

  // Identity edit & sibling switch inline controls
  const [identityMode, setIdentityMode] = useState<'none' | 'rename' | 'add'>('none');
  const [draftName, setDraftName] = useState(playerName);
  const [draftAvatar, setDraftAvatar] = useState<KidsAvatarKey>(playerAvatar);

  const visibleMedals = useMemo(() => {
    if (medalFilter === 'unlocked') return summary.medals.filter((m) => m.unlocked);
    if (medalFilter === 'locked') return summary.medals.filter((m) => !m.unlocked);
    return summary.medals;
  }, [summary.medals, medalFilter]);

  const sortedProfiles = useMemo(() => {
    return [...profileBoard].sort((a, b) => {
      if (b.totalPoints !== a.totalPoints) return b.totalPoints - a.totalPoints;
      if (b.totalStars !== a.totalStars) return b.totalStars - a.totalStars;
      if (b.unlockedMedalCount !== a.unlockedMedalCount) {
        return b.unlockedMedalCount - a.unlockedMedalCount;
      }
      return b.updatedAt - a.updatedAt;
    });
  }, [profileBoard]);

  const sortedQuizBoard = useMemo(() => {
    const copy = [...quizBoard];
    if (quizSort === 'recent') {
      return copy.sort((a, b) => b.completedAt - a.completedAt);
    }
    return copy.sort((a, b) => {
      if (b.accuracy !== a.accuracy) return b.accuracy - a.accuracy;
      if (b.score !== a.score) return b.score - a.score;
      if (b.maxStreak !== a.maxStreak) return b.maxStreak - a.maxStreak;
      return b.completedAt - a.completedAt;
    });
  }, [quizBoard, quizSort]);

  const readyTitlesCount = useMemo(
    () => summary.specialTitles.filter((t) => t.canUnlockNow).length,
    [summary.specialTitles]
  );
  const unlockedTitlesCount = useMemo(
    () => summary.specialTitles.filter((t) => t.unlocked).length,
    [summary.specialTitles]
  );

  const activeProfileKey = (playerName.trim() || 'সোনামণি').toLowerCase().replace(/\s+/g, ' ');
  const activeRankIndex = sortedProfiles.findIndex((p) => p.profileKey === activeProfileKey);

  const openIdentityForm = (mode: 'rename' | 'add') => {
    if (identityMode === mode) {
      setIdentityMode('none');
      return;
    }
    setIdentityMode(mode);
    if (mode === 'rename') {
      setDraftName(playerName);
      setDraftAvatar(playerAvatar);
    } else {
      setDraftName('');
      setDraftAvatar('crescent');
    }
  };

  const handleSubmitIdentity = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = draftName.trim();
    if (!cleaned) return;
    if (identityMode === 'rename') {
      onUpdateIdentity(cleaned, draftAvatar);
    } else if (identityMode === 'add') {
      onSwitchOrAddProfile(cleaned, draftAvatar);
    }
    setIdentityMode('none');
  };

  const showOverview = section === 'all';
  const showTitles = section === 'all' || section === 'titles';
  const showLeaderboard = section === 'all' || section === 'leaderboard';
  const showMedals = section === 'all' || section === 'medals';

  return (
    <div className="space-y-5">
      {/* Sub-navigation bar inside Achievements & Leaderboard */}
      <div className="flex flex-wrap items-center gap-2 rounded-2xl border border-stone-200/90 dark:border-emerald-900/70 bg-white dark:bg-[#121C19] p-2">
        {(
          [
            {id: 'all', label: 'সব একসাথে'},
            {
              id: 'titles',
              label: `বিশেষ টাইটেল (${toBengaliDigits(unlockedTitlesCount)}/${toBengaliDigits(
                summary.specialTitles.length
              )})`,
              badge: readyTitlesCount > 0 ? `+${toBengaliDigits(readyTitlesCount)}` : null,
            },
            {
              id: 'leaderboard',
              label: `লিডারবোর্ড (${toBengaliDigits(sortedProfiles.length)})`,
            },
            {
              id: 'medals',
              label: `মেডেল (${toBengaliDigits(summary.unlockedMedalCount)}/${toBengaliDigits(
                summary.medals.length
              )})`,
            },
          ] as {id: ShowcaseSection; label: string; badge?: string | null}[]
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setSection(tab.id)}
            className={`min-h-[40px] px-3.5 py-1.5 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 transition-colors tabular-nums ${
              section === tab.id
                ? 'bg-emerald-700 text-white shadow-sm'
                : 'text-stone-700 dark:text-stone-200 hover:bg-stone-100 dark:hover:bg-[#0F1815]'
            }`}
          >
            <span>{tab.label}</span>
            {tab.badge && (
              <span className="px-1.5 py-0.5 rounded-md bg-amber-400 text-stone-950 text-[10px] font-bold">
                {tab.badge}
              </span>
            )}
          </button>
        ))}
      </div>

      {/* Level Ladder, Active Special Title & Upgrade Card */}
      <section className="rounded-2xl border border-amber-200/85 dark:border-emerald-900/75 bg-gradient-to-br from-amber-50/80 via-white to-emerald-50/70 dark:from-[#14221C] dark:via-[#121C19] dark:to-[#1B1A12] p-4 sm:p-5 space-y-4 shadow-sm">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex items-start gap-3">
            <div className="w-12 h-12 rounded-2xl bg-amber-100 dark:bg-amber-950/70 text-amber-700 dark:text-amber-300 flex items-center justify-center shrink-0 ring-2 ring-amber-300/70 dark:ring-amber-700/60">
              <KidAvatarIcon avatarKey={playerAvatar} className="w-6 h-6" />
            </div>
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-[11px] font-bold text-amber-700 dark:text-amber-300">
                  {playerName} · স্তর {toBengaliDigits(summary.level.levelNo)}
                </span>
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md border border-emerald-300 dark:border-emerald-700 bg-emerald-50 dark:bg-emerald-950/60 text-[11px] font-bold text-emerald-800 dark:text-emerald-200">
                  <MedalIcon iconKey={summary.equippedTitle.icon} className="w-3 h-3" />
                  <span>{summary.equippedTitle.titleBn}</span>
                </span>
              </div>
              <h2 className="text-lg font-bold text-stone-900 dark:text-stone-100">
                {summary.level.titleBn}
              </h2>
              <p className="text-xs text-stone-600 dark:text-stone-300">
                ব্যাজ: <strong className="text-stone-800 dark:text-stone-200">{summary.level.badgeLabelBn}</strong> ·{' '}
                {summary.level.subtitleBn}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {activeRankIndex >= 0 && (
              <button
                type="button"
                onClick={() => setSection('leaderboard')}
                className="min-h-[38px] px-3 py-1.5 rounded-xl border border-amber-300 dark:border-amber-800/70 bg-amber-50 dark:bg-amber-950/40 text-xs font-bold text-amber-800 dark:text-amber-200 inline-flex items-center gap-1.5 tabular-nums"
              >
                <Trophy className="w-3.5 h-3.5" />
                <span>র‍্যাংক #{toBengaliDigits(activeRankIndex + 1)}</span>
              </button>
            )}
            {onShareCard && (
              <button
                type="button"
                onClick={() =>
                  onShareCard({
                    badge: `স্তর ${toBengaliDigits(summary.level.levelNo)} · ${
                      summary.equippedTitle.titleBn
                    }`,
                    bangla: `আলহামদুলিল্লাহ! ${playerName} ছোটদের ইসলামি শিক্ষা ও কুইজে ${toBengaliDigits(
                      summary.totalPoints
                    )} পয়েন্ট, ${toBengaliDigits(summary.totalStars)}টি তারা এবং ${toBengaliDigits(
                      summary.unlockedMedalCount
                    )}টি মেডেল অর্জন করেছে।`,
                    reference: 'Nur - al islam · অর্জন ও লিডারবোর্ড',
                  })
                }
                className="min-h-[38px] px-3.5 py-1.5 rounded-xl border border-emerald-300 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/60 text-xs font-semibold text-emerald-800 dark:text-emerald-300 inline-flex items-center gap-1.5"
              >
                <Share2 className="w-3.5 h-3.5" />
                <span>অর্জন শেয়ার</span>
              </button>
            )}
          </div>
        </div>

        {/* Celebratory Level Upgrade Action Card when eligible */}
        {summary.canUpgradeLevel && (
          <div className="rounded-2xl border-2 border-emerald-400 dark:border-emerald-600 bg-gradient-to-r from-emerald-50 via-white to-amber-50 dark:from-[#0E261E] dark:via-[#121F1A] dark:to-[#1E1A0E] p-3.5 sm:p-4 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-xl bg-emerald-600 text-white flex items-center justify-center shrink-0">
                <ArrowUpCircle className="w-5 h-5" />
              </div>
              <div className="space-y-0.5">
                <p className="text-xs font-bold text-emerald-800 dark:text-emerald-300">
                  নতুন লেভেল আপগ্রেডের জন্য প্রস্তুত!
                </p>
                <p className="text-sm font-bold text-stone-900 dark:text-stone-100">
                  স্তর {toBengaliDigits(summary.eligibleLevel.levelNo)}: {summary.eligibleLevel.titleBn}{' '}
                  ({summary.eligibleLevel.badgeLabelBn})
                </p>
                <p className="text-xs text-stone-600 dark:text-stone-300">
                  অর্জিত পয়েন্ট, স্টার ও মেডেল দিয়ে এখনই তোমার লেভেল আপগ্রেড করে নাও!
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onUpgradeLevel}
              className="min-h-[44px] px-4 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs sm:text-sm font-bold inline-flex items-center gap-1.5 shadow-sm transition-colors"
            >
              <ArrowUpCircle className="w-4 h-4" />
              <span>লেভেল {toBengaliDigits(summary.eligibleLevel.levelNo)}-এ আপগ্রেড করুন</span>
            </button>
          </div>
        )}

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
          <div className="rounded-xl border border-stone-200/80 dark:border-emerald-900/60 bg-white/90 dark:bg-[#0F1815] p-3">
            <p className="text-[11px] font-medium text-stone-500 dark:text-stone-400">মোট পয়েন্ট</p>
            <p className="text-lg font-bold text-emerald-700 dark:text-emerald-300 tabular-nums mt-0.5">
              {toBengaliDigits(summary.totalPoints)}
            </p>
          </div>
          <div className="rounded-xl border border-stone-200/80 dark:border-emerald-900/60 bg-white/90 dark:bg-[#0F1815] p-3">
            <p className="text-[11px] font-medium text-stone-500 dark:text-stone-400">অর্জিত তারা</p>
            <p className="text-lg font-bold text-amber-600 dark:text-amber-300 tabular-nums mt-0.5 inline-flex items-center gap-1">
              <Star className="w-4 h-4 fill-current" />
              <span>{toBengaliDigits(summary.totalStars)}টি</span>
            </p>
          </div>
          <div className="rounded-xl border border-stone-200/80 dark:border-emerald-900/60 bg-white/90 dark:bg-[#0F1815] p-3">
            <p className="text-[11px] font-medium text-stone-500 dark:text-stone-400">অর্জিত মেডেল</p>
            <p className="text-lg font-bold text-stone-900 dark:text-stone-100 tabular-nums mt-0.5">
              {toBengaliDigits(summary.unlockedMedalCount)} / {toBengaliDigits(summary.medals.length)}
            </p>
          </div>
          <div className="rounded-xl border border-stone-200/80 dark:border-emerald-900/60 bg-white/90 dark:bg-[#0F1815] p-3">
            <p className="text-[11px] font-medium text-stone-500 dark:text-stone-400">
              পড়ালেখার স্ট্রিক
            </p>
            <p className="text-lg font-bold text-orange-600 dark:text-orange-300 tabular-nums mt-0.5 inline-flex items-center gap-1">
              <Flame className="w-4 h-4" />
              <span>{toBengaliDigits(summary.currentStreak)} দিন</span>
            </p>
          </div>
        </div>

        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="font-medium text-stone-700 dark:text-stone-300">
              {summary.nextUpgradeLevel
                ? `পরবর্তী স্তর “${summary.nextUpgradeLevel.titleBn}” পেতে আর ${toBengaliDigits(
                    summary.pointsToNextLevel
                  )} পয়েন্ট (অথবা ${toBengaliDigits(summary.nextUpgradeLevel.reqStars)}★ ও ${toBengaliDigits(
                    summary.nextUpgradeLevel.reqMedals
                  )}টি মেডেল) প্রয়োজন`
                : 'মাশাআল্লাহ! তুমি সর্বোচ্চ স্তরে পৌঁছে গেছ'}
            </span>
            <span className="font-bold text-emerald-700 dark:text-emerald-300 tabular-nums">
              {toBengaliDigits(summary.levelProgressPct)}%
            </span>
          </div>
          <div className="h-2.5 rounded-full bg-stone-200/80 dark:bg-emerald-950 overflow-hidden">
            <div
              className="h-full rounded-full bg-gradient-to-r from-emerald-600 to-amber-500 transition-all duration-300"
              style={{width: `${summary.levelProgressPct}%`}}
            />
          </div>
        </div>

        {/* 6 Level Upgrade Ladder */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2 pt-1">
          {KIDS_LEVEL_RANKS.map((rank) => {
            const isUpgraded = summary.level.levelNo >= rank.levelNo;
            const isCurrent = summary.level.levelNo === rank.levelNo;
            const isReadyToUpgrade =
              !isUpgraded && summary.eligibleLevel.levelNo >= rank.levelNo;
            return (
              <div
                key={rank.levelNo}
                className={`rounded-xl border p-2.5 space-y-1 transition-colors ${
                  isCurrent
                    ? 'border-amber-400 bg-amber-50/90 dark:bg-amber-950/35'
                    : isReadyToUpgrade
                      ? 'border-emerald-500 bg-emerald-50/80 dark:bg-emerald-950/45 ring-1 ring-emerald-400/60'
                      : isUpgraded
                        ? 'border-emerald-300/80 dark:border-emerald-800/70 bg-emerald-50/40 dark:bg-emerald-950/20'
                        : 'border-stone-200/75 dark:border-emerald-950/70 bg-white/60 dark:bg-[#0F1815]/60 opacity-80'
                }`}
              >
                <div className="flex items-center justify-between gap-1">
                  <p className="text-[10px] font-bold text-stone-500 dark:text-stone-400 tabular-nums">
                    স্তর {toBengaliDigits(rank.levelNo)}
                  </p>
                  {isCurrent ? (
                    <span className="text-[10px] font-bold text-amber-700 dark:text-amber-300">
                      সক্রিয়
                    </span>
                  ) : isReadyToUpgrade ? (
                    <span className="text-[10px] font-bold text-emerald-700 dark:text-emerald-300">
                      প্রস্তুত
                    </span>
                  ) : isUpgraded ? (
                    <Check className="w-3 h-3 text-emerald-600 dark:text-emerald-400" />
                  ) : (
                    <Lock className="w-3 h-3 text-stone-400" />
                  )}
                </div>
                <p className="text-xs font-bold text-stone-900 dark:text-stone-100 leading-snug">
                  {rank.titleBn}
                </p>
                <p className="text-[10px] text-stone-500 dark:text-stone-400 tabular-nums">
                  {toBengaliDigits(rank.minPoints)}+ পয়েন্ট · {toBengaliDigits(rank.reqStars)}★ ·{' '}
                  {toBengaliDigits(rank.reqMedals)} মেডেল
                </p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Special Titles & Display Badges Unlock Vault */}
      {showTitles && (
        <section className="rounded-2xl border border-stone-200/90 dark:border-emerald-950/70 bg-white dark:bg-[#121C19] p-4 sm:p-5 space-y-4 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-base sm:text-lg font-bold text-stone-900 dark:text-stone-100">
                বিশেষ টাইটেল ও ব্যাজ আনলক ({toBengaliDigits(unlockedTitlesCount)}/
                {toBengaliDigits(summary.specialTitles.length)})
              </h3>
              <p className="text-xs text-stone-500 dark:text-stone-400">
                অর্জিত স্টার (★) ও মেডেল দিয়ে নতুন টাইটেল আনলক করুন এবং লিডারবোর্ডে প্রদর্শনের জন্য সেট করুন (স্টার/মেডেল কমে না)
              </p>
            </div>
            <span className="text-xs font-bold tabular-nums px-3 py-1 rounded-xl border border-amber-300/80 dark:border-amber-800/70 bg-amber-50 dark:bg-amber-950/40 text-amber-800 dark:text-amber-200">
              তোমার সংগ্রহ: {toBengaliDigits(summary.totalStars)}★ ·{' '}
              {toBengaliDigits(summary.unlockedMedalCount)} মেডেল
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
            {summary.specialTitles.map((title) => {
              const styles = getTierStyles(title.tier, title.unlocked || title.canUnlockNow);
              const starsMet = summary.totalStars >= title.reqStars;
              const medalsMet = summary.unlockedMedalCount >= title.reqMedals;
              const missingStars = Math.max(0, title.reqStars - summary.totalStars);
              const missingMedals = Math.max(0, title.reqMedals - summary.unlockedMedalCount);

              return (
                <article
                  key={title.id}
                  className={`rounded-2xl border p-4 flex flex-col justify-between gap-3 transition-colors ${
                    title.equipped
                      ? 'border-emerald-500 dark:border-emerald-500 ring-2 ring-emerald-400/40 bg-gradient-to-br from-emerald-50/90 via-white to-amber-50/40 dark:from-[#0F241C] dark:via-[#121C19] dark:to-[#181A12]'
                      : title.canUnlockNow
                        ? 'border-amber-400 dark:border-amber-600 bg-gradient-to-br from-amber-50/95 via-white to-emerald-50/40 dark:from-[#211A0E] dark:via-[#121C19] dark:to-[#102019]'
                        : styles.card
                  }`}
                >
                  <div className="space-y-2.5">
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-start gap-2.5">
                        <div
                          className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${styles.iconBox}`}
                        >
                          <MedalIcon iconKey={title.icon} className="w-5 h-5" />
                        </div>
                        <div>
                          <p className={`text-[10px] font-bold ${styles.tierText}`}>
                            {styles.tierLabel} ব্যাজ · {title.badgeBn}
                          </p>
                          <h4 className="text-sm font-bold text-stone-900 dark:text-stone-100 leading-snug">
                            {title.titleBn}
                          </h4>
                        </div>
                      </div>
                    </div>

                    <p className="text-xs text-stone-600 dark:text-stone-300 leading-relaxed">
                      {title.descriptionBn}
                    </p>
                  </div>

                  <div className="space-y-2.5 pt-2 border-t border-stone-200/70 dark:border-emerald-950/60">
                    <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-semibold tabular-nums">
                      <span
                        className={`px-2 py-0.5 rounded-md border ${
                          starsMet
                            ? 'border-emerald-300 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300'
                            : 'border-stone-200 dark:border-emerald-950 bg-stone-50 dark:bg-[#0F1815] text-stone-600 dark:text-stone-400'
                        }`}
                      >
                        {toBengaliDigits(title.reqStars)}★ {starsMet ? '✓' : ''}
                      </span>
                      <span
                        className={`px-2 py-0.5 rounded-md border ${
                          medalsMet
                            ? 'border-emerald-300 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300'
                            : 'border-stone-200 dark:border-emerald-950 bg-stone-50 dark:bg-[#0F1815] text-stone-600 dark:text-stone-400'
                        }`}
                      >
                        {toBengaliDigits(title.reqMedals)} মেডেল {medalsMet ? '✓' : ''}
                      </span>
                    </div>

                    {title.equipped ? (
                      <div className="min-h-[40px] px-3 py-2 rounded-xl bg-emerald-700 text-white text-xs font-bold flex items-center justify-center gap-1.5">
                        <Check className="w-4 h-4" />
                        <span>সক্রিয় টাইটেল (ব্যবহৃত)</span>
                      </div>
                    ) : title.unlocked ? (
                      <button
                        type="button"
                        onClick={() => onUnlockOrEquipTitle(title.id)}
                        className="w-full min-h-[40px] px-3 py-2 rounded-xl border border-emerald-400 dark:border-emerald-700 bg-emerald-50 dark:bg-emerald-950/50 hover:bg-emerald-100 dark:hover:bg-emerald-900/60 text-emerald-800 dark:text-emerald-200 text-xs font-bold transition-colors"
                      >
                        এই টাইটেল ব্যবহার করুন
                      </button>
                    ) : title.canUnlockNow ? (
                      <button
                        type="button"
                        onClick={() => onUnlockOrEquipTitle(title.id)}
                        className="w-full min-h-[40px] px-3 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 shadow-sm transition-colors"
                      >
                        <Sparkles className="w-3.5 h-3.5" />
                        <span>আনলক ও সেট করুন</span>
                      </button>
                    ) : (
                      <div className="min-h-[40px] px-3 py-2 rounded-xl border border-stone-200 dark:border-emerald-950 bg-stone-100/80 dark:bg-[#0F1815] text-stone-500 dark:text-stone-400 text-[11px] font-medium flex items-center justify-center gap-1.5 text-center tabular-nums">
                        <Lock className="w-3.5 h-3.5 shrink-0" />
                        <span>
                          আর{' '}
                          {missingStars > 0 ? `${toBengaliDigits(missingStars)}★` : ''}
                          {missingStars > 0 && missingMedals > 0 ? ' ও ' : ''}
                          {missingMedals > 0
                            ? `${toBengaliDigits(missingMedals)}টি মেডেল`
                            : ''}{' '}
                          লাগবে
                        </span>
                      </div>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        </section>
      )}

      {/* Kids Leaderboard (Overall Ranking & Quiz Scoreboard) */}
      {showLeaderboard && (
        <section className="rounded-2xl border border-stone-200/90 dark:border-emerald-950/70 bg-white dark:bg-[#121C19] p-4 sm:p-5 space-y-4 shadow-sm">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h3 className="text-base sm:text-lg font-bold text-stone-900 dark:text-stone-100 inline-flex items-center gap-2">
                <Trophy className="w-5 h-5 text-amber-500" />
                <span>ছোটদের ইসলামি লিডারবোর্ড</span>
              </h3>
              <p className="text-xs text-stone-500 dark:text-stone-400 mt-0.5">
                পরিবারের ভাই-বোন বা বন্ধুদের প্রোফাইল যোগ করে একসাথে পয়েন্ট, স্টার ও কুইজের সুস্থ প্রতিযোগিতা করুন
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => openIdentityForm('rename')}
                className="min-h-[38px] px-3 py-1.5 rounded-xl border border-stone-200 dark:border-emerald-900/70 bg-stone-50 dark:bg-[#0F1815] text-xs font-semibold text-stone-700 dark:text-stone-200 inline-flex items-center gap-1.5"
              >
                <Edit3 className="w-3.5 h-3.5" />
                <span>নাম/আইকন বদলান</span>
              </button>
              <button
                type="button"
                onClick={() => openIdentityForm('add')}
                className="min-h-[38px] px-3 py-1.5 rounded-xl border border-emerald-300 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/60 text-xs font-semibold text-emerald-800 dark:text-emerald-200 inline-flex items-center gap-1.5"
              >
                <UserPlus className="w-3.5 h-3.5" />
                <span>+ নতুন শিক্ষার্থী</span>
              </button>
            </div>
          </div>

          {/* Inline Rename / Add Sibling Profile Drawer */}
          {identityMode !== 'none' && (
            <form
              onSubmit={handleSubmitIdentity}
              className="rounded-xl border border-emerald-200 dark:border-emerald-800/80 bg-emerald-50/50 dark:bg-[#0F1815] p-3.5 space-y-3"
            >
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-bold text-emerald-800 dark:text-emerald-300">
                  {identityMode === 'rename'
                    ? 'বর্তমান শিক্ষার্থীর নাম ও আইকন পরিবর্তন করুন'
                    : 'নতুন শিক্ষার্থীর প্রোফাইল শুরু করুন (আগের জনের অগ্রগতি সংরক্ষিত থাকবে)'}
                </p>
                <button
                  type="button"
                  onClick={() => setIdentityMode('none')}
                  aria-label="বন্ধ করুন"
                  className="text-stone-400 hover:text-stone-700 dark:hover:text-stone-200"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="flex flex-col sm:flex-row gap-2.5">
                <input
                  type="text"
                  value={draftName}
                  onChange={(e) => setDraftName(e.target.value)}
                  maxLength={28}
                  placeholder="শিক্ষার্থীর নাম লিখুন (যেমন: আয়েশা, উমর)"
                  className="flex-1 min-h-[44px] px-3.5 py-2 rounded-xl border border-stone-200 dark:border-emerald-900 bg-white dark:bg-[#121C19] text-sm text-stone-900 dark:text-stone-100 focus:outline-none focus:border-emerald-600"
                />
                <button
                  type="submit"
                  className="min-h-[44px] px-4 py-2 rounded-xl bg-emerald-700 text-white text-xs sm:text-sm font-bold shrink-0"
                >
                  {identityMode === 'rename' ? 'সংরক্ষণ করুন' : 'প্রোফাইল চালু করুন'}
                </button>
              </div>
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-[11px] font-semibold text-stone-500 dark:text-stone-400 mr-1">
                  অ্যাভাটার:
                </span>
                {KID_AVATAR_OPTIONS.map((opt) => (
                  <button
                    key={opt.key}
                    type="button"
                    onClick={() => setDraftAvatar(opt.key)}
                    className={`min-h-[34px] px-2.5 py-1 rounded-lg border text-xs font-semibold inline-flex items-center gap-1 transition-colors ${
                      draftAvatar === opt.key
                        ? 'border-amber-500 bg-amber-50 dark:bg-amber-950/50 text-amber-800 dark:text-amber-200'
                        : 'border-stone-200 dark:border-emerald-900/70 bg-white dark:bg-[#121C19] text-stone-600 dark:text-stone-300'
                    }`}
                  >
                    <KidAvatarIcon avatarKey={opt.key} className="w-3.5 h-3.5" />
                    <span>{opt.labelBn}</span>
                  </button>
                ))}
              </div>
            </form>
          )}

          {/* Quick Sibling Profile Switcher */}
          {sortedProfiles.length > 1 && (
            <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
              <span className="text-[11px] font-semibold text-stone-500 dark:text-stone-400 inline-flex items-center gap-1 mr-1">
                <Users className="w-3.5 h-3.5" />
                <span>সক্রিয় শিক্ষার্থী পরিবর্তন:</span>
              </span>
              {sortedProfiles.map((profile) => {
                const isActive = profile.profileKey === activeProfileKey;
                return (
                  <button
                    key={profile.profileKey}
                    type="button"
                    disabled={isActive}
                    onClick={() =>
                      onSwitchOrAddProfile(profile.playerName, profile.playerAvatar)
                    }
                    className={`min-h-[34px] px-3 py-1 rounded-xl border text-xs font-semibold inline-flex items-center gap-1.5 transition-colors ${
                      isActive
                        ? 'border-emerald-600 bg-emerald-700 text-white'
                        : 'border-stone-200 dark:border-emerald-900/70 bg-stone-50 dark:bg-[#0F1815] text-stone-700 dark:text-stone-200 hover:border-emerald-500'
                    }`}
                  >
                    <KidAvatarIcon avatarKey={profile.playerAvatar} className="w-3.5 h-3.5" />
                    <span>{profile.playerName}</span>
                  </button>
                );
              })}
            </div>
          )}

          {/* Mode Toggle: Overall vs Quiz Rounds */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="inline-flex p-1 rounded-xl bg-stone-100 dark:bg-[#0F1815] border border-stone-200 dark:border-emerald-900/70">
              <button
                type="button"
                onClick={() => setBoardTab('overall')}
                className={`min-h-[36px] px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                  boardTab === 'overall'
                    ? 'bg-emerald-700 text-white shadow-sm'
                    : 'text-stone-700 dark:text-stone-300'
                }`}
              >
                সামগ্রিক র‍্যাংকিং ({toBengaliDigits(sortedProfiles.length)})
              </button>
              <button
                type="button"
                onClick={() => setBoardTab('quiz')}
                className={`min-h-[36px] px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                  boardTab === 'quiz'
                    ? 'bg-emerald-700 text-white shadow-sm'
                    : 'text-stone-700 dark:text-stone-300'
                }`}
              >
                কুইজ স্কোরবোর্ড ({toBengaliDigits(sortedQuizBoard.length)})
              </button>
            </div>

            {boardTab === 'quiz' && sortedQuizBoard.length > 0 && (
              <div className="flex flex-wrap items-center gap-2">
                <div className="inline-flex p-1 rounded-xl bg-stone-100 dark:bg-[#0F1815] border border-stone-200 dark:border-emerald-900/70">
                  <button
                    type="button"
                    onClick={() => setQuizSort('top')}
                    className={`min-h-[32px] px-2.5 py-1 rounded-lg text-[11px] font-semibold ${
                      quizSort === 'top'
                        ? 'bg-amber-600 text-white'
                        : 'text-stone-600 dark:text-stone-300'
                    }`}
                  >
                    সেরা স্কোর
                  </button>
                  <button
                    type="button"
                    onClick={() => setQuizSort('recent')}
                    className={`min-h-[32px] px-2.5 py-1 rounded-lg text-[11px] font-semibold ${
                      quizSort === 'recent'
                        ? 'bg-amber-600 text-white'
                        : 'text-stone-600 dark:text-stone-300'
                    }`}
                  >
                    সাম্প্রতিক
                  </button>
                </div>

                {!confirmClearQuiz ? (
                  <button
                    type="button"
                    onClick={() => setConfirmClearQuiz(true)}
                    className="min-h-[34px] px-2.5 py-1 rounded-xl border border-rose-200 dark:border-rose-900/70 text-[11px] font-semibold text-rose-700 dark:text-rose-300 inline-flex items-center gap-1"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>স্কোরবোর্ড মুছুন</span>
                  </button>
                ) : (
                  <div className="inline-flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        onClearQuizBoard();
                        setConfirmClearQuiz(false);
                      }}
                      className="min-h-[34px] px-2.5 py-1 rounded-xl bg-rose-600 text-white text-[11px] font-bold"
                    >
                      নিশ্চিত মুছুন
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmClearQuiz(false)}
                      className="min-h-[34px] px-2.5 py-1 rounded-xl border border-stone-300 dark:border-emerald-900 text-[11px] font-semibold text-stone-600 dark:text-stone-300"
                    >
                      বাতিল
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>

          {boardTab === 'overall' ? (
            <div className="space-y-2.5">
              {sortedProfiles.length === 0 ? (
                <div className="rounded-xl border border-dashed border-stone-300 dark:border-emerald-900/70 p-6 text-center text-xs text-stone-500 dark:text-stone-400">
                  পড়ালেখা বা কুইজ শুরু করলে এখানে র‍্যাংকিং প্রদর্শিত হবে।
                </div>
              ) : (
                sortedProfiles.map((entry, idx) => {
                  const isMe = entry.profileKey === activeProfileKey;
                  const rankBadgeClass =
                    idx === 0
                      ? 'bg-amber-100 dark:bg-amber-950/80 text-amber-700 dark:text-amber-300 border-amber-300 dark:border-amber-700'
                      : idx === 1
                        ? 'bg-sky-100 dark:bg-sky-950/80 text-sky-700 dark:text-sky-300 border-sky-300 dark:border-sky-700'
                        : idx === 2
                          ? 'bg-orange-100 dark:bg-orange-950/80 text-orange-700 dark:text-orange-300 border-orange-300 dark:border-orange-700'
                          : 'bg-stone-100 dark:bg-[#0F1815] text-stone-600 dark:text-stone-300 border-stone-200 dark:border-emerald-900';

                  return (
                    <div
                      key={entry.profileKey}
                      className={`rounded-2xl border p-3.5 flex flex-wrap items-center justify-between gap-3 transition-colors ${
                        isMe
                          ? 'border-emerald-500 dark:border-emerald-600 bg-emerald-50/55 dark:bg-emerald-950/30'
                          : 'border-stone-200/90 dark:border-emerald-950/70 bg-stone-50/60 dark:bg-[#0F1815]'
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <span
                          className={`w-8 h-8 rounded-xl border text-xs font-bold flex items-center justify-center shrink-0 tabular-nums ${rankBadgeClass}`}
                        >
                          #{toBengaliDigits(idx + 1)}
                        </span>
                        <div className="w-10 h-10 rounded-xl bg-amber-100/90 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300 flex items-center justify-center shrink-0">
                          <KidAvatarIcon avatarKey={entry.playerAvatar} className="w-5 h-5" />
                        </div>
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <p className="text-sm font-bold text-stone-900 dark:text-stone-100 truncate">
                              {entry.playerName}
                            </p>
                            {isMe && (
                              <span className="px-1.5 py-0.5 rounded-md bg-emerald-700 text-white text-[10px] font-bold">
                                আপনি
                              </span>
                            )}
                            <span className="px-2 py-0.5 rounded-md border border-amber-300/80 dark:border-amber-800/70 bg-amber-50 dark:bg-amber-950/40 text-[10px] font-bold text-amber-800 dark:text-amber-200">
                              {entry.equippedTitleBn}
                            </span>
                          </div>
                          <p className="text-[11px] text-stone-500 dark:text-stone-400 tabular-nums mt-0.5">
                            স্তর {toBengaliDigits(entry.levelNo)} ({entry.levelTitleBn}) · কুইজ:{' '}
                            {toBengaliDigits(entry.quizzesCompleted)}টি · স্ট্রিক:{' '}
                            {toBengaliDigits(entry.currentStreak)} দিন
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-3 tabular-nums shrink-0">
                        <div className="text-right">
                          <p className="text-sm font-bold text-emerald-700 dark:text-emerald-300">
                            {toBengaliDigits(entry.totalPoints)} পয়েন্ট
                          </p>
                          <p className="text-[11px] font-semibold text-amber-600 dark:text-amber-300">
                            {toBengaliDigits(entry.totalStars)}★ ·{' '}
                            {toBengaliDigits(entry.unlockedMedalCount)} মেডেল
                          </p>
                        </div>
                      </div>
                    </div>
                  );
                })
              )}

              {sortedProfiles.length === 1 && (
                <p className="text-xs text-stone-500 dark:text-stone-400 bg-stone-50 dark:bg-[#0F1815] border border-stone-200/80 dark:border-emerald-950 rounded-xl p-3">
                  টিপস: উপরের <strong>“+ নতুন শিক্ষার্থী”</strong> বাটনে চাপ দিয়ে পরিবারের অন্য ভাই-বোন বা বন্ধুর প্রোফাইল তৈরি করলে তারাও নিজস্ব স্টার, মেডেল ও টাইটেল নিয়ে এই লিডারবোর্ডে অংশ নিতে পারবে।
                </p>
              )}
            </div>
          ) : sortedQuizBoard.length === 0 ? (
            <div className="rounded-xl border border-dashed border-stone-300 dark:border-emerald-900/70 p-6 text-center space-y-2.5">
              <p className="text-xs text-stone-500 dark:text-stone-400">
                এখনও কোনো ছোটদের কুইজ রাউন্ড সংরক্ষিত হয়নি। একটি কুইজ শেষ করলেই তোমার স্কোর এখানে যুক্ত হবে!
              </p>
              {onJumpToMission && (
                <button
                  type="button"
                  onClick={() => onJumpToMission('quiz')}
                  className="min-h-[38px] px-4 py-1.5 rounded-xl bg-emerald-700 text-white text-xs font-bold"
                >
                  ছোটদের কুইজ শুরু করুন
                </button>
              )}
            </div>
          ) : (
            <div className="space-y-2.5">
              {sortedQuizBoard.slice(0, 15).map((item, idx) => (
                <div
                  key={item.id}
                  className="rounded-2xl border border-stone-200/90 dark:border-emerald-950/70 bg-stone-50/70 dark:bg-[#0F1815] p-3.5 flex flex-wrap items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="w-8 h-8 rounded-xl border border-stone-200 dark:border-emerald-900 bg-white dark:bg-[#121C19] text-xs font-bold text-stone-700 dark:text-stone-200 flex items-center justify-center shrink-0 tabular-nums">
                      #{toBengaliDigits(idx + 1)}
                    </span>
                    <div className="w-9 h-9 rounded-xl bg-amber-100/80 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300 flex items-center justify-center shrink-0">
                      <KidAvatarIcon avatarKey={item.playerAvatar} className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <p className="text-sm font-bold text-stone-900 dark:text-stone-100 truncate">
                          {item.playerName}
                        </p>
                        <span className="px-2 py-0.5 rounded-md border border-emerald-200 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/50 text-[10px] font-semibold text-emerald-800 dark:text-emerald-200">
                          {item.equippedTitleBn}
                        </span>
                      </div>
                      <p className="text-[11px] text-stone-500 dark:text-stone-400 tabular-nums mt-0.5">
                        বিষয়: {item.topic} · স্তর {toBengaliDigits(item.levelNo)} · টানা ধারা:{' '}
                        {toBengaliDigits(item.maxStreak)}
                      </p>
                    </div>
                  </div>

                  <div className="text-right tabular-nums shrink-0">
                    <p className="text-sm font-bold text-emerald-700 dark:text-emerald-300">
                      {toBengaliDigits(item.score)} / {toBengaliDigits(item.total)} (
                      {toBengaliDigits(item.accuracy)}%)
                    </p>
                    <p className="text-[11px] font-semibold text-amber-600 dark:text-amber-300">
                      +{toBengaliDigits(item.pointsEarned)} পয়েন্ট
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {/* Daily 3 Quests Card */}
      {showOverview && (
        <section className="rounded-2xl border border-stone-200/90 dark:border-emerald-950/70 bg-white dark:bg-[#121C19] p-4 sm:p-5 space-y-3 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-sm sm:text-base font-bold text-stone-900 dark:text-stone-100">
                আজকের ৩টি দৈনিক লক্ষ্য
              </h3>
              <p className="text-xs text-stone-500 dark:text-stone-400">
                সবগুলো সম্পন্ন করলেই স্বয়ংক্রিয়ভাবে +২৫ বোনাস পয়েন্ট ও +২টি তারা যুক্ত হবে
              </p>
            </div>
            <span
              className={`text-xs font-bold tabular-nums px-2.5 py-1 rounded-lg border ${
                summary.dailyChestClaimedToday
                  ? 'border-emerald-400 bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300'
                  : 'border-amber-300/80 bg-amber-50/75 dark:bg-amber-950/35 text-amber-800 dark:text-amber-300'
              }`}
            >
              {summary.dailyChestClaimedToday
                ? 'আজকের বোনাস অর্জিত (+২৫ পয়েন্ট)'
                : `${toBengaliDigits(summary.dailyMissionsCompletedCount)} / ${toBengaliDigits(
                    summary.dailyMissions.length
                  )} সম্পন্ন`}
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
            {summary.dailyMissions.map((mission) => (
              <button
                key={mission.id}
                type="button"
                onClick={() => onJumpToMission?.(mission.id)}
                className={`text-left rounded-xl border p-3.5 space-y-2 transition-colors ${
                  mission.completed
                    ? 'border-emerald-400 bg-emerald-50/70 dark:bg-emerald-950/40'
                    : 'border-stone-200 dark:border-emerald-900/70 bg-stone-50/70 dark:bg-[#0F1815] hover:border-emerald-500/60'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <p className="text-xs font-bold text-stone-900 dark:text-stone-100 leading-snug">
                    {mission.titleBn}
                  </p>
                  <span
                    className={`w-5 h-5 rounded-md border flex items-center justify-center shrink-0 ${
                      mission.completed
                        ? 'bg-emerald-600 border-emerald-600 text-white'
                        : 'border-stone-300 dark:border-emerald-800 bg-white dark:bg-[#121C19]'
                    }`}
                  >
                    {mission.completed && <Check className="w-3.5 h-3.5" />}
                  </span>
                </div>
                <div className="flex items-center justify-between text-[11px] text-stone-600 dark:text-stone-300 tabular-nums">
                  <span>{mission.completed ? 'সম্পন্ন হয়েছে' : 'এখনই শুরু করুন'}</span>
                  <span className="font-semibold">
                    {toBengaliDigits(mission.current)} / {toBengaliDigits(mission.target)}
                  </span>
                </div>
              </button>
            ))}
          </div>
        </section>
      )}

      {/* Medals & Badges Shelf */}
      {showMedals && (
        <section className="space-y-3.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-base sm:text-lg font-bold text-stone-900 dark:text-stone-100 inline-flex items-center gap-2">
                <Medal className="w-5 h-5 text-amber-500" />
                <span>
                  মেডেল সংগ্রহশালা ({toBengaliDigits(summary.unlockedMedalCount)}/
                  {toBengaliDigits(summary.medals.length)})
                </span>
              </h3>
              <p className="text-xs text-stone-500 dark:text-stone-400">
                পাঠ, সুন্নাহ, নূরানি ক্বায়দা ও কুইজ শেষ করে প্রতিটি সম্মাননা মেডেল আনলক করুন
              </p>
            </div>

            <div className="inline-flex p-1 rounded-xl bg-stone-100 dark:bg-[#0F1815] border border-stone-200 dark:border-emerald-900/70">
              {(
                [
                  {id: 'all', label: `সব (${toBengaliDigits(summary.medals.length)})`},
                  {
                    id: 'unlocked',
                    label: `অর্জিত (${toBengaliDigits(summary.unlockedMedalCount)})`,
                  },
                  {
                    id: 'locked',
                    label: `বাকি (${toBengaliDigits(
                      summary.medals.length - summary.unlockedMedalCount
                    )})`,
                  },
                ] as const
              ).map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setMedalFilter(item.id)}
                  className={`min-h-[34px] px-3 py-1 rounded-lg text-xs font-semibold transition-colors tabular-nums ${
                    medalFilter === item.id
                      ? 'bg-emerald-700 text-white shadow-sm'
                      : 'text-stone-700 dark:text-stone-300'
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {visibleMedals.map((medal) => {
              const styles = getTierStyles(medal.tier, medal.unlocked);
              const pct = Math.min(
                100,
                Math.round((medal.progressCurrent / Math.max(1, medal.progressTarget)) * 100)
              );
              return (
                <article
                  key={medal.id}
                  className={`rounded-2xl border p-4 flex flex-col justify-between gap-3 transition-colors ${styles.card}`}
                >
                  <div className="space-y-2.5">
                    <div className="flex items-start justify-between gap-2.5">
                      <div className="flex items-start gap-3">
                        <div
                          className={`w-11 h-11 rounded-2xl flex items-center justify-center shrink-0 ${styles.iconBox}`}
                        >
                          <MedalIcon iconKey={medal.icon} className="w-5 h-5" />
                        </div>
                        <div>
                          <p className={`text-[11px] font-bold ${styles.tierText}`}>
                            {medal.categoryBn} · {styles.tierLabel} পদক
                          </p>
                          <h4 className="text-sm font-bold text-stone-900 dark:text-stone-100 mt-0.5">
                            {medal.titleBn}
                          </h4>
                        </div>
                      </div>

                      {medal.unlocked ? (
                        <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-700 dark:text-emerald-300 shrink-0">
                          <Check className="w-3.5 h-3.5" />
                          <span>অর্জিত</span>
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-[11px] font-medium text-stone-400 dark:text-stone-500 shrink-0">
                          <Lock className="w-3.5 h-3.5" />
                        </span>
                      )}
                    </div>

                    <p className="text-xs text-stone-600 dark:text-stone-300 leading-relaxed">
                      {medal.descriptionBn}
                    </p>
                  </div>

                  <div className="space-y-1.5 pt-1 border-t border-stone-200/60 dark:border-emerald-950/60">
                    <div className="flex items-center justify-between gap-2 text-[11px] tabular-nums">
                      <span className="text-stone-600 dark:text-stone-300 font-medium">
                        {medal.criteriaBn}
                      </span>
                      <span className="font-bold text-stone-800 dark:text-stone-200 shrink-0">
                        {toBengaliDigits(medal.progressCurrent)} /{' '}
                        {toBengaliDigits(medal.progressTarget)}
                      </span>
                    </div>
                    <div className="h-1.5 rounded-full bg-stone-200/80 dark:bg-emerald-950 overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all duration-300 ${styles.bar}`}
                        style={{width: `${pct}%`}}
                      />
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
};
