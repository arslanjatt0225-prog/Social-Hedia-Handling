import {
  Award,
  BellRing,
  CalendarDays,
  Flame,
  LayoutDashboard,
  LogOut,
  Settings,
  ShieldCheck,
  UserCheck,
  X,
} from 'lucide-react';
import { usePlanner } from '../context/PlannerContext';
import { ActiveSection } from '../types/planner';
import { getTodayISO } from '../utils/dateUtils';
import { needsReminderStatus } from '../utils/statusStyles';
import { THEME_PALETTES } from '../utils/themePalettes';
import { AcademyLogo } from './AcademyLogo';

interface SidebarProps {
  activeSection: ActiveSection;
  onSelectSection: (section: ActiveSection) => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

export function Sidebar({
  activeSection,
  onSelectSection,
  mobileOpen,
  onCloseMobile,
}: SidebarProps) {
  const {
    account,
    isAdmin,
    canManageSettings,
    canEditPosts,
    pendingUsersCount,
    posts,
    settings,
    rewards,
    signOutUser,
  } = usePlanner();

  const palette = THEME_PALETTES[settings.themePalette] ?? THEME_PALETTES.emerald;
  const todayISO = getTodayISO();
  const todayAttentionCount = posts.filter(
    (p) => p.plannedDate === todayISO && needsReminderStatus(p.postStatus)
  ).length;

  const navItems: Array<{
    id: ActiveSection;
    label: string;
    icon: typeof LayoutDashboard;
    badge?: number;
    badgeTone?: 'amber' | 'rose';
    visible: boolean;
  }> = [
    {
      id: 'dashboard',
      label: 'Dashboard',
      icon: LayoutDashboard,
      visible: true,
    },
    {
      id: 'planner',
      label: 'Content Schedule',
      icon: CalendarDays,
      visible: true,
    },
    {
      id: 'reminders',
      label: 'Reminders',
      icon: BellRing,
      badge: todayAttentionCount > 0 ? todayAttentionCount : undefined,
      badgeTone: 'amber',
      visible: true,
    },
    {
      id: 'approvals',
      label: 'Team Access',
      icon: UserCheck,
      badge: pendingUsersCount > 0 ? pendingUsersCount : undefined,
      badgeTone: 'rose',
      visible: isAdmin,
    },
    {
      id: 'rewards',
      label: 'Rewards & Streaks',
      icon: Award,
      visible: true,
    },
    {
      id: 'settings',
      label: 'Settings',
      icon: Settings,
      visible: canManageSettings,
    },
  ];

  const roleBadgeLabel = isAdmin ? 'Admin' : canEditPosts ? 'Editor' : 'Viewer';

  const sidebarContent = (
    <div className="flex h-full flex-col bg-[#0B132B] text-slate-100 border-r border-slate-800/80 w-[284px] lg:w-60 rounded-r-3xl lg:rounded-none shadow-2xl lg:shadow-xl overflow-hidden">
      {/* Slim Academy Header */}
      <div className="pt-safe border-b border-slate-800/80">
        <div className="flex items-center justify-between gap-2.5 px-4 py-3.5">
          <div className="flex items-center gap-2.5 min-w-0">
            <AcademyLogo
              logoUrl={settings.logoUrl}
              logoVersion={settings.logoVersion}
              logoShape={settings.logoShape}
              academyName={settings.academyName}
              className="w-9 h-9 ring-2 ring-white/15"
            />
            <div className="min-w-0">
              <p className="font-display text-sm font-bold text-white truncate">
                {settings.academyName}
              </p>
              <p className="text-[11px] text-slate-400 truncate">{settings.tagline}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onCloseMobile}
            aria-label="Close navigation menu"
            className="lg:hidden inline-flex items-center justify-center w-10 h-10 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 active:scale-95 transition-all"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* Slim Primary Navigation */}
      <nav aria-label="Primary navigation" className="flex-1 px-2.5 py-4 space-y-1.5 overflow-y-auto">
        {navItems
          .filter((item) => item.visible)
          .map((item) => {
            const Icon = item.icon;
            const isActive = activeSection === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  onSelectSection(item.id);
                  onCloseMobile();
                }}
                className={`w-full flex items-center justify-between gap-2.5 px-3.5 py-2.5 rounded-2xl lg:rounded-xl text-left transition-all min-h-[48px] lg:min-h-[42px] active:scale-[0.98] focus:outline-none focus-visible:ring-2 ${palette.primaryRing} ${
                  isActive
                    ? palette.sidebarActiveBg
                    : 'text-slate-300 hover:bg-white/10 hover:text-white'
                }`}
              >
                <span className="flex items-center gap-3 lg:gap-2.5 min-w-0">
                  <Icon
                    className={`w-[18px] h-[18px] lg:w-4 lg:h-4 shrink-0 ${
                      isActive ? palette.sidebarActiveIcon : 'text-slate-400'
                    }`}
                    aria-hidden="true"
                  />
                  <span className="text-sm font-medium truncate">{item.label}</span>
                </span>
                {item.badge !== undefined && (
                  <span
                    className={`px-1.5 py-0.5 rounded-md text-[10px] font-mono font-bold tabular-nums shrink-0 ${
                      item.badgeTone === 'rose'
                        ? 'bg-rose-500 text-white'
                        : 'bg-amber-400 text-slate-950'
                    }`}
                  >
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
      </nav>

      {/* Compact Footer */}
      <div className="border-t border-slate-800/80 bg-[#080F24] pb-safe">
        <div className="p-3 space-y-2.5">
        <button
          type="button"
          onClick={() => {
            onSelectSection('rewards');
            onCloseMobile();
          }}
          className="w-full text-left p-2.5 rounded-xl bg-[#141E3C]/90 border border-slate-700/80 hover:border-slate-600 transition-colors space-y-1.5"
        >
          <div className="flex items-center justify-between text-[11px]">
            <span className="font-semibold text-emerald-300 truncate">
              Lv.{rewards.level.level} · {rewards.level.title}
            </span>
            <span className="inline-flex items-center gap-0.5 font-mono font-bold text-amber-300 tabular-nums shrink-0">
              <Flame className="w-3 h-3" aria-hidden="true" />
              {rewards.currentStreak}d
            </span>
          </div>
          <div className="w-full h-1.5 rounded-full bg-slate-800 overflow-hidden">
            <div
              className={`h-full rounded-full transition-all duration-300 ${palette.progressFill}`}
              style={{ width: `${rewards.level.progressPct}%` }}
            />
          </div>
          <div className="flex items-center justify-between text-[11px] text-slate-400 tabular-nums">
            <span className="font-mono font-semibold text-white">{rewards.totalPoints} pts</span>
            <span>
              {rewards.unlockedBadgeCount}/{rewards.badges.length} badges
            </span>
          </div>
        </button>

        {account && (
          <div className="flex items-center justify-between gap-2 pt-0.5">
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-400 shrink-0" aria-hidden="true" />
                <span className="text-xs font-semibold text-white truncate">
                  {account.displayName}
                </span>
                <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-slate-800 text-slate-300 shrink-0">
                  {roleBadgeLabel}
                </span>
              </div>
              <p className="text-[11px] text-slate-400 truncate">{account.email}</p>
            </div>
            <button
              type="button"
              onClick={signOutUser}
              title="Sign out"
              aria-label="Sign out"
              className="inline-flex items-center justify-center w-8 h-8 rounded-lg border border-slate-700 bg-slate-800/70 text-slate-300 hover:text-rose-300 hover:border-rose-500/40 hover:bg-rose-500/15 transition-colors shrink-0"
            >
              <LogOut className="w-3.5 h-3.5" />
            </button>
          </div>
        )}
        </div>
      </div>
    </div>
  );

  return (
    <>
      <aside className="hidden lg:block shrink-0">{sidebarContent}</aside>
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-950/60 backdrop-blur-[2px] transition-opacity"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <aside className="relative z-10 h-full shadow-2xl">{sidebarContent}</aside>
        </div>
      )}
    </>
  );
}
