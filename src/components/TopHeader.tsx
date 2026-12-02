import { Award, BellRing, Menu, Plus } from 'lucide-react';
import { usePlanner } from '../context/PlannerContext';
import { ActiveSection } from '../types/planner';
import { getTodayISO } from '../utils/dateUtils';
import { needsReminderStatus } from '../utils/statusStyles';
import { THEME_PALETTES } from '../utils/themePalettes';
import { AcademyLogo } from './AcademyLogo';
import { PWAInstallButton } from './PWAInstallButton';

interface TopHeaderProps {
  activeSection: ActiveSection;
  onOpenMobileMenu: () => void;
  onAddNewPost: () => void;
  onOpenRewards: () => void;
  onOpenReminders: () => void;
}

const SECTION_TITLES: Record<ActiveSection, string> = {
  dashboard: 'Dashboard',
  planner: 'Monthly Schedule',
  reminders: '2-Hour Reminders',
  approvals: 'Team Access & Approvals',
  rewards: 'Rewards & Streaks',
  settings: 'Workspace Settings',
};

export function TopHeader({
  activeSection,
  onOpenMobileMenu,
  onAddNewPost,
  onOpenRewards,
  onOpenReminders,
}: TopHeaderProps) {
  const { settings, rewards, posts, canEditPosts } = usePlanner();
  const palette = THEME_PALETTES[settings.themePalette] ?? THEME_PALETTES.emerald;

  const todayISO = getTodayISO();
  const todayAttentionCount = posts.filter(
    (p) => p.plannedDate === todayISO && needsReminderStatus(p.postStatus)
  ).length;

  return (
    <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-sm border-b border-slate-200 px-3 sm:px-5 lg:px-7 h-14 flex items-center justify-between gap-3">
      <div className="flex items-center gap-2.5 min-w-0">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          aria-label="Open navigation menu"
          className="lg:hidden inline-flex items-center justify-center w-10 h-10 -ml-1.5 rounded-lg text-slate-600 hover:text-slate-900 hover:bg-slate-100 transition-colors shrink-0"
        >
          <Menu className="w-5 h-5" />
        </button>

        <div className="flex items-center gap-2 min-w-0">
          <AcademyLogo
            logoUrl={settings.logoUrl}
            logoVersion={settings.logoVersion}
            logoShape={settings.logoShape}
            academyName={settings.academyName}
            className="w-7 h-7"
          />
          <div className="flex items-center gap-1.5 text-sm min-w-0">
            <span className="hidden md:inline text-slate-500 font-medium whitespace-nowrap truncate max-w-[160px]">
              {settings.academyName}
            </span>
            <span className="hidden md:inline text-slate-300" aria-hidden="true">
              /
            </span>
            <h1 className="font-display text-sm sm:text-base font-semibold text-slate-900 truncate">
              {SECTION_TITLES[activeSection]}
            </h1>
          </div>
        </div>
      </div>

      <div className="flex items-center gap-2 shrink-0">
        <PWAInstallButton variant="compact" />

        <button
          type="button"
          onClick={onOpenReminders}
          title="View today's 2-hour reminders"
          aria-label="View reminders"
          className={`relative inline-flex items-center justify-center w-9 h-9 rounded-lg border transition-colors ${
            todayAttentionCount > 0 && settings.reminderSettings.enabled
              ? 'bg-amber-50 border-amber-200 text-amber-700 hover:bg-amber-100'
              : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
          }`}
        >
          <BellRing className="w-4 h-4" />
          {todayAttentionCount > 0 && (
            <span className="absolute -top-1 -right-1 min-w-[16px] h-4 px-1 rounded-full bg-rose-600 text-white text-[10px] font-mono font-bold flex items-center justify-center">
              {todayAttentionCount}
            </span>
          )}
        </button>

        <button
          type="button"
          onClick={onOpenRewards}
          title="View points & achievements"
          className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-amber-50 border border-amber-200 text-amber-800 hover:bg-amber-100 text-xs font-semibold font-mono tabular-nums transition-colors h-9 whitespace-nowrap"
        >
          <Award className="w-3.5 h-3.5 text-amber-600" aria-hidden="true" />
          <span>{rewards.totalPoints} pts</span>
        </button>

        {canEditPosts && (
          <button
            type="button"
            onClick={onAddNewPost}
            className={`inline-flex items-center gap-1.5 px-3 sm:px-3.5 py-1.5 text-xs sm:text-sm font-semibold rounded-lg transition-all h-9 whitespace-nowrap shrink-0 focus:outline-none focus-visible:ring-2 ${palette.primaryRing} focus-visible:ring-offset-2 ${palette.primaryBtn}`}
          >
            <Plus className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span className="hidden xs:inline">New Post</span>
            <span className="xs:hidden">Add</span>
          </button>
        )}
      </div>
    </header>
  );
}
