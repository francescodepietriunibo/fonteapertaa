import React, { useEffect, useRef, useState } from 'react';
import {
  AnimatePresence,
  motion,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
} from 'motion/react';
import {
  ArrowDown,
  ArrowRight,
  CheckCircle2,
  Loader2,
  ShieldCheck,
  X,
} from 'lucide-react';
import { AuthActionResult, RegisterInput } from '../hooks/useAuthStore';
import { BrandIcon } from './BrandMark';
import { LandingEditorialSpreads } from './LandingEditorialSpreads';

interface AuthGateViewProps {
  isDark: boolean;
  onToggleTheme: () => void;
  externalError: string | null;
  onClearExternalError: () => void;
  onLogin: (email: string, password: string) => Promise<AuthActionResult>;
  onRegister: (input: RegisterInput) => Promise<AuthActionResult>;
}

const SPRING_SOFT = {
  type: 'spring' as const,
  stiffness: 380,
  damping: 32,
};

/**
 * Soft 3D glassmorphism stylized vector quote marks matching the Fonte Aperta brand logo.
 * No hard rectangular container borders — pure translucent lime glass sculpture with diffused radial glow.
 */
const GlassLogoQuote: React.FC<{ side: 'open' | 'close'; className?: string }> = ({
  side,
  className = '',
}) => {
  const pathData =
    side === 'open'
      ? 'M196 154c19-10 38 7 25 27-14 22-31 40-35 52-3 9 2 14 14 16 25 4 42 23 42 52v14c0 29-22 50-51 50h-53c-28 0-48-20-48-48v-47c0-54 32-89 106-116Z'
      : 'M316 358c-19 10-38-7-25-27 14-22 31-40 35-52 3-9-2-14-14-16-25-4-42-23-42-52v-14c0-29 22-50 51-50h53c28 0 48 20 48 48v47c0 54-32 89-106 116Z';

  return (
    <div className={`relative select-none ${className}`}>
      {/* Subtle pastel lime aura without fluo glare */}
      <div
        aria-hidden="true"
        className="absolute inset-[-12%] rounded-full blur-[56px] sm:blur-[72px] opacity-10"
        style={{
          background:
            'radial-gradient(circle at 50% 50%, #BEF264 0%, transparent 72%)',
        }}
      />

      <svg
        viewBox={side === 'open' ? '74 132 184 248' : '254 132 184 248'}
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="relative w-full h-full drop-shadow-[0_10px_24px_rgba(190,242,100,0.08)]"
        aria-hidden="true"
      >
        <defs>
          {/* Pastel lime translucent glass body gradient */}
          <linearGradient
            id={`glass-quote-body-${side}`}
            x1={side === 'open' ? '12%' : '88%'}
            y1="8%"
            x2={side === 'open' ? '88%' : '12%'}
            y2="94%"
          >
            <stop offset="0%" stopColor="#BEF264" stopOpacity="0.28" />
            <stop offset="48%" stopColor="#BEF264" stopOpacity="0.12" />
            <stop offset="100%" stopColor="#ffffff" stopOpacity="0.03" />
          </linearGradient>

          {/* Clean specular rim gradient */}
          <linearGradient
            id={`glass-quote-rim-${side}`}
            x1="0%"
            y1="0%"
            x2="100%"
            y2="100%"
          >
            <stop offset="0%" stopColor="#ffffff" stopOpacity="0.28" />
            <stop offset="45%" stopColor="#BEF264" stopOpacity="0.32" />
            <stop offset="100%" stopColor="#BEF264" stopOpacity="0.06" />
          </linearGradient>
        </defs>

        {/* Back depth layer for soft 3D glass thickness */}
        <g transform={side === 'open' ? 'translate(5, 7)' : 'translate(-5, 7)'}>
          <path d={pathData} fill="#BEF264" fillOpacity="0.06" />
        </g>

        {/* Primary translucent glass body */}
        <path
          d={pathData}
          fill={`url(#glass-quote-body-${side})`}
          stroke={`url(#glass-quote-rim-${side})`}
          strokeWidth="2.5"
        />
      </svg>
    </div>
  );
};

export const AuthGateView: React.FC<AuthGateViewProps> = ({
  externalError,
  onClearExternalError,
  onLogin,
  onRegister,
}) => {
  const [authModalOpen, setAuthModalOpen] = useState(Boolean(externalError));
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [name, setName] = useState('');
  const [handle, setHandle] = useState('');
  const [role, setRole] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const heroSectionRef = useRef<HTMLElement | null>(null);
  const nameInputRef = useRef<HTMLInputElement | null>(null);
  const emailInputRef = useRef<HTMLInputElement | null>(null);

  const prefersReduced = useReducedMotion();
  const visibleError = error || externalError;

  useEffect(() => {
    if (externalError) {
      setAuthModalOpen(true);
    }
  }, [externalError]);

  useEffect(() => {
    if (!authModalOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !submitting) {
        setAuthModalOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [authModalOpen, submitting]);

  // Smooth scroll-linked parallax for Hero quotes & headline
  const { scrollYProgress: heroScroll } = useScroll({
    target: heroSectionRef,
    offset: ['start start', 'end start'],
  });

  const smoothHeroScroll = useSpring(heroScroll, {
    stiffness: 110,
    damping: 26,
    mass: 0.3,
  });

  const leftQuoteY = useTransform(smoothHeroScroll, [0, 1], [0, -56]);
  const leftQuoteX = useTransform(smoothHeroScroll, [0, 1], [0, -64]);
  const leftQuoteRotate = useTransform(smoothHeroScroll, [0, 1], [0, -14]);

  const rightQuoteY = useTransform(smoothHeroScroll, [0, 1], [0, 56]);
  const rightQuoteX = useTransform(smoothHeroScroll, [0, 1], [0, 64]);
  const rightQuoteRotate = useTransform(smoothHeroScroll, [0, 1], [0, 14]);

  const quoteScale = useTransform(smoothHeroScroll, [0, 1], [1, 1.14]);
  const quoteOpacity = useTransform(smoothHeroScroll, [0, 0.82, 1], [1, 0.45, 0.14]);

  const heroContentY = useTransform(smoothHeroScroll, [0, 1], [0, -28]);
  const heroContentOpacity = useTransform(smoothHeroScroll, [0, 0.8, 1], [1, 0.6, 0.22]);

  const switchMode = (next: 'login' | 'register') => {
    setMode(next);
    setError(null);
    setNotice(null);
    onClearExternalError();
  };

  const openAuthModal = (targetMode: 'login' | 'register') => {
    switchMode(targetMode);
    setAuthModalOpen(true);
    window.setTimeout(() => {
      if (targetMode === 'register') {
        nameInputRef.current?.focus({ preventScroll: true });
      } else {
        emailInputRef.current?.focus({ preventScroll: true });
      }
    }, 220);
  };

  const scrollToSection = (sectionId: string) => {
    const el = document.getElementById(sectionId);
    el?.scrollIntoView({ behavior: 'smooth', block: 'start' });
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
    <div className="relative min-h-[100dvh] flex flex-col bg-[#0A0A0A] text-[#F5F5F5] overflow-x-hidden selection:bg-[#BEF264] selection:text-[#111111]">
      {/* Discreet Pastel Lime Radial Glow (matches internal app dark backdrop without fluo glare) */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 overflow-hidden z-0"
      >
        <div
          className="absolute -top-44 left-1/2 -translate-x-1/2 w-[740px] max-w-[140vw] h-[440px] rounded-full blur-[130px] opacity-[0.07]"
          style={{
            background: 'radial-gradient(circle at 50% 42%, #BEF264 0%, transparent 70%)',
          }}
        />
      </div>

      {/* ================================================================
          COMPACT TRANSLUCENT LIQUID GLASS NAVBAR
         ================================================================ */}
      <header className="sticky top-0 z-30 w-full pt-safe bg-[#0A0A0A]/80 backdrop-blur-2xl border-b border-[#262626]">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 h-[60px] flex items-center justify-between gap-3">
          {/* Brand Wordmark */}
          <a
            href="#top"
            onClick={(e) => {
              e.preventDefault();
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            className="inline-flex items-center gap-2.5 whitespace-nowrap shrink-0"
          >
            <BrandIcon size={28} roundedClassName="rounded-[8px]" />
            <span className="text-[18px] tracking-tight leading-none text-[#F5F5F5]">
              <span className="font-bold">Fonte</span>
              <span className="font-normal text-[#A1A1AA]"> Aperta</span>
            </span>
          </a>

          {/* Desktop Anchor Links */}
          <nav
            aria-label="Sezioni della pagina"
            className="hidden md:flex items-center gap-7 text-sm font-medium text-[#A1A1AA]"
          >
            <button
              type="button"
              onClick={() => scrollToSection('edizione')}
              className="hover:text-[#F5F5F5] transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              Edizione
            </button>
            <button
              type="button"
              onClick={() => scrollToSection('pilastri')}
              className="hover:text-[#F5F5F5] transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              Pilastri
            </button>
            <button
              type="button"
              onClick={() => scrollToSection('reputazione')}
              className="hover:text-[#F5F5F5] transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              Reputazione
            </button>
          </nav>

          {/* Compact Auth Actions */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => openAuthModal('login')}
              className="min-h-[38px] px-3.5 rounded-full bg-[#141414] backdrop-blur-xl border border-[#262626] text-xs sm:text-sm font-semibold text-[#F5F5F5] hover:border-[#3F3F46] hover:bg-[#18181b] active:scale-[0.97] transition-all cursor-pointer whitespace-nowrap shrink-0"
            >
              Accedi
            </button>
            <button
              type="button"
              onClick={() => openAuthModal('register')}
              className="min-h-[38px] px-3.5 rounded-full bg-[#BEF264] text-[#111111] shadow-[inset_0_1px_0_0_rgba(255,255,255,0.65),0_4px_14px_rgba(190,242,100,0.28)] text-xs sm:text-sm font-bold hover:brightness-95 active:scale-[0.97] transition-all cursor-pointer whitespace-nowrap shrink-0"
            >
              Registrati
            </button>
          </div>
        </div>
      </header>

      <main id="top" className="relative z-10 flex-1 overflow-x-hidden">
        {/* ================================================================
            1. KINETIC HERO SECTION WITH SOFT 3D GLASS LOGO QUOTES (“ ”)
           ================================================================ */}
        <section
          ref={heroSectionRef}
          className="relative min-h-[78dvh] sm:min-h-[82dvh] flex items-center justify-center overflow-hidden border-b border-[#262626]/70"
        >
          {/* Floating & Scroll-Linked Glassmorphism Logo Quotes (“ ”) */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 max-w-5xl mx-auto flex items-center justify-center"
          >
            {/* Opening Left Quote (“) */}
            <motion.div
              initial={
                prefersReduced
                  ? { opacity: 0.7 }
                  : { opacity: 0, x: -48, y: -16, rotate: -10, scale: 0.9 }
              }
              animate={
                prefersReduced
                  ? { opacity: 0.7 }
                  : { opacity: 1, x: 0, y: 0, rotate: 0, scale: 1 }
              }
              transition={{ duration: 0.85, ease: [0.16, 1, 0.3, 1] }}
              className="absolute left-[-16px] sm:left-4 lg:left-6 top-[10%] sm:top-[12%] will-change-transform"
            >
              <motion.div
                style={
                  prefersReduced
                    ? undefined
                    : {
                        x: leftQuoteX,
                        y: leftQuoteY,
                        rotate: leftQuoteRotate,
                        scale: quoteScale,
                        opacity: quoteOpacity,
                      }
                }
                className="will-change-transform"
              >
                <motion.div
                  animate={
                    prefersReduced
                      ? undefined
                      : {
                          y: [0, -10, 0],
                          rotate: [0, -2.5, 0],
                          scale: [1, 1.03, 1],
                        }
                  }
                  transition={{
                    duration: 7.5,
                    repeat: Infinity,
                    ease: 'easeInOut',
                  }}
                  className="will-change-transform"
                >
                  <GlassLogoQuote
                    side="open"
                    className="w-[126px] h-[168px] sm:w-[190px] sm:h-[250px] lg:w-[235px] lg:h-[310px]"
                  />
                </motion.div>
              </motion.div>
            </motion.div>

            {/* Closing Right Quote (”) */}
            <motion.div
              initial={
                prefersReduced
                  ? { opacity: 0.7 }
                  : { opacity: 0, x: 48, y: 16, rotate: 10, scale: 0.9 }
              }
              animate={
                prefersReduced
                  ? { opacity: 0.7 }
                  : { opacity: 1, x: 0, y: 0, rotate: 0, scale: 1 }
              }
              transition={{ duration: 0.85, ease: [0.16, 1, 0.3, 1] }}
              className="absolute right-[-16px] sm:right-4 lg:right-6 bottom-[10%] sm:bottom-[12%] will-change-transform"
            >
              <motion.div
                style={
                  prefersReduced
                    ? undefined
                    : {
                        x: rightQuoteX,
                        y: rightQuoteY,
                        rotate: rightQuoteRotate,
                        scale: quoteScale,
                        opacity: quoteOpacity,
                      }
                }
                className="will-change-transform"
              >
                <motion.div
                  animate={
                    prefersReduced
                      ? undefined
                      : {
                          y: [0, 10, 0],
                          rotate: [0, 2.5, 0],
                          scale: [1, 1.03, 1],
                        }
                  }
                  transition={{
                    duration: 8.4,
                    repeat: Infinity,
                    ease: 'easeInOut',
                  }}
                  className="will-change-transform"
                >
                  <GlassLogoQuote
                    side="close"
                    className="w-[126px] h-[168px] sm:w-[190px] sm:h-[250px] lg:w-[235px] lg:h-[310px]"
                  />
                </motion.div>
              </motion.div>
            </motion.div>
          </div>

          {/* Direct, Essential Hero Typography & Mobile-Clean Buttons */}
          <motion.div
            style={
              prefersReduced
                ? undefined
                : {
                    y: heroContentY,
                    opacity: heroContentOpacity,
                  }
            }
            className="relative z-10 w-full max-w-2xl mx-auto px-5 sm:px-8 py-14 sm:py-20 text-center space-y-5 will-change-transform"
          >
            <motion.h1
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
              className="text-[clamp(2.4rem,8vw,4.5rem)] font-extrabold tracking-tight leading-[1.03] text-[#F5F5F5] text-balance"
            >
              Giornalismo collaborativo in tempo reale.
            </motion.h1>

            <motion.p
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.08, ease: [0.22, 1, 0.36, 1] }}
              className="text-[15px] sm:text-lg text-[#B4B4BC] max-w-xl mx-auto leading-relaxed text-balance"
            >
              Leggi, scrivi e verifica le notizie con la community. Dati live e zero pubblicità.
            </motion.p>

            {/* Stacked on narrow mobile, side-by-side on sm+ so buttons never squeeze */}
            <motion.div
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.16, ease: [0.22, 1, 0.36, 1] }}
              className="pt-2 flex flex-col sm:flex-row items-stretch sm:items-center justify-center gap-3 w-full max-w-[320px] sm:max-w-none mx-auto"
            >
              <motion.button
                type="button"
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                onClick={() => openAuthModal('register')}
                className="min-h-[50px] px-7 rounded-full bg-[#BEF264] text-[#111111] text-[15px] font-bold shadow-[inset_0_1px_0_0_rgba(255,255,255,0.65),0_4px_14px_rgba(190,242,100,0.28)] hover:brightness-95 transition-all inline-flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap"
              >
                <span>Inizia ora</span>
                <ArrowRight className="w-4 h-4" strokeWidth={2.4} />
              </motion.button>

              <motion.button
                type="button"
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                onClick={() => openAuthModal('login')}
                className="min-h-[50px] px-7 rounded-full bg-[#141414] backdrop-blur-xl border border-[#262626] text-[15px] font-semibold text-[#F5F5F5] hover:border-[#3F3F46] hover:bg-[#18181b] transition-all inline-flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap"
              >
                <span>Accedi</span>
              </motion.button>
            </motion.div>

            {/* Subtle Scroll Cue */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.55, delay: 0.34 }}
              className="pt-4 flex justify-center"
            >
              <button
                type="button"
                onClick={() => scrollToSection('edizione')}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-[#A1A1AA] hover:text-[#BEF264] transition-colors cursor-pointer py-2 px-3"
              >
                <span>Scopri di più</span>
                <ArrowDown className="w-3.5 h-3.5" strokeWidth={2.2} />
              </button>
            </motion.div>
          </motion.div>
        </section>

        {/* ================================================================
            2. SCROLL-DRIVEN EDITORIAL PAGES
           ================================================================ */}
        <LandingEditorialSpreads />

        {/* ================================================================
            3. FINAL MINIMAL LIQUID GLASS BANNER & HIGH-CONTRAST CTA
           ================================================================ */}
        <section
          aria-labelledby="cta-banner-heading"
          className="relative max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 pb-16 sm:pb-24"
        >
          <motion.div
            initial={{ opacity: 0, y: 20, scale: 0.98 }}
            whileInView={{ opacity: 1, y: 0, scale: 1 }}
            viewport={{ once: false, amount: 0.3 }}
            transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
            className="relative rounded-[28px] bg-[#141414]/90 backdrop-blur-2xl border border-[#262626] px-6 py-10 sm:px-10 sm:py-14 text-center overflow-hidden shadow-[0_24px_70px_rgba(0,0,0,0.56)]"
          >
            {/* Discreet pastel lime glow without fluo bloom */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -top-24 left-1/2 -translate-x-1/2 w-[440px] max-w-full h-[190px] rounded-full blur-[95px] opacity-[0.07]"
              style={{
                background: 'radial-gradient(circle, #BEF264 0%, transparent 70%)',
              }}
            />

            <div className="relative z-10 max-w-lg mx-auto space-y-4">
              <div className="inline-flex justify-center">
                <BrandIcon size={40} roundedClassName="rounded-[11px] shadow-lg" />
              </div>

              <h2
                id="cta-banner-heading"
                className="text-2xl sm:text-4xl font-extrabold tracking-tight leading-tight text-[#F5F5F5] text-balance"
              >
                Unisciti a Fonte Aperta.
              </h2>

              <p className="text-sm sm:text-[15px] text-[#A1A1AA]">
                Zero pubblicità, zero paywall. Imposta il tuo territorio in pochi secondi.
              </p>

              <div className="pt-2 flex flex-col sm:flex-row items-stretch sm:items-center justify-center gap-3 w-full max-w-[300px] sm:max-w-none mx-auto">
                <motion.button
                  type="button"
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  onClick={() => openAuthModal('register')}
                  className="min-h-[50px] px-7 rounded-full bg-[#BEF264] text-[#111111] text-[15px] font-bold shadow-[inset_0_1px_0_0_rgba(255,255,255,0.65),0_4px_14px_rgba(190,242,100,0.28)] hover:brightness-95 transition-all inline-flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap"
                >
                  <span>Entra in Fonte Aperta</span>
                  <ArrowRight className="w-4 h-4" strokeWidth={2.4} />
                </motion.button>
              </div>
            </div>
          </motion.div>
        </section>
      </main>

      {/* Quiet Footer */}
      <footer className="relative z-10 border-t border-[#262626] bg-[#0A0A0A] pb-safe">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[#71717A]">
          <div className="flex items-center gap-2.5">
            <BrandIcon size={20} roundedClassName="rounded-[5px]" />
            <span className="text-sm text-[#F5F5F5] tracking-tight">
              <strong className="font-bold">Fonte</strong>{' '}
              <span className="font-normal text-[#A1A1AA]">Aperta</span>
            </span>
          </div>

          <div className="flex items-center gap-5">
            <button
              type="button"
              onClick={() => scrollToSection('edizione')}
              className="hover:text-[#F5F5F5] transition-colors cursor-pointer"
            >
              Edizione
            </button>
            <button
              type="button"
              onClick={() => scrollToSection('reputazione')}
              className="hover:text-[#F5F5F5] transition-colors cursor-pointer"
            >
              Reputazione
            </button>
            <button
              type="button"
              onClick={() => openAuthModal('login')}
              className="text-[#BEF264] hover:underline cursor-pointer"
            >
              Accedi
            </button>
          </div>
        </div>
      </footer>

      {/* ================================================================
          LIQUID GLASS AUTH MODAL (EXISTING SUPABASE EMAIL/PASSWORD LOGIC INTACT)
         ================================================================ */}
      <AnimatePresence>
        {authModalOpen && (
          <motion.div
            key="auth-modal-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={() => {
              if (!submitting) setAuthModalOpen(false);
            }}
            className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/75 backdrop-blur-md overflow-y-auto"
          >
            <motion.div
              key="auth-modal-card"
              role="dialog"
              aria-modal="true"
              aria-labelledby="auth-modal-title"
              initial={{ opacity: 0, y: 28, scale: 0.97 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 20, scale: 0.97 }}
              transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
              onClick={(e) => e.stopPropagation()}
              className="relative w-full sm:max-w-[460px] rounded-t-[28px] sm:rounded-[28px] bg-[#141414]/95 backdrop-blur-2xl border border-[#262626] p-5 sm:p-6 pb-safe shadow-[0_28px_80px_rgba(0,0,0,0.75)] space-y-5"
            >
              <button
                type="button"
                onClick={() => {
                  if (!submitting) setAuthModalOpen(false);
                }}
                aria-label="Chiudi finestra di accesso"
                className="absolute top-4 right-4 w-9 h-9 rounded-full bg-[#18181b] border border-[#262626] text-[#A1A1AA] hover:text-[#F5F5F5] hover:border-[#3F3F46] flex items-center justify-center transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>

              <div className="text-center space-y-2 pt-1">
                <div className="inline-flex justify-center">
                  <BrandIcon size={44} roundedClassName="rounded-[12px] shadow-lg" />
                </div>
                <h2
                  id="auth-modal-title"
                  className="text-2xl font-bold tracking-tight leading-tight text-[#F5F5F5]"
                >
                  {mode === 'login' ? 'Accedi a Fonte Aperta' : 'Crea il tuo account'}
                </h2>
                <p className="text-xs sm:text-sm text-[#A1A1AA] max-w-sm mx-auto leading-relaxed">
                  {mode === 'login'
                    ? 'Ritrova i tuoi territori, gli articoli salvati e le tue pubblicazioni.'
                    : 'Registrati gratuitamente per personalizzare il feed e contribuire.'}
                </p>
              </div>

              <div
                role="tablist"
                aria-label="Modalità di autenticazione"
                className="relative grid grid-cols-2 p-1 rounded-full bg-[#0A0A0A] border border-[#262626]"
              >
                {(['login', 'register'] as const).map((tab) => {
                  const active = mode === tab;
                  return (
                    <button
                      key={tab}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => switchMode(tab)}
                      className={`relative z-10 min-h-[42px] rounded-full text-sm font-semibold transition-colors duration-200 cursor-pointer ${
                        active ? 'text-[#111111]' : 'text-[#A1A1AA] hover:text-[#F5F5F5]'
                      }`}
                    >
                      {active && (
                        <motion.span
                          layoutId="landing-auth-mode-pill"
                          transition={SPRING_SOFT}
                          className="absolute inset-0 -z-10 rounded-full bg-[#BEF264] shadow-[inset_0_1px_0_0_rgba(255,255,255,0.65),0_4px_14px_rgba(190,242,100,0.28)]"
                        />
                      )}
                      {tab === 'login' ? 'Accedi' : 'Registrati'}
                    </button>
                  );
                })}
              </div>

              <form onSubmit={(e) => void handleSubmit(e)} className="space-y-3.5">
                <AnimatePresence initial={false} mode="popLayout">
                  {mode === 'register' && (
                    <motion.div
                      key="register-extra-fields"
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: 'auto' }}
                      exit={{ opacity: 0, height: 0 }}
                      transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
                      className="space-y-3.5 overflow-hidden"
                    >
                      <input
                        ref={nameInputRef}
                        type="text"
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        placeholder="Nome e cognome"
                        aria-label="Nome e cognome"
                        autoComplete="name"
                        className="w-full min-h-[48px] px-4 rounded-xl bg-[#0A0A0A] border border-[#262626] text-sm text-[#F5F5F5] placeholder:text-[#71717A] focus:outline-none focus:border-[#BEF264]/70 focus:ring-2 focus:ring-[#BEF264]/25 transition-all"
                      />

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        <input
                          type="text"
                          value={handle}
                          onChange={(e) => setHandle(e.target.value)}
                          placeholder="Handle (@nome)"
                          aria-label="Handle autore"
                          autoComplete="username"
                          className="w-full min-h-[48px] px-3.5 rounded-xl bg-[#0A0A0A] border border-[#262626] text-sm text-[#F5F5F5] placeholder:text-[#71717A] focus:outline-none focus:border-[#BEF264]/70 focus:ring-2 focus:ring-[#BEF264]/25 transition-all"
                        />
                        <input
                          type="text"
                          value={role}
                          onChange={(e) => setRole(e.target.value)}
                          placeholder="Qualifica (es. Cronista)"
                          aria-label="Qualifica o ruolo"
                          className="w-full min-h-[48px] px-3.5 rounded-xl bg-[#0A0A0A] border border-[#262626] text-sm text-[#F5F5F5] placeholder:text-[#71717A] focus:outline-none focus:border-[#BEF264]/70 focus:ring-2 focus:ring-[#BEF264]/25 transition-all"
                        />
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>

                <input
                  ref={emailInputRef}
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Indirizzo email"
                  aria-label="Indirizzo email"
                  autoComplete="email"
                  required
                  className="w-full min-h-[48px] px-4 rounded-xl bg-[#0A0A0A] border border-[#262626] text-sm text-[#F5F5F5] placeholder:text-[#71717A] focus:outline-none focus:border-[#BEF264]/70 focus:ring-2 focus:ring-[#BEF264]/25 transition-all"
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
                  className="w-full min-h-[48px] px-4 rounded-xl bg-[#0A0A0A] border border-[#262626] text-sm text-[#F5F5F5] placeholder:text-[#71717A] focus:outline-none focus:border-[#BEF264]/70 focus:ring-2 focus:ring-[#BEF264]/25 transition-all"
                />

                <AnimatePresence>
                  {visibleError && (
                    <motion.div
                      initial={{ opacity: 0, y: -4 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -4 }}
                      role="alert"
                      className="rounded-xl bg-[#EF4444]/12 border border-[#EF4444]/30 px-3.5 py-2.5 text-xs font-medium text-[#FCA5A5] leading-relaxed"
                    >
                      {visibleError}
                    </motion.div>
                  )}
                </AnimatePresence>

                <AnimatePresence>
                  {notice && (
                    <motion.div
                      initial={{ opacity: 0, y: -4 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -4 }}
                      role="status"
                      className="rounded-xl bg-[#BEF264]/12 border border-[#BEF264]/35 px-3.5 py-2.5 text-xs font-medium text-[#D9F99D] flex items-start gap-2 leading-relaxed"
                    >
                      <CheckCircle2 className="w-4 h-4 text-[#BEF264] shrink-0 mt-0.5" />
                      <span>{notice}</span>
                    </motion.div>
                  )}
                </AnimatePresence>

                <motion.button
                  type="submit"
                  disabled={submitting}
                  whileTap={{ scale: 0.985 }}
                  className="w-full min-h-[50px] rounded-full bg-[#BEF264] text-[#111111] text-sm font-bold shadow-[inset_0_1px_0_0_rgba(255,255,255,0.65),0_4px_14px_rgba(190,242,100,0.28)] hover:brightness-95 disabled:opacity-65 disabled:pointer-events-none transition-all duration-150 inline-flex items-center justify-center gap-2 cursor-pointer mt-1"
                >
                  {submitting ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>
                        {mode === 'login' ? 'Accesso in corso...' : 'Creazione account...'}
                      </span>
                    </>
                  ) : (
                    <span>{mode === 'login' ? 'Accedi' : 'Crea account gratuito'}</span>
                  )}
                </motion.button>
              </form>

              <p className="text-center text-xs text-[#71717A] inline-flex items-center justify-center gap-1.5 w-full pb-1">
                <ShieldCheck className="w-3.5 h-3.5 text-[#BEF264] shrink-0" />
                <span>Zero pubblicità · Zero paywall · Accesso protetto</span>
              </p>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
