import {
  AlertTriangle,
  ArrowRight,
  BellRing,
  Building2,
  CalendarClock,
  CalendarDays,
  CheckCircle2,
  Clock,
  Eye,
  Film,
  Image as ImageIcon,
  Layers,
  Pencil,
  Sparkles,
  UserCheck,
} from 'lucide-react';
import { motion } from 'motion/react';
import { useMemo, useState } from 'react';
import { usePlanner } from '../context/PlannerContext';
import { ContentPost, WorkflowStatus } from '../types/planner';
import { formatMonthLabel, formatReadableDate, getMonthKey, getTodayISO } from '../utils/dateUtils';
import { formatTime12h, getNextReminderSlotForPost } from '../utils/reminderEngine';
import { isReadyOrCompleted, needsReminderStatus } from '../utils/statusStyles';
import { ITEM_COLOR_CLASSES, THEME_PALETTES } from '../utils/themePalettes';
import { MonthlyProgressChart } from './MonthlyProgressChart';
import { StatusBadge, StatusDropdown } from './StatusControl';

interface DashboardViewProps {
  onOpenPlannerWithCampus: (campusId: string) => void;
  onOpenPlannerForMonth: (monthKey: string) => void;
  onOpenPlannerForDate: (dateKey: string) => void;
  onOpenReminders: () => void;
  onOpenApprovals: () => void;
  onViewPost: (post: ContentPost) => void;
  onEditPost: (post: ContentPost) => void;
}

export function DashboardView({
  onOpenPlannerWithCampus,
  onOpenPlannerForMonth,
  onOpenPlannerForDate,
  onOpenReminders,
  onOpenApprovals,
  onViewPost,
  onEditPost,
}: DashboardViewProps) {
  const {
    posts,
    reminderLogs,
    campuses,
    campusMap,
    topicMap,
    settings,
    isAdmin,
    canEditPosts,
    pendingUsersCount,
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
    const readyCount = scopedPosts.filter(
      (p) =>
        p.postStatus === WorkflowStatus.Ready || p.postStatus === WorkflowStatus.Scheduled
    ).length;
    const inProcessCount = scopedPosts.filter(
      (p) => p.postStatus === WorkflowStatus.InProcess || p.postStatus === WorkflowStatus.Idea
    ).length;
    const notReadyCount = scopedPosts.filter(
      (p) =>
        p.postStatus === WorkflowStatus.NotReady || p.postStatus === WorkflowStatus.Rescheduled
    ).length;
    const publishedCount = scopedPosts.filter(
      (p) => p.postStatus === WorkflowStatus.Published
    ).length;

    const storiesReadyCount = scopedPosts.filter((p) => isReadyOrCompleted(p.storyStatus)).length;
    const completionPct = total > 0 ? Math.round((publishedCount / total) * 100) : 0;
    const readinessPct =
      total > 0 ? Math.round(((readyCount + publishedCount) / total) * 100) : 0;

    return {
      total,
      readyCount,
      inProcessCount,
      notReadyCount,
      publishedCount,
      storiesReadyCount,
      completionPct,
      readinessPct,
    };
  }, [scopedPosts]);

  // Today's scheduled posts & stories
  const todayPosts = useMemo(
    () =>
      posts
        .filter((p) => p.plannedDate === todayISO || p.storyPlannedDate === todayISO)
        .sort((a, b) => a.plannedTime.localeCompare(b.plannedTime)),
    [posts, todayISO]
  );

  const todayStats = useMemo(() => {
    const duePosts = posts.filter((p) => p.plannedDate === todayISO);
    const needingReminder = duePosts.filter((p) => needsReminderStatus(p.postStatus));
    const storiesNotReady = duePosts.filter((p) => needsReminderStatus(p.storyStatus));
    const todayLogs = reminderLogs.filter((l) => l.sentAtIso.startsWith(todayISO));
    return {
      totalDue: duePosts.length,
      needingReminderCount: needingReminder.length,
      storiesNotReadyCount: storiesNotReady.length,
      sentTodayCount: todayLogs.length,
      nextSlot:
        needingReminder.length > 0
          ? getNextReminderSlotForPost(needingReminder[0], settings.reminderSettings)
          : null,
    };
  }, [posts, reminderLogs, todayISO, settings.reminderSettings]);

  // Upcoming scheduled content (after today)
  const upcomingPosts = useMemo(() => {
    return posts
      .filter((p) => p.plannedDate > todayISO)
      .sort((a, b) => {
        const d = a.plannedDate.localeCompare(b.plannedDate);
        return d !== 0 ? d : a.plannedTime.localeCompare(b.plannedTime);
      })
      .slice(0, 5);
  }, [posts, todayISO]);

  const campusSummary = useMemo(() => {
    return campuses.map((campus) => {
      const campusPosts = scopedPosts.filter((p) => p.campusId === campus.id);
      const total = campusPosts.length;
      const readyOrPub = campusPosts.filter((p) => isReadyOrCompleted(p.postStatus)).length;
      const storiesReady = campusPosts.filter((p) => isReadyOrCompleted(p.storyStatus)).length;
      const pct = total > 0 ? Math.round((readyOrPub / total) * 100) : 0;
      return { campus, total, readyOrPub, storiesReady, pct };
    });
  }, [campuses, scopedPosts]);

  const scopeLabel =
    selectedScope === 'all' ? 'All Recorded Months' : formatMonthLabel(selectedScope);

  const handleSeedStarter = async () => {
    if (seeding || !canEditPosts) return;
    setSeeding(true);
    try {
      await seedStarterPosts();
    } finally {
      setSeeding(false);
    }
  };

  return (
    <div className="space-y-3.5 sm:space-y-4">
      {/* Compact Header & Period Filter */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 sm:gap-3">
        <div>
          <h2 className="font-display text-base sm:text-xl font-bold text-slate-900">
            Monthly Content Overview
          </h2>
          <p className="text-xs text-slate-500">
            Tracking posts, Stories &amp; reminders for{' '}
            <span className="font-semibold text-slate-700">{scopeLabel}</span>
          </p>
        </div>

        <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2">
          <select
            aria-label="Dashboard month filter"
            value={selectedScope}
            onChange={(e) => setSelectedScope(e.target.value)}
            className="min-w-0 w-full sm:w-auto bg-white border border-slate-200 rounded-xl sm:rounded-lg px-3 py-1.5 text-xs sm:text-sm font-medium text-slate-800 h-10 sm:h-9 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-700 shadow-xs"
          >
            <option value="all">All Months ({posts.length})</option>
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
            className={`inline-flex items-center justify-center gap-1.5 px-3 py-1.5 text-xs sm:text-sm font-semibold rounded-xl sm:rounded-lg active:scale-[0.98] transition-all h-10 sm:h-9 whitespace-nowrap ${palette.primaryBtn}`}
          >
            <CalendarDays className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Open Schedule</span>
          </button>
        </div>
      </div>

      {/* Admin Pending Approvals Alert */}
      {isAdmin && pendingUsersCount > 0 && (
        <div className="rounded-2xl sm:rounded-xl bg-amber-50 border border-amber-200 px-3.5 sm:px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
          <div className="flex items-center gap-2.5 text-xs sm:text-sm text-amber-950 font-medium">
            <UserCheck className="w-4 h-4 text-amber-700 shrink-0" aria-hidden="true" />
            <span>
              <strong>{pendingUsersCount}</strong> team{' '}
              {pendingUsersCount === 1 ? 'member is' : 'members are'} waiting for approval.
            </span>
          </div>
          <button
            type="button"
            onClick={onOpenApprovals}
            className="w-full sm:w-auto px-3.5 py-2 rounded-xl sm:rounded-lg bg-amber-600 hover:bg-amber-700 active:scale-[0.98] text-white text-xs font-semibold transition-all min-h-[40px] sm:min-h-0"
          >
            Review Requests
          </button>
        </div>
      )}

      {/* 4 Compact Gradient KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-3">
        <motion.div
          whileHover={{ y: -2 }}
          transition={{ duration: 0.14 }}
          className="rounded-2xl sm:rounded-xl bg-gradient-to-br from-sky-600 to-indigo-700 text-white p-3.5 sm:p-4 shadow-sm"
        >
          <div className="flex items-center justify-between gap-1.5">
            <span className="text-[11px] font-semibold text-sky-100 truncate">Ready / Sched.</span>
            <CalendarClock className="w-4 h-4 text-white/85 shrink-0" aria-hidden="true" />
          </div>
          <div className="mt-1.5 sm:mt-2 font-display text-2xl font-bold tabular-nums">
            {metrics.readyCount}
          </div>
          <p className="text-[11px] text-sky-100/90 mt-0.5 truncate">
            {metrics.storiesReadyCount}/{metrics.total} Stories ready
          </p>
        </motion.div>

        <motion.div
          whileHover={{ y: -2 }}
          transition={{ duration: 0.14 }}
          className="rounded-2xl sm:rounded-xl bg-gradient-to-br from-amber-500 to-orange-600 text-white p-3.5 sm:p-4 shadow-sm"
        >
          <div className="flex items-center justify-between gap-1.5">
            <span className="text-[11px] font-semibold text-amber-100 truncate">In Process</span>
            <Clock className="w-4 h-4 text-white/85 shrink-0" aria-hidden="true" />
          </div>
          <div className="mt-1.5 sm:mt-2 font-display text-2xl font-bold tabular-nums">
            {metrics.inProcessCount}
          </div>
          <p className="text-[11px] text-amber-100/90 mt-0.5 truncate">In preparation</p>
        </motion.div>

        <motion.div
          whileHover={{ y: -2 }}
          transition={{ duration: 0.14 }}
          className="rounded-2xl sm:rounded-xl bg-gradient-to-br from-rose-500 to-pink-600 text-white p-3.5 sm:p-4 shadow-sm"
        >
          <div className="flex items-center justify-between gap-1.5">
            <span className="text-[11px] font-semibold text-rose-100 truncate">Needs Action</span>
            <AlertTriangle className="w-4 h-4 text-white/85 shrink-0" aria-hidden="true" />
          </div>
          <div className="mt-1.5 sm:mt-2 font-display text-2xl font-bold tabular-nums">
            {metrics.notReadyCount}
          </div>
          <p className="text-[11px] text-rose-100/90 mt-0.5 truncate">Not ready / resched.</p>
        </motion.div>

        <motion.div
          whileHover={{ y: -2 }}
          transition={{ duration: 0.14 }}
          className="rounded-2xl sm:rounded-xl bg-gradient-to-br from-emerald-600 to-teal-700 text-white p-3.5 sm:p-4 shadow-sm"
        >
          <div className="flex items-center justify-between gap-1.5">
            <span className="text-[11px] font-semibold text-emerald-100 truncate">Published</span>
            <CheckCircle2 className="w-4 h-4 text-white/85 shrink-0" aria-hidden="true" />
          </div>
          <div className="mt-1.5 sm:mt-2 font-display text-2xl font-bold tabular-nums">
            {metrics.publishedCount}
          </div>
          <p className="text-[11px] text-emerald-100/90 mt-0.5 truncate">
            {metrics.completionPct}% of {metrics.total} planned
          </p>
        </motion.div>
      </div>

      {/* Slim Monthly Completion & Readiness Progress Bar */}
      <div className="bg-white border border-slate-200 rounded-2xl sm:rounded-xl px-4 py-3 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 sm:gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <span className="w-9 h-9 sm:w-8 sm:h-8 rounded-xl sm:rounded-lg bg-slate-100 text-slate-700 flex items-center justify-center shrink-0">
            <Layers className="w-4 h-4" aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <p className="text-xs font-semibold text-slate-900 truncate">
              Monthly Progress · {metrics.publishedCount} Published ·{' '}
              {metrics.readyCount + metrics.publishedCount}/{metrics.total} Ready
            </p>
            <p className="text-[11px] text-slate-500 truncate">
              {metrics.storiesReadyCount}/{metrics.total} linked Stories ready for publishing
            </p>
          </div>
        </div>
        <div className="flex items-center gap-3 sm:w-64 shrink-0">
          <div className="flex-1 h-2 rounded-full bg-slate-100 overflow-hidden">
            <div
              className={`h-full rounded-full transition-all duration-300 ${palette.progressFill}`}
              style={{ width: `${metrics.readinessPct}%` }}
            />
          </div>
          <span className="text-xs font-mono font-bold text-slate-800 tabular-nums w-10 text-right">
            {metrics.readinessPct}%
          </span>
        </div>
      </div>

      {/* Today's Scheduled Posts & Stories + Reminder Status Card */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-3.5 sm:gap-4 items-start">
        {/* Today's Posts & Story Readiness */}
        <section className="xl:col-span-8 bg-white border border-slate-200 rounded-2xl sm:rounded-xl overflow-hidden shadow-xs">
          <div className="px-4 py-3 border-b border-slate-200 flex items-center justify-between gap-2">
            <div className="min-w-0">
              <h2 className="font-display text-sm sm:text-base font-semibold text-slate-900 truncate">
                Today&apos;s Scheduled Posts &amp; Stories
              </h2>
              <p className="text-xs text-slate-500">
                {formatReadableDate(todayISO)} · {todayPosts.length}{' '}
                {todayPosts.length === 1 ? 'item' : 'items'} scheduled
              </p>
            </div>
            <button
              type="button"
              onClick={() => onOpenPlannerForDate(todayISO)}
              className={`text-xs font-semibold ${palette.accentText} hover:underline inline-flex items-center gap-1 shrink-0 min-h-[36px] px-1`}
            >
              <span>Manage</span>
              <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          </div>

          {posts.length === 0 ? (
            <div className="p-6 text-center space-y-2.5">
              <p className="text-sm font-semibold text-slate-800">
                No monthly schedule items created yet
              </p>
              <p className="text-xs text-slate-500 max-w-md mx-auto">
                Add your first scheduled post and linked Story, or populate 4 realistic sample items to test the workflow.
              </p>
              {canEditPosts && (
                <button
                  type="button"
                  onClick={handleSeedStarter}
                  disabled={seeding}
                  className={`inline-flex items-center gap-1.5 px-4 py-2.5 text-xs font-semibold rounded-xl sm:rounded-lg min-h-[42px] sm:min-h-0 ${palette.primaryBtn}`}
                >
                  <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{seeding ? 'Adding Starter Posts...' : 'Load Sample Monthly Plan'}</span>
                </button>
              )}
            </div>
          ) : todayPosts.length === 0 ? (
            <div className="p-6 text-center space-y-1.5">
              <p className="text-sm font-medium text-slate-700">
                No posts or Stories scheduled for today
              </p>
              <p className="text-xs text-slate-500">
                2-hour reminders will activate automatically whenever a post is scheduled for today and not yet Ready.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {todayPosts.map((post) => {
                const campus = campusMap.get(post.campusId);
                const topic = topicMap.get(post.topicId);
                const postMediaReady = Boolean(post.postCreativeUrl);
                const storyMediaReady = Boolean(post.storyCreativeUrl);

                return (
                  <div
                    key={post.id}
                    className="p-3.5 sm:px-4 hover:bg-slate-50/70 transition-colors space-y-2.5"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="text-[11px] font-mono font-semibold text-slate-700 bg-slate-100 px-1.5 py-0.5 rounded">
                            {formatTime12h(post.plannedTime)}
                          </span>
                          <button
                            type="button"
                            onClick={() => onViewPost(post)}
                            className="text-sm font-semibold text-slate-900 hover:text-emerald-800 truncate text-left"
                          >
                            {post.title}
                          </button>
                        </div>
                        <p className="text-xs text-slate-500 mt-0.5 truncate">
                          {campus?.name ?? 'Campus'} · {topic?.name ?? 'Topic'} · {post.postType}
                        </p>
                      </div>

                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => onViewPost(post)}
                          aria-label={`View ${post.title}`}
                          className="w-10 h-10 sm:w-8 sm:h-8 rounded-xl sm:rounded-lg inline-flex items-center justify-center text-slate-500 hover:text-slate-900 hover:bg-slate-100 active:scale-95"
                        >
                          <Eye className="w-4 h-4" />
                        </button>
                        {canEditPosts && (
                          <button
                            type="button"
                            onClick={() => onEditPost(post)}
                            aria-label={`Edit ${post.title}`}
                            className="w-10 h-10 sm:w-8 sm:h-8 rounded-xl sm:rounded-lg inline-flex items-center justify-center text-slate-500 hover:text-emerald-800 hover:bg-emerald-50 active:scale-95"
                          >
                            <Pencil className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    </div>

                    {/* Side-by-side Post & Story readiness */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      <div className="min-w-0 flex items-center justify-between gap-2 px-3 py-2 sm:px-2.5 sm:py-1.5 rounded-xl sm:rounded-lg bg-slate-50 border border-slate-200/80">
                        <div className="flex items-center gap-1.5 text-xs text-slate-700 min-w-0">
                          {post.postCreativeType === 'video' ? (
                            <Film className="w-3.5 h-3.5 text-indigo-600 shrink-0" />
                          ) : (
                            <ImageIcon
                              className={`w-3.5 h-3.5 shrink-0 ${
                                postMediaReady ? 'text-emerald-600' : 'text-slate-400'
                              }`}
                            />
                          )}
                          <span className="font-medium truncate">
                            Post {postMediaReady ? '· Creative OK' : '· No media'}
                          </span>
                        </div>
                        <div className="shrink-0 max-w-[140px]">
                          <StatusDropdown
                            compact
                            disabled={!canEditPosts}
                            value={post.postStatus}
                            ariaLabel={`Post status for ${post.title}`}
                            onChange={(next) => void updatePost(post.id, { postStatus: next })}
                          />
                        </div>
                      </div>

                      <div className="min-w-0 flex items-center justify-between gap-2 px-3 py-2 sm:px-2.5 sm:py-1.5 rounded-xl sm:rounded-lg bg-slate-50 border border-slate-200/80">
                        <div className="flex items-center gap-1.5 text-xs text-slate-700 min-w-0">
                          {post.storyCreativeType === 'video' ? (
                            <Film className="w-3.5 h-3.5 text-indigo-600 shrink-0" />
                          ) : (
                            <ImageIcon
                              className={`w-3.5 h-3.5 shrink-0 ${
                                storyMediaReady ? 'text-emerald-600' : 'text-slate-400'
                              }`}
                            />
                          )}
                          <span className="font-medium truncate">
                            Story {storyMediaReady ? '· Uploaded' : '· Pending'}
                          </span>
                        </div>
                        <div className="shrink-0 max-w-[140px]">
                          <StatusDropdown
                            compact
                            disabled={!canEditPosts}
                            value={post.storyStatus}
                            ariaLabel={`Story status for ${post.title}`}
                            onChange={(next) => void updatePost(post.id, { storyStatus: next })}
                          />
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* Right Column: Reminder Status + Upcoming Scheduled Content */}
        <div className="xl:col-span-4 space-y-3.5 sm:space-y-4">
          {/* Reminder Status Card */}
          <section className="bg-white border border-slate-200 rounded-2xl sm:rounded-xl p-4 shadow-xs space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5 min-w-0">
                <span
                  className={`w-9 h-9 sm:w-8 sm:h-8 rounded-xl sm:rounded-lg flex items-center justify-center shrink-0 ${
                    settings.reminderSettings.enabled
                      ? 'bg-amber-100 text-amber-700'
                      : 'bg-slate-100 text-slate-500'
                  }`}
                >
                  <BellRing className="w-4 h-4" aria-hidden="true" />
                </span>
                <div className="min-w-0">
                  <h3 className="font-display text-sm font-semibold text-slate-900 truncate">
                    2-Hour Reminder Engine
                  </h3>
                  <p className="text-[11px] text-slate-500 truncate">
                    {settings.reminderSettings.enabled
                      ? `Every ${settings.reminderSettings.intervalHours}h · Quiet ${settings.reminderSettings.quietHoursStart}–${settings.reminderSettings.quietHoursEnd}`
                      : 'Paused in Settings'}
                  </p>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2 text-center">
              <div className="p-2.5 rounded-xl sm:rounded-lg bg-amber-50 border border-amber-200/80">
                <div className="font-mono text-base font-bold text-amber-800 tabular-nums">
                  {todayStats.needingReminderCount}
                </div>
                <div className="text-[11px] text-amber-800">Today Unready</div>
              </div>
              <div className="p-2.5 rounded-xl sm:rounded-lg bg-slate-50 border border-slate-200">
                <div className="font-mono text-base font-bold text-slate-800 tabular-nums">
                  {todayStats.sentTodayCount}
                </div>
                <div className="text-[11px] text-slate-600">Alerts Sent Today</div>
              </div>
            </div>

            {todayStats.nextSlot && (
              <p className="text-xs text-slate-600 bg-slate-50 border border-slate-200 rounded-xl sm:rounded-lg px-3 py-2">
                Next planned-time check at{' '}
                <strong className="font-mono text-slate-900">
                  {formatTime12h(todayStats.nextSlot)}
                </strong>
                {todayStats.storiesNotReadyCount > 0 && ' · includes Story readiness'}
              </p>
            )}

            <button
              type="button"
              onClick={onOpenReminders}
              className="w-full py-2.5 px-3 rounded-xl sm:rounded-lg bg-slate-900 hover:bg-slate-800 active:scale-[0.98] text-white text-xs font-semibold transition-all inline-flex items-center justify-center gap-1.5 min-h-[42px] sm:min-h-0"
            >
              <span>Open Reminders &amp; History</span>
              <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          </section>

          {/* Upcoming Scheduled Content */}
          <section className="bg-white border border-slate-200 rounded-2xl sm:rounded-xl overflow-hidden shadow-xs">
            <div className="px-4 py-3 border-b border-slate-200 flex items-center justify-between gap-2">
              <h3 className="font-display text-sm font-semibold text-slate-900">
                Upcoming Schedule
              </h3>
              <button
                type="button"
                onClick={() => onOpenPlannerForMonth(currentMonthKey)}
                className={`text-xs font-semibold ${palette.accentText} hover:underline min-h-[32px] px-1`}
              >
                Full List
              </button>
            </div>
            {upcomingPosts.length === 0 ? (
              <p className="p-4 text-xs text-slate-500 text-center">
                No upcoming posts scheduled after today.
              </p>
            ) : (
              <div className="divide-y divide-slate-100">
                {upcomingPosts.map((post) => (
                  <button
                    key={post.id}
                    type="button"
                    onClick={() => onViewPost(post)}
                    className="w-full px-4 py-3 text-left hover:bg-slate-50 active:bg-slate-100/70 transition-colors flex items-center justify-between gap-2.5 min-h-[56px]"
                  >
                    <div className="min-w-0">
                      <p className="text-xs sm:text-sm font-semibold text-slate-900 truncate">
                        {post.title}
                      </p>
                      <p className="text-[11px] text-slate-500 font-mono tabular-nums mt-0.5">
                        {formatReadableDate(post.plannedDate)} · {formatTime12h(post.plannedTime)}
                      </p>
                    </div>
                    <StatusBadge status={post.postStatus} compact />
                  </button>
                ))}
              </div>
            )}
          </section>
        </div>
      </div>

      {/* Bottom Row: Readiness Chart + Compact Campus Breakdown */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-3.5 sm:gap-4 items-stretch">
        <div className="xl:col-span-7 flex flex-col">
          <MonthlyProgressChart
            posts={posts}
            selectedMonthKey={selectedScope}
            activeMonthFallback={currentMonthKey}
          />
        </div>

        <section className="xl:col-span-5 bg-white border border-slate-200 rounded-2xl sm:rounded-xl p-4 sm:p-5 shadow-xs flex flex-col">
          <div className="flex items-center justify-between gap-2 mb-3">
            <div>
              <h2 className="font-display text-sm sm:text-base font-semibold text-slate-900">
                Campus Breakdown
              </h2>
              <p className="text-xs text-slate-500">Tap a campus to filter schedule</p>
            </div>
            <Building2 className={`w-4 h-4 ${palette.accentText} shrink-0`} aria-hidden="true" />
          </div>

          {campusSummary.length === 0 ? (
            <p className="text-xs text-slate-500 py-6 text-center">No campuses configured yet.</p>
          ) : (
            <div className="divide-y divide-slate-100">
              {campusSummary.map(({ campus, total, readyOrPub, storiesReady, pct }) => {
                const cStyle = ITEM_COLOR_CLASSES[campus.color] ?? ITEM_COLOR_CLASSES.emerald;
                return (
                  <button
                    key={campus.id}
                    type="button"
                    onClick={() => onOpenPlannerWithCampus(campus.id)}
                    className="w-full py-3 px-2 rounded-xl hover:bg-slate-50 active:bg-slate-100/70 transition-colors text-left"
                  >
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="inline-flex items-center gap-2 font-semibold text-slate-900 min-w-0 truncate">
                        <span className={`w-2 h-2 rounded-full shrink-0 ${cStyle.dot}`} />
                        <span className="truncate">{campus.name}</span>
                      </span>
                      <span className="font-mono text-[11px] sm:text-xs text-slate-700 tabular-nums shrink-0">
                        {readyOrPub}/{total} · Stories {storiesReady}/{total}
                      </span>
                    </div>
                    <div className="mt-2 h-1.5 rounded-full bg-slate-100 overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all duration-300 ${cStyle.bar}`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
