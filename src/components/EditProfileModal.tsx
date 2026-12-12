import React, { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Camera, Check, Loader2, Trash2, X } from 'lucide-react';
import { UpdateProfilePatch } from '../hooks/useAuthStore';
import { AVATAR_GRADIENT_PRESETS, UserAccount } from '../types';
import { compressAvatarFile } from '../utils/imageUtils';
import { UserAvatar } from './UserAvatar';

interface EditProfileModalProps {
  open: boolean;
  user: UserAccount | null;
  onSave: (patch: UpdateProfilePatch) => void;
  onClose: () => void;
}

export const EditProfileModal: React.FC<EditProfileModalProps> = ({
  open,
  user,
  onSave,
  onClose,
}) => {
  const [name, setName] = useState(user?.name ?? '');
  const [role, setRole] = useState(user?.role ?? '');
  const [avatarUrl, setAvatarUrl] = useState<string | undefined>(user?.avatarUrl);
  const [avatarGradient, setAvatarGradient] = useState<string>(user?.avatarGradient ?? 'cobalt');
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!open || !user) return;
    setName(user.name);
    setRole(user.role);
    setAvatarUrl(user.avatarUrl);
    setAvatarGradient(user.avatarGradient ?? 'cobalt');
    setError(null);
  }, [open, user]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    setError(null);
    try {
      const result = await compressAvatarFile(file, 240, 0.82);
      setAvatarUrl(result.dataUrl);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Errore nel caricamento della foto profilo.');
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setError('Inserisci il tuo nome.');
      return;
    }
    onSave({
      name: name.trim(),
      role: role.trim() || 'Lettore e contributore indipendente',
      avatarUrl: avatarUrl ?? null,
      avatarGradient,
    });
    onClose();
  };

  return (
    <AnimatePresence>
      {open && user && (
        <motion.div
          role="dialog"
          aria-modal="true"
          aria-labelledby="edit-profile-title"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18 }}
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50 backdrop-blur-md p-0 sm:p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) onClose();
          }}
        >
          <motion.div
            initial={{ opacity: 0, y: 26, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 18, scale: 0.97 }}
            transition={{ type: 'spring', stiffness: 380, damping: 32 }}
            className="w-full sm:max-w-md rounded-t-3xl sm:rounded-3xl liquid-glass-sheet overflow-hidden max-h-[92dvh] overflow-y-auto pb-safe"
          >
        <div className="pt-2.5 pb-1 flex justify-center">
          <span
            aria-hidden="true"
            className="w-10 h-1.5 rounded-full bg-black/15 dark:bg-white/25"
          />
        </div>

        <div className="px-6 pt-2.5 pb-4 border-b border-black/5 dark:border-white/10 flex items-center justify-between gap-3">
          <h2
            id="edit-profile-title"
            className="text-lg font-bold tracking-tight text-[#111111] dark:text-[#F5F5F5]"
          >
            Modifica Profilo
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Chiudi modifica profilo"
            className="w-9 h-9 rounded-full bg-black/5 dark:bg-white/10 flex items-center justify-center text-[#666666] dark:text-[#9A9A9A] hover:text-[#111111] dark:hover:text-[#F5F5F5] active:scale-[0.95] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-5">
          {/* Avatar Preview + Upload */}
          <div className="flex flex-col items-center gap-3.5">
            <div className="relative">
              <UserAvatar
                name={name || user.name}
                avatarUrl={avatarUrl}
                avatarGradient={avatarGradient}
                sizeClassName="w-24 h-24"
                textClassName="text-2xl"
                roundedClassName="rounded-3xl shadow-md"
              />
              {avatarUrl && (
                <button
                  type="button"
                  onClick={() => setAvatarUrl(undefined)}
                  aria-label="Rimuovi foto profilo"
                  className="absolute -top-2 -right-2 w-7 h-7 rounded-full bg-[#EF4444] text-white flex items-center justify-center shadow-sm active:scale-[0.95] cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={(e) => void handleFileChange(e)}
              className="hidden"
              id="edit-profile-avatar-upload"
            />
            <label
              htmlFor="edit-profile-avatar-upload"
              className="min-h-[38px] px-4 rounded-full liquid-glass text-xs font-semibold text-[#111111] dark:text-[#F5F5F5] inline-flex items-center gap-2 active:scale-[0.98] cursor-pointer"
            >
              {uploading ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin text-[#84CC16] dark:text-[#A3E635]" />
                  <span>Ottimizzazione...</span>
                </>
              ) : (
                <>
                  <Camera className="w-3.5 h-3.5 text-[#84CC16] dark:text-[#A3E635]" />
                  <span>{avatarUrl ? 'Cambia foto' : 'Carica foto profilo'}</span>
                </>
              )}
            </label>
          </div>

          {/* 6 Editorial Gradient Presets */}
          <div className="space-y-2">
            <p className="text-xs font-semibold text-[#666666] dark:text-[#9A9A9A]">
              Stile monogramma
            </p>
            <div className="grid grid-cols-6 gap-2">
              {AVATAR_GRADIENT_PRESETS.map((preset) => {
                const selected = !avatarUrl && avatarGradient === preset.id;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => {
                      setAvatarUrl(undefined);
                      setAvatarGradient(preset.id);
                    }}
                    aria-label={preset.label}
                    aria-pressed={selected}
                    className={`aspect-square rounded-2xl ${preset.className} text-xs font-bold flex items-center justify-center active:scale-[0.95] transition-all cursor-pointer ${
                      selected
                        ? 'ring-2 ring-[#84CC16] dark:ring-[#BEF264] ring-offset-2 ring-offset-white dark:ring-offset-[#151515]'
                        : 'opacity-80 hover:opacity-100'
                    }`}
                  >
                    {selected && <Check className="w-4 h-4" strokeWidth={2.75} />}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="space-y-3">
            <div className="space-y-1">
              <label
                htmlFor="edit-profile-name"
                className="text-xs font-semibold text-[#666666] dark:text-[#9A9A9A]"
              >
                Nome e cognome
              </label>
              <input
                id="edit-profile-name"
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full min-h-[44px] px-4 rounded-xl bg-white/85 dark:bg-[#1A1A1A] border border-black/10 dark:border-white/10 text-sm text-[#111111] dark:text-[#F5F5F5] focus:outline-none focus:ring-2 focus:ring-[#84CC16]/50"
              />
            </div>

            <div className="space-y-1">
              <label
                htmlFor="edit-profile-role"
                className="text-xs font-semibold text-[#666666] dark:text-[#9A9A9A]"
              >
                Bio / Ruolo
              </label>
              <input
                id="edit-profile-role"
                type="text"
                value={role}
                onChange={(e) => setRole(e.target.value)}
                placeholder="es. Lettore e cronista urbano"
                className="w-full min-h-[44px] px-4 rounded-xl bg-white/85 dark:bg-[#1A1A1A] border border-black/10 dark:border-white/10 text-sm text-[#111111] dark:text-[#F5F5F5] placeholder:text-[#666666] dark:placeholder:text-[#9A9A9A] focus:outline-none focus:ring-2 focus:ring-[#84CC16]/50"
              />
            </div>
          </div>

          {error && (
            <p role="alert" className="text-xs font-medium text-[#EF4444]">
              {error}
            </p>
          )}

          <button
            type="submit"
            className="w-full min-h-[48px] rounded-full bg-[#BEF264] text-[#111111] text-sm font-semibold shadow-sm hover:opacity-95 active:scale-[0.98] transition-all duration-150 cursor-pointer"
          >
            Salva modifiche
          </button>
        </form>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
