export const WorkflowStatus = Object.freeze({
  Idea: 'Idea',
  InProcess: 'In Process',
  Ready: 'Ready',
  Scheduled: 'Scheduled',
  Published: 'Published',
  NotReady: 'Not Ready',
  Rescheduled: 'Rescheduled',
});

export const WORKFLOW_STATUS_ORDER = [
  WorkflowStatus.Idea,
  WorkflowStatus.InProcess,
  WorkflowStatus.Ready,
  WorkflowStatus.Scheduled,
  WorkflowStatus.Published,
  WorkflowStatus.NotReady,
  WorkflowStatus.Rescheduled,
];

export const PostType = Object.freeze({
  Reel: 'Reel / Short Video',
  Carousel: 'Carousel',
  StaticGraphic: 'Static Graphic',
  PhotoPost: 'Photo Post',
  Announcement: 'Announcement',
  Story: 'Story',
});
