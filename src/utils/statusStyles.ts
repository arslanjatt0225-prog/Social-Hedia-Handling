import { WorkflowStatus } from '../types/planner';

export interface StatusStyleConfig {
  label: string;
  shortLabel: string;
  textClass: string;
  surfaceClass: string;
  borderClass: string;
  dotColorClass: string;
  barHex: string;
}

export const WORKFLOW_STATUS_STYLES: Record<WorkflowStatus, StatusStyleConfig> = {
  [WorkflowStatus.Idea]: {
    label: 'Idea',
    shortLabel: 'Idea',
    textClass: 'text-slate-700',
    surfaceClass: 'bg-slate-100/90',
    borderClass: 'border-slate-200',
    dotColorClass: 'bg-slate-500',
    barHex: '#64748B',
  },
  [WorkflowStatus.InProcess]: {
    label: 'In Process',
    shortLabel: 'Process',
    textClass: 'text-amber-800',
    surfaceClass: 'bg-amber-50/90',
    borderClass: 'border-amber-200',
    dotColorClass: 'bg-amber-500',
    barHex: '#D97706',
  },
  [WorkflowStatus.Ready]: {
    label: 'Ready',
    shortLabel: 'Ready',
    textClass: 'text-teal-800',
    surfaceClass: 'bg-teal-50/90',
    borderClass: 'border-teal-200',
    dotColorClass: 'bg-teal-600',
    barHex: '#0D9488',
  },
  [WorkflowStatus.Scheduled]: {
    label: 'Scheduled',
    shortLabel: 'Scheduled',
    textClass: 'text-sky-800',
    surfaceClass: 'bg-sky-50/90',
    borderClass: 'border-sky-200',
    dotColorClass: 'bg-sky-600',
    barHex: '#0284C7',
  },
  [WorkflowStatus.Published]: {
    label: 'Published',
    shortLabel: 'Published',
    textClass: 'text-emerald-800',
    surfaceClass: 'bg-emerald-50/90',
    borderClass: 'border-emerald-200',
    dotColorClass: 'bg-emerald-600',
    barHex: '#059669',
  },
  [WorkflowStatus.NotReady]: {
    label: 'Not Ready',
    shortLabel: 'Not Ready',
    textClass: 'text-rose-800',
    surfaceClass: 'bg-rose-50/90',
    borderClass: 'border-rose-200',
    dotColorClass: 'bg-rose-600',
    barHex: '#E11D48',
  },
  [WorkflowStatus.Rescheduled]: {
    label: 'Rescheduled',
    shortLabel: 'Resched.',
    textClass: 'text-violet-800',
    surfaceClass: 'bg-violet-50/90',
    borderClass: 'border-violet-200',
    dotColorClass: 'bg-violet-600',
    barHex: '#7C3AED',
  },
};

export function isReadyOrCompleted(status: WorkflowStatus): boolean {
  return (
    status === WorkflowStatus.Ready ||
    status === WorkflowStatus.Scheduled ||
    status === WorkflowStatus.Published
  );
}

export function isPublishedStatus(status: WorkflowStatus): boolean {
  return status === WorkflowStatus.Published;
}

export function needsReminderStatus(status: WorkflowStatus): boolean {
  return !isReadyOrCompleted(status);
}

export function mapLegacyWorkflowStatus(raw: unknown): WorkflowStatus {
  if (typeof raw !== 'string') return WorkflowStatus.Idea;
  switch (raw) {
    case WorkflowStatus.Idea:
    case WorkflowStatus.InProcess:
    case WorkflowStatus.Ready:
    case WorkflowStatus.Scheduled:
    case WorkflowStatus.Published:
    case WorkflowStatus.NotReady:
    case WorkflowStatus.Rescheduled:
      return raw;
    case 'Planned':
      return WorkflowStatus.Scheduled;
    case 'Post Done':
      return WorkflowStatus.Published;
    case 'Not Proper':
      return WorkflowStatus.NotReady;
    default:
      return WorkflowStatus.Idea;
  }
}
