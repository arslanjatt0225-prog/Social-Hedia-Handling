import { Award, Menu, Plus } from 'lucide-react';
import { usePlanner } from '../context/PlannerContext';
import { ActiveSection } from '../types/planner';
import { THEME_PALETTES } from '../utils/themePalettes';
import { AcademyLogo } from './AcademyLogo';

interface TopHeaderProps {
  activeSection: ActiveSection;
  onOpenMobileMenu: () => void;
  onAddNewPost: () => void;
  onOpenRewards: () => void;
}

const SECTION_TITLES: Record<ActiveSection, string> = {
  dashboard: 'Dashboard Overview',
  planner: 'Content Planner',
  'daily-tracking': 'Daily Post Tracking',
  rewards: 'Rewards & Achievements',
  settings: 'Workspace Settings',
};

export function TopHeader({
  activeSection,
  onOpenMobileMenu,
  onAddNewPost,
  onOpenRewards,
}: TopHeaderProps) {
  const { settings, rewards } = usePlanner();
  const palette = THEME_PALETTES[settings.themePalette] ?? THEME_PALETTES.emerald;

  return (
    <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-sm border-b border-slate-200 px-4 sm:px-6 lg:px-8 h-14 sm:h-16 flex items-center justify-between gap-4">
      <div className="flex items-center gap-3 min-w-0">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          aria-label="Open navigation menu"
          className="lg:hidden inline-flex items-center justify-center w-11 h-11 -ml-2 rounded-lg text-slate-600 hover:text-slate-900 hover:bg-slate-100 transition-colors shrink-0"
        >
          <Menu className="w-5 h-5" />
        </button>

        <div className="flex items-center gap-2.5 min-w-0">
          <AcademyLogo
            logoUrl={settings.logoUrl}
            logoShape={settings.logoShape}
            academyName={settings.academyName}
            className="w-7 h-7 sm:w-8 sm:h-8"
          />
          <div className="flex items-center gap-2 text-sm min-w-0">
            <span className="hidden md:inline text-slate-500 font-medium whitespace-nowrap truncate max-w-[180px]">
              {settings.academyName}
            </span>
            <span className="hidden md:inline text-slate-300" aria-hidden="true">
              /
            </span>
            <h1 className="font-display text-sm sm:text-lg font-semibold text-slate-900 truncate">
              {SECTION_TITLES[activeSection]}
            </h1>
          </div>
        </div>
      </div>

      <div className="flex items-center gap-2.5 shrink-0">
        <button
          type="button"
          onClick={onOpenRewards}
          title="View points & achievements"
          className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-50 border border-amber-200 text-amber-800 hover:bg-amber-100 text-xs font-semibold font-mono tabular-nums transition-colors min-h-[38px] whitespace-nowrap"
        >
          <Award className="w-3.5 h-3.5 text-amber-600" aria-hidden="true" />
          <span>{rewards.totalPoints} pts</span>
        </button>

        <button
          type="button"
          onClick={onAddNewPost}
          className={`inline-flex items-center gap-1.5 px-3.5 sm:px-4 py-2 text-xs sm:text-sm font-semibold rounded-lg transition-all min-h-[40px] whitespace-nowrap shrink-0 focus:outline-none focus-visible:ring-2 ${palette.primaryRing} focus-visible:ring-offset-2 ${palette.primaryBtn}`}
        >
          <Plus className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>Add New Post</span>
        </button>
      </div>
    </header>
  );
}
