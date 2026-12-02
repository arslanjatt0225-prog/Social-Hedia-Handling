import { AlertTriangle, CheckCircle2, ChevronDown, Clock } from 'lucide-react';
import { usePlanner } from '../context/PlannerContext';
import { PostStatus } from '../types/planner';
import { STATUS_STYLES } from '../utils/statusStyles';

function StatusIcon({ status, className = 'w-3.5 h-3.5' }: { status: PostStatus; className?: string }) {
  switch (status) {
    case PostStatus.PostDone:
      return <CheckCircle2 className={className} aria-hidden="true" />;
    case PostStatus.NotProper:
      return <AlertTriangle className={className} aria-hidden="true" />;
    case PostStatus.Planned:
    default:
      return <Clock className={className} aria-hidden="true" />;
  }
}

export function StatusIndicator({ status }: { status: PostStatus }) {
  const { settings } = usePlanner();
  const style = STATUS_STYLES[status];
  const label =
    status === PostStatus.Planned
      ? settings.statusLabels.Planned
      : status === PostStatus.PostDone
      ? settings.statusLabels.PostDone
      : settings.statusLabels.NotProper;

  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md border text-xs font-semibold whitespace-nowrap ${style.surfaceClass} ${style.borderClass} ${style.textClass}`}
    >
      <StatusIcon status={status} className="w-3.5 h-3.5 shrink-0" />
      <span>{label}</span>
    </span>
  );
}

interface StatusDropdownProps {
  value: PostStatus;
  onChange: (nextStatus: PostStatus) => void;
  ariaLabel?: string;
  compact?: boolean;
}

export function StatusDropdown({
  value,
  onChange,
  ariaLabel = 'Change post status',
  compact = false,
}: StatusDropdownProps) {
  const { settings } = usePlanner();
  const style = STATUS_STYLES[value];

  return (
    <div className="relative inline-flex items-center">
      <span
        className={`pointer-events-none absolute left-2.5 flex items-center ${style.textClass}`}
        aria-hidden="true"
      >
        <StatusIcon status={value} className="w-3.5 h-3.5" />
      </span>
      <select
        value={value}
        aria-label={ariaLabel}
        onChange={(e) => onChange(e.target.value as PostStatus)}
        className={`appearance-none rounded-lg border font-semibold transition-colors cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-700 ${
          compact ? 'pl-8 pr-7 py-1.5 text-xs min-h-[36px]' : 'pl-8 pr-8 py-2 text-xs sm:text-sm min-h-[40px]'
        } ${style.surfaceClass} ${style.borderClass} ${style.textClass}`}
      >
        <option value={PostStatus.Planned} className="bg-white text-slate-900">
          {settings.statusLabels.Planned}
        </option>
        <option value={PostStatus.PostDone} className="bg-white text-slate-900">
          {settings.statusLabels.PostDone}
        </option>
        <option value={PostStatus.NotProper} className="bg-white text-slate-900">
          {settings.statusLabels.NotProper}
        </option>
      </select>
      <ChevronDown
        className={`pointer-events-none absolute right-2 w-3.5 h-3.5 ${style.textClass}`}
        aria-hidden="true"
      />
    </div>
  );
}
