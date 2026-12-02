import {
  Award,
  CheckCircle2,
  Crown,
  Flame,
  Lock,
  Sparkles,
  Star,
  Target,
  Trophy,
  Zap,
} from 'lucide-react';
import { motion } from 'motion/react';
import { useMemo } from 'react';
import { usePlanner } from '../context/PlannerContext';
import { PostStatus } from '../types/planner';
import { formatReadableDate } from '../utils/dateUtils';
import { THEME_PALETTES } from '../utils/themePalettes';

interface RewardsViewProps {
  onOpenRewardSettings: () => void;
  onOpenPlanner: () => void;
}

const BADGE_ICON_MAP: Record<string, typeof Trophy> = {
  first_task: CheckCircle2,
  consistency_star: Star,
  weekly_champion: Trophy,
  on_time_ace: Zap,
  campus_voice: Sparkles,
  content_master: Crown,
};

const BADGE_COLOR_CLASSES: Record<
  string,
  { unlockedBg: string; unlockedBorder: string; iconBg: string; bar: string }
> = {
  emerald: {
    unlockedBg: 'bg-gradient-to-br from-emerald-50/90 to-teal-50/70',
    unlockedBorder: 'border-emerald-200',
    iconBg: 'bg-emerald-600 text-white',
    bar: 'bg-emerald-600',
  },
  amber: {
    unlockedBg: 'bg-gradient-to-br from-amber-50/90 to-orange-50/70',
    unlockedBorder: 'border-amber-200',
    iconBg: 'bg-amber-500 text-white',
    bar: 'bg-amber-500',
  },
  sky: {
    unlockedBg: 'bg-gradient-to-br from-sky-50/90 to-blue-50/70',
    unlockedBorder: 'border-sky-200',
    iconBg: 'bg-sky-600 text-white',
    bar: 'bg-sky-600',
  },
  teal: {
    unlockedBg: 'bg-gradient-to-br from-teal-50/90 to-cyan-50/70',
    unlockedBorder: 'border-teal-200',
    iconBg: 'bg-teal-600 text-white',
    bar: 'bg-teal-600',
  },
  rose: {
    unlockedBg: 'bg-gradient-to-br from-rose-50/90 to-pink-50/70',
    unlockedBorder: 'border-rose-200',
    iconBg: 'bg-rose-600 text-white',
    bar: 'bg-rose-600',
  },
  violet: {
    unlockedBg: 'bg-gradient-to-br from-violet-50/90 to-purple-50/70',
    unlockedBorder: 'border-violet-200',
    iconBg: 'bg-violet-600 text-white',
    bar: 'bg-violet-600',
  },
};

export function RewardsView({ onOpenRewardSettings, onOpenPlanner }: RewardsViewProps) {
  const { posts, rewards, settings, topicMap, campusMap } = usePlanner();
  const palette = THEME_PALETTES[settings.themePalette] ?? THEME_PALETTES.emerald;

  const recentEarnedPosts = useMemo(() => {
    return posts
      .filter((p) => p.status === PostStatus.PostDone && p.pointsAwarded > 0)
      .sort((a, b) => (b.completedAtIso || b.plannedDate).localeCompare(a.completedAtIso || a.plannedDate))
      .slice(0, 8);
  }, [posts]);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-xl sm:text-2xl font-bold text-slate-900">
            Rewards, Streaks & Achievements
          </h2>
          <p className="text-sm text-slate-500 mt-0.5">
            Earn +{settings.rewardConfig.pointsPerCompletion} pts per completed post and +
            {settings.rewardConfig.onTimeBonus} bonus pts for on-time publishing.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={onOpenRewardSettings}
            className="px-3.5 py-2 text-xs sm:text-sm font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg transition-colors min-h-[40px]"
          >
            Edit Reward Rules
          </button>
          <button
            type="button"
            onClick={onOpenPlanner}
            className={`px-4 py-2 text-xs sm:text-sm font-semibold rounded-lg transition-all min-h-[40px] ${palette.primaryBtn}`}
          >
            Complete More Posts
          </button>
        </div>
      </div>

      {/* Hero Level & Total Points Banner */}
      <motion.section
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.25 }}
        className={`rounded-2xl bg-gradient-to-r ${palette.heroGradient} text-white p-6 sm:p-7 shadow-md`}
      >
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-2 max-w-2xl">
            <div className="inline-flex items-center gap-2 text-xs font-semibold text-amber-200">
              <Award className="w-4 h-4" aria-hidden="true" />
              <span>
                Level {rewards.level.level} · {rewards.level.title}
              </span>
            </div>
            <h3 className="font-display text-2xl sm:text-3xl font-bold tabular-nums">
              {rewards.totalPoints.toLocaleString()} Total Points
            </h3>
            <p className="text-sm text-white/90 leading-relaxed">
              {rewards.encouragementMessage}
            </p>
          </div>

          <div className="lg:w-80 bg-white/15 backdrop-blur-xs rounded-xl p-4 border border-white/20 space-y-2.5">
            <div className="flex items-center justify-between text-xs font-medium text-white/90">
              <span>Progress to Next Level</span>
              <span className="font-mono tabular-nums font-bold">
                {rewards.level.nextLevelPoints !== null
                  ? `${rewards.totalPoints} / ${rewards.level.nextLevelPoints} pts`
                  : 'Max Level Reached'}
              </span>
            </div>
            <div className="w-full h-2.5 rounded-full bg-black/20 overflow-hidden">
              <motion.div
                initial={{ width: 0 }}
                animate={{ width: `${rewards.level.progressPct}%` }}
                transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
                className="h-full bg-amber-300 rounded-full"
              />
            </div>
            <div className="flex items-center justify-between text-[11px] text-white/80 tabular-nums">
              <span>{rewards.unlockedBadgeCount} of {rewards.badges.length} badges unlocked</span>
              <span>{rewards.onTimeDoneCount} on-time posts</span>
            </div>
          </div>
        </div>
      </motion.section>

      {/* Daily, Weekly & Streak Progress Trackers */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {/* Daily Tracker */}
        <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500">Daily Target</span>
            <span className="w-9 h-9 rounded-lg bg-sky-50 text-sky-600 flex items-center justify-center">
              <Target className="w-4.5 h-4.5" aria-hidden="true" />
            </span>
          </div>
          <div className="flex items-baseline justify-between">
            <span className="font-display text-2xl font-bold text-slate-900 tabular-nums">
              {rewards.dailyDoneCount} / {rewards.dailyTarget}
            </span>
            <span className="text-xs font-mono font-semibold text-sky-700 tabular-nums">
              {rewards.dailyProgressPct}%
            </span>
          </div>
          <div className="w-full h-2 rounded-full bg-slate-100 overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-sky-500 to-blue-600 rounded-full transition-all duration-300"
              style={{ width: `${rewards.dailyProgressPct}%` }}
            />
          </div>
          <p className="text-xs text-slate-500">Posts completed today</p>
        </div>

        {/* Weekly Tracker */}
        <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500">Weekly Goal</span>
            <span className="w-9 h-9 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center">
              <Trophy className="w-4.5 h-4.5" aria-hidden="true" />
            </span>
          </div>
          <div className="flex items-baseline justify-between">
            <span className="font-display text-2xl font-bold text-slate-900 tabular-nums">
              {rewards.weeklyDoneCount} / {rewards.weeklyTarget}
            </span>
            <span className="text-xs font-mono font-semibold text-emerald-700 tabular-nums">
              {rewards.weeklyProgressPct}%
            </span>
          </div>
          <div className="w-full h-2 rounded-full bg-slate-100 overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-emerald-500 to-teal-600 rounded-full transition-all duration-300"
              style={{ width: `${rewards.weeklyProgressPct}%` }}
            />
          </div>
          <p className="text-xs text-slate-500">Posts completed this week</p>
        </div>

        {/* Posting Streak */}
        <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500">Consistency Streak</span>
            <span className="w-9 h-9 rounded-lg bg-amber-50 text-amber-600 flex items-center justify-center">
              <Flame className="w-4.5 h-4.5" aria-hidden="true" />
            </span>
          </div>
          <div className="flex items-baseline justify-between">
            <span className="font-display text-2xl font-bold text-slate-900 tabular-nums">
              {rewards.currentStreak} {rewards.currentStreak === 1 ? 'day' : 'days'}
            </span>
            <span className="text-xs font-mono text-amber-700 tabular-nums">
              Best: {rewards.bestStreak}d
            </span>
          </div>
          <div className="w-full h-2 rounded-full bg-slate-100 overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-amber-500 to-orange-500 rounded-full transition-all duration-300"
              style={{
                width: `${Math.min(
                  100,
                  Math.round(
                    (rewards.currentStreak / Math.max(1, settings.rewardConfig.streakBonusThreshold)) *
                      100
                  )
                )}%`,
              }}
            />
          </div>
          <p className="text-xs text-slate-500">
            Target: {settings.rewardConfig.streakBonusThreshold}-day streak for Consistency Star
          </p>
        </div>
      </div>

      {/* Achievements / Badges Grid */}
      <section className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6">
        <div className="flex items-center justify-between mb-5">
          <div>
            <h3 className="font-display text-base font-semibold text-slate-900">
              Achievements & Badges
            </h3>
            <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
              Milestones automatically stay in sync with your completed posts.
            </p>
          </div>
          <span className="text-xs font-mono font-semibold text-slate-600 tabular-nums">
            {rewards.unlockedBadgeCount} / {rewards.badges.length} unlocked
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {rewards.badges.map((badge) => {
            const Icon = BADGE_ICON_MAP[badge.id] ?? Award;
            const style = BADGE_COLOR_CLASSES[badge.accentColor] ?? BADGE_COLOR_CLASSES.emerald;
            const pct = Math.round((badge.progressCurrent / badge.progressTarget) * 100);

            return (
              <div
                key={badge.id}
                className={`rounded-xl border p-4 transition-all ${
                  badge.unlocked
                    ? `${style.unlockedBg} ${style.unlockedBorder} shadow-xs`
                    : 'bg-slate-50/70 border-slate-200 opacity-85'
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-start gap-3">
                    <span
                      className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                        badge.unlocked ? style.iconBg : 'bg-slate-200 text-slate-500'
                      }`}
                    >
                      {badge.unlocked ? (
                        <Icon className="w-5 h-5" aria-hidden="true" />
                      ) : (
                        <Lock className="w-4 h-4" aria-hidden="true" />
                      )}
                    </span>
                    <div>
                      <h4 className="font-display text-sm font-bold text-slate-900">
                        {badge.title}
                      </h4>
                      <p className="text-xs text-slate-600 mt-0.5 leading-relaxed">
                        {badge.description}
                      </p>
                    </div>
                  </div>
                </div>

                <div className="mt-4 space-y-1.5">
                  <div className="flex items-center justify-between text-[11px] font-mono tabular-nums">
                    <span className={badge.unlocked ? 'text-emerald-800 font-semibold' : 'text-slate-500'}>
                      {badge.unlocked ? 'Unlocked' : 'In Progress'}
                    </span>
                    <span className="text-slate-600">
                      {badge.progressCurrent} / {badge.progressTarget}
                    </span>
                  </div>
                  <div className="w-full h-1.5 rounded-full bg-white/80 border border-slate-200/70 overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-300 ${
                        badge.unlocked ? style.bar : 'bg-slate-400'
                      }`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Points History Ledger */}
      <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-5 sm:px-6 py-4 border-b border-slate-200 flex items-center justify-between">
          <div>
            <h3 className="font-display text-base font-semibold text-slate-900">
              Recent Points Activity
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Each completed post awards points once; reverting or deleting updates totals automatically.
            </p>
          </div>
        </div>

        {recentEarnedPosts.length === 0 ? (
          <div className="p-8 text-center text-sm text-slate-500">
            No completed posts yet. Mark a planned post as &ldquo;{settings.statusLabels.PostDone}&rdquo; to earn your first points.
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {recentEarnedPosts.map((post) => {
              const topic = topicMap.get(post.topicId);
              const campus = campusMap.get(post.campusId);

              return (
                <div
                  key={post.id}
                  className="px-5 sm:px-6 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                >
                  <div className="min-w-0">
                    <div className="text-sm font-semibold text-slate-900 truncate">
                      {topic?.name ?? 'Content Post'}
                    </div>
                    <div className="text-xs text-slate-500 flex flex-wrap items-center gap-2 mt-0.5">
                      <span>{campus?.name ?? 'Campus'}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono tabular-nums">
                        Planned {formatReadableDate(post.plannedDate)}
                      </span>
                      {post.onTimeBonusAwarded && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="text-emerald-700 font-medium">On-time bonus included</span>
                        </>
                      )}
                    </div>
                  </div>

                  <div className="font-mono text-sm font-bold text-emerald-700 tabular-nums shrink-0">
                    +{post.pointsAwarded} pts
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
