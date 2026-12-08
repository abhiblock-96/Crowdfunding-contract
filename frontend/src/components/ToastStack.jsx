import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { CheckCircle2, AlertCircle, Info, X } from 'lucide-react';

export function ToastStack({ toasts, onDismiss }) {
  return (
    <div
      aria-live="polite"
      className="fixed bottom-4 right-4 z-50 flex w-full max-w-sm flex-col gap-2.5 px-4 sm:px-0"
    >
      <AnimatePresence>
        {toasts.map((t) => {
          const isError = t.tone === 'error';
          const isSuccess = t.tone === 'success';
          return (
            <motion.div
              key={t.id}
              initial={{ opacity: 0, y: 18, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, x: 24, scale: 0.96 }}
              transition={{ type: 'spring', stiffness: 360, damping: 28 }}
              className={`flex items-start gap-3 rounded-2xl border p-4 shadow-lg backdrop-blur-md ${
                isError
                  ? 'border-[#B66A5A]/50 bg-[#F1E3DF]/95 text-[#242C35]'
                  : isSuccess
                  ? 'border-[#A5B5A5] bg-[#FAF9F6]/95 text-[#242C35]'
                  : 'border-[#D6D4CA] bg-[#E9E8E2]/95 text-[#242C35]'
              }`}
            >
              {isError ? (
                <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-[#B66A5A]" />
              ) : isSuccess ? (
                <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-[#5D7A5D]" />
              ) : (
                <Info className="mt-0.5 h-5 w-5 shrink-0 text-[#536B83]" />
              )}

              <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold text-[#242C35]">{t.title}</p>
                {t.message && (
                  <p className="mt-0.5 text-xs leading-relaxed text-[#525D68]">
                    {t.message}
                  </p>
                )}
              </div>

              <button
                type="button"
                onClick={() => onDismiss(t.id)}
                aria-label="Dismiss notification"
                className="rounded-full p-1 text-[#525D68] hover:bg-[#242C35]/8 hover:text-[#242C35] cursor-pointer"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </motion.div>
          );
        })}
      </AnimatePresence>
    </div>
  );
}
