import React, { useEffect, useState } from 'react';
import { BadgeCheck, Loader2, UserCheck, X } from 'lucide-react';
import { AuthActionResult, RegisterInput } from '../hooks/useAuthStore';
import { UserAccount } from '../types';

interface AuthModalProps {
  open: boolean;
  reason?: string;
  onClose: () => void;
  onLogin: (
    emailOrHandle: string,
    password: string
  ) => Promise<AuthActionResult> | AuthActionResult;
  onRegister: (input: RegisterInput) => Promise<AuthActionResult> | AuthActionResult;
  onLoginWithGoogle: () => UserAccount;
  onLoginDemo: () => UserAccount;
  onSuccess: (user: UserAccount) => void;
}

export const AuthModal: React.FC<AuthModalProps> = ({
  open,
  reason = 'Accedi per pubblicare su Fonte Aperta',
  onClose,
  onLogin,
  onRegister,
  onLoginWithGoogle,
  onLoginDemo,
  onSuccess,
}) => {
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [name, setName] = useState('');
  const [handle, setHandle] = useState('');
  const [role, setRole] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    setError(null);
    setSubmitting(true);

    try {
      if (mode === 'login') {
        const res = await onLogin(email, password);
        if (!res.ok) {
          setError(res.error);
          return;
        }
        onSuccess(res.user);
        return;
      }

      const res = await onRegister({ name, handle, role, email, password });
      if (!res.ok) {
        setError(res.error);
        return;
      }
      onSuccess(res.user);
    } finally {
      setSubmitting(false);
    }
  };

  const handleGoogleClick = () => {
    const user = onLoginWithGoogle();
    onSuccess(user);
  };

  const handleDemoClick = () => {
    const demo = onLoginDemo();
    onSuccess(demo);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/45 backdrop-blur-md p-0 sm:p-4 ios-backdrop-enter"
      role="dialog"
      aria-modal="true"
      aria-labelledby="auth-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full sm:max-w-md rounded-t-3xl sm:rounded-3xl liquid-glass-sheet ios-sheet-enter overflow-hidden max-h-[92dvh] overflow-y-auto pb-safe">
        {/* Native iOS Bottom Sheet Grabber Handle */}
        <div className="pt-2.5 pb-1 flex justify-center">
          <span
            aria-hidden="true"
            className="w-10 h-1.5 rounded-full bg-black/15 dark:bg-white/25"
          />
        </div>

        {/* Header */}
        <div className="px-6 pt-3 pb-4 flex items-start justify-between gap-4">
          <div className="space-y-0.5">
            <h2
              id="auth-modal-title"
              className="text-lg font-bold tracking-tight text-[#111111] dark:text-[#F5F5F5] leading-snug"
            >
              {reason}
            </h2>
            <p className="text-xs text-[#666666] dark:text-[#9A9A9A]">
              Account gratuito · Zero pubblicità · Zero paywall
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Chiudi finestra accesso"
            className="w-9 h-9 rounded-full bg-black/5 dark:bg-white/10 flex items-center justify-center text-[#666666] dark:text-[#9A9A9A] hover:text-[#111111] dark:hover:text-[#F5F5F5] active:scale-[0.95] transition-all duration-150 cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="px-6 pb-6 space-y-3.5">
          {/* Official Multicolor "Continua con Google" CTA */}
          <button
            type="button"
            onClick={handleGoogleClick}
            className="w-full min-h-[48px] px-4 rounded-2xl bg-white dark:bg-[#1A1A1A] border border-black/10 dark:border-white/15 shadow-sm hover:bg-black/[0.02] dark:hover:bg-white/[0.06] active:scale-[0.98] transition-all duration-150 flex items-center justify-center gap-3 text-sm font-semibold text-[#111111] dark:text-[#F5F5F5] cursor-pointer"
          >
            <svg viewBox="0 0 24 24" className="w-[18px] h-[18px] shrink-0" aria-hidden="true">
              <path
                fill="#4285F4"
                d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17z"
              />
              <path
                fill="#34A853"
                d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24z"
              />
              <path
                fill="#FBBC05"
                d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14z"
              />
              <path
                fill="#EA4335"
                d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96z"
              />
            </svg>
            <span>Continua con Google</span>
          </button>

          {/* 1-Tap Demo Account CTA */}
          <button
            type="button"
            onClick={handleDemoClick}
            className="w-full min-h-[44px] px-4 rounded-2xl bg-black/5 dark:bg-white/8 border border-black/10 dark:border-white/12 text-[#111111] dark:text-[#F5F5F5] hover:bg-black/8 dark:hover:bg-white/12 active:scale-[0.98] transition-all duration-150 flex items-center justify-between gap-3 cursor-pointer"
          >
            <span className="flex items-center gap-2 text-xs sm:text-sm font-semibold">
              <UserCheck className="w-4 h-4 shrink-0 text-[#84CC16] dark:text-[#A3E635]" />
              <span>Account Demo</span>
            </span>
            <span className="inline-flex items-center gap-1 text-xs text-[#666666] dark:text-[#9A9A9A]">
              <span>@g_ferretti</span>
              <BadgeCheck className="w-3.5 h-3.5 text-[#84CC16] dark:text-[#A3E635]" />
            </span>
          </button>

          <div className="flex items-center gap-3 text-xs text-[#666666] dark:text-[#9A9A9A]">
            <span className="h-px flex-1 bg-black/10 dark:bg-white/10" />
            <span>oppure usa il tuo account</span>
            <span className="h-px flex-1 bg-black/10 dark:bg-white/10" />
          </div>

          {/* Editorial Monochrome Segmented Switch */}
          <div className="grid grid-cols-2 p-1 rounded-full bg-black/5 dark:bg-white/10">
            <button
              type="button"
              onClick={() => {
                setMode('login');
                setError(null);
              }}
              className={`min-h-[38px] rounded-full text-sm font-medium active:scale-[0.98] transition-all duration-150 cursor-pointer ${
                mode === 'login'
                  ? 'bg-[#111111] text-white dark:bg-[#F5F5F5] dark:text-[#111111] shadow-sm'
                  : 'text-[#666666] dark:text-[#9A9A9A]'
              }`}
            >
              Accedi
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('register');
                setError(null);
              }}
              className={`min-h-[38px] rounded-full text-sm font-medium active:scale-[0.98] transition-all duration-150 cursor-pointer ${
                mode === 'register'
                  ? 'bg-[#111111] text-white dark:bg-[#F5F5F5] dark:text-[#111111] shadow-sm'
                  : 'text-[#666666] dark:text-[#9A9A9A]'
              }`}
            >
              Registrati
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-3">
            {mode === 'register' && (
              <>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Nome e cognome (es. Luca Bianchi)"
                  aria-label="Nome e cognome"
                  className="w-full min-h-[46px] px-4 rounded-xl bg-white/85 dark:bg-[#1A1A1A] border border-black/10 dark:border-white/10 text-sm text-[#111111] dark:text-[#F5F5F5] placeholder:text-[#666666] dark:placeholder:text-[#9A9A9A] focus:outline-none focus:ring-2 focus:ring-[#84CC16]/50"
                />

                <div className="grid grid-cols-2 gap-2.5">
                  <input
                    type="text"
                    value={handle}
                    onChange={(e) => setHandle(e.target.value)}
                    placeholder="Handle (@nome)"
                    aria-label="Handle autore"
                    className="w-full min-h-[46px] px-3.5 rounded-xl bg-white/85 dark:bg-[#1A1A1A] border border-black/10 dark:border-white/10 text-sm text-[#111111] dark:text-[#F5F5F5] placeholder:text-[#666666] dark:placeholder:text-[#9A9A9A] focus:outline-none focus:ring-2 focus:ring-[#84CC16]/50"
                  />
                  <input
                    type="text"
                    value={role}
                    onChange={(e) => setRole(e.target.value)}
                    placeholder="Qualifica (es. Cronista)"
                    aria-label="Bio o qualifica"
                    className="w-full min-h-[46px] px-3.5 rounded-xl bg-white/85 dark:bg-[#1A1A1A] border border-black/10 dark:border-white/10 text-sm text-[#111111] dark:text-[#F5F5F5] placeholder:text-[#666666] dark:placeholder:text-[#9A9A9A] focus:outline-none focus:ring-2 focus:ring-[#84CC16]/50"
                  />
                </div>
              </>
            )}

            <input
              type={mode === 'register' ? 'email' : 'text'}
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder={mode === 'register' ? 'Email' : 'Email o handle (es. demo@fonteaperta.it)'}
              aria-label="Email o handle"
              className="w-full min-h-[46px] px-4 rounded-xl bg-white/85 dark:bg-[#1A1A1A] border border-black/10 dark:border-white/10 text-sm text-[#111111] dark:text-[#F5F5F5] placeholder:text-[#666666] dark:placeholder:text-[#9A9A9A] focus:outline-none focus:ring-2 focus:ring-[#84CC16]/50"
            />

            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Password"
              aria-label="Password"
              className="w-full min-h-[46px] px-4 rounded-xl bg-white/85 dark:bg-[#1A1A1A] border border-black/10 dark:border-white/10 text-sm text-[#111111] dark:text-[#F5F5F5] placeholder:text-[#666666] dark:placeholder:text-[#9A9A9A] focus:outline-none focus:ring-2 focus:ring-[#84CC16]/50"
            />

            {error && (
              <p role="alert" className="text-xs font-medium text-[#EF4444] px-1">
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="w-full min-h-[48px] rounded-full bg-[#BEF264] text-[#111111] text-sm font-semibold shadow-sm hover:opacity-95 active:scale-[0.98] disabled:opacity-65 disabled:pointer-events-none transition-all duration-150 inline-flex items-center justify-center gap-2 cursor-pointer mt-1"
            >
              {submitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>{mode === 'login' ? 'Accesso in corso...' : 'Creazione account...'}</span>
                </>
              ) : (
                <span>{mode === 'login' ? 'Accedi a Fonte Aperta' : 'Crea account gratuito'}</span>
              )}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};
