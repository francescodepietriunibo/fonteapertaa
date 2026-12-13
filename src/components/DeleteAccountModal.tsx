import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { AlertCircle, AlertTriangle, Loader2, Trash2, X } from 'lucide-react';
import { Button, IconButton } from './Button';

interface DeleteAccountModalProps {
  open: boolean;
  userEmail?: string;
  onConfirm: () => Promise<void>;
  onClose: () => void;
}

export const DeleteAccountModal: React.FC<DeleteAccountModalProps> = ({
  open,
  userEmail,
  onConfirm,
  onClose,
}) => {
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setError(null);
    setDeleting(false);
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !deleting) onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, deleting, onClose]);

  const handleConfirm = async (e: React.FormEvent) => {
    e.preventDefault();
    if (deleting) return;
    setDeleting(true);
    setError(null);
    try {
      await onConfirm();
    } catch (err: unknown) {
      const message =
        err instanceof Error && err.message.trim()
          ? err.message.trim()
          : 'Impossibile eliminare definitivamente l’account. Riprova tra poco.';
      setError(message);
      setDeleting(false);
    }
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          role="dialog"
          aria-modal="true"
          aria-labelledby="delete-account-title"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18 }}
          className="fixed inset-0 z-[65] flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/70 backdrop-blur-md"
          onClick={(e) => {
            if (e.target === e.currentTarget && !deleting) onClose();
          }}
        >
          <motion.div
            initial={{ opacity: 0, y: 24, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 18, scale: 0.97 }}
            transition={{ type: 'spring', stiffness: 380, damping: 32 }}
            className="w-full sm:max-w-md rounded-t-3xl sm:rounded-3xl liquid-glass-sheet border border-red-500/25 overflow-hidden pb-safe"
          >
            <div className="pt-2.5 pb-1 flex justify-center sm:hidden">
              <span
                aria-hidden="true"
                className="w-10 h-1.5 rounded-full bg-black/15 dark:bg-white/25"
              />
            </div>

            <form onSubmit={(e) => void handleConfirm(e)} className="p-5 sm:p-6 space-y-4">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <span className="w-11 h-11 rounded-full bg-red-500/12 border border-red-500/30 text-red-500 dark:text-red-400 flex items-center justify-center shrink-0">
                    <AlertTriangle className="w-5 h-5" strokeWidth={2} />
                  </span>
                  <div className="min-w-0">
                    <h2
                      id="delete-account-title"
                      className="text-lg font-bold tracking-tight text-[#111111] dark:text-[#F5F5F5]"
                    >
                      Elimina account
                    </h2>
                    {userEmail && (
                      <p className="text-xs text-[#666666] dark:text-[#9A9A9A] truncate">
                        {userEmail}
                      </p>
                    )}
                  </div>
                </div>

                <IconButton
                  variant="secondary"
                  size="md"
                  disabled={deleting}
                  onClick={onClose}
                  aria-label="Chiudi finestra di conferma"
                >
                  <X className="w-[18px] h-[18px] shrink-0" strokeWidth={2} />
                </IconButton>
              </div>

              <div className="rounded-2xl bg-red-500/[0.07] border border-red-500/20 p-4 text-sm leading-relaxed text-[#444444] dark:text-[#D4D4D8]">
                Sei sicuro? Tutti i tuoi dati personali, le preferenze e il tuo profilo verranno
                eliminati in modo{' '}
                <strong className="font-semibold text-red-600 dark:text-red-400">
                  irreversibile
                </strong>
                .
              </div>

              {error && (
                <div
                  role="alert"
                  className="rounded-2xl bg-red-500/10 border border-red-500/25 px-3.5 py-2.5 text-xs font-medium text-red-600 dark:text-red-400 flex items-start gap-2"
                >
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{error}</span>
                </div>
              )}

              <div className="pt-1 flex flex-col-reverse sm:flex-row items-stretch sm:items-center justify-end gap-2.5">
                <Button
                  variant="secondary"
                  size="lg"
                  disabled={deleting}
                  onClick={onClose}
                >
                  Annulla
                </Button>

                <Button
                  type="submit"
                  variant="danger"
                  size="lg"
                  disabled={deleting}
                >
                  {deleting ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>Eliminazione...</span>
                    </>
                  ) : (
                    <>
                      <Trash2 className="w-4 h-4" strokeWidth={2.1} />
                      <span>Conferma eliminazione</span>
                    </>
                  )}
                </Button>
              </div>
            </form>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
