import {
  CheckCircle2,
  Download,
  MoreVertical,
  PlusSquare,
  Share,
  Smartphone,
  X,
} from 'lucide-react';
import { useState } from 'react';
import { createPortal } from 'react-dom';
import { usePlanner } from '../context/PlannerContext';
import { usePWAInstall } from '../hooks/usePWAInstall';
import { THEME_PALETTES } from '../utils/themePalettes';

interface PWAInstallButtonProps {
  variant?: 'compact' | 'card';
  darkSurface?: boolean;
}

export function PWAInstallButton({
  variant = 'compact',
  darkSurface = false,
}: PWAInstallButtonProps) {
  const { settings, publicBranding, showToast } = usePlanner();
  const {
    canInstallNative,
    isInstalled,
    isIOS,
    isAndroid,
    isIOSSafari,
    promptInstall,
  } = usePWAInstall();

  const [guideOpen, setGuideOpen] = useState(false);

  const palette =
    THEME_PALETTES[settings.themePalette || publicBranding.themePalette] ??
    THEME_PALETTES.emerald;
  const academyName = settings.academyName || publicBranding.academyName || 'Al Miftah Academy';

  const handleInstallClick = async () => {
    if (canInstallNative) {
      const outcome = await promptInstall();
      if (outcome === 'accepted') {
        showToast({
          type: 'success',
          title: 'App installed',
          message: `${academyName} has been added to your device home screen.`,
        });
      } else if (outcome === 'unavailable') {
        setGuideOpen(true);
      }
      return;
    }
    setGuideOpen(true);
  };

  // In compact header/login bar, hide only when already running in installed standalone mode
  if (variant === 'compact' && isInstalled) {
    return null;
  }

  const guideModal =
    guideOpen && typeof document !== 'undefined'
      ? createPortal(
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="pwa-install-guide-title"
            className="fixed inset-0 z-50 flex items-end sm:items-center justify-center sm:p-4 bg-slate-950/60 backdrop-blur-[2px]"
          >
            <div className="bg-white border border-slate-200 rounded-t-3xl sm:rounded-2xl shadow-2xl max-w-md w-full overflow-hidden pb-safe">
              <div className="w-10 h-1 rounded-full bg-slate-200 mx-auto mt-2.5 sm:hidden" aria-hidden="true" />
              <div className="flex items-center justify-between gap-3 px-4 py-3.5 border-b border-slate-100 bg-slate-50/70">
                <div className="flex items-center gap-2 min-w-0">
                  <span className="w-8 h-8 rounded-lg bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0">
                    <Smartphone className="w-4 h-4" aria-hidden="true" />
                  </span>
                  <div className="min-w-0">
                    <h3
                      id="pwa-install-guide-title"
                      className="font-display text-sm font-bold text-slate-900 truncate"
                    >
                      Install {academyName}
                    </h3>
                    <p className="text-[11px] text-slate-500">
                      Open full-screen from your home screen
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setGuideOpen(false)}
                  aria-label="Close install instructions"
                  className="inline-flex items-center justify-center w-10 h-10 sm:w-8 sm:h-8 rounded-xl sm:rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-200/70"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="p-4 space-y-3.5 text-xs text-slate-700">
                {isIOS ? (
                  <div className="space-y-2.5">
                    {!isIOSSafari && (
                      <div className="p-2.5 rounded-lg bg-amber-50 border border-amber-200 text-amber-900 text-[11px] leading-relaxed">
                        On iPhone &amp; iPad, home-screen web apps must be installed using{' '}
                        <span className="font-semibold">Safari</span>. Copy this site URL and open
                        it in Safari first if you do not see &ldquo;Add to Home Screen&rdquo;.
                      </div>
                    )}
                    <div className="flex items-start gap-2.5 p-2.5 rounded-xl bg-slate-50 border border-slate-200">
                      <span className="w-6 h-6 rounded-full bg-emerald-700 text-white font-mono font-bold text-[11px] flex items-center justify-center shrink-0">
                        1
                      </span>
                      <p className="leading-relaxed">
                        Tap the{' '}
                        <span className="inline-flex items-center gap-1 font-semibold text-slate-900">
                          <Share className="w-3.5 h-3.5 text-sky-600" aria-hidden="true" />
                          Share
                        </span>{' '}
                        button in Safari&apos;s toolbar (bottom or top of your screen).
                      </p>
                    </div>
                    <div className="flex items-start gap-2.5 p-2.5 rounded-xl bg-slate-50 border border-slate-200">
                      <span className="w-6 h-6 rounded-full bg-emerald-700 text-white font-mono font-bold text-[11px] flex items-center justify-center shrink-0">
                        2
                      </span>
                      <p className="leading-relaxed">
                        Scroll down and tap{' '}
                        <span className="inline-flex items-center gap-1 font-semibold text-slate-900">
                          <PlusSquare className="w-3.5 h-3.5 text-slate-700" aria-hidden="true" />
                          Add to Home Screen
                        </span>
                        .
                      </p>
                    </div>
                    <div className="flex items-start gap-2.5 p-2.5 rounded-xl bg-slate-50 border border-slate-200">
                      <span className="w-6 h-6 rounded-full bg-emerald-700 text-white font-mono font-bold text-[11px] flex items-center justify-center shrink-0">
                        3
                      </span>
                      <p className="leading-relaxed">
                        Tap <span className="font-semibold text-slate-900">Add</span> in the top
                        right corner to launch it like a native app.
                      </p>
                    </div>
                  </div>
                ) : isAndroid ? (
                  <div className="space-y-2.5">
                    <p className="text-slate-600 leading-relaxed">
                      If Chrome did not open the automatic install prompt, you can install directly
                      from Chrome&apos;s menu:
                    </p>
                    <div className="flex items-start gap-2.5 p-2.5 rounded-xl bg-slate-50 border border-slate-200">
                      <span className="w-6 h-6 rounded-full bg-emerald-700 text-white font-mono font-bold text-[11px] flex items-center justify-center shrink-0">
                        1
                      </span>
                      <p className="leading-relaxed">
                        Open this link in <span className="font-semibold text-slate-900">Google Chrome</span>{' '}
                        (not an in-app browser).
                      </p>
                    </div>
                    <div className="flex items-start gap-2.5 p-2.5 rounded-xl bg-slate-50 border border-slate-200">
                      <span className="w-6 h-6 rounded-full bg-emerald-700 text-white font-mono font-bold text-[11px] flex items-center justify-center shrink-0">
                        2
                      </span>
                      <p className="leading-relaxed">
                        Tap{' '}
                        <span className="inline-flex items-center gap-0.5 font-semibold text-slate-900">
                          <MoreVertical className="w-3.5 h-3.5" aria-hidden="true" />
                          Menu
                        </span>{' '}
                        in the top-right corner, then tap{' '}
                        <span className="font-semibold text-slate-900">Install app</span> or{' '}
                        <span className="font-semibold text-slate-900">Add to Home screen</span>.
                      </p>
                    </div>
                    <div className="flex items-start gap-2.5 p-2.5 rounded-xl bg-slate-50 border border-slate-200">
                      <span className="w-6 h-6 rounded-full bg-emerald-700 text-white font-mono font-bold text-[11px] flex items-center justify-center shrink-0">
                        3
                      </span>
                      <p className="leading-relaxed">
                        Confirm <span className="font-semibold text-slate-900">Install</span> to add
                        the app icon to your Android launcher.
                      </p>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-2.5">
                    <p className="text-slate-600 leading-relaxed">
                      Install this planner on your computer or phone in standalone app mode:
                    </p>
                    <div className="flex items-start gap-2.5 p-2.5 rounded-xl bg-slate-50 border border-slate-200">
                      <span className="w-6 h-6 rounded-full bg-emerald-700 text-white font-mono font-bold text-[11px] flex items-center justify-center shrink-0">
                        1
                      </span>
                      <p className="leading-relaxed">
                        Open the live site URL directly in{' '}
                        <span className="font-semibold text-slate-900">Chrome or Edge</span> (browsers
                        block one-click install inside embedded preview frames).
                      </p>
                    </div>
                    <div className="flex items-start gap-2.5 p-2.5 rounded-xl bg-slate-50 border border-slate-200">
                      <span className="w-6 h-6 rounded-full bg-emerald-700 text-white font-mono font-bold text-[11px] flex items-center justify-center shrink-0">
                        2
                      </span>
                      <p className="leading-relaxed">
                        Click the <span className="font-semibold text-slate-900">Install</span> icon
                        in the right side of the address bar, or open browser{' '}
                        <span className="font-semibold text-slate-900">Menu → Cast, save, and share → Install page as app</span>.
                      </p>
                    </div>
                  </div>
                )}
              </div>

              <div className="px-4 py-3 border-t border-slate-100 bg-slate-50 flex justify-end">
                <button
                  type="button"
                  onClick={() => setGuideOpen(false)}
                  className={`w-full sm:w-auto px-4 py-2.5 sm:py-2 text-xs font-semibold rounded-xl sm:rounded-lg min-h-[42px] sm:min-h-0 ${palette.primaryBtn}`}
                >
                  Got it
                </button>
              </div>
            </div>
          </div>,
          document.body
        )
      : null;

  if (variant === 'card') {
    return (
      <>
        <div className="bg-white border border-slate-200 rounded-2xl sm:rounded-xl p-4 sm:p-5 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3 min-w-0">
            <span
              className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                isInstalled
                  ? 'bg-emerald-100 text-emerald-700'
                  : `${palette.accentSoftBg} ${palette.accentSoftText}`
              }`}
            >
              {isInstalled ? (
                <CheckCircle2 className="w-5 h-5" aria-hidden="true" />
              ) : (
                <Smartphone className="w-5 h-5" aria-hidden="true" />
              )}
            </span>
            <div className="min-w-0">
              <h3 className="font-display text-sm sm:text-base font-semibold text-slate-900">
                {isInstalled ? 'Installed as Mobile App' : 'Install Mobile & Desktop App'}
              </h3>
              <p className="text-xs text-slate-500 mt-0.5 leading-relaxed">
                {isInstalled
                  ? 'You are running the standalone installed app. Note: Android launchers may cache an older home-screen icon until Chrome updates it or you reinstall.'
                  : isIOS
                  ? 'Install on your iPhone using Safari Share → Add to Home Screen for full-screen access.'
                  : canInstallNative
                  ? 'Install directly on your device home screen with one tap for fast standalone access.'
                  : 'Add this planner to your phone home screen or desktop for full-screen standalone access.'}
              </p>
            </div>
          </div>

          {!isInstalled && (
            <button
              type="button"
              onClick={() => void handleInstallClick()}
              className={`inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs sm:text-sm font-semibold rounded-lg h-10 whitespace-nowrap shrink-0 ${palette.primaryBtn}`}
            >
              <Download className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>{isIOS ? 'iPhone Install Steps' : 'Install App'}</span>
            </button>
          )}
        </div>
        {guideModal}
      </>
    );
  }

  return (
    <>
      <button
        type="button"
        onClick={() => void handleInstallClick()}
        title={isIOS ? 'How to install on iPhone' : 'Install App'}
        className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-xs font-semibold transition-colors h-9 whitespace-nowrap shrink-0 ${
          darkSurface
            ? 'bg-white/10 border-white/20 text-white hover:bg-white/20'
            : `${palette.accentSoftBg} ${palette.accentSoftBorder} ${palette.accentSoftText} hover:opacity-90`
        }`}
      >
        <Download className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
        <span className="hidden sm:inline">Install App</span>
        <span className="sm:hidden">Install</span>
      </button>
      {guideModal}
    </>
  );
}
