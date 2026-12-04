import {
  Bell,
  BellOff,
  BellRing,
  CheckCircle2,
  Clock,
  Info,
  Pencil,
  Send,
  Trash2,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { usePlanner } from '../context/PlannerContext';
import { ContentPost, WorkflowStatus } from '../types/planner';
import { formatReadableDate, getTodayISO } from '../utils/dateUtils';
import {
  formatTime12h,
  getNextReminderSlotForPost,
  isMinuteInQuietHours,
} from '../utils/reminderEngine';
import { needsReminderStatus } from '../utils/statusStyles';
import { THEME_PALETTES } from '../utils/themePalettes';
import { StatusBadge } from './StatusControl';

interface RemindersViewProps {
  onEditPost: (post: ContentPost) => void;
  onViewPost: (post: ContentPost) => void;
  onOpenReminderSettings: () => void;
}

export function RemindersView({
  onEditPost,
  onViewPost,
  onOpenReminderSettings,
}: RemindersViewProps) {
  const {
    posts,
    reminderLogs,
    settings,
    campusMap,
    isAdmin,
    canEditPosts,
    canManageSettings,
    notificationPermission,
    requestNotificationPermission,
    sendTestReminder,
    runReminderCheckNow,
    updatePost,
    deleteReminderLog,
    showToast,
  } = usePlanner();

  const palette = THEME_PALETTES[settings.themePalette] ?? THEME_PALETTES.emerald;
  const todayISO = getTodayISO();
  const [checking, setChecking] = useState(false);

  const now = new Date();
  const inQuietHours = isMinuteInQuietHours(
    now.getHours() * 60 + now.getMinutes(),
    settings.reminderSettings.quietHoursStart,
    settings.reminderSettings.quietHoursEnd
  );

  const todayQueue = useMemo(() => {
    return posts
      .filter((p) => p.plannedDate === todayISO && needsReminderStatus(p.postStatus))
      .sort((a, b) => a.plannedTime.localeCompare(b.plannedTime));
  }, [posts, todayISO]);

  const handleCheckNow = async () => {
    setChecking(true);
    try {
      const sent = await runReminderCheckNow();
      if (sent === 0) {
        showToast({
          type: 'success',
          title: 'Reminder schedule up to date',
          message:
            todayQueue.length === 0
              ? 'All posts scheduled for today are already Ready, Scheduled, or Published.'
              : inQuietHours
              ? 'Currently inside quiet hours — alerts will resume afterwards.'
              : 'Current 2-hour window already checked.',
        });
      }
    } finally {
      setChecking(false);
    }
  };

  return (
    <div className="space-y-3.5 sm:space-y-4">
      {/* Top Status & Controls Card */}
      <section className="bg-white border border-slate-200 rounded-2xl sm:rounded-xl p-4 sm:p-5 shadow-xs space-y-3.5">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="flex items-start gap-3">
            <span
              className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                settings.reminderSettings.enabled
                  ? 'bg-amber-100 text-amber-700'
                  : 'bg-slate-100 text-slate-500'
              }`}
            >
              {settings.reminderSettings.enabled ? (
                <BellRing className="w-5 h-5" />
              ) : (
                <BellOff className="w-5 h-5" />
              )}
            </span>
            <div>
              <h2 className="font-display text-base sm:text-lg font-bold text-slate-900">
                Planned-Time 2-Hour Reminder System
              </h2>
              <p className="text-xs text-slate-600 mt-0.5">
                {settings.reminderSettings.enabled
                  ? `Active · Checks every ${settings.reminderSettings.intervalHours}h anchored to each post's planned time · Quiet hours ${settings.reminderSettings.quietHoursStart}–${settings.reminderSettings.quietHoursEnd}`
                  : 'Automatic reminders are currently turned off in Settings.'}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2 shrink-0">
            {notificationPermission !== 'granted' && notificationPermission !== 'unsupported' && (
              <button
                type="button"
                onClick={() => void requestNotificationPermission()}
                className="col-span-2 sm:col-span-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl sm:rounded-lg border border-amber-300 bg-amber-50 hover:bg-amber-100 text-amber-900 text-xs font-semibold min-h-[42px] sm:min-h-0"
              >
                <Bell className="w-3.5 h-3.5" />
                <span>Enable Browser Alerts</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => void handleCheckNow()}
              disabled={checking}
              className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl sm:rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold min-h-[42px] sm:min-h-0"
            >
              <Clock className="w-3.5 h-3.5" />
              <span>{checking ? 'Checking...' : 'Check Now'}</span>
            </button>

            <button
              type="button"
              onClick={() => void sendTestReminder()}
              className={`inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl sm:rounded-lg text-xs font-semibold min-h-[42px] sm:min-h-0 ${palette.primaryBtn}`}
            >
              <Send className="w-3.5 h-3.5" />
              <span>Test Alert</span>
            </button>

            {canManageSettings && (
              <button
                type="button"
                onClick={onOpenReminderSettings}
                className="col-span-2 sm:col-span-1 px-3 py-2 rounded-xl sm:rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-700 text-xs font-semibold min-h-[42px] sm:min-h-0"
              >
                Rules
              </button>
            )}
          </div>
        </div>

        {/* Honest Delivery Mode Disclosure */}
        <div className="rounded-lg bg-slate-50 border border-slate-200 px-3 py-2.5 flex items-start gap-2.5 text-xs text-slate-600">
          <Info className="w-4 h-4 text-sky-600 shrink-0 mt-0.5" aria-hidden="true" />
          <p className="leading-relaxed">
            <strong>Delivery status:</strong>{' '}
            {notificationPermission === 'granted'
              ? 'Browser notifications are granted. '
              : notificationPermission === 'denied'
              ? 'Browser notifications are blocked in site settings (in-app alerts remain active). '
              : 'Browser notifications not yet granted (in-app alerts remain active). '}
            Reminders follow each post&apos;s scheduled time &amp; date while the app is open, and catch up automatically on the active 2-hour slot when you return. Background push notifications when the browser is completely closed require Firebase Cloud Functions + FCM.
          </p>
        </div>
      </section>

      {/* Today's Active Reminder Queue */}
      <section className="bg-white border border-slate-200 rounded-2xl sm:rounded-xl overflow-hidden shadow-xs">
        <div className="px-4 py-3 border-b border-slate-200 flex items-center justify-between gap-2">
          <div>
            <h3 className="font-display text-sm sm:text-base font-semibold text-slate-900">
              Today&apos;s Active Reminder Queue
            </h3>
            <p className="text-xs text-slate-500">
              Posts scheduled for {formatReadableDate(todayISO)} that are not yet Ready, Scheduled, or Published
            </p>
          </div>
          <span className="px-2 py-0.5 rounded-md bg-amber-50 border border-amber-200 text-amber-800 text-xs font-mono font-bold tabular-nums">
            {todayQueue.length} active
          </span>
        </div>

        {todayQueue.length === 0 ? (
          <div className="p-6 text-center space-y-1">
            <CheckCircle2 className="w-6 h-6 text-emerald-600 mx-auto" aria-hidden="true" />
            <p className="text-sm font-semibold text-slate-800">
              All of today&apos;s scheduled posts are ready
            </p>
            <p className="text-xs text-slate-500">
              Reminders automatically stop when posts are marked Ready, Scheduled, or Published.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {todayQueue.map((post) => {
              const campus = campusMap.get(post.campusId);
              const nextSlot = getNextReminderSlotForPost(post, settings.reminderSettings);
              const storyNotReady = needsReminderStatus(post.storyStatus);

              return (
                <div
                  key={post.id}
                  className="p-3.5 sm:px-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="text-xs font-mono font-semibold text-slate-700 bg-slate-100 px-1.5 py-0.5 rounded">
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
                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      <span className="text-slate-500">{campus?.name ?? 'Campus'}</span>
                      <StatusBadge status={post.postStatus} prefix="Post" compact />
                      <StatusBadge status={post.storyStatus} prefix="Story" compact />
                      {storyNotReady && (
                        <span className="text-[11px] font-medium text-amber-700">
                          Story alert included
                        </span>
                      )}
                    </div>
                    <p className="text-[11px] text-slate-500">
                      {nextSlot
                        ? `Next 2-hour check at ${formatTime12h(nextSlot)}`
                        : inQuietHours
                        ? 'Paused during quiet hours'
                        : 'Final daily check slot reached'}
                    </p>
                  </div>

                  {canEditPosts && (
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => void updatePost(post.id, { postStatus: WorkflowStatus.Ready })}
                        className="flex-1 sm:flex-none px-3.5 py-2 rounded-xl sm:rounded-lg bg-emerald-600 hover:bg-emerald-700 active:scale-[0.98] text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 min-h-[42px] sm:min-h-0"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>Mark Ready</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => onEditPost(post)}
                        className="flex-1 sm:flex-none px-3 py-2 rounded-xl sm:rounded-lg border border-slate-200 hover:bg-slate-50 active:scale-[0.98] text-slate-700 text-xs font-medium inline-flex items-center justify-center gap-1.5 min-h-[42px] sm:min-h-0"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                        <span>Reschedule</span>
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Reminder History */}
      <section className="bg-white border border-slate-200 rounded-2xl sm:rounded-xl overflow-hidden shadow-xs">
        <div className="px-4 py-3 border-b border-slate-200 flex items-center justify-between gap-2">
          <div>
            <h3 className="font-display text-sm sm:text-base font-semibold text-slate-900">
              Reminder History
            </h3>
            <p className="text-xs text-slate-500">
              Saved in Cloud Firestore across sessions ({reminderLogs.length} logged)
            </p>
          </div>
        </div>

        {reminderLogs.length === 0 ? (
          <p className="p-6 text-center text-xs text-slate-500">
            No reminders sent yet. Alerts appear here automatically whenever a scheduled post for today needs preparation.
          </p>
        ) : (
          <div className="divide-y divide-slate-100">
            {reminderLogs.slice(0, 30).map((log) => (
              <div
                key={log.id}
                className="px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
              >
                <div className="min-w-0 space-y-0.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs font-semibold text-slate-900">{log.postTitle}</span>
                    <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-slate-100 text-slate-600">
                      {log.channel}
                    </span>
                    {log.storyIncluded && (
                      <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-violet-50 text-violet-700 border border-violet-200">
                        + Story
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-slate-600">{log.message}</p>
                  <p className="text-[11px] font-mono text-slate-400">
                    Sent {new Date(log.sentAtIso).toLocaleString()}
                  </p>
                </div>

                {isAdmin && (
                  <button
                    type="button"
                    onClick={() => void deleteReminderLog(log.id)}
                    aria-label="Delete reminder log"
                    className="self-end sm:self-center w-8 h-8 rounded-lg inline-flex items-center justify-center text-slate-400 hover:text-rose-700 hover:bg-rose-50 shrink-0"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
