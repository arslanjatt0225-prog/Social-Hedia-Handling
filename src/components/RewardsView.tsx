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
import { WorkflowStatus } from '../types/planner';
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
  const { posts, rewards, settings, topicMap, campusMap, canManageSettings } = usePlanner();
  const palette = THEME_PALETTES[settings.themePalette] ?? THEME_PALETTES.emerald;

  const recentEarnedPosts = useMemo(() => {
    return posts
      .filter((p) => p.postStatus === WorkflowStatus.Published && p.pointsAwarded > 0)
      .sort((a, b) => (b.completedAtIso || b.plannedDate).localeCompare(a.completedAtIso || a.plannedDate))
      .slice(0, 8);
  }, [posts]);

  return (
    <div className="space-y-3.5 sm:space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 sm:gap-3">
        <div>
          <h2 className="font-display text-base sm:text-xl font-bold text-slate-900">
            Rewards, Streaks &amp; Badges
          </h2>
          <p className="text-xs text-slate-500">
            +{settings.rewardConfig.pointsPerCompletion} pts per published post · +
            {settings.rewardConfig.onTimeBonus} bonus pts for on-time publishing.
          </p>
        </div>

        <div className="flex items-center gap-2">
          {canManageSettings && (
            <button
              type="button"
              onClick={onOpenRewardSettings}
              className="flex-1 sm:flex-none px-3.5 py-2 sm:py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-xl sm:rounded-lg h-10 sm:h-9"
            >
              Edit Rules
            </button>
          )}
          <button
            type="button"
            onClick={onOpenPlanner}
            className={`flex-1 sm:flex-none px-3.5 py-2 sm:py-1.5 text-xs font-semibold rounded-xl sm:rounded-lg h-10 sm:h-9 ${palette.primaryBtn}`}
          >
            Open Schedule
          </button>
        </div>
      </div>

      {/* Hero Level Banner */}
      <motion.section
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.22 }}
        className={`rounded-2xl sm:rounded-xl bg-gradient-to-r ${palette.heroGradient} text-white p-4 sm:p-5 shadow-md`}
      >
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1.5">
            <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-200">
              <Award className="w-4 h-4" aria-hidden="true" />
              <span>
                Level {rewards.level.level} · {rewards.level.title}
              </span>
            </div>
            <h3 className="font-display text-2xl font-bold tabular-nums">
              {rewards.totalPoints.toLocaleString()} Total Points
            </h3>
            <p className="text-xs sm:text-sm text-white/90">{rewards.encouragementMessage}</p>
          </div>

          <div className="lg:w-72 bg-white/15 rounded-xl p-3.5 border border-white/20 space-y-2">
            <div className="flex items-center justify-between text-xs font-medium text-white/90">
              <span>Next Level</span>
              <span className="font-mono tabular-nums font-bold">
                {rewards.level.nextLevelPoints !== null
                  ? `${rewards.totalPoints} / ${rewards.level.nextLevelPoints}`
                  : 'Max Level'}
              </span>
            </div>
            <div className="w-full h-2 rounded-full bg-black/20 overflow-hidden">
              <div
                className="h-full bg-amber-300 rounded-full transition-all duration-300"
                style={{ width: `${rewards.level.progressPct}%` }}
              />
            </div>
            <div className="flex items-center justify-between text-[11px] text-white/80 tabular-nums">
              <span>
                {rewards.unlockedBadgeCount}/{rewards.badges.length} badges
              </span>
              <span>{rewards.onTimeDoneCount} on-time</span>
            </div>
          </div>
        </div>
      </motion.section>

      {/* Trackers */}
      <div className="grid grid-cols-3 gap-2 sm:gap-3">
        <div className="bg-white border border-slate-200 rounded-2xl sm:rounded-xl p-3 sm:p-4 shadow-xs space-y-1.5 sm:space-y-2">
          <div className="flex items-center justify-between text-[11px] sm:text-xs font-semibold text-slate-500">
            <span className="truncate">Daily</span>
            <Target className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-sky-600 shrink-0" />
          </div>
          <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-0.5">
            <span className="font-display text-lg sm:text-xl font-bold text-slate-900 tabular-nums">
              {rewards.dailyDoneCount}/{rewards.dailyTarget}
            </span>
            <span className="text-[11px] sm:text-xs font-mono font-semibold text-sky-700">
              {rewards.dailyProgressPct}%
            </span>
          </div>
          <div className="w-full h-1.5 rounded-full bg-slate-100 overflow-hidden">
            <div
              className="h-full bg-sky-600 rounded-full"
              style={{ width: `${rewards.dailyProgressPct}%` }}
            />
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl sm:rounded-xl p-3 sm:p-4 shadow-xs space-y-1.5 sm:space-y-2">
          <div className="flex items-center justify-between text-[11px] sm:text-xs font-semibold text-slate-500">
            <span className="truncate">Weekly</span>
            <Trophy className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-emerald-600 shrink-0" />
          </div>
          <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-0.5">
            <span className="font-display text-lg sm:text-xl font-bold text-slate-900 tabular-nums">
              {rewards.weeklyDoneCount}/{rewards.weeklyTarget}
            </span>
            <span className="text-[11px] sm:text-xs font-mono font-semibold text-emerald-700">
              {rewards.weeklyProgressPct}%
            </span>
          </div>
          <div className="w-full h-1.5 rounded-full bg-slate-100 overflow-hidden">
            <div
              className="h-full bg-emerald-600 rounded-full"
              style={{ width: `${rewards.weeklyProgressPct}%` }}
            />
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl sm:rounded-xl p-3 sm:p-4 shadow-xs space-y-1.5 sm:space-y-2">
          <div className="flex items-center justify-between text-[11px] sm:text-xs font-semibold text-slate-500">
            <span className="truncate">Streak</span>
            <Flame className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-amber-600 shrink-0" />
          </div>
          <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-0.5">
            <span className="font-display text-lg sm:text-xl font-bold text-slate-900 tabular-nums">
              {rewards.currentStreak}d
            </span>
            <span className="text-[11px] sm:text-xs font-mono text-amber-700 truncate">
              Best {rewards.bestStreak}d
            </span>
          </div>
          <div className="w-full h-1.5 rounded-full bg-slate-100 overflow-hidden">
            <div
              className="h-full bg-amber-500 rounded-full"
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
        </div>
      </div>

      {/* Badges */}
      <section className="bg-white border border-slate-200 rounded-2xl sm:rounded-xl p-4 sm:p-5">
        <h3 className="font-display text-sm sm:text-base font-semibold text-slate-900 mb-3">
          Achievement Badges
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {rewards.badges.map((badge) => {
            const Icon = BADGE_ICON_MAP[badge.id] ?? Award;
            const style = BADGE_COLOR_CLASSES[badge.accentColor] ?? BADGE_COLOR_CLASSES.emerald;
            const pct = Math.round((badge.progressCurrent / badge.progressTarget) * 100);

            return (
              <div
                key={badge.id}
                className={`rounded-xl border p-3.5 ${
                  badge.unlocked
                    ? `${style.unlockedBg} ${style.unlockedBorder}`
                    : 'bg-slate-50/70 border-slate-200 opacity-85'
                }`}
              >
                <div className="flex items-start gap-2.5">
                  <span
                    className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 ${
                      badge.unlocked ? style.iconBg : 'bg-slate-200 text-slate-500'
                    }`}
                  >
                    {badge.unlocked ? <Icon className="w-4 h-4" /> : <Lock className="w-4 h-4" />}
                  </span>
                  <div>
                    <h4 className="font-display text-xs sm:text-sm font-bold text-slate-900">
                      {badge.title}
                    </h4>
                    <p className="text-[11px] text-slate-600 mt-0.5">{badge.description}</p>
                  </div>
                </div>
                <div className="mt-3 space-y-1">
                  <div className="flex justify-between text-[11px] font-mono tabular-nums text-slate-600">
                    <span>{badge.unlocked ? 'Unlocked' : 'In Progress'}</span>
                    <span>
                      {badge.progressCurrent}/{badge.progressTarget}
                    </span>
                  </div>
                  <div className="w-full h-1.5 rounded-full bg-white border border-slate-200/70 overflow-hidden">
                    <div
                      className={`h-full rounded-full ${badge.unlocked ? style.bar : 'bg-slate-400'}`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Points Ledger */}
      <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-4 py-3 border-b border-slate-200">
          <h3 className="font-display text-sm sm:text-base font-semibold text-slate-900">
            Recent Points Activity
          </h3>
        </div>
        {recentEarnedPosts.length === 0 ? (
          <p className="p-6 text-center text-xs text-slate-500">
            No published posts yet. Mark a scheduled post as Published to earn points.
          </p>
        ) : (
          <div className="divide-y divide-slate-100">
            {recentEarnedPosts.map((post) => {
              const topic = topicMap.get(post.topicId);
              const campus = campusMap.get(post.campusId);
              return (
                <div
                  key={post.id}
                  className="px-4 py-3 flex items-center justify-between gap-2 text-xs sm:text-sm"
                >
                  <div className="min-w-0">
                    <p className="font-semibold text-slate-900 truncate">{post.title}</p>
                    <p className="text-[11px] text-slate-500">
                      {campus?.name ?? 'Campus'} · {topic?.name ?? 'Topic'} ·{' '}
                      {formatReadableDate(post.plannedDate)}
                    </p>
                  </div>
                  <span className="font-mono font-bold text-emerald-700 shrink-0">
                    +{post.pointsAwarded} pts
                  </span>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
