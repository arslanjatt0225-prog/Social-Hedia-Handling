import {
  ArrowUpDown,
  Calendar,
  CalendarRange,
  ChevronLeft,
  ChevronRight,
  Eye,
  Film,
  FilterX,
  Image as ImageIcon,
  List,
  Pencil,
  Plus,
  Search,
  SlidersHorizontal,
  Trash2,
  X,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { usePlanner } from '../context/PlannerContext';
import {
  ContentPost,
  PlannerFilters,
  WORKFLOW_STATUS_ORDER,
} from '../types/planner';
import {
  formatLongDate,
  formatMonthLabel,
  formatReadableDate,
  getMonthKey,
  getTodayISO,
  getWeekDatesISO,
  parseISODate,
  shiftDateISO,
} from '../utils/dateUtils';
import { formatTime12h } from '../utils/reminderEngine';
import { WORKFLOW_STATUS_STYLES } from '../utils/statusStyles';
import { THEME_PALETTES } from '../utils/themePalettes';
import { MonthlyCalendar } from './MonthlyCalendar';
import { StatusDropdown } from './StatusControl';

interface ContentPlannerViewProps {
  selectedDate: string;
  activeMonthKey: string;
  filters: PlannerFilters;
  onChangeSelectedDate: (date: string) => void;
  onChangeActiveMonth: (monthKey: string) => void;
  onChangeFilters: (next: PlannerFilters) => void;
  onAddPostForDate: (date: string) => void;
  onViewPost: (post: ContentPost) => void;
  onEditPost: (post: ContentPost) => void;
  onDeletePost: (post: ContentPost) => void;
}

type PlannerScopeMode = 'selected-date' | 'current-month' | 'all-dates';
type SortOption = 'date-asc' | 'date-desc' | 'title-asc' | 'status';

export function ContentPlannerView({
  selectedDate,
  activeMonthKey,
  filters,
  onChangeSelectedDate,
  onChangeActiveMonth,
  onChangeFilters,
  onAddPostForDate,
  onViewPost,
  onEditPost,
  onDeletePost,
}: ContentPlannerViewProps) {
  const {
    posts,
    campuses,
    topics,
    campusMap,
    topicMap,
    settings,
    canEditPosts,
    canDeletePosts,
    updatePost,
  } = usePlanner();
  const palette = THEME_PALETTES[settings.themePalette] ?? THEME_PALETTES.emerald;
  const todayISO = getTodayISO();

  const [viewMode, setViewMode] = useState<'calendar' | 'week' | 'table'>('calendar');
  const [listScope, setListScope] = useState<PlannerScopeMode>('current-month');
  const [sortBy, setSortBy] = useState<SortOption>('date-asc');
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  const getTopicName = (id: string) => topicMap.get(id)?.name ?? 'Topic';
  const getCampusName = (id: string) => campusMap.get(id)?.name ?? 'Campus';

  const filteredPosts = useMemo(() => {
    const q = filters.search.trim().toLowerCase();

    return posts
      .filter((post) => {
        if (filters.campusId !== 'all' && post.campusId !== filters.campusId) return false;
        if (filters.topicId !== 'all' && post.topicId !== filters.topicId) return false;
        if (filters.postStatus !== 'all' && post.postStatus !== filters.postStatus) return false;
        if (filters.storyStatus !== 'all' && post.storyStatus !== filters.storyStatus) return false;
        if (filters.dateFilter && post.plannedDate !== filters.dateFilter) return false;
        if (filters.onlyMissingStory && post.storyCreativeUrl) return false;

        if (q) {
          const matches =
            post.title.toLowerCase().includes(q) ||
            post.storyTitle.toLowerCase().includes(q) ||
            getTopicName(post.topicId).toLowerCase().includes(q) ||
            getCampusName(post.campusId).toLowerCase().includes(q) ||
            post.captionNotes.toLowerCase().includes(q) ||
            post.storyCaptionNotes.toLowerCase().includes(q) ||
            post.plannedDate.includes(q);
          if (!matches) return false;
        }
        return true;
      })
      .sort((a, b) => {
        if (sortBy === 'date-desc') {
          const d = b.plannedDate.localeCompare(a.plannedDate);
          return d !== 0 ? d : b.plannedTime.localeCompare(a.plannedTime);
        }
        if (sortBy === 'title-asc') {
          return a.title.localeCompare(b.title);
        }
        if (sortBy === 'status') return a.postStatus.localeCompare(b.postStatus);
        const d = a.plannedDate.localeCompare(b.plannedDate);
        return d !== 0 ? d : a.plannedTime.localeCompare(b.plannedTime);
      });
  }, [posts, filters, sortBy, topicMap, campusMap]);

  const displayedPosts = useMemo(() => {
    if (filters.dateFilter) return filteredPosts;
    if (listScope === 'selected-date') {
      return filteredPosts.filter((p) => p.plannedDate === selectedDate);
    }
    if (listScope === 'current-month') {
      return filteredPosts.filter((p) => getMonthKey(p.plannedDate) === activeMonthKey);
    }
    return filteredPosts;
  }, [listScope, filteredPosts, selectedDate, activeMonthKey, filters.dateFilter]);

  const weekDates = useMemo(() => getWeekDatesISO(selectedDate), [selectedDate]);

  const activeFilterCount =
    (filters.campusId !== 'all' ? 1 : 0) +
    (filters.topicId !== 'all' ? 1 : 0) +
    (filters.postStatus !== 'all' ? 1 : 0) +
    (filters.storyStatus !== 'all' ? 1 : 0) +
    (filters.dateFilter ? 1 : 0) +
    (filters.onlyMissingStory ? 1 : 0);

  const hasActiveFilters = filters.search !== '' || activeFilterCount > 0;

  const handleDateSelectorChange = (nextDate: string) => {
    if (!nextDate) {
      onChangeFilters({ ...filters, dateFilter: '' });
      return;
    }
    if (filters.dateFilter) {
      onChangeFilters({ ...filters, dateFilter: '' });
    }
    onChangeSelectedDate(nextDate);
    onChangeActiveMonth(getMonthKey(nextDate));
    setListScope('selected-date');
  };

  const handleShiftWeek = (deltaDays: number) => {
    const nextDate = shiftDateISO(selectedDate, deltaDays);
    onChangeSelectedDate(nextDate);
    onChangeActiveMonth(getMonthKey(nextDate));
  };

  const handleResetFilters = () => {
    onChangeFilters({
      search: '',
      campusId: 'all',
      topicId: 'all',
      postStatus: 'all',
      storyStatus: 'all',
      dateFilter: '',
      onlyMissingStory: false,
    });
  };

  const scopeHeading = useMemo(() => {
    if (filters.dateFilter) return `Posts for ${formatLongDate(filters.dateFilter)}`;
    if (listScope === 'selected-date') return `Planned for ${formatLongDate(selectedDate)}`;
    if (listScope === 'current-month') return `${formatMonthLabel(activeMonthKey)} Schedule`;
    return 'All Scheduled Posts';
  }, [filters.dateFilter, listScope, selectedDate, activeMonthKey]);

  return (
    <div className="space-y-3.5 sm:space-y-4">
      {/* Mobile-First Compact App Toolbar */}
      <div className="bg-white border border-slate-200 rounded-2xl sm:rounded-xl p-3 sm:p-4 space-y-2.5 sm:space-y-3 shadow-xs">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-2.5">
          <div className="flex flex-wrap items-center justify-between sm:justify-start gap-2">
            {/* View Mode */}
            <div
              role="tablist"
              aria-label="Schedule display mode"
              className="inline-flex items-center p-1 sm:p-0.5 bg-slate-100 rounded-xl sm:rounded-lg"
            >
              <button
                type="button"
                role="tab"
                aria-selected={viewMode === 'calendar'}
                onClick={() => setViewMode('calendar')}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-lg sm:rounded-md transition-colors whitespace-nowrap min-h-[34px] sm:min-h-0 ${
                  viewMode === 'calendar'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Calendar className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Month</span>
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={viewMode === 'week'}
                onClick={() => setViewMode('week')}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-lg sm:rounded-md transition-colors whitespace-nowrap min-h-[34px] sm:min-h-0 ${
                  viewMode === 'week'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <CalendarRange className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Week</span>
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={viewMode === 'table'}
                onClick={() => setViewMode('table')}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-lg sm:rounded-md transition-colors whitespace-nowrap min-h-[34px] sm:min-h-0 ${
                  viewMode === 'table'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <List className="w-3.5 h-3.5" aria-hidden="true" />
                <span>List</span>
              </button>
            </div>

            {/* Scope Toggle */}
            <div
              role="tablist"
              aria-label="Date range scope"
              className="inline-flex items-center p-1 sm:p-0.5 bg-slate-100 rounded-xl sm:rounded-lg"
            >
              <button
                type="button"
                role="tab"
                aria-selected={listScope === 'selected-date'}
                onClick={() => {
                  setListScope('selected-date');
                  if (filters.dateFilter) onChangeFilters({ ...filters, dateFilter: '' });
                }}
                className={`px-2.5 py-1.5 text-xs font-medium rounded-lg sm:rounded-md transition-colors whitespace-nowrap min-h-[34px] sm:min-h-0 ${
                  listScope === 'selected-date'
                    ? `bg-white ${palette.accentText} font-semibold shadow-xs`
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Day
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={listScope === 'current-month'}
                onClick={() => {
                  setListScope('current-month');
                  if (filters.dateFilter) onChangeFilters({ ...filters, dateFilter: '' });
                }}
                className={`px-2.5 py-1.5 text-xs font-medium rounded-lg sm:rounded-md transition-colors whitespace-nowrap min-h-[34px] sm:min-h-0 ${
                  listScope === 'current-month'
                    ? `bg-white ${palette.accentText} font-semibold shadow-xs`
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Month
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={listScope === 'all-dates'}
                onClick={() => {
                  setListScope('all-dates');
                  if (filters.dateFilter) onChangeFilters({ ...filters, dateFilter: '' });
                }}
                className={`px-2.5 py-1.5 text-xs font-medium rounded-lg sm:rounded-md transition-colors whitespace-nowrap min-h-[34px] sm:min-h-0 ${
                  listScope === 'all-dates'
                    ? `bg-white ${palette.accentText} font-semibold shadow-xs`
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                All
              </button>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <div className="relative flex-1 sm:w-56">
              <Search
                className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                type="search"
                value={filters.search}
                onChange={(e) => onChangeFilters({ ...filters, search: e.target.value })}
                placeholder="Search post or story..."
                aria-label="Search posts and stories"
                className="w-full pl-8 pr-3 py-1.5 text-xs sm:text-sm bg-slate-50 border border-slate-200 rounded-xl sm:rounded-lg text-slate-900 placeholder:text-slate-400 focus:bg-white focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-700 h-10 sm:h-9"
              />
            </div>

            <button
              type="button"
              onClick={() => setMobileFiltersOpen(true)}
              className={`md:hidden inline-flex items-center gap-1.5 px-3 h-10 rounded-xl border text-xs font-semibold shrink-0 active:scale-95 transition-all ${
                activeFilterCount > 0
                  ? `${palette.accentSoftBg} ${palette.accentSoftBorder} ${palette.accentSoftText}`
                  : 'bg-slate-50 border-slate-200 text-slate-700'
              }`}
            >
              <SlidersHorizontal className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Filters</span>
              {activeFilterCount > 0 && (
                <span className="min-w-[18px] h-[18px] px-1 rounded-full bg-slate-900 text-white text-[10px] font-mono flex items-center justify-center">
                  {activeFilterCount}
                </span>
              )}
            </button>

            <div className="hidden md:inline-flex relative items-center">
              <ArrowUpDown
                className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 pointer-events-none"
                aria-hidden="true"
              />
              <select
                value={sortBy}
                aria-label="Sort posts"
                onChange={(e) => setSortBy(e.target.value as SortOption)}
                className="w-auto pl-8 pr-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg text-slate-700 font-medium h-9 focus:bg-white focus:outline-none"
              >
                <option value="date-asc">Earliest First</option>
                <option value="date-desc">Latest First</option>
                <option value="title-asc">Title A–Z</option>
                <option value="status">Post Status</option>
              </select>
            </div>
          </div>
        </div>

        {/* Desktop Compact Filter Row (Mobile uses the Filter Bottom Sheet) */}
        <div className="hidden md:grid md:grid-cols-3 lg:grid-cols-6 gap-2 pt-2.5 border-t border-slate-100">
          <input
            type="date"
            aria-label="Filter by date"
            value={filters.dateFilter || selectedDate}
            onChange={(e) => handleDateSelectorChange(e.target.value)}
            className="min-w-0 w-full px-2.5 py-1.5 text-xs font-mono tabular-nums bg-white border border-slate-200 rounded-lg text-slate-800 h-9"
          />

          <select
            aria-label="Filter by campus"
            value={filters.campusId}
            onChange={(e) => onChangeFilters({ ...filters, campusId: e.target.value })}
            className="min-w-0 w-full px-2.5 py-1.5 text-xs bg-white border border-slate-200 rounded-lg text-slate-800 h-9"
          >
            <option value="all">All Campuses</option>
            {campuses.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by topic"
            value={filters.topicId}
            onChange={(e) => onChangeFilters({ ...filters, topicId: e.target.value })}
            className="min-w-0 w-full px-2.5 py-1.5 text-xs bg-white border border-slate-200 rounded-lg text-slate-800 h-9"
          >
            <option value="all">All Topics</option>
            {topics.map((t) => (
              <option key={t.id} value={t.id}>
                {t.name}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by Post Status"
            value={filters.postStatus}
            onChange={(e) => onChangeFilters({ ...filters, postStatus: e.target.value })}
            className="min-w-0 w-full px-2.5 py-1.5 text-xs bg-white border border-slate-200 rounded-lg text-slate-800 h-9"
          >
            <option value="all">Post: All Statuses</option>
            {WORKFLOW_STATUS_ORDER.map((st) => (
              <option key={st} value={st}>
                Post: {WORKFLOW_STATUS_STYLES[st].label}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by Story Status"
            value={filters.storyStatus}
            onChange={(e) => onChangeFilters({ ...filters, storyStatus: e.target.value })}
            className="min-w-0 w-full px-2.5 py-1.5 text-xs bg-white border border-slate-200 rounded-lg text-slate-800 h-9"
          >
            <option value="all">Story: All Statuses</option>
            {WORKFLOW_STATUS_ORDER.map((st) => (
              <option key={st} value={st}>
                Story: {WORKFLOW_STATUS_STYLES[st].label}
              </option>
            ))}
          </select>

          <div className="min-w-0 flex items-center gap-1.5">
            <button
              type="button"
              onClick={() =>
                onChangeFilters({ ...filters, onlyMissingStory: !filters.onlyMissingStory })
              }
              className={`flex-1 px-2.5 py-1.5 rounded-lg border text-xs font-medium h-9 truncate transition-colors ${
                filters.onlyMissingStory
                  ? 'bg-amber-50 border-amber-300 text-amber-800'
                  : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
              }`}
            >
              No Story Media
            </button>
            {hasActiveFilters && (
              <button
                type="button"
                onClick={handleResetFilters}
                title="Clear all filters"
                aria-label="Clear all filters"
                className="inline-flex items-center justify-center w-9 h-9 rounded-lg border border-slate-200 text-slate-600 hover:text-rose-700 hover:border-rose-200 hover:bg-rose-50 shrink-0"
              >
                <FilterX className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Calendar View */}
      {viewMode === 'calendar' && (
        <MonthlyCalendar
          monthKey={activeMonthKey}
          selectedDate={selectedDate}
          posts={filteredPosts}
          onChangeMonth={onChangeActiveMonth}
          onSelectDate={(dateKey) => {
            onChangeSelectedDate(dateKey);
            setListScope('selected-date');
          }}
        />
      )}

      {/* Week View */}
      {viewMode === 'week' && (
        <section className="bg-white border border-slate-200 rounded-2xl sm:rounded-xl shadow-xs overflow-hidden">
          <div className="px-4 py-3 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="font-display text-sm sm:text-base font-semibold text-slate-900">
                Weekly Schedule
              </h3>
              <p className="text-xs text-slate-500">
                {formatReadableDate(weekDates[0])} – {formatReadableDate(weekDates[6])}
              </p>
            </div>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => handleShiftWeek(-7)}
                aria-label="Previous week"
                className="inline-flex items-center justify-center w-9 h-9 sm:w-8 sm:h-8 rounded-xl sm:rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-100 active:scale-95"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => {
                  onChangeSelectedDate(todayISO);
                  onChangeActiveMonth(getMonthKey(todayISO));
                }}
                className="px-3 py-1 text-xs font-semibold rounded-xl sm:rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-100 h-9 sm:h-8"
              >
                This Week
              </button>
              <button
                type="button"
                onClick={() => handleShiftWeek(7)}
                aria-label="Next week"
                className="inline-flex items-center justify-center w-9 h-9 sm:w-8 sm:h-8 rounded-xl sm:rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-100 active:scale-95"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Mobile Horizontal Day Pill Scroller */}
          <div className="md:hidden px-3 py-3 flex items-center gap-2 overflow-x-auto no-scrollbar snap-x">
            {weekDates.map((dateKey) => {
              const dayObj = parseISODate(dateKey);
              const weekdayLabel = dayObj.toLocaleDateString('en-US', { weekday: 'short' }).slice(0, 3);
              const dayNum = dayObj.getDate();
              const isToday = dateKey === todayISO;
              const isSelected = dateKey === selectedDate;
              const dayPosts = filteredPosts.filter((p) => p.plannedDate === dateKey);

              return (
                <button
                  key={dateKey}
                  type="button"
                  onClick={() => {
                    onChangeSelectedDate(dateKey);
                    onChangeActiveMonth(getMonthKey(dateKey));
                    setListScope('selected-date');
                  }}
                  className={`snap-start shrink-0 min-w-[54px] py-2 px-2.5 rounded-2xl border flex flex-col items-center gap-1 transition-all active:scale-95 ${
                    isSelected
                      ? `${palette.primaryBtn} border-transparent shadow-sm`
                      : isToday
                      ? `${palette.accentSoftBg} ${palette.accentSoftBorder} ${palette.accentSoftText}`
                      : 'bg-slate-50 border-slate-200 text-slate-700'
                  }`}
                >
                  <span className="text-[10px] font-semibold uppercase tracking-wide opacity-80">
                    {weekdayLabel}
                  </span>
                  <span className="text-sm font-mono font-bold tabular-nums">{dayNum}</span>
                  <span
                    className={`w-1.5 h-1.5 rounded-full ${
                      dayPosts.length > 0
                        ? isSelected
                          ? 'bg-white'
                          : 'bg-emerald-600'
                        : 'bg-transparent'
                    }`}
                    aria-hidden="true"
                  />
                </button>
              );
            })}
          </div>

          <div className="hidden md:grid md:grid-cols-2 lg:grid-cols-7 divide-y md:divide-y-0 md:divide-x divide-slate-200">
            {weekDates.map((dateKey) => {
              const dayObj = parseISODate(dateKey);
              const weekdayLabel = dayObj.toLocaleDateString('en-US', { weekday: 'short' });
              const dayNum = dayObj.getDate();
              const isToday = dateKey === todayISO;
              const isSelected = dateKey === selectedDate;
              const dayPosts = filteredPosts.filter((p) => p.plannedDate === dateKey);

              return (
                <div
                  key={dateKey}
                  className={`flex flex-col min-h-[180px] p-2.5 ${
                    isSelected ? 'bg-slate-50/90' : 'bg-white'
                  }`}
                >
                  <div className="flex items-center justify-between gap-1 pb-2 mb-2 border-b border-slate-100">
                    <button
                      type="button"
                      onClick={() => {
                        onChangeSelectedDate(dateKey);
                        onChangeActiveMonth(getMonthKey(dateKey));
                        setListScope('selected-date');
                      }}
                      className="flex items-center gap-1.5 text-left"
                    >
                      <span
                        className={`w-6 h-6 rounded-full inline-flex items-center justify-center text-xs font-bold tabular-nums ${
                          isToday
                            ? palette.todayBadgeClass
                            : isSelected
                            ? 'bg-slate-900 text-white'
                            : 'bg-slate-100 text-slate-700'
                        }`}
                      >
                        {dayNum}
                      </span>
                      <span className="text-xs font-semibold text-slate-800">{weekdayLabel}</span>
                    </button>

                    {canEditPosts && (
                      <button
                        type="button"
                        onClick={() => onAddPostForDate(dateKey)}
                        aria-label={`Add post on ${dateKey}`}
                        className="w-6 h-6 rounded-md inline-flex items-center justify-center text-slate-500 hover:text-slate-900 hover:bg-slate-100"
                      >
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>

                  <div className="space-y-1.5 flex-1">
                    {dayPosts.length === 0 ? (
                      <p className="text-[11px] text-slate-400 py-4 text-center">No posts</p>
                    ) : (
                      dayPosts.map((post) => {
                        const style = WORKFLOW_STATUS_STYLES[post.postStatus];
                        return (
                          <button
                            key={post.id}
                            type="button"
                            onClick={() => onViewPost(post)}
                            className={`w-full text-left p-2 rounded-lg border transition-all hover:shadow-xs ${style.surfaceClass} ${style.borderClass}`}
                          >
                            <div className="flex items-center gap-1">
                              <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${style.dotColorClass}`} />
                              <span className={`text-[11px] font-semibold truncate ${style.textClass}`}>
                                {post.title}
                              </span>
                            </div>
                            <div className="text-[10px] text-slate-600 truncate mt-0.5">
                              {formatTime12h(post.plannedTime)} · Story: {post.storyStatus}
                            </div>
                          </button>
                        );
                      })
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Selected / Filtered Schedule Table & Mobile Cards */}
      <section className="bg-white border border-slate-200 rounded-2xl sm:rounded-xl overflow-hidden shadow-xs">
        <div className="px-4 py-3 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h3 className="font-display text-sm sm:text-base font-semibold text-slate-900">
              {scopeHeading}
            </h3>
            <p className="text-xs text-slate-500 tabular-nums">
              {displayedPosts.length} {displayedPosts.length === 1 ? 'post' : 'posts'} shown
              {hasActiveFilters ? ' (filtered)' : ''}
            </p>
          </div>

          {canEditPosts && (
            <button
              type="button"
              onClick={() => onAddPostForDate(selectedDate)}
              className={`inline-flex items-center justify-center gap-1.5 px-3.5 py-2 sm:py-1.5 text-xs font-semibold rounded-xl sm:rounded-lg transition-colors h-10 sm:h-9 whitespace-nowrap self-stretch sm:self-auto border ${palette.accentSoftBg} ${palette.accentSoftBorder} ${palette.accentSoftText}`}
            >
              <Plus className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Add for {formatReadableDate(selectedDate)}</span>
            </button>
          )}
        </div>

        {displayedPosts.length === 0 ? (
          <div className="px-5 py-10 text-center space-y-2">
            <p className="text-sm font-semibold text-slate-800">
              No scheduled posts match this view
            </p>
            <p className="text-xs text-slate-500 max-w-md mx-auto">
              Switch to Month or All scope, clear filters, or add a new post &amp; Story for this date.
            </p>
            <div className="pt-2 flex flex-wrap items-center justify-center gap-2">
              {canEditPosts && (
                <button
                  type="button"
                  onClick={() => onAddPostForDate(selectedDate)}
                  className={`inline-flex items-center gap-1.5 px-4 py-2.5 text-xs font-semibold rounded-xl sm:rounded-lg min-h-[42px] sm:min-h-0 ${palette.primaryBtn}`}
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Schedule Post</span>
                </button>
              )}
              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={handleResetFilters}
                  className="px-4 py-2.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-xl sm:rounded-lg min-h-[42px] sm:min-h-0"
                >
                  Clear Filters
                </button>
              )}
            </div>
          </div>
        ) : (
          <>
            {/* Compact Desktop Table */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50/80 text-[11px] font-semibold text-slate-500">
                    <th className="py-2.5 pl-4 pr-3">Post &amp; Topic</th>
                    <th className="py-2.5 px-3">Campus</th>
                    <th className="py-2.5 px-3">Schedule</th>
                    <th className="py-2.5 px-3">Post Status</th>
                    <th className="py-2.5 px-3">Related Story</th>
                    <th className="py-2.5 pl-3 pr-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-xs sm:text-sm">
                  {displayedPosts.map((post) => {
                    const topicName = getTopicName(post.topicId);
                    const campusName = getCampusName(post.campusId);

                    return (
                      <tr key={post.id} className="hover:bg-slate-50/90 transition-colors">
                        <td className="py-2.5 pl-4 pr-3 max-w-[250px]">
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => onViewPost(post)}
                              className="text-left font-semibold text-slate-900 hover:text-emerald-800 truncate"
                            >
                              {post.title}
                            </button>
                            {post.postCreativeUrl && (
                              <span
                                title={post.postCreativeName || 'Post creative uploaded'}
                                className="text-emerald-600 shrink-0"
                              >
                                {post.postCreativeType === 'video' ? (
                                  <Film className="w-3.5 h-3.5" />
                                ) : (
                                  <ImageIcon className="w-3.5 h-3.5" />
                                )}
                              </span>
                            )}
                          </div>
                          <p className="text-[11px] text-slate-500 truncate">
                            {topicName} · {post.postType}
                          </p>
                        </td>

                        <td className="py-2.5 px-3 text-xs text-slate-700 whitespace-nowrap">
                          {campusName}
                        </td>

                        <td className="py-2.5 px-3 font-mono text-xs tabular-nums text-slate-700 whitespace-nowrap">
                          <div>{formatReadableDate(post.plannedDate)}</div>
                          <div className="text-[11px] text-slate-500">
                            {formatTime12h(post.plannedTime)}
                          </div>
                        </td>

                        <td className="py-2.5 px-3 whitespace-nowrap">
                          <StatusDropdown
                            compact
                            disabled={!canEditPosts}
                            value={post.postStatus}
                            ariaLabel={`Post status for ${post.title}`}
                            onChange={(nextStatus) =>
                              void updatePost(post.id, { postStatus: nextStatus })
                            }
                          />
                        </td>

                        <td className="py-2.5 px-3 whitespace-nowrap">
                          <div className="flex items-center gap-1.5">
                            <StatusDropdown
                              compact
                              disabled={!canEditPosts}
                              value={post.storyStatus}
                              ariaLabel={`Story status for ${post.title}`}
                              onChange={(nextStatus) =>
                                void updatePost(post.id, { storyStatus: nextStatus })
                              }
                            />
                            <span
                              title={
                                post.storyCreativeUrl
                                  ? `Story creative uploaded: ${post.storyCreativeName}`
                                  : 'Story creative missing'
                              }
                              className={`text-[10px] font-semibold px-1.5 py-0.5 rounded border ${
                                post.storyCreativeUrl
                                  ? 'bg-emerald-50 border-emerald-200 text-emerald-700'
                                  : 'bg-slate-50 border-slate-200 text-slate-400'
                              }`}
                            >
                              {post.storyCreativeUrl ? 'Media' : 'No media'}
                            </span>
                          </div>
                        </td>

                        <td className="py-2.5 pl-3 pr-4 whitespace-nowrap text-right">
                          <div className="inline-flex items-center justify-end gap-1">
                            <button
                              type="button"
                              onClick={() => onViewPost(post)}
                              aria-label={`View ${post.title}`}
                              className="inline-flex items-center justify-center w-8 h-8 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100"
                            >
                              <Eye className="w-4 h-4" />
                            </button>
                            {canEditPosts && (
                              <button
                                type="button"
                                onClick={() => onEditPost(post)}
                                aria-label={`Edit ${post.title}`}
                                className="inline-flex items-center justify-center w-8 h-8 rounded-lg text-slate-500 hover:text-emerald-800 hover:bg-emerald-50"
                              >
                                <Pencil className="w-4 h-4" />
                              </button>
                            )}
                            {canDeletePosts && (
                              <button
                                type="button"
                                onClick={() => onDeletePost(post)}
                                aria-label={`Delete ${post.title}`}
                                className="inline-flex items-center justify-center w-8 h-8 rounded-lg text-slate-500 hover:text-rose-700 hover:bg-rose-50"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Compact Mobile Card List */}
            <div className="md:hidden divide-y divide-slate-200">
              {displayedPosts.map((post) => {
                const topicName = getTopicName(post.topicId);
                const campusName = getCampusName(post.campusId);

                return (
                  <div key={post.id} className="p-3.5 space-y-2.5">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0 flex-1">
                        <button
                          type="button"
                          onClick={() => onViewPost(post)}
                          className="text-left font-semibold text-sm text-slate-900 hover:text-emerald-800 truncate block w-full"
                        >
                          {post.title}
                        </button>
                        <div className="text-[11px] text-slate-500 flex flex-wrap items-center gap-1 mt-0.5">
                          <span>{campusName}</span>
                          <span>·</span>
                          <span>{topicName}</span>
                          <span>·</span>
                          <span>{post.postType}</span>
                        </div>
                      </div>
                      <div className="text-right shrink-0 font-mono text-[11px] text-slate-700">
                        <div>{formatReadableDate(post.plannedDate)}</div>
                        <div className="text-slate-500">{formatTime12h(post.plannedTime)}</div>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      <div className="min-w-0 p-2 rounded-xl bg-slate-50 border border-slate-200/80 space-y-1.5">
                        <div className="flex items-center justify-between gap-1 text-[10px] font-semibold text-slate-500">
                          <span>POST</span>
                          <span className={`truncate ${post.postCreativeUrl ? 'text-emerald-700' : 'text-slate-400'}`}>
                            {post.postCreativeUrl ? 'Media OK' : 'No media'}
                          </span>
                        </div>
                        <StatusDropdown
                          compact
                          disabled={!canEditPosts}
                          value={post.postStatus}
                          ariaLabel={`Post status for ${post.title}`}
                          onChange={(nextStatus) =>
                            void updatePost(post.id, { postStatus: nextStatus })
                          }
                        />
                      </div>

                      <div className="min-w-0 p-2 rounded-xl bg-slate-50 border border-slate-200/80 space-y-1.5">
                        <div className="flex items-center justify-between gap-1 text-[10px] font-semibold text-slate-500">
                          <span>STORY</span>
                          <span className={`truncate ${post.storyCreativeUrl ? 'text-emerald-700' : 'text-slate-400'}`}>
                            {post.storyCreativeUrl ? 'Media OK' : 'No media'}
                          </span>
                        </div>
                        <StatusDropdown
                          compact
                          disabled={!canEditPosts}
                          value={post.storyStatus}
                          ariaLabel={`Story status for ${post.title}`}
                          onChange={(nextStatus) =>
                            void updatePost(post.id, { storyStatus: nextStatus })
                          }
                        />
                      </div>
                    </div>

                    <div className="flex items-center justify-end gap-1.5">
                      <button
                        type="button"
                        onClick={() => onViewPost(post)}
                        className="px-3 py-2 rounded-xl border border-slate-200 text-xs font-medium text-slate-700 active:scale-95 inline-flex items-center gap-1.5 min-h-[38px]"
                      >
                        <Eye className="w-3.5 h-3.5" />
                        <span>View</span>
                      </button>
                      {canEditPosts && (
                        <button
                          type="button"
                          onClick={() => onEditPost(post)}
                          className="px-3 py-2 rounded-xl border border-slate-200 text-xs font-medium text-emerald-700 active:scale-95 inline-flex items-center gap-1.5 min-h-[38px]"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                          <span>Edit</span>
                        </button>
                      )}
                      {canDeletePosts && (
                        <button
                          type="button"
                          onClick={() => onDeletePost(post)}
                          aria-label={`Delete ${post.title}`}
                          className="w-10 h-[38px] rounded-xl border border-slate-200 text-rose-700 active:scale-95 inline-flex items-center justify-center"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </>
        )}
      </section>

      {/* Mobile Filter & Sort Bottom Sheet */}
      {mobileFiltersOpen && (
        <div
          className="fixed inset-0 z-50 md:hidden flex items-end justify-center bg-slate-950/60 backdrop-blur-[2px]"
          role="dialog"
          aria-modal="true"
          aria-labelledby="mobile-filters-title"
        >
          <div className="bg-white border border-slate-200 rounded-t-3xl shadow-2xl w-full max-h-[88dvh] flex flex-col overflow-hidden pb-safe">
            <div className="w-10 h-1 rounded-full bg-slate-200 mx-auto mt-2.5 shrink-0" aria-hidden="true" />
            <div className="px-4 py-3 border-b border-slate-200 flex items-center justify-between gap-2">
              <h3 id="mobile-filters-title" className="font-display text-base font-bold text-slate-900">
                Filter &amp; Sort Schedule
              </h3>
              <button
                type="button"
                onClick={() => setMobileFiltersOpen(false)}
                aria-label="Close filters"
                className="w-9 h-9 rounded-xl inline-flex items-center justify-center text-slate-500 hover:bg-slate-100"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-4 overflow-y-auto space-y-3.5 text-xs">
              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Sort Order</label>
                  <select
                    value={sortBy}
                    onChange={(e) => setSortBy(e.target.value as SortOption)}
                    className="min-w-0 w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-xl text-slate-800 h-11"
                  >
                    <option value="date-asc">Earliest First</option>
                    <option value="date-desc">Latest First</option>
                    <option value="title-asc">Title A–Z</option>
                    <option value="status">Post Status</option>
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Exact Date</label>
                  <input
                    type="date"
                    value={filters.dateFilter || ''}
                    onChange={(e) => handleDateSelectorChange(e.target.value)}
                    className="min-w-0 w-full px-3 py-2 text-sm font-mono bg-slate-50 border border-slate-200 rounded-xl text-slate-800 h-11"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Campus</label>
                  <select
                    value={filters.campusId}
                    onChange={(e) => onChangeFilters({ ...filters, campusId: e.target.value })}
                    className="min-w-0 w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-xl text-slate-800 h-11"
                  >
                    <option value="all">All Campuses</option>
                    {campuses.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Topic</label>
                  <select
                    value={filters.topicId}
                    onChange={(e) => onChangeFilters({ ...filters, topicId: e.target.value })}
                    className="min-w-0 w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-xl text-slate-800 h-11"
                  >
                    <option value="all">All Topics</option>
                    {topics.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Post Status</label>
                  <select
                    value={filters.postStatus}
                    onChange={(e) => onChangeFilters({ ...filters, postStatus: e.target.value })}
                    className="min-w-0 w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-xl text-slate-800 h-11"
                  >
                    <option value="all">All Statuses</option>
                    {WORKFLOW_STATUS_ORDER.map((st) => (
                      <option key={st} value={st}>
                        {WORKFLOW_STATUS_STYLES[st].label}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Story Status</label>
                  <select
                    value={filters.storyStatus}
                    onChange={(e) => onChangeFilters({ ...filters, storyStatus: e.target.value })}
                    className="min-w-0 w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-xl text-slate-800 h-11"
                  >
                    <option value="all">All Statuses</option>
                    {WORKFLOW_STATUS_ORDER.map((st) => (
                      <option key={st} value={st}>
                        {WORKFLOW_STATUS_STYLES[st].label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <label className="flex items-center justify-between gap-3 p-3 rounded-xl bg-slate-50 border border-slate-200 cursor-pointer min-h-[46px]">
                <span className="font-semibold text-slate-800">Only posts missing Story media</span>
                <input
                  type="checkbox"
                  checked={filters.onlyMissingStory}
                  onChange={() =>
                    onChangeFilters({ ...filters, onlyMissingStory: !filters.onlyMissingStory })
                  }
                  className="w-5 h-5 rounded border-slate-300 text-emerald-600 focus:ring-emerald-600"
                />
              </label>
            </div>

            <div className="px-4 py-3 border-t border-slate-200 bg-slate-50 flex items-center gap-2.5">
              <button
                type="button"
                onClick={handleResetFilters}
                className="flex-1 h-11 rounded-xl border border-slate-300 bg-white text-slate-700 text-xs font-semibold"
              >
                Reset Filters
              </button>
              <button
                type="button"
                onClick={() => setMobileFiltersOpen(false)}
                className={`flex-1 h-11 rounded-xl text-xs font-semibold ${palette.primaryBtn}`}
              >
                Show {displayedPosts.length} {displayedPosts.length === 1 ? 'Post' : 'Posts'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
