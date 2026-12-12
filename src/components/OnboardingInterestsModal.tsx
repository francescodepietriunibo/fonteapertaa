import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  AlertCircle,
  ArrowRight,
  Check,
  Compass,
  Loader2,
  LocateFixed,
  MapPin,
  Plus,
  Search,
  Sparkles,
  Star,
  X,
} from 'lucide-react';
import { ReaderPreferences, TOPIC_TAGS } from '../types';
import {
  detectCurrentBrowserLocation,
  formatLocationTag,
} from '../utils/locationUtils';
import { sanitizeTagList, stripHashPrefix } from '../utils/tagUtils';
import { BrandIcon } from './BrandMark';

interface OnboardingInterestsModalProps {
  open: boolean;
  isFirstTime?: boolean;
  mandatory?: boolean;
  initialPreferences: ReaderPreferences;
  onSave: (input: {
    followedTopics: string[];
    homeLocation: string | null;
    followedLocations: string[];
  }) => Promise<boolean>;
  onClose: () => void;
}

export const OnboardingInterestsModal: React.FC<OnboardingInterestsModalProps> = ({
  open,
  isFirstTime = false,
  mandatory = false,
  initialPreferences,
  onSave,
  onClose,
}) => {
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

  const initializedForOpenRef = React.useRef(false);

  useEffect(() => {
    if (!open) {
      initializedForOpenRef.current = false;
      return;
    }
    if (initializedForOpenRef.current) return;
    initializedForOpenRef.current = true;

    setFeedback(null);
    setManualCity('');

    const cleanTopics = sanitizeTagList(initialPreferences.followedTopics);
    setSelectedTopics(mandatory ? [] : cleanTopics);

    const cleanInitialHome = stripHashPrefix(initialPreferences.homeLocation);
    const initialLocs = sanitizeTagList([
      'Italia',
      ...(cleanInitialHome ? [cleanInitialHome] : []),
      ...initialPreferences.followedLocations,
    ]);
    setSelectedLocations(initialLocs.length > 0 ? initialLocs : ['Italia']);
    setHomeLocation(
      cleanInitialHome && cleanInitialHome.toLowerCase() !== 'italia'
        ? cleanInitialHome
        : null
    );
  }, [open, mandatory, initialPreferences]);

  useEffect(() => {
    if (!open || mandatory) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !saving) onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, mandatory, saving, onClose]);

  const toggleTopic = (topic: string) => {
    setFeedback(null);
    setSelectedTopics((prev) => {
      const exists = prev.some((t) => t.toLowerCase() === topic.toLowerCase());
      return exists
        ? prev.filter((t) => t.toLowerCase() !== topic.toLowerCase())
        : [...prev, topic];
    });
  };

  const toggleLocation = (loc: string) => {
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
        message: 'Inserisci il nome di una città o regione valida.',
      });
      return;
    }

    setFeedback(null);
    setSelectedLocations((prev) => sanitizeTagList([...prev, formatted]));
    if (formatted.toLowerCase() !== 'italia' && !homeLocation) {
      setHomeLocation(formatted);
    }
    setManualCity('');
    setFeedback({
      type: 'success',
      message: `${formatted} aggiunto ai tuoi territori.`,
    });
  };

  const handleSave = async () => {
    if (saving) return;
    if (selectedTopics.length === 0) {
      setFeedback({
        type: 'error',
        message: 'Seleziona almeno un tema per costruire il tuo feed Per Te.',
      });
      return;
    }

    setSaving(true);
    setFeedback(null);
    try {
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
        nextLocations.length > 0 ? nextLocations : ['Italia'];
      const resolvedPreferredLocation =
        nextHome ||
        finalLocations.find((loc) => loc.toLowerCase() !== 'italia') ||
        'Italia';

      const ok = await onSave({
        followedTopics: sanitizeTagList(selectedTopics),
        homeLocation: resolvedPreferredLocation,
        followedLocations: finalLocations,
      });

      if (!ok) {
        setFeedback({
          type: 'error',
          message:
            'Impossibile salvare le preferenze su Supabase in questo momento. Riprova tra poco.',
        });
        return;
      }

      onClose();
    } finally {
      setSaving(false);
    }
  };

  const specificLocations = selectedLocations.filter(
    (loc) => loc.toLowerCase() !== 'italia'
  );
  const isItaliaSelected = selectedLocations.some(
    (loc) => loc.toLowerCase() === 'italia'
  );

  const primaryCtaLabel =
    mandatory || isFirstTime ? 'Salva e vai al tuo feed' : 'Salva e aggiorna feed';

  const cardBody = (
    <>
      {/* Mobile Grabber (modal mode only) */}
      {!mandatory && (
        <div className="pt-2.5 pb-1 flex justify-center sm:hidden shrink-0">
          <span
            aria-hidden="true"
            className="w-10 h-1.5 rounded-full bg-black/15 dark:bg-white/25"
          />
        </div>
      )}

      {/* Header */}
      <div className="px-5 sm:px-6 pt-5 pb-4 border-b border-black/8 dark:border-[#262626] flex items-start justify-between gap-4 shrink-0">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-2 text-xs font-semibold text-[#4D7C0F] dark:text-[#BEF264]">
            {mandatory ? (
              <BrandIcon size={20} roundedClassName="rounded-[6px]" />
            ) : (
              <Sparkles className="w-3.5 h-3.5" strokeWidth={2.2} />
            )}
            <span>
              {mandatory || isFirstTime
                ? 'Benvenuto su Fonte Aperta'
                : 'Configurazione rapida'}
            </span>
          </div>
          <h2
            id="onboarding-feed-title"
            className="text-xl sm:text-2xl font-extrabold tracking-tight text-[#111111] dark:text-[#F5F5F5]"
          >
            Personalizza il tuo Per Te
          </h2>
          <p className="text-xs sm:text-sm text-[#666666] dark:text-[#A1A1AA]">
            Scegli i temi e il territorio da mettere in evidenza nella tua Prima Pagina.
          </p>
        </div>

        {!mandatory && (
          <button
            type="button"
            disabled={saving}
            onClick={onClose}
            aria-label="Chiudi personalizzazione"
            className="w-9 h-9 rounded-full bg-black/5 dark:bg-[#18181b] border border-transparent dark:border-[#262626] text-[#111111] dark:text-[#F5F5F5] flex items-center justify-center hover:bg-black/10 dark:hover:bg-white/15 cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>

      {/* Scrollable Body */}
      <div className="overflow-y-auto px-5 sm:px-6 py-5 space-y-5 flex-1">
        {/* 1. Interests */}
        <section className="space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-xs sm:text-sm font-bold text-[#111111] dark:text-[#F5F5F5] inline-flex items-center gap-1.5">
              <Compass className="w-4 h-4 text-[#65A30D] dark:text-[#BEF264]" />
              <span>Temi di interesse</span>
            </h3>
            <span className="text-[11px] font-semibold text-[#666666] dark:text-[#A1A1AA] tabular-nums-clean">
              {selectedTopics.length === 0
                ? 'Scegli almeno 1 tema'
                : `${selectedTopics.length} selezionati`}
            </span>
          </div>

          <div className="flex flex-wrap gap-2">
            {TOPIC_TAGS.map((topic) => {
              const isSelected = selectedTopics.some(
                (t) => t.toLowerCase() === topic.toLowerCase()
              );
              return (
                <motion.button
                  key={topic}
                  type="button"
                  whileTap={{ scale: 0.94 }}
                  onClick={() => toggleTopic(topic)}
                  aria-pressed={isSelected}
                  className={`min-h-[38px] px-3.5 rounded-full text-xs sm:text-[13px] font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer border ${
                    isSelected
                      ? 'bg-[#BEF264] text-[#0A0A0A] border-[#a3d919] shadow-[0_2px_10px_rgba(190,242,100,0.28)]'
                      : 'bg-black/[0.04] dark:bg-[#18181b] text-[#111111] dark:text-[#E5E5E5] border-black/10 dark:border-[#262626] hover:border-black/25 dark:hover:border-white/25'
                  }`}
                >
                  {isSelected && (
                    <Check className="w-3.5 h-3.5 shrink-0" strokeWidth={2.7} />
                  )}
                  <span>{topic}</span>
                </motion.button>
              );
            })}
          </div>
        </section>

        {/* 2. Territory */}
        <section className="space-y-3 pt-4 border-t border-black/8 dark:border-[#262626]">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-xs sm:text-sm font-bold text-[#111111] dark:text-[#F5F5F5] inline-flex items-center gap-1.5">
              <MapPin className="w-4 h-4 text-[#65A30D] dark:text-[#BEF264]" />
              <span>Territorio / Città</span>
            </h3>
            <span className="text-[11px] font-medium text-[#666666] dark:text-[#A1A1AA]">
              Principale: {homeLocation || 'Italia'}
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-12 gap-2">
            <motion.button
              type="button"
              whileTap={{ scale: 0.98 }}
              onClick={() => void handleDetectLocation()}
              disabled={locating}
              className="sm:col-span-5 min-h-[44px] px-3.5 rounded-xl bg-[#BEF264]/20 dark:bg-[#BEF264]/14 border border-[#84CC16]/40 dark:border-[#BEF264]/35 text-[#365314] dark:text-[#BEF264] text-xs font-bold hover:bg-[#BEF264]/30 disabled:opacity-65 disabled:pointer-events-none transition-colors inline-flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap"
            >
              {locating ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" />
                  <span>Rilevamento...</span>
                </>
              ) : (
                <>
                  <LocateFixed className="w-3.5 h-3.5 shrink-0" strokeWidth={2.25} />
                  <span>Rileva posizione</span>
                </>
              )}
            </motion.button>

            <form
              onSubmit={handleAddManualCity}
              className="sm:col-span-7 flex items-center gap-1.5"
            >
              <div className="relative flex-1 flex items-center rounded-xl bg-black/[0.04] dark:bg-[#18181b] border border-black/10 dark:border-[#262626] focus-within:ring-2 focus-within:ring-[#BEF264]/45">
                <Search className="w-3.5 h-3.5 text-[#666666] dark:text-[#9A9A9A] ml-3 shrink-0" />
                <input
                  type="text"
                  value={manualCity}
                  onChange={(e) => setManualCity(e.target.value)}
                  placeholder="Cerca città o regione..."
                  aria-label="Cerca o aggiungi città o regione"
                  className="w-full min-h-[44px] px-2 bg-transparent text-xs sm:text-sm text-[#111111] dark:text-[#F5F5F5] placeholder:text-[#666666] dark:placeholder:text-[#9A9A9A] focus:outline-none"
                />
              </div>
              <button
                type="submit"
                disabled={!manualCity.trim()}
                aria-label="Aggiungi territorio"
                className="min-h-[44px] px-3 rounded-xl bg-[#111111] dark:bg-[#F5F5F5] text-white dark:text-[#0A0A0A] text-xs font-semibold hover:opacity-90 disabled:opacity-40 disabled:pointer-events-none inline-flex items-center gap-1 cursor-pointer shrink-0"
              >
                <Plus className="w-3.5 h-3.5" strokeWidth={2.5} />
                <span>Aggiungi</span>
              </button>
            </form>
          </div>

          <div className="flex flex-wrap gap-2">
            <motion.button
              type="button"
              whileTap={{ scale: 0.94 }}
              onClick={() => toggleLocation('Italia')}
              aria-pressed={isItaliaSelected}
              className={`min-h-[36px] px-3.5 rounded-full text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer border ${
                isItaliaSelected
                  ? 'bg-[#BEF264] text-[#0A0A0A] border-[#a3d919]'
                  : 'bg-black/[0.04] dark:bg-[#18181b] text-[#111111] dark:text-[#E5E5E5] border-black/10 dark:border-[#262626]'
              }`}
            >
              <MapPin className="w-3 h-3" />
              <span>Italia</span>
              {isItaliaSelected && <Check className="w-3 h-3" strokeWidth={2.6} />}
            </motion.button>

            {specificLocations.map((loc) => {
              const isPrimary = homeLocation?.toLowerCase() === loc.toLowerCase();
              return (
                <div
                  key={loc}
                  className="inline-flex items-center rounded-full bg-[#BEF264] text-[#0A0A0A] border border-[#a3d919] text-xs font-semibold overflow-hidden"
                >
                  <button
                    type="button"
                    onClick={() => setHomeLocation(loc)}
                    title={`Imposta ${loc} come territorio principale`}
                    className="min-h-[34px] pl-3 pr-2 inline-flex items-center gap-1 cursor-pointer"
                  >
                    {isPrimary ? (
                      <Star className="w-3 h-3 fill-current shrink-0" />
                    ) : (
                      <MapPin className="w-3 h-3 shrink-0" />
                    )}
                    <span>{loc}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => toggleLocation(loc)}
                    aria-label={`Rimuovi ${loc}`}
                    className="min-h-[34px] pr-2.5 pl-1 inline-flex items-center justify-center opacity-70 hover:opacity-100 cursor-pointer"
                  >
                    <X className="w-3 h-3" strokeWidth={2.5} />
                  </button>
                </div>
              );
            })}
          </div>

          {feedback && (
            <div
              role={feedback.type === 'error' ? 'alert' : 'status'}
              className={`rounded-xl px-3.5 py-2 text-xs font-medium flex items-start gap-2 ${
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
        </section>
      </div>

      {/* Footer */}
      <div
        className={`px-5 sm:px-6 py-4 border-t border-black/8 dark:border-[#262626] flex items-center gap-3 shrink-0 ${
          mandatory ? 'justify-end' : 'justify-between'
        }`}
      >
        {!mandatory && (
          <button
            type="button"
            disabled={saving}
            onClick={onClose}
            className="min-h-[44px] px-3 rounded-full text-xs sm:text-sm font-medium text-[#666666] dark:text-[#9A9A9A] hover:text-[#111111] dark:hover:text-[#F5F5F5] cursor-pointer"
          >
            Annulla
          </button>
        )}

        <motion.button
          type="button"
          disabled={saving || selectedTopics.length === 0}
          whileTap={{ scale: 0.98 }}
          onClick={() => void handleSave()}
          className={`${
            mandatory ? 'w-full sm:w-auto' : ''
          } min-h-[46px] px-6 rounded-full bg-[#BEF264] text-[#0A0A0A] text-sm font-bold inline-flex items-center justify-center gap-2 hover:brightness-95 disabled:opacity-45 disabled:pointer-events-none transition-all cursor-pointer shadow-[0_8px_24px_rgba(190,242,100,0.28)]`}
        >
          {saving ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              <span>Salvataggio...</span>
            </>
          ) : (
            <>
              <span>{primaryCtaLabel}</span>
              <ArrowRight className="w-4 h-4" strokeWidth={2.4} />
            </>
          )}
        </motion.button>
      </div>
    </>
  );

  // Full-screen guided first-run onboarding view (replaces generic feed right after registration)
  if (mandatory) {
    if (!open) return null;
    return (
      <div
        role="main"
        aria-labelledby="onboarding-feed-title"
        className="relative min-h-[100dvh] w-full flex flex-col items-center justify-center p-4 sm:p-6 bg-[#F6F6F4] dark:bg-[#0A0A0A] text-[#111111] dark:text-[#F5F5F5] overflow-x-hidden"
      >
        <div
          aria-hidden="true"
          className="pointer-events-none fixed inset-0 overflow-hidden z-0 hidden dark:block"
        >
          <div
            className="absolute -top-44 left-1/2 -translate-x-1/2 w-[720px] max-w-[140vw] h-[420px] rounded-full blur-[130px] opacity-10"
            style={{
              background: 'radial-gradient(circle at 50% 42%, #BEF264 0%, transparent 70%)',
            }}
          />
        </div>

        <motion.div
          initial={{ opacity: 0, y: 18, scale: 0.98 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
          className="relative z-10 w-full max-w-xl max-h-[92dvh] flex flex-col rounded-3xl bg-white dark:bg-[#141414] border border-black/10 dark:border-[#262626] shadow-2xl overflow-hidden"
        >
          {cardBody}
        </motion.div>
      </div>
    );
  }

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
          transition={{ duration: 0.2 }}
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/65 backdrop-blur-md"
          onClick={(e) => {
            if (e.target === e.currentTarget && !saving) onClose();
          }}
        >
          <motion.div
            initial={{ opacity: 0, y: 24, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 18, scale: 0.97 }}
            transition={{ type: 'spring', stiffness: 380, damping: 32 }}
            className="w-full sm:max-w-xl max-h-[90dvh] flex flex-col rounded-t-3xl sm:rounded-3xl bg-white dark:bg-[#141414]/95 backdrop-blur-xl border border-black/10 dark:border-[#262626] shadow-2xl overflow-hidden pb-safe"
          >
            {cardBody}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
