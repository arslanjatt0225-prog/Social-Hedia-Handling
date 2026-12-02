import { createRoot } from 'react-dom/client';
import { registerSW } from 'virtual:pwa-register';
import App from './App.tsx';
import { registerGlobalInstallPromptCapture } from './hooks/usePWAInstall.ts';
import './index.css';

registerGlobalInstallPromptCapture();

registerSW({
  immediate: true,
  onRegisterError(error) {
    console.warn('Service worker registration error:', error);
  },
});

createRoot(document.getElementById('root')!).render(<App />);
