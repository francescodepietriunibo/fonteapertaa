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
import { Button, IconButton } from './Button';
import { LandingEditorialSpreads } from './LandingEditorialSpreads';
import { LegalModal, LegalTab } from './LegalModal';

interface AuthGateViewProps {
  isDark: boolean;
  onToggleTheme: () => void;
  externalError: string | null;
  onClearExternalError: () => void;
  onLogin: (email: string, password: string) => Promise<AuthActionResult>;
  onRegister: (input: RegisterInput) => Promise<AuthActionResult>;
}

const EASE_SILK = [0.16, 1, 0.3, 1] as const;

const SPRING_SOFT = {
  type: 'spring' as const,
  stiffness: 380,
  damping: 32,
};

const heroStaggerContainer = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      staggerChildren: 0.08,
      delayChildren: 0.04,
    },
  },
};

const heroStaggerItem = {
  hidden: { opacity: 0, y: 20 },
  visible: {
    opacity: 1,
    y: 0,
    transition: {
      duration: 0.72,
      ease: EASE_SILK,
    },
  },
};

/**
 * Translucent sculptural quote marks matching the Fonte Aperta brand mark.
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
      <div
        aria-hidden="true"
        className="absolute inset-[-10%] rounded-full blur-[56px] sm:blur-[72px] opacity-[0.08]"
        style={{
          background: 'radial-gradient(circle at 50% 50%, #c4f82a 0%, transparent 72%)',
        }}
      />

      <svg
        viewBox={side === 'open' ? '74 132 184 248' : '254 132 184 248'}
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="relative w-full h-full drop-shadow-[0_10px_24px_rgba(196,248,42,0.06)]"
        aria-hidden="true"
      >
        <defs>
          <linearGradient
            id={`glass-quote-body-${side}`}
            x1={side === 'open' ? '12%' : '88%'}
            y1="8%"
            x2={side === 'open' ? '88%' : '12%'}
            y2="94%"
          >
            <stop offset="0%" stopColor="#c4f82a" stopOpacity="0.22" />
            <stop offset="50%" stopColor="#c4f82a" stopOpacity="0.09" />
            <stop offset="100%" stopColor="#ffffff" stopOpacity="0.025" />
          </linearGradient>

          <linearGradient
            id={`glass-quote-rim-${side}`}
            x1="0%"
            y1="0%"
            x2="100%"
            y2="100%"
          >
            <stop offset="0%" stopColor="#ffffff" stopOpacity="0.24" />
            <stop offset="45%" stopColor="#c4f82a" stopOpacity="0.26" />
            <stop offset="100%" stopColor="#c4f82a" stopOpacity="0.04" />
          </linearGradient>
        </defs>

        <g transform={side === 'open' ? 'translate(5, 7)' : 'translate(-5, 7)'}>
          <path d={pathData} fill="#c4f82a" fillOpacity="0.05" />
        </g>

        <path
          d={pathData}
          fill={`url(#glass-quote-body-${side})`}
          stroke={`url(#glass-quote-rim-${side})`}
          strokeWidth="2.4"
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
  const [privacyAccepted, setPrivacyAccepted] = useState(false);
  const [legalModalOpen, setLegalModalOpen] = useState(false);
  const [legalInitialTab, setLegalInitialTab] = useState<LegalTab>('privacy');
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
      if (e.key === 'Escape' && !submitting && !legalModalOpen) {
        setAuthModalOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [authModalOpen, submitting, legalModalOpen]);

  // Continuous scroll-linked parallax for Hero quotes & headline
  const { scrollYProgress: heroScroll } = useScroll({
    target: heroSectionRef,
    offset: ['start start', 'end start'],
  });

  const smoothHeroScroll = useSpring(heroScroll, {
    stiffness: 110,
    damping: 26,
    mass: 0.3,
  });

  const leftQuoteY = useTransform(smoothHeroScroll, [0, 1], [0, -52]);
  const leftQuoteX = useTransform(smoothHeroScroll, [0, 1], [0, -56]);
  const leftQuoteRotate = useTransform(smoothHeroScroll, [0, 1], [0, -12]);

  const rightQuoteY = useTransform(smoothHeroScroll, [0, 1], [0, 52]);
  const rightQuoteX = useTransform(smoothHeroScroll, [0, 1], [0, 56]);
  const rightQuoteRotate = useTransform(smoothHeroScroll, [0, 1], [0, 12]);

  const quoteScale = useTransform(smoothHeroScroll, [0, 1], [1, 1.12]);
  const quoteOpacity = useTransform(smoothHeroScroll, [0, 0.82, 1], [1, 0.45, 0.14]);

  const heroContentY = useTransform(smoothHeroScroll, [0, 1], [0, -32]);
  const heroContentScale = useTransform(smoothHeroScroll, [0, 1], [1, 0.96]);
  const heroContentOpacity = useTransform(smoothHeroScroll, [0, 0.8, 1], [1, 0.58, 0.2]);

  const switchMode = (next: 'login' | 'register') => {
    setMode(next);
    if (next === 'register') {
      setPrivacyAccepted(false);
    }
    setError(null);
    setNotice(null);
    onClearExternalError();
  };

  const openLegalModal = (tab: LegalTab) => {
    setLegalInitialTab(tab);
    setLegalModalOpen(true);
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
    if (mode === 'register' && !privacyAccepted) {
      setError(
        'Devi accettare i Termini di Servizio e l’Informativa sulla Privacy per registrarti.'
      );
      return;
    }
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

      const res = await onRegister({
        name,
        handle,
        role,
        email,
        password,
        privacyAccepted: true,
        privacyAcceptedAt: new Date().toISOString(),
      });
      if (!res.ok) {
        setError(res.error);
        return;
      }
      if (res.notice) {
        setNotice(res.notice);
        setMode('login');
        setPassword('');
        setPrivacyAccepted(false);
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="relative min-h-[100dvh] flex flex-col bg-[#09090b] text-[#f4f4f5] overflow-x-hidden selection:bg-[#c4f82a] selection:text-[#09090b]">
      {/* Discreet ambient pastel lime radial glow matching the authenticated app */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 overflow-hidden z-0"
      >
        <div
          className="absolute -top-48 left-1/2 -translate-x-1/2 w-[760px] max-w-[140vw] h-[440px] rounded-full blur-[130px] opacity-[0.07]"
          style={{
            background: 'radial-gradient(circle at 50% 42%, #c4f82a 0%, transparent 70%)',
          }}
        />
      </div>

      {/* ================================================================
          COMPACT TRANSLUCENT NAVBAR
         ================================================================ */}
      <header className="sticky top-0 z-30 w-full pt-safe bg-[#09090b]/80 backdrop-blur-2xl border-b border-white/[0.08]">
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
            <span className="text-[18px] tracking-tight leading-none text-[#f4f4f5]">
              <span className="font-bold">Fonte</span>
              <span className="font-normal text-[#a1a1aa]"> Aperta</span>
            </span>
          </a>

          {/* Desktop Anchor Links */}
          <nav
            aria-label="Sezioni della pagina"
            className="hidden md:flex items-center gap-7 text-sm font-medium text-[#a1a1aa]"
          >
            <button
              type="button"
              onClick={() => scrollToSection('tempo-reale')}
              className="hover:text-[#f4f4f5] transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              Tempo reale
            </button>
            <button
              type="button"
              onClick={() => scrollToSection('collaborativo')}
              className="hover:text-[#f4f4f5] transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              Collaborazione
            </button>
            <button
              type="button"
              onClick={() => scrollToSection('qualita')}
              className="hover:text-[#f4f4f5] transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              Qualità
            </button>
          </nav>

          {/* Compact Auth Actions */}
          <div className="flex items-center gap-2 shrink-0">
            <Button
              variant="secondary"
              darkSurface
              liquid
              size="sm"
              onClick={() => openAuthModal('login')}
              className="shrink-0"
            >
              Accedi
            </Button>
            <Button
              variant="primary"
              size="sm"
              onClick={() => openAuthModal('register')}
              className="shrink-0"
            >
              Registrati
            </Button>
          </div>
        </div>
      </header>

      <main id="top" className="relative z-10 flex-1 overflow-x-hidden">
        {/* ================================================================
            1. KINETIC HERO SECTION (motionsites.ai SILK STAGGER & PARALLAX)
           ================================================================ */}
        <section
          ref={heroSectionRef}
          className="relative min-h-[78dvh] sm:min-h-[82dvh] flex items-center justify-center overflow-hidden border-b border-white/[0.06]"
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
                  : { opacity: 0, x: -44, y: -14, rotate: -10, scale: 0.92 }
              }
              animate={
                prefersReduced
                  ? { opacity: 0.7 }
                  : { opacity: 1, x: 0, y: 0, rotate: 0, scale: 1 }
              }
              transition={{ duration: 0.9, ease: EASE_SILK }}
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
                    className="w-[122px] h-[164px] sm:w-[186px] sm:h-[246px] lg:w-[230px] lg:h-[304px]"
                  />
                </motion.div>
              </motion.div>
            </motion.div>

            {/* Closing Right Quote (”) */}
            <motion.div
              initial={
                prefersReduced
                  ? { opacity: 0.7 }
                  : { opacity: 0, x: 44, y: 14, rotate: 10, scale: 0.92 }
              }
              animate={
                prefersReduced
                  ? { opacity: 0.7 }
                  : { opacity: 1, x: 0, y: 0, rotate: 0, scale: 1 }
              }
              transition={{ duration: 0.9, ease: EASE_SILK }}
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
                    className="w-[122px] h-[164px] sm:w-[186px] sm:h-[246px] lg:w-[230px] lg:h-[304px]"
                  />
                </motion.div>
              </motion.div>
            </motion.div>
          </div>

          {/* Direct, Essential Hero Typography & Staggered Actions */}
          <motion.div
            style={
              prefersReduced
                ? undefined
                : {
                    y: heroContentY,
                    scale: heroContentScale,
                    opacity: heroContentOpacity,
                  }
            }
            variants={heroStaggerContainer}
            initial={prefersReduced ? 'visible' : 'hidden'}
            animate="visible"
            className="relative z-10 w-full max-w-2xl mx-auto px-5 sm:px-8 py-14 sm:py-20 text-center space-y-5 will-change-transform"
          >
            <motion.h1
              variants={heroStaggerItem}
              className="text-[clamp(2.4rem,8vw,4.5rem)] font-extrabold tracking-tight leading-[1.03] text-[#f4f4f5] text-balance"
            >
              Giornalismo collaborativo in tempo reale.
            </motion.h1>

            <motion.p
              variants={heroStaggerItem}
              className="text-[15px] sm:text-lg text-[#a1a1aa] max-w-xl mx-auto leading-relaxed text-balance"
            >
              Leggi, scrivi e verifica le notizie con la community. Dati live e zero pubblicità.
            </motion.p>

            {/* Clean mobile stack, desktop side-by-side */}
            <motion.div
              variants={heroStaggerItem}
              className="pt-2 flex flex-col sm:flex-row items-stretch sm:items-center justify-center gap-3 w-full max-w-[320px] sm:max-w-none mx-auto"
            >
              <Button
                variant="primary"
                size="xl"
                onClick={() => openAuthModal('register')}
              >
                <span>Inizia ora</span>
                <ArrowRight className="w-4 h-4" strokeWidth={2.4} />
              </Button>

              <Button
                variant="secondary"
                darkSurface
                liquid
                size="xl"
                onClick={() => openAuthModal('login')}
              >
                <span>Accedi</span>
              </Button>
            </motion.div>

            {/* Subtle Scroll Cue */}
            <motion.div variants={heroStaggerItem} className="pt-4 flex justify-center">
              <button
                type="button"
                onClick={() => scrollToSection('pilastri')}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-[#a1a1aa] hover:text-[#c4f82a] transition-colors cursor-pointer py-2 px-3"
              >
                <span>Scopri di più</span>
                <ArrowDown className="w-3.5 h-3.5" strokeWidth={2.2} />
              </button>
            </motion.div>
          </motion.div>
        </section>

        {/* ================================================================
            2. THREE ULTRA-CLEAN PILLAR CARDS WITH PARALLAX & SPOTLIGHT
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
            initial={prefersReduced ? { opacity: 1 } : { opacity: 0, y: 24, scale: 0.97 }}
            whileInView={{ opacity: 1, y: 0, scale: 1 }}
            viewport={{ once: true, amount: 0.3 }}
            transition={{ duration: 0.65, ease: EASE_SILK }}
            className="relative rounded-[28px] bg-white/[0.04] backdrop-blur-2xl border border-white/[0.08] px-6 py-10 sm:px-10 sm:py-14 text-center overflow-hidden shadow-[0_24px_70px_rgba(0,0,0,0.52)]"
          >
            {/* Top specular hairline */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-white/[0.16] to-transparent"
            />

            {/* Discreet pastel lime glow */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -top-24 left-1/2 -translate-x-1/2 w-[440px] max-w-full h-[190px] rounded-full blur-[95px] opacity-[0.07]"
              style={{
                background: 'radial-gradient(circle, #c4f82a 0%, transparent 70%)',
              }}
            />

            <div className="relative z-10 max-w-lg mx-auto space-y-4">
              <div className="inline-flex justify-center">
                <BrandIcon size={40} roundedClassName="rounded-[11px] shadow-lg" />
              </div>

              <h2
                id="cta-banner-heading"
                className="text-2xl sm:text-4xl font-extrabold tracking-tight leading-tight text-[#f4f4f5] text-balance"
              >
                Unisciti a Fonte Aperta.
              </h2>

              <p className="text-sm sm:text-[15px] text-[#a1a1aa]">
                Zero pubblicità, zero paywall. Imposta il tuo territorio in pochi secondi.
              </p>

              <div className="pt-2 flex flex-col sm:flex-row items-stretch sm:items-center justify-center gap-3 w-full max-w-[300px] sm:max-w-none mx-auto">
                <Button
                  variant="primary"
                  size="xl"
                  onClick={() => openAuthModal('register')}
                >
                  <span>Entra in Fonte Aperta</span>
                  <ArrowRight className="w-4 h-4" strokeWidth={2.4} />
                </Button>
              </div>
            </div>
          </motion.div>
        </section>
      </main>

      {/* Quiet Footer */}
      <footer className="relative z-10 border-t border-white/[0.08] bg-[#09090b] pb-safe">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[#71717a]">
          <div className="flex items-center gap-2.5">
            <BrandIcon size={20} roundedClassName="rounded-[5px]" />
            <span className="text-sm text-[#f4f4f5] tracking-tight">
              <strong className="font-bold">Fonte</strong>{' '}
              <span className="font-normal text-[#a1a1aa]">Aperta</span>
            </span>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-x-5 gap-y-2">
            <button
              type="button"
              onClick={() => openLegalModal('privacy')}
              className="hover:text-[#f4f4f5] transition-colors cursor-pointer"
            >
              Privacy Policy
            </button>
            <button
              type="button"
              onClick={() => openLegalModal('terms')}
              className="hover:text-[#f4f4f5] transition-colors cursor-pointer"
            >
              Termini di Servizio
            </button>
            <button
              type="button"
              onClick={() => scrollToSection('pilastri')}
              className="hover:text-[#f4f4f5] transition-colors cursor-pointer"
            >
              Pilastri
            </button>
            <button
              type="button"
              onClick={() => openAuthModal('register')}
              className="hover:text-[#f4f4f5] transition-colors cursor-pointer"
            >
              Registrati
            </button>
            <button
              type="button"
              onClick={() => openAuthModal('login')}
              className="text-[#c4f82a] hover:underline cursor-pointer"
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
              transition={{ duration: 0.28, ease: EASE_SILK }}
              onClick={(e) => e.stopPropagation()}
              className="relative w-full sm:max-w-[460px] rounded-t-[28px] sm:rounded-[28px] bg-[#141414]/95 backdrop-blur-2xl border border-white/[0.1] p-5 sm:p-6 pb-safe shadow-[0_28px_80px_rgba(0,0,0,0.75)] space-y-5"
            >
              <IconButton
                variant="secondary"
                darkSurface
                size="md"
                onClick={() => {
                  if (!submitting) setAuthModalOpen(false);
                }}
                aria-label="Chiudi finestra di accesso"
                className="absolute top-4 right-4"
              >
                <X className="w-[18px] h-[18px] shrink-0" strokeWidth={2} />
              </IconButton>

              <div className="text-center space-y-2 pt-1">
                <div className="inline-flex justify-center">
                  <BrandIcon size={44} roundedClassName="rounded-[12px] shadow-lg" />
                </div>
                <h2
                  id="auth-modal-title"
                  className="text-2xl font-bold tracking-tight leading-tight text-[#f4f4f5]"
                >
                  {mode === 'login' ? 'Accedi a Fonte Aperta' : 'Crea il tuo account'}
                </h2>
                <p className="text-xs sm:text-sm text-[#a1a1aa] max-w-sm mx-auto leading-relaxed">
                  {mode === 'login'
                    ? 'Ritrova i tuoi territori, gli articoli salvati e le tue pubblicazioni.'
                    : 'Registrati gratuitamente per personalizzare il feed e contribuire.'}
                </p>
              </div>

              <div
                role="tablist"
                aria-label="Modalità di autenticazione"
                className="relative grid grid-cols-2 p-1 rounded-full bg-[#09090b] border border-white/[0.08]"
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
                      className={`relative z-10 min-h-[40px] rounded-full text-sm font-semibold active:scale-[0.96] transition-all duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] cursor-pointer ${
                        active ? 'text-[#09090b]' : 'text-[#a1a1aa] hover:text-[#f4f4f5]'
                      }`}
                    >
                      {active && (
                        <motion.span
                          layoutId="landing-auth-mode-pill"
                          transition={SPRING_SOFT}
                          className="absolute inset-0 -z-10 rounded-full bg-[#c4f82a]"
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
                      transition={{ duration: 0.22, ease: EASE_SILK }}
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
                        className="w-full min-h-[48px] px-4 rounded-xl bg-[#09090b] border border-[#262626] text-sm text-[#f4f4f5] placeholder:text-[#71717a] focus:outline-none focus:border-[#c4f82a]/70 focus:ring-2 focus:ring-[#c4f82a]/25 transition-all"
                      />

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        <input
                          type="text"
                          value={handle}
                          onChange={(e) => setHandle(e.target.value)}
                          placeholder="Handle (@nome)"
                          aria-label="Handle autore"
                          autoComplete="username"
                          className="w-full min-h-[48px] px-3.5 rounded-xl bg-[#09090b] border border-[#262626] text-sm text-[#f4f4f5] placeholder:text-[#71717a] focus:outline-none focus:border-[#c4f82a]/70 focus:ring-2 focus:ring-[#c4f82a]/25 transition-all"
                        />
                        <input
                          type="text"
                          value={role}
                          onChange={(e) => setRole(e.target.value)}
                          placeholder="Qualifica (es. Cronista)"
                          aria-label="Qualifica o ruolo"
                          className="w-full min-h-[48px] px-3.5 rounded-xl bg-[#09090b] border border-[#262626] text-sm text-[#f4f4f5] placeholder:text-[#71717a] focus:outline-none focus:border-[#c4f82a]/70 focus:ring-2 focus:ring-[#c4f82a]/25 transition-all"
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
                  className="w-full min-h-[48px] px-4 rounded-xl bg-[#09090b] border border-[#262626] text-sm text-[#f4f4f5] placeholder:text-[#71717a] focus:outline-none focus:border-[#c4f82a]/70 focus:ring-2 focus:ring-[#c4f82a]/25 transition-all"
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
                  className="w-full min-h-[48px] px-4 rounded-xl bg-[#09090b] border border-[#262626] text-sm text-[#f4f4f5] placeholder:text-[#71717a] focus:outline-none focus:border-[#c4f82a]/70 focus:ring-2 focus:ring-[#c4f82a]/25 transition-all"
                />

                {mode === 'register' && (
                  <label className="flex items-start gap-3 rounded-2xl bg-white/[0.03] border border-white/[0.08] px-3.5 py-3 text-xs text-[#a1a1aa] leading-relaxed cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={privacyAccepted}
                      onChange={(e) => {
                        setPrivacyAccepted(e.target.checked);
                        if (error) setError(null);
                      }}
                      className="mt-0.5 h-4 w-4 shrink-0 rounded accent-[#c4f82a] cursor-pointer"
                    />
                    <span>
                      Ho letto e accetto i{' '}
                      <button
                        type="button"
                        onClick={(e) => {
                          e.preventDefault();
                          e.stopPropagation();
                          openLegalModal('terms');
                        }}
                        className="font-semibold text-[#c4f82a] hover:underline underline-offset-2 cursor-pointer"
                      >
                        Termini di Servizio
                      </button>{' '}
                      e l&apos;
                      <button
                        type="button"
                        onClick={(e) => {
                          e.preventDefault();
                          e.stopPropagation();
                          openLegalModal('privacy');
                        }}
                        className="font-semibold text-[#c4f82a] hover:underline underline-offset-2 cursor-pointer"
                      >
                        Informativa sulla Privacy
                      </button>
                    </span>
                  </label>
                )}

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
                      className="rounded-xl bg-[#c4f82a]/12 border border-[#c4f82a]/35 px-3.5 py-2.5 text-xs font-medium text-[#d9f99d] flex items-start gap-2 leading-relaxed"
                    >
                      <CheckCircle2 className="w-4 h-4 text-[#c4f82a] shrink-0 mt-0.5" />
                      <span>{notice}</span>
                    </motion.div>
                  )}
                </AnimatePresence>

                <Button
                  type="submit"
                  variant="primary"
                  size="xl"
                  disabled={submitting || (mode === 'register' && !privacyAccepted)}
                  className="w-full mt-1"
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
                </Button>
              </form>

              <p className="text-center text-xs text-[#71717a] inline-flex items-center justify-center gap-1.5 w-full pb-1">
                <ShieldCheck className="w-3.5 h-3.5 text-[#c4f82a] shrink-0" />
                <span>Zero pubblicità · Zero paywall · Accesso protetto</span>
              </p>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* GDPR Legal Modal (Privacy Policy & Terms of Service) */}
      <LegalModal
        open={legalModalOpen}
        initialTab={legalInitialTab}
        darkSurface
        onClose={() => setLegalModalOpen(false)}
      />
    </div>
  );
};
