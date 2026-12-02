import {
  Award,
  Building2,
  Check,
  ImagePlus,
  Loader2,
  Palette,
  Save,
  Trash2,
  Upload,
} from 'lucide-react';
import React, { useEffect, useRef, useState } from 'react';
import { usePlanner } from '../context/PlannerContext';
import { LogoShape, SettingsTab, SurfaceStyle, ThemePalette } from '../types/planner';
import { THEME_PALETTES } from '../utils/themePalettes';
import { AcademyLogo } from './AcademyLogo';
import { ConfirmDeleteModal } from './modals/ConfirmDeleteModal';
import { TaxonomyManagerView } from './TaxonomyManagerView';

interface SettingsViewProps {
  activeTab: SettingsTab;
  onChangeTab: (tab: SettingsTab) => void;
}

const TABS: Array<{ id: SettingsTab; label: string; icon: typeof Palette }> = [
  { id: 'branding', label: 'Logo & Academy Info', icon: ImagePlus },
  { id: 'theme', label: 'Theme & Statuses', icon: Palette },
  { id: 'taxonomy', label: 'Campuses & Topics', icon: Building2 },
  { id: 'rewards', label: 'Reward Rules', icon: Award },
];

export function SettingsView({ activeTab, onChangeTab }: SettingsViewProps) {
  const {
    settings,
    saveWorkspaceSettings,
    uploadAcademyLogo,
    removeAcademyLogo,
    showToast,
  } = usePlanner();

  const palette = THEME_PALETTES[settings.themePalette] ?? THEME_PALETTES.emerald;

  // Branding & Logo state
  const [academyName, setAcademyName] = useState(settings.academyName);
  const [tagline, setTagline] = useState(settings.tagline);
  const [logoShape, setLogoShape] = useState<LogoShape>(settings.logoShape);
  const [pendingFile, setPendingFile] = useState<File | null>(null);
  const [previewObjectUrl, setPreviewObjectUrl] = useState<string>('');
  const [savingBranding, setSavingBranding] = useState(false);
  const [confirmRemoveLogoOpen, setConfirmRemoveLogoOpen] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Theme & Status labels state
  const [themePalette, setThemePalette] = useState<ThemePalette>(settings.themePalette);
  const [surfaceStyle, setSurfaceStyle] = useState<SurfaceStyle>(settings.surfaceStyle);
  const [plannedLabel, setPlannedLabel] = useState(settings.statusLabels.Planned);
  const [doneLabel, setDoneLabel] = useState(settings.statusLabels.PostDone);
  const [notProperLabel, setNotProperLabel] = useState(settings.statusLabels.NotProper);
  const [savingTheme, setSavingTheme] = useState(false);

  // Reward Rules state
  const [pointsPerCompletion, setPointsPerCompletion] = useState(
    settings.rewardConfig.pointsPerCompletion
  );
  const [onTimeBonus, setOnTimeBonus] = useState(settings.rewardConfig.onTimeBonus);
  const [streakBonusThreshold, setStreakBonusThreshold] = useState(
    settings.rewardConfig.streakBonusThreshold
  );
  const [dailyTarget, setDailyTarget] = useState(settings.rewardConfig.dailyTarget);
  const [weeklyTarget, setWeeklyTarget] = useState(settings.rewardConfig.weeklyTarget);
  const [savingRewards, setSavingRewards] = useState(false);

  // Sync local form state when Firestore settings change
  useEffect(() => {
    setAcademyName(settings.academyName);
    setTagline(settings.tagline);
    setLogoShape(settings.logoShape);
    setThemePalette(settings.themePalette);
    setSurfaceStyle(settings.surfaceStyle);
    setPlannedLabel(settings.statusLabels.Planned);
    setDoneLabel(settings.statusLabels.PostDone);
    setNotProperLabel(settings.statusLabels.NotProper);
    setPointsPerCompletion(settings.rewardConfig.pointsPerCompletion);
    setOnTimeBonus(settings.rewardConfig.onTimeBonus);
    setStreakBonusThreshold(settings.rewardConfig.streakBonusThreshold);
    setDailyTarget(settings.rewardConfig.dailyTarget);
    setWeeklyTarget(settings.rewardConfig.weeklyTarget);
  }, [settings]);

  // Clean up object URL on unmount or file change
  useEffect(() => {
    return () => {
      if (previewObjectUrl) {
        URL.revokeObjectURL(previewObjectUrl);
      }
    };
  }, [previewObjectUrl]);

  const handleSelectLogoFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      showToast({
        type: 'error',
        title: 'Unsupported file type',
        message: 'Please select a PNG, JPG, WebP, or SVG image.',
      });
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      showToast({
        type: 'error',
        title: 'File too large',
        message: 'Logo image must be smaller than 2 MB.',
      });
      return;
    }

    if (previewObjectUrl) URL.revokeObjectURL(previewObjectUrl);
    const nextPreview = URL.createObjectURL(file);
    setPendingFile(file);
    setPreviewObjectUrl(nextPreview);
  };

  const handleCancelPendingLogo = () => {
    if (previewObjectUrl) URL.revokeObjectURL(previewObjectUrl);
    setPreviewObjectUrl('');
    setPendingFile(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleSaveBranding = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!academyName.trim() || savingBranding) return;

    setSavingBranding(true);
    try {
      let nextLogoUrl = settings.logoUrl;
      let nextLogoStoragePath = settings.logoStoragePath;

      if (pendingFile) {
        const uploaded = await uploadAcademyLogo(pendingFile);
        nextLogoUrl = uploaded.logoUrl;
        nextLogoStoragePath = uploaded.logoStoragePath;
      }

      await saveWorkspaceSettings({
        academyName: academyName.trim(),
        tagline: tagline.trim(),
        logoShape,
        logoUrl: nextLogoUrl,
        logoStoragePath: nextLogoStoragePath,
      });

      handleCancelPendingLogo();
    } catch (err) {
      showToast({
        type: 'error',
        title: 'Unable to save branding',
        message:
          err instanceof Error
            ? err.message
            : 'Check Firebase Storage permissions or connection and try again.',
      });
    } finally {
      setSavingBranding(false);
    }
  };

  const handleConfirmRemoveLogo = async () => {
    setSavingBranding(true);
    try {
      handleCancelPendingLogo();
      await removeAcademyLogo();
      setConfirmRemoveLogoOpen(false);
    } catch (err) {
      showToast({
        type: 'error',
        title: 'Failed to remove logo',
        message: err instanceof Error ? err.message : 'Please try again.',
      });
    } finally {
      setSavingBranding(false);
    }
  };

  const handleSaveTheme = async (e: React.FormEvent) => {
    e.preventDefault();
    if (savingTheme) return;
    setSavingTheme(true);
    try {
      await saveWorkspaceSettings({
        themePalette,
        surfaceStyle,
        statusLabels: {
          Planned: plannedLabel.trim() || 'Planned',
          PostDone: doneLabel.trim() || 'Post Done',
          NotProper: notProperLabel.trim() || 'Not Proper',
        },
      });
    } finally {
      setSavingTheme(false);
    }
  };

  const handleSaveRewards = async (e: React.FormEvent) => {
    e.preventDefault();
    if (savingRewards) return;
    setSavingRewards(true);
    try {
      await saveWorkspaceSettings({
        rewardConfig: {
          pointsPerCompletion,
          onTimeBonus,
          streakBonusThreshold,
          dailyTarget,
          weeklyTarget,
        },
      });
    } finally {
      setSavingRewards(false);
    }
  };

  const effectiveLogoPreview = previewObjectUrl || settings.logoUrl;

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-display text-xl sm:text-2xl font-bold text-slate-900">
          Workspace Settings
        </h2>
        <p className="text-sm text-slate-500 mt-0.5">
          Customize your academy logo, theme colors, campuses, categories, and reward rules. All settings sync automatically to Cloud Firestore.
        </p>
      </div>

      {/* Tabs */}
      <div
        role="tablist"
        aria-label="Settings sections"
        className="flex flex-wrap gap-1.5 p-1.5 bg-white border border-slate-200 rounded-xl shadow-xs"
      >
        {TABS.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => onChangeTab(tab.id)}
              className={`inline-flex items-center gap-2 px-3.5 py-2 text-xs sm:text-sm font-medium rounded-lg transition-all min-h-[40px] whitespace-nowrap ${
                isActive
                  ? palette.sidebarActiveBg
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
              }`}
            >
              <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* Tab 1: Branding & Academy Logo */}
      {activeTab === 'branding' && (
        <form
          onSubmit={handleSaveBranding}
          className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6 shadow-xs space-y-6"
        >
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Logo Upload & Preview */}
            <div className="lg:col-span-5 space-y-4">
              <div>
                <h3 className="font-display text-base font-semibold text-slate-900">
                  Academy Logo
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Appears across the login page, sidebar navigation, and top header.
                </p>
              </div>

              <div className="p-5 rounded-xl bg-slate-50 border border-slate-200 flex flex-col items-center text-center gap-4">
                <AcademyLogo
                  logoUrl={effectiveLogoPreview}
                  logoShape={logoShape}
                  academyName={academyName || 'Al Miftah Academy'}
                  className="w-24 h-24 ring-4 ring-white shadow-md"
                />

                <div className="space-y-1">
                  <p className="text-xs font-semibold text-slate-800">
                    {pendingFile
                      ? `Preview ready: ${pendingFile.name}`
                      : settings.logoUrl
                      ? 'Custom logo active'
                      : 'Default academy crest active'}
                  </p>
                  <p className="text-[11px] text-slate-500">
                    PNG, JPG, WebP, or SVG up to 2 MB
                  </p>
                </div>

                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/png,image/jpeg,image/webp,image/svg+xml"
                  onChange={handleSelectLogoFile}
                  className="hidden"
                  aria-label="Upload academy logo image"
                />

                <div className="flex flex-wrap items-center justify-center gap-2">
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-slate-800 bg-white border border-slate-300 hover:bg-slate-100 rounded-lg transition-colors min-h-[38px]"
                  >
                    <Upload className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>{settings.logoUrl || pendingFile ? 'Change Logo' : 'Upload Logo'}</span>
                  </button>

                  {pendingFile && (
                    <button
                      type="button"
                      onClick={handleCancelPendingLogo}
                      className="px-3 py-2 text-xs font-medium text-slate-600 hover:text-slate-900 bg-white border border-slate-200 rounded-lg min-h-[38px]"
                    >
                      Discard Preview
                    </button>
                  )}

                  {settings.logoUrl && !pendingFile && (
                    <button
                      type="button"
                      onClick={() => setConfirmRemoveLogoOpen(true)}
                      className="inline-flex items-center gap-1 px-3 py-2 text-xs font-medium text-rose-700 bg-rose-50 border border-rose-200 hover:bg-rose-100 rounded-lg min-h-[38px]"
                    >
                      <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Remove</span>
                    </button>
                  )}
                </div>
              </div>

              {/* Logo Shape Selector */}
              <div>
                <span className="block text-xs font-semibold text-slate-700 mb-2">
                  Logo Frame Shape
                </span>
                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() => setLogoShape('circle')}
                    className={`flex items-center justify-center gap-2 py-2.5 px-3 rounded-lg border text-xs font-semibold transition-all min-h-[42px] ${
                      logoShape === 'circle'
                        ? `${palette.accentSoftBg} ${palette.accentSoftBorder} ${palette.accentSoftText}`
                        : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    <span className="w-4 h-4 rounded-full border-2 border-current" aria-hidden="true" />
                    <span>Circle</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setLogoShape('square')}
                    className={`flex items-center justify-center gap-2 py-2.5 px-3 rounded-lg border text-xs font-semibold transition-all min-h-[42px] ${
                      logoShape === 'square'
                        ? `${palette.accentSoftBg} ${palette.accentSoftBorder} ${palette.accentSoftText}`
                        : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    <span className="w-4 h-4 rounded-sm border-2 border-current" aria-hidden="true" />
                    <span>Square</span>
                  </button>
                </div>
              </div>
            </div>

            {/* Academy Name & Tagline */}
            <div className="lg:col-span-7 space-y-4">
              <div>
                <h3 className="font-display text-base font-semibold text-slate-900">
                  Academy Identity
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Customize the academy title and subtitle shown across your planner.
                </p>
              </div>

              <div>
                <label
                  htmlFor="settings-academy-name"
                  className="block text-xs font-semibold text-slate-700 mb-1"
                >
                  Academy Name
                </label>
                <input
                  id="settings-academy-name"
                  type="text"
                  required
                  maxLength={100}
                  value={academyName}
                  onChange={(e) => setAcademyName(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-200 rounded-lg text-slate-900 min-h-[42px] focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-700"
                />
              </div>

              <div>
                <label
                  htmlFor="settings-academy-tagline"
                  className="block text-xs font-semibold text-slate-700 mb-1"
                >
                  Tagline / Subtitle
                </label>
                <input
                  id="settings-academy-tagline"
                  type="text"
                  maxLength={160}
                  value={tagline}
                  onChange={(e) => setTagline(e.target.value)}
                  placeholder="Social Media Content Planner"
                  className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-200 rounded-lg text-slate-900 min-h-[42px] focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-700"
                />
              </div>

              {/* Live Header Preview */}
              <div className="pt-2">
                <span className="block text-xs font-semibold text-slate-700 mb-2">
                  Live Brand Preview
                </span>
                <div className="p-4 rounded-xl border border-slate-200 bg-slate-50 flex items-center gap-3.5">
                  <AcademyLogo
                    logoUrl={effectiveLogoPreview}
                    logoShape={logoShape}
                    academyName={academyName}
                    className="w-11 h-11"
                  />
                  <div className="min-w-0">
                    <p className="font-display text-sm font-bold text-slate-900 truncate">
                      {academyName || 'Al Miftah Academy'}
                    </p>
                    <p className="text-xs text-slate-500 truncate">
                      {tagline || 'Social Media Content Planner'}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="pt-4 border-t border-slate-200 flex justify-end">
            <button
              type="submit"
              disabled={savingBranding || !academyName.trim()}
              className={`inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold rounded-lg transition-all min-h-[42px] disabled:opacity-50 ${palette.primaryBtn}`}
            >
              {savingBranding ? (
                <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
              ) : (
                <Save className="w-4 h-4" aria-hidden="true" />
              )}
              <span>{savingBranding ? 'Saving Branding...' : 'Save Branding'}</span>
            </button>
          </div>
        </form>
      )}

      {/* Tab 2: Theme & Status Labels */}
      {activeTab === 'theme' && (
        <form
          onSubmit={handleSaveTheme}
          className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6 shadow-xs space-y-6"
        >
          {/* Accent Theme Picker */}
          <div>
            <h3 className="font-display text-base font-semibold text-slate-900">
              Dashboard Accent Palette
            </h3>
            <p className="text-xs text-slate-500 mt-0.5 mb-3.5">
              Choose the primary color scheme applied to navigation, charts, buttons, and banners.
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
              {Object.values(THEME_PALETTES).map((p) => {
                const selected = themePalette === p.id;
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => setThemePalette(p.id)}
                    className={`p-3.5 rounded-xl border text-left transition-all ${
                      selected
                        ? 'border-slate-900 bg-slate-50 ring-2 ring-slate-900/10'
                        : 'border-slate-200 bg-white hover:border-slate-300'
                    }`}
                  >
                    <div className="flex items-center justify-between mb-2.5">
                      <div className="flex items-center gap-1.5">
                        <span
                          className="w-5 h-5 rounded-full shadow-xs"
                          style={{ backgroundColor: p.swatchHex }}
                        />
                        <span
                          className="w-3.5 h-3.5 rounded-full"
                          style={{ backgroundColor: p.secondaryHex }}
                        />
                      </div>
                      {selected && <Check className="w-4 h-4 text-slate-900" aria-hidden="true" />}
                    </div>
                    <p className="text-xs font-semibold text-slate-900">{p.label}</p>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Surface Style */}
          <div className="pt-4 border-t border-slate-100">
            <h3 className="font-display text-base font-semibold text-slate-900">
              Background Surface Style
            </h3>
            <p className="text-xs text-slate-500 mt-0.5 mb-3">
              Switch between vibrant gradient accents or crisp neutral surfaces.
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-w-lg">
              <button
                type="button"
                onClick={() => setSurfaceStyle('vibrant')}
                className={`p-3.5 rounded-xl border text-left transition-all ${
                  surfaceStyle === 'vibrant'
                    ? 'border-slate-900 bg-gradient-to-br from-emerald-50/70 to-sky-50/70'
                    : 'border-slate-200 bg-white hover:border-slate-300'
                }`}
              >
                <p className="text-sm font-semibold text-slate-900">Vibrant Modern</p>
                <p className="text-xs text-slate-500 mt-0.5">
                  Soft gradient canvas & colorful KPI accents
                </p>
              </button>

              <button
                type="button"
                onClick={() => setSurfaceStyle('classic')}
                className={`p-3.5 rounded-xl border text-left transition-all ${
                  surfaceStyle === 'classic'
                    ? 'border-slate-900 bg-slate-50'
                    : 'border-slate-200 bg-white hover:border-slate-300'
                }`}
              >
                <p className="text-sm font-semibold text-slate-900">Crisp Classic</p>
                <p className="text-xs text-slate-500 mt-0.5">
                  Clean slate canvas with focused accent highlights
                </p>
              </button>
            </div>
          </div>

          {/* Status Options Labels */}
          <div className="pt-4 border-t border-slate-100">
            <h3 className="font-display text-base font-semibold text-slate-900">
              Status Option Labels
            </h3>
            <p className="text-xs text-slate-500 mt-0.5 mb-3.5">
              Customize how each post status label appears in dropdowns, badges, and filters.
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label
                  htmlFor="status-label-planned"
                  className="block text-xs font-semibold text-sky-700 mb-1"
                >
                  Pending / Planned Label
                </label>
                <input
                  id="status-label-planned"
                  type="text"
                  required
                  maxLength={40}
                  value={plannedLabel}
                  onChange={(e) => setPlannedLabel(e.target.value)}
                  className="w-full px-3 py-2 text-sm bg-sky-50/50 border border-sky-200 rounded-lg text-slate-900 min-h-[40px] focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-600"
                />
              </div>

              <div>
                <label
                  htmlFor="status-label-done"
                  className="block text-xs font-semibold text-emerald-700 mb-1"
                >
                  Completed Label
                </label>
                <input
                  id="status-label-done"
                  type="text"
                  required
                  maxLength={40}
                  value={doneLabel}
                  onChange={(e) => setDoneLabel(e.target.value)}
                  className="w-full px-3 py-2 text-sm bg-emerald-50/50 border border-emerald-200 rounded-lg text-slate-900 min-h-[40px] focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600"
                />
              </div>

              <div>
                <label
                  htmlFor="status-label-notproper"
                  className="block text-xs font-semibold text-rose-700 mb-1"
                >
                  Needs Revision Label
                </label>
                <input
                  id="status-label-notproper"
                  type="text"
                  required
                  maxLength={40}
                  value={notProperLabel}
                  onChange={(e) => setNotProperLabel(e.target.value)}
                  className="w-full px-3 py-2 text-sm bg-rose-50/50 border border-rose-200 rounded-lg text-slate-900 min-h-[40px] focus:outline-none focus-visible:ring-2 focus-visible:ring-rose-600"
                />
              </div>
            </div>
          </div>

          <div className="pt-4 border-t border-slate-200 flex justify-end">
            <button
              type="submit"
              disabled={savingTheme}
              className={`inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold rounded-lg transition-all min-h-[42px] disabled:opacity-50 ${palette.primaryBtn}`}
            >
              {savingTheme ? (
                <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
              ) : (
                <Save className="w-4 h-4" aria-hidden="true" />
              )}
              <span>{savingTheme ? 'Saving Theme...' : 'Save Theme & Statuses'}</span>
            </button>
          </div>
        </form>
      )}

      {/* Tab 3: Campuses & Topics */}
      {activeTab === 'taxonomy' && <TaxonomyManagerView />}

      {/* Tab 4: Reward Rules */}
      {activeTab === 'rewards' && (
        <form
          onSubmit={handleSaveRewards}
          className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6 shadow-xs space-y-6"
        >
          <div>
            <h3 className="font-display text-base font-semibold text-slate-900">
              Motivational Reward Rules
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Adjust points, on-time bonuses, streak milestones, and daily/weekly targets. Changes apply to upcoming completions and badge thresholds immediately.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <div>
              <label
                htmlFor="reward-points-per-post"
                className="block text-xs font-semibold text-slate-700 mb-1"
              >
                Points per Completed Post (1–500)
              </label>
              <input
                id="reward-points-per-post"
                type="number"
                min={1}
                max={500}
                required
                value={pointsPerCompletion}
                onChange={(e) => setPointsPerCompletion(Number(e.target.value))}
                className="w-full px-3 py-2 text-sm font-mono tabular-nums bg-white border border-slate-200 rounded-lg text-slate-900 min-h-[40px] focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-700"
              />
            </div>

            <div>
              <label
                htmlFor="reward-ontime-bonus"
                className="block text-xs font-semibold text-slate-700 mb-1"
              >
                On-Time Bonus Points (0–500)
              </label>
              <input
                id="reward-ontime-bonus"
                type="number"
                min={0}
                max={500}
                required
                value={onTimeBonus}
                onChange={(e) => setOnTimeBonus(Number(e.target.value))}
                className="w-full px-3 py-2 text-sm font-mono tabular-nums bg-white border border-slate-200 rounded-lg text-slate-900 min-h-[40px] focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-700"
              />
            </div>

            <div>
              <label
                htmlFor="reward-streak-threshold"
                className="block text-xs font-semibold text-slate-700 mb-1"
              >
                Consistency Streak Target (Days, 1–30)
              </label>
              <input
                id="reward-streak-threshold"
                type="number"
                min={1}
                max={30}
                required
                value={streakBonusThreshold}
                onChange={(e) => setStreakBonusThreshold(Number(e.target.value))}
                className="w-full px-3 py-2 text-sm font-mono tabular-nums bg-white border border-slate-200 rounded-lg text-slate-900 min-h-[40px] focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-700"
              />
            </div>

            <div>
              <label
                htmlFor="reward-daily-target"
                className="block text-xs font-semibold text-slate-700 mb-1"
              >
                Daily Post Goal (1–20)
              </label>
              <input
                id="reward-daily-target"
                type="number"
                min={1}
                max={20}
                required
                value={dailyTarget}
                onChange={(e) => setDailyTarget(Number(e.target.value))}
                className="w-full px-3 py-2 text-sm font-mono tabular-nums bg-white border border-slate-200 rounded-lg text-slate-900 min-h-[40px] focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-700"
              />
            </div>

            <div>
              <label
                htmlFor="reward-weekly-target"
                className="block text-xs font-semibold text-slate-700 mb-1"
              >
                Weekly Champion Goal (1–50)
              </label>
              <input
                id="reward-weekly-target"
                type="number"
                min={1}
                max={50}
                required
                value={weeklyTarget}
                onChange={(e) => setWeeklyTarget(Number(e.target.value))}
                className="w-full px-3 py-2 text-sm font-mono tabular-nums bg-white border border-slate-200 rounded-lg text-slate-900 min-h-[40px] focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-700"
              />
            </div>
          </div>

          <div className="pt-4 border-t border-slate-200 flex justify-end">
            <button
              type="submit"
              disabled={savingRewards}
              className={`inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold rounded-lg transition-all min-h-[42px] disabled:opacity-50 ${palette.primaryBtn}`}
            >
              {savingRewards ? (
                <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
              ) : (
                <Save className="w-4 h-4" aria-hidden="true" />
              )}
              <span>{savingRewards ? 'Saving Rules...' : 'Save Reward Rules'}</span>
            </button>
          </div>
        </form>
      )}

      <ConfirmDeleteModal
        isOpen={confirmRemoveLogoOpen}
        title="Remove Custom Logo"
        description="Are you sure you want to remove the uploaded academy logo? The default Al Miftah crest will be displayed instead."
        confirmLabel="Remove Logo"
        onConfirm={handleConfirmRemoveLogo}
        onCancel={() => setConfirmRemoveLogoOpen(false)}
      />
    </div>
  );
}
