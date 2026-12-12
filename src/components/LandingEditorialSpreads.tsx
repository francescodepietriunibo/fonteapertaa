import React, { useRef } from 'react';
import {
  motion,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
} from 'motion/react';
import {
  ArrowRight,
  Compass,
  Link2,
  LocateFixed,
  MapPin,
  ShieldCheck,
  TrendingUp,
  Trophy,
} from 'lucide-react';
import { RoleBadge } from './RoleBadge';

interface EditorialSpreadProps {
  id?: string;
  pageNumber: string;
  sectionLabel: string;
  children: React.ReactNode;
}

const EditorialSpreadCard: React.FC<EditorialSpreadProps> = ({
  id,
  pageNumber,
  sectionLabel,
  children,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const prefersReduced = useReducedMotion();

  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: ['start end', 'center center', 'end start'],
  });

  const smoothProgress = useSpring(scrollYProgress, {
    stiffness: 110,
    damping: 26,
    mass: 0.35,
  });

  // Mobile-friendly 3D perspective unfolding without lateral clipping
  const rotateX = useTransform(smoothProgress, [0, 0.48, 1], [15, 0, -4]);
  const scale = useTransform(smoothProgress, [0, 0.48, 1], [0.94, 1, 0.98]);
  const y = useTransform(smoothProgress, [0, 0.48, 1], [28, 0, -10]);

  return (
    <div
      id={id}
      ref={containerRef}
      className="editorial-perspective relative py-2 sm:py-3.5 scroll-mt-24 overflow-x-hidden"
    >
      <motion.article
        style={
          prefersReduced
            ? undefined
            : {
                rotateX,
                scale,
                y,
                transformOrigin: 'center top',
              }
        }
        initial={prefersReduced ? { opacity: 1 } : { opacity: 0.38 }}
        whileInView={{ opacity: 1 }}
        viewport={{ once: false, amount: 0.25 }}
        transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
        className="relative rounded-[24px] bg-[#141414]/95 backdrop-blur-xl border border-[#262626] shadow-[0_24px_68px_rgba(0,0,0,0.58)] overflow-hidden will-change-transform"
      >
        {/* Top subtle specular highlight */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-white/15 to-transparent"
        />

        {/* Compact Editorial Header Rule */}
        <header className="px-5 sm:px-7 pt-4 sm:pt-5 pb-3 border-b border-[#262626] flex items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-2 font-medium min-w-0">
            <span className="font-mono tabular-nums text-[#BEF264] font-semibold shrink-0">
              {pageNumber}
            </span>
            <span aria-hidden="true" className="text-[#52525B]">
              ·
            </span>
            <span className="text-[#F5F5F5] font-semibold tracking-tight truncate">
              {sectionLabel}
            </span>
          </div>
          <span className="text-[11px] text-[#71717A] shrink-0">Fonte Aperta</span>
        </header>

        {/* Card Content */}
        <motion.div
          initial={prefersReduced ? undefined : { opacity: 0.72, y: 10 }}
          whileInView={prefersReduced ? undefined : { opacity: 1, y: 0 }}
          viewport={{ once: false, amount: 0.25 }}
          transition={{ duration: 0.42, ease: [0.22, 1, 0.36, 1] }}
          className="p-5 sm:p-7"
        >
          {children}
        </motion.div>
      </motion.article>
    </div>
  );
};

export const LandingEditorialSpreads: React.FC = () => {
  return (
    <section
      id="edizione"
      aria-labelledby="edizione-heading"
      className="relative max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 pt-10 sm:pt-14 pb-14 sm:pb-20 overflow-x-hidden"
    >
      {/* Essential Section Title */}
      <motion.div
        initial={{ opacity: 0, y: 14 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: false, amount: 0.35 }}
        transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
        className="mb-7 sm:mb-10 flex flex-col sm:flex-row sm:items-end justify-between gap-2"
      >
        <h2
          id="edizione-heading"
          className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[#F5F5F5] text-balance"
        >
          Tre pilastri, un’unica edizione.
        </h2>
        <p className="text-xs sm:text-sm text-[#A1A1AA]">
          Scorri per aprire le pagine
        </p>
      </motion.div>

      <div className="space-y-5 sm:space-y-7">
        {/* ============================================================
            PAGINA 01 — EDIZIONE LOCALE
           ============================================================ */}
        <EditorialSpreadCard
          id="pilastri"
          pageNumber="01"
          sectionLabel="Edizione Locale"
        >
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-8 items-center">
            <div className="lg:col-span-6 space-y-3">
              <h3 className="text-xl sm:text-[26px] font-bold tracking-tight leading-tight text-[#F5F5F5]">
                Cronaca dal tuo territorio
              </h3>
              <p className="text-sm sm:text-[15px] text-[#A1A1AA] leading-relaxed">
                Città, provincia e regione in prima pagina con rilevamento automatico della posizione.
              </p>

              {/* 3 Essential Territorial Indicators (No # symbols) */}
              <div className="pt-2 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-[#D4D4D8]">
                <span className="inline-flex items-center gap-1.5 font-semibold text-[#BEF264]">
                  <LocateFixed className="w-3.5 h-3.5" />
                  Posizione locale
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <MapPin className="w-3.5 h-3.5 text-[#A1A1AA]" />
                  Cronaca Locale
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Compass className="w-3.5 h-3.5 text-[#A1A1AA]" />
                  Italia
                </span>
              </div>
            </div>

            {/* Minimal Cartographic Preview */}
            <div className="lg:col-span-6 rounded-2xl bg-[#18181b] border border-[#262626] p-4 overflow-hidden">
              <div className="h-28 sm:h-32 w-full">
                <svg
                  viewBox="0 0 360 120"
                  className="w-full h-full"
                  fill="none"
                  aria-hidden="true"
                >
                  <g stroke="#262626" strokeWidth="1" strokeDasharray="3 4">
                    <line x1="0" y1="30" x2="360" y2="30" />
                    <line x1="0" y1="60" x2="360" y2="60" />
                    <line x1="0" y1="90" x2="360" y2="90" />
                    <line x1="90" y1="0" x2="90" y2="120" />
                    <line x1="180" y1="0" x2="180" y2="120" />
                    <line x1="270" y1="0" x2="270" y2="120" />
                  </g>
                  <circle cx="180" cy="60" r="28" stroke="#BEF264" strokeOpacity="0.34" strokeWidth="1" />
                  <circle cx="180" cy="60" r="54" stroke="#BEF264" strokeOpacity="0.16" strokeWidth="1" />
                  <path
                    d="M102 42 L180 60 L264 38 M180 60 L238 92 M180 60 L120 88"
                    stroke="#BEF264"
                    strokeOpacity="0.35"
                    strokeWidth="1.2"
                  />
                  <circle cx="102" cy="42" r="3" fill="#A1A1AA" />
                  <circle cx="264" cy="38" r="3" fill="#A1A1AA" />
                  <circle cx="238" cy="92" r="3" fill="#A1A1AA" />
                  <circle cx="120" cy="88" r="3" fill="#A1A1AA" />
                  <circle cx="180" cy="60" r="9" fill="#BEF264" fillOpacity="0.18" />
                  <circle cx="180" cy="60" r="4" fill="#BEF264" />
                  <text x="194" y="63" fill="#F5F5F5" fontSize="11" fontWeight="600">
                    La tua città
                  </text>
                  <text x="64" y="36" fill="#A1A1AA" fontSize="9.5">
                    Milano
                  </text>
                  <text x="272" y="36" fill="#A1A1AA" fontSize="9.5">
                    Bologna
                  </text>
                  <text x="246" y="96" fill="#A1A1AA" fontSize="9.5">
                    Roma
                  </text>
                </svg>
              </div>
            </div>
          </div>
        </EditorialSpreadCard>

        {/* ============================================================
            PAGINA 02 — MERCATI & SPORT LIVE
           ============================================================ */}
        <EditorialSpreadCard pageNumber="02" sectionLabel="Mercati & Sport Live">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-8 items-center">
            <div className="lg:col-span-6 space-y-3">
              <h3 className="text-xl sm:text-[26px] font-bold tracking-tight leading-tight text-[#F5F5F5]">
                Mercati e sport in tempo reale
              </h3>
              <p className="text-sm sm:text-[15px] text-[#A1A1AA] leading-relaxed">
                Quotazioni globali, cambi EUR/USD, classifiche e fonti primarie dentro ogni articolo.
              </p>

              {/* 3 Essential Indicators */}
              <div className="pt-2 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-[#D4D4D8]">
                <span className="inline-flex items-center gap-1.5 font-semibold text-[#BEF264]">
                  <TrendingUp className="w-3.5 h-3.5" />
                  Mercati globali
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Trophy className="w-3.5 h-3.5 text-[#A1A1AA]" />
                  Classifiche Sport
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Link2 className="w-3.5 h-3.5 text-[#A1A1AA]" />
                  Fonti dirette
                </span>
              </div>
            </div>

            {/* Minimal Financial Sparkline & Ticker Strip */}
            <div className="lg:col-span-6 rounded-2xl bg-[#18181b] border border-[#262626] p-4 space-y-3">
              <div className="h-20 w-full">
                <svg
                  viewBox="0 0 360 80"
                  className="w-full h-full"
                  fill="none"
                  aria-hidden="true"
                >
                  <defs>
                    <linearGradient id="landingSparkGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#BEF264" stopOpacity="0.24" />
                      <stop offset="100%" stopColor="#BEF264" stopOpacity="0" />
                    </linearGradient>
                  </defs>
                  <line x1="0" y1="24" x2="360" y2="24" stroke="#262626" strokeDasharray="2 4" />
                  <line x1="0" y1="54" x2="360" y2="54" stroke="#262626" strokeDasharray="2 4" />
                  <path
                    d="M0 64 C40 58, 62 48, 102 52 C142 56, 168 32, 206 36 C244 40, 276 20, 312 22 C332 23, 346 14, 360 12 L360 76 L0 76 Z"
                    fill="url(#landingSparkGrad)"
                  />
                  <path
                    d="M0 64 C40 58, 62 48, 102 52 C142 56, 168 32, 206 36 C244 40, 276 20, 312 22 C332 23, 346 14, 360 12"
                    stroke="#BEF264"
                    strokeWidth="2"
                    strokeLinecap="round"
                  />
                  <circle cx="360" cy="12" r="3.5" fill="#BEF264" />
                </svg>
              </div>

              <div className="grid grid-cols-3 divide-x divide-[#262626] pt-2.5 border-t border-[#262626]/80 text-xs">
                <div className="pr-2">
                  <p className="font-mono font-semibold text-[#F5F5F5]">FTSE MIB</p>
                  <p className="text-[11px] text-[#71717A]">Milano</p>
                </div>
                <div className="px-3">
                  <p className="font-mono font-semibold text-[#F5F5F5]">S&P 500</p>
                  <p className="text-[11px] text-[#71717A]">New York</p>
                </div>
                <div className="pl-3">
                  <p className="font-mono font-semibold text-[#BEF264]">EUR/USD</p>
                  <p className="text-[11px] text-[#71717A]">Cambio BCE</p>
                </div>
              </div>
            </div>
          </div>
        </EditorialSpreadCard>

        {/* ============================================================
            PAGINA 03 — REPUTAZIONE & FACT-CHECKING
           ============================================================ */}
        <EditorialSpreadCard
          id="reputazione"
          pageNumber="03"
          sectionLabel="Reputazione & Fact-Checking"
        >
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-8 items-center">
            <div className="lg:col-span-5 space-y-3">
              <h3 className="text-xl sm:text-[26px] font-bold tracking-tight leading-tight text-[#F5F5F5]">
                Community anti-fake news
              </h3>
              <p className="text-sm sm:text-[15px] text-[#A1A1AA] leading-relaxed">
                Ogni ruolo si guadagna con articoli approvati e moderazione trasparente.
              </p>
              <div className="pt-1 inline-flex items-center gap-1.5 text-xs font-medium text-[#A1A1AA]">
                <ShieldCheck className="w-3.5 h-3.5 text-[#BEF264]" />
                <span>Lettore</span>
                <ArrowRight className="w-3 h-3 text-[#71717A]" />
                <span className="text-emerald-400">Autore Verificato</span>
                <ArrowRight className="w-3 h-3 text-[#71717A]" />
                <span className="text-[#BEF264]">Editor</span>
              </div>
            </div>

            {/* 3 Clean Role Tiers */}
            <div className="lg:col-span-7 rounded-2xl bg-[#18181b] border border-[#262626] divide-y divide-[#262626] overflow-hidden">
              <div className="px-4 py-3 flex items-center justify-between gap-3">
                <RoleBadge role="reader" size="sm" showLabel />
                <span className="text-xs text-[#A1A1AA] text-right">
                  Invia bozze in revisione
                </span>
              </div>
              <div className="px-4 py-3 flex items-center justify-between gap-3">
                <RoleBadge role="contributor" size="sm" showLabel />
                <span className="text-xs text-emerald-400 font-medium text-right">
                  3+ approvati · Pubblicazione diretta
                </span>
              </div>
              <div className="px-4 py-3 bg-[#BEF264]/[0.03] flex items-center justify-between gap-3">
                <RoleBadge role="editor" size="sm" showLabel />
                <span className="text-xs text-[#BEF264] font-semibold text-right">
                  10+ approvati · Coda moderazione
                </span>
              </div>
            </div>
          </div>
        </EditorialSpreadCard>
      </div>
    </section>
  );
};
