import React, { useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Camera,
  Check,
  Loader2,
  MapPin,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { AuthActionResult, RegisterInput, UpdateProfilePatch } from '../hooks/useAuthStore';
import {
  AVATAR_GRADIENT_PRESETS,
  LOCAL_TAGS,
  ReaderPreferences,
  UserAccount,
} from '../types';
import { compressAvatarFile } from '../utils/imageUtils';
import { BrandIcon } from './BrandMark';
import { UserAvatar } from './UserAvatar';

interface WelcomeOnboardingModalProps {
  open: boolean;
  currentUser: UserAccount | null;
  preferences: ReaderPreferences;
  onLoginWithGoogle: () => UserAccount;
  onLogin: (
    emailOrHandle: string,
    password: string
  ) => Promise<AuthActionResult> | AuthActionResult;
  onRegister: (input: RegisterInput) => Promise<AuthActionResult> | AuthActionResult;
  onUpdateProfile: (patch: UpdateProfilePatch) => void;
  onSetHomeLocation: (location: string | null) => void;
  onToggleTopic: (topic: string) => void;
  onComplete: () => void;
  onSkip: () => void;
}

const ONBOARDING_TOPICS = [
  'Attualità',
  'Tecnologia',
  'Economia',
  'Cultura',
  'Scienza',
  'Sport',
] as const;

const GoogleLogoIcon: React.FC = () => (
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
);

export const WelcomeOnboardingModal: React.FC<WelcomeOnboardingModalProps> = ({
  open,
  currentUser,
  preferences,
  onLoginWithGoogle,
  onLogin,
  onRegister,
  onUpdateProfile,
  onSetHomeLocation,
  onToggleTopic,
  onComplete,
  onSkip,
}) => {
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [authMode, setAuthMode] = useState<'register' | 'login'>('register');

  // Step 1 form state
  const [name, setName] = useState('');
  const [handle, setHandle] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  // Step 2 profile customization state
  const [bioRole, setBioRole] = useState('Lettore e cronista urbano');
  const [avatarUrl, setAvatarUrl] = useState<string | undefined>(undefined);
  const [avatarGradient, setAvatarGradient] = useState<string>('cobalt');
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  if (!open) return null;

  const hydrateStep2FromUser = (user: UserAccount) => {
    setBioRole(user.role || 'Lettore e cronista urbano');
    setAvatarUrl(user.avatarUrl);
    setAvatarGradient(user.avatarGradient || 'cobalt');
  };

  const handleGoogleContinue = () => {
    setError(null);
    const user = onLoginWithGoogle();
    hydrateStep2FromUser(user);
    setStep(2);
  };

  const handleStep1Submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    setError(null);
    setSubmitting(true);

    try {
      if (authMode === 'login') {
        const res = await onLogin(email, password);
        if (!res.ok) {
          setError(res.error);
          return;
        }
        hydrateStep2FromUser(res.user);
        setStep(2);
        return;
      }

      const res = await onRegister({
        name,
        handle,
        role: 'Lettore e cronista urbano',
        email,
        password,
      });
      if (!res.ok) {
        setError(res.error);
        return;
      }
      hydrateStep2FromUser(res.user);
      setStep(2);
    } finally {
      setSubmitting(false);
    }
  };

  const handleAvatarUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingAvatar(true);
    setError(null);
    try {
      const result = await compressAvatarFile(file, 240, 0.82);
      setAvatarUrl(result.dataUrl);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Errore nel caricamento della foto profilo.');
    } finally {
      setUploadingAvatar(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleStep2Continue = () => {
    onUpdateProfile({
      role: bioRole.trim() || 'Lettore e cronista urbano',
      avatarUrl: avatarUrl ?? null,
      avatarGradient,
    });
    setStep(3);
  };

  const activeName = currentUser?.name || name || 'Lettore';
  const selectedCityPill = preferences.homeLocation ?? 'Italia';

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="onboarding-title"
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/45 backdrop-blur-xl p-0 sm:p-4 ios-backdrop-enter"
    >
      <div className="w-full sm:max-w-lg h-[96dvh] sm:h-auto sm:max-h-[90dvh] flex flex-col rounded-t-3xl sm:rounded-3xl liquid-glass-sheet ios-sheet-enter overflow-hidden pb-safe">
        {/* Top Grabber & Step Progress Bar */}
        <div className="px-6 pt-3 pb-3 border-b border-black/5 dark:border-white/10 space-y-3 shrink-0">
          <div className="flex justify-center">
            <span
              aria-hidden="true"
              className="w-10 h-1.5 rounded-full bg-black/15 dark:bg-white/25"
            />
          </div>

          <div className="flex items-center justify-between gap-3">
            {/* Brand Squircle + Wordmark */}
            <div className="inline-flex items-center gap-2">
              <BrandIcon size={26} roundedClassName="rounded-[7px]" />
              <span className="text-base tracking-[-0.02em] text-[#111111] dark:text-[#F5F5F5]">
                <span className="font-bold">Fonte</span>
                <span className="font-normal opacity-85"> Aperta</span>
              </span>
            </div>

            {/* 3-Step Indicator */}
            <div className="flex items-center gap-1.5" aria-label={`Passaggio ${step} di 3`}>
              {[1, 2, 3].map((num) => (
                <span
                  key={num}
                  className={`h-1.5 rounded-full transition-all duration-300 ${
                    num === step
                      ? 'w-7 bg-[#84CC16] dark:bg-[#BEF264]'
                      : num < step
                      ? 'w-3 bg-[#84CC16]/45 dark:bg-[#BEF264]/45'
                      : 'w-3 bg-black/10 dark:bg-white/15'
                  }`}
                />
              ))}
            </div>
          </div>
        </div>

        {/* Scrollable Step Content */}
        <div className="flex-1 overflow-y-auto px-6 py-6">
          {/* STEP 1: CREA IL TUO ACCOUNT */}
          {step === 1 && (
            <div className="space-y-5">
              <div className="space-y-1.5">
                <p className="text-xs font-semibold text-[#4D7C0F] dark:text-[#A3E635]">
                  Passaggio 1 di 3
                </p>
                <h2
                  id="onboarding-title"
                  className="text-2xl sm:text-[26px] font-bold tracking-tight text-[#111111] dark:text-[#F5F5F5] leading-tight"
                >
                  {authMode === 'register'
                    ? 'Benvenuto su Fonte Aperta'
                    : 'Bentornato su Fonte Aperta'}
                </h2>
                <p className="text-sm text-[#666666] dark:text-[#9A9A9A] leading-relaxed">
                  Informazione libera, zero pubblicità e zero paywall. Crea il tuo account gratuito per seguire autori, verificare le fonti primarie e pubblicare.
                </p>
              </div>

              {/* Prominent Official-Styled "Continua con Google" Button */}
              <button
                type="button"
                onClick={handleGoogleContinue}
                className="w-full min-h-[50px] px-4 rounded-2xl bg-white dark:bg-[#1A1A1A] border border-black/10 dark:border-white/15 shadow-sm hover:bg-black/[0.02] dark:hover:bg-white/[0.06] active:scale-[0.98] transition-all duration-150 flex items-center justify-center gap-3 text-sm font-semibold text-[#111111] dark:text-[#F5F5F5] cursor-pointer"
              >
                <GoogleLogoIcon />
                <span>Continua con Google</span>
              </button>

              <div className="flex items-center gap-3 text-xs text-[#666666] dark:text-[#9A9A9A]">
                <span className="h-px flex-1 bg-black/10 dark:bg-white/10" />
                <span>oppure con email</span>
                <span className="h-px flex-1 bg-black/10 dark:bg-white/10" />
              </div>

              <form onSubmit={handleStep1Submit} className="space-y-3">
                {authMode === 'register' && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <input
                      type="text"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Nome e cognome"
                      aria-label="Nome e cognome"
                      className="w-full min-h-[46px] px-4 rounded-xl bg-white/85 dark:bg-[#1A1A1A] border border-black/10 dark:border-white/10 text-sm text-[#111111] dark:text-[#F5F5F5] placeholder:text-[#666666] dark:placeholder:text-[#9A9A9A] focus:outline-none focus:ring-2 focus:ring-[#84CC16]/50"
                    />
                    <input
                      type="text"
                      value={handle}
                      onChange={(e) => setHandle(e.target.value)}
                      placeholder="@handle"
                      aria-label="Handle autore"
                      className="w-full min-h-[46px] px-4 rounded-xl bg-white/85 dark:bg-[#1A1A1A] border border-black/10 dark:border-white/10 text-sm text-[#111111] dark:text-[#F5F5F5] placeholder:text-[#666666] dark:placeholder:text-[#9A9A9A] focus:outline-none focus:ring-2 focus:ring-[#84CC16]/50"
                    />
                  </div>
                )}

                <input
                  type={authMode === 'register' ? 'email' : 'text'}
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder={
                    authMode === 'register'
                      ? 'Indirizzo email'
                      : 'Email o @handle (es. demo@fonteaperta.it)'
                  }
                  aria-label="Email"
                  className="w-full min-h-[46px] px-4 rounded-xl bg-white/85 dark:bg-[#1A1A1A] border border-black/10 dark:border-white/10 text-sm text-[#111111] dark:text-[#F5F5F5] placeholder:text-[#666666] dark:placeholder:text-[#9A9A9A] focus:outline-none focus:ring-2 focus:ring-[#84CC16]/50"
                />

                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Password (min. 4 caratteri)"
                  aria-label="Password"
                  className="w-full min-h-[46px] px-4 rounded-xl bg-white/85 dark:bg-[#1A1A1A] border border-black/10 dark:border-white/10 text-sm text-[#111111] dark:text-[#F5F5F5] placeholder:text-[#666666] dark:placeholder:text-[#9A9A9A] focus:outline-none focus:ring-2 focus:ring-[#84CC16]/50"
                />

                {error && (
                  <p role="alert" className="text-xs font-medium text-[#EF4444]">
                    {error}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full min-h-[48px] rounded-full bg-[#BEF264] text-[#111111] text-sm font-semibold shadow-sm hover:opacity-95 active:scale-[0.98] disabled:opacity-65 disabled:pointer-events-none transition-all duration-150 inline-flex items-center justify-center gap-2 cursor-pointer"
                >
                  {submitting ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>{authMode === 'register' ? 'Creazione account...' : 'Accesso in corso...'}</span>
                    </>
                  ) : (
                    <>
                      <span>{authMode === 'register' ? 'Crea account e continua' : 'Accedi'}</span>
                      <ArrowRight className="w-4 h-4" />
                    </>
                  )}
                </button>
              </form>

              <div className="text-center pt-1">
                <button
                  type="button"
                  onClick={() => {
                    setAuthMode((m) => (m === 'register' ? 'login' : 'register'));
                    setError(null);
                  }}
                  className="text-xs font-semibold text-[#3F6212] dark:text-[#A3E635] hover:underline cursor-pointer"
                >
                  {authMode === 'register'
                    ? 'Hai già un account? Accedi'
                    : 'Nuovo su Fonte Aperta? Crea un account'}
                </button>
              </div>
            </div>
          )}

          {/* STEP 2: SCEGLI LA TUA FOTO PROFILO & BIO */}
          {step === 2 && (
            <div className="space-y-6">
              <div className="space-y-1.5">
                <p className="text-xs font-semibold text-[#4D7C0F] dark:text-[#A3E635]">
                  Passaggio 2 di 3
                </p>
                <h2
                  id="onboarding-title"
                  className="text-2xl font-bold tracking-tight text-[#111111] dark:text-[#F5F5F5]"
                >
                  Scegli la tua Foto Profilo
                </h2>
                <p className="text-sm text-[#666666] dark:text-[#9A9A9A]">
                  Carica una foto dalla galleria oppure scegli uno stile editoriale per la tua firma su Fonte Aperta.
                </p>
              </div>

              {/* Live Avatar Preview + Upload Controls */}
              <div className="flex flex-col items-center gap-4">
                <div className="relative">
                  <UserAvatar
                    name={activeName}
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
                      aria-label="Rimuovi foto caricata"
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
                  onChange={(e) => void handleAvatarUpload(e)}
                  className="hidden"
                  id="onboarding-avatar-upload"
                />
                <label
                  htmlFor="onboarding-avatar-upload"
                  className="min-h-[40px] px-4 rounded-full liquid-glass text-xs sm:text-sm font-semibold text-[#111111] dark:text-[#F5F5F5] inline-flex items-center gap-2 hover:opacity-90 active:scale-[0.98] transition-all duration-150 cursor-pointer"
                >
                  {uploadingAvatar ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin text-[#84CC16] dark:text-[#A3E635]" />
                      <span>Ottimizzazione foto...</span>
                    </>
                  ) : (
                    <>
                      <Camera className="w-4 h-4 text-[#84CC16] dark:text-[#A3E635]" />
                      <span>{avatarUrl ? 'Cambia foto profilo' : 'Carica foto da fotocamera o galleria'}</span>
                    </>
                  )}
                </label>
              </div>

              {/* 6 Curated Modern Editorial Gradient/Monogram Presets */}
              <div className="space-y-2.5">
                <p className="text-xs font-semibold text-[#666666] dark:text-[#9A9A9A]">
                  Oppure scegli un monogramma editoriale
                </p>
                <div className="grid grid-cols-6 gap-2.5">
                  {AVATAR_GRADIENT_PRESETS.map((preset) => {
                    const isSelected = !avatarUrl && avatarGradient === preset.id;
                    return (
                      <button
                        key={preset.id}
                        type="button"
                        onClick={() => {
                          setAvatarUrl(undefined);
                          setAvatarGradient(preset.id);
                        }}
                        aria-label={preset.label}
                        aria-pressed={isSelected}
                        className={`relative aspect-square rounded-2xl ${preset.className} font-bold text-xs flex items-center justify-center active:scale-[0.94] transition-all duration-150 cursor-pointer ${
                          isSelected
                            ? 'ring-2 ring-[#84CC16] dark:ring-[#BEF264] ring-offset-2 ring-offset-white dark:ring-offset-[#151515] scale-[1.03]'
                            : 'opacity-85 hover:opacity-100'
                        }`}
                      >
                        {isSelected ? (
                          <Check className="w-4 h-4" strokeWidth={2.75} />
                        ) : (
                          <span>
                            {activeName
                              .trim()
                              .split(/\s+/)
                              .map((p) => p[0])
                              .slice(0, 2)
                              .join('')
                              .toUpperCase() || 'FA'}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Short Bio / Role */}
              <div className="space-y-1.5">
                <label
                  htmlFor="onboarding-bio"
                  className="text-xs font-semibold text-[#666666] dark:text-[#9A9A9A]"
                >
                  Breve bio o ruolo (visibile accanto ai tuoi contributi)
                </label>
                <input
                  id="onboarding-bio"
                  type="text"
                  value={bioRole}
                  onChange={(e) => setBioRole(e.target.value)}
                  placeholder="es. Lettore e cronista urbano"
                  className="w-full min-h-[46px] px-4 rounded-xl bg-white/85 dark:bg-[#1A1A1A] border border-black/10 dark:border-white/10 text-sm text-[#111111] dark:text-[#F5F5F5] placeholder:text-[#666666] dark:placeholder:text-[#9A9A9A] focus:outline-none focus:ring-2 focus:ring-[#84CC16]/50"
                />
              </div>

              {error && (
                <p role="alert" className="text-xs font-medium text-[#EF4444]">
                  {error}
                </p>
              )}

              <div className="flex items-center justify-between gap-3 pt-1">
                <button
                  type="button"
                  onClick={() => setStep(1)}
                  className="min-h-[46px] px-4 rounded-full bg-black/5 dark:bg-white/10 text-sm font-semibold text-[#111111] dark:text-[#F5F5F5] inline-flex items-center gap-1.5 active:scale-[0.98] cursor-pointer"
                >
                  <ArrowLeft className="w-4 h-4" />
                  <span>Indietro</span>
                </button>

                <button
                  type="button"
                  onClick={handleStep2Continue}
                  className="flex-1 min-h-[46px] px-6 rounded-full bg-[#BEF264] text-[#111111] text-sm font-semibold shadow-sm hover:opacity-95 active:scale-[0.98] transition-all duration-150 inline-flex items-center justify-center gap-2 cursor-pointer"
                >
                  <span>Continua</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}

          {/* STEP 3: PERSONALIZZA LA TUA PRIMA PAGINA */}
          {step === 3 && (
            <div className="space-y-6">
              <div className="space-y-1.5">
                <p className="text-xs font-semibold text-[#4D7C0F] dark:text-[#A3E635]">
                  Passaggio 3 di 3
                </p>
                <h2
                  id="onboarding-title"
                  className="text-2xl font-bold tracking-tight text-[#111111] dark:text-[#F5F5F5]"
                >
                  Personalizza la tua Prima Pagina
                </h2>
                <p className="text-sm text-[#666666] dark:text-[#9A9A9A]">
                  Scegli la tua città o regione e i temi che ti interessano: li useremo per comporre il tuo feed «Per Te».
                </p>
              </div>

              {/* Home City / Region */}
              <div className="space-y-2.5">
                <p className="text-xs font-bold text-[#111111] dark:text-[#F5F5F5] inline-flex items-center gap-1.5">
                  <MapPin className="w-3.5 h-3.5 text-[#666666] dark:text-[#9A9A9A]" />
                  <span>La tua Città o Regione</span>
                </p>
                <div className="flex flex-wrap gap-2">
                  {LOCAL_TAGS.map((loc) => {
                    const isSelected = selectedCityPill.toLowerCase() === loc.toLowerCase();
                    return (
                      <button
                        key={loc}
                        type="button"
                        onClick={() => onSetHomeLocation(loc === 'Italia' ? null : loc)}
                        aria-pressed={isSelected}
                        className={`min-h-[38px] px-3.5 rounded-full text-xs font-semibold inline-flex items-center gap-1.5 active:scale-[0.97] transition-all duration-150 cursor-pointer ${
                          isSelected
                            ? 'bg-[#BEF264] text-[#111111] shadow-sm'
                            : 'bg-black/5 dark:bg-white/8 text-[#111111] dark:text-[#F5F5F5]'
                        }`}
                      >
                        {isSelected && <Check className="w-3.5 h-3.5" />}
                        <span>#{loc}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Favorite Topics */}
              <div className="space-y-2.5">
                <p className="text-xs font-bold text-[#111111] dark:text-[#F5F5F5] inline-flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5 text-[#84CC16] dark:text-[#A3E635]" />
                  <span>Temi preferiti</span>
                </p>
                <div className="flex flex-wrap gap-2">
                  {ONBOARDING_TOPICS.map((topic) => {
                    const isSelected = preferences.followedTopics.includes(topic);
                    return (
                      <button
                        key={topic}
                        type="button"
                        onClick={() => onToggleTopic(topic)}
                        aria-pressed={isSelected}
                        className={`min-h-[38px] px-3.5 rounded-full text-xs font-semibold inline-flex items-center gap-1.5 active:scale-[0.97] transition-all duration-150 cursor-pointer ${
                          isSelected
                            ? 'bg-[#BEF264] text-[#111111] shadow-sm'
                            : 'bg-black/5 dark:bg-white/8 text-[#111111] dark:text-[#F5F5F5]'
                        }`}
                      >
                        {isSelected && <Check className="w-3.5 h-3.5" />}
                        <span>#{topic}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="flex items-center justify-between gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setStep(2)}
                  className="min-h-[48px] px-4 rounded-full bg-black/5 dark:bg-white/10 text-sm font-semibold text-[#111111] dark:text-[#F5F5F5] inline-flex items-center gap-1.5 active:scale-[0.98] cursor-pointer"
                >
                  <ArrowLeft className="w-4 h-4" />
                  <span>Indietro</span>
                </button>

                <button
                  type="button"
                  onClick={onComplete}
                  className="flex-1 min-h-[48px] px-6 rounded-full bg-[#BEF264] text-[#111111] text-sm font-semibold shadow-sm hover:opacity-95 active:scale-[0.98] transition-all duration-150 cursor-pointer"
                >
                  Entra in Prima Pagina
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Subtle Skip Link Always Accessible at Bottom */}
        <div className="px-6 py-3.5 border-t border-black/5 dark:border-white/10 text-center shrink-0">
          <button
            type="button"
            onClick={onSkip}
            className="text-xs font-medium text-[#666666] dark:text-[#9A9A9A] hover:text-[#111111] dark:hover:text-[#F5F5F5] transition-colors cursor-pointer"
          >
            Salta e leggi subito
          </button>
        </div>
      </div>
    </div>
  );
};
