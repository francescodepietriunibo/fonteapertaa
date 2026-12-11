import React, { useEffect, useState } from 'react';
import { BadgeCheck, UserCheck, X } from 'lucide-react';
import { RegisterInput } from '../hooks/useAuthStore';
import { UserAccount } from '../types';

interface AuthModalProps {
  open: boolean;
  reason?: string;
  onClose: () => void;
  onLogin: (
    emailOrHandle: string,
    password: string
  ) => { ok: true; user: UserAccount } | { ok: false; error: string };
  onRegister: (
    input: RegisterInput
  ) => { ok: true; user: UserAccount } | { ok: false; error: string };
  onLoginDemo: () => UserAccount;
  onSuccess: (user: UserAccount) => void;
}

export const AuthModal: React.FC<AuthModalProps> = ({
  open,
  reason = 'Accedi per pubblicare su Fonte Aperta',
  onClose,
  onLogin,
  onRegister,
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

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (mode === 'login') {
      const res = onLogin(email, password);
      if (!res.ok) {
        setError(res.error);
        return;
      }
      onSuccess(res.user);
      return;
    }

    const res = onRegister({ name, handle, role, email, password });
    if (!res.ok) {
      setError(res.error);
      return;
    }
    onSuccess(res.user);
  };

  const handleDemoClick = () => {
    const demo = onLoginDemo();
    onSuccess(demo);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/45 backdrop-blur-md p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="auth-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full sm:max-w-md rounded-t-3xl sm:rounded-3xl liquid-glass-sheet overflow-hidden max-h-[92dvh] overflow-y-auto pb-safe">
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
              className="text-lg font-bold tracking-tight text-[#1D1D1F] dark:text-[#F5F5F7] leading-snug"
            >
              {reason}
            </h2>
            <p className="text-xs text-[#6E6E73] dark:text-[#8E8E93]">
              Account gratuito · Zero pubblicità · Zero paywall
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Chiudi finestra accesso"
            className="w-9 h-9 rounded-full bg-black/5 dark:bg-white/10 flex items-center justify-center text-[#6E6E73] dark:text-[#8E8E93] hover:text-[#1D1D1F] dark:hover:text-[#F5F5F7] active:scale-[0.95] transition-all duration-150 cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="px-6 pb-6 space-y-4">
          {/* 1-Tap Demo Account CTA */}
          <button
            type="button"
            onClick={handleDemoClick}
            className="w-full min-h-[48px] px-4 rounded-2xl bg-[#007AFF]/10 dark:bg-[#0A84FF]/15 border border-[#007AFF]/25 dark:border-[#0A84FF]/30 text-[#007AFF] dark:text-[#0A84FF] hover:bg-[#007AFF]/15 dark:hover:bg-[#0A84FF]/25 active:scale-[0.98] transition-all duration-150 flex items-center justify-between gap-3 cursor-pointer"
          >
            <span className="flex items-center gap-2.5 text-sm font-semibold">
              <UserCheck className="w-4 h-4 shrink-0" />
              <span>Continua con Account Demo</span>
            </span>
            <span className="inline-flex items-center gap-1 text-xs opacity-85">
              <span>@g_ferretti</span>
              <BadgeCheck className="w-3.5 h-3.5" />
            </span>
          </button>

          <div className="flex items-center gap-3 text-xs text-[#6E6E73] dark:text-[#8E8E93]">
            <span className="h-px flex-1 bg-black/10 dark:bg-white/10" />
            <span>oppure usa il tuo account</span>
            <span className="h-px flex-1 bg-black/10 dark:bg-white/10" />
          </div>

          {/* iOS Segmented Switch */}
          <div className="grid grid-cols-2 p-1 rounded-full bg-black/5 dark:bg-white/10">
            <button
              type="button"
              onClick={() => {
                setMode('login');
                setError(null);
              }}
              className={`min-h-[38px] rounded-full text-sm font-medium active:scale-[0.98] transition-all duration-150 cursor-pointer ${
                mode === 'login'
                  ? 'bg-white dark:bg-[#2C2C2E] text-[#1D1D1F] dark:text-[#F5F5F7] shadow-sm'
                  : 'text-[#6E6E73] dark:text-[#8E8E93]'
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
                  ? 'bg-white dark:bg-[#2C2C2E] text-[#1D1D1F] dark:text-[#F5F5F7] shadow-sm'
                  : 'text-[#6E6E73] dark:text-[#8E8E93]'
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
                  className="w-full min-h-[46px] px-4 rounded-xl bg-white/80 dark:bg-[#1C1C1E] border border-black/10 dark:border-white/10 text-sm text-[#1D1D1F] dark:text-[#F5F5F7] placeholder:text-[#6E6E73] dark:placeholder:text-[#8E8E93] focus:outline-none focus:ring-2 focus:ring-[#007AFF]/40"
                />

                <div className="grid grid-cols-2 gap-2.5">
                  <input
                    type="text"
                    value={handle}
                    onChange={(e) => setHandle(e.target.value)}
                    placeholder="Handle (@nome)"
                    aria-label="Handle autore"
                    className="w-full min-h-[46px] px-3.5 rounded-xl bg-white/80 dark:bg-[#1C1C1E] border border-black/10 dark:border-white/10 text-sm text-[#1D1D1F] dark:text-[#F5F5F7] placeholder:text-[#6E6E73] dark:placeholder:text-[#8E8E93] focus:outline-none focus:ring-2 focus:ring-[#007AFF]/40"
                  />
                  <input
                    type="text"
                    value={role}
                    onChange={(e) => setRole(e.target.value)}
                    placeholder="Qualifica (es. Cronista)"
                    aria-label="Bio o qualifica"
                    className="w-full min-h-[46px] px-3.5 rounded-xl bg-white/80 dark:bg-[#1C1C1E] border border-black/10 dark:border-white/10 text-sm text-[#1D1D1F] dark:text-[#F5F5F7] placeholder:text-[#6E6E73] dark:placeholder:text-[#8E8E93] focus:outline-none focus:ring-2 focus:ring-[#007AFF]/40"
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
              className="w-full min-h-[46px] px-4 rounded-xl bg-white/80 dark:bg-[#1C1C1E] border border-black/10 dark:border-white/10 text-sm text-[#1D1D1F] dark:text-[#F5F5F7] placeholder:text-[#6E6E73] dark:placeholder:text-[#8E8E93] focus:outline-none focus:ring-2 focus:ring-[#007AFF]/40"
            />

            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Password"
              aria-label="Password"
              className="w-full min-h-[46px] px-4 rounded-xl bg-white/80 dark:bg-[#1C1C1E] border border-black/10 dark:border-white/10 text-sm text-[#1D1D1F] dark:text-[#F5F5F7] placeholder:text-[#6E6E73] dark:placeholder:text-[#8E8E93] focus:outline-none focus:ring-2 focus:ring-[#007AFF]/40"
            />

            {error && (
              <p role="alert" className="text-xs font-medium text-[#FF3B30] dark:text-[#FF453A] px-1">
                {error}
              </p>
            )}

            <button
              type="submit"
              className="w-full min-h-[48px] rounded-full bg-[#007AFF] dark:bg-[#0A84FF] text-white text-sm font-semibold shadow-sm hover:opacity-95 active:scale-[0.98] transition-all duration-150 cursor-pointer mt-1"
            >
              {mode === 'login' ? 'Accedi a Fonte Aperta' : 'Crea account gratuito'}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};
