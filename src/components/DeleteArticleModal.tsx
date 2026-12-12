import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { AlertCircle, Loader2, Trash2, X } from 'lucide-react';
import { Article } from '../types';

interface DeleteArticleModalProps {
  article: Article | null;
  onConfirm: (article: Article) => Promise<void>;
  onClose: () => void;
}

export const DeleteArticleModal: React.FC<DeleteArticleModalProps> = ({
  article,
  onConfirm,
  onClose,
}) => {
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setError(null);
    setDeleting(false);
  }, [article?.id]);

  useEffect(() => {
    if (!article) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !deleting) onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [article, deleting, onClose]);

  const handleConfirm = async () => {
    if (!article || deleting) return;
    setDeleting(true);
    setError(null);
    try {
      await onConfirm(article);
    } catch (err: unknown) {
      const errObj = err as { message?: unknown; details?: unknown } | null;
      const msg =
        errObj && typeof errObj.message === 'string' && errObj.message.trim()
          ? errObj.message.trim()
          : err instanceof Error && err.message.trim()
          ? err.message.trim()
          : 'Impossibile eliminare l’articolo. Riprova.';
      const details =
        errObj && typeof errObj.details === 'string' && errObj.details.trim()
          ? errObj.details.trim()
          : '';
      setError(details ? `${msg} — ${details}` : msg);
      setDeleting(false);
    }
  };

  return (
    <AnimatePresence>
      {article && (
        <motion.div
          role="dialog"
          aria-modal="true"
          aria-labelledby="delete-article-title"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18 }}
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/55 backdrop-blur-md"
          onClick={(e) => {
            if (e.target === e.currentTarget && !deleting) onClose();
          }}
        >
          <motion.div
            initial={{ opacity: 0, y: 24, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 18, scale: 0.97 }}
            transition={{ type: 'spring', stiffness: 380, damping: 32 }}
            className="w-full sm:max-w-md rounded-t-3xl sm:rounded-3xl liquid-glass-sheet overflow-hidden pb-safe"
          >
        <div className="pt-2.5 pb-1 flex justify-center sm:hidden">
          <span aria-hidden="true" className="w-10 h-1.5 rounded-full bg-black/15 dark:bg-white/25" />
        </div>

        <div className="p-5 sm:p-6 space-y-4">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <span className="w-11 h-11 rounded-2xl bg-[#EF4444]/12 border border-[#EF4444]/20 text-[#EF4444] flex items-center justify-center shrink-0">
                <Trash2 className="w-5 h-5" strokeWidth={2} />
              </span>
              <div className="min-w-0">
                <h2
                  id="delete-article-title"
                  className="text-lg font-bold tracking-tight text-[#111111] dark:text-[#F5F5F5]"
                >
                  Elimina articolo
                </h2>
                <p className="text-xs text-[#666666] dark:text-[#9A9A9A] truncate">
                  {article.title}
                </p>
              </div>
            </div>

            <button
              type="button"
              disabled={deleting}
              onClick={onClose}
              aria-label="Chiudi finestra di conferma"
              className="w-9 h-9 rounded-full bg-black/5 dark:bg-white/10 text-[#111111] dark:text-[#F5F5F5] flex items-center justify-center hover:bg-black/10 dark:hover:bg-white/15 disabled:opacity-40 cursor-pointer shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <p className="text-sm leading-relaxed text-[#444444] dark:text-[#CCCCCC]">
            Sei sicuro di voler eliminare definitivamente questo articolo? L&apos;azione non è
            reversibile.
          </p>

          {error && (
            <div
              role="alert"
              className="rounded-2xl bg-[#EF4444]/10 border border-[#EF4444]/25 px-3.5 py-2.5 text-xs font-medium text-[#DC2626] dark:text-[#F87171] flex items-start gap-2"
            >
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          <div className="pt-1 flex flex-col-reverse sm:flex-row items-stretch sm:items-center justify-end gap-2.5">
            <button
              type="button"
              disabled={deleting}
              onClick={onClose}
              className="min-h-[44px] px-5 rounded-full bg-black/5 dark:bg-white/10 text-sm font-semibold text-[#111111] dark:text-[#F5F5F5] hover:bg-black/10 dark:hover:bg-white/15 disabled:opacity-50 active:scale-[0.98] transition-all cursor-pointer"
            >
              Annulla
            </button>

            <button
              type="button"
              disabled={deleting}
              onClick={() => void handleConfirm()}
              className="min-h-[44px] px-5 rounded-full bg-[#EF4444] text-white text-sm font-semibold shadow-sm hover:bg-[#DC2626] disabled:opacity-65 disabled:pointer-events-none active:scale-[0.98] transition-all inline-flex items-center justify-center gap-2 cursor-pointer"
            >
              {deleting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Eliminazione...</span>
                </>
              ) : (
                <>
                  <Trash2 className="w-4 h-4" strokeWidth={2.1} />
                  <span>Elimina definitivamente</span>
                </>
              )}
            </button>
          </div>
        </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
