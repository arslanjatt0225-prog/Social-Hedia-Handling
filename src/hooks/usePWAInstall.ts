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
    notifyListeners();
  });
}

function detectStandalone(): boolean {
  if (typeof window === 'undefined') return false;
  const displayModeStandalone = window.matchMedia?.('(display-mode: standalone)').matches;
  const iosStandalone = Boolean((window.navigator as { standalone?: boolean }).standalone);
  return Boolean(displayModeStandalone || iosStandalone);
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
    () => sharedDeferredPrompt || (typeof window !== 'undefined' ? window.__almiftahDeferredPrompt || null : null)
  );
  const [isInstalled, setIsInstalled] = useState<boolean>(() => detectStandalone());
  const [{ isIOS, isAndroid, isIOSSafari }] = useState(() => detectPlatform());

  useEffect(() => {
    const syncPrompt = () => {
      setDeferredPrompt(sharedDeferredPrompt || window.__almiftahDeferredPrompt || null);
      setIsInstalled(detectStandalone());
    };
    listeners.add(syncPrompt);

    const mediaQuery = window.matchMedia?.('(display-mode: standalone)');
    const handleDisplayMode = () => setIsInstalled(detectStandalone());
    mediaQuery?.addEventListener?.('change', handleDisplayMode);

    const handleInstalled = () => {
      sharedDeferredPrompt = null;
      window.__almiftahDeferredPrompt = null;
      setDeferredPrompt(null);
      setIsInstalled(true);
    };
    window.addEventListener('appinstalled', handleInstalled);

    syncPrompt();
    return () => {
      listeners.delete(syncPrompt);
      mediaQuery?.removeEventListener?.('change', handleDisplayMode);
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
    isIOS,
    isAndroid,
    isIOSSafari,
    promptInstall,
  };
}
