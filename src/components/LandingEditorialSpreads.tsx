import React, { useRef } from 'react';
import {
  motion,
  useMotionTemplate,
  useMotionValue,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
} from 'motion/react';
import { CheckCircle2, Radio, ShieldCheck, TrendingUp } from 'lucide-react';
import { RoleBadge } from './RoleBadge';

const EASE_SILK = [0.16, 1, 0.3, 1] as const;

interface PillarCardProps {
  id?: string;
  index: number;
  title: string;
  description: string;
  visual: React.ReactNode;
}

const MotionPillarCard: React.FC<PillarCardProps> = ({
  id,
  index,
  title,
  description,
  visual,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const prefersReduced = useReducedMotion();

  // Continuous scroll-linked parallax & soft 3D lift (scale 0.96 -> 1)
  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: ['start end', 'center center', 'end start'],
  });

  const smoothScroll = useSpring(scrollYProgress, {
    stiffness: 120,
    damping: 26,
    mass: 0.32,
  });

  const y = useTransform(smoothScroll, [0, 0.5, 1], [32, 0, -14]);
  const scale = useTransform(smoothScroll, [0, 0.5, 1], [0.96, 1, 0.985]);
  const rotateX = useTransform(smoothScroll, [0, 0.5, 1], [6, 0, -2]);

  // 60fps pointer/touch radial spotlight (#c4f82a at low opacity)
  const mouseX = useMotionValue(-320);
  const mouseY = useMotionValue(-320);
  const smoothX = useSpring(mouseX, { stiffness: 260, damping: 30, mass: 0.25 });
  const smoothY = useSpring(mouseY, { stiffness: 260, damping: 30, mass: 0.25 });

  const spotlightBg = useMotionTemplate`radial-gradient(280px circle at ${smoothX}px ${smoothY}px, rgba(196, 248, 42, 0.095), transparent 72%)`;

  const updatePointer = (clientX: number, clientY: number, target: HTMLElement) => {
    if (prefersReduced) return;
    const rect = target.getBoundingClientRect();
    mouseX.set(clientX - rect.left);
    mouseY.set(clientY - rect.top);
  };

  const resetPointer = () => {
    mouseX.set(-320);
    mouseY.set(-320);
  };

  return (
    <div
      id={id}
      ref={containerRef}
      className="editorial-perspective scroll-mt-24"
    >
      <motion.article
        style={
          prefersReduced
            ? undefined
            : {
                y,
                scale,
                rotateX,
                transformOrigin: 'center bottom',
              }
        }
        initial={prefersReduced ? { opacity: 1 } : { opacity: 0, y: 24 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.2 }}
        transition={{
          duration: 0.65,
          delay: index * 0.08,
          ease: EASE_SILK,
        }}
        whileHover={prefersReduced ? undefined : { y: -4 }}
        onPointerMove={(e) => updatePointer(e.clientX, e.clientY, e.currentTarget)}
        onPointerLeave={resetPointer}
        onTouchMove={(e) => {
          const touch = e.touches[0];
          if (touch) updatePointer(touch.clientX, touch.clientY, e.currentTarget);
        }}
        onTouchEnd={resetPointer}
        className="group relative h-full rounded-[24px] bg-white/[0.04] border border-white/[0.08] hover:border-white/[0.15] p-6 sm:p-8 flex flex-col justify-between gap-7 overflow-hidden transition-colors duration-300 will-change-transform"
      >
        {/* Top razor specular highlight */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-white/[0.16] to-transparent"
        />

        {/* Cursor / touch radial spotlight */}
        {!prefersReduced && (
          <motion.div
            aria-hidden="true"
            style={{ background: spotlightBg }}
            className="pointer-events-none absolute inset-0 opacity-0 group-hover:opacity-100 group-active:opacity-100 transition-opacity duration-300"
          />
        )}

        {/* Top compact visual indicator */}
        <div className="relative z-10">{visual}</div>

        {/* Clean editorial text */}
        <div className="relative z-10 space-y-2.5">
          <h3 className="text-xl sm:text-[22px] font-bold tracking-tight leading-snug text-[#f4f4f5] text-balance">
            {title}
          </h3>
          <p className="text-sm sm:text-[15px] text-[#a1a1aa] leading-relaxed">
            {description}
          </p>
        </div>
      </motion.article>
    </div>
  );
};

export const LandingEditorialSpreads: React.FC = () => {
  const prefersReduced = useReducedMotion();

  return (
    <section
      id="pilastri"
      aria-labelledby="pilastri-heading"
      className="relative max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 pt-12 sm:pt-18 pb-16 sm:pb-24"
    >
      {/* Essential Section Heading */}
      <motion.div
        initial={prefersReduced ? { opacity: 1 } : { opacity: 0, y: 18 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.35 }}
        transition={{ duration: 0.6, ease: EASE_SILK }}
        className="mb-8 sm:mb-12 flex flex-col sm:flex-row sm:items-end justify-between gap-3"
      >
        <h2
          id="pilastri-heading"
          className="text-2xl sm:text-4xl font-extrabold tracking-tight text-[#f4f4f5] text-balance"
        >
          Tre pilastri, un’unica redazione.
        </h2>
        <p className="text-sm text-[#a1a1aa]">
          Progettata per leggere e verificare senza distrazioni.
        </p>
      </motion.div>

      {/* 3 Ultra-Clean Editorial Pillar Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-5">
        {/* 1. Tempo reale & Dati live */}
        <MotionPillarCard
          id="tempo-reale"
          index={0}
          title="Tempo reale & Dati live"
          description="Notizie aggiornate in diretta e mercati sempre sincronizzati."
          visual={
            <div className="flex flex-wrap items-center justify-between gap-2.5">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#c4f82a]/12 border border-[#c4f82a]/30 text-[11px] font-bold tracking-wide text-[#c4f82a]">
                <Radio className="w-3.5 h-3.5" strokeWidth={2.3} />
                <span>LIVE</span>
              </span>

              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/[0.04] border border-white/[0.08] text-xs font-medium text-[#f4f4f5] tabular-nums-clean">
                <TrendingUp className="w-3.5 h-3.5 text-[#c4f82a]" strokeWidth={2.2} />
                <span className="font-mono text-[11px]">FTSE MIB</span>
                <span className="text-[#c4f82a] font-semibold">+0,64%</span>
              </span>
            </div>
          }
        />

        {/* 2. Giornalismo collaborativo */}
        <MotionPillarCard
          id="collaborativo"
          index={1}
          title="Giornalismo collaborativo"
          description="Scrivi articoli, cita fonti primarie e costruisci la tua reputazione."
          visual={
            <div className="flex flex-wrap items-center justify-between gap-2.5">
              <div className="inline-flex items-center px-2.5 py-1 rounded-full bg-white/[0.04] border border-white/[0.08]">
                <RoleBadge role="contributor" size="xs" showLabel />
              </div>

              <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#a1a1aa]">
                <ShieldCheck className="w-3.5 h-3.5 text-[#c4f82a]" strokeWidth={2.2} />
                <span>Profilo verificato</span>
              </span>
            </div>
          }
        />

        {/* 3. Zero pubblicità, zero rumore */}
        <MotionPillarCard
          id="qualita"
          index={2}
          title="Zero pubblicità, zero rumore"
          description="Lettura pura senza banner né paywall, validata dalla community."
          visual={
            <div className="flex flex-wrap items-center justify-between gap-2.5">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#c4f82a]/12 border border-[#c4f82a]/30 text-xs font-semibold text-[#c4f82a]">
                <CheckCircle2 className="w-3.5 h-3.5" strokeWidth={2.25} />
                <span>Fonti attendibili</span>
              </span>

              <span className="text-xs font-medium text-[#a1a1aa] tabular-nums-clean">
                0 banner
              </span>
            </div>
          }
        />
      </div>
    </section>
  );
};
