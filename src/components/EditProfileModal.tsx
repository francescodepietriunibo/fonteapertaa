import React, { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { AlertCircle, Camera, Check, Loader2, Trash2, X } from 'lucide-react';
import { AuthActionResult, UpdateProfilePatch } from '../hooks/useAuthStore';
import { AVATAR_GRADIENT_PRESETS, UserAccount } from '../types';
import { UserAvatar } from './UserAvatar';
import { Button, IconButton, getButtonClasses } from './Button';

interface EditProfileModalProps {
  open: boolean;
  user: UserAccount | null;
  onUploadAvatar: (file: File) => Promise<AuthActionResult>;
  onSave: (patch: UpdateProfilePatch) => Promise<AuthActionResult>;
  onClose: () => void;
}

export const EditProfileModal: React.FC<EditProfileModalProps> = ({
  open,
  user,
  onUploadAvatar,
  onSave,
  onClose,
}) => {
  const [name, setName] = useState(user?.name ?? '');
  const [role, setRole] = useState(user?.role ?? '');
  const [avatarUrl, setAvatarUrl] = useState<string | undefined>(user?.avatarUrl);
  const [avatarGradient, setAvatarGradient] = useState<string>(user?.avatarGradient ?? 'cobalt');
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [avatarSuccess, setAvatarSuccess] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!open || !user) return;
    setName(user.name);
    setRole(user.role);
    setAvatarUrl(user.avatarUrl);
    setAvatarGradient(user.avatarGradient ?? 'cobalt');
    setError(null);
    setAvatarSuccess(null);
    setSaving(false);
  }, [open, user]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !uploading && !saving) onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, uploading, saving, onClose]);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (fileInputRef.current) fileInputRef.current.value = '';
    if (!file || uploading) return;

    setUploading(true);
    setError(null);
    setAvatarSuccess(null);
    try {
      const result = await onUploadAvatar(file);
      if (!result.ok) {
        setError(result.error);
        return;
      }
      setAvatarUrl(result.user?.avatarUrl);
      setAvatarSuccess('Foto profilo caricata e salvata.');
    } catch (err) {
      setError(
        err instanceof Error && err.message.trim()
          ? err.message.trim()
          : 'Errore nel caricamento della foto profilo.'
      );
    } finally {
      setUploading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (saving || uploading) return;
    if (!name.trim()) {
      setError('Inserisci il tuo nome.');
      return;
    }

    setSaving(true);
    setError(null);
    try {
      const result = await onSave({
        name: name.trim(),
        role: role.trim() || 'Lettore e contributore indipendente',
        avatarUrl: avatarUrl ?? null,
        avatarGradient,
      });
      if (!result.ok) {
        setError(result.error);
        return;
      }
      onClose();
    } catch (err) {
      setError(
        err instanceof Error && err.message.trim()
          ? err.message.trim()
          : 'Impossibile salvare le modifiche al profilo.'
      );
    } finally {
      setSaving(false);
    }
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
          <IconButton
            variant="secondary"
            size="md"
            onClick={onClose}
            aria-label="Chiudi modifica profilo"
          >
            <X className="w-[18px] h-[18px] shrink-0" strokeWidth={2} />
          </IconButton>
        </div>

        <form onSubmit={(e) => void handleSubmit(e)} className="p-6 space-y-5">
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
                <IconButton
                  variant="danger"
                  size="sm"
                  disabled={uploading || saving}
                  onClick={() => {
                    setAvatarUrl(undefined);
                    setAvatarSuccess(null);
                  }}
                  aria-label="Rimuovi foto profilo"
                  className="absolute -top-2 -right-2 !w-7 !h-7"
                >
                  <Trash2 className="w-3.5 h-3.5 shrink-0" strokeWidth={2} />
                </IconButton>
              )}
            </div>

            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              disabled={uploading || saving}
              onChange={(e) => void handleFileChange(e)}
              className="hidden"
              id="edit-profile-avatar-upload"
            />
            <label
              htmlFor="edit-profile-avatar-upload"
              className={`${getButtonClasses('secondary', 'sm')} ${
                uploading || saving ? 'opacity-50 pointer-events-none' : ''
              }`}
            >
              {uploading ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin text-[#65A30D] dark:text-[#c4f82a]" />
                  <span>Caricamento su Storage...</span>
                </>
              ) : (
                <>
                  <Camera className="w-3.5 h-3.5 text-[#65A30D] dark:text-[#c4f82a]" />
                  <span>{avatarUrl ? 'Cambia foto' : 'Carica foto profilo'}</span>
                </>
              )}
            </label>

            {avatarSuccess && (
              <p
                role="status"
                className="text-xs font-medium text-[#4D7C0F] dark:text-[#c4f82a] inline-flex items-center gap-1.5"
              >
                <Check className="w-3.5 h-3.5 shrink-0" strokeWidth={2.5} />
                <span>{avatarSuccess}</span>
              </p>
            )}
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
            <div
              role="alert"
              className="rounded-2xl bg-red-500/10 border border-red-500/25 px-3.5 py-2.5 text-xs font-medium text-red-600 dark:text-red-400 flex items-start gap-2"
            >
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span className="leading-relaxed">{error}</span>
            </div>
          )}

          <Button
            type="submit"
            variant="primary"
            size="xl"
            disabled={uploading || saving}
            className="w-full"
          >
            {saving ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Salvataggio...</span>
              </>
            ) : (
              <span>Salva modifiche</span>
            )}
          </Button>
        </form>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
