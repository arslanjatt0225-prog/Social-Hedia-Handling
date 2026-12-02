export enum PostStatus {
  Planned = 'Planned',
  PostDone = 'Post Done',
  NotProper = 'Not Proper',
}

export enum PostType {
  Reel = 'Reel / Short Video',
  Carousel = 'Carousel',
  StaticGraphic = 'Static Graphic',
  Story = 'Story',
  PhotoPost = 'Photo Post',
  Announcement = 'Announcement',
}

export enum DailyTrackingStatus {
  Posted = 'Posted',
  NotPosted = 'Not Posted',
  NotRequired = 'Post Not Required',
}

export type MissReasonOption =
  | ''
  | 'Content not ready'
  | 'Approval pending'
  | 'Technical issue'
  | 'Missed schedule'
  | 'Other';

export const MISS_REASON_OPTIONS: Array<Exclude<MissReasonOption, ''>> = [
  'Content not ready',
  'Approval pending',
  'Technical issue',
  'Missed schedule',
  'Other',
];

export type ThemePalette = 'emerald' | 'sapphire' | 'violet' | 'amber' | 'rose';
export type SurfaceStyle = 'vibrant' | 'classic';
export type LogoShape = 'circle' | 'square';
export type ItemColor = 'emerald' | 'sky' | 'violet' | 'amber' | 'rose' | 'teal';

export interface StatusLabels {
  Planned: string;
  PostDone: string;
  NotProper: string;
}

export interface RewardConfig {
  pointsPerCompletion: number;
  onTimeBonus: number;
  streakBonusThreshold: number;
  dailyTarget: number;
  weeklyTarget: number;
}

export interface WorkspaceSettings {
  ownerId: string;
  academyName: string;
  tagline: string;
  logoUrl: string;
  logoStoragePath: string;
  logoShape: LogoShape;
  themePalette: ThemePalette;
  surfaceStyle: SurfaceStyle;
  statusLabels: StatusLabels;
  rewardConfig: RewardConfig;
  seededDefaults: boolean;
}

export interface Campus {
  id: string;
  ownerId: string;
  name: string;
  code: string;
  location: string;
  color: ItemColor;
}

export interface Topic {
  id: string;
  ownerId: string;
  name: string;
  category: string;
  color: ItemColor;
}

export interface ContentPost {
  id: string;
  ownerId: string;
  topicId: string;
  campusId: string;
  postType: PostType;
  plannedDate: string; // YYYY-MM-DD
  status: PostStatus;
  captionNotes: string;
  actualPostingDate: string; // YYYY-MM-DD or ''
  attachmentUrl: string;
  attachmentStoragePath: string;
  attachmentName: string;
  pointsAwarded: number;
  onTimeBonusAwarded: boolean;
  completedAtIso: string;
}

export interface DailyTrackingRecord {
  id: string;
  ownerId: string;
  date: string; // YYYY-MM-DD
  postId: string; // optional link to ContentPost or ''
  plannedPostTitle: string;
  campusId: string; // optional or ''
  trackingStatus: DailyTrackingStatus;
  plannedTime: string; // HH:mm or ''
  actualTime: string; // HH:mm or ''
  reason: MissReasonOption;
  customReason: string;
  notes: string;
}

export interface PlannerFilters {
  search: string;
  campusId: string;
  topicId: string;
  status: string;
  dateFilter: string;
}

export type ActiveSection = 'dashboard' | 'planner' | 'daily-tracking' | 'rewards' | 'settings';

export type SettingsTab = 'branding' | 'theme' | 'taxonomy' | 'rewards';

export interface PublicBrandingCache {
  academyName: string;
  tagline: string;
  logoUrl: string;
  logoShape: LogoShape;
  themePalette: ThemePalette;
}
