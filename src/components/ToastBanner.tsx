import { AlertCircle, BellRing, CheckCircle2, Sparkles, X } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { usePlanner } from '../context/PlannerContext';

export function ToastBanner() {
  const { toast, dismissToast } = usePlanner();

  return (
    <div className="fixed bottom-4 right-4 z-50 max-w-sm w-[calc(100%-2rem)] pointer-events-none">
      <AnimatePresence>
        {toast && (
          <motion.div
            key={toast.id}
            initial={{ opacity: 0, y: 18, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 10, scale: 0.96 }}
            transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
            role="status"
            className={`pointer-events-auto rounded-xl border p-3.5 shadow-lg flex items-start gap-3 ${
              toast.type === 'error'
                ? 'bg-rose-50 border-rose-200 text-rose-900'
                : toast.type === 'celebrate'
                ? 'bg-gradient-to-r from-emerald-800 to-teal-700 border-emerald-700 text-white'
                : toast.type === 'reminder'
                ? 'bg-gradient-to-r from-amber-50 to-orange-50 border-amber-300 text-amber-950'
                : 'bg-white border-slate-200 text-slate-900'
            }`}
          >
            <span className="mt-0.5 shrink-0">
              {toast.type === 'error' ? (
                <AlertCircle className="w-5 h-5 text-rose-600" aria-hidden="true" />
              ) : toast.type === 'celebrate' ? (
                <Sparkles className="w-5 h-5 text-amber-300" aria-hidden="true" />
              ) : toast.type === 'reminder' ? (
                <BellRing className="w-5 h-5 text-amber-600" aria-hidden="true" />
              ) : (
                <CheckCircle2 className="w-5 h-5 text-emerald-600" aria-hidden="true" />
              )}
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold leading-tight">{toast.title}</p>
              {toast.message && (
                <p
                  className={`text-xs mt-1 leading-relaxed ${
                    toast.type === 'celebrate'
                      ? 'text-emerald-100'
                      : toast.type === 'reminder'
                      ? 'text-amber-900'
                      : 'text-slate-600'
                  }`}
                >
                  {toast.message}
                </p>
              )}
            </div>
            <button
              type="button"
              onClick={dismissToast}
              aria-label="Dismiss notification"
              className={`w-7 h-7 rounded-lg inline-flex items-center justify-center shrink-0 transition-colors ${
                toast.type === 'celebrate'
                  ? 'text-emerald-100 hover:bg-white/15'
                  : 'text-slate-400 hover:text-slate-700 hover:bg-slate-100'
              }`}
            >
              <X className="w-4 h-4" />
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
