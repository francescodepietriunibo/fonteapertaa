import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Award,
  Check,
  CheckCircle2,
  Loader2,
  LocateFixed,
  MapPin,
  Plus,
  Radio,
  Search,
} from 'lucide-react';
import { ReaderPreferences } from '../types';
import {
  detectCurrentBrowserLocation,
  formatLocationTag,
} from '../utils/locationUtils';
import { sanitizeTagList, stripHashPrefix } from '../utils/tagUtils';
import { BrandIcon } from './BrandMark';
import { Button, IconButton } from './Button';

const ONBOARDING_EASE = [0.16, 1, 0.3, 1] as const;

const ONBOARDING_TOPICS = [
  'Attualità',
  'Politica',
  'Economia',
  'Tecnologia',
  'Esteri',
  'Scienza',
  'Sport',
  'Cultura',
  'Curiosità',
] as const;

const QUICK_LOCATIONS = [
  'Italia',
  'Milano',
  'Roma',
  'Bologna',
  'Torino',
  'Napoli',
] as const;

const OVERVIEW_FEATURES = [
  {
    id: 'feed-live',
    icon: Radio,
    title: 'Feed Per Te & Live',
    description:
      'Notizie personalizzate e aggiornamenti in diretta in tempo reale senza pubblicità.',
  },
  {
    id: 'verify-sources',
    icon: CheckCircle2,
    title: 'Verifica delle fonti',
    description:
      "Ogni articolo permette di votare l'attendibilità delle fonti e segnalare mancanze di riscontro.",
  },
  {
    id: 'grow-author',
    icon: Award,
    title: 'Cresci come Autore',
    description:
      'Pubblica articoli, ottieni approvazioni dagli Editor e sblocca i livelli di reputazione.',
  },
] as const;

export interface OnboardingSavePayload {
  followedTopics: string[];
  homeLocation: string | null;
  followedLocations: string[];
  skipped?: boolean;
}

interface OnboardingInterestsModalProps {
  open: boolean;
  isFirstTime?: boolean;
  mandatory?: boolean;
  initialPreferences: ReaderPreferences;
  onSave: (input: OnboardingSavePayload) => Promise<boolean>;
  onClose: () => void;
}

export const OnboardingInterestsModal: React.FC<OnboardingInterestsModalProps> = ({
  open,
  mandatory = false,
  initialPreferences,
  onSave,
  onClose,
}) => {
  const prefersReduced = Boolean(useReducedMotion());

  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [direction, setDirection] = useState<1 | -1>(1);
  const [selectedTopics, setSelectedTopics] = useState<string[]>([]);
  const [selectedLocations, setSelectedLocations] = useState<string[]>(['Italia']);
  const [homeLocation, setHomeLocation] = useState<string | null>(null);
  const [manualCity, setManualCity] = useState('');
  const [locating, setLocating] = useState(false);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);

  const initializedForOpenRef = useRef(false);

  useEffect(() => {
    if (!open) {
      initializedForOpenRef.current = false;
      return;
    }
    if (initializedForOpenRef.current) return;
    initializedForOpenRef.current = true;

    setStep(1);
    setDirection(1);
    setFeedback(null);
    setManualCity('');

    const cleanTopics = sanitizeTagList(initialPreferences.followedTopics);
    setSelectedTopics(cleanTopics);

    const cleanInitialHome = stripHashPrefix(initialPreferences.homeLocation);
    const initialLocs = sanitizeTagList([
      ...(initialPreferences.followedLocations.length > 0
        ? initialPreferences.followedLocations
        : ['Italia']),
      ...(cleanInitialHome ? [cleanInitialHome] : []),
    ]);
    setSelectedLocations(initialLocs.length > 0 ? initialLocs : ['Italia']);
    setHomeLocation(
      cleanInitialHome && cleanInitialHome.toLowerCase() !== 'italia'
        ? cleanInitialHome
        : null
    );
  }, [open, initialPreferences]);

  useEffect(() => {
    if (!open || mandatory) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !saving) onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, mandatory, saving, onClose]);

  const availableTopics = useMemo(() => {
    const merged: string[] = [...ONBOARDING_TOPICS];
    const seen = new Set(merged.map((t) => t.toLowerCase()));
    selectedTopics.forEach((topic) => {
      const clean = stripHashPrefix(topic);
      if (!clean) return;
      const key = clean.toLowerCase();
      if (!seen.has(key)) {
        seen.add(key);
        merged.push(clean);
      }
    });
    return merged;
  }, [selectedTopics]);

  const displayedLocations = useMemo(() => {
    const merged: string[] = [...QUICK_LOCATIONS];
    const seen = new Set(merged.map((l) => l.toLowerCase()));
    selectedLocations.forEach((loc) => {
      const clean = stripHashPrefix(loc);
      if (!clean) return;
      const key = clean.toLowerCase();
      if (!seen.has(key)) {
        seen.add(key);
        merged.push(clean);
      }
    });
    return merged;
  }, [selectedLocations]);

  const goToStep = (next: 1 | 2 | 3) => {
    setFeedback(null);
    setDirection(next > step ? 1 : -1);
    setStep(next);
  };

  const toggleTopic = (topic: string) => {
    setFeedback(null);
    const clean = stripHashPrefix(topic);
    if (!clean) return;
    setSelectedTopics((prev) => {
      const exists = prev.some((t) => t.toLowerCase() === clean.toLowerCase());
      return exists
        ? prev.filter((t) => t.toLowerCase() !== clean.toLowerCase())
        : [...prev, clean];
    });
  };

  const toggleLocation = (loc: string) => {
    setFeedback(null);
    const clean = stripHashPrefix(loc);
    if (!clean) return;
    const lower = clean.toLowerCase();

    setSelectedLocations((prev) => {
      const exists = prev.some((item) => item.toLowerCase() === lower);
      if (exists) {
        if (lower === 'italia' && prev.length === 1) {
          return prev;
        }
        const remaining = prev.filter((item) => item.toLowerCase() !== lower);
        if (homeLocation?.toLowerCase() === lower) {
          const nextSpecific =
            remaining.find((item) => item.toLowerCase() !== 'italia') ?? null;
          setHomeLocation(nextSpecific);
        }
        return remaining.length > 0 ? remaining : ['Italia'];
      }
      if (lower !== 'italia' && !homeLocation) {
        setHomeLocation(clean);
      }
      return [...prev, clean];
    });
  };

  const handleDetectLocation = async () => {
    if (locating) return;
    setFeedback(null);
    setLocating(true);
    try {
      const result = await detectCurrentBrowserLocation();
      if (!result.ok) {
        setFeedback({ type: 'error', message: result.error });
        return;
      }

      setSelectedLocations((prev) =>
        sanitizeTagList([...prev, ...result.detectedTags])
      );
      setHomeLocation(result.primaryLocation);
      setFeedback({
        type: 'success',
        message: `Posizione rilevata: ${result.detectedTags.join(' · ')}`,
      });
    } finally {
      setLocating(false);
    }
  };

  const handleAddManualCity = (e: React.FormEvent) => {
    e.preventDefault();
    const formatted = formatLocationTag(manualCity);
    if (!formatted) {
      setFeedback({
        type: 'error',
        message: 'Inserisci il nome di una città o provincia valida.',
      });
      return;
    }

    setSelectedLocations((prev) => sanitizeTagList([...prev, formatted]));
    if (formatted.toLowerCase() !== 'italia') {
      setHomeLocation((prevHome) => prevHome || formatted);
    }
    setManualCity('');
    setFeedback({
      type: 'success',
      message: `${formatted} aggiunto alle tue località.`,
    });
  };

  const buildFinalPayload = (skipped: boolean): OnboardingSavePayload => {
    let nextLocations = [...selectedLocations];
    let nextHome = homeLocation;

    const pendingCity = formatLocationTag(manualCity);
    if (pendingCity) {
      nextLocations = sanitizeTagList([...nextLocations, pendingCity]);
      if (!nextHome && pendingCity.toLowerCase() !== 'italia') {
        nextHome = pendingCity;
      }
    }

    const finalLocations =
      nextLocations.length > 0 ? sanitizeTagList(nextLocations) : ['Italia'];
    const resolvedHome =
      nextHome ||
      finalLocations.find((loc) => loc.toLowerCase() !== 'italia') ||
      'Italia';

    const cleanTopics = sanitizeTagList(selectedTopics);
    const fallbackTopics = sanitizeTagList(initialPreferences.followedTopics);
    const finalTopics =
      cleanTopics.length > 0
        ? cleanTopics
        : fallbackTopics.length > 0
          ? fallbackTopics
          : ['Attualità', 'Economia', 'Tecnologia'];

    return {
      followedTopics: finalTopics,
      homeLocation: resolvedHome,
      followedLocations: finalLocations,
      skipped,
    };
  };

  const handleComplete = async (skipped = false) => {
    if (saving) return;
    setSaving(true);
    setFeedback(null);
    try {
      const payload = buildFinalPayload(skipped);
      const ok = await onSave(payload);
      if (!ok && !skipped) {
        setFeedback({
          type: 'error',
          message:
            'Impossibile salvare le preferenze in questo momento. Riprova tra poco.',
        });
        return;
      }
      onClose();
    } finally {
      setSaving(false);
    }
  };

  const stepVariants = {
    enter: (dir: number) =>
      prefersReduced
        ? { opacity: 0 }
        : { opacity: 0, x: dir > 0 ? 22 : -22 },
    center: { opacity: 1, x: 0 },
    exit: (dir: number) =>
      prefersReduced
        ? { opacity: 0 }
        : { opacity: 0, x: dir > 0 ? -22 : 22 },
  };

  const cardBody = (
    <>
      {/* Top Progress Bar & Discreet "Salta" Action */}
      <div className="px-5 sm:px-6 pt-5 pb-4 border-b border-black/8 dark:border-white/[0.08] space-y-3.5 shrink-0">
        <div className="flex items-center justify-between gap-3">
          <div className="inline-flex items-center gap-2.5">
            <BrandIcon size={24} roundedClassName="rounded-[7px]" />
            <span className="text-xs font-semibold tracking-wide text-[#666666] dark:text-[#A1A1AA] tabular-nums-clean">
              {step} / 3
            </span>
          </div>

          <button
            type="button"
            disabled={saving}
            onClick={() => void handleComplete(true)}
            className="h-9 px-3.5 rounded-full text-xs sm:text-sm font-medium text-[#666666] dark:text-[#A1A1AA] hover:text-[#111111] dark:hover:text-[#F5F5F5] hover:bg-black/[0.05] dark:hover:bg-white/[0.06] active:scale-[0.96] transition-all duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] cursor-pointer disabled:opacity-50"
          >
            Salta
          </button>
        </div>

        {/* 3-Segment Step Progress Track */}
        <div
          aria-label={`Passaggio ${step} di 3`}
          role="progressbar"
          aria-valuemin={1}
          aria-valuemax={3}
          aria-valuenow={step}
          className="grid grid-cols-3 gap-1.5"
        >
          {[1, 2, 3].map((idx) => {
            const reached = idx <= step;
            return (
              <span
                key={idx}
                className={`h-1 rounded-full transition-colors duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] ${
                  reached
                    ? 'bg-[#84CC16] dark:bg-[#c4f82a]'
                    : 'bg-black/10 dark:bg-white/10'
                }`}
              />
            );
          })}
        </div>
      </div>

      {/* Animated Step Content */}
      <div className="overflow-y-auto px-5 sm:px-6 py-5 sm:py-6 flex-1">
        <AnimatePresence mode="wait" custom={direction} initial={false}>
          {step === 1 && (
            <motion.div
              key="onboarding-step-1"
              custom={direction}
              variants={stepVariants}
              initial="enter"
              animate="center"
              exit="exit"
              transition={{ duration: 0.28, ease: ONBOARDING_EASE }}
              className="space-y-5"
            >
              <div className="space-y-1.5">
                <h2
                  id="onboarding-feed-title"
                  className="text-2xl sm:text-[26px] font-bold tracking-[-0.02em] leading-tight text-[#111111] dark:text-[#F5F5F5] text-balance"
                >
                  Benvenuto su Fonte Aperta
                </h2>
                <p className="text-sm text-[#666666] dark:text-[#A1A1AA] leading-relaxed">
                  Tre punti rapidi per iniziare a leggere, verificare e contribuire.
                </p>
              </div>

              <div className="space-y-2.5">
                {OVERVIEW_FEATURES.map((feature, idx) => {
                  const Icon = feature.icon;
                  return (
                    <motion.div
                      key={feature.id}
                      initial={prefersReduced ? false : { opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{
                        duration: 0.32,
                        delay: prefersReduced ? 0 : 0.05 + idx * 0.06,
                        ease: ONBOARDING_EASE,
                      }}
                      className="rounded-[20px] bg-black/[0.03] dark:bg-white/[0.04] border border-black/8 dark:border-white/[0.08] p-4 flex items-start gap-3.5"
                    >
                      <span className="w-10 h-10 rounded-2xl bg-[#c4f82a]/18 dark:bg-[#c4f82a]/14 border border-[#c4f82a]/30 text-[#4D7C0F] dark:text-[#c4f82a] flex items-center justify-center shrink-0 mt-0.5">
                        <Icon className="w-[18px] h-[18px]" strokeWidth={2.1} />
                      </span>
                      <div className="min-w-0 space-y-0.5">
                        <h3 className="text-sm sm:text-[15px] font-semibold tracking-tight text-[#111111] dark:text-[#F5F5F5]">
                          {feature.title}
                        </h3>
                        <p className="text-xs sm:text-[13px] text-[#666666] dark:text-[#A1A1AA] leading-relaxed">
                          {feature.description}
                        </p>
                      </div>
                    </motion.div>
                  );
                })}
              </div>
            </motion.div>
          )}

          {step === 2 && (
            <motion.div
              key="onboarding-step-2"
              custom={direction}
              variants={stepVariants}
              initial="enter"
              animate="center"
              exit="exit"
              transition={{ duration: 0.28, ease: ONBOARDING_EASE }}
              className="space-y-5"
            >
              <div className="space-y-1.5">
                <h2
                  id="onboarding-feed-title"
                  className="text-2xl sm:text-[26px] font-bold tracking-[-0.02em] leading-tight text-[#111111] dark:text-[#F5F5F5] text-balance"
                >
                  Cosa ti interessa seguire?
                </h2>
                <div className="flex items-center justify-between gap-2 text-xs sm:text-sm text-[#666666] dark:text-[#A1A1AA]">
                  <span>Scegli i temi per costruire il tuo feed Per Te.</span>
                  <span className="font-semibold text-[#4D7C0F] dark:text-[#c4f82a] tabular-nums-clean shrink-0">
                    {selectedTopics.length}{' '}
                    {selectedTopics.length === 1 ? 'scelto' : 'scelti'}
                  </span>
                </div>
              </div>

              <div className="flex flex-wrap gap-2.5">
                {availableTopics.map((topic) => {
                  const isSelected = selectedTopics.some(
                    (t) => t.toLowerCase() === topic.toLowerCase()
                  );
                  return (
                    <Button
                      key={topic}
                      variant={isSelected ? 'primary' : 'secondary'}
                      size="md"
                      onClick={() => toggleTopic(topic)}
                      aria-pressed={isSelected}
                      className="px-4"
                    >
                      {isSelected && (
                        <Check className="w-3.5 h-3.5 shrink-0" strokeWidth={2.7} />
                      )}
                      <span>{topic}</span>
                    </Button>
                  );
                })}
              </div>
            </motion.div>
          )}

          {step === 3 && (
            <motion.div
              key="onboarding-step-3"
              custom={direction}
              variants={stepVariants}
              initial="enter"
              animate="center"
              exit="exit"
              transition={{ duration: 0.28, ease: ONBOARDING_EASE }}
              className="space-y-5"
            >
              <div className="space-y-1.5">
                <h2
                  id="onboarding-feed-title"
                  className="text-2xl sm:text-[26px] font-bold tracking-[-0.02em] leading-tight text-[#111111] dark:text-[#F5F5F5] text-balance"
                >
                  Notizie dal tuo territorio
                </h2>
                <p className="text-sm text-[#666666] dark:text-[#A1A1AA] leading-relaxed">
                  Seleziona le aree di interesse o aggiungi la tua città o provincia.
                </p>
              </div>

              {/* Quick-select cities & areas */}
              <div className="flex flex-wrap gap-2">
                {displayedLocations.map((loc) => {
                  const isSelected = selectedLocations.some(
                    (item) => item.toLowerCase() === loc.toLowerCase()
                  );
                  return (
                    <Button
                      key={loc}
                      variant={isSelected ? 'primary' : 'secondary'}
                      size="md"
                      onClick={() => toggleLocation(loc)}
                      aria-pressed={isSelected}
                      className="px-4"
                    >
                      <MapPin className="w-3.5 h-3.5 shrink-0" strokeWidth={2.1} />
                      <span>{loc}</span>
                      {isSelected && (
                        <Check className="w-3.5 h-3.5 shrink-0" strokeWidth={2.7} />
                      )}
                    </Button>
                  );
                })}
              </div>

              {/* Quick manual city/province input + discreet GPS detect */}
              <form
                onSubmit={handleAddManualCity}
                className="flex items-center gap-2 pt-1"
              >
                <div className="relative flex-1 flex items-center rounded-full bg-black/[0.04] dark:bg-white/[0.05] border border-black/10 dark:border-white/10 focus-within:ring-2 focus-within:ring-[#c4f82a]/45 transition-shadow">
                  <Search className="w-4 h-4 text-[#666666] dark:text-[#9A9A9A] ml-3.5 shrink-0" />
                  <input
                    type="text"
                    value={manualCity}
                    onChange={(e) => setManualCity(e.target.value)}
                    placeholder="Aggiungi città o provincia..."
                    aria-label="Aggiungi la tua città o provincia"
                    className="w-full h-10 px-2.5 bg-transparent text-xs sm:text-sm text-[#111111] dark:text-[#F5F5F5] placeholder:text-[#666666] dark:placeholder:text-[#9A9A9A] focus:outline-none"
                  />
                </div>

                <Button
                  type="submit"
                  variant="secondary"
                  size="md"
                  disabled={!manualCity.trim()}
                  aria-label="Aggiungi località"
                  className="shrink-0"
                >
                  <Plus className="w-4 h-4 shrink-0" strokeWidth={2.3} />
                  <span className="hidden sm:inline">Aggiungi</span>
                </Button>

                <IconButton
                  variant="secondary"
                  size="md"
                  disabled={locating}
                  onClick={() => void handleDetectLocation()}
                  aria-label="Rileva posizione attuale"
                  title="Rileva posizione attuale"
                >
                  {locating ? (
                    <Loader2 className="w-[18px] h-[18px] shrink-0 animate-spin text-[#4D7C0F] dark:text-[#c4f82a]" />
                  ) : (
                    <LocateFixed
                      className="w-[18px] h-[18px] shrink-0 text-[#4D7C0F] dark:text-[#c4f82a]"
                      strokeWidth={2}
                    />
                  )}
                </IconButton>
              </form>

              {feedback && (
                <div
                  role={feedback.type === 'error' ? 'alert' : 'status'}
                  className={`rounded-2xl px-3.5 py-2.5 text-xs font-medium flex items-start gap-2 ${
                    feedback.type === 'error'
                      ? 'bg-[#EF4444]/10 border border-[#EF4444]/25 text-[#DC2626] dark:text-[#FCA5A5]'
                      : 'bg-[#BEF264]/16 border border-[#84CC16]/35 text-[#365314] dark:text-[#D9F99D]'
                  }`}
                >
                  {feedback.type === 'error' ? (
                    <AlertCircle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                  ) : (
                    <Check className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                  )}
                  <span className="leading-relaxed">{feedback.message}</span>
                </div>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Footer Navigation Controls */}
      <div className="px-5 sm:px-6 py-4 border-t border-black/8 dark:border-white/[0.08] flex items-center justify-between gap-3 shrink-0">
        {step === 1 ? (
          <Button
            variant="primary"
            size="lg"
            disabled={saving}
            onClick={() => goToStep(2)}
            className="w-full"
          >
            <span>Continua</span>
            <ArrowRight className="w-4 h-4 shrink-0" strokeWidth={2.4} />
          </Button>
        ) : step === 2 ? (
          <>
            <Button
              variant="secondary"
              size="lg"
              disabled={saving}
              onClick={() => goToStep(1)}
            >
              <ArrowLeft className="w-4 h-4 shrink-0" strokeWidth={2.2} />
              <span>Indietro</span>
            </Button>

            <Button
              variant="primary"
              size="lg"
              disabled={saving}
              onClick={() => goToStep(3)}
              className="px-6"
            >
              <span>Avanti</span>
              <ArrowRight className="w-4 h-4 shrink-0" strokeWidth={2.4} />
            </Button>
          </>
        ) : (
          <>
            <Button
              variant="secondary"
              size="lg"
              disabled={saving}
              onClick={() => goToStep(2)}
            >
              <ArrowLeft className="w-4 h-4 shrink-0" strokeWidth={2.2} />
              <span>Indietro</span>
            </Button>

            <Button
              variant="primary"
              size="lg"
              disabled={saving}
              onClick={() => void handleComplete(false)}
              className="px-6"
            >
              {saving ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin shrink-0" />
                  <span>Salvataggio...</span>
                </>
              ) : (
                <>
                  <span>Inizia a leggere</span>
                  <ArrowRight className="w-4 h-4 shrink-0" strokeWidth={2.4} />
                </>
              )}
            </Button>
          </>
        )}
      </div>
    </>
  );

  // Automatic first-run screen right after registration (onboarding_completed === false)
  if (mandatory) {
    if (!open) return null;
    return (
      <div
        role="main"
        aria-labelledby="onboarding-feed-title"
        className="relative min-h-[100dvh] w-full flex flex-col items-center justify-center p-4 sm:p-6 bg-[#F6F6F4] dark:bg-[#09090b] text-[#111111] dark:text-[#F5F5F5] overflow-x-hidden"
      >
        <div
          aria-hidden="true"
          className="pointer-events-none fixed inset-0 overflow-hidden z-0 hidden dark:block"
        >
          <div
            className="absolute -top-44 left-1/2 -translate-x-1/2 w-[720px] max-w-[140vw] h-[420px] rounded-full blur-[130px] opacity-[0.06]"
            style={{
              background:
                'radial-gradient(circle at 50% 42%, #c4f82a 0%, transparent 70%)',
            }}
          />
        </div>

        <motion.div
          initial={prefersReduced ? { opacity: 0 } : { opacity: 0, y: 18, scale: 0.98 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 0.36, ease: ONBOARDING_EASE }}
          className="relative z-10 w-full max-w-lg max-h-[92dvh] flex flex-col rounded-[28px] bg-white/95 dark:bg-[#111113]/92 backdrop-blur-2xl border border-black/10 dark:border-white/[0.1] shadow-2xl overflow-hidden"
        >
          {cardBody}
        </motion.div>
      </div>
    );
  }

  // Modal mode when reopened via "Rivedi guida rapida"
  return (
    <AnimatePresence>
      {open && (
        <motion.div
          role="dialog"
          aria-modal="true"
          aria-labelledby="onboarding-feed-title"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2, ease: ONBOARDING_EASE }}
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/65 backdrop-blur-md"
          onClick={(e) => {
            if (e.target === e.currentTarget && !saving) onClose();
          }}
        >
          <motion.div
            initial={prefersReduced ? { opacity: 0 } : { opacity: 0, y: 24, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={prefersReduced ? { opacity: 0 } : { opacity: 0, y: 16, scale: 0.98 }}
            transition={{ duration: 0.3, ease: ONBOARDING_EASE }}
            className="w-full sm:max-w-lg max-h-[90dvh] flex flex-col rounded-t-[28px] sm:rounded-[28px] bg-white/95 dark:bg-[#111113]/95 backdrop-blur-2xl border border-black/10 dark:border-white/[0.1] shadow-2xl overflow-hidden pb-safe"
          >
            {cardBody}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
