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
  planner: 'Schedule',
  reminders: 'Reminders',
  approvals: 'Team Access',
  rewards: 'Rewards',
  settings: 'Settings',
};

const DESKTOP_SECTION_TITLES: Record<ActiveSection, string> = {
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
  const { settings, rewards, posts, canEditPosts, isAdmin, pendingUsersCount } = usePlanner();
  const palette = THEME_PALETTES[settings.themePalette] ?? THEME_PALETTES.emerald;

  const todayISO = getTodayISO();
  const todayAttentionCount = posts.filter(
    (p) => p.plannedDate === todayISO && needsReminderStatus(p.postStatus)
  ).length;

  return (
    <header className="sticky top-0 z-30 pt-safe bg-white/95 backdrop-blur-md border-b border-slate-200/90 px-3 sm:px-5 lg:px-7">
      <div className="h-14 flex items-center justify-between gap-2.5">
        <div className="flex items-center gap-2 min-w-0">
          <button
            type="button"
            onClick={onOpenMobileMenu}
            aria-label="Open navigation menu"
            className="relative lg:hidden inline-flex items-center justify-center w-11 h-11 -ml-2 rounded-xl text-slate-700 hover:text-slate-900 hover:bg-slate-100 active:scale-95 transition-all shrink-0"
          >
            <Menu className="w-5 h-5" />
            {isAdmin && pendingUsersCount > 0 && (
              <span
                className="absolute top-2 right-2 w-2 h-2 rounded-full bg-rose-600 ring-2 ring-white"
                aria-hidden="true"
              />
            )}
          </button>

          <div className="flex items-center gap-2.5 min-w-0">
            <AcademyLogo
              logoUrl={settings.logoUrl}
              logoVersion={settings.logoVersion}
              logoShape={settings.logoShape}
              academyName={settings.academyName}
              className="w-8 h-8 lg:w-7 lg:h-7"
            />
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 text-sm min-w-0">
                <span className="hidden lg:inline text-slate-500 font-medium whitespace-nowrap truncate max-w-[180px]">
                  {settings.academyName}
                </span>
                <span className="hidden lg:inline text-slate-300" aria-hidden="true">
                  /
                </span>
                <h1 className="font-display text-base font-bold lg:font-semibold text-slate-900 truncate lg:hidden">
                  {SECTION_TITLES[activeSection]}
                </h1>
                <h1 className="hidden lg:block font-display text-base font-semibold text-slate-900 truncate">
                  {DESKTOP_SECTION_TITLES[activeSection]}
                </h1>
              </div>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          <PWAInstallButton variant="compact" />

          <button
            type="button"
            onClick={onOpenRewards}
            title="View points & achievements"
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-full sm:rounded-lg bg-amber-50 border border-amber-200/90 text-amber-800 hover:bg-amber-100 active:scale-95 text-xs font-semibold font-mono tabular-nums transition-all h-9 whitespace-nowrap"
          >
            <Award className="w-3.5 h-3.5 text-amber-600" aria-hidden="true" />
            <span>{rewards.totalPoints}</span>
            <span className="hidden sm:inline">pts</span>
          </button>

          <button
            type="button"
            onClick={onOpenReminders}
            title="View today's 2-hour reminders"
            aria-label="View reminders"
            className={`hidden sm:inline-flex relative items-center justify-center w-9 h-9 rounded-xl border active:scale-95 transition-all ${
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

          {canEditPosts && (
            <button
              type="button"
              onClick={onAddNewPost}
              className={`hidden lg:inline-flex items-center gap-1.5 px-3.5 py-1.5 text-sm font-semibold rounded-lg transition-all h-9 whitespace-nowrap shrink-0 focus:outline-none focus-visible:ring-2 ${palette.primaryRing} focus-visible:ring-offset-2 ${palette.primaryBtn}`}
            >
              <Plus className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>New Post</span>
            </button>
          )}
        </div>
      </div>
    </header>
  );
}
