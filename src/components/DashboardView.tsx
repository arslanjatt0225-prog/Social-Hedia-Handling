import {
  AlertTriangle,
  ArrowRight,
  Award,
  Building2,
  CalendarCheck2,
  CalendarDays,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  Eye,
  Flame,
  Image as ImageIcon,
  Layers,
  Palette,
  Pencil,
  Percent,
  Settings,
  SlidersHorizontal,
  Sparkles,
  Trophy,
} from 'lucide-react';
import { motion } from 'motion/react';
import { useMemo, useState } from 'react';
import { usePlanner } from '../context/PlannerContext';
import {
  ContentPost,
  DailyTrackingStatus,
  PostStatus,
  SettingsTab,
} from '../types/planner';
import {
  formatMonthLabel,
  formatReadableDate,
  getCalendarDays,
  getMonthKey,
  getTodayISO,
} from '../utils/dateUtils';
import { ITEM_COLOR_CLASSES, THEME_PALETTES } from '../utils/themePalettes';
import { MonthlyProgressChart } from './MonthlyProgressChart';
import { StatusDropdown } from './StatusControl';

interface DashboardViewProps {
  onOpenPlannerWithCampus: (campusId: string) => void;
  onOpenPlannerForMonth: (monthKey: string) => void;
  onOpenPlannerForDate: (dateKey: string) => void;
  onOpenDailyTracking: (dateKey?: string) => void;
  onOpenRewards: () => void;
  onOpenSettingsTab: (tab: SettingsTab) => void;
  onViewPost: (post: ContentPost) => void;
  onEditPost: (post: ContentPost) => void;
}

const MINI_WEEKDAYS = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];

export function DashboardView({
  onOpenPlannerWithCampus,
  onOpenPlannerForMonth,
  onOpenPlannerForDate,
  onOpenDailyTracking,
  onOpenRewards,
  onOpenSettingsTab,
  onViewPost,
  onEditPost,
}: DashboardViewProps) {
  const {
    posts,
    dailyTracking,
    campuses,
    campusMap,
    topicMap,
    settings,
    rewards,
    updatePost,
    seedStarterPosts,
  } = usePlanner();

  const palette = THEME_PALETTES[settings.themePalette] ?? THEME_PALETTES.emerald;
  const todayISO = getTodayISO();
  const currentMonthKey = getMonthKey(todayISO);
  const [selectedScope, setSelectedScope] = useState<string>(currentMonthKey);
  const [seeding, setSeeding] = useState(false);

  const availableMonths = useMemo(() => {
    const set = new Set<string>([currentMonthKey]);
    posts.forEach((p) => {
      if (p.plannedDate) set.add(getMonthKey(p.plannedDate));
    });
    return Array.from(set).sort();
  }, [posts, currentMonthKey]);

  const scopedPosts = useMemo(() => {
    if (selectedScope === 'all') return posts;
    return posts.filter((p) => getMonthKey(p.plannedDate) === selectedScope);
  }, [posts, selectedScope]);

  const metrics = useMemo(() => {
    const total = scopedPosts.length;
    const done = scopedPosts.filter((p) => p.status === PostStatus.PostDone).length;
    const pending = scopedPosts.filter((p) => p.status === PostStatus.Planned).length;
    const notProper = scopedPosts.filter((p) => p.status === PostStatus.NotProper).length;
    const completionPct = total > 0 ? Math.round((done / total) * 1000) / 10 : 0;
    return { total, done, pending, notProper, completionPct };
  }, [scopedPosts]);

  // Today's post status & daily tracking snapshot
  const todaySnapshot = useMemo(() => {
    const todayPosts = posts.filter((p) => p.plannedDate === todayISO);
    const todayLogs = dailyTracking.filter((d) => d.date === todayISO);

    const postedLogs = todayLogs.filter(
      (d) => d.trackingStatus === DailyTrackingStatus.Posted
    ).length;
    const missedLogs = todayLogs.filter(
      (d) => d.trackingStatus === DailyTrackingStatus.NotPosted
    ).length;
    const notReqLogs = todayLogs.filter(
      (d) => d.trackingStatus === DailyTrackingStatus.NotRequired
    ).length;

    const postsDoneToday = todayPosts.filter((p) => p.status === PostStatus.PostDone).length;
    const postsPendingToday = todayPosts.filter((p) => p.status === PostStatus.Planned).length;
    const effectivePosted = Math.max(postedLogs, postsDoneToday);

    let headline = 'No Posts Today';
    let subtext = 'Schedule or log a post anytime';

    if (todayPosts.length === 0 && todayLogs.length === 0) {
      headline = 'No Posts Today';
      subtext = 'Free schedule — plan or log if needed';
    } else if (missedLogs > 0 && effectivePosted === 0) {
      headline = `${missedLogs} Missed`;
      subtext = 'Review reason in Daily Tracking';
    } else if (notReqLogs > 0 && todayPosts.length === 0) {
      headline = 'Not Required';
      subtext = 'Marked post not required today';
    } else if (postsPendingToday > 0 && postedLogs < todayPosts.length) {
      headline = `${postsPendingToday} Pending`;
      subtext = `${effectivePosted}/${todayPosts.length} posted today`;
    } else {
      headline = 'All Posted';
      subtext = `${Math.max(effectivePosted, 1)} published today`;
    }

    return {
      todayPostsCount: todayPosts.length,
      postedCount: effectivePosted,
      missedCount: missedLogs,
      notReqCount: notReqLogs,
      pendingCount: Math.max(0, todayPosts.length - effectivePosted - notReqLogs),
      headline,
      subtext,
    };
  }, [posts, dailyTracking, todayISO]);

  const campusSummary = useMemo(() => {
    return campuses.map((campus) => {
      const campusPosts = scopedPosts.filter((p) => p.campusId === campus.id);
      const total = campusPosts.length;
      const done = campusPosts.filter((p) => p.status === PostStatus.PostDone).length;
      const planned = campusPosts.filter((p) => p.status === PostStatus.Planned).length;
      const notProper = campusPosts.filter((p) => p.status === PostStatus.NotProper).length;
      const pct = total > 0 ? Math.round((done / total) * 100) : 0;
      return {
        campus,
        total,
        done,
        planned,
        notProper,
        pct,
      };
    });
  }, [campuses, scopedPosts]);

  // Recent & action-needed posts
  const recentPosts = useMemo(() => {
    const sorted = [...scopedPosts].sort((a, b) => {
      // Show Not Proper first, then closest planned dates
      if (a.status === PostStatus.NotProper && b.status !== PostStatus.NotProper) return -1;
      if (b.status === PostStatus.NotProper && a.status !== PostStatus.NotProper) return 1;
      return b.plannedDate.localeCompare(a.plannedDate);
    });
    return sorted.slice(0, 6);
  }, [scopedPosts]);

  // Mini Calendar data
  const miniMonthKey = selectedScope === 'all' ? currentMonthKey : selectedScope;
  const miniCalendarCells = useMemo(() => getCalendarDays(miniMonthKey), [miniMonthKey]);
  const postsByDateMap = useMemo(() => {
    const map = new Map<string, ContentPost[]>();
    posts.forEach((p) => {
      const list = map.get(p.plannedDate) ?? [];
      list.push(p);
      map.set(p.plannedDate, list);
    });
    return map;
  }, [posts]);

  const scopeLabel =
    selectedScope === 'all' ? 'All Recorded Months' : formatMonthLabel(selectedScope);

  const handleSeedStarter = async () => {
    if (seeding) return;
    setSeeding(true);
    try {
      await seedStarterPosts();
    } finally {
      setSeeding(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Section Header & Period Filter */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-xl sm:text-2xl font-bold text-slate-900">
            {settings.academyName} Overview
          </h2>
          <p className="text-sm text-slate-500 mt-0.5">
            Live metrics & schedule insights for{' '}
            <span className="font-semibold text-slate-700">{scopeLabel}</span>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <label htmlFor="dashboard-period-select" className="text-xs font-medium text-slate-500">
            Period:
          </label>
          <select
            id="dashboard-period-select"
            value={selectedScope}
            onChange={(e) => setSelectedScope(e.target.value)}
            className="bg-white border border-slate-200 rounded-lg px-3 py-2 text-sm font-medium text-slate-800 min-h-[40px] focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-700 shadow-xs"
          >
            <option value="all">All Months ({posts.length} posts)</option>
            {availableMonths.map((mk) => (
              <option key={mk} value={mk}>
                {formatMonthLabel(mk)}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={() =>
              onOpenPlannerForMonth(selectedScope === 'all' ? currentMonthKey : selectedScope)
            }
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-sm font-semibold rounded-lg transition-all min-h-[40px] whitespace-nowrap ${palette.primaryBtn}`}
          >
            <span>Open Planner</span>
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>
      </div>

      {/* 6 Colorful Gradient Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
        {/* 1. Total Planned Posts */}
        <motion.div
          whileHover={{ y: -3 }}
          transition={{ duration: 0.16 }}
          className="rounded-2xl bg-gradient-to-br from-indigo-600 via-indigo-600 to-blue-700 text-white p-5 shadow-md"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold text-indigo-100">Total Planned</span>
            <span className="w-9 h-9 rounded-xl bg-white/18 flex items-center justify-center shrink-0">
              <Layers className="w-4.5 h-4.5 text-white" aria-hidden="true" />
            </span>
          </div>
          <div className="mt-3 font-display text-2xl sm:text-3xl font-bold tabular-nums">
            {metrics.total}
          </div>
          <p className="mt-1 text-xs text-indigo-100/90">Scheduled across campuses</p>
        </motion.div>

        {/* 2. Posts Done */}
        <motion.div
          whileHover={{ y: -3 }}
          transition={{ duration: 0.16 }}
          className="rounded-2xl bg-gradient-to-br from-emerald-600 via-emerald-600 to-teal-700 text-white p-5 shadow-md"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold text-emerald-100">
              {settings.statusLabels.PostDone}
            </span>
            <span className="w-9 h-9 rounded-xl bg-white/18 flex items-center justify-center shrink-0">
              <CheckCircle2 className="w-4.5 h-4.5 text-white" aria-hidden="true" />
            </span>
          </div>
          <div className="mt-3 font-display text-2xl sm:text-3xl font-bold tabular-nums">
            {metrics.done}
          </div>
          <p className="mt-1 text-xs text-emerald-100/90">Published & verified</p>
        </motion.div>

        {/* 3. Pending Posts */}
        <motion.div
          whileHover={{ y: -3 }}
          transition={{ duration: 0.16 }}
          className="rounded-2xl bg-gradient-to-br from-sky-500 via-sky-600 to-cyan-700 text-white p-5 shadow-md"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold text-sky-100">
              Pending ({settings.statusLabels.Planned})
            </span>
            <span className="w-9 h-9 rounded-xl bg-white/18 flex items-center justify-center shrink-0">
              <Clock className="w-4.5 h-4.5 text-white" aria-hidden="true" />
            </span>
          </div>
          <div className="mt-3 font-display text-2xl sm:text-3xl font-bold tabular-nums">
            {metrics.pending}
          </div>
          <p className="mt-1 text-xs text-sky-100/90">Upcoming in queue</p>
        </motion.div>

        {/* 4. Not Proper Posts */}
        <motion.div
          whileHover={{ y: -3 }}
          transition={{ duration: 0.16 }}
          className="rounded-2xl bg-gradient-to-br from-rose-500 via-rose-600 to-pink-700 text-white p-5 shadow-md"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold text-rose-100">
              {settings.statusLabels.NotProper}
            </span>
            <span className="w-9 h-9 rounded-xl bg-white/18 flex items-center justify-center shrink-0">
              <AlertTriangle className="w-4.5 h-4.5 text-white" aria-hidden="true" />
            </span>
          </div>
          <div className="mt-3 font-display text-2xl sm:text-3xl font-bold tabular-nums">
            {metrics.notProper}
          </div>
          <p className="mt-1 text-xs text-rose-100/90">Flagged for revision</p>
        </motion.div>

        {/* 5. Completion Percentage */}
        <motion.div
          whileHover={{ y: -3 }}
          transition={{ duration: 0.16 }}
          className="rounded-2xl bg-gradient-to-br from-amber-500 via-orange-500 to-orange-600 text-white p-5 shadow-md"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold text-amber-100">Completion Rate</span>
            <span className="w-9 h-9 rounded-xl bg-white/20 flex items-center justify-center shrink-0">
              <Percent className="w-4.5 h-4.5 text-white" aria-hidden="true" />
            </span>
          </div>
          <div className="mt-3 font-display text-2xl sm:text-3xl font-bold tabular-nums">
            {metrics.completionPct}%
          </div>
          <div className="mt-2.5 w-full h-1.5 rounded-full bg-white/25 overflow-hidden">
            <motion.div
              initial={{ width: 0 }}
              animate={{ width: `${Math.min(100, metrics.completionPct)}%` }}
              transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
              className="h-full bg-white rounded-full"
            />
          </div>
        </motion.div>

        {/* 6. Today's Post Status */}
        <motion.button
          type="button"
          whileHover={{ y: -3 }}
          transition={{ duration: 0.16 }}
          onClick={() => onOpenDailyTracking(todayISO)}
          className="text-left rounded-2xl bg-gradient-to-br from-violet-600 via-purple-600 to-fuchsia-700 text-white p-5 shadow-md focus:outline-none focus-visible:ring-2 focus-visible:ring-violet-400"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold text-violet-100">Today&apos;s Status</span>
            <span className="w-9 h-9 rounded-xl bg-white/18 flex items-center justify-center shrink-0">
              <ClipboardCheck className="w-4.5 h-4.5 text-white" aria-hidden="true" />
            </span>
          </div>
          <div className="mt-3 font-display text-xl sm:text-2xl font-bold truncate">
            {todaySnapshot.headline}
          </div>
          <p className="mt-1 text-xs text-violet-100/90 truncate">{todaySnapshot.subtext}</p>
        </motion.button>
      </div>

      {/* Motivational Banner */}
      <div
        className={`rounded-2xl bg-gradient-to-r ${palette.heroGradient} text-white p-4 sm:p-5 shadow-md flex flex-col md:flex-row md:items-center justify-between gap-4`}
      >
        <div className="flex items-center gap-3.5 min-w-0">
          <span className="w-11 h-11 rounded-xl bg-white/15 flex items-center justify-center shrink-0">
            <Award className="w-6 h-6 text-amber-200" aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2 text-xs text-amber-200 font-semibold">
              <span>
                Level {rewards.level.level}: {rewards.level.title}
              </span>
              <span aria-hidden="true">·</span>
              <span className="inline-flex items-center gap-1">
                <Flame className="w-3.5 h-3.5" aria-hidden="true" />
                {rewards.currentStreak}d streak
              </span>
            </div>
            <p className="text-sm font-medium text-white mt-0.5 truncate">
              {rewards.encouragementMessage}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <div className="text-xs bg-white/15 px-3 py-2 rounded-lg font-mono tabular-nums">
            <span className="font-bold text-amber-200">{rewards.totalPoints} pts</span>
            <span className="text-white/85">
              {' '}
              · Weekly {rewards.weeklyDoneCount}/{rewards.weeklyTarget}
            </span>
          </div>
          <button
            type="button"
            onClick={onOpenRewards}
            className="px-3.5 py-2 text-xs font-semibold bg-white text-slate-900 hover:bg-amber-50 rounded-lg transition-colors min-h-[38px] whitespace-nowrap"
          >
            View Rewards
          </button>
        </div>
      </div>

      {/* Main Analytics Grid: Monthly Progress Chart + Campus-wise Summary */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-stretch">
        <div className="xl:col-span-7 flex flex-col">
          <MonthlyProgressChart
            posts={posts}
            selectedMonthKey={selectedScope}
            activeMonthFallback={currentMonthKey}
          />
        </div>

        {/* Campus-wise Post Summary */}
        <section className="xl:col-span-5 bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 shadow-xs flex flex-col">
          <div className="flex items-center justify-between gap-2 mb-4">
            <div>
              <h2 className="font-display text-base font-semibold text-slate-900">
                Campus-wise Post Summary
              </h2>
              <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
                Click any campus to filter the planner
              </p>
            </div>
            <Building2 className={`w-4.5 h-4.5 ${palette.accentText} shrink-0`} aria-hidden="true" />
          </div>

          {campusSummary.length === 0 ? (
            <div className="flex-1 flex items-center justify-center py-8 text-sm text-slate-500">
              No campuses configured yet. Add campuses in Settings.
            </div>
          ) : (
            <div className="divide-y divide-slate-100 flex-1">
              {campusSummary.map(({ campus, total, done, planned, notProper, pct }) => {
                const cStyle = ITEM_COLOR_CLASSES[campus.color] ?? ITEM_COLOR_CLASSES.emerald;
                return (
                  <button
                    key={campus.id}
                    type="button"
                    onClick={() => onOpenPlannerWithCampus(campus.id)}
                    className="w-full py-3 px-2 -mx-2 rounded-lg hover:bg-slate-50 transition-colors text-left group focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-700"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span className={`w-2.5 h-2.5 rounded-full shrink-0 ${cStyle.dot}`} />
                        <div className="min-w-0">
                          <div className="text-sm font-semibold text-slate-900 group-hover:text-emerald-800 truncate">
                            {campus.name}
                          </div>
                          <div className="text-xs text-slate-500 flex items-center gap-2 mt-0.5">
                            <span className="font-mono">{campus.code}</span>
                            <span aria-hidden="true">·</span>
                            <span className="truncate">{campus.location}</span>
                          </div>
                        </div>
                      </div>

                      <div className="text-right shrink-0">
                        <div className="text-sm font-mono font-semibold text-slate-900 tabular-nums">
                          {pct}%
                        </div>
                        <div className="text-xs text-slate-500 tabular-nums">
                          {done}/{total} done
                        </div>
                      </div>
                    </div>

                    <div className="mt-2 flex items-center gap-3">
                      <div className="flex-1 h-1.5 rounded-full bg-slate-100 overflow-hidden">
                        <div
                          className={`h-full rounded-full transition-all duration-300 ${cStyle.bar}`}
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                      <div className="flex items-center gap-2 text-[11px] font-mono tabular-nums shrink-0">
                        <span className="text-sky-700">{planned}P</span>
                        <span className="text-rose-700">{notProper}NP</span>
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </section>
      </div>

      {/* Middle Widget Row: Mini Calendar + Daily Tracking Summary + Rewards & Quick Settings */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Mini Content Calendar */}
        <section className="lg:col-span-5 bg-white border border-slate-200 rounded-2xl p-5 shadow-xs flex flex-col">
          <div className="flex items-center justify-between gap-2 mb-3">
            <div>
              <h3 className="font-display text-base font-semibold text-slate-900">
                Mini Content Calendar
              </h3>
              <p className="text-xs text-slate-500">
                {formatMonthLabel(miniMonthKey)} · Click a date to open planner
              </p>
            </div>
            <button
              type="button"
              onClick={() => onOpenPlannerForMonth(miniMonthKey)}
              className={`text-xs font-semibold ${palette.accentText} hover:underline inline-flex items-center gap-1`}
            >
              <CalendarDays className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Full View</span>
            </button>
          </div>

          <div className="grid grid-cols-7 gap-1 text-center mb-1">
            {MINI_WEEKDAYS.map((d, i) => (
              <div key={`${d}-${i}`} className="text-[11px] font-semibold text-slate-400 py-1">
                {d}
              </div>
            ))}
          </div>

          <div className="grid grid-cols-7 gap-1 flex-1">
            {miniCalendarCells.map((cell) => {
              const dayPosts = postsByDateMap.get(cell.dateKey) ?? [];
              const isToday = cell.dateKey === todayISO;
              const hasDone = dayPosts.some((p) => p.status === PostStatus.PostDone);
              const hasPlanned = dayPosts.some((p) => p.status === PostStatus.Planned);
              const hasNotProper = dayPosts.some((p) => p.status === PostStatus.NotProper);

              return (
                <button
                  key={cell.dateKey}
                  type="button"
                  onClick={() => onOpenPlannerForDate(cell.dateKey)}
                  title={`${formatReadableDate(cell.dateKey)}: ${dayPosts.length} post(s)`}
                  className={`h-9 rounded-lg flex flex-col items-center justify-center text-xs transition-colors ${
                    isToday
                      ? `${palette.todayBadgeClass} font-bold shadow-xs`
                      : cell.inCurrentMonth
                      ? 'text-slate-800 hover:bg-slate-100 font-medium'
                      : 'text-slate-300 hover:bg-slate-50'
                  }`}
                >
                  <span className="leading-none tabular-nums">{cell.dayNumber}</span>
                  {dayPosts.length > 0 && (
                    <span className="flex items-center gap-0.5 mt-1">
                      {hasDone && (
                        <span
                          className={`w-1.5 h-1.5 rounded-full ${
                            isToday ? 'bg-white' : 'bg-emerald-500'
                          }`}
                        />
                      )}
                      {hasPlanned && (
                        <span
                          className={`w-1.5 h-1.5 rounded-full ${
                            isToday ? 'bg-amber-200' : 'bg-sky-500'
                          }`}
                        />
                      )}
                      {hasNotProper && (
                        <span
                          className={`w-1.5 h-1.5 rounded-full ${
                            isToday ? 'bg-rose-200' : 'bg-rose-500'
                          }`}
                        />
                      )}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </section>

        {/* Daily Post Tracking Summary */}
        <section className="lg:col-span-4 bg-white border border-slate-200 rounded-2xl p-5 shadow-xs flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between gap-2 mb-3">
              <div>
                <h3 className="font-display text-base font-semibold text-slate-900">
                  Daily Post Tracking
                </h3>
                <p className="text-xs text-slate-500">{formatReadableDate(todayISO)}</p>
              </div>
              <span className="w-9 h-9 rounded-xl bg-violet-50 text-violet-700 flex items-center justify-center shrink-0">
                <ClipboardCheck className="w-4.5 h-4.5" aria-hidden="true" />
              </span>
            </div>

            <div className="grid grid-cols-3 gap-2.5 my-3">
              <div className="p-2.5 rounded-xl bg-emerald-50 border border-emerald-200/70 text-center">
                <div className="font-mono text-lg font-bold text-emerald-700 tabular-nums">
                  {todaySnapshot.postedCount}
                </div>
                <div className="text-[11px] font-medium text-emerald-800">Posted</div>
              </div>
              <div className="p-2.5 rounded-xl bg-sky-50 border border-sky-200/70 text-center">
                <div className="font-mono text-lg font-bold text-sky-700 tabular-nums">
                  {todaySnapshot.pendingCount}
                </div>
                <div className="text-[11px] font-medium text-sky-800">Pending</div>
              </div>
              <div className="p-2.5 rounded-xl bg-rose-50 border border-rose-200/70 text-center">
                <div className="font-mono text-lg font-bold text-rose-700 tabular-nums">
                  {todaySnapshot.missedCount}
                </div>
                <div className="text-[11px] font-medium text-rose-800">Not Posted</div>
              </div>
            </div>

            {todaySnapshot.pendingCount > 0 ? (
              <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900">
                <span className="font-semibold">Friendly reminder:</span> You have{' '}
                {todaySnapshot.pendingCount} planned{' '}
                {todaySnapshot.pendingCount === 1 ? 'post' : 'posts'} remaining today. Log your
                posting time or update status to keep your streak alive!
              </div>
            ) : (
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-600">
                Track planned vs. actual posting times and record clear reasons whenever a schedule
                changes.
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={() => onOpenDailyTracking(todayISO)}
            className="mt-4 w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs sm:text-sm font-semibold rounded-xl bg-slate-900 hover:bg-slate-800 text-white transition-colors min-h-[40px]"
          >
            <span>Open Daily Tracking</span>
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </button>
        </section>

        {/* Rewards Summary & Quick Settings Card */}
        <div className="lg:col-span-3 flex flex-col gap-4">
          {/* Rewards Snapshot */}
          <section className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs flex-1">
            <div className="flex items-center justify-between gap-2 mb-3">
              <h3 className="font-display text-sm font-semibold text-slate-900">
                Achievements
              </h3>
              <button
                type="button"
                onClick={onOpenRewards}
                className={`text-xs font-semibold ${palette.accentText} hover:underline`}
              >
                All ({rewards.unlockedBadgeCount}/{rewards.badges.length})
              </button>
            </div>

            <div className="space-y-2.5">
              <div className="flex items-center justify-between text-xs">
                <span className="text-slate-600">Daily Goal</span>
                <span className="font-mono font-semibold text-slate-900 tabular-nums">
                  {rewards.dailyDoneCount}/{rewards.dailyTarget}
                </span>
              </div>
              <div className="w-full h-1.5 rounded-full bg-slate-100 overflow-hidden">
                <div
                  className={`h-full rounded-full ${palette.progressFill}`}
                  style={{
                    width: `${Math.min(
                      100,
                      Math.round((rewards.dailyDoneCount / Math.max(1, rewards.dailyTarget)) * 100)
                    )}%`,
                  }}
                />
              </div>

              <div className="flex items-center gap-2 pt-1 flex-wrap">
                {rewards.badges.slice(0, 4).map((b) => (
                  <span
                    key={b.id}
                    title={`${b.title}: ${b.description}`}
                    className={`inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] font-medium border ${
                      b.unlocked
                        ? 'bg-amber-50 border-amber-200 text-amber-800'
                        : 'bg-slate-50 border-slate-200 text-slate-400'
                    }`}
                  >
                    <Trophy className="w-3 h-3 shrink-0" aria-hidden="true" />
                    <span className="truncate max-w-[90px]">{b.title}</span>
                  </span>
                ))}
              </div>
            </div>
          </section>

          {/* Quick Settings */}
          <section className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs">
            <div className="flex items-center justify-between gap-2 mb-3">
              <h3 className="font-display text-sm font-semibold text-slate-900">Quick Settings</h3>
              <Settings className="w-4 h-4 text-slate-400" aria-hidden="true" />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => onOpenSettingsTab('branding')}
                className="flex items-center gap-1.5 px-2.5 py-2 rounded-lg border border-slate-200 hover:bg-slate-50 text-xs font-medium text-slate-700 transition-colors text-left"
              >
                <ImageIcon className="w-3.5 h-3.5 text-emerald-600 shrink-0" aria-hidden="true" />
                <span className="truncate">Logo</span>
              </button>
              <button
                type="button"
                onClick={() => onOpenSettingsTab('theme')}
                className="flex items-center gap-1.5 px-2.5 py-2 rounded-lg border border-slate-200 hover:bg-slate-50 text-xs font-medium text-slate-700 transition-colors text-left"
              >
                <Palette className="w-3.5 h-3.5 text-indigo-600 shrink-0" aria-hidden="true" />
                <span className="truncate">Theme</span>
              </button>
              <button
                type="button"
                onClick={() => onOpenSettingsTab('taxonomy')}
                className="flex items-center gap-1.5 px-2.5 py-2 rounded-lg border border-slate-200 hover:bg-slate-50 text-xs font-medium text-slate-700 transition-colors text-left"
              >
                <Building2 className="w-3.5 h-3.5 text-sky-600 shrink-0" aria-hidden="true" />
                <span className="truncate">Campuses</span>
              </button>
              <button
                type="button"
                onClick={() => onOpenSettingsTab('rewards')}
                className="flex items-center gap-1.5 px-2.5 py-2 rounded-lg border border-slate-200 hover:bg-slate-50 text-xs font-medium text-slate-700 transition-colors text-left"
              >
                <SlidersHorizontal
                  className="w-3.5 h-3.5 text-amber-600 shrink-0"
                  aria-hidden="true"
                />
                <span className="truncate">Rewards</span>
              </button>
            </div>
          </section>
        </div>
      </div>

      {/* Recent Posts & Action Queue */}
      <section className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-xs">
        <div className="px-5 sm:px-6 py-4 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h2 className="font-display text-base font-semibold text-slate-900">
              Recent Posts &amp; Action Queue
            </h2>
            <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
              Items needing review and recent content scheduled in {scopeLabel}
            </p>
          </div>
          <CalendarCheck2 className="w-4.5 h-4.5 text-slate-400 hidden sm:block" aria-hidden="true" />
        </div>

        {posts.length === 0 ? (
          <div className="p-8 text-center space-y-3">
            <p className="text-sm font-semibold text-slate-800">
              Your Firestore planner is ready for your first posts!
            </p>
            <p className="text-xs text-slate-500 max-w-md mx-auto">
              Add a new post using the button in the top bar, or generate a 4-post starter schedule
              to explore all features right away.
            </p>
            <button
              type="button"
              onClick={handleSeedStarter}
              disabled={seeding}
              className={`inline-flex items-center gap-2 px-4 py-2 text-xs sm:text-sm font-semibold rounded-lg transition-all min-h-[40px] ${palette.primaryBtn}`}
            >
              <Sparkles className="w-4 h-4" aria-hidden="true" />
              <span>{seeding ? 'Creating Starter Schedule...' : 'Create Starter Schedule'}</span>
            </button>
          </div>
        ) : recentPosts.length === 0 ? (
          <div className="p-8 text-center">
            <p className="text-sm font-medium text-slate-700">
              No posts scheduled in {scopeLabel}.
            </p>
            <p className="text-xs text-slate-500 mt-1">
              Use the Content Planner to schedule upcoming campus posts.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {recentPosts.map((post) => {
              const topic = topicMap.get(post.topicId);
              const campus = campusMap.get(post.campusId);

              return (
                <div
                  key={post.id}
                  className="px-5 sm:px-6 py-3.5 flex flex-col md:flex-row md:items-center justify-between gap-3 hover:bg-slate-50/80 transition-colors"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-semibold text-slate-900 truncate">
                        {topic?.name ?? 'General Topic'}
                      </span>
                      <span className="text-slate-300" aria-hidden="true">
                        ·
                      </span>
                      <span className="text-xs font-medium text-slate-600">
                        {campus?.name ?? 'Unassigned Campus'}
                      </span>
                      <span className="text-slate-300" aria-hidden="true">
                        ·
                      </span>
                      <span className="text-xs text-slate-500">{post.postType}</span>
                      {post.attachmentUrl && (
                        <span
                          title={post.attachmentName || 'Creative attached'}
                          className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-slate-100 text-[11px] font-medium text-slate-600"
                        >
                          <ImageIcon className="w-3 h-3" aria-hidden="true" />
                          <span>Media</span>
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-slate-500 mt-1 line-clamp-1">
                      {post.captionNotes || 'No caption or notes added.'}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-3 shrink-0">
                    <span className="text-xs font-mono tabular-nums text-slate-600">
                      {formatReadableDate(post.plannedDate)}
                    </span>

                    <StatusDropdown
                      compact
                      value={post.status}
                      ariaLabel={`Change status for ${topic?.name ?? 'post'}`}
                      onChange={(nextStatus) => void updatePost(post.id, { status: nextStatus })}
                    />

                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => onViewPost(post)}
                        aria-label="View post details"
                        className="inline-flex items-center justify-center w-9 h-9 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100 transition-colors"
                      >
                        <Eye className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onEditPost(post)}
                        aria-label="Edit post"
                        className="inline-flex items-center justify-center w-9 h-9 rounded-lg text-slate-500 hover:text-emerald-800 hover:bg-emerald-50 transition-colors"
                      >
                        <Pencil className="w-4 h-4" />
                      </button>
                    </div>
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
