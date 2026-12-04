import { useMemo, useState } from 'react';
import { ContentPost, WorkflowStatus } from '../types/planner';
import { formatShortMonthLabel, getMonthKey, parseISODate } from '../utils/dateUtils';

interface MonthlyProgressChartProps {
  posts: ContentPost[];
  selectedMonthKey: string;
  activeMonthFallback: string;
}

interface ChartBucket {
  key: string;
  label: string;
  published: number;
  readyOrScheduled: number;
  inProcessOrIdea: number;
  notReadyOrRescheduled: number;
  total: number;
  completionPct: number;
}

function summarizeBucket(key: string, label: string, list: ContentPost[]): ChartBucket {
  const published = list.filter((p) => p.postStatus === WorkflowStatus.Published).length;
  const readyOrScheduled = list.filter(
    (p) => p.postStatus === WorkflowStatus.Ready || p.postStatus === WorkflowStatus.Scheduled
  ).length;
  const inProcessOrIdea = list.filter(
    (p) => p.postStatus === WorkflowStatus.InProcess || p.postStatus === WorkflowStatus.Idea
  ).length;
  const notReadyOrRescheduled = list.filter(
    (p) =>
      p.postStatus === WorkflowStatus.NotReady || p.postStatus === WorkflowStatus.Rescheduled
  ).length;
  const total = list.length;
  const completionPct =
    total > 0 ? Math.round(((published + readyOrScheduled) / total) * 100) : 0;

  return {
    key,
    label,
    published,
    readyOrScheduled,
    inProcessOrIdea,
    notReadyOrRescheduled,
    total,
    completionPct,
  };
}

export function MonthlyProgressChart({
  posts,
  selectedMonthKey,
  activeMonthFallback,
}: MonthlyProgressChartProps) {
  const [chartMode, setChartMode] = useState<'monthly' | 'weekly'>('weekly');
  const [hoveredKey, setHoveredKey] = useState<string | null>(null);

  const targetMonthForWeekly =
    selectedMonthKey === 'all' ? activeMonthFallback : selectedMonthKey;

  const buckets = useMemo<ChartBucket[]>(() => {
    if (chartMode === 'monthly') {
      const monthSet = new Set<string>([activeMonthFallback]);
      posts.forEach((p) => {
        if (p.plannedDate) monthSet.add(getMonthKey(p.plannedDate));
      });
      const sortedMonths = Array.from(monthSet).sort().slice(-6);

      return sortedMonths.map((mk) => {
        const monthPosts = posts.filter((p) => getMonthKey(p.plannedDate) === mk);
        return summarizeBucket(mk, formatShortMonthLabel(mk), monthPosts);
      });
    }

    const weekBuckets = [
      { key: 'w1', label: '1–7', min: 1, max: 7 },
      { key: 'w2', label: '8–14', min: 8, max: 14 },
      { key: 'w3', label: '15–21', min: 15, max: 21 },
      { key: 'w4', label: '22–28', min: 22, max: 28 },
      { key: 'w5', label: '29–31', min: 29, max: 31 },
    ];

    const monthPosts = posts.filter(
      (p) => getMonthKey(p.plannedDate) === targetMonthForWeekly
    );

    return weekBuckets.map((wb) => {
      const weekPosts = monthPosts.filter((p) => {
        const day = parseISODate(p.plannedDate).getDate();
        return day >= wb.min && day <= wb.max;
      });
      return summarizeBucket(wb.key, wb.label, weekPosts);
    });
  }, [posts, chartMode, activeMonthFallback, targetMonthForWeekly]);

  const maxTotal = useMemo(() => {
    const highest = Math.max(...buckets.map((b) => b.total), 1);
    return Math.max(4, Math.ceil(highest / 2) * 2);
  }, [buckets]);

  const activeBucket = useMemo(() => {
    if (hoveredKey) {
      return buckets.find((b) => b.key === hoveredKey) ?? buckets[buckets.length - 1];
    }
    if (chartMode === 'monthly') {
      return (
        buckets.find((b) => b.key === targetMonthForWeekly) ??
        buckets[buckets.length - 1]
      );
    }
    return buckets[0];
  }, [buckets, hoveredKey, chartMode, targetMonthForWeekly]);

  const yTicks = [0, Math.round(maxTotal / 2), maxTotal];

  return (
    <section className="bg-white border border-slate-200 rounded-2xl sm:rounded-xl p-4 sm:p-5 shadow-xs flex flex-col justify-between">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 mb-3.5">
        <div>
          <h2 className="font-display text-sm sm:text-base font-semibold text-slate-900">
            Schedule Readiness Progress
          </h2>
          <p className="text-xs text-slate-500">
            {chartMode === 'monthly'
              ? 'Workflow pipeline across recent months'
              : `Weekly breakdown for ${formatShortMonthLabel(targetMonthForWeekly)}`}
          </p>
        </div>

        <div
          role="tablist"
          aria-label="Chart view"
          className="grid grid-cols-2 sm:inline-flex items-center p-1 sm:p-0.5 bg-slate-100 rounded-xl sm:rounded-lg w-full sm:w-auto"
        >
          <button
            type="button"
            role="tab"
            aria-selected={chartMode === 'weekly'}
            onClick={() => setChartMode('weekly')}
            className={`px-2.5 py-1.5 sm:py-1 text-xs font-medium rounded-lg sm:rounded-md transition-colors whitespace-nowrap min-h-[36px] sm:min-h-0 ${
              chartMode === 'weekly'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            This Month Weeks
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={chartMode === 'monthly'}
            onClick={() => setChartMode('monthly')}
            className={`px-2.5 py-1.5 sm:py-1 text-xs font-medium rounded-lg sm:rounded-md transition-colors whitespace-nowrap min-h-[36px] sm:min-h-0 ${
              chartMode === 'monthly'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            By Month
          </button>
        </div>
      </div>

      {/* Compact Legend */}
      <div className="flex flex-wrap items-center justify-between gap-2 pb-3 mb-3 border-b border-slate-100 text-[11px]">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-slate-600">
          <span className="inline-flex items-center gap-1">
            <span className="w-2 h-2 rounded-xs bg-emerald-600" aria-hidden="true" />
            <span>Published</span>
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="w-2 h-2 rounded-xs bg-sky-500" aria-hidden="true" />
            <span>Ready</span>
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="w-2 h-2 rounded-xs bg-amber-500" aria-hidden="true" />
            <span>Process</span>
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="w-2 h-2 rounded-xs bg-rose-500" aria-hidden="true" />
            <span>Not Ready</span>
          </span>
        </div>

        {activeBucket && (
          <div className="text-slate-600 tabular-nums flex items-center gap-1.5">
            <span className="font-semibold text-slate-900">{activeBucket.label}:</span>
            <span>{activeBucket.published} pub</span>
            <span>·</span>
            <span>{activeBucket.readyOrScheduled} ready</span>
            <span>·</span>
            <span className="font-mono font-semibold text-emerald-700">
              {activeBucket.completionPct}%
            </span>
          </div>
        )}
      </div>

      {/* Compact Stacked Bar Chart */}
      <div className="relative h-44 flex items-end gap-2 sm:gap-3 pt-2">
        <div className="flex flex-col justify-between h-36 pr-1.5 text-[10px] font-mono tabular-nums text-slate-400 select-none shrink-0">
          {yTicks
            .slice()
            .reverse()
            .map((tick) => (
              <span key={tick} className="leading-none">
                {tick}
              </span>
            ))}
        </div>

        <div className="relative flex-1 h-36 flex items-end justify-around gap-2 sm:gap-3 border-b border-slate-200">
          <div className="pointer-events-none absolute inset-0 flex flex-col justify-between">
            <div className="border-t border-dashed border-slate-100 w-full" />
            <div className="border-t border-dashed border-slate-100 w-full" />
            <div className="w-full" />
          </div>

          {buckets.map((bucket) => {
            const pubPct = (bucket.published / maxTotal) * 100;
            const readyPct = (bucket.readyOrScheduled / maxTotal) * 100;
            const procPct = (bucket.inProcessOrIdea / maxTotal) * 100;
            const notReadyPct = (bucket.notReadyOrRescheduled / maxTotal) * 100;
            const isHighlighted = activeBucket?.key === bucket.key;

            return (
              <button
                key={bucket.key}
                type="button"
                onClick={() => setHoveredKey(bucket.key)}
                onMouseEnter={() => setHoveredKey(bucket.key)}
                onFocus={() => setHoveredKey(bucket.key)}
                onMouseLeave={() => setHoveredKey(null)}
                className="group relative flex-1 max-w-[64px] h-full flex flex-col justify-end items-center focus:outline-none active:scale-95 transition-transform"
                aria-label={`${bucket.label}: ${bucket.published} published, ${bucket.readyOrScheduled} ready`}
              >
                <span
                  className={`mb-1 text-[10px] font-mono tabular-nums ${
                    isHighlighted ? 'text-slate-900 font-semibold' : 'text-slate-500'
                  }`}
                >
                  {bucket.total}
                </span>

                <div
                  className={`w-full max-w-[30px] rounded-t-md overflow-hidden flex flex-col-reverse transition-opacity ${
                    isHighlighted ? 'ring-2 ring-emerald-700/20' : 'opacity-90 group-hover:opacity-100'
                  }`}
                  style={{ height: 'calc(100% - 18px)' }}
                >
                  {bucket.total === 0 ? (
                    <div className="w-full h-1 bg-slate-100 rounded-t-sm" />
                  ) : (
                    <>
                      {bucket.published > 0 && (
                        <div
                          className="w-full bg-emerald-600 transition-all duration-300"
                          style={{ height: `${pubPct}%` }}
                        />
                      )}
                      {bucket.readyOrScheduled > 0 && (
                        <div
                          className="w-full bg-sky-500 transition-all duration-300"
                          style={{ height: `${readyPct}%` }}
                        />
                      )}
                      {bucket.inProcessOrIdea > 0 && (
                        <div
                          className="w-full bg-amber-500 transition-all duration-300"
                          style={{ height: `${procPct}%` }}
                        />
                      )}
                      {bucket.notReadyOrRescheduled > 0 && (
                        <div
                          className="w-full bg-rose-500 transition-all duration-300"
                          style={{ height: `${notReadyPct}%` }}
                        />
                      )}
                    </>
                  )}
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* X-Axis Labels */}
      <div className="flex items-center gap-2 sm:gap-3 mt-2 pl-5">
        <div className="flex-1 flex justify-around gap-2 sm:gap-3">
          {buckets.map((bucket) => (
            <div
              key={bucket.key}
              className={`flex-1 max-w-[64px] text-center text-[11px] truncate ${
                activeBucket?.key === bucket.key
                  ? 'font-semibold text-slate-900'
                  : 'text-slate-500'
              }`}
            >
              {bucket.label}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
