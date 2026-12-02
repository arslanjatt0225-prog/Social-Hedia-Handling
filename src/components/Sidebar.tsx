import {
  Award,
  CalendarDays,
  ClipboardCheck,
  Flame,
  LayoutDashboard,
  LogOut,
  Settings,
  ShieldCheck,
  X,
} from 'lucide-react';
import { usePlanner } from '../context/PlannerContext';
import { ActiveSection } from '../types/planner';
import { THEME_PALETTES } from '../utils/themePalettes';
import { AcademyLogo } from './AcademyLogo';

interface SidebarProps {
  activeSection: ActiveSection;
  onSelectSection: (section: ActiveSection) => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

const NAV_ITEMS: Array<{
  id: ActiveSection;
  label: string;
  description: string;
  icon: typeof LayoutDashboard;
}> = [
  {
    id: 'dashboard',
    label: 'Dashboard',
    description: 'Metrics, calendar & summary',
    icon: LayoutDashboard,
  },
  {
    id: 'planner',
    label: 'Content Planner',
    description: 'Month, week & table schedule',
    icon: CalendarDays,
  },
  {
    id: 'daily-tracking',
    label: 'Daily Tracking',
    description: 'Post logs, times & reasons',
    icon: ClipboardCheck,
  },
  {
    id: 'rewards',
    label: 'Rewards & Streaks',
    description: 'Points, levels & badges',
    icon: Award,
  },
  {
    id: 'settings',
    label: 'Settings',
    description: 'Logo, theme & academy setup',
    icon: Settings,
  },
];

export function Sidebar({
  activeSection,
  onSelectSection,
  mobileOpen,
  onCloseMobile,
}: SidebarProps) {
  const { user, settings, rewards, signOutUser } = usePlanner();
  const palette = THEME_PALETTES[settings.themePalette] ?? THEME_PALETTES.emerald;

  const sidebarContent = (
    <div className="flex h-full flex-col bg-[#0B132B] text-slate-100 border-r border-slate-800/80 w-64 shadow-xl">
      {/* Academy Brand Lockup */}
      <div className="flex items-center justify-between gap-3 px-4 py-4 border-b border-slate-800/80">
        <div className="flex items-center gap-3 min-w-0">
          <AcademyLogo
            logoUrl={settings.logoUrl}
            logoShape={settings.logoShape}
            academyName={settings.academyName}
            className="w-10 h-10 ring-2 ring-white/15"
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
          className="lg:hidden inline-flex items-center justify-center w-10 h-10 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Primary Navigation */}
      <nav aria-label="Primary navigation" className="flex-1 px-3 py-5 space-y-1.5 overflow-y-auto">
        {NAV_ITEMS.map((item) => {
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
              className={`w-full flex items-start gap-3 px-3.5 py-2.5 rounded-xl text-left transition-all min-h-[44px] focus:outline-none focus-visible:ring-2 ${palette.primaryRing} ${
                isActive
                  ? palette.sidebarActiveBg
                  : 'text-slate-300 hover:bg-white/10 hover:text-white'
              }`}
            >
              <Icon
                className={`w-4.5 h-4.5 mt-0.5 shrink-0 ${
                  isActive ? palette.sidebarActiveIcon : 'text-slate-400'
                }`}
                aria-hidden="true"
              />
              <div className="min-w-0">
                <div className="text-sm font-semibold leading-tight whitespace-nowrap truncate">
                  {item.label}
                </div>
                <div
                  className={`text-[11px] mt-0.5 truncate ${
                    isActive ? 'text-white/85' : 'text-slate-400'
                  }`}
                >
                  {item.description}
                </div>
              </div>
            </button>
          );
        })}
      </nav>

      {/* Rewards Progress Card & Account Footer */}
      <div className="p-4 border-t border-slate-800/80 space-y-3 bg-[#080F24]">
        <button
          type="button"
          onClick={() => {
            onSelectSection('rewards');
            onCloseMobile();
          }}
          className="w-full text-left p-3 rounded-xl bg-[#141E3C]/90 border border-slate-700/80 hover:border-slate-600 transition-colors space-y-2"
        >
          <div className="flex items-center justify-between text-xs">
            <span className="font-semibold text-emerald-300">
              Lv.{rewards.level.level} · {rewards.level.title}
            </span>
            <span className="inline-flex items-center gap-1 font-mono font-bold text-amber-300 tabular-nums">
              <Flame className="w-3.5 h-3.5" aria-hidden="true" />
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
            <span className="font-mono font-semibold text-white">
              {rewards.totalPoints} pts
            </span>
            <span>
              {rewards.unlockedBadgeCount}/{rewards.badges.length} badges
            </span>
          </div>
        </button>

        {/* Signed-in Admin & Logout */}
        {user && (
          <div className="flex items-center justify-between gap-2 pt-1">
            <div className="min-w-0">
              <p className="text-xs font-semibold text-white truncate flex items-center gap-1.5">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-400 shrink-0" aria-hidden="true" />
                <span className="truncate">{user.displayName || 'Academy Admin'}</span>
              </p>
              <p className="text-[11px] text-slate-400 truncate">{user.email}</p>
            </div>
            <button
              type="button"
              onClick={signOutUser}
              title="Sign out"
              aria-label="Sign out"
              className="inline-flex items-center justify-center w-9 h-9 rounded-lg border border-slate-700 bg-slate-800/70 text-slate-300 hover:text-rose-300 hover:border-rose-500/40 hover:bg-rose-500/15 transition-colors shrink-0"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        )}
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
