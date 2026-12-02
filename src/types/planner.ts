export enum WorkflowStatus {
  Idea = 'Idea',
  InProcess = 'In Process',
  Ready = 'Ready',
  Scheduled = 'Scheduled',
  Published = 'Published',
  NotReady = 'Not Ready',
  Rescheduled = 'Rescheduled',
}

export const WORKFLOW_STATUS_ORDER: WorkflowStatus[] = [
  WorkflowStatus.Idea,
  WorkflowStatus.InProcess,
  WorkflowStatus.Ready,
  WorkflowStatus.Scheduled,
  WorkflowStatus.Published,
  WorkflowStatus.NotReady,
  WorkflowStatus.Rescheduled,
];

export enum PostType {
  Reel = 'Reel / Short Video',
  Carousel = 'Carousel',
  StaticGraphic = 'Static Graphic',
  PhotoPost = 'Photo Post',
  Announcement = 'Announcement',
  Story = 'Story',
}

export type CreativeMediaType = 'image' | 'video' | '';

export type UserRole = 'admin' | 'user';
export type ApprovalStatus = 'pending' | 'approved' | 'rejected' | 'disabled';

export interface UserPermissions {
  canCreateEditPosts: boolean;
  canDeletePosts: boolean;
  canManageSettings: boolean;
}

export interface UserAccount {
  uid: string;
  displayName: string;
  email: string;
  role: UserRole;
  approvalStatus: ApprovalStatus;
  requestMessage: string;
  permissions: UserPermissions;
  reviewedBy: string;
  reviewedAtIso: string;
  createdAtIso: string;
}

export type ThemePalette = 'emerald' | 'sapphire' | 'violet' | 'amber' | 'rose';
export type SurfaceStyle = 'vibrant' | 'classic';
export type LogoShape = 'circle' | 'square';
export type ItemColor = 'emerald' | 'sky' | 'violet' | 'amber' | 'rose' | 'teal';

export interface RewardConfig {
  pointsPerCompletion: number;
  onTimeBonus: number;
  streakBonusThreshold: number;
  dailyTarget: number;
  weeklyTarget: number;
}

export interface ReminderSettings {
  enabled: boolean;
  intervalHours: number; // e.g. 2
  quietHoursStart: string; // HH:mm e.g. '22:00'
  quietHoursEnd: string; // HH:mm e.g. '07:00'
  browserNotifications: boolean;
}

export interface WorkspaceSettings {
  workspaceId: string;
  academyName: string;
  tagline: string;
  logoUrl: string;
  logoStoragePath: string;
  logo192Url: string;
  logo512Url: string;
  logoMaskable512Url: string;
  logo192StoragePath: string;
  logo512StoragePath: string;
  logoMaskable512StoragePath: string;
  logoVersion: number;
  logoShape: LogoShape;
  themePalette: ThemePalette;
  surfaceStyle: SurfaceStyle;
  rewardConfig: RewardConfig;
  reminderSettings: ReminderSettings;
  seededDefaults: boolean;
}

export interface Campus {
  id: string;
  workspaceId: string;
  name: string;
  code: string;
  location: string;
  color: ItemColor;
}

export interface Topic {
  id: string;
  workspaceId: string;
  name: string;
  category: string;
  color: ItemColor;
}

export interface ContentPost {
  id: string;
  workspaceId: string;
  createdBy: string;
  topicId: string;
  title: string;
  campusId: string;
  postType: PostType;
  plannedDate: string; // YYYY-MM-DD
  plannedTime: string; // HH:mm
  postStatus: WorkflowStatus;
  captionNotes: string;
  actualPostingDate: string; // YYYY-MM-DD or ''
  postCreativeUrl: string;
  postCreativeStoragePath: string;
  postCreativeName: string;
  postCreativeType: CreativeMediaType;
  // Separate related Story fields
  storyTitle: string;
  storyStatus: WorkflowStatus;
  storyPlannedDate: string; // YYYY-MM-DD
  storyPlannedTime: string; // HH:mm
  storyCaptionNotes: string;
  storyCreativeUrl: string;
  storyCreativeStoragePath: string;
  storyCreativeName: string;
  storyCreativeType: CreativeMediaType;
  // Rewards & rescheduling
  rescheduleCount: number;
  pointsAwarded: number;
  onTimeBonusAwarded: boolean;
  completedAtIso: string;
}

export interface ReminderLog {
  id: string;
  workspaceId: string;
  postId: string;
  postTitle: string;
  campusId: string;
  plannedDate: string;
  plannedTime: string;
  slotKey: string;
  sentAtIso: string;
  channel: 'browser+in-app' | 'in-app';
  postStatusAtSend: WorkflowStatus;
  storyStatusAtSend: WorkflowStatus;
  storyIncluded: boolean;
  message: string;
}

export interface PlannerFilters {
  search: string;
  campusId: string;
  topicId: string;
  postStatus: string;
  storyStatus: string;
  dateFilter: string;
  onlyMissingStory: boolean;
}

export type ActiveSection =
  | 'dashboard'
  | 'planner'
  | 'reminders'
  | 'approvals'
  | 'settings'
  | 'rewards';

export type SettingsTab = 'branding' | 'reminders' | 'taxonomy' | 'theme';

export interface PublicBrandingCache {
  academyName: string;
  tagline: string;
  logoUrl: string;
  logo192Url: string;
  logo512Url: string;
  logoMaskable512Url: string;
  logoVersion: number;
  logoShape: LogoShape;
  themePalette: ThemePalette;
}
