import { createRoot } from 'react-dom/client';
import { registerSW } from 'virtual:pwa-register';
import App from './App.tsx';
import { registerGlobalInstallPromptCapture } from './hooks/usePWAInstall.ts';
import './index.css';

registerGlobalInstallPromptCapture();

if (import.meta.env.PROD) {
  registerSW({
    immediate: true,
    onRegisterError(error) {
      console.warn('Service worker registration error:', error);
    },
  });
} else if (typeof navigator !== 'undefined' && 'serviceWorker' in navigator) {
  navigator.serviceWorker.register('/sw.js', { scope: '/' }).catch((error) => {
    console.warn('Dev service worker registration skipped:', error);
  });
}

createRoot(document.getElementById('root')!).render(<App />);
