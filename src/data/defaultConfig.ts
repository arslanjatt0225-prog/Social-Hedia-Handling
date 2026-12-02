import {
  Campus,
  ItemColor,
  PostStatus,
  PostType,
  PublicBrandingCache,
  RewardConfig,
  StatusLabels,
  Topic,
  WorkspaceSettings,
} from '../types/planner';
import { formatDateKey, getTodayISO, parseISODate } from '../utils/dateUtils';

export const PUBLIC_BRANDING_STORAGE_KEY = 'almiftah_public_branding_v1';

export const DEFAULT_STATUS_LABELS: StatusLabels = {
  Planned: 'Planned',
  PostDone: 'Post Done',
  NotProper: 'Not Proper',
};

export const DEFAULT_REWARD_CONFIG: RewardConfig = {
  pointsPerCompletion: 20,
  onTimeBonus: 10,
  streakBonusThreshold: 3,
  dailyTarget: 2,
  weeklyTarget: 7,
};

export function createDefaultSettings(ownerId: string): WorkspaceSettings {
  return {
    ownerId,
    academyName: 'Al Miftah Academy',
    tagline: 'Social Media Content Planner',
    logoUrl: '',
    logoStoragePath: '',
    logoShape: 'circle',
    themePalette: 'emerald',
    surfaceStyle: 'vibrant',
    statusLabels: { ...DEFAULT_STATUS_LABELS },
    rewardConfig: { ...DEFAULT_REWARD_CONFIG },
    seededDefaults: true,
  };
}

export function getInitialPublicBranding(): PublicBrandingCache {
  try {
    const raw = localStorage.getItem(PUBLIC_BRANDING_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<PublicBrandingCache>;
      return {
        academyName: parsed.academyName || 'Al Miftah Academy',
        tagline: parsed.tagline || 'Social Media Content Planner',
        logoUrl: parsed.logoUrl || '',
        logoShape: parsed.logoShape === 'square' ? 'square' : 'circle',
        themePalette: parsed.themePalette || 'emerald',
      };
    }
  } catch {
    // Ignore storage access errors
  }
  return {
    academyName: 'Al Miftah Academy',
    tagline: 'Social Media Content Planner',
    logoUrl: '',
    logoShape: 'circle',
    themePalette: 'emerald',
  };
}

export function savePublicBrandingCache(settings: WorkspaceSettings): void {
  try {
    const cache: PublicBrandingCache = {
      academyName: settings.academyName,
      tagline: settings.tagline,
      logoUrl: settings.logoUrl,
      logoShape: settings.logoShape,
      themePalette: settings.themePalette,
    };
    localStorage.setItem(PUBLIC_BRANDING_STORAGE_KEY, JSON.stringify(cache));
  } catch {
    // Ignore storage errors
  }
}

export const STARTER_CAMPUSES: Array<Omit<Campus, 'ownerId'>> = [
  { id: 'campus_main', name: 'Main Campus', code: 'MC-01', location: 'Central Avenue Wing', color: 'emerald' },
  { id: 'campus_boys', name: 'Boys Wing', code: 'BW-02', location: 'North Academic Block', color: 'sky' },
  { id: 'campus_girls', name: 'Girls Wing', code: 'GW-03', location: 'South Courtyard Block', color: 'violet' },
  { id: 'campus_hifz', name: 'Hifz Campus', code: 'HC-04', location: 'Al-Noor Annex', color: 'amber' },
  { id: 'campus_online', name: 'Online Academy', code: 'OA-05', location: 'Digital Learning Hub', color: 'teal' },
];

export const STARTER_TOPICS: Array<Omit<Topic, 'ownerId'>> = [
  { id: 'topic_admissions', name: 'Admissions & Enrollment', category: 'Admissions', color: 'emerald' },
  { id: 'topic_quran', name: 'Quran & Tajweed', category: 'Academic', color: 'teal' },
  { id: 'topic_achievements', name: 'Student Achievements', category: 'Community', color: 'amber' },
  { id: 'topic_friday', name: 'Friday Reminder', category: 'Spiritual', color: 'sky' },
  { id: 'topic_faculty', name: 'Faculty Spotlight', category: 'People', color: 'violet' },
  { id: 'topic_events', name: 'Campus Events', category: 'Activities', color: 'rose' },
  { id: 'topic_parents', name: 'Parent Workshop', category: 'Outreach', color: 'sky' },
  { id: 'topic_exams', name: 'Term Assessments', category: 'Academic', color: 'amber' },
];

export function buildStarterSchedulePosts(
  ownerId: string,
  campuses: Campus[],
  topics: Topic[]
): Array<{
  ownerId: string;
  topicId: string;
  campusId: string;
  postType: PostType;
  plannedDate: string;
  status: PostStatus;
  captionNotes: string;
  actualPostingDate: string;
  pointsAwarded: number;
  onTimeBonusAwarded: boolean;
  completedAtIso: string;
}> {
  const today = parseISODate(getTodayISO());
  const addDays = (delta: number) =>
    formatDateKey(new Date(today.getFullYear(), today.getMonth(), today.getDate() + delta));

  const c = (idx: number) => campuses[idx % campuses.length]?.id ?? campuses[0]?.id ?? '';
  const t = (idx: number) => topics[idx % topics.length]?.id ?? topics[0]?.id ?? '';

  if (!c(0) || !t(0)) return [];

  return [
    {
      ownerId,
      topicId: t(0),
      campusId: c(0),
      postType: PostType.Reel,
      plannedDate: addDays(0),
      status: PostStatus.Planned,
      captionNotes: 'Campus walkthrough highlight reel for upcoming admissions intake.',
      actualPostingDate: '',
      pointsAwarded: 0,
      onTimeBonusAwarded: false,
      completedAtIso: '',
    },
    {
      ownerId,
      topicId: t(1),
      campusId: c(3),
      postType: PostType.Carousel,
      plannedDate: addDays(1),
      status: PostStatus.Planned,
      captionNotes: 'Tajweed reflection slides featuring morning Hifz circle milestones.',
      actualPostingDate: '',
      pointsAwarded: 0,
      onTimeBonusAwarded: false,
      completedAtIso: '',
    },
    {
      ownerId,
      topicId: t(3),
      campusId: c(4),
      postType: PostType.StaticGraphic,
      plannedDate: addDays(2),
      status: PostStatus.Planned,
      captionNotes: 'Weekly Jumuah reflection artwork with academy schedule.',
      actualPostingDate: '',
      pointsAwarded: 0,
      onTimeBonusAwarded: false,
      completedAtIso: '',
    },
    {
      ownerId,
      topicId: t(2),
      campusId: c(1),
      postType: PostType.PhotoPost,
      plannedDate: addDays(4),
      status: PostStatus.Planned,
      captionNotes: 'Student debate and academic merit certificate showcase.',
      actualPostingDate: '',
      pointsAwarded: 0,
      onTimeBonusAwarded: false,
      completedAtIso: '',
    },
  ];
}

export const ITEM_COLORS: ItemColor[] = ['emerald', 'sky', 'violet', 'amber', 'rose', 'teal'];
