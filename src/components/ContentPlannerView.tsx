import {
  Calendar,
  Eye,
  FilterX,
  List,
  Pencil,
  Plus,
  Search,
  Trash2,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { usePlanner } from '../context/PlannerContext';
import { ContentPost, PlannerFilters, PostStatus } from '../types/planner';
import { formatLongDate, formatMonthLabel, formatReadableDate, getMonthKey } from '../utils/dateUtils';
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
  const { posts, campuses, topics, campusMap, topicMap, updatePost } = usePlanner();
  const [viewMode, setViewMode] = useState<'calendar' | 'table'>('calendar');
  const [listScope, setListScope] = useState<PlannerScopeMode>('selected-date');

  const getTopicName = (id: string) => topicMap.get(id)?.name ?? 'General Topic';
  const getCampusName = (id: string) => campusMap.get(id)?.name ?? 'Unassigned Campus';

  // Apply search, campus, topic, status filters (and optional explicit date filter)
  const filteredPosts = useMemo(() => {
    const query = filters.search.trim().toLowerCase();

    return posts
      .filter((post) => {
        if (filters.campusId !== 'all' && post.campusId !== filters.campusId) return false;
        if (filters.topicId !== 'all' && post.topicId !== filters.topicId) return false;
        if (filters.status !== 'all' && post.status !== filters.status) return false;
        if (filters.dateFilter && post.plannedDate !== filters.dateFilter) return false;

        if (query) {
          const topicName = getTopicName(post.topicId).toLowerCase();
          const campusName = getCampusName(post.campusId).toLowerCase();
          const postType = post.postType.toLowerCase();
          const notes = post.captionNotes.toLowerCase();
          const status = post.status.toLowerCase();
          const matches =
            topicName.includes(query) ||
            campusName.includes(query) ||
            postType.includes(query) ||
            notes.includes(query) ||
            status.includes(query) ||
            post.plannedDate.includes(query);
          if (!matches) return false;
        }
        return true;
      })
      .sort((a, b) => a.plannedDate.localeCompare(b.plannedDate));
  }, [posts, filters, topicMap, campusMap]);

  // Posts shown in the Selected Date panel or active list scope
  const displayedPosts = useMemo(() => {
    if (viewMode === 'calendar') {
      if (listScope === 'selected-date') {
        return filteredPosts.filter((p) => p.plannedDate === selectedDate);
      }
      if (listScope === 'current-month') {
        return filteredPosts.filter((p) => getMonthKey(p.plannedDate) === activeMonthKey);
      }
      return filteredPosts;
    }

    // In full table view: if explicit dateFilter is set, filteredPosts already filters by it;
    // otherwise respect listScope if user picked selected-date or current-month or all-dates
    if (filters.dateFilter) return filteredPosts;
    if (listScope === 'selected-date') {
      return filteredPosts.filter((p) => p.plannedDate === selectedDate);
    }
    if (listScope === 'current-month') {
      return filteredPosts.filter((p) => getMonthKey(p.plannedDate) === activeMonthKey);
    }
    return filteredPosts;
  }, [viewMode, listScope, filteredPosts, selectedDate, activeMonthKey, filters.dateFilter]);

  const hasActiveFilters =
    filters.search !== '' ||
    filters.campusId !== 'all' ||
    filters.topicId !== 'all' ||
    filters.status !== 'all' ||
    filters.dateFilter !== '';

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

  const handleResetFilters = () => {
    onChangeFilters({
      search: '',
      campusId: 'all',
      topicId: 'all',
      status: 'all',
      dateFilter: '',
    });
  };

  const scopeHeading = useMemo(() => {
    if (filters.dateFilter) {
      return `Posts for ${formatLongDate(filters.dateFilter)}`;
    }
    if (listScope === 'selected-date') {
      return `Posts Planned for ${formatLongDate(selectedDate)}`;
    }
    if (listScope === 'current-month') {
      return `All Posts in ${formatMonthLabel(activeMonthKey)}`;
    }
    return 'All Planned Posts';
  }, [filters.dateFilter, listScope, selectedDate, activeMonthKey]);

  return (
    <div className="space-y-5">
      {/* Top Toolbar: View Switcher, Date Selector & Search */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 sm:p-5 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          {/* View Mode Segmented Switch */}
          <div className="flex flex-wrap items-center gap-3">
            <div
              role="tablist"
              aria-label="Planner display mode"
              className="inline-flex items-center p-1 bg-slate-100 rounded-lg"
            >
              <button
                type="button"
                role="tab"
                aria-selected={viewMode === 'calendar'}
                onClick={() => setViewMode('calendar')}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs sm:text-sm font-medium rounded-md transition-colors whitespace-nowrap ${
                  viewMode === 'calendar'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Calendar className="w-4 h-4" aria-hidden="true" />
                <span>Calendar & Day</span>
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={viewMode === 'table'}
                onClick={() => setViewMode('table')}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs sm:text-sm font-medium rounded-md transition-colors whitespace-nowrap ${
                  viewMode === 'table'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <List className="w-4 h-4" aria-hidden="true" />
                <span>Table View</span>
              </button>
            </div>

            {/* Scope Toggle (Selected Date vs Current Month vs All) */}
            <div
              role="tablist"
              aria-label="Date range scope"
              className="inline-flex items-center p-1 bg-slate-100 rounded-lg"
            >
              <button
                type="button"
                role="tab"
                aria-selected={listScope === 'selected-date'}
                onClick={() => {
                  setListScope('selected-date');
                  if (filters.dateFilter) onChangeFilters({ ...filters, dateFilter: '' });
                }}
                className={`px-2.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                  listScope === 'selected-date'
                    ? 'bg-white text-emerald-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Selected Date
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={listScope === 'current-month'}
                onClick={() => {
                  setListScope('current-month');
                  if (filters.dateFilter) onChangeFilters({ ...filters, dateFilter: '' });
                }}
                className={`px-2.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                  listScope === 'current-month'
                    ? 'bg-white text-emerald-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                This Month
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={listScope === 'all-dates'}
                onClick={() => {
                  setListScope('all-dates');
                  if (filters.dateFilter) onChangeFilters({ ...filters, dateFilter: '' });
                }}
                className={`px-2.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                  listScope === 'all-dates'
                    ? 'bg-white text-emerald-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                All Dates
              </button>
            </div>
          </div>

          {/* Search Input */}
          <div className="relative w-full lg:w-72">
            <Search
              className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="search"
              value={filters.search}
              onChange={(e) => onChangeFilters({ ...filters, search: e.target.value })}
              placeholder="Search topic, campus, notes..."
              aria-label="Search posts"
              className="w-full pl-9 pr-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg text-slate-900 placeholder:text-slate-400 focus:bg-white focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-800 min-h-[40px]"
            />
          </div>
        </div>

        {/* Multi-Filter Strip: Date Selector, Topic, Campus, Status */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 pt-3 border-t border-slate-100">
          {/* Date Selector */}
          <div>
            <label
              htmlFor="planner-date-selector"
              className="block text-xs font-medium text-slate-500 mb-1"
            >
              Date Selector
            </label>
            <input
              id="planner-date-selector"
              type="date"
              value={filters.dateFilter || selectedDate}
              onChange={(e) => handleDateSelectorChange(e.target.value)}
              className="w-full px-3 py-2 text-sm font-mono tabular-nums bg-white border border-slate-200 rounded-lg text-slate-800 min-h-[40px] focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-800"
            />
          </div>

          {/* Topic Filter */}
          <div>
            <label
              htmlFor="planner-topic-filter"
              className="block text-xs font-medium text-slate-500 mb-1"
            >
              Topic
            </label>
            <select
              id="planner-topic-filter"
              value={filters.topicId}
              onChange={(e) => onChangeFilters({ ...filters, topicId: e.target.value })}
              className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg text-slate-800 min-h-[40px] focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-800"
            >
              <option value="all">All Topics</option>
              {topics.map((topic) => (
                <option key={topic.id} value={topic.id}>
                  {topic.name}
                </option>
              ))}
            </select>
          </div>

          {/* Campus Filter */}
          <div>
            <label
              htmlFor="planner-campus-filter"
              className="block text-xs font-medium text-slate-500 mb-1"
            >
              Campus
            </label>
            <select
              id="planner-campus-filter"
              value={filters.campusId}
              onChange={(e) => onChangeFilters({ ...filters, campusId: e.target.value })}
              className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg text-slate-800 min-h-[40px] focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-800"
            >
              <option value="all">All Campuses</option>
              {campuses.map((campus) => (
                <option key={campus.id} value={campus.id}>
                  {campus.name}
                </option>
              ))}
            </select>
          </div>

          {/* Status Filter */}
          <div>
            <label
              htmlFor="planner-status-filter"
              className="block text-xs font-medium text-slate-500 mb-1"
            >
              Status
            </label>
            <div className="flex items-center gap-2">
              <select
                id="planner-status-filter"
                value={filters.status}
                onChange={(e) => onChangeFilters({ ...filters, status: e.target.value })}
                className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg text-slate-800 min-h-[40px] focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-800"
              >
                <option value="all">All Statuses</option>
                <option value={PostStatus.Planned}>Planned</option>
                <option value={PostStatus.PostDone}>Post Done</option>
                <option value={PostStatus.NotProper}>Not Proper</option>
              </select>

              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={handleResetFilters}
                  title="Clear all filters"
                  aria-label="Clear all filters"
                  className="inline-flex items-center justify-center w-10 h-10 rounded-lg border border-slate-200 text-slate-600 hover:text-rose-700 hover:border-rose-200 hover:bg-rose-50 transition-colors shrink-0"
                >
                  <FilterX className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Calendar View (shown in Calendar & Day mode) */}
      {viewMode === 'calendar' && (
        <MonthlyCalendar
          monthKey={activeMonthKey}
          selectedDate={selectedDate}
          posts={filteredPosts}
          topicNameById={getTopicName}
          onChangeMonth={onChangeActiveMonth}
          onSelectDate={(dateKey) => {
            onChangeSelectedDate(dateKey);
            setListScope('selected-date');
          }}
        />
      )}

      {/* Selected Date / Filtered Posts List & Table */}
      <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-4 sm:px-6 py-4 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h3 className="font-display text-base font-semibold text-slate-900">
              {scopeHeading}
            </h3>
            <p className="text-xs sm:text-sm text-slate-500 mt-0.5 tabular-nums">
              {displayedPosts.length} {displayedPosts.length === 1 ? 'post' : 'posts'} matching
              current view
              {hasActiveFilters ? ' (filtered)' : ''}
            </p>
          </div>

          <button
            type="button"
            onClick={() => onAddPostForDate(selectedDate)}
            className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 text-xs sm:text-sm font-medium text-emerald-900 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 rounded-lg transition-colors min-h-[40px] whitespace-nowrap self-start sm:self-auto"
          >
            <Plus className="w-4 h-4" aria-hidden="true" />
            <span>Add Post for {formatReadableDate(selectedDate)}</span>
          </button>
        </div>

        {displayedPosts.length === 0 ? (
          <div className="px-6 py-12 text-center">
            <p className="text-sm font-semibold text-slate-800">
              No posts scheduled for this selection
            </p>
            <p className="text-xs sm:text-sm text-slate-500 mt-1 max-w-md mx-auto">
              {hasActiveFilters
                ? 'Try clearing your search or topic/campus filters, or schedule a new post for this date.'
                : 'Select another date on the calendar or add a new post to start planning for this day.'}
            </p>
            <div className="mt-4 flex flex-wrap items-center justify-center gap-2.5">
              <button
                type="button"
                onClick={() => onAddPostForDate(selectedDate)}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-semibold text-white bg-emerald-900 hover:bg-emerald-800 rounded-lg transition-colors min-h-[40px]"
              >
                <Plus className="w-4 h-4" aria-hidden="true" />
                <span>Add Post on {formatReadableDate(selectedDate)}</span>
              </button>
              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={handleResetFilters}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg transition-colors min-h-[40px]"
                >
                  Clear Filters
                </button>
              )}
            </div>
          </div>
        ) : (
          <>
            {/* Desktop Table View */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50/80 text-xs font-semibold text-slate-500">
                    <th className="py-3 pl-6 pr-3">Post Topic & Notes</th>
                    <th className="py-3 px-3">Campus</th>
                    <th className="py-3 px-3">Post Type</th>
                    <th className="py-3 px-3">Planned Date</th>
                    <th className="py-3 px-3">Status</th>
                    <th className="py-3 px-3">Actual Date</th>
                    <th className="py-3 pl-3 pr-6 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-sm">
                  {displayedPosts.map((post) => {
                    const topicName = getTopicName(post.topicId);
                    const campusName = getCampusName(post.campusId);

                    return (
                      <tr
                        key={post.id}
                        className="hover:bg-slate-50/90 transition-colors group"
                      >
                        <td className="py-3.5 pl-6 pr-3 max-w-[260px]">
                          <button
                            type="button"
                            onClick={() => onViewPost(post)}
                            className="text-left font-semibold text-slate-900 hover:text-emerald-900 transition-colors block truncate w-full"
                          >
                            {topicName}
                          </button>
                          <p className="text-xs text-slate-500 truncate mt-0.5">
                            {post.captionNotes || 'No caption notes'}
                          </p>
                        </td>

                        <td className="py-3.5 px-3 text-slate-700 whitespace-nowrap">
                          {campusName}
                        </td>

                        <td className="py-3.5 px-3 text-slate-600 whitespace-nowrap">
                          {post.postType}
                        </td>

                        <td className="py-3.5 px-3 font-mono text-xs tabular-nums text-slate-700 whitespace-nowrap">
                          {formatReadableDate(post.plannedDate)}
                        </td>

                        <td className="py-3.5 px-3 whitespace-nowrap">
                          <StatusDropdown
                            compact
                            value={post.status}
                            ariaLabel={`Status for ${topicName}`}
                            onChange={(nextStatus) =>
                              updatePost(post.id, { status: nextStatus })
                            }
                          />
                        </td>

                        <td className="py-3.5 px-3 font-mono text-xs tabular-nums text-slate-600 whitespace-nowrap">
                          {post.actualPostingDate
                            ? formatReadableDate(post.actualPostingDate)
                            : '—'}
                        </td>

                        <td className="py-3.5 pl-3 pr-6 whitespace-nowrap text-right">
                          <div className="inline-flex items-center justify-end gap-1">
                            <button
                              type="button"
                              onClick={() => onViewPost(post)}
                              aria-label={`View details for ${topicName}`}
                              className="inline-flex items-center justify-center w-9 h-9 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100 transition-colors"
                            >
                              <Eye className="w-4 h-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => onEditPost(post)}
                              aria-label={`Edit ${topicName}`}
                              className="inline-flex items-center justify-center w-9 h-9 rounded-lg text-slate-500 hover:text-emerald-900 hover:bg-emerald-50 transition-colors"
                            >
                              <Pencil className="w-4 h-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => onDeletePost(post)}
                              aria-label={`Delete ${topicName}`}
                              className="inline-flex items-center justify-center w-9 h-9 rounded-lg text-slate-500 hover:text-rose-700 hover:bg-rose-50 transition-colors"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Mobile Card List View */}
            <div className="md:hidden divide-y divide-slate-200">
              {displayedPosts.map((post) => {
                const topicName = getTopicName(post.topicId);
                const campusName = getCampusName(post.campusId);

                return (
                  <div key={post.id} className="p-4 space-y-3">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <button
                          type="button"
                          onClick={() => onViewPost(post)}
                          className="text-left font-semibold text-sm text-slate-900 hover:text-emerald-900"
                        >
                          {topicName}
                        </button>
                        <div className="text-xs text-slate-500 flex flex-wrap items-center gap-1.5 mt-0.5">
                          <span>{campusName}</span>
                          <span aria-hidden="true">·</span>
                          <span>{post.postType}</span>
                        </div>
                      </div>

                      <div className="text-right shrink-0">
                        <div className="text-xs font-mono tabular-nums font-medium text-slate-800">
                          {formatReadableDate(post.plannedDate)}
                        </div>
                        {post.actualPostingDate && (
                          <div className="text-[11px] font-mono tabular-nums text-slate-400">
                            Posted {formatReadableDate(post.actualPostingDate)}
                          </div>
                        )}
                      </div>
                    </div>

                    {post.captionNotes && (
                      <p className="text-xs text-slate-600 line-clamp-2">{post.captionNotes}</p>
                    )}

                    <div className="flex items-center justify-between gap-2 pt-1">
                      <StatusDropdown
                        compact
                        value={post.status}
                        ariaLabel={`Status for ${topicName}`}
                        onChange={(nextStatus) =>
                          updatePost(post.id, { status: nextStatus })
                        }
                      />

                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => onViewPost(post)}
                          aria-label={`View details for ${topicName}`}
                          className="inline-flex items-center justify-center w-10 h-10 rounded-lg border border-slate-200 text-slate-600 hover:text-slate-900 hover:bg-slate-50"
                        >
                          <Eye className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onEditPost(post)}
                          aria-label={`Edit ${topicName}`}
                          className="inline-flex items-center justify-center w-10 h-10 rounded-lg border border-slate-200 text-slate-600 hover:text-emerald-900 hover:bg-emerald-50"
                        >
                          <Pencil className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeletePost(post)}
                          aria-label={`Delete ${topicName}`}
                          className="inline-flex items-center justify-center w-10 h-10 rounded-lg border border-slate-200 text-slate-600 hover:text-rose-700 hover:bg-rose-50"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </>
        )}
      </section>
    </div>
  );
}
