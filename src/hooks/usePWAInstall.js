'use client';

import { useCallback, useEffect, useState } from 'react';

let sharedDeferredPrompt = null;
let captureRegistered = false;
const listeners = new Set();

function notifyListeners() {
  listeners.forEach((cb) => cb());
}

export function detectStandalone() {
  if (typeof window === 'undefined') return false;
  const isStandaloneMode =
    window.matchMedia?.('(display-mode: standalone)').matches ||
    window.matchMedia?.('(display-mode: fullscreen)').matches ||
    window.matchMedia?.('(display-mode: minimal-ui)').matches ||
    window.matchMedia?.('(display-mode: window-controls-overlay)').matches;
  const iosStandalone = Boolean(window.navigator?.standalone);
  const androidAppReferrer =
    typeof document !== 'undefined' && document.referrer.startsWith('android-app://');
  return Boolean(isStandaloneMode || iosStandalone || androidAppReferrer);
}

function syncStandaloneDocumentClass(standalone) {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;
  root.classList.toggle('pwa-standalone', standalone);
  root.dataset.standalone = standalone ? 'true' : 'false';
}

export function registerGlobalInstallPromptCapture() {
  if (typeof window === 'undefined' || captureRegistered) return;
  captureRegistered = true;

  if (window.__almiftahDeferredPrompt) {
    sharedDeferredPrompt = window.__almiftahDeferredPrompt;
  }
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    sharedDeferredPrompt = e;
    window.__almiftahDeferredPrompt = e;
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
  const [deferredPrompt, setDeferredPrompt] = useState(null);
  const [isInstalled, setIsInstalled] = useState(false);
  const [platform, setPlatform] = useState({
    isIOS: false,
    isAndroid: false,
    isIOSSafari: false,
  });

  useEffect(() => {
    registerGlobalInstallPromptCapture();
    setPlatform(detectPlatform());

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
      .filter(Boolean);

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

  const promptInstall = useCallback(async () => {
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
    isIOS: platform.isIOS,
    isAndroid: platform.isAndroid,
    isIOSSafari: platform.isIOSSafari,
    promptInstall,
  };
}
