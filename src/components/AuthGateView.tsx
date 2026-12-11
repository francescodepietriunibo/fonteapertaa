import React, { useState } from 'react';
import { CheckCircle2, Loader2, ShieldCheck } from 'lucide-react';
import { AuthActionResult, RegisterInput } from '../hooks/useAuthStore';
import { BrandIcon } from './BrandMark';
import { ThemeMoonIcon, ThemeSunIcon } from './AppIcons';

interface AuthGateViewProps {
  isDark: boolean;
  onToggleTheme: () => void;
  externalError: string | null;
  onClearExternalError: () => void;
  onLogin: (email: string, password: string) => Promise<AuthActionResult>;
  onRegister: (input: RegisterInput) => Promise<AuthActionResult>;
}

export const AuthGateView: React.FC<AuthGateViewProps> = ({
  isDark,
  onToggleTheme,
  externalError,
  onClearExternalError,
  onLogin,
  onRegister,
}) => {
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [name, setName] = useState('');
  const [handle, setHandle] = useState('');
  const [role, setRole] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const visibleError = error || externalError;

  const switchMode = (next: 'login' | 'register') => {
    setMode(next);
    setError(null);
    setNotice(null);
    onClearExternalError();
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    setError(null);
    setNotice(null);
    onClearExternalError();
    setSubmitting(true);

    try {
      if (mode === 'login') {
        const res = await onLogin(email, password);
        if (!res.ok) {
          setError(res.error);
        }
        return;
      }

      const res = await onRegister({ name, handle, role, email, password });
      if (!res.ok) {
        setError(res.error);
        return;
      }
      if (res.notice) {
        setNotice(res.notice);
        setMode('login');
        setPassword('');
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-[100dvh] flex flex-col text-[#111111] dark:text-[#F5F5F5]">
      {/* Minimal Top Bar */}
      <header className="w-full pt-safe">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 h-[64px] flex items-center justify-between gap-3">
          <div className="inline-flex items-center gap-2.5">
            <BrandIcon size={30} roundedClassName="rounded-[8px]" />
            <span className="text-[19px] tracking-[-0.02em] leading-none text-[#111111] dark:text-[#F5F5F5]">
              <span className="font-bold">Fonte</span>
              <span className="font-normal opacity-85"> Aperta</span>
            </span>
          </div>

          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={isDark ? 'Passa alla modalità chiara' : 'Passa alla modalità scura'}
            aria-pressed={isDark}
            className="w-[44px] h-[44px] rounded-full liquid-glass-control text-[#111111] dark:text-[#BEF264] hover:opacity-90 active:scale-[0.97] ios-spring-nav transition-all duration-150 inline-flex items-center justify-center cursor-pointer"
          >
            {isDark ? (
              <ThemeSunIcon className="w-[20px] h-[20px]" />
            ) : (
              <ThemeMoonIcon className="w-[20px] h-[20px]" />
            )}
          </button>
        </div>
      </header>

      {/* Full-Screen Centered Email & Password Auth Gate */}
      <main className="flex-1 flex items-center justify-center px-4 sm:px-6 py-8 pb-safe">
        <div className="w-full max-w-[420px] space-y-6">
          {/* Editorial Intro */}
          <div className="text-center space-y-2.5">
            <div className="inline-flex justify-center">
              <BrandIcon size={54} roundedClassName="rounded-[15px] shadow-md" />
            </div>
            <h1 className="text-[28px] sm:text-[32px] font-bold tracking-[-0.025em] leading-[1.12] text-[#111111] dark:text-[#F5F5F5]">
              {mode === 'login' ? 'Accedi a Fonte Aperta' : 'Crea il tuo account'}
            </h1>
            <p className="text-sm text-[#666666] dark:text-[#9A9A9A] max-w-sm mx-auto leading-relaxed">
              Quotidiano collaborativo indipendente. Accedi con la tua email per leggere, verificare le fonti primarie e pubblicare articoli.
            </p>
          </div>

          {/* Liquid Glass Auth Card */}
          <section className="rounded-3xl liquid-glass-sheet p-5 sm:p-6 space-y-5">
            {/* Sliding Liquid Glass Segmented Switch: Accedi / Registrati */}
            <div
              role="tablist"
              aria-label="Modalità di autenticazione"
              className="relative grid grid-cols-2 p-1 rounded-full bg-black/5 dark:bg-white/10"
            >
              <span
                aria-hidden="true"
                className="pointer-events-none absolute top-1 bottom-1 left-1 w-[calc(50%-4px)] rounded-full bg-[#111111] dark:bg-[#F5F5F5] shadow-sm transition-transform duration-300 ios-spring-capsule"
                style={{
                  transform:
                    mode === 'register' ? 'translate3d(100%, 0, 0)' : 'translate3d(0, 0, 0)',
                }}
              />
              <button
                type="button"
                role="tab"
                aria-selected={mode === 'login'}
                onClick={() => switchMode('login')}
                className={`relative z-10 min-h-[42px] rounded-full text-sm font-semibold transition-colors duration-200 cursor-pointer ${
                  mode === 'login'
                    ? 'text-white dark:text-[#111111]'
                    : 'text-[#666666] dark:text-[#9A9A9A]'
                }`}
              >
                Accedi
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={mode === 'register'}
                onClick={() => switchMode('register')}
                className={`relative z-10 min-h-[42px] rounded-full text-sm font-semibold transition-colors duration-200 cursor-pointer ${
                  mode === 'register'
                    ? 'text-white dark:text-[#111111]'
                    : 'text-[#666666] dark:text-[#9A9A9A]'
                }`}
              >
                Registrati
              </button>
            </div>

            {/* Email & Password Form */}
            <form onSubmit={(e) => void handleSubmit(e)} className="space-y-3.5">
              {mode === 'register' && (
                <>
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Nome e cognome"
                    aria-label="Nome e cognome"
                    autoComplete="name"
                    className="w-full min-h-[48px] px-4 rounded-xl bg-white/85 dark:bg-[#1A1A1A] border border-black/10 dark:border-white/10 text-sm text-[#111111] dark:text-[#F5F5F5] placeholder:text-[#666666] dark:placeholder:text-[#9A9A9A] focus:outline-none focus:ring-2 focus:ring-[#BEF264]/60"
                  />

                  <div className="grid grid-cols-2 gap-2.5">
                    <input
                      type="text"
                      value={handle}
                      onChange={(e) => setHandle(e.target.value)}
                      placeholder="Handle (@nome)"
                      aria-label="Handle autore"
                      autoComplete="username"
                      className="w-full min-h-[48px] px-3.5 rounded-xl bg-white/85 dark:bg-[#1A1A1A] border border-black/10 dark:border-white/10 text-sm text-[#111111] dark:text-[#F5F5F5] placeholder:text-[#666666] dark:placeholder:text-[#9A9A9A] focus:outline-none focus:ring-2 focus:ring-[#BEF264]/60"
                    />
                    <input
                      type="text"
                      value={role}
                      onChange={(e) => setRole(e.target.value)}
                      placeholder="Qualifica (es. Cronista)"
                      aria-label="Qualifica o ruolo"
                      className="w-full min-h-[48px] px-3.5 rounded-xl bg-white/85 dark:bg-[#1A1A1A] border border-black/10 dark:border-white/10 text-sm text-[#111111] dark:text-[#F5F5F5] placeholder:text-[#666666] dark:placeholder:text-[#9A9A9A] focus:outline-none focus:ring-2 focus:ring-[#BEF264]/60"
                    />
                  </div>
                </>
              )}

              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Indirizzo email"
                aria-label="Indirizzo email"
                autoComplete="email"
                required
                className="w-full min-h-[48px] px-4 rounded-xl bg-white/85 dark:bg-[#1A1A1A] border border-black/10 dark:border-white/10 text-sm text-[#111111] dark:text-[#F5F5F5] placeholder:text-[#666666] dark:placeholder:text-[#9A9A9A] focus:outline-none focus:ring-2 focus:ring-[#BEF264]/60"
              />

              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder={
                  mode === 'register' ? 'Password (minimo 6 caratteri)' : 'Password'
                }
                aria-label="Password"
                autoComplete={mode === 'register' ? 'new-password' : 'current-password'}
                required
                className="w-full min-h-[48px] px-4 rounded-xl bg-white/85 dark:bg-[#1A1A1A] border border-black/10 dark:border-white/10 text-sm text-[#111111] dark:text-[#F5F5F5] placeholder:text-[#666666] dark:placeholder:text-[#9A9A9A] focus:outline-none focus:ring-2 focus:ring-[#BEF264]/60"
              />

              {visibleError && (
                <div
                  role="alert"
                  className="rounded-xl bg-[#EF4444]/10 border border-[#EF4444]/25 px-3.5 py-2.5 text-xs font-medium text-[#EF4444] leading-relaxed"
                >
                  {visibleError}
                </div>
              )}

              {notice && (
                <div
                  role="status"
                  className="rounded-xl bg-[#BEF264]/30 dark:bg-[#BEF264]/15 border border-[#84CC16]/35 px-3.5 py-2.5 text-xs font-medium text-[#111111] dark:text-[#F5F5F5] flex items-start gap-2 leading-relaxed"
                >
                  <CheckCircle2 className="w-4 h-4 text-[#4D7C0F] dark:text-[#BEF264] shrink-0 mt-0.5" />
                  <span>{notice}</span>
                </div>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="w-full min-h-[50px] rounded-full bg-[#BEF264] text-[#111111] text-sm font-semibold shadow-sm hover:opacity-95 active:scale-[0.98] disabled:opacity-65 disabled:pointer-events-none transition-all duration-150 inline-flex items-center justify-center gap-2 cursor-pointer mt-1"
              >
                {submitting ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>
                      {mode === 'login' ? 'Accesso in corso...' : 'Creazione account...'}
                    </span>
                  </>
                ) : (
                  <span>
                    {mode === 'login' ? 'Accedi' : 'Crea account gratuito'}
                  </span>
                )}
              </button>
            </form>
          </section>

          <p className="text-center text-xs text-[#666666] dark:text-[#9A9A9A] inline-flex items-center justify-center gap-1.5 w-full">
            <ShieldCheck className="w-3.5 h-3.5 text-[#84CC16] dark:text-[#BEF264] shrink-0" />
            <span>Zero pubblicità · Zero paywall · Accesso protetto</span>
          </p>
        </div>
      </main>
    </div>
  );
};
