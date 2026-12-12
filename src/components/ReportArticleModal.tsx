import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Flag, Loader2, X } from 'lucide-react';
import { Article } from '../types';

interface ReportArticleModalProps {
  open: boolean;
  article: Article;
  onSubmit: (articleId: string, reason: string, details?: string) => Promise<void>;
  onClose: () => void;
}

const REPORT_REASONS = [
  'Notizia falsa o non verificabile',
  'Fonti mancanti o fuorvianti',
  'Contenuto offensivo o diffamatorio',
  'Spam o promozione commerciale',
  'Altro motivo',
] as const;

export const ReportArticleModal: React.FC<ReportArticleModalProps> = ({
  open,
  article,
  onSubmit,
  onClose,
}) => {
  const [selectedReason, setSelectedReason] = useState<string>(REPORT_REASONS[0]);
  const [details, setDetails] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setError(null);
    setSelectedReason(REPORT_REASONS[0]);
    setDetails('');
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !submitting) onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, submitting, onClose]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    setSubmitting(true);
    setError(null);
    try {
      await onSubmit(article.id, selectedReason, details.trim() || undefined);
      onClose();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Impossibile inviare la segnalazione. Riprova tra poco.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          role="dialog"
          aria-modal="true"
          aria-labelledby="report-article-title"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18 }}
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/55 backdrop-blur-md"
          onClick={(e) => {
            if (e.target === e.currentTarget && !submitting) onClose();
          }}
        >
          <motion.div
            initial={{ opacity: 0, y: 24, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 18, scale: 0.97 }}
            transition={{ type: 'spring', stiffness: 380, damping: 32 }}
            className="w-full sm:max-w-md rounded-t-3xl sm:rounded-3xl bg-white dark:bg-[#141414]/95 backdrop-blur-xl border border-black/10 dark:border-[#262626] shadow-2xl overflow-hidden pb-safe"
          >
        <div className="pt-2.5 pb-1 flex justify-center sm:hidden">
          <span aria-hidden="true" className="w-10 h-1.5 rounded-full bg-black/15 dark:bg-white/25" />
        </div>

        <div className="px-5 pt-4 pb-3.5 border-b border-black/8 dark:border-[#262626] flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="w-8 h-8 rounded-xl bg-[#EF4444]/12 text-[#EF4444] flex items-center justify-center shrink-0">
              <Flag className="w-4 h-4" strokeWidth={2.2} />
            </span>
            <h2
              id="report-article-title"
              className="text-base font-bold text-[#111111] dark:text-[#F5F5F5] truncate"
            >
              Segnala notizia
            </h2>
          </div>

          <button
            type="button"
            disabled={submitting}
            onClick={onClose}
            aria-label="Chiudi finestra segnalazione"
            className="w-8 h-8 rounded-full bg-black/5 dark:bg-white/10 text-[#666666] dark:text-[#CCCCCC] flex items-center justify-center hover:text-[#111111] dark:hover:text-[#F5F5F5] cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          <p className="text-xs text-[#666666] dark:text-[#9A9A9A] line-clamp-2">
            Articolo: <strong className="text-[#111111] dark:text-[#F5F5F5]">{article.title}</strong>
          </p>

          <div className="space-y-2">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#666666] dark:text-[#9A9A9A]">
              Motivo della segnalazione
            </p>
            <div className="space-y-1.5">
              {REPORT_REASONS.map((reason) => {
                const isSelected = selectedReason === reason;
                return (
                  <button
                    key={reason}
                    type="button"
                    onClick={() => setSelectedReason(reason)}
                    className={`w-full text-left px-3.5 py-2.5 rounded-xl border text-xs sm:text-sm font-medium transition-colors cursor-pointer ${
                      isSelected
                        ? 'bg-[#c4f82a]/20 dark:bg-[#c4f82a]/12 border-[#84CC16] dark:border-[#c4f82a] text-[#111111] dark:text-[#F5F5F5]'
                        : 'bg-black/[0.025] dark:bg-[#1A1A1A] border-black/8 dark:border-[#262626] text-[#111111]/85 dark:text-[#D4D4D4] hover:border-black/20 dark:hover:border-white/20'
                    }`}
                  >
                    {reason}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="report-details"
              className="block text-xs font-semibold text-[#666666] dark:text-[#9A9A9A]"
            >
              Dettagli aggiuntivi (opzionale)
            </label>
            <textarea
              id="report-details"
              rows={2}
              value={details}
              onChange={(e) => setDetails(e.target.value)}
              maxLength={400}
              placeholder="Indica un link di verifica o una breve nota per gli editor..."
              className="w-full px-3.5 py-2.5 rounded-xl bg-black/[0.025] dark:bg-[#1A1A1A] border border-black/10 dark:border-[#262626] text-xs sm:text-sm text-[#111111] dark:text-[#F5F5F5] placeholder:text-[#666666] focus:outline-none focus:ring-2 focus:ring-[#84CC16]/50 resize-none"
            />
          </div>

          {error && (
            <p
              role="alert"
              className="rounded-xl bg-[#EF4444]/10 border border-[#EF4444]/25 px-3.5 py-2.5 text-xs font-medium text-[#EF4444]"
            >
              {error}
            </p>
          )}

          <div className="pt-1 flex items-center justify-end gap-2">
            <button
              type="button"
              disabled={submitting}
              onClick={onClose}
              className="min-h-[42px] px-4 rounded-xl bg-black/[0.05] dark:bg-[#1A1A1A] border border-black/10 dark:border-[#262626] text-xs sm:text-sm font-semibold text-[#111111] dark:text-[#F5F5F5] cursor-pointer"
            >
              Annulla
            </button>

            <button
              type="submit"
              disabled={submitting}
              className="min-h-[42px] px-5 rounded-xl bg-[#EF4444] text-white text-xs sm:text-sm font-semibold inline-flex items-center gap-1.5 hover:opacity-95 disabled:opacity-60 active:scale-[0.98] transition-all cursor-pointer"
            >
              {submitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Invio...</span>
                </>
              ) : (
                <>
                  <Flag className="w-3.5 h-3.5" strokeWidth={2.25} />
                  <span>Invia segnalazione</span>
                </>
              )}
            </button>
          </div>
        </form>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
