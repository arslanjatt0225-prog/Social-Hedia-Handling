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

export interface Campus {
  id: string;
  name: string;
  code: string;
  location: string;
}

export interface Topic {
  id: string;
  name: string;
  category: string;
}

export interface ContentPost {
  id: string;
  topicId: string;
  campusId: string;
  postType: PostType;
  plannedDate: string; // YYYY-MM-DD
  status: PostStatus;
  captionNotes: string;
  actualPostingDate: string; // YYYY-MM-DD or ''
  createdAt: string;
  updatedAt: string;
}

export interface PlannerFilters {
  search: string;
  campusId: string; // 'all' or campus.id
  topicId: string; // 'all' or topic.id
  status: string; // 'all' or PostStatus
  dateFilter: string; // '' or YYYY-MM-DD
}

export type ActiveSection = 'dashboard' | 'planner' | 'taxonomy';
