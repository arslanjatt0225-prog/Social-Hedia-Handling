import {
  AlertCircle,
  BarChart3,
  Calendar,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  ClipboardCheck,
  Clock,
  FilterX,
  History,
  Loader2,
  MinusCircle,
  Pencil,
  Plus,
  Search,
  Sparkles,
  Trash2,
  X,
  XCircle,
} from 'lucide-react';
import React, { useEffect, useMemo, useState } from 'react';
import { usePlanner } from '../context/PlannerContext';
import {
  ContentPost,
  DailyTrackingRecord,
  DailyTrackingStatus,
  MISS_REASON_OPTIONS,
  MissReasonOption,
  PostStatus,
} from '../types/planner';
import {
  formatLongDate,
  formatReadableDate,
  getMonthKey,
  getTodayISO,
  shiftDateISO,
} from '../utils/dateUtils';
import { THEME_PALETTES } from '../utils/themePalettes';
import { ConfirmDeleteModal } from './modals/ConfirmDeleteModal';

interface DailyTrackingViewProps {
  selectedDate: string;
  onChangeSelectedDate: (date: string) => void;
}

const TRACKING_BADGE_MAP: Record<
  DailyTrackingStatus,
  { bg: string; border: string; text: string; icon: typeof CheckCircle2 }
> = {
  [DailyTrackingStatus.Posted]: {
    bg: 'bg-emerald-50',
    border: 'border-emerald-200',
    text: 'text-emerald-800',
    icon: CheckCircle2,
  },
  [DailyTrackingStatus.NotPosted]: {
    bg: 'bg-rose-50',
    border: 'border-rose-200',
    text: 'text-rose-800',
    icon: XCircle,
  },
  [DailyTrackingStatus.NotRequired]: {
    bg: 'bg-slate-100',
    border: 'border-slate-300',
    text: 'text-slate-700',
    icon: MinusCircle,
  },
};

function getCurrentHHMM(): string {
  const now = new Date();
  const hh = String(now.getHours()).padStart(2, '0');
  const mm = String(now.getMinutes()).padStart(2, '0');
  return `${hh}:${mm}`;
}

export function DailyTrackingView({
  selectedDate,
  onChangeSelectedDate,
}: DailyTrackingViewProps) {
  const {
    posts,
    dailyTracking,
    campuses,
    campusMap,
    topicMap,
    settings,
    addTrackingRecord,
    updateTrackingRecord,
    deleteTrackingRecord,
  } = usePlanner();

  const palette = THEME_PALETTES[settings.themePalette] ?? THEME_PALETTES.emerald;
  const todayISO = getTodayISO();

  const [subTab, setSubTab] = useState<'daily' | 'report'>('daily');
  const [reportScope, setReportScope] = useState<'month' | '7days' | 'all'>('month');
  const [historyStatusFilter, setHistoryStatusFilter] = useState<string>('all');
  const [historySearch, setHistorySearch] = useState('');

  // Modal state for Add / Edit tracking record
  const [modalOpen, setModalOpen] = useState(false);
  const [editingRecord, setEditingRecord] = useState<DailyTrackingRecord | null>(null);
  const [deletingRecord, setDeletingRecord] = useState<DailyTrackingRecord | null>(null);

  // Form fields
  const [formDate, setFormDate] = useState(selectedDate);
  const [formPostId, setFormPostId] = useState('');
  const [formTitle, setFormTitle] = useState('');
  const [formCampusId, setFormCampusId] = useState('');
  const [formStatus, setFormStatus] = useState<DailyTrackingStatus>(DailyTrackingStatus.Posted);
  const [formPlannedTime, setFormPlannedTime] = useState('10:00');
  const [formActualTime, setFormActualTime] = useState('');
  const [formReason, setFormReason] = useState<MissReasonOption>('');
  const [formCustomReason, setFormCustomReason] = useState('');
  const [formNotes, setFormNotes] = useState('');
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const getTopicName = (id: string) => topicMap.get(id)?.name ?? 'General Topic';
  const getCampusName = (id: string) => campusMap.get(id)?.name ?? 'All / General';

  // Planned posts for today (for motivational reminder)
  const todayReminder = useMemo(() => {
    const todayPlanned = posts.filter((p) => p.plannedDate === todayISO);
    const todayLogs = dailyTracking.filter((r) => r.date === todayISO);

    const postedIds = new Set(
      todayLogs
        .filter((r) => r.trackingStatus === DailyTrackingStatus.Posted && r.postId)
        .map((r) => r.postId)
    );
    const notPostedIds = new Set(
      todayLogs
        .filter((r) => r.trackingStatus === DailyTrackingStatus.NotPosted && r.postId)
        .map((r) => r.postId)
    );
    const notReqIds = new Set(
      todayLogs
        .filter((r) => r.trackingStatus === DailyTrackingStatus.NotRequired && r.postId)
        .map((r) => r.postId)
    );

    const pendingToday = todayPlanned.filter(
      (p) =>
        p.status !== PostStatus.PostDone &&
        !postedIds.has(p.id) &&
        !notPostedIds.has(p.id) &&
        !notReqIds.has(p.id)
    );

    const postedCount = todayLogs.filter(
      (r) => r.trackingStatus === DailyTrackingStatus.Posted
    ).length;

    return {
      todayPlanned,
      pendingToday,
      postedCount,
    };
  }, [posts, dailyTracking, todayISO]);

  // Records & planned posts for the currently selected date
  const selectedDayRecords = useMemo(() => {
    return dailyTracking.filter((r) => r.date === selectedDate);
  }, [dailyTracking, selectedDate]);

  const selectedDayPlannedPosts = useMemo(() => {
    return posts.filter((p) => p.plannedDate === selectedDate);
  }, [posts, selectedDate]);

  const loggedPostIdsForSelectedDay = useMemo(() => {
    return new Set(selectedDayRecords.map((r) => r.postId).filter(Boolean));
  }, [selectedDayRecords]);

  // Posts matching the date inside the modal form
  const formDatePosts = useMemo(() => {
    return posts.filter((p) => p.plannedDate === formDate);
  }, [posts, formDate]);

  // History & Daily Report dataset
  const reportRecords = useMemo(() => {
    const activeMonth = getMonthKey(selectedDate);
    const sevenDaysAgo = shiftDateISO(todayISO, -6);
    const q = historySearch.trim().toLowerCase();

    return dailyTracking.filter((rec) => {
      if (reportScope === 'month' && getMonthKey(rec.date) !== activeMonth) return false;
      if (reportScope === '7days' && (rec.date < sevenDaysAgo || rec.date > todayISO)) return false;
      if (historyStatusFilter !== 'all' && rec.trackingStatus !== historyStatusFilter) return false;

      if (q) {
        const campusName = getCampusName(rec.campusId).toLowerCase();
        const reasonText = (rec.reason === 'Other' ? rec.customReason : rec.reason).toLowerCase();
        const matches =
          rec.plannedPostTitle.toLowerCase().includes(q) ||
          rec.notes.toLowerCase().includes(q) ||
          rec.date.includes(q) ||
          campusName.includes(q) ||
          reasonText.includes(q);
        if (!matches) return false;
      }
      return true;
    });
  }, [dailyTracking, reportScope, selectedDate, todayISO, historyStatusFilter, historySearch, campusMap]);

  const reportSummary = useMemo(() => {
    const activeMonth = getMonthKey(selectedDate);
    const sevenDaysAgo = shiftDateISO(todayISO, -6);

    const plannedInScope = posts.filter((p) => {
      if (reportScope === 'month') return getMonthKey(p.plannedDate) === activeMonth;
      if (reportScope === '7days') return p.plannedDate >= sevenDaysAgo && p.plannedDate <= todayISO;
      return true;
    }).length;

    const posted = reportRecords.filter(
      (r) => r.trackingStatus === DailyTrackingStatus.Posted
    ).length;
    const missed = reportRecords.filter(
      (r) => r.trackingStatus === DailyTrackingStatus.NotPosted
    ).length;
    const notRequired = reportRecords.filter(
      (r) => r.trackingStatus === DailyTrackingStatus.NotRequired
    ).length;

    const reasonCounts = new Map<string, number>();
    reportRecords
      .filter((r) => r.trackingStatus === DailyTrackingStatus.NotPosted)
      .forEach((r) => {
        const label =
          r.reason === 'Other' && r.customReason
            ? `Other: ${r.customReason}`
            : r.reason || 'Unspecified';
        reasonCounts.set(label, (reasonCounts.get(label) ?? 0) + 1);
      });

    const reasonBreakdown = Array.from(reasonCounts.entries()).sort((a, b) => b[1] - a[1]);

    return {
      plannedInScope,
      totalLogged: reportRecords.length,
      posted,
      missed,
      notRequired,
      reasonBreakdown,
    };
  }, [posts, reportRecords, reportScope, selectedDate, todayISO]);

  // Open modal for new record (optionally pre-linked to a ContentPost)
  const openCreateModal = (prefillPost?: ContentPost) => {
    setEditingRecord(null);
    setFormError('');
    setSubmitting(false);

    if (prefillPost) {
      const topicTitle = getTopicName(prefillPost.topicId);
      setFormDate(prefillPost.plannedDate);
      setFormPostId(prefillPost.id);
      setFormTitle(`${topicTitle} (${prefillPost.postType})`);
      setFormCampusId(prefillPost.campusId);
      const initialStatus =
        prefillPost.status === PostStatus.PostDone
          ? DailyTrackingStatus.Posted
          : DailyTrackingStatus.Posted;
      setFormStatus(initialStatus);
      setFormPlannedTime('10:00');
      setFormActualTime(initialStatus === DailyTrackingStatus.Posted ? getCurrentHHMM() : '');
      setFormReason('');
      setFormCustomReason('');
      setFormNotes(prefillPost.captionNotes ? `Post brief: ${prefillPost.captionNotes.slice(0, 140)}` : '');
    } else {
      setFormDate(selectedDate);
      setFormPostId('');
      setFormTitle('');
      setFormCampusId(campuses[0]?.id ?? '');
      setFormStatus(DailyTrackingStatus.Posted);
      setFormPlannedTime('10:00');
      setFormActualTime(getCurrentHHMM());
      setFormReason('');
      setFormCustomReason('');
      setFormNotes('');
    }
    setModalOpen(true);
  };

  const openEditModal = (record: DailyTrackingRecord) => {
    setEditingRecord(record);
    setFormError('');
    setSubmitting(false);
    setFormDate(record.date);
    setFormPostId(record.postId);
    setFormTitle(record.plannedPostTitle);
    setFormCampusId(record.campusId);
    setFormStatus(record.trackingStatus);
    setFormPlannedTime(record.plannedTime);
    setFormActualTime(record.actualTime);
    setFormReason(record.reason);
    setFormCustomReason(record.customReason);
    setFormNotes(record.notes);
    setModalOpen(true);
  };

  useEffect(() => {
    if (!modalOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !submitting) setModalOpen(false);
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [modalOpen, submitting]);

  const handleLinkPlannedPost = (nextPostId: string) => {
    setFormPostId(nextPostId);
    if (!nextPostId) return;
    const matched = posts.find((p) => p.id === nextPostId);
    if (matched) {
      setFormTitle(`${getTopicName(matched.topicId)} (${matched.postType})`);
      setFormCampusId(matched.campusId);
    }
  };

  const handleStatusChange = (nextStatus: DailyTrackingStatus) => {
    setFormStatus(nextStatus);
    if (nextStatus === DailyTrackingStatus.Posted) {
      if (!formActualTime) setFormActualTime(getCurrentHHMM());
      setFormReason('');
      setFormCustomReason('');
    } else if (nextStatus === DailyTrackingStatus.NotRequired) {
      setFormActualTime('');
      setFormReason('');
      setFormCustomReason('');
    } else if (nextStatus === DailyTrackingStatus.NotPosted) {
      setFormActualTime('');
    }
  };

  const handleSaveRecord = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;

    if (!formDate || !/^\d{4}-\d{2}-\d{2}$/.test(formDate)) {
      setFormError('Please pick a valid date.');
      return;
    }
    const trimmedTitle = formTitle.trim();
    if (!trimmedTitle) {
      setFormError('Please enter the post or daily task title.');
      return;
    }
    if (formStatus === DailyTrackingStatus.NotPosted) {
      if (!formReason) {
        setFormError('Please select a reason why this post was not published.');
        return;
      }
      if (formReason === 'Other' && !formCustomReason.trim()) {
        setFormError('Please specify the custom reason when "Other" is selected.');
        return;
      }
    }

    setSubmitting(true);
    setFormError('');
    try {
      const payload = {
        date: formDate,
        postId: formPostId,
        plannedPostTitle: trimmedTitle,
        campusId: formCampusId,
        trackingStatus: formStatus,
        plannedTime: formPlannedTime,
        actualTime: formStatus === DailyTrackingStatus.Posted ? formActualTime : '',
        reason: formStatus === DailyTrackingStatus.NotPosted ? formReason : ('' as MissReasonOption),
        customReason:
          formStatus === DailyTrackingStatus.NotPosted && formReason === 'Other'
            ? formCustomReason.trim()
            : '',
        notes: formNotes.trim(),
      };

      if (editingRecord) {
        await updateTrackingRecord(editingRecord.id, payload);
      } else {
        await addTrackingRecord(payload);
      }
      onChangeSelectedDate(formDate);
      setModalOpen(false);
    } catch (err) {
      setFormError(
        err instanceof Error ? err.message : 'Could not save tracking record. Please try again.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deletingRecord) return;
    await deleteTrackingRecord(deletingRecord.id);
    setDeletingRecord(null);
  };

  return (
    <div className="space-y-6">
      {/* Header & Date Controls */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-xl sm:text-2xl font-bold text-slate-900">
            Daily Post Tracking
          </h2>
          <p className="text-sm text-slate-500 mt-0.5">
            Track daily execution, planned vs. actual posting times, and reasons for any missed
            schedule.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex items-center bg-white border border-slate-200 rounded-xl p-1 shadow-xs">
            <button
              type="button"
              onClick={() => onChangeSelectedDate(shiftDateISO(selectedDate, -1))}
              aria-label="Previous day"
              className="inline-flex items-center justify-center w-9 h-9 rounded-lg text-slate-600 hover:bg-slate-100 transition-colors"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <input
              type="date"
              value={selectedDate}
              aria-label="Select tracking date"
              onChange={(e) => {
                if (e.target.value) onChangeSelectedDate(e.target.value);
              }}
              className="px-2 py-1 text-xs sm:text-sm font-mono tabular-nums text-slate-900 bg-transparent focus:outline-none"
            />
            <button
              type="button"
              onClick={() => onChangeSelectedDate(shiftDateISO(selectedDate, 1))}
              aria-label="Next day"
              className="inline-flex items-center justify-center w-9 h-9 rounded-lg text-slate-600 hover:bg-slate-100 transition-colors"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          {selectedDate !== todayISO && (
            <button
              type="button"
              onClick={() => onChangeSelectedDate(todayISO)}
              className="px-3 py-2 text-xs sm:text-sm font-semibold rounded-xl bg-white border border-slate-200 text-slate-700 hover:bg-slate-50 min-h-[40px]"
            >
              Today
            </button>
          )}

          <button
            type="button"
            onClick={() => openCreateModal()}
            className={`inline-flex items-center gap-1.5 px-4 py-2 text-xs sm:text-sm font-semibold rounded-xl min-h-[40px] ${palette.primaryBtn}`}
          >
            <Plus className="w-4 h-4" aria-hidden="true" />
            <span>Add Tracking Entry</span>
          </button>
        </div>
      </div>

      {/* Motivational Reminder Banner for Today */}
      {todayReminder.pendingToday.length > 0 ? (
        <div className="rounded-2xl bg-gradient-to-r from-amber-500 via-orange-500 to-rose-500 text-white p-4 sm:p-5 shadow-md flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start sm:items-center gap-3.5">
            <span className="w-11 h-11 rounded-xl bg-white/20 flex items-center justify-center shrink-0">
              <Sparkles className="w-6 h-6 text-amber-100" aria-hidden="true" />
            </span>
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-amber-100">
                Today&apos;s Posting Reminder · {formatReadableDate(todayISO)}
              </p>
              <p className="text-sm sm:text-base font-semibold mt-0.5">
                You have {todayReminder.pendingToday.length} planned{' '}
                {todayReminder.pendingToday.length === 1 ? 'post' : 'posts'} scheduled for today
                waiting to be logged!
              </p>
              <p className="text-xs text-white/90 mt-0.5">
                Consistent daily tracking builds streaks and unlocks academy milestone badges.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              onChangeSelectedDate(todayISO);
              openCreateModal(todayReminder.pendingToday[0]);
            }}
            className="px-4 py-2 text-xs sm:text-sm font-semibold bg-white text-slate-900 hover:bg-amber-50 rounded-xl transition-colors min-h-[40px] whitespace-nowrap shrink-0 self-start sm:self-center"
          >
            Log Today&apos;s Post
          </button>
        </div>
      ) : todayReminder.todayPlanned.length > 0 ? (
        <div className="rounded-2xl bg-gradient-to-r from-emerald-600 to-teal-700 text-white p-4 sm:p-5 shadow-md flex items-center gap-3.5">
          <span className="w-10 h-10 rounded-xl bg-white/20 flex items-center justify-center shrink-0">
            <CheckCircle2 className="w-5 h-5 text-white" aria-hidden="true" />
          </span>
          <div>
            <p className="text-sm font-semibold">
              All planned posts for today ({formatReadableDate(todayISO)}) are accounted for!
            </p>
            <p className="text-xs text-emerald-100 mt-0.5">
              Excellent consistency across Al Miftah Academy&apos;s social channels.
            </p>
          </div>
        </div>
      ) : null}

      {/* Mode Switch Tabs */}
      <div className="inline-flex items-center p-1 bg-white border border-slate-200 rounded-xl shadow-xs">
        <button
          type="button"
          onClick={() => setSubTab('daily')}
          className={`inline-flex items-center gap-2 px-4 py-2 text-xs sm:text-sm font-semibold rounded-lg transition-all ${
            subTab === 'daily'
              ? palette.sidebarActiveBg
              : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
          }`}
        >
          <ClipboardCheck className="w-4 h-4" aria-hidden="true" />
          <span>Selected Day ({formatReadableDate(selectedDate)})</span>
        </button>
        <button
          type="button"
          onClick={() => setSubTab('report')}
          className={`inline-flex items-center gap-2 px-4 py-2 text-xs sm:text-sm font-semibold rounded-lg transition-all ${
            subTab === 'report'
              ? palette.sidebarActiveBg
              : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
          }`}
        >
          <BarChart3 className="w-4 h-4" aria-hidden="true" />
          <span>History &amp; Daily Report</span>
        </button>
      </div>

      {/* TAB 1: Selected Day Log */}
      {subTab === 'daily' && (
        <div className="space-y-6">
          {/* Planned Posts for Selected Date (Quick Log) */}
          <section className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4">
              <div>
                <h3 className="font-display text-base font-semibold text-slate-900">
                  Planned Posts on {formatLongDate(selectedDate)}
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Scheduled items from Content Planner ready for daily execution tracking
                </p>
              </div>
              <span className="text-xs font-mono font-semibold text-slate-600 bg-slate-100 px-2.5 py-1 rounded-lg self-start">
                {selectedDayPlannedPosts.length} planned
              </span>
            </div>

            {selectedDayPlannedPosts.length === 0 ? (
              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200/80 text-xs sm:text-sm text-slate-600 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <span>
                  No posts planned in Content Planner for {formatReadableDate(selectedDate)}. You
                  can still log an unscheduled post or mark &ldquo;Post Not Required&rdquo;.
                </span>
                <button
                  type="button"
                  onClick={() => openCreateModal()}
                  className="px-3.5 py-2 text-xs font-semibold bg-white border border-slate-300 hover:bg-slate-100 text-slate-800 rounded-lg whitespace-nowrap self-start sm:self-auto"
                >
                  + Log Custom Entry
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {selectedDayPlannedPosts.map((post) => {
                  const isLogged = loggedPostIdsForSelectedDay.has(post.id);
                  const linkedRecord = selectedDayRecords.find((r) => r.postId === post.id);

                  return (
                    <div
                      key={post.id}
                      className="p-3.5 rounded-xl border border-slate-200 bg-slate-50/70 flex items-center justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-slate-900 truncate">
                          {getTopicName(post.topicId)}
                        </p>
                        <p className="text-xs text-slate-500 truncate mt-0.5">
                          {getCampusName(post.campusId)} · {post.postType}
                        </p>
                      </div>

                      {isLogged && linkedRecord ? (
                        <button
                          type="button"
                          onClick={() => openEditModal(linkedRecord)}
                          className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border shrink-0 ${
                            TRACKING_BADGE_MAP[linkedRecord.trackingStatus].bg
                          } ${TRACKING_BADGE_MAP[linkedRecord.trackingStatus].border} ${
                            TRACKING_BADGE_MAP[linkedRecord.trackingStatus].text
                          }`}
                        >
                          <span>{linkedRecord.trackingStatus}</span>
                          <Pencil className="w-3 h-3" aria-hidden="true" />
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => openCreateModal(post)}
                          className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold shrink-0 ${palette.primaryBtn}`}
                        >
                          <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Log Status</span>
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </section>

          {/* Daily Tracking Entries for Selected Date */}
          <section className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-xs">
            <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between gap-3">
              <div>
                <h3 className="font-display text-base font-semibold text-slate-900">
                  Tracking Records for {formatReadableDate(selectedDate)}
                </h3>
                <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
                  {selectedDayRecords.length}{' '}
                  {selectedDayRecords.length === 1 ? 'record' : 'records'} logged
                </p>
              </div>
            </div>

            {selectedDayRecords.length === 0 ? (
              <div className="p-10 text-center space-y-3">
                <Calendar className="w-8 h-8 text-slate-300 mx-auto" aria-hidden="true" />
                <p className="text-sm font-semibold text-slate-800">
                  No daily tracking entries logged for {formatReadableDate(selectedDate)}
                </p>
                <p className="text-xs text-slate-500 max-w-md mx-auto">
                  Record whether scheduled content was posted on time, missed (with reason), or not
                  required for this day.
                </p>
                <button
                  type="button"
                  onClick={() => openCreateModal()}
                  className={`inline-flex items-center gap-1.5 px-4 py-2 text-xs sm:text-sm font-semibold rounded-lg min-h-[40px] ${palette.primaryBtn}`}
                >
                  <Plus className="w-4 h-4" aria-hidden="true" />
                  <span>Add Entry for {formatReadableDate(selectedDate)}</span>
                </button>
              </div>
            ) : (
              <div className="divide-y divide-slate-100">
                {selectedDayRecords.map((rec) => {
                  const badge = TRACKING_BADGE_MAP[rec.trackingStatus];
                  const BadgeIcon = badge.icon;
                  const reasonDisplay =
                    rec.reason === 'Other' && rec.customReason ? rec.customReason : rec.reason;

                  return (
                    <div
                      key={rec.id}
                      className="p-4 sm:px-6 flex flex-col md:flex-row md:items-center justify-between gap-4 hover:bg-slate-50/70 transition-colors"
                    >
                      <div className="space-y-1.5 min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span
                            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-xs font-semibold ${badge.bg} ${badge.border} ${badge.text}`}
                          >
                            <BadgeIcon className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>{rec.trackingStatus}</span>
                          </span>
                          <h4 className="text-sm font-semibold text-slate-900 truncate">
                            {rec.plannedPostTitle}
                          </h4>
                          {rec.campusId && (
                            <span className="text-xs text-slate-500">
                              · {getCampusName(rec.campusId)}
                            </span>
                          )}
                        </div>

                        <div className="flex flex-wrap items-center gap-3 text-xs text-slate-500 font-mono tabular-nums">
                          <span className="inline-flex items-center gap-1">
                            <Clock className="w-3.5 h-3.5 text-slate-400" aria-hidden="true" />
                            Planned: {rec.plannedTime || '—'}
                          </span>
                          {rec.trackingStatus === DailyTrackingStatus.Posted && (
                            <span className="text-emerald-700 font-semibold">
                              Actual: {rec.actualTime || 'Recorded'}
                            </span>
                          )}
                        </div>

                        {rec.trackingStatus === DailyTrackingStatus.NotPosted && reasonDisplay && (
                          <p className="text-xs font-medium text-rose-700 bg-rose-50 border border-rose-200/70 rounded-lg px-2.5 py-1.5 inline-flex items-center gap-1.5">
                            <AlertCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                            <span>Reason: {reasonDisplay}</span>
                          </p>
                        )}

                        {rec.notes && (
                          <p className="text-xs text-slate-600 line-clamp-2">{rec.notes}</p>
                        )}
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0 self-end md:self-center">
                        <button
                          type="button"
                          onClick={() => openEditModal(rec)}
                          aria-label={`Edit tracking entry ${rec.plannedPostTitle}`}
                          className="inline-flex items-center justify-center w-9 h-9 rounded-lg border border-slate-200 text-slate-600 hover:text-emerald-800 hover:bg-emerald-50 transition-colors"
                        >
                          <Pencil className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeletingRecord(rec)}
                          aria-label={`Delete tracking entry ${rec.plannedPostTitle}`}
                          className="inline-flex items-center justify-center w-9 h-9 rounded-lg border border-slate-200 text-slate-600 hover:text-rose-700 hover:bg-rose-50 transition-colors"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        </div>
      )}

      {/* TAB 2: History & Daily Report */}
      {subTab === 'report' && (
        <div className="space-y-6">
          {/* Report Scope & Filters */}
          <div className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 shadow-xs flex flex-col lg:flex-row lg:items-center justify-between gap-3">
            <div className="inline-flex items-center p-1 bg-slate-100 rounded-lg self-start">
              <button
                type="button"
                onClick={() => setReportScope('month')}
                className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors ${
                  reportScope === 'month'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Selected Month
              </button>
              <button
                type="button"
                onClick={() => setReportScope('7days')}
                className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors ${
                  reportScope === '7days'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Last 7 Days
              </button>
              <button
                type="button"
                onClick={() => setReportScope('all')}
                className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors ${
                  reportScope === 'all'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                All History
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <div className="relative w-full sm:w-56">
                <Search
                  className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                  aria-hidden="true"
                />
                <input
                  type="search"
                  value={historySearch}
                  onChange={(e) => setHistorySearch(e.target.value)}
                  placeholder="Search title, reason, notes..."
                  className="w-full pl-9 pr-3 py-2 text-xs sm:text-sm bg-slate-50 border border-slate-200 rounded-lg focus:bg-white focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-700 min-h-[38px]"
                />
              </div>

              <select
                value={historyStatusFilter}
                aria-label="Filter report by tracking status"
                onChange={(e) => setHistoryStatusFilter(e.target.value)}
                className="px-3 py-2 text-xs sm:text-sm bg-slate-50 border border-slate-200 rounded-lg text-slate-800 min-h-[38px]"
              >
                <option value="all">All Statuses</option>
                <option value={DailyTrackingStatus.Posted}>Posted</option>
                <option value={DailyTrackingStatus.NotPosted}>Not Posted</option>
                <option value={DailyTrackingStatus.NotRequired}>Post Not Required</option>
              </select>

              {(historySearch || historyStatusFilter !== 'all') && (
                <button
                  type="button"
                  onClick={() => {
                    setHistorySearch('');
                    setHistoryStatusFilter('all');
                  }}
                  aria-label="Clear report filters"
                  className="inline-flex items-center justify-center w-9 h-9 rounded-lg border border-slate-200 text-slate-600 hover:text-rose-700 hover:bg-rose-50"
                >
                  <FilterX className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>

          {/* 4 Report Summary Cards */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="rounded-2xl bg-gradient-to-br from-indigo-600 to-blue-700 text-white p-4 sm:p-5 shadow-md">
              <div className="text-xs font-semibold text-indigo-100">Planned Posts</div>
              <div className="mt-2 font-display text-2xl sm:text-3xl font-bold tabular-nums">
                {reportSummary.plannedInScope}
              </div>
              <p className="text-[11px] text-indigo-100/90 mt-1">Scheduled in period</p>
            </div>

            <div className="rounded-2xl bg-gradient-to-br from-emerald-600 to-teal-700 text-white p-4 sm:p-5 shadow-md">
              <div className="text-xs font-semibold text-emerald-100">Completed (Posted)</div>
              <div className="mt-2 font-display text-2xl sm:text-3xl font-bold tabular-nums">
                {reportSummary.posted}
              </div>
              <p className="text-[11px] text-emerald-100/90 mt-1">Verified daily logs</p>
            </div>

            <div className="rounded-2xl bg-gradient-to-br from-rose-500 to-pink-600 text-white p-4 sm:p-5 shadow-md">
              <div className="text-xs font-semibold text-rose-100">Missed (Not Posted)</div>
              <div className="mt-2 font-display text-2xl sm:text-3xl font-bold tabular-nums">
                {reportSummary.missed}
              </div>
              <p className="text-[11px] text-rose-100/90 mt-1">Logged with reason</p>
            </div>

            <div className="rounded-2xl bg-gradient-to-br from-slate-700 to-slate-800 text-white p-4 sm:p-5 shadow-md">
              <div className="text-xs font-semibold text-slate-200">Post Not Required</div>
              <div className="mt-2 font-display text-2xl sm:text-3xl font-bold tabular-nums">
                {reportSummary.notRequired}
              </div>
              <p className="text-[11px] text-slate-300 mt-1">Rest / holiday days</p>
            </div>
          </div>

          {/* Miss Reason Breakdown */}
          {reportSummary.reasonBreakdown.length > 0 && (
            <section className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs">
              <h3 className="font-display text-base font-semibold text-slate-900 mb-3">
                Reasons for Missed Posts
              </h3>
              <div className="space-y-2.5">
                {reportSummary.reasonBreakdown.map(([label, count]) => {
                  const pct = Math.round((count / Math.max(1, reportSummary.missed)) * 100);
                  return (
                    <div key={label} className="space-y-1">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-medium text-slate-800">{label}</span>
                        <span className="font-mono font-semibold text-rose-700 tabular-nums">
                          {count} ({pct}%)
                        </span>
                      </div>
                      <div className="w-full h-2 rounded-full bg-rose-100 overflow-hidden">
                        <div
                          className="h-full bg-gradient-to-r from-rose-500 to-pink-500 rounded-full"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          )}

          {/* Full Daily History Table / Cards */}
          <section className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-xs">
            <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <History className="w-4.5 h-4.5 text-slate-500" aria-hidden="true" />
                <h3 className="font-display text-base font-semibold text-slate-900">
                  Daily Tracking History
                </h3>
              </div>
              <span className="text-xs text-slate-500 tabular-nums">
                {reportRecords.length} {reportRecords.length === 1 ? 'entry' : 'entries'}
              </span>
            </div>

            {reportRecords.length === 0 ? (
              <div className="p-8 text-center text-sm text-slate-500">
                No tracking records found for the selected filter and period.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-50/80 text-xs font-semibold text-slate-500">
                      <th className="py-3 pl-5 pr-3">Date</th>
                      <th className="py-3 px-3">Post / Task</th>
                      <th className="py-3 px-3">Status</th>
                      <th className="py-3 px-3">Planned / Actual</th>
                      <th className="py-3 px-3">Reason / Notes</th>
                      <th className="py-3 pl-3 pr-5 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-sm">
                    {reportRecords.map((rec) => {
                      const badge = TRACKING_BADGE_MAP[rec.trackingStatus];
                      const reasonDisplay =
                        rec.reason === 'Other' && rec.customReason ? rec.customReason : rec.reason;

                      return (
                        <tr key={rec.id} className="hover:bg-slate-50/80 transition-colors">
                          <td className="py-3 pl-5 pr-3 font-mono text-xs tabular-nums text-slate-700 whitespace-nowrap">
                            <button
                              type="button"
                              onClick={() => {
                                onChangeSelectedDate(rec.date);
                                setSubTab('daily');
                              }}
                              className="hover:underline font-semibold"
                            >
                              {formatReadableDate(rec.date)}
                            </button>
                          </td>
                          <td className="py-3 px-3 max-w-[220px]">
                            <div className="font-semibold text-slate-900 truncate">
                              {rec.plannedPostTitle}
                            </div>
                            {rec.campusId && (
                              <div className="text-xs text-slate-500 truncate">
                                {getCampusName(rec.campusId)}
                              </div>
                            )}
                          </td>
                          <td className="py-3 px-3 whitespace-nowrap">
                            <span
                              className={`inline-flex items-center px-2 py-0.5 rounded-md border text-xs font-semibold ${badge.bg} ${badge.border} ${badge.text}`}
                            >
                              {rec.trackingStatus}
                            </span>
                          </td>
                          <td className="py-3 px-3 font-mono text-xs tabular-nums text-slate-600 whitespace-nowrap">
                            {rec.plannedTime || '—'} / {rec.actualTime || '—'}
                          </td>
                          <td className="py-3 px-3 text-xs text-slate-600 max-w-[240px]">
                            {rec.trackingStatus === DailyTrackingStatus.NotPosted && reasonDisplay ? (
                              <span className="text-rose-700 font-medium block truncate">
                                {reasonDisplay}
                              </span>
                            ) : null}
                            <span className="truncate block text-slate-500">
                              {rec.notes || (reasonDisplay ? '' : '—')}
                            </span>
                          </td>
                          <td className="py-3 pl-3 pr-5 text-right whitespace-nowrap">
                            <div className="inline-flex items-center gap-1">
                              <button
                                type="button"
                                onClick={() => openEditModal(rec)}
                                aria-label={`Edit ${rec.plannedPostTitle}`}
                                className="inline-flex items-center justify-center w-8 h-8 rounded-lg text-slate-500 hover:text-emerald-800 hover:bg-emerald-50"
                              >
                                <Pencil className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => setDeletingRecord(rec)}
                                aria-label={`Delete ${rec.plannedPostTitle}`}
                                className="inline-flex items-center justify-center w-8 h-8 rounded-lg text-slate-500 hover:text-rose-700 hover:bg-rose-50"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </div>
      )}

      {/* Add / Edit Daily Tracking Modal */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-[1px]"
          role="dialog"
          aria-modal="true"
          aria-labelledby="tracking-modal-title"
        >
          <div className="bg-white border border-slate-200 rounded-2xl shadow-xl max-w-lg w-full max-h-[92vh] flex flex-col overflow-hidden">
            <div className="px-5 sm:px-6 py-4 border-b border-slate-200 flex items-center justify-between gap-4">
              <h3 id="tracking-modal-title" className="font-display text-lg font-bold text-slate-900">
                {editingRecord ? 'Edit Daily Tracking Entry' : 'Log Daily Post Execution'}
              </h3>
              <button
                type="button"
                disabled={submitting}
                onClick={() => setModalOpen(false)}
                aria-label="Close modal"
                className="w-9 h-9 rounded-lg inline-flex items-center justify-center text-slate-500 hover:text-slate-900 hover:bg-slate-100"
              >
                <X className="w-4.5 h-4.5" />
              </button>
            </div>

            <form onSubmit={handleSaveRecord} className="p-5 sm:p-6 overflow-y-auto space-y-4">
              {formError && (
                <div className="px-3.5 py-2.5 rounded-lg bg-rose-50 border border-rose-200 text-xs sm:text-sm text-rose-700 font-medium">
                  {formError}
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label
                    htmlFor="tracking-date"
                    className="block text-xs font-semibold text-slate-700 mb-1"
                  >
                    Date
                  </label>
                  <input
                    id="tracking-date"
                    type="date"
                    required
                    value={formDate}
                    onChange={(e) => setFormDate(e.target.value)}
                    className="w-full px-3 py-2 text-sm font-mono tabular-nums bg-white border border-slate-200 rounded-lg min-h-[40px]"
                  />
                </div>

                <div>
                  <label
                    htmlFor="tracking-campus"
                    className="block text-xs font-semibold text-slate-700 mb-1"
                  >
                    Campus (Optional)
                  </label>
                  <select
                    id="tracking-campus"
                    value={formCampusId}
                    onChange={(e) => setFormCampusId(e.target.value)}
                    className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg min-h-[40px]"
                  >
                    <option value="">All / General Academy</option>
                    {campuses.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {formDatePosts.length > 0 && (
                <div>
                  <label
                    htmlFor="tracking-linked-post"
                    className="block text-xs font-semibold text-slate-700 mb-1"
                  >
                    Link to Planned Post on {formatReadableDate(formDate)} (Optional)
                  </label>
                  <select
                    id="tracking-linked-post"
                    value={formPostId}
                    onChange={(e) => handleLinkPlannedPost(e.target.value)}
                    className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg min-h-[40px]"
                  >
                    <option value="">Custom / Unlinked Daily Entry</option>
                    {formDatePosts.map((p) => (
                      <option key={p.id} value={p.id}>
                        {getTopicName(p.topicId)} · {getCampusName(p.campusId)} ({p.postType})
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div>
                <label
                  htmlFor="tracking-title"
                  className="block text-xs font-semibold text-slate-700 mb-1"
                >
                  Planned Post / Daily Task Title
                </label>
                <input
                  id="tracking-title"
                  type="text"
                  required
                  maxLength={160}
                  value={formTitle}
                  onChange={(e) => setFormTitle(e.target.value)}
                  placeholder="e.g. Admissions Open Carousel or Campus Reel"
                  className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg min-h-[40px]"
                />
              </div>

              {/* Execution Status Buttons */}
              <div>
                <span className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Daily Posting Status
                </span>
                <div className="grid grid-cols-3 gap-2">
                  {[
                    DailyTrackingStatus.Posted,
                    DailyTrackingStatus.NotPosted,
                    DailyTrackingStatus.NotRequired,
                  ].map((st) => {
                    const active = formStatus === st;
                    const badge = TRACKING_BADGE_MAP[st];
                    const Icon = badge.icon;
                    return (
                      <button
                        key={st}
                        type="button"
                        onClick={() => handleStatusChange(st)}
                        className={`flex flex-col items-center justify-center gap-1 p-2.5 rounded-xl border text-xs font-semibold transition-all ${
                          active
                            ? `${badge.bg} ${badge.border} ${badge.text} ring-2 ring-slate-900/10`
                            : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                        }`}
                      >
                        <Icon className="w-4 h-4" aria-hidden="true" />
                        <span className="text-center leading-tight">{st}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Planned & Actual Posting Time */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label
                    htmlFor="tracking-planned-time"
                    className="block text-xs font-semibold text-slate-700 mb-1"
                  >
                    Planned Posting Time
                  </label>
                  <input
                    id="tracking-planned-time"
                    type="time"
                    value={formPlannedTime}
                    onChange={(e) => setFormPlannedTime(e.target.value)}
                    className="w-full px-3 py-2 text-sm font-mono tabular-nums bg-white border border-slate-200 rounded-lg min-h-[40px]"
                  />
                </div>

                <div>
                  <label
                    htmlFor="tracking-actual-time"
                    className="block text-xs font-semibold text-slate-700 mb-1"
                  >
                    Actual Posting Time
                  </label>
                  <input
                    id="tracking-actual-time"
                    type="time"
                    disabled={formStatus !== DailyTrackingStatus.Posted}
                    value={formActualTime}
                    onChange={(e) => setFormActualTime(e.target.value)}
                    className="w-full px-3 py-2 text-sm font-mono tabular-nums bg-white border border-slate-200 rounded-lg min-h-[40px] disabled:bg-slate-100 disabled:text-slate-400"
                  />
                </div>
              </div>

              {/* Mandatory Reason when Not Posted */}
              {formStatus === DailyTrackingStatus.NotPosted && (
                <div className="p-3.5 rounded-xl bg-rose-50/70 border border-rose-200 space-y-3">
                  <div>
                    <label
                      htmlFor="tracking-miss-reason"
                      className="block text-xs font-semibold text-rose-900 mb-1"
                    >
                      Reason Not Posted (Required)
                    </label>
                    <select
                      id="tracking-miss-reason"
                      required
                      value={formReason}
                      onChange={(e) => setFormReason(e.target.value as MissReasonOption)}
                      className="w-full px-3 py-2 text-sm bg-white border border-rose-200 rounded-lg text-slate-900 min-h-[40px]"
                    >
                      <option value="">Select a reason...</option>
                      {MISS_REASON_OPTIONS.map((opt) => (
                        <option key={opt} value={opt}>
                          {opt}
                        </option>
                      ))}
                    </select>
                  </div>

                  {formReason === 'Other' && (
                    <div>
                      <label
                        htmlFor="tracking-custom-reason"
                        className="block text-xs font-semibold text-rose-900 mb-1"
                      >
                        Specify Custom Reason (Required)
                      </label>
                      <input
                        id="tracking-custom-reason"
                        type="text"
                        required
                        maxLength={200}
                        value={formCustomReason}
                        onChange={(e) => setFormCustomReason(e.target.value)}
                        placeholder="Describe why the post could not be published..."
                        className="w-full px-3 py-2 text-sm bg-white border border-rose-200 rounded-lg text-slate-900 min-h-[40px]"
                      />
                    </div>
                  )}
                </div>
              )}

              <div>
                <label
                  htmlFor="tracking-notes"
                  className="block text-xs font-semibold text-slate-700 mb-1"
                >
                  Notes / Follow-up Actions
                </label>
                <textarea
                  id="tracking-notes"
                  rows={3}
                  maxLength={1500}
                  value={formNotes}
                  onChange={(e) => setFormNotes(e.target.value)}
                  placeholder="Optional reflections, rescheduled time, or coordination notes..."
                  className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg resize-y"
                />
              </div>

              <div className="pt-2 border-t border-slate-100 flex flex-col-reverse sm:flex-row sm:justify-end gap-2.5">
                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg min-h-[40px]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className={`inline-flex items-center justify-center gap-2 px-5 py-2 text-sm font-semibold rounded-lg min-h-[40px] disabled:opacity-60 ${palette.primaryBtn}`}
                >
                  {submitting && <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />}
                  <span>
                    {submitting ? 'Saving...' : editingRecord ? 'Save Changes' : 'Save Daily Log'}
                  </span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmDeleteModal
        isOpen={Boolean(deletingRecord)}
        title="Delete Daily Tracking Entry"
        description={
          deletingRecord
            ? `Are you sure you want to delete the daily tracking log "${deletingRecord.plannedPostTitle}" for ${formatReadableDate(
                deletingRecord.date
              )}?`
            : ''
        }
        confirmLabel="Delete Entry"
        onConfirm={() => void handleConfirmDelete()}
        onCancel={() => setDeletingRecord(null)}
      />
    </div>
  );
}
