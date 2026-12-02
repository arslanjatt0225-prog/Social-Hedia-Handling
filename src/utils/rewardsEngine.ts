import { ContentPost, PostStatus, RewardConfig } from '../types/planner';
import { formatDateKey, getTodayISO, getWeekBoundsISO, parseISODate } from './dateUtils';

export interface RewardLevel {
  level: number;
  title: string;
  minPoints: number;
  nextLevelPoints: number | null;
  progressPct: number;
}

export interface RewardBadge {
  id: string;
  title: string;
  description: string;
  unlocked: boolean;
  progressCurrent: number;
  progressTarget: number;
  accentColor: 'emerald' | 'amber' | 'sky' | 'violet' | 'rose' | 'teal';
}

export interface RewardsSummary {
  totalPoints: number;
  totalDoneCount: number;
  onTimeDoneCount: number;
  dailyDoneCount: number;
  dailyTarget: number;
  dailyProgressPct: number;
  weeklyDoneCount: number;
  weeklyTarget: number;
  weeklyProgressPct: number;
  currentStreak: number;
  bestStreak: number;
  level: RewardLevel;
  badges: RewardBadge[];
  unlockedBadgeCount: number;
  encouragementMessage: string;
}

const LEVELS: Array<{ level: number; title: string; minPoints: number }> = [
  { level: 1, title: 'Seedling Planner', minPoints: 0 },
  { level: 2, title: 'Consistent Contributor', minPoints: 100 },
  { level: 3, title: 'Campus Storyteller', minPoints: 250 },
  { level: 4, title: 'Engagement Strategist', minPoints: 500 },
  { level: 5, title: 'Content Master', minPoints: 1000 },
];

export function computeLevel(totalPoints: number): RewardLevel {
  let current = LEVELS[0];
  let nextMin: number | null = LEVELS[1].minPoints;

  for (let i = 0; i < LEVELS.length; i++) {
    if (totalPoints >= LEVELS[i].minPoints) {
      current = LEVELS[i];
      nextMin = LEVELS[i + 1]?.minPoints ?? null;
    }
  }

  const progressPct =
    nextMin === null
      ? 100
      : Math.min(
          100,
          Math.max(
            0,
            Math.round(((totalPoints - current.minPoints) / (nextMin - current.minPoints)) * 100)
          )
        );

  return {
    level: current.level,
    title: current.title,
    minPoints: current.minPoints,
    nextLevelPoints: nextMin,
    progressPct,
  };
}

export function calculatePostCompletionPoints(
  plannedDate: string,
  actualPostingDate: string,
  rewardConfig: RewardConfig
): { pointsAwarded: number; onTimeBonusAwarded: boolean } {
  const effectiveActual = actualPostingDate || getTodayISO();
  const isOnTime = Boolean(plannedDate) && effectiveActual <= plannedDate;
  const pointsAwarded =
    rewardConfig.pointsPerCompletion + (isOnTime ? rewardConfig.onTimeBonus : 0);
  return {
    pointsAwarded,
    onTimeBonusAwarded: isOnTime,
  };
}

function computeStreaks(doneDateKeys: Set<string>, todayISO: string): {
  currentStreak: number;
  bestStreak: number;
} {
  if (doneDateKeys.size === 0) {
    return { currentStreak: 0, bestStreak: 0 };
  }

  // Current streak: count backwards from today (or yesterday if nothing done today yet)
  const todayDate = parseISODate(todayISO);
  const yesterdayISO = formatDateKey(
    new Date(todayDate.getFullYear(), todayDate.getMonth(), todayDate.getDate() - 1)
  );

  let currentStreak = 0;
  let cursorDate: Date | null = null;

  if (doneDateKeys.has(todayISO)) {
    cursorDate = todayDate;
  } else if (doneDateKeys.has(yesterdayISO)) {
    cursorDate = parseISODate(yesterdayISO);
  }

  while (cursorDate) {
    const key = formatDateKey(cursorDate);
    if (doneDateKeys.has(key)) {
      currentStreak++;
      cursorDate = new Date(
        cursorDate.getFullYear(),
        cursorDate.getMonth(),
        cursorDate.getDate() - 1
      );
    } else {
      break;
    }
  }

  // Best streak across sorted unique dates
  const sortedDates = Array.from(doneDateKeys).sort();
  let bestStreak = 1;
  let run = 1;

  for (let i = 1; i < sortedDates.length; i++) {
    const prev = parseISODate(sortedDates[i - 1]);
    const curr = parseISODate(sortedDates[i]);
    const expectedNext = formatDateKey(
      new Date(prev.getFullYear(), prev.getMonth(), prev.getDate() + 1)
    );
    if (formatDateKey(curr) === expectedNext) {
      run++;
      bestStreak = Math.max(bestStreak, run);
    } else {
      run = 1;
    }
  }

  return { currentStreak, bestStreak: Math.max(bestStreak, currentStreak) };
}

export function computeRewardsSummary(
  posts: ContentPost[],
  rewardConfig: RewardConfig
): RewardsSummary {
  const todayISO = getTodayISO();
  const weekBounds = getWeekBoundsISO(todayISO);

  const donePosts = posts.filter((p) => p.status === PostStatus.PostDone);
  const totalDoneCount = donePosts.length;
  const totalPoints = donePosts.reduce((sum, p) => sum + (p.pointsAwarded || 0), 0);
  const onTimeDoneCount = donePosts.filter((p) => p.onTimeBonusAwarded).length;

  const doneDates = new Set<string>();
  const uniqueCampuses = new Set<string>();
  let dailyDoneCount = 0;
  let weeklyDoneCount = 0;

  donePosts.forEach((p) => {
    const effectiveDate = p.actualPostingDate || p.plannedDate;
    if (effectiveDate) {
      doneDates.add(effectiveDate);
      if (effectiveDate === todayISO) dailyDoneCount++;
      if (effectiveDate >= weekBounds.start && effectiveDate <= weekBounds.end) {
        weeklyDoneCount++;
      }
    }
    if (p.campusId) uniqueCampuses.add(p.campusId);
  });

  const { currentStreak, bestStreak } = computeStreaks(doneDates, todayISO);
  const level = computeLevel(totalPoints);

  const dailyTarget = Math.max(1, rewardConfig.dailyTarget);
  const weeklyTarget = Math.max(1, rewardConfig.weeklyTarget);
  const streakTarget = Math.max(1, rewardConfig.streakBonusThreshold);

  const badges: RewardBadge[] = [
    {
      id: 'first_task',
      title: 'First Task Completed',
      description: 'Publish your very first planned post.',
      unlocked: totalDoneCount >= 1,
      progressCurrent: Math.min(1, totalDoneCount),
      progressTarget: 1,
      accentColor: 'emerald',
    },
    {
      id: 'consistency_star',
      title: 'Consistency Star',
      description: `Maintain a ${streakTarget}-day posting streak.`,
      unlocked: bestStreak >= streakTarget,
      progressCurrent: Math.min(streakTarget, bestStreak),
      progressTarget: streakTarget,
      accentColor: 'amber',
    },
    {
      id: 'weekly_champion',
      title: 'Weekly Champion',
      description: `Complete ${weeklyTarget} posts within a single week.`,
      unlocked: weeklyDoneCount >= weeklyTarget,
      progressCurrent: Math.min(weeklyTarget, weeklyDoneCount),
      progressTarget: weeklyTarget,
      accentColor: 'sky',
    },
    {
      id: 'on_time_ace',
      title: 'Punctual Publisher',
      description: 'Complete 5 posts on or before their planned date.',
      unlocked: onTimeDoneCount >= 5,
      progressCurrent: Math.min(5, onTimeDoneCount),
      progressTarget: 5,
      accentColor: 'teal',
    },
    {
      id: 'campus_voice',
      title: 'Multi-Campus Voice',
      description: 'Publish posts across at least 3 academy campuses.',
      unlocked: uniqueCampuses.size >= 3,
      progressCurrent: Math.min(3, uniqueCampuses.size),
      progressTarget: 3,
      accentColor: 'rose',
    },
    {
      id: 'content_master',
      title: 'Content Master',
      description: 'Complete 20 total posts or earn 500 points.',
      unlocked: totalDoneCount >= 20 || totalPoints >= 500,
      progressCurrent: Math.min(20, totalDoneCount),
      progressTarget: 20,
      accentColor: 'violet',
    },
  ];

  const unlockedBadgeCount = badges.filter((b) => b.unlocked).length;

  let encouragementMessage =
    'Plan your academy schedule and mark your first post done to unlock your first badge.';
  if (totalDoneCount >= 1 && dailyDoneCount >= dailyTarget) {
    encouragementMessage =
      'Daily target achieved! Your steady publishing keeps every campus community informed.';
  } else if (currentStreak >= streakTarget) {
    encouragementMessage = `${currentStreak}-day posting streak active! Momentum is building across the academy.`;
  } else if (weeklyDoneCount > 0 && weeklyDoneCount < weeklyTarget) {
    const remaining = weeklyTarget - weeklyDoneCount;
    encouragementMessage = `${remaining} more ${
      remaining === 1 ? 'post' : 'posts'
    } this week to earn the Weekly Champion badge.`;
  } else if (totalDoneCount >= 1) {
    encouragementMessage =
      'Great start! Complete posts on or before their planned date to earn on-time bonus points.';
  }

  return {
    totalPoints,
    totalDoneCount,
    onTimeDoneCount,
    dailyDoneCount,
    dailyTarget,
    dailyProgressPct: Math.min(100, Math.round((dailyDoneCount / dailyTarget) * 100)),
    weeklyDoneCount,
    weeklyTarget,
    weeklyProgressPct: Math.min(100, Math.round((weeklyDoneCount / weeklyTarget) * 100)),
    currentStreak,
    bestStreak,
    level,
    badges,
    unlockedBadgeCount,
    encouragementMessage,
  };
}
