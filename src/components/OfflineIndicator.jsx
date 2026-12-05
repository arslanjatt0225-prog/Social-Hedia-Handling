'use client';

import { WifiOff } from 'lucide-react';
import { useOnlineStatus } from '../hooks/useOnlineStatus';

export function OfflineIndicator() {
  const isOnline = useOnlineStatus();

  if (isOnline) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-[calc(4.75rem+env(safe-area-inset-bottom))] lg:bottom-4 left-1/2 -translate-x-1/2 z-40 max-w-md w-[calc(100%-1.5rem)] rounded-2xl lg:rounded-xl bg-slate-900/95 text-white px-3.5 py-2.5 shadow-xl border border-slate-700 flex items-center gap-2.5 text-xs"
    >
      <span className="w-7 h-7 rounded-lg bg-amber-500/20 text-amber-300 flex items-center justify-center shrink-0">
        <WifiOff className="w-4 h-4" aria-hidden="true" />
      </span>
      <div className="min-w-0">
        <p className="font-semibold text-white leading-tight">You are offline</p>
        <p className="text-slate-300 text-[11px] truncate">
          Viewing cached app shell. Live schedule updates resume when connected.
        </p>
      </div>
    </div>
  );
}
