import {
  AlertTriangle,
  CalendarClock,
  CheckCircle2,
  ChevronDown,
  Clock,
  Lightbulb,
  RefreshCw,
  Sparkles,
} from 'lucide-react';
import { WORKFLOW_STATUS_ORDER, WorkflowStatus } from '../types/planner';
import { WORKFLOW_STATUS_STYLES } from '../utils/statusStyles';

function StatusIcon({
  status,
  className = 'w-3.5 h-3.5',
}: {
  status: WorkflowStatus;
  className?: string;
}) {
  switch (status) {
    case WorkflowStatus.Published:
      return <CheckCircle2 className={className} aria-hidden="true" />;
    case WorkflowStatus.Ready:
      return <Sparkles className={className} aria-hidden="true" />;
    case WorkflowStatus.Scheduled:
      return <CalendarClock className={className} aria-hidden="true" />;
    case WorkflowStatus.InProcess:
      return <Clock className={className} aria-hidden="true" />;
    case WorkflowStatus.NotReady:
      return <AlertTriangle className={className} aria-hidden="true" />;
    case WorkflowStatus.Rescheduled:
      return <RefreshCw className={className} aria-hidden="true" />;
    case WorkflowStatus.Idea:
    default:
      return <Lightbulb className={className} aria-hidden="true" />;
  }
}

export function StatusBadge({
  status,
  prefix,
  compact = false,
}: {
  status: WorkflowStatus;
  prefix?: string;
  compact?: boolean;
}) {
  const style = WORKFLOW_STATUS_STYLES[status] ?? WORKFLOW_STATUS_STYLES[WorkflowStatus.Idea];
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-md border font-semibold whitespace-nowrap ${
        compact ? 'px-1.5 py-0.5 text-[11px]' : 'px-2 py-0.5 text-xs'
      } ${style.surfaceClass} ${style.borderClass} ${style.textClass}`}
    >
      <StatusIcon status={status} className="w-3 h-3 shrink-0" />
      <span>
        {prefix ? `${prefix}: ` : ''}
        {style.label}
      </span>
    </span>
  );
}

interface StatusDropdownProps {
  value: WorkflowStatus;
  onChange: (nextStatus: WorkflowStatus) => void;
  ariaLabel?: string;
  compact?: boolean;
  disabled?: boolean;
}

export function StatusDropdown({
  value,
  onChange,
  ariaLabel = 'Change workflow status',
  compact = false,
  disabled = false,
}: StatusDropdownProps) {
  const style = WORKFLOW_STATUS_STYLES[value] ?? WORKFLOW_STATUS_STYLES[WorkflowStatus.Idea];

  if (disabled) {
    return <StatusBadge status={value} compact={compact} />;
  }

  return (
    <div className="relative inline-flex items-center max-w-full min-w-0">
      <span
        className={`pointer-events-none absolute left-2.5 sm:left-2 flex items-center ${style.textClass}`}
        aria-hidden="true"
      >
        <StatusIcon status={value} className="w-3.5 h-3.5" />
      </span>
      <select
        value={value}
        aria-label={ariaLabel}
        onChange={(e) => onChange(e.target.value as WorkflowStatus)}
        className={`w-full max-w-full truncate appearance-none rounded-xl sm:rounded-lg border font-semibold transition-colors cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-700 ${
          compact
            ? 'pl-7 pr-6 py-1 text-[11px] min-h-[38px] sm:min-h-[32px]'
            : 'pl-8 pr-7 py-1.5 text-xs min-h-[42px] sm:min-h-[36px]'
        } ${style.surfaceClass} ${style.borderClass} ${style.textClass}`}
      >
        {WORKFLOW_STATUS_ORDER.map((st) => (
          <option key={st} value={st} className="bg-white text-slate-900">
            {WORKFLOW_STATUS_STYLES[st].label}
          </option>
        ))}
      </select>
      <ChevronDown
        className={`pointer-events-none absolute right-2 sm:right-1.5 w-3.5 h-3.5 ${style.textClass}`}
        aria-hidden="true"
      />
    </div>
  );
}
