import {
  Award,
  BellRing,
  CalendarDays,
  LayoutDashboard,
  Plus,
  Settings,
} from 'lucide-react';
import { usePlanner } from '../context/PlannerContext';
import { ActiveSection } from '../types/planner';
import { getTodayISO } from '../utils/dateUtils';
import { needsReminderStatus } from '../utils/statusStyles';
import { THEME_PALETTES } from '../utils/themePalettes';

interface MobileBottomNavProps {
  activeSection: ActiveSection;
  onSelectSection: (section: ActiveSection) => void;
  onAddNewPost: () => void;
}

export function MobileBottomNav({
  activeSection,
  onSelectSection,
  onAddNewPost,
}: MobileBottomNavProps) {
  const { settings, posts, canEditPosts, canManageSettings } = usePlanner();
  const palette = THEME_PALETTES[settings.themePalette] ?? THEME_PALETTES.emerald;

  const todayISO = getTodayISO();
  const todayAttentionCount = posts.filter(
    (p) => p.plannedDate === todayISO && needsReminderStatus(p.postStatus)
  ).length;

  const fourthTab: ActiveSection = canManageSettings ? 'settings' : 'rewards';
  const FourthIcon = canManageSettings ? Settings : Award;
  const fourthLabel = canManageSettings ? 'Settings' : 'Rewards';

  const renderTab = (
    id: ActiveSection,
    label: string,
    Icon: typeof LayoutDashboard,
    badge?: number
  ) => {
    const isActive = activeSection === id;
    return (
      <button
        type="button"
        onClick={() => onSelectSection(id)}
        aria-current={isActive ? 'page' : undefined}
        className={`relative flex flex-col items-center justify-center gap-0.5 py-1 px-1 rounded-xl transition-transform active:scale-95 min-h-[52px] ${
          isActive ? palette.accentText : 'text-slate-500 hover:text-slate-800'
        }`}
      >
        <div
          className={`relative flex items-center justify-center px-3.5 py-1 rounded-full transition-colors ${
            isActive ? palette.accentSoftBg : 'bg-transparent'
          }`}
        >
          <Icon className="w-[20px] h-[20px]" strokeWidth={isActive ? 2.3 : 1.9} aria-hidden="true" />
          {badge !== undefined && badge > 0 && (
            <span className="absolute -top-0.5 right-1.5 min-w-[16px] h-4 px-1 rounded-full bg-rose-600 text-white text-[10px] font-mono font-bold flex items-center justify-center ring-2 ring-white">
              {badge}
            </span>
          )}
        </div>
        <span className={`text-[11px] leading-tight tracking-tight ${isActive ? 'font-bold' : 'font-medium'}`}>
          {label}
        </span>
      </button>
    );
  };

  return (
    <nav
      aria-label="Mobile bottom navigation"
      className="lg:hidden fixed bottom-0 inset-x-0 z-30 bg-white/95 backdrop-blur-md border-t border-slate-200/90 shadow-[0_-4px_24px_rgba(15,23,42,0.07)] pb-safe"
    >
      <div className="grid grid-cols-5 items-center px-1.5 py-1 max-w-lg mx-auto">
        {renderTab('dashboard', 'Home', LayoutDashboard)}
        {renderTab('planner', 'Schedule', CalendarDays)}

        <div className="flex items-center justify-center">
          {canEditPosts ? (
            <button
              type="button"
              onClick={onAddNewPost}
              aria-label="Schedule new post and story"
              className={`inline-flex items-center justify-center w-12 h-11 rounded-2xl shadow-md transition-transform active:scale-95 ${palette.primaryBtn}`}
            >
              <Plus className="w-5 h-5" strokeWidth={2.5} aria-hidden="true" />
            </button>
          ) : (
            renderTab('rewards', 'Rewards', Award)
          )}
        </div>

        {renderTab(
          'reminders',
          'Alerts',
          BellRing,
          settings.reminderSettings.enabled ? todayAttentionCount : undefined
        )}
        {renderTab(fourthTab, fourthLabel, FourthIcon)}
      </div>
    </nav>
  );
}
