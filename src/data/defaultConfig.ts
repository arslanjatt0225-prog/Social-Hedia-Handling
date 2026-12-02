import {
  Campus,
  CreativeMediaType,
  ItemColor,
  PostType,
  PublicBrandingCache,
  ReminderSettings,
  RewardConfig,
  Topic,
  WorkflowStatus,
  WorkspaceSettings,
} from '../types/planner';
import { WORKSPACE_ID } from '../utils/authConfig';
import { formatDateKey, getTodayISO, parseISODate } from '../utils/dateUtils';

export const PUBLIC_BRANDING_STORAGE_KEY = 'almiftah_public_branding_v2';

export const DEFAULT_REWARD_CONFIG: RewardConfig = {
  pointsPerCompletion: 20,
  onTimeBonus: 10,
  streakBonusThreshold: 3,
  dailyTarget: 2,
  weeklyTarget: 7,
};

export const DEFAULT_REMINDER_SETTINGS: ReminderSettings = {
  enabled: true,
  intervalHours: 2,
  quietHoursStart: '22:00',
  quietHoursEnd: '07:00',
  browserNotifications: true,
};

export function createDefaultSettings(workspaceId: string = WORKSPACE_ID): WorkspaceSettings {
  return {
    workspaceId,
    academyName: 'Al Miftah Academy',
    tagline: 'Social Media Content Planner',
    logoUrl: '',
    logoStoragePath: '',
    logo192Url: '',
    logo512Url: '',
    logoMaskable512Url: '',
    logo192StoragePath: '',
    logo512StoragePath: '',
    logoMaskable512StoragePath: '',
    logoVersion: 1,
    logoShape: 'circle',
    themePalette: 'emerald',
    surfaceStyle: 'vibrant',
    rewardConfig: { ...DEFAULT_REWARD_CONFIG },
    reminderSettings: { ...DEFAULT_REMINDER_SETTINGS },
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
        logo192Url: parsed.logo192Url || '',
        logo512Url: parsed.logo512Url || '',
        logoMaskable512Url: parsed.logoMaskable512Url || '',
        logoVersion: Number(parsed.logoVersion) || 1,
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
    logo192Url: '',
    logo512Url: '',
    logoMaskable512Url: '',
    logoVersion: 1,
    logoShape: 'circle',
    themePalette: 'emerald',
  };
}

export function savePublicBrandingCache(settings: Pick<
  WorkspaceSettings,
  | 'academyName'
  | 'tagline'
  | 'logoUrl'
  | 'logo192Url'
  | 'logo512Url'
  | 'logoMaskable512Url'
  | 'logoVersion'
  | 'logoShape'
  | 'themePalette'
>): void {
  try {
    const cache: PublicBrandingCache = {
      academyName: settings.academyName,
      tagline: settings.tagline,
      logoUrl: settings.logoUrl,
      logo192Url: settings.logo192Url,
      logo512Url: settings.logo512Url,
      logoMaskable512Url: settings.logoMaskable512Url,
      logoVersion: settings.logoVersion || 1,
      logoShape: settings.logoShape,
      themePalette: settings.themePalette,
    };
    localStorage.setItem(PUBLIC_BRANDING_STORAGE_KEY, JSON.stringify(cache));
  } catch {
    // Ignore storage errors
  }
}

export const STARTER_CAMPUSES: Array<Omit<Campus, 'workspaceId'>> = [
  { id: 'campus_main', name: 'Main Campus', code: 'MC-01', location: 'Central Avenue Wing', color: 'emerald' },
  { id: 'campus_boys', name: 'Boys Wing', code: 'BW-02', location: 'North Academic Block', color: 'sky' },
  { id: 'campus_girls', name: 'Girls Wing', code: 'GW-03', location: 'South Courtyard Block', color: 'violet' },
  { id: 'campus_hifz', name: 'Hifz Campus', code: 'HC-04', location: 'Al-Noor Annex', color: 'amber' },
  { id: 'campus_online', name: 'Online Academy', code: 'OA-05', location: 'Digital Learning Hub', color: 'teal' },
];

export const STARTER_TOPICS: Array<Omit<Topic, 'workspaceId'>> = [
  { id: 'topic_admissions', name: 'Admissions & Enrollment', category: 'Admissions', color: 'emerald' },
  { id: 'topic_quran', name: 'Quran & Tajweed', category: 'Academic', color: 'teal' },
  { id: 'topic_achievements', name: 'Student Achievements', category: 'Community', color: 'amber' },
  { id: 'topic_friday', name: 'Friday Reminder', category: 'Spiritual', color: 'sky' },
  { id: 'topic_faculty', name: 'Faculty Spotlight', category: 'People', color: 'violet' },
  { id: 'topic_events', name: 'Campus Events', category: 'Activities', color: 'rose' },
  { id: 'topic_parents', name: 'Parent Workshop', category: 'Outreach', color: 'sky' },
  { id: 'topic_exams', name: 'Term Assessments', category: 'Academic', color: 'amber' },
];

export interface StarterPostSeed {
  workspaceId: string;
  createdBy: string;
  topicId: string;
  title: string;
  campusId: string;
  postType: PostType;
  plannedDate: string;
  plannedTime: string;
  postStatus: WorkflowStatus;
  captionNotes: string;
  actualPostingDate: string;
  postCreativeUrl: string;
  postCreativeStoragePath: string;
  postCreativeName: string;
  postCreativeType: CreativeMediaType;
  storyTitle: string;
  storyStatus: WorkflowStatus;
  storyPlannedDate: string;
  storyPlannedTime: string;
  storyCaptionNotes: string;
  storyCreativeUrl: string;
  storyCreativeStoragePath: string;
  storyCreativeName: string;
  storyCreativeType: CreativeMediaType;
  rescheduleCount: number;
  pointsAwarded: number;
  onTimeBonusAwarded: boolean;
  completedAtIso: string;
}

export function buildStarterSchedulePosts(
  createdBy: string,
  campuses: Campus[],
  topics: Topic[],
  workspaceId: string = WORKSPACE_ID
): StarterPostSeed[] {
  const today = parseISODate(getTodayISO());
  const addDays = (delta: number) =>
    formatDateKey(new Date(today.getFullYear(), today.getMonth(), today.getDate() + delta));

  const c = (idx: number) => campuses[idx % campuses.length]?.id ?? campuses[0]?.id ?? '';
  const t = (idx: number) => topics[idx % topics.length]?.id ?? topics[0]?.id ?? '';

  if (!c(0) || !t(0)) return [];

  const todayISO = addDays(0);

  return [
    {
      workspaceId,
      createdBy,
      topicId: t(0),
      title: 'Spring Intake Campus Tour Reel',
      campusId: c(0),
      postType: PostType.Reel,
      plannedDate: todayISO,
      plannedTime: '14:00',
      postStatus: WorkflowStatus.InProcess,
      captionNotes: 'Walkthrough reel highlighting classrooms, library, and admissions desk hours.',
      actualPostingDate: '',
      postCreativeUrl: '',
      postCreativeStoragePath: '',
      postCreativeName: '',
      postCreativeType: '',
      storyTitle: 'Admissions Q&A Countdown Story',
      storyStatus: WorkflowStatus.NotReady,
      storyPlannedDate: todayISO,
      storyPlannedTime: '15:00',
      storyCaptionNotes: 'Quick vertical clip with admissions link sticker.',
      storyCreativeUrl: '',
      storyCreativeStoragePath: '',
      storyCreativeName: '',
      storyCreativeType: '',
      rescheduleCount: 0,
      pointsAwarded: 0,
      onTimeBonusAwarded: false,
      completedAtIso: '',
    },
    {
      workspaceId,
      createdBy,
      topicId: t(1),
      title: 'Morning Hifz & Tajweed Circle Highlights',
      campusId: c(3),
      postType: PostType.Carousel,
      plannedDate: addDays(1),
      plannedTime: '11:00',
      postStatus: WorkflowStatus.Ready,
      captionNotes: '4-slide carousel sharing weekly memorization milestones.',
      actualPostingDate: '',
      postCreativeUrl: '',
      postCreativeStoragePath: '',
      postCreativeName: '',
      postCreativeType: '',
      storyTitle: 'Hifz Student Recitation Snippet',
      storyStatus: WorkflowStatus.Ready,
      storyPlannedDate: addDays(1),
      storyPlannedTime: '12:00',
      storyCaptionNotes: '15-second recitation preview for Stories.',
      storyCreativeUrl: '',
      storyCreativeStoragePath: '',
      storyCreativeName: '',
      storyCreativeType: '',
      rescheduleCount: 0,
      pointsAwarded: 0,
      onTimeBonusAwarded: false,
      completedAtIso: '',
    },
    {
      workspaceId,
      createdBy,
      topicId: t(3),
      title: 'Weekly Jumuah Reflection Graphic',
      campusId: c(4),
      postType: PostType.StaticGraphic,
      plannedDate: addDays(2),
      plannedTime: '09:30',
      postStatus: WorkflowStatus.Scheduled,
      captionNotes: 'Friday reminder card with academy prayer timings.',
      actualPostingDate: '',
      postCreativeUrl: '',
      postCreativeStoragePath: '',
      postCreativeName: '',
      postCreativeType: '',
      storyTitle: 'Jumuah Mubarak Story Card',
      storyStatus: WorkflowStatus.InProcess,
      storyPlannedDate: addDays(2),
      storyPlannedTime: '10:00',
      storyCaptionNotes: 'Matching 9:16 vertical reminder card.',
      storyCreativeUrl: '',
      storyCreativeStoragePath: '',
      storyCreativeName: '',
      storyCreativeType: '',
      rescheduleCount: 0,
      pointsAwarded: 0,
      onTimeBonusAwarded: false,
      completedAtIso: '',
    },
    {
      workspaceId,
      createdBy,
      topicId: t(2),
      title: 'Term Honor Roll & Certificate Ceremony',
      campusId: c(1),
      postType: PostType.PhotoPost,
      plannedDate: addDays(4),
      plannedTime: '16:00',
      postStatus: WorkflowStatus.Idea,
      captionNotes: 'Group photo carousel honoring top achievers across grades.',
      actualPostingDate: '',
      postCreativeUrl: '',
      postCreativeStoragePath: '',
      postCreativeName: '',
      postCreativeType: '',
      storyTitle: 'Behind-the-Scenes Award Clips',
      storyStatus: WorkflowStatus.Idea,
      storyPlannedDate: addDays(4),
      storyPlannedTime: '17:00',
      storyCaptionNotes: 'Short congratulatory Story frames.',
      storyCreativeUrl: '',
      storyCreativeStoragePath: '',
      storyCreativeName: '',
      storyCreativeType: '',
      rescheduleCount: 0,
      pointsAwarded: 0,
      onTimeBonusAwarded: false,
      completedAtIso: '',
    },
  ];
}

export const ITEM_COLORS: ItemColor[] = ['emerald', 'sky', 'violet', 'amber', 'rose', 'teal'];
