import {
  BellRing,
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
import { PWAInstallButton } from './PWAInstallButton';
import { TaxonomyManagerView } from './TaxonomyManagerView';

interface SettingsViewProps {
  activeTab: SettingsTab;
  onChangeTab: (tab: SettingsTab) => void;
}

const TABS: Array<{ id: SettingsTab; label: string; icon: typeof Palette }> = [
  { id: 'branding', label: 'Branding & Logo', icon: ImagePlus },
  { id: 'reminders', label: 'Reminder Rules', icon: BellRing },
  { id: 'taxonomy', label: 'Campuses & Topics', icon: Building2 },
  { id: 'theme', label: 'Theme & Rewards', icon: Palette },
];

export function SettingsView({ activeTab, onChangeTab }: SettingsViewProps) {
  const {
    settings,
    saveWorkspaceSettings,
    uploadAcademyLogo,
    removeAcademyLogo,
    notificationPermission,
    requestNotificationPermission,
    sendTestReminder,
    showToast,
  } = usePlanner();

  const palette = THEME_PALETTES[settings.themePalette] ?? THEME_PALETTES.emerald;

  // Branding
  const [academyName, setAcademyName] = useState(settings.academyName);
  const [tagline, setTagline] = useState(settings.tagline);
  const [logoShape, setLogoShape] = useState<LogoShape>(settings.logoShape);
  const [pendingFile, setPendingFile] = useState<File | null>(null);
  const [previewObjectUrl, setPreviewObjectUrl] = useState<string>('');
  const [savingBranding, setSavingBranding] = useState(false);
  const [confirmRemoveLogoOpen, setConfirmRemoveLogoOpen] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Reminder Rules
  const [remEnabled, setRemEnabled] = useState(settings.reminderSettings.enabled);
  const [remIntervalHours, setRemIntervalHours] = useState(settings.reminderSettings.intervalHours);
  const [remQuietStart, setRemQuietStart] = useState(settings.reminderSettings.quietHoursStart);
  const [remQuietEnd, setRemQuietEnd] = useState(settings.reminderSettings.quietHoursEnd);
  const [remBrowserNotifs, setRemBrowserNotifs] = useState(
    settings.reminderSettings.browserNotifications
  );
  const [savingReminders, setSavingReminders] = useState(false);

  // Theme & Reward Rules
  const [themePalette, setThemePalette] = useState<ThemePalette>(settings.themePalette);
  const [surfaceStyle, setSurfaceStyle] = useState<SurfaceStyle>(settings.surfaceStyle);
  const [pointsPerCompletion, setPointsPerCompletion] = useState(
    settings.rewardConfig.pointsPerCompletion
  );
  const [onTimeBonus, setOnTimeBonus] = useState(settings.rewardConfig.onTimeBonus);
  const [streakBonusThreshold, setStreakBonusThreshold] = useState(
    settings.rewardConfig.streakBonusThreshold
  );
  const [dailyTarget, setDailyTarget] = useState(settings.rewardConfig.dailyTarget);
  const [weeklyTarget, setWeeklyTarget] = useState(settings.rewardConfig.weeklyTarget);
  const [savingTheme, setSavingTheme] = useState(false);

  useEffect(() => {
    setAcademyName(settings.academyName);
    setTagline(settings.tagline);
    setLogoShape(settings.logoShape);
    setRemEnabled(settings.reminderSettings.enabled);
    setRemIntervalHours(settings.reminderSettings.intervalHours);
    setRemQuietStart(settings.reminderSettings.quietHoursStart);
    setRemQuietEnd(settings.reminderSettings.quietHoursEnd);
    setRemBrowserNotifs(settings.reminderSettings.browserNotifications);
    setThemePalette(settings.themePalette);
    setSurfaceStyle(settings.surfaceStyle);
    setPointsPerCompletion(settings.rewardConfig.pointsPerCompletion);
    setOnTimeBonus(settings.rewardConfig.onTimeBonus);
    setStreakBonusThreshold(settings.rewardConfig.streakBonusThreshold);
    setDailyTarget(settings.rewardConfig.dailyTarget);
    setWeeklyTarget(settings.rewardConfig.weeklyTarget);
  }, [settings]);

  useEffect(() => {
    return () => {
      if (previewObjectUrl) URL.revokeObjectURL(previewObjectUrl);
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
    if (file.size > 5 * 1024 * 1024) {
      showToast({
        type: 'error',
        title: 'File too large',
        message: 'Logo image must be smaller than 5 MB.',
      });
      return;
    }
    if (previewObjectUrl) URL.revokeObjectURL(previewObjectUrl);
    setPendingFile(file);
    setPreviewObjectUrl(URL.createObjectURL(file));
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
      let nextLogo192Url = settings.logo192Url;
      let nextLogo512Url = settings.logo512Url;
      let nextLogoMaskable512Url = settings.logoMaskable512Url;
      let nextLogo192StoragePath = settings.logo192StoragePath;
      let nextLogo512StoragePath = settings.logo512StoragePath;
      let nextLogoMaskable512StoragePath = settings.logoMaskable512StoragePath;
      let nextLogoVersion = settings.logoVersion;

      if (pendingFile) {
        const uploaded = await uploadAcademyLogo(pendingFile, logoShape);
        nextLogoUrl = uploaded.logoUrl;
        nextLogoStoragePath = uploaded.logoStoragePath;
        nextLogo192Url = uploaded.logo192Url;
        nextLogo512Url = uploaded.logo512Url;
        nextLogoMaskable512Url = uploaded.logoMaskable512Url;
        nextLogo192StoragePath = uploaded.logo192StoragePath;
        nextLogo512StoragePath = uploaded.logo512StoragePath;
        nextLogoMaskable512StoragePath = uploaded.logoMaskable512StoragePath;
        nextLogoVersion = uploaded.logoVersion;
      } else if (logoShape !== settings.logoShape) {
        nextLogoVersion = Math.floor(Date.now());
      }

      await saveWorkspaceSettings({
        academyName: academyName.trim(),
        tagline: tagline.trim(),
        logoShape,
        logoUrl: nextLogoUrl,
        logoStoragePath: nextLogoStoragePath,
        logo192Url: nextLogo192Url,
        logo512Url: nextLogo512Url,
        logoMaskable512Url: nextLogoMaskable512Url,
        logo192StoragePath: nextLogo192StoragePath,
        logo512StoragePath: nextLogo512StoragePath,
        logoMaskable512StoragePath: nextLogoMaskable512StoragePath,
        logoVersion: nextLogoVersion,
      });
      handleCancelPendingLogo();
    } catch (err) {
      showToast({
        type: 'error',
        title: 'Unable to save branding',
        message: err instanceof Error ? err.message : 'Please try again.',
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
    } finally {
      setSavingBranding(false);
    }
  };

  const handleSaveReminders = async (e: React.FormEvent) => {
    e.preventDefault();
    if (savingReminders) return;
    setSavingReminders(true);
    try {
      await saveWorkspaceSettings({
        reminderSettings: {
          enabled: remEnabled,
          intervalHours: remIntervalHours,
          quietHoursStart: remQuietStart,
          quietHoursEnd: remQuietEnd,
          browserNotifications: remBrowserNotifs,
        },
      });
    } finally {
      setSavingReminders(false);
    }
  };

  const handleSaveThemeAndRewards = async (e: React.FormEvent) => {
    e.preventDefault();
    if (savingTheme) return;
    setSavingTheme(true);
    try {
      await saveWorkspaceSettings({
        themePalette,
        surfaceStyle,
        rewardConfig: {
          pointsPerCompletion,
          onTimeBonus,
          streakBonusThreshold,
          dailyTarget,
          weeklyTarget,
        },
      });
    } finally {
      setSavingTheme(false);
    }
  };

  const effectiveLogoPreview = previewObjectUrl || settings.logoUrl;

  return (
    <div className="space-y-4">
      <div>
        <h2 className="font-display text-lg sm:text-xl font-bold text-slate-900">
          Workspace Settings
        </h2>
        <p className="text-xs text-slate-500">
          Configure branding, 2-hour reminder rules, campuses, topics, and theme colors.
        </p>
      </div>

      {/* Tabs */}
      <div
        role="tablist"
        aria-label="Settings sections"
        className="flex overflow-x-auto no-scrollbar gap-1.5 p-1.5 sm:p-1 bg-white border border-slate-200 rounded-2xl sm:rounded-xl shadow-xs snap-x"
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
              className={`snap-start inline-flex items-center gap-1.5 px-3.5 py-2 sm:py-1.5 text-xs sm:text-sm font-medium rounded-xl sm:rounded-lg transition-all h-10 sm:h-9 whitespace-nowrap shrink-0 ${
                isActive
                  ? palette.sidebarActiveBg
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
              }`}
            >
              <Icon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* Tab 1: Branding & Logo */}
      {activeTab === 'branding' && (
        <div className="space-y-4">
          <PWAInstallButton variant="card" />

          <form
            onSubmit={handleSaveBranding}
            className="bg-white border border-slate-200 rounded-2xl sm:rounded-xl p-4 sm:p-5 shadow-xs space-y-5"
          >
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
              <div className="lg:col-span-5 space-y-3">
                <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 flex flex-col items-center text-center gap-3">
                  <AcademyLogo
                    logoUrl={effectiveLogoPreview}
                    logoVersion={previewObjectUrl ? undefined : settings.logoVersion}
                    logoShape={logoShape}
                    academyName={academyName || 'Al Miftah Academy'}
                    className="w-20 h-20 ring-4 ring-white shadow-sm"
                  />
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/png,image/jpeg,image/webp,image/svg+xml"
                  onChange={handleSelectLogoFile}
                  className="hidden"
                />
                <div className="flex flex-wrap items-center justify-center gap-2">
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-800 bg-white border border-slate-300 hover:bg-slate-100 rounded-lg"
                  >
                    <Upload className="w-3.5 h-3.5" />
                    <span>{settings.logoUrl || pendingFile ? 'Change Logo' : 'Upload Logo'}</span>
                  </button>
                  {pendingFile && (
                    <>
                      <button
                        type="submit"
                        disabled={savingBranding || !academyName.trim()}
                        className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg disabled:opacity-50 ${palette.primaryBtn}`}
                      >
                        {savingBranding ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        ) : (
                          <Check className="w-3.5 h-3.5" />
                        )}
                        <span>Apply &amp; Save Logo</span>
                      </button>
                      <button
                        type="button"
                        onClick={handleCancelPendingLogo}
                        disabled={savingBranding}
                        className="px-2.5 py-1.5 text-xs text-slate-600 bg-white border border-slate-200 rounded-lg disabled:opacity-50"
                      >
                        Discard
                      </button>
                    </>
                  )}
                  {settings.logoUrl && !pendingFile && (
                    <button
                      type="button"
                      onClick={() => setConfirmRemoveLogoOpen(true)}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-rose-700 bg-rose-50 border border-rose-200 rounded-lg"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Remove</span>
                    </button>
                  )}
                </div>
                {pendingFile ? (
                  <p className="text-[11px] font-medium text-emerald-700">
                    Selected: {pendingFile.name} ({Math.max(1, Math.round(pendingFile.size / 1024))} KB)
                  </p>
                ) : (
                  <p className="text-[11px] text-slate-500">
                    PNG, JPG, WebP or SVG • Logos up to 200 KB save at full quality (up to 5 MB auto-optimized)
                  </p>
                )}
              </div>

              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setLogoShape('circle')}
                  className={`py-2 px-3 rounded-lg border text-xs font-semibold ${
                    logoShape === 'circle'
                      ? `${palette.accentSoftBg} ${palette.accentSoftBorder} ${palette.accentSoftText}`
                      : 'bg-white border-slate-200 text-slate-600'
                  }`}
                >
                  Circle Logo
                </button>
                <button
                  type="button"
                  onClick={() => setLogoShape('square')}
                  className={`py-2 px-3 rounded-lg border text-xs font-semibold ${
                    logoShape === 'square'
                      ? `${palette.accentSoftBg} ${palette.accentSoftBorder} ${palette.accentSoftText}`
                      : 'bg-white border-slate-200 text-slate-600'
                  }`}
                >
                  Square Logo
                </button>
              </div>
            </div>

            <div className="lg:col-span-7 space-y-3.5">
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
                  className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg h-10"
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
                  className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg h-10"
                />
              </div>

              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-600 leading-relaxed space-y-1">
                <p className="font-semibold text-slate-800">
                  Global Logo &amp; App Icon Sync
                </p>
                <p>
                  Logos up to 200 KB upload at full original quality (and larger images up to 5 MB
                  are auto-optimized), automatically updating the sidebar, header, login page,
                  favicon, and mobile PWA icons (192×192, 512×512, and maskable).
                </p>
                <p className="text-[11px] text-slate-500">
                  Note: If the app is already installed on an Android home screen, Android
                  launchers may keep the previous icon until Chrome refreshes the WebAPK in the
                  background or you uninstall and reinstall the app.
                </p>
              </div>
            </div>
          </div>

          <div className="pt-3 border-t border-slate-200 flex justify-end">
            <button
              type="submit"
              disabled={savingBranding || !academyName.trim()}
              className={`w-full sm:w-auto inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs sm:text-sm font-semibold rounded-xl sm:rounded-lg h-11 sm:h-9 disabled:opacity-50 ${palette.primaryBtn}`}
            >
              {savingBranding ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Save className="w-4 h-4" />
              )}
              <span>Save Branding</span>
            </button>
          </div>
          </form>
        </div>
      )}

      {/* Tab 2: Reminder Rules */}
      {activeTab === 'reminders' && (
        <form
          onSubmit={handleSaveReminders}
          className="bg-white border border-slate-200 rounded-2xl sm:rounded-xl p-4 sm:p-5 shadow-xs space-y-4"
        >
          <div className="flex items-center justify-between gap-3 pb-3 border-b border-slate-100">
            <div>
              <h3 className="font-display text-sm sm:text-base font-semibold text-slate-900">
                Automatic Readiness Reminders
              </h3>
              <p className="text-xs text-slate-500">
                Alerts repeat on your chosen cadence for today&apos;s unready posts &amp; Stories.
              </p>
            </div>
            <label className="inline-flex items-center gap-2 cursor-pointer text-xs font-semibold text-slate-800">
              <input
                type="checkbox"
                checked={remEnabled}
                onChange={(e) => setRemEnabled(e.target.checked)}
                className="rounded border-slate-300 text-emerald-600 focus:ring-emerald-600"
              />
              <span>Enabled</span>
            </label>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
            <div>
              <label
                htmlFor="rem-interval"
                className="block text-xs font-semibold text-slate-700 mb-1"
              >
                Reminder Interval
              </label>
              <select
                id="rem-interval"
                value={remIntervalHours}
                onChange={(e) => setRemIntervalHours(Number(e.target.value))}
                className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg h-10"
              >
                <option value={1}>Every 1 hour</option>
                <option value={2}>Every 2 hours (Default)</option>
                <option value={3}>Every 3 hours</option>
                <option value={4}>Every 4 hours</option>
                <option value={6}>Every 6 hours</option>
              </select>
            </div>

            <div>
              <label
                htmlFor="rem-q-start"
                className="block text-xs font-semibold text-slate-700 mb-1"
              >
                Quiet Hours Start
              </label>
              <input
                id="rem-q-start"
                type="time"
                value={remQuietStart}
                onChange={(e) => setRemQuietStart(e.target.value)}
                className="w-full px-3 py-2 text-sm font-mono bg-white border border-slate-200 rounded-lg h-10"
              />
            </div>

            <div>
              <label
                htmlFor="rem-q-end"
                className="block text-xs font-semibold text-slate-700 mb-1"
              >
                Quiet Hours End
              </label>
              <input
                id="rem-q-end"
                type="time"
                value={remQuietEnd}
                onChange={(e) => setRemQuietEnd(e.target.value)}
                className="w-full px-3 py-2 text-sm font-mono bg-white border border-slate-200 rounded-lg h-10"
              />
            </div>
          </div>

          <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <label className="inline-flex items-center gap-2 cursor-pointer text-xs sm:text-sm font-medium text-slate-800">
              <input
                type="checkbox"
                checked={remBrowserNotifs}
                onChange={(e) => setRemBrowserNotifs(e.target.checked)}
                className="rounded border-slate-300 text-emerald-600 focus:ring-emerald-600"
              />
              <span>Send browser / desktop Web Notifications when permitted</span>
            </label>

            <div className="flex items-center gap-2">
              {notificationPermission !== 'granted' && notificationPermission !== 'unsupported' && (
                <button
                  type="button"
                  onClick={() => void requestNotificationPermission()}
                  className="px-3 py-1.5 rounded-lg border border-amber-300 bg-amber-50 text-amber-900 text-xs font-semibold"
                >
                  Allow Browser Alerts
                </button>
              )}
              <button
                type="button"
                onClick={() => void sendTestReminder()}
                className="px-3 py-1.5 rounded-lg border border-slate-300 bg-white text-slate-700 text-xs font-semibold"
              >
                Send Test Alert
              </button>
            </div>
          </div>

          <div className="pt-3 border-t border-slate-200 flex justify-end">
            <button
              type="submit"
              disabled={savingReminders}
              className={`w-full sm:w-auto inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs sm:text-sm font-semibold rounded-xl sm:rounded-lg h-11 sm:h-9 disabled:opacity-50 ${palette.primaryBtn}`}
            >
              {savingReminders ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Save className="w-4 h-4" />
              )}
              <span>Save Reminder Rules</span>
            </button>
          </div>
        </form>
      )}

      {/* Tab 3: Campuses & Topics */}
      {activeTab === 'taxonomy' && <TaxonomyManagerView />}

      {/* Tab 4: Theme & Rewards */}
      {activeTab === 'theme' && (
        <form
          onSubmit={handleSaveThemeAndRewards}
          className="bg-white border border-slate-200 rounded-2xl sm:rounded-xl p-4 sm:p-5 shadow-xs space-y-5"
        >
          <div>
            <h3 className="font-display text-sm sm:text-base font-semibold text-slate-900 mb-2.5">
              Accent Palette
            </h3>
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
              {Object.values(THEME_PALETTES).map((p) => {
                const selected = themePalette === p.id;
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => setThemePalette(p.id)}
                    className={`p-3 rounded-xl border text-left transition-all ${
                      selected
                        ? 'border-slate-900 bg-slate-50 ring-2 ring-slate-900/10'
                        : 'border-slate-200 bg-white hover:border-slate-300'
                    }`}
                  >
                    <div className="flex items-center justify-between mb-2">
                      <div className="flex items-center gap-1">
                        <span
                          className="w-4 h-4 rounded-full"
                          style={{ backgroundColor: p.swatchHex }}
                        />
                        <span
                          className="w-3 h-3 rounded-full"
                          style={{ backgroundColor: p.secondaryHex }}
                        />
                      </div>
                      {selected && <Check className="w-3.5 h-3.5 text-slate-900" />}
                    </div>
                    <p className="text-xs font-semibold text-slate-900">{p.label}</p>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="pt-3 border-t border-slate-100">
            <h3 className="font-display text-sm sm:text-base font-semibold text-slate-900 mb-2">
              Background Surface
            </h3>
            <div className="grid grid-cols-2 gap-2.5 max-w-md">
              <button
                type="button"
                onClick={() => setSurfaceStyle('vibrant')}
                className={`p-3 rounded-xl border text-left text-xs ${
                  surfaceStyle === 'vibrant'
                    ? 'border-slate-900 bg-gradient-to-br from-emerald-50 to-sky-50 font-semibold'
                    : 'border-slate-200 bg-white'
                }`}
              >
                Vibrant Modern
              </button>
              <button
                type="button"
                onClick={() => setSurfaceStyle('classic')}
                className={`p-3 rounded-xl border text-left text-xs ${
                  surfaceStyle === 'classic'
                    ? 'border-slate-900 bg-slate-50 font-semibold'
                    : 'border-slate-200 bg-white'
                }`}
              >
                Crisp Classic
              </button>
            </div>
          </div>

          <div className="pt-3 border-t border-slate-100">
            <h3 className="font-display text-sm sm:text-base font-semibold text-slate-900 mb-2.5">
              Reward Points &amp; Targets
            </h3>
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                  Points / Post
                </label>
                <input
                  type="number"
                  min={1}
                  max={500}
                  value={pointsPerCompletion}
                  onChange={(e) => setPointsPerCompletion(Number(e.target.value))}
                  className="w-full px-2.5 py-1.5 text-xs font-mono border border-slate-200 rounded-lg h-9"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                  On-Time Bonus
                </label>
                <input
                  type="number"
                  min={0}
                  max={500}
                  value={onTimeBonus}
                  onChange={(e) => setOnTimeBonus(Number(e.target.value))}
                  className="w-full px-2.5 py-1.5 text-xs font-mono border border-slate-200 rounded-lg h-9"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                  Streak Days
                </label>
                <input
                  type="number"
                  min={1}
                  max={30}
                  value={streakBonusThreshold}
                  onChange={(e) => setStreakBonusThreshold(Number(e.target.value))}
                  className="w-full px-2.5 py-1.5 text-xs font-mono border border-slate-200 rounded-lg h-9"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                  Daily Target
                </label>
                <input
                  type="number"
                  min={1}
                  max={20}
                  value={dailyTarget}
                  onChange={(e) => setDailyTarget(Number(e.target.value))}
                  className="w-full px-2.5 py-1.5 text-xs font-mono border border-slate-200 rounded-lg h-9"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                  Weekly Target
                </label>
                <input
                  type="number"
                  min={1}
                  max={50}
                  value={weeklyTarget}
                  onChange={(e) => setWeeklyTarget(Number(e.target.value))}
                  className="w-full px-2.5 py-1.5 text-xs font-mono border border-slate-200 rounded-lg h-9"
                />
              </div>
            </div>
          </div>

          <div className="pt-3 border-t border-slate-200 flex justify-end">
            <button
              type="submit"
              disabled={savingTheme}
              className={`w-full sm:w-auto inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs sm:text-sm font-semibold rounded-xl sm:rounded-lg h-11 sm:h-9 disabled:opacity-50 ${palette.primaryBtn}`}
            >
              {savingTheme ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Save className="w-4 h-4" />
              )}
              <span>Save Theme &amp; Rewards</span>
            </button>
          </div>
        </form>
      )}

      <ConfirmDeleteModal
        isOpen={confirmRemoveLogoOpen}
        title="Remove Custom Logo"
        description="Remove the uploaded academy logo and restore the default crest?"
        confirmLabel="Remove Logo"
        onConfirm={handleConfirmRemoveLogo}
        onCancel={() => setConfirmRemoveLogoOpen(false)}
      />
    </div>
  );
}
