import { useCallback, useEffect, useState } from 'react';

export interface BeforeInstallPromptEvent extends Event {
  readonly platforms: string[];
  readonly userChoice: Promise<{
    outcome: 'accepted' | 'dismissed';
    platform: string;
  }>;
  prompt(): Promise<void>;
}

declare global {
  interface Window {
    __almiftahDeferredPrompt?: BeforeInstallPromptEvent | null;
  }
}

let sharedDeferredPrompt: BeforeInstallPromptEvent | null = null;
const listeners = new Set<() => void>();

function notifyListeners() {
  listeners.forEach((cb) => cb());
}

export function registerGlobalInstallPromptCapture() {
  if (typeof window === 'undefined') return;
  if (window.__almiftahDeferredPrompt) {
    sharedDeferredPrompt = window.__almiftahDeferredPrompt;
  }
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    const promptEvt = e as BeforeInstallPromptEvent;
    sharedDeferredPrompt = promptEvt;
    window.__almiftahDeferredPrompt = promptEvt;
    notifyListeners();
  });
  window.addEventListener('appinstalled', () => {
    sharedDeferredPrompt = null;
    window.__almiftahDeferredPrompt = null;
    syncStandaloneDocumentClass(true);
    notifyListeners();
  });
  syncStandaloneDocumentClass(detectStandalone());
}

export function detectStandalone(): boolean {
  if (typeof window === 'undefined') return false;
  const isStandaloneMode =
    window.matchMedia?.('(display-mode: standalone)').matches ||
    window.matchMedia?.('(display-mode: fullscreen)').matches ||
    window.matchMedia?.('(display-mode: minimal-ui)').matches ||
    window.matchMedia?.('(display-mode: window-controls-overlay)').matches;
  const iosStandalone = Boolean((window.navigator as { standalone?: boolean }).standalone);
  const androidAppReferrer =
    typeof document !== 'undefined' && document.referrer.startsWith('android-app://');
  return Boolean(isStandaloneMode || iosStandalone || androidAppReferrer);
}

function syncStandaloneDocumentClass(standalone: boolean) {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;
  root.classList.toggle('pwa-standalone', standalone);
  root.dataset.standalone = standalone ? 'true' : 'false';
}

function detectPlatform() {
  if (typeof window === 'undefined') {
    return { isIOS: false, isAndroid: false, isIOSSafari: false };
  }
  const ua = window.navigator.userAgent || '';
  const isIPadOS =
    window.navigator.platform === 'MacIntel' && (window.navigator.maxTouchPoints || 0) > 1;
  const isIOS = /iPhone|iPad|iPod/i.test(ua) || isIPadOS;
  const isAndroid = /Android/i.test(ua);
  const isOtherIOSBrowser = /CriOS|FxiOS|EdgiOS|OPiOS/i.test(ua);
  const isIOSSafari = isIOS && !isOtherIOSBrowser && /Safari/i.test(ua);
  return { isIOS, isAndroid, isIOSSafari };
}

export function usePWAInstall() {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(
    () =>
      sharedDeferredPrompt ||
      (typeof window !== 'undefined' ? window.__almiftahDeferredPrompt || null : null)
  );
  const [isInstalled, setIsInstalled] = useState<boolean>(() => detectStandalone());
  const [{ isIOS, isAndroid, isIOSSafari }] = useState(() => detectPlatform());

  useEffect(() => {
    const syncPrompt = () => {
      const standalone = detectStandalone();
      syncStandaloneDocumentClass(standalone);
      setDeferredPrompt(sharedDeferredPrompt || window.__almiftahDeferredPrompt || null);
      setIsInstalled(standalone);
    };
    listeners.add(syncPrompt);

    const queries = [
      '(display-mode: standalone)',
      '(display-mode: fullscreen)',
      '(display-mode: minimal-ui)',
    ]
      .map((q) => window.matchMedia?.(q))
      .filter((mq): mq is MediaQueryList => Boolean(mq));

    const handleDisplayMode = () => {
      const standalone = detectStandalone();
      syncStandaloneDocumentClass(standalone);
      setIsInstalled(standalone);
    };
    queries.forEach((mq) => mq.addEventListener?.('change', handleDisplayMode));

    const handleInstalled = () => {
      sharedDeferredPrompt = null;
      window.__almiftahDeferredPrompt = null;
      setDeferredPrompt(null);
      syncStandaloneDocumentClass(true);
      setIsInstalled(true);
    };
    window.addEventListener('appinstalled', handleInstalled);

    syncPrompt();
    return () => {
      listeners.delete(syncPrompt);
      queries.forEach((mq) => mq.removeEventListener?.('change', handleDisplayMode));
      window.removeEventListener('appinstalled', handleInstalled);
    };
  }, []);

  const promptInstall = useCallback(async (): Promise<'accepted' | 'dismissed' | 'unavailable'> => {
    const activePrompt = sharedDeferredPrompt || window.__almiftahDeferredPrompt || deferredPrompt;
    if (!activePrompt) return 'unavailable';
    try {
      await activePrompt.prompt();
      const choice = await activePrompt.userChoice;
      if (choice.outcome === 'accepted') {
        sharedDeferredPrompt = null;
        window.__almiftahDeferredPrompt = null;
        setDeferredPrompt(null);
        syncStandaloneDocumentClass(true);
        setIsInstalled(true);
      }
      return choice.outcome;
    } catch {
      return 'unavailable';
    }
  }, [deferredPrompt]);

  return {
    canInstallNative: Boolean(deferredPrompt) && !isInstalled,
    isInstalled,
    isStandalone: isInstalled,
    isIOS,
    isAndroid,
    isIOSSafari,
    promptInstall,
  };
}
