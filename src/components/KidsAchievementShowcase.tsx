import React from 'react';
import {
  Award,
  BookOpenCheck,
  Check,
  Compass,
  Crown,
  Droplets,
  Flame,
  GraduationCap,
  Heart,
  HelpCircle,
  Lock,
  Share2,
  ShieldCheck,
  Sparkles,
  Star,
  Sun,
  Trophy,
  X,
} from 'lucide-react';
import {ShareCardPayload} from '../types/islamic';
import {toBengaliDigits} from '../utils/bengali';
import {
  KIDS_LEVEL_RANKS,
  KidsAchievementMedal,
  KidsAchievementSummary,
  MedalIconKey,
  MedalTier,
} from '../utils/kidsAchievements';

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

function getTierStyles(tier: MedalTier, unlocked: boolean): {
  card: string;
  iconBox: string;
  tierLabel: string;
  tierText: string;
  bar: string;
} {
  if (!unlocked) {
    return {
      card: 'border-stone-200/90 dark:border-emerald-950/70 bg-stone-50/70 dark:bg-[#0F1815]/80',
      iconBox: 'bg-stone-200/80 dark:bg-emerald-950/80 text-stone-500 dark:text-stone-400',
      tierLabel:
        tier === 'bronze'
          ? 'ব্রোঞ্জ পদক'
          : tier === 'silver'
            ? 'রৌপ্য পদক'
            : tier === 'gold'
              ? 'স্বর্ণ পদক'
              : 'মรกত ট্রফি',
      tierText: 'text-stone-500 dark:text-stone-400',
      bar: 'bg-emerald-600 dark:bg-emerald-500',
    };
  }

  switch (tier) {
    case 'bronze':
      return {
        card: 'border-orange-300/90 dark:border-orange-800/70 bg-gradient-to-br from-orange-50/90 via-white to-amber-50/60 dark:from-[#1E1712] dark:via-[#121C19] dark:to-[#181511]',
        iconBox:
          'bg-orange-100 dark:bg-orange-950/70 text-orange-700 dark:text-orange-300 ring-2 ring-orange-300/70 dark:ring-orange-700/60',
        tierLabel: 'ব্রোঞ্জ পদক',
        tierText: 'text-orange-700 dark:text-orange-300',
        bar: 'bg-orange-500',
      };
    case 'silver':
      return {
        card: 'border-sky-300/90 dark:border-sky-800/70 bg-gradient-to-br from-sky-50/90 via-white to-slate-50 dark:from-[#121B22] dark:via-[#121C19] dark:to-[#111920]',
        iconBox:
          'bg-sky-100 dark:bg-sky-950/70 text-sky-700 dark:text-sky-300 ring-2 ring-sky-300/70 dark:ring-sky-700/60',
        tierLabel: 'রৌপ্য পদক',
        tierText: 'text-sky-700 dark:text-sky-300',
        bar: 'bg-sky-500',
      };
    case 'gold':
      return {
        card: 'border-amber-300 dark:border-amber-700/75 bg-gradient-to-br from-amber-50 via-white to-yellow-50/60 dark:from-[#211B10] dark:via-[#121C19] dark:to-[#1B180F]',
        iconBox:
          'bg-amber-100 dark:bg-amber-950/75 text-amber-700 dark:text-amber-300 ring-2 ring-amber-300/80 dark:ring-amber-600/70',
        tierLabel: 'স্বর্ণ পদক',
        tierText: 'text-amber-700 dark:text-amber-300',
        bar: 'bg-amber-500',
      };
    case 'emerald':
      return {
        card: 'border-emerald-400 dark:border-emerald-700/80 bg-gradient-to-br from-emerald-50 via-white to-amber-50/50 dark:from-[#0E231B] dark:via-[#121C19] dark:to-[#141F17]',
        iconBox:
          'bg-emerald-100 dark:bg-emerald-950/80 text-emerald-700 dark:text-emerald-300 ring-2 ring-emerald-400/75 dark:ring-emerald-600/75',
        tierLabel: 'গৌরব ট্রফি',
        tierText: 'text-emerald-700 dark:text-emerald-300',
        bar: 'bg-emerald-600',
      };
  }
}

export const MedalUnlockCelebrationBanner: React.FC<{
  medals: KidsAchievementMedal[];
  dailyChestUnlocked?: boolean;
  onDismiss: () => void;
  onShareCard?: (payload: ShareCardPayload) => void;
}> = ({medals, dailyChestUnlocked = false, onDismiss, onShareCard}) => {
  if (medals.length === 0 && !dailyChestUnlocked) return null;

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
            {primaryMedal ? (
              <MedalIcon iconKey={primaryMedal.icon} className="w-6 h-6" />
            ) : (
              <Trophy className="w-6 h-6" />
            )}
          </div>
          <div className="space-y-1">
            <p className="text-[11px] font-bold text-amber-700 dark:text-amber-300">
              মাশাআল্লাহ! নতুন অর্জন আনলক হয়েছে
            </p>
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
            {primaryMedal && (
              <p className="text-xs text-stone-600 dark:text-stone-300">
                {primaryMedal.descriptionBn}
              </p>
            )}
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          {primaryMedal && onShareCard && (
            <button
              type="button"
              onClick={() =>
                onShareCard({
                  badge: `অর্জিত মেডেল · ${primaryMedal.titleBn}`,
                  bangla: `আলহামদুলিল্লাহ! “${primaryMedal.titleBn}” অর্জন সম্পন্ন করেছি — ${primaryMedal.criteriaBn}`,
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
  onShareCard?: (payload: ShareCardPayload) => void;
  onJumpToMission?: (missionId: 'habits' | 'learning' | 'quiz') => void;
}> = ({summary, onShareCard, onJumpToMission}) => {
  const [filter, setFilter] = React.useState<'all' | 'unlocked' | 'locked'>('all');

  const visibleMedals = React.useMemo(() => {
    if (filter === 'unlocked') return summary.medals.filter((m) => m.unlocked);
    if (filter === 'locked') return summary.medals.filter((m) => !m.unlocked);
    return summary.medals;
  }, [summary.medals, filter]);

  return (
    <div className="space-y-5">
      {/* Level Ladder & Points Card */}
      <section className="rounded-2xl border border-amber-200/85 dark:border-emerald-900/75 bg-gradient-to-br from-amber-50/80 via-white to-emerald-50/70 dark:from-[#14221C] dark:via-[#121C19] dark:to-[#1B1A12] p-4 sm:p-5 space-y-4 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-amber-100 dark:bg-amber-950/70 text-amber-600 dark:text-amber-300 flex items-center justify-center shrink-0 ring-2 ring-amber-300/70 dark:ring-amber-700/60">
              <Trophy className="w-6 h-6" />
            </div>
            <div>
              <p className="text-[11px] font-bold text-amber-700 dark:text-amber-300">
                স্তর {toBengaliDigits(summary.level.levelNo)} · {summary.level.subtitleBn}
              </p>
              <h2 className="text-lg font-bold text-stone-900 dark:text-stone-100">
                {summary.level.titleBn}
              </h2>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {onShareCard && (
              <button
                type="button"
                onClick={() =>
                  onShareCard({
                    badge: `স্তর ${toBengaliDigits(summary.level.levelNo)} · ${summary.level.titleBn}`,
                    bangla: `আলহামদুলিল্লাহ! ছোটদের ইসলামি শিক্ষা ও কুইজে ${toBengaliDigits(
                      summary.totalPoints
                    )} পয়েন্ট, ${toBengaliDigits(summary.totalStars)}টি তারা এবং ${toBengaliDigits(
                      summary.unlockedMedalCount
                    )}টি মেডেল অর্জন করেছি।`,
                    reference: 'Nur - al islam · অর্জন কার্ড',
                  })
                }
                className="min-h-[38px] px-3.5 py-1.5 rounded-xl border border-emerald-300 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/60 text-xs font-semibold text-emerald-800 dark:text-emerald-300 inline-flex items-center gap-1.5"
              >
                <Share2 className="w-3.5 h-3.5" />
                <span>অর্জন শেয়ার করুন</span>
              </button>
            )}
          </div>
        </div>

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
              {summary.level.nextTitleBn
                ? `পরবর্তী স্তর “${summary.level.nextTitleBn}” পেতে আর ${toBengaliDigits(
                    summary.pointsToNextLevel
                  )} পয়েন্ট প্রয়োজন`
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

        {/* 6 Level Milestones Strip */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2 pt-1">
          {KIDS_LEVEL_RANKS.map((rank) => {
            const reached = summary.totalPoints >= rank.minPoints;
            const isCurrent = summary.level.levelNo === rank.levelNo;
            return (
              <div
                key={rank.levelNo}
                className={`rounded-xl border p-2.5 transition-colors ${
                  isCurrent
                    ? 'border-amber-400 bg-amber-50/90 dark:bg-amber-950/35'
                    : reached
                      ? 'border-emerald-300/80 dark:border-emerald-800/70 bg-emerald-50/50 dark:bg-emerald-950/25'
                      : 'border-stone-200/75 dark:border-emerald-950/70 bg-white/60 dark:bg-[#0F1815]/60 opacity-75'
                }`}
              >
                <p className="text-[10px] font-bold text-stone-500 dark:text-stone-400 tabular-nums">
                  স্তর {toBengaliDigits(rank.levelNo)} · {toBengaliDigits(rank.minPoints)}+ পয়েন্ট
                </p>
                <p className="text-xs font-bold text-stone-900 dark:text-stone-100 mt-0.5 leading-snug">
                  {rank.titleBn}
                </p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Daily 3 Quests Card */}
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

      {/* Medals & Badges Shelf */}
      <section className="space-y-3.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-base sm:text-lg font-bold text-stone-900 dark:text-stone-100">
              মেডেল ও ব্যাজ সংগ্রহশালা ({toBengaliDigits(summary.unlockedMedalCount)}/
              {toBengaliDigits(summary.medals.length)})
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
                onClick={() => setFilter(item.id)}
                className={`min-h-[34px] px-3 py-1 rounded-lg text-xs font-semibold transition-colors tabular-nums ${
                  filter === item.id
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
                          {medal.categoryBn} · {styles.tierLabel}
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
    </div>
  );
};
