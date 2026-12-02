import {
  AlertTriangle,
  ArrowRight,
  Building2,
  CalendarCheck2,
  CheckCircle2,
  Clock,
  Eye,
  Layers,
  Pencil,
  Percent,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { usePlanner } from '../context/PlannerContext';
import { ContentPost, PostStatus } from '../types/planner';
import {
  formatMonthLabel,
  formatReadableDate,
  getMonthKey,
  TODAY_ISO,
} from '../utils/dateUtils';
import { MonthlyProgressChart } from './MonthlyProgressChart';
import { StatusDropdown } from './StatusControl';

interface DashboardViewProps {
  onOpenPlannerWithCampus: (campusId: string) => void;
  onOpenPlannerForMonth: (monthKey: string) => void;
  onViewPost: (post: ContentPost) => void;
  onEditPost: (post: ContentPost) => void;
}

export function DashboardView({
  onOpenPlannerWithCampus,
  onOpenPlannerForMonth,
  onViewPost,
  onEditPost,
}: DashboardViewProps) {
  const { posts, campuses, campusMap, topicMap, updatePost } = usePlanner();
  const currentMonthKey = getMonthKey(TODAY_ISO); // '2026-12'
  const [selectedScope, setSelectedScope] = useState<string>(currentMonthKey);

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

  const attentionPosts = useMemo(() => {
    const notProper = scopedPosts
      .filter((p) => p.status === PostStatus.NotProper)
      .sort((a, b) => a.plannedDate.localeCompare(b.plannedDate));
    const upcomingPlanned = scopedPosts
      .filter((p) => p.status === PostStatus.Planned)
      .sort((a, b) => a.plannedDate.localeCompare(b.plannedDate));
    return [...notProper, ...upcomingPlanned].slice(0, 6);
  }, [scopedPosts]);

  const scopeLabel =
    selectedScope === 'all' ? 'All Recorded Months' : formatMonthLabel(selectedScope);

  return (
    <div className="space-y-6">
      {/* Section Header & Period Filter */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-xl sm:text-2xl font-bold text-slate-900">
            Academy Content Performance
          </h2>
          <p className="text-sm text-slate-500 mt-0.5">
            Showing metrics for <span className="font-medium text-slate-700">{scopeLabel}</span>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <label htmlFor="dashboard-period-select" className="text-xs font-medium text-slate-500">
            Reporting Period:
          </label>
          <select
            id="dashboard-period-select"
            value={selectedScope}
            onChange={(e) => setSelectedScope(e.target.value)}
            className="bg-white border border-slate-200 rounded-lg px-3 py-2 text-sm font-medium text-slate-800 min-h-[40px] focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-800"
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
            onClick={() => onOpenPlannerForMonth(selectedScope === 'all' ? currentMonthKey : selectedScope)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-sm font-medium text-emerald-900 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 rounded-lg transition-colors min-h-[40px] whitespace-nowrap"
          >
            <span>Open Planner</span>
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>
      </div>

      {/* 5 Summary KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-4">
        {/* 1. Total Planned Posts */}
        <div className="bg-white border border-slate-200 rounded-xl p-5 hover:border-slate-300 transition-colors">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-slate-500">Total Planned Posts</span>
            <span className="w-8 h-8 rounded-lg bg-slate-100 text-slate-700 flex items-center justify-center shrink-0">
              <Layers className="w-4 h-4" aria-hidden="true" />
            </span>
          </div>
          <div className="mt-3 font-display text-2xl sm:text-3xl font-bold text-slate-900 tabular-nums">
            {metrics.total}
          </div>
          <p className="mt-1 text-xs text-slate-500">Scheduled across campuses</p>
        </div>

        {/* 2. Posts Done */}
        <div className="bg-white border border-slate-200 rounded-xl p-5 hover:border-emerald-300 transition-colors">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-slate-500">Posts Done</span>
            <span className="w-8 h-8 rounded-lg bg-emerald-50 text-emerald-800 flex items-center justify-center shrink-0">
              <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
            </span>
          </div>
          <div className="mt-3 font-display text-2xl sm:text-3xl font-bold text-emerald-800 tabular-nums">
            {metrics.done}
          </div>
          <p className="mt-1 text-xs text-slate-500">Published & verified</p>
        </div>

        {/* 3. Pending Posts */}
        <div className="bg-white border border-slate-200 rounded-xl p-5 hover:border-sky-300 transition-colors">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-slate-500">Pending Posts</span>
            <span className="w-8 h-8 rounded-lg bg-sky-50 text-sky-700 flex items-center justify-center shrink-0">
              <Clock className="w-4 h-4" aria-hidden="true" />
            </span>
          </div>
          <div className="mt-3 font-display text-2xl sm:text-3xl font-bold text-sky-700 tabular-nums">
            {metrics.pending}
          </div>
          <p className="mt-1 text-xs text-slate-500">Status set to Planned</p>
        </div>

        {/* 4. Not Proper Posts */}
        <div className="bg-white border border-slate-200 rounded-xl p-5 hover:border-rose-300 transition-colors">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-slate-500">Not Proper Posts</span>
            <span className="w-8 h-8 rounded-lg bg-rose-50 text-rose-700 flex items-center justify-center shrink-0">
              <AlertTriangle className="w-4 h-4" aria-hidden="true" />
            </span>
          </div>
          <div className="mt-3 font-display text-2xl sm:text-3xl font-bold text-rose-700 tabular-nums">
            {metrics.notProper}
          </div>
          <p className="mt-1 text-xs text-slate-500">Flagged for revision</p>
        </div>

        {/* 5. Completion Percentage */}
        <div className="bg-white border border-slate-200 rounded-xl p-5 hover:border-emerald-300 transition-colors sm:col-span-2 lg:col-span-1">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-slate-500">Completion Rate</span>
            <span className="w-8 h-8 rounded-lg bg-amber-50 text-amber-700 flex items-center justify-center shrink-0">
              <Percent className="w-4 h-4" aria-hidden="true" />
            </span>
          </div>
          <div className="mt-3 font-display text-2xl sm:text-3xl font-bold text-slate-900 tabular-nums">
            {metrics.completionPct}%
          </div>
          <div className="mt-2.5 w-full h-1.5 rounded-full bg-slate-100 overflow-hidden">
            <div
              className="h-full bg-emerald-700 rounded-full transition-all duration-300"
              style={{ width: `${Math.min(100, metrics.completionPct)}%` }}
            />
          </div>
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
        <section className="xl:col-span-5 bg-white border border-slate-200 rounded-xl p-5 sm:p-6 flex flex-col">
          <div className="flex items-center justify-between gap-2 mb-4">
            <div>
              <h2 className="font-display text-base font-semibold text-slate-900">
                Campus-wise Post Summary
              </h2>
              <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
                Click any campus to filter the planner
              </p>
            </div>
            <Building2 className="w-4.5 h-4.5 text-slate-400 shrink-0" aria-hidden="true" />
          </div>

          {campusSummary.length === 0 ? (
            <div className="flex-1 flex items-center justify-center py-8 text-sm text-slate-500">
              No campuses configured yet.
            </div>
          ) : (
            <div className="divide-y divide-slate-100 flex-1">
              {campusSummary.map(({ campus, total, done, planned, notProper, pct }) => (
                <button
                  key={campus.id}
                  type="button"
                  onClick={() => onOpenPlannerWithCampus(campus.id)}
                  className="w-full py-3 px-2 -mx-2 rounded-lg hover:bg-slate-50 transition-colors text-left group focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-800"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <div className="text-sm font-semibold text-slate-900 group-hover:text-emerald-900 truncate">
                        {campus.name}
                      </div>
                      <div className="text-xs text-slate-500 flex items-center gap-2 mt-0.5">
                        <span className="font-mono">{campus.code}</span>
                        <span aria-hidden="true">·</span>
                        <span className="truncate">{campus.location}</span>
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
                        className="h-full bg-emerald-700 rounded-full transition-all duration-300"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                    <div className="flex items-center gap-2 text-[11px] font-mono tabular-nums shrink-0">
                      <span className="text-sky-700">{planned}P</span>
                      <span className="text-rose-700">{notProper}NP</span>
                    </div>
                  </div>
                </button>
              ))}
            </div>
          )}
        </section>
      </div>

      {/* Upcoming & Needs Attention Queue */}
      <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-5 sm:px-6 py-4 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h2 className="font-display text-base font-semibold text-slate-900">
              Action Queue & Upcoming Schedule
            </h2>
            <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
              Flagged items requiring correction and upcoming planned posts in {scopeLabel}
            </p>
          </div>
          <CalendarCheck2 className="w-4.5 h-4.5 text-slate-400 hidden sm:block" aria-hidden="true" />
        </div>

        {attentionPosts.length === 0 ? (
          <div className="p-8 text-center">
            <p className="text-sm font-medium text-slate-700">
              All scheduled posts in this period are complete.
            </p>
            <p className="text-xs text-slate-500 mt-1">
              Use the Content Planner to schedule upcoming campus posts.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {attentionPosts.map((post) => {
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
                      onChange={(nextStatus) => updatePost(post.id, { status: nextStatus })}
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
                        className="inline-flex items-center justify-center w-9 h-9 rounded-lg text-slate-500 hover:text-emerald-900 hover:bg-emerald-50 transition-colors"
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
