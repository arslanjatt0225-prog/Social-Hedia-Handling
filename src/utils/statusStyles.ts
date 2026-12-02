import { PostStatus } from '../types/planner';

export interface StatusStyleConfig {
  label: string;
  textClass: string;
  surfaceClass: string;
  borderClass: string;
  dotColorClass: string;
  barHex: string;
}

export const STATUS_STYLES: Record<PostStatus, StatusStyleConfig> = {
  [PostStatus.Planned]: {
    label: 'Planned',
    textClass: 'text-sky-700',
    surfaceClass: 'bg-sky-50/90',
    borderClass: 'border-sky-200',
    dotColorClass: 'bg-sky-600',
    barHex: '#0284C7',
  },
  [PostStatus.PostDone]: {
    label: 'Post Done',
    textClass: 'text-emerald-800',
    surfaceClass: 'bg-emerald-50/90',
    borderClass: 'border-emerald-200',
    dotColorClass: 'bg-emerald-700',
    barHex: '#0F766E',
  },
  [PostStatus.NotProper]: {
    label: 'Not Proper',
    textClass: 'text-rose-700',
    surfaceClass: 'bg-rose-50/90',
    borderClass: 'border-rose-200',
    dotColorClass: 'bg-rose-600',
    barHex: '#DC2626',
  },
};
