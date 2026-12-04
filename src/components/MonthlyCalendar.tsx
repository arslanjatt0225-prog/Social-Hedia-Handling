import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useMemo } from 'react';
import { usePlanner } from '../context/PlannerContext';
import { ContentPost, WorkflowStatus } from '../types/planner';
import {
  formatMonthLabel,
  getCalendarDays,
  getTodayISO,
  shiftMonthKey,
} from '../utils/dateUtils';
import { formatTime12h } from '../utils/reminderEngine';
import { isReadyOrCompleted, WORKFLOW_STATUS_STYLES } from '../utils/statusStyles';
import { THEME_PALETTES } from '../utils/themePalettes';

interface MonthlyCalendarProps {
  monthKey: string;
  selectedDate: string;
  posts: ContentPost[];
  onChangeMonth: (nextMonthKey: string) => void;
  onSelectDate: (dateKey: string) => void;
}

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export function MonthlyCalendar({
  monthKey,
  selectedDate,
  posts,
  onChangeMonth,
  onSelectDate,
}: MonthlyCalendarProps) {
  const { settings } = usePlanner();
  const palette = THEME_PALETTES[settings.themePalette] ?? THEME_PALETTES.emerald;
  const todayISO = getTodayISO();

  const days = useMemo(() => getCalendarDays(monthKey), [monthKey]);

  const postsByDate = useMemo(() => {
    const map = new Map<string, ContentPost[]>();
    posts.forEach((post) => {
      const list = map.get(post.plannedDate) ?? [];
      list.push(post);
      map.set(post.plannedDate, list);
    });
    return map;
  }, [posts]);

  const handleJumpToday = () => {
    onChangeMonth(todayISO.slice(0, 7));
    onSelectDate(todayISO);
  };

  return (
    <div className="bg-white border border-slate-200 rounded-2xl sm:rounded-xl overflow-hidden shadow-xs">
      <div className="px-4 py-2.5 border-b border-slate-200 flex items-center justify-between gap-2">
        <h3 className="font-display text-sm sm:text-base font-semibold text-slate-900 truncate">
          {formatMonthLabel(monthKey)}
        </h3>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={handleJumpToday}
            className="px-3 py-1 text-xs font-medium text-slate-700 hover:text-slate-900 bg-slate-100 hover:bg-slate-200 rounded-xl sm:rounded-md transition-colors h-9 sm:h-8 whitespace-nowrap"
          >
            Today
          </button>
          <button
            type="button"
            onClick={() => onChangeMonth(shiftMonthKey(monthKey, -1))}
            aria-label="Previous month"
            className="inline-flex items-center justify-center w-9 h-9 sm:w-8 sm:h-8 rounded-xl sm:rounded-lg border border-slate-200 text-slate-600 hover:text-slate-900 hover:bg-slate-50 active:scale-95 transition-all"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => onChangeMonth(shiftMonthKey(monthKey, 1))}
            aria-label="Next month"
            className="inline-flex items-center justify-center w-9 h-9 sm:w-8 sm:h-8 rounded-xl sm:rounded-lg border border-slate-200 text-slate-600 hover:text-slate-900 hover:bg-slate-50 active:scale-95 transition-all"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      <div className="grid grid-cols-7 border-b border-slate-200 bg-slate-50/80">
        {WEEKDAYS.map((day) => (
          <div
            key={day}
            className="py-1.5 text-center text-[11px] font-semibold text-slate-500 tracking-wide"
          >
            {day}
          </div>
        ))}
      </div>

      <div className="grid grid-cols-7 divide-x divide-y divide-slate-100">
        {days.map((cell) => {
          const dayPosts = postsByDate.get(cell.dateKey) ?? [];
          const isSelected = cell.dateKey === selectedDate;
          const isToday = cell.dateKey === todayISO;

          const publishedCount = dayPosts.filter(
            (p) => p.postStatus === WorkflowStatus.Published
          ).length;
          const readyCount = dayPosts.filter(
            (p) =>
              p.postStatus === WorkflowStatus.Ready || p.postStatus === WorkflowStatus.Scheduled
          ).length;
          const attentionCount = dayPosts.filter((p) => !isReadyOrCompleted(p.postStatus)).length;

          return (
            <button
              key={cell.dateKey}
              type="button"
              onClick={() => {
                if (!cell.inCurrentMonth) {
                  onChangeMonth(cell.dateKey.slice(0, 7));
                }
                onSelectDate(cell.dateKey);
              }}
              aria-label={`${cell.dateKey}, ${dayPosts.length} planned posts`}
              aria-pressed={isSelected}
              className={`group relative min-h-[52px] sm:min-h-[76px] p-1 sm:p-1.5 text-left flex flex-col justify-between transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-emerald-700 ${
                isSelected
                  ? palette.selectedCellClass
                  : cell.inCurrentMonth
                  ? 'bg-white hover:bg-slate-50'
                  : 'bg-slate-50/50 text-slate-400 hover:bg-slate-100/70'
              }`}
            >
              <div className="flex items-center justify-between gap-1 w-full">
                <span
                  className={`inline-flex items-center justify-center w-5 h-5 sm:w-6 sm:h-6 rounded-md text-[11px] sm:text-xs font-mono tabular-nums ${
                    isToday
                      ? `${palette.todayBadgeClass} font-semibold`
                      : isSelected
                      ? 'text-slate-950 font-bold'
                      : cell.inCurrentMonth
                      ? 'text-slate-800 font-medium'
                      : 'text-slate-400'
                  }`}
                >
                  {cell.dayNumber}
                </span>

                {dayPosts.length > 0 && (
                  <span className="text-[10px] font-mono tabular-nums font-semibold text-slate-500">
                    {dayPosts.length}
                  </span>
                )}
              </div>

              {dayPosts.length > 0 && (
                <div className="flex sm:hidden items-center gap-0.5 mt-1">
                  {publishedCount > 0 && (
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-600" aria-hidden="true" />
                  )}
                  {readyCount > 0 && (
                    <span className="w-1.5 h-1.5 rounded-full bg-sky-500" aria-hidden="true" />
                  )}
                  {attentionCount > 0 && (
                    <span className="w-1.5 h-1.5 rounded-full bg-amber-500" aria-hidden="true" />
                  )}
                </div>
              )}

              {dayPosts.length > 0 && (
                <div className="hidden sm:flex flex-col gap-0.5 mt-1 w-full overflow-hidden">
                  {dayPosts.slice(0, 2).map((post) => {
                    const style = WORKFLOW_STATUS_STYLES[post.postStatus];
                    return (
                      <div
                        key={post.id}
                        className={`flex items-center gap-1 px-1 py-0.5 rounded text-[10px] leading-tight truncate border ${style.surfaceClass} ${style.borderClass} ${style.textClass}`}
                      >
                        <span
                          className={`w-1.5 h-1.5 rounded-full shrink-0 ${style.dotColorClass}`}
                          aria-hidden="true"
                        />
                        <span className="truncate font-medium">
                          {formatTime12h(post.plannedTime).replace(':00 ', '')} · {post.title}
                        </span>
                      </div>
                    );
                  })}
                  {dayPosts.length > 2 && (
                    <span className="text-[10px] font-mono text-slate-500 pl-1">
                      +{dayPosts.length - 2} more
                    </span>
                  )}
                </div>
              )}
            </button>
          );
        })}
      </div>

      <div className="px-4 py-2 bg-slate-50/70 border-t border-slate-200 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-600">
        <div className="flex flex-wrap items-center gap-3">
          <span className="inline-flex items-center gap-1">
            <span className="w-2 h-2 rounded-full bg-emerald-600" aria-hidden="true" />
            <span>Published</span>
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="w-2 h-2 rounded-full bg-teal-600" aria-hidden="true" />
            <span>Ready / Scheduled</span>
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="w-2 h-2 rounded-full bg-amber-500" aria-hidden="true" />
            <span>In Process / Idea</span>
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="w-2 h-2 rounded-full bg-rose-600" aria-hidden="true" />
            <span>Not Ready</span>
          </span>
        </div>
        <span className="text-slate-500">Tap any date to inspect or schedule</span>
      </div>
    </div>
  );
}
