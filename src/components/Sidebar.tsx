import { CalendarDays, FolderKanban, LayoutDashboard, RotateCcw, X } from 'lucide-react';
import { ActiveSection } from '../types/planner';
import { AcademyLogo } from './AcademyLogo';

interface SidebarProps {
  activeSection: ActiveSection;
  onSelectSection: (section: ActiveSection) => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
  totalPosts: number;
  donePosts: number;
  onRequestReset: () => void;
}

const NAV_ITEMS: Array<{
  id: ActiveSection;
  label: string;
  description: string;
  icon: typeof LayoutDashboard;
}> = [
  {
    id: 'dashboard',
    label: 'Overview',
    description: 'Progress & campus metrics',
    icon: LayoutDashboard,
  },
  {
    id: 'planner',
    label: 'Content Planner',
    description: 'Calendar, schedule & posts',
    icon: CalendarDays,
  },
  {
    id: 'taxonomy',
    label: 'Topics & Campuses',
    description: 'Manage academy taxonomy',
    icon: FolderKanban,
  },
];

export function Sidebar({
  activeSection,
  onSelectSection,
  mobileOpen,
  onCloseMobile,
  totalPosts,
  donePosts,
  onRequestReset,
}: SidebarProps) {
  const completionPct = totalPosts > 0 ? Math.round((donePosts / totalPosts) * 100) : 0;

  const sidebarContent = (
    <div className="flex h-full flex-col bg-white border-r border-slate-200 w-64">
      {/* Academy Brand Lockup */}
      <div className="flex items-center justify-between gap-3 px-5 py-5 border-b border-slate-200">
        <div className="flex items-center gap-3 min-w-0">
          <AcademyLogo className="w-9 h-9 shrink-0" />
          <div className="min-w-0">
            <p className="font-display text-sm font-bold text-slate-900 truncate">
              Al Miftah Academy
            </p>
            <p className="text-xs text-slate-500 truncate">Social Media Planner</p>
          </div>
        </div>
        <button
          type="button"
          onClick={onCloseMobile}
          aria-label="Close navigation menu"
          className="lg:hidden inline-flex items-center justify-center w-10 h-10 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100 transition-colors"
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
              className={`w-full flex items-start gap-3 px-3.5 py-2.5 rounded-lg text-left transition-colors min-h-[44px] focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-800 ${
                isActive
                  ? 'bg-emerald-950 text-white'
                  : 'text-slate-700 hover:bg-slate-100 hover:text-slate-900'
              }`}
            >
              <Icon
                className={`w-4.5 h-4.5 mt-0.5 shrink-0 ${
                  isActive ? 'text-amber-300' : 'text-slate-500'
                }`}
                aria-hidden="true"
              />
              <div className="min-w-0">
                <div className="text-sm font-semibold leading-tight whitespace-nowrap truncate">
                  {item.label}
                </div>
                <div
                  className={`text-xs mt-0.5 truncate ${
                    isActive ? 'text-emerald-100/80' : 'text-slate-500'
                  }`}
                >
                  {item.description}
                </div>
              </div>
            </button>
          );
        })}
      </nav>

      {/* Sidebar Summary & Reset Control */}
      <div className="p-4 border-t border-slate-200 space-y-3 bg-slate-50/70">
        <div>
          <div className="flex items-center justify-between text-xs text-slate-600 mb-1.5">
            <span className="font-medium">Overall Completion</span>
            <span className="font-mono tabular-nums font-semibold text-slate-900">
              {completionPct}%
            </span>
          </div>
          <div className="w-full h-1.5 rounded-full bg-slate-200 overflow-hidden">
            <div
              className="h-full bg-emerald-800 rounded-full transition-all duration-300"
              style={{ width: `${completionPct}%` }}
            />
          </div>
          <p className="text-xs text-slate-500 mt-1.5 tabular-nums">
            {donePosts} of {totalPosts} total posts published
          </p>
        </div>

        <button
          type="button"
          onClick={onRequestReset}
          className="w-full inline-flex items-center justify-center gap-2 px-3 py-2 text-xs font-medium text-slate-600 hover:text-slate-900 bg-white border border-slate-200 hover:border-slate-300 rounded-lg transition-colors min-h-[38px] whitespace-nowrap"
        >
          <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Reset Sample Data</span>
        </button>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop persistent sidebar */}
      <aside className="hidden lg:block shrink-0">{sidebarContent}</aside>

      {/* Mobile slide-over drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-900/40 backdrop-blur-[1px] transition-opacity"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <aside className="relative z-10 h-full shadow-xl">{sidebarContent}</aside>
        </div>
      )}
    </>
  );
}
