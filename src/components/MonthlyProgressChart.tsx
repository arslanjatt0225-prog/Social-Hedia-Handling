import { useMemo, useState } from 'react';
import { ContentPost, PostStatus } from '../types/planner';
import { formatShortMonthLabel, getMonthKey, parseISODate } from '../utils/dateUtils';

interface MonthlyProgressChartProps {
  posts: ContentPost[];
  selectedMonthKey: string; // 'all' or 'YYYY-MM'
  activeMonthFallback: string; // e.g. '2026-12'
}

interface ChartBucket {
  key: string;
  label: string;
  done: number;
  planned: number;
  notProper: number;
  total: number;
  completionPct: number;
}

export function MonthlyProgressChart({
  posts,
  selectedMonthKey,
  activeMonthFallback,
}: MonthlyProgressChartProps) {
  const [chartMode, setChartMode] = useState<'monthly' | 'weekly'>('monthly');
  const [hoveredKey, setHoveredKey] = useState<string | null>(null);

  const targetMonthForWeekly =
    selectedMonthKey === 'all' ? activeMonthFallback : selectedMonthKey;

  const buckets = useMemo<ChartBucket[]>(() => {
    if (chartMode === 'monthly') {
      const monthSet = new Set<string>([activeMonthFallback]);
      posts.forEach((p) => {
        if (p.plannedDate) monthSet.add(getMonthKey(p.plannedDate));
      });
      const sortedMonths = Array.from(monthSet).sort();

      return sortedMonths.map((mk) => {
        const monthPosts = posts.filter((p) => getMonthKey(p.plannedDate) === mk);
        const done = monthPosts.filter((p) => p.status === PostStatus.PostDone).length;
        const planned = monthPosts.filter((p) => p.status === PostStatus.Planned).length;
        const notProper = monthPosts.filter((p) => p.status === PostStatus.NotProper).length;
        const total = monthPosts.length;
        return {
          key: mk,
          label: formatShortMonthLabel(mk),
          done,
          planned,
          notProper,
          total,
          completionPct: total > 0 ? Math.round((done / total) * 100) : 0,
        };
      });
    }

    // Weekly breakdown for targetMonthForWeekly (Weeks 1-5)
    const weekBuckets = [
      { key: 'w1', label: 'Days 1–7', min: 1, max: 7 },
      { key: 'w2', label: 'Days 8–14', min: 8, max: 14 },
      { key: 'w3', label: 'Days 15–21', min: 15, max: 21 },
      { key: 'w4', label: 'Days 22–28', min: 22, max: 28 },
      { key: 'w5', label: 'Days 29–31', min: 29, max: 31 },
    ];

    const monthPosts = posts.filter(
      (p) => getMonthKey(p.plannedDate) === targetMonthForWeekly
    );

    return weekBuckets.map((wb) => {
      const weekPosts = monthPosts.filter((p) => {
        const day = parseISODate(p.plannedDate).getDate();
        return day >= wb.min && day <= wb.max;
      });
      const done = weekPosts.filter((p) => p.status === PostStatus.PostDone).length;
      const planned = weekPosts.filter((p) => p.status === PostStatus.Planned).length;
      const notProper = weekPosts.filter((p) => p.status === PostStatus.NotProper).length;
      const total = weekPosts.length;
      return {
        key: wb.key,
        label: wb.label,
        done,
        planned,
        notProper,
        total,
        completionPct: total > 0 ? Math.round((done / total) * 100) : 0,
      };
    });
  }, [posts, chartMode, activeMonthFallback, targetMonthForWeekly]);

  const maxTotal = useMemo(() => {
    const highest = Math.max(...buckets.map((b) => b.total), 1);
    // Round up nicely for clean Y-axis ticks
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
    <section className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6 flex flex-col justify-between">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-5">
        <div>
          <h2 className="font-display text-base font-semibold text-slate-900">
            Monthly Progress Overview
          </h2>
          <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
            {chartMode === 'monthly'
              ? 'Post status distribution across planned months'
              : `Weekly breakdown for ${formatShortMonthLabel(targetMonthForWeekly)}`}
          </p>
        </div>

        <div
          role="tablist"
          aria-label="Chart granularity"
          className="inline-flex items-center p-1 bg-slate-100 rounded-lg self-start sm:self-auto"
        >
          <button
            type="button"
            role="tab"
            aria-selected={chartMode === 'monthly'}
            onClick={() => setChartMode('monthly')}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
              chartMode === 'monthly'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            By Month
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={chartMode === 'weekly'}
            onClick={() => setChartMode('weekly')}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
              chartMode === 'weekly'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Weekly Breakdown
          </button>
        </div>
      </div>

      {/* Legend + Active Period Summary Strip */}
      <div className="flex flex-wrap items-center justify-between gap-3 pb-4 mb-4 border-b border-slate-100">
        <div className="flex flex-wrap items-center gap-4 text-xs text-slate-600">
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-xs bg-emerald-700" aria-hidden="true" />
            <span>Post Done</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-xs bg-sky-600" aria-hidden="true" />
            <span>Planned</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-xs bg-rose-600" aria-hidden="true" />
            <span>Not Proper</span>
          </span>
        </div>

        {activeBucket && (
          <div className="text-xs text-slate-600 tabular-nums flex items-center gap-2">
            <span className="font-semibold text-slate-900">{activeBucket.label}:</span>
            <span>{activeBucket.done} done</span>
            <span aria-hidden="true" className="text-slate-300">
              ·
            </span>
            <span>{activeBucket.planned} planned</span>
            <span aria-hidden="true" className="text-slate-300">
              ·
            </span>
            <span className="text-rose-700">{activeBucket.notProper} not proper</span>
            <span aria-hidden="true" className="text-slate-300">
              ·
            </span>
            <span className="font-mono font-semibold text-emerald-800">
              {activeBucket.completionPct}%
            </span>
          </div>
        )}
      </div>

      {/* Responsive Stacked Bar Chart */}
      <div className="relative h-56 flex items-end gap-2 sm:gap-4 pt-4">
        {/* Y-Axis labels */}
        <div className="flex flex-col justify-between h-44 pr-2 text-[11px] font-mono tabular-nums text-slate-400 select-none shrink-0">
          {yTicks
            .slice()
            .reverse()
            .map((tick) => (
              <span key={tick} className="leading-none">
                {tick}
              </span>
            ))}
        </div>

        {/* Plot area */}
        <div className="relative flex-1 h-44 flex items-end justify-around gap-2 sm:gap-4 border-b border-slate-200">
          {/* Horizontal reference gridlines */}
          <div className="pointer-events-none absolute inset-0 flex flex-col justify-between">
            <div className="border-t border-dashed border-slate-100 w-full" />
            <div className="border-t border-dashed border-slate-100 w-full" />
            <div className="w-full" />
          </div>

          {buckets.map((bucket) => {
            const donePct = (bucket.done / maxTotal) * 100;
            const plannedPct = (bucket.planned / maxTotal) * 100;
            const notProperPct = (bucket.notProper / maxTotal) * 100;
            const isHighlighted = activeBucket?.key === bucket.key;

            return (
              <button
                key={bucket.key}
                type="button"
                onMouseEnter={() => setHoveredKey(bucket.key)}
                onFocus={() => setHoveredKey(bucket.key)}
                onMouseLeave={() => setHoveredKey(null)}
                className="group relative flex-1 max-w-[72px] h-full flex flex-col justify-end items-center focus:outline-none"
                aria-label={`${bucket.label}: ${bucket.done} done, ${bucket.planned} planned, ${bucket.notProper} not proper`}
              >
                {/* Total label above bar */}
                <span
                  className={`mb-1.5 text-[11px] font-mono tabular-nums transition-colors ${
                    isHighlighted ? 'text-slate-900 font-semibold' : 'text-slate-500'
                  }`}
                >
                  {bucket.total}
                </span>

                {/* Stacked bar column */}
                <div
                  className={`w-full max-w-[38px] rounded-t-md overflow-hidden flex flex-col-reverse transition-opacity ${
                    isHighlighted ? 'ring-2 ring-emerald-900/20' : 'opacity-90 group-hover:opacity-100'
                  }`}
                  style={{ height: 'calc(100% - 22px)' }}
                >
                  {bucket.total === 0 ? (
                    <div className="w-full h-1 bg-slate-100 rounded-t-sm" />
                  ) : (
                    <>
                      {bucket.done > 0 && (
                        <div
                          className="w-full bg-emerald-700 transition-all duration-300"
                          style={{ height: `${donePct}%` }}
                        />
                      )}
                      {bucket.planned > 0 && (
                        <div
                          className="w-full bg-sky-600 transition-all duration-300"
                          style={{ height: `${plannedPct}%` }}
                        />
                      )}
                      {bucket.notProper > 0 && (
                        <div
                          className="w-full bg-rose-600 transition-all duration-300"
                          style={{ height: `${notProperPct}%` }}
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
      <div className="flex items-center gap-2 sm:gap-4 mt-2.5 pl-6">
        <div className="flex-1 flex justify-around gap-2 sm:gap-4">
          {buckets.map((bucket) => (
            <div
              key={bucket.key}
              className={`flex-1 max-w-[72px] text-center text-xs truncate ${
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
