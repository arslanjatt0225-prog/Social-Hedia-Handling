import { ContentPost, ReminderLog, ReminderSettings } from '../types/planner';
import { getTodayISO } from './dateUtils';
import { needsReminderStatus } from './statusStyles';

export interface DueReminderCandidate {
  post: ContentPost;
  slotTime: string;
  slotKey: string;
  storyIncluded: boolean;
  message: string;
}

export function parseTimeToMinutes(timeStr: string, fallbackMinutes = 600): number {
  if (!timeStr || !/^\d{2}:\d{2}$/.test(timeStr)) return fallbackMinutes;
  const [h, m] = timeStr.split(':').map(Number);
  if (Number.isNaN(h) || Number.isNaN(m)) return fallbackMinutes;
  return Math.max(0, Math.min(1439, h * 60 + m));
}

export function formatMinutesToHHmm(totalMinutes: number): string {
  const clamped = ((Math.round(totalMinutes) % 1440) + 1440) % 1440;
  const h = String(Math.floor(clamped / 60)).padStart(2, '0');
  const m = String(clamped % 60).padStart(2, '0');
  return `${h}:${m}`;
}

export function formatTime12h(timeStr: string): string {
  if (!timeStr || !/^\d{2}:\d{2}$/.test(timeStr)) return '10:00 AM';
  const [h, m] = timeStr.split(':').map(Number);
  const period = h >= 12 ? 'PM' : 'AM';
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${h12}:${String(m).padStart(2, '0')} ${period}`;
}

export function isMinuteInQuietHours(
  minuteOfDay: number,
  quietStart: string,
  quietEnd: string
): boolean {
  const start = parseTimeToMinutes(quietStart, 22 * 60);
  const end = parseTimeToMinutes(quietEnd, 7 * 60);
  if (start === end) return false;
  if (start < end) {
    return minuteOfDay >= start && minuteOfDay < end;
  }
  // Wraps across midnight (e.g. 22:00 to 07:00)
  return minuteOfDay >= start || minuteOfDay < end;
}

/**
 * Generates deterministic daily reminder slots anchored to the post's plannedTime
 * on an intervalHours cadence (default 2 hours), excluding quiet hours.
 */
export function buildDailyAnchorSlots(
  plannedTime: string,
  settings: ReminderSettings
): number[] {
  const intervalMin = Math.max(1, Math.min(12, settings.intervalHours || 2)) * 60;
  const anchorMin = parseTimeToMinutes(plannedTime, 10 * 60);
  const phase = anchorMin % intervalMin;

  const slots: number[] = [];
  for (let m = phase; m < 1440; m += intervalMin) {
    if (!isMinuteInQuietHours(m, settings.quietHoursStart, settings.quietHoursEnd)) {
      slots.push(m);
    }
  }
  return slots;
}

export function buildReminderMessage(post: ContentPost, storyIncluded: boolean): string {
  const timeLabel = formatTime12h(post.plannedTime || '10:00');
  const postPart = `"${post.title}" (scheduled today at ${timeLabel}) is still ${post.postStatus}.`;
  if (storyIncluded) {
    return `${postPart} Related Story is also ${post.storyStatus}.`;
  }
  return postPart;
}

export function getNextReminderSlotForPost(
  post: ContentPost,
  settings: ReminderSettings,
  now: Date = new Date()
): string | null {
  if (!settings.enabled || !needsReminderStatus(post.postStatus)) return null;
  const todayISO = getTodayISO();
  if (post.plannedDate !== todayISO) return null;

  const slots = buildDailyAnchorSlots(post.plannedTime, settings);
  if (slots.length === 0) return null;

  const nowMin = now.getHours() * 60 + now.getMinutes();
  const upcoming = slots.find((m) => m > nowMin);
  if (upcoming !== undefined) {
    return formatMinutesToHHmm(upcoming);
  }
  return null;
}

/**
 * Evaluates today's scheduled posts against plannedTime-anchored slots and existing
 * Firestore reminder logs. Returns the latest unnotified eligible slot per post.
 */
export function evaluateDueReminders(
  posts: ContentPost[],
  reminderLogs: ReminderLog[],
  settings: ReminderSettings,
  now: Date = new Date()
): DueReminderCandidate[] {
  if (!settings.enabled) return [];

  const todayISO = getTodayISO();
  const nowMin = now.getHours() * 60 + now.getMinutes();

  if (isMinuteInQuietHours(nowMin, settings.quietHoursStart, settings.quietHoursEnd)) {
    return [];
  }

  const sentKeys = new Set(reminderLogs.map((r) => r.slotKey));
  const candidates: DueReminderCandidate[] = [];

  for (const post of posts) {
    if (post.plannedDate !== todayISO) continue;
    if (!needsReminderStatus(post.postStatus)) continue;

    const slots = buildDailyAnchorSlots(post.plannedTime, settings);
    const eligiblePastSlots = slots.filter((m) => m <= nowMin);
    if (eligiblePastSlots.length === 0) continue;

    const latestSlotMin = eligiblePastSlots[eligiblePastSlots.length - 1];
    const slotTime = formatMinutesToHHmm(latestSlotMin);
    const slotKey = `${post.id}__${post.plannedDate}__${post.plannedTime}__${slotTime}`;

    if (sentKeys.has(slotKey)) continue;

    const storyIncluded = needsReminderStatus(post.storyStatus);
    candidates.push({
      post,
      slotTime,
      slotKey,
      storyIncluded,
      message: buildReminderMessage(post, storyIncluded),
    });
  }

  return candidates;
}
