import React, { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  AlertCircle,
  BadgeCheck,
  Bell,
  BellRing,
  Check,
  Compass,
  Loader2,
  LocateFixed,
  MapPin,
  Plus,
  Search,
  SlidersHorizontal,
  Sparkles,
  Users,
  X,
} from 'lucide-react';
import {
  Article,
  ReaderPreferences,
  TOPIC_TAGS,
  UserAccount,
} from '../types';
import { getInitials } from '../utils/dateUtils';
import {
  detectCurrentBrowserLocation,
  formatLocationTag,
} from '../utils/locationUtils';
import { stripHashPrefix } from '../utils/tagUtils';
import { Button, IconButton } from './Button';

interface PreferencesModalProps {
  open: boolean;
  preferences: ReaderPreferences;
  articles: Article[];
  users: UserAccount[];
  onSetHomeLocation: (location: string | null) => void;
  onToggleLocation: (location: string) => void;
  onAddLocations: (
    locations: string[],
    options?: { setAsHome?: string | null }
  ) => Promise<boolean>;
  onToggleLocationEmailAlert: (location: string) => void;
  onToggleTopic: (topic: string) => void;
  onToggleFollowAuthor: (authorId: string) => void;
  onSaveAndClose: () => Promise<boolean>;
  onOpenQuickSetup?: () => void;
  onClose: () => void;
}



export const PreferencesModal: React.FC<PreferencesModalProps> = ({
  open,
  preferences,
  articles,
  users,
  onSetHomeLocation,
  onToggleLocation,
  onAddLocations,
  onToggleLocationEmailAlert,
  onToggleTopic,
  onToggleFollowAuthor,
  onSaveAndClose,
  onOpenQuickSetup,
  onClose,
}) => {
  const [manualLocationInput, setManualLocationInput] = useState('');
  const [locating, setLocating] = useState(false);
  const [saving, setSaving] = useState(false);
  const [geoFeedback, setGeoFeedback] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  useEffect(() => {
    if (!open) {
      setGeoFeedback(null);
      setManualLocationInput('');
    }
  }, [open]);

  const userSpecificLocations = useMemo(() => {
    const seen = new Set<string>(['italia']);
    const list: string[] = [];

    const pushIfNew = (loc: string | null | undefined) => {
      if (!loc) return;
      const trimmed = stripHashPrefix(loc);
      if (!trimmed) return;
      const key = trimmed.toLowerCase();
      if (seen.has(key)) return;
      seen.add(key);
      list.push(trimmed);
    };

    pushIfNew(preferences.homeLocation);
    preferences.followedLocations.forEach((loc) => pushIfNew(loc));

    return list;
  }, [preferences.homeLocation, preferences.followedLocations]);

  const followedAuthorsList = useMemo(() => {
    return preferences.followedAuthorIds
      .map((id) => {
        const reg = users.find((u) => u.id === id);
        if (reg) {
          return {
            id: reg.id,
            name: reg.name,
            handle: reg.handle,
            verified: reg.verified,
          };
        }
        const art = articles.find((a) => a.authorId === id);
        if (art) {
          return {
            id: art.authorId,
            name: art.authorName,
            handle: art.authorHandle,
            verified: Boolean(art.authorVerified),
          };
        }
        return null;
      })
      .filter((item): item is { id: string; name: string; handle: string; verified: boolean } =>
        Boolean(item)
      );
  }, [preferences.followedAuthorIds, users, articles]);

  const handleDetectLocation = async () => {
    if (locating) return;
    setGeoFeedback(null);
    setLocating(true);
    try {
      const result = await detectCurrentBrowserLocation();
      if (!result.ok) {
        setGeoFeedback({
          type: 'error',
          message: result.error,
        });
        return;
      }

      await onAddLocations(result.detectedTags, {
        setAsHome: result.primaryLocation,
      });

      setGeoFeedback({
        type: 'success',
        message: `Posizione rilevata: ${result.detectedTags.join(' · ')} — salvata nel profilo.`,
      });
    } finally {
      setLocating(false);
    }
  };

  const handleManualAddLocation = async (e: React.FormEvent) => {
    e.preventDefault();
    const formatted = formatLocationTag(manualLocationInput);
    if (!formatted) {
      setGeoFeedback({
        type: 'error',
        message: 'Inserisci il nome di una città o regione valida.',
      });
      return;
    }

    setGeoFeedback(null);
    await onAddLocations([formatted]);
    setManualLocationInput('');
    setGeoFeedback({
      type: 'success',
      message: `Territorio ${formatted} aggiunto e salvato nel tuo profilo.`,
    });
  };

  const handleSaveAndRefresh = async () => {
    if (saving) return;
    setSaving(true);
    try {
      const pendingFormatted = formatLocationTag(manualLocationInput);
      if (pendingFormatted) {
        await onAddLocations([pendingFormatted]);
        setManualLocationInput('');
      }
      await onSaveAndClose();
    } finally {
      setSaving(false);
    }
  };

  const isItaliaFollowed = preferences.followedLocations.some(
    (l) => l.toLowerCase() === 'italia'
  );

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          role="dialog"
          aria-modal="true"
          aria-labelledby="preferences-modal-title"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/50 backdrop-blur-md"
          onClick={(e) => {
            if (e.target === e.currentTarget) onClose();
          }}
        >
          <motion.div
            initial={{ opacity: 0, y: 28, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.97 }}
            transition={{ type: 'spring', stiffness: 380, damping: 32 }}
            className="w-full sm:max-w-xl max-h-[90dvh] flex flex-col rounded-t-3xl sm:rounded-3xl liquid-glass-sheet overflow-hidden pb-safe"
          >
        {/* Native iOS Bottom Sheet Grabber Handle */}
        <div className="pt-2.5 pb-1 flex justify-center shrink-0">
          <span
            aria-hidden="true"
            className="w-10 h-1.5 rounded-full bg-black/15 dark:bg-white/25"
          />
        </div>

        {/* Header */}
        <div className="px-5 pt-2.5 pb-4 border-b border-black/5 dark:border-white/10 flex items-start justify-between gap-4 shrink-0">
          <div className="space-y-1">
            <h2
              id="preferences-modal-title"
              className="text-xl font-bold tracking-tight text-[#111111] dark:text-[#F5F5F5] inline-flex items-center gap-2"
            >
              <SlidersHorizontal className="w-5 h-5 text-[#84CC16] dark:text-[#A3E635]" />
              <span>Le tue Preferenze</span>
            </h2>
            <p className="text-xs text-[#666666] dark:text-[#9A9A9A]">
              Personalizza il feed «Per Te» rilevando la tua posizione o aggiungendo i tuoi territori e temi.
            </p>
          </div>

          <IconButton
            variant="secondary"
            size="md"
            onClick={onClose}
            aria-label="Chiudi preferenze"
          >
            <X className="w-[18px] h-[18px] shrink-0" strokeWidth={2} />
          </IconButton>
        </div>

        {/* Body */}
        <div className="overflow-y-auto px-5 py-5 space-y-6">
          {/* 1. Followed Territories: Auto-Detect + Manual Search + Active Chips */}
          <section className="space-y-3.5">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-sm font-bold text-[#111111] dark:text-[#F5F5F5] inline-flex items-center gap-1.5">
                <MapPin className="w-4 h-4 text-[#65A30D] dark:text-[#c4f82a]" />
                <span>Territori e città seguiti</span>
              </h3>
              <span className="text-[11px] font-medium text-[#666666] dark:text-[#9A9A9A] tabular-nums-clean">
                {preferences.followedLocations.length}{' '}
                {preferences.followedLocations.length === 1 ? 'attivo' : 'attivi'}
              </span>
            </div>

            {/* Prominent Geolocation Button */}
            <Button
              variant="primary"
              size="lg"
              onClick={() => void handleDetectLocation()}
              disabled={locating}
              className="w-full"
            >
              {locating ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Rilevamento posizione in corso...</span>
                </>
              ) : (
                <>
                  <LocateFixed className="w-4 h-4" strokeWidth={2.25} />
                  <span>Rileva posizione attuale</span>
                </>
              )}
            </Button>

            {/* Manual City / Region Search & Add Input */}
            <form onSubmit={(e) => void handleManualAddLocation(e)} className="flex items-center gap-2">
              <div className="relative flex-1 flex items-center rounded-full bg-black/[0.04] dark:bg-white/[0.06] border border-black/10 dark:border-white/12 focus-within:ring-2 focus-within:ring-[#c4f82a]/50 transition-shadow">
                <Search className="w-4 h-4 text-[#666666] dark:text-[#9A9A9A] ml-4 shrink-0" />
                <input
                  type="text"
                  value={manualLocationInput}
                  onChange={(e) => setManualLocationInput(e.target.value)}
                  placeholder="Cerca o aggiungi la tua città/regione..."
                  aria-label="Cerca o aggiungi città o regione"
                  className="w-full min-h-[42px] px-2.5 bg-transparent text-sm text-[#111111] dark:text-[#F5F5F5] placeholder:text-[#666666] dark:placeholder:text-[#9A9A9A] focus:outline-none"
                />
              </div>
              <Button
                type="submit"
                variant="secondary"
                size="md"
                disabled={!manualLocationInput.trim()}
                className="shrink-0"
              >
                <Plus className="w-3.5 h-3.5" strokeWidth={2.5} />
                <span>Aggiungi</span>
              </Button>
            </form>

            {/* Geolocation / Add Status Feedback */}
            {geoFeedback && (
              <div
                role={geoFeedback.type === 'error' ? 'alert' : 'status'}
                className={`rounded-2xl px-3.5 py-2.5 text-xs font-medium flex items-start gap-2 ${
                  geoFeedback.type === 'error'
                    ? 'bg-[#EF4444]/10 border border-[#EF4444]/25 text-[#DC2626] dark:text-[#F87171]'
                    : 'bg-[#BEF264]/20 border border-[#84CC16]/35 text-[#365314] dark:text-[#D9F99D]'
                }`}
              >
                {geoFeedback.type === 'error' ? (
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                ) : (
                  <Check className="w-4 h-4 shrink-0 mt-0.5" />
                )}
                <span className="leading-relaxed">{geoFeedback.message}</span>
              </div>
            )}

            <p className="text-xs text-[#666666] dark:text-[#9A9A9A]">
              Le cronache locali dei territori che segui hanno priorità nel feed «Per Te».
            </p>

            {/* Active Geographic Tags: Italia + User's Detected/Added Locations Only */}
            <div className="flex flex-wrap gap-2">
              <Button
                variant={isItaliaFollowed ? 'primary' : 'secondary'}
                size="sm"
                onClick={() => onToggleLocation('Italia')}
                aria-pressed={isItaliaFollowed}
              >
                <MapPin className="w-3 h-3" />
                <span>Italia</span>
                {isItaliaFollowed && <Check className="w-3 h-3" strokeWidth={2.5} />}
              </Button>

              {userSpecificLocations.map((loc) => {
                const selected = preferences.followedLocations.some(
                  (f) => stripHashPrefix(f).toLowerCase() === loc.toLowerCase()
                );
                return (
                  <Button
                    key={loc}
                    variant={selected ? 'primary' : 'secondary'}
                    size="sm"
                    onClick={() => onToggleLocation(loc)}
                    aria-pressed={selected}
                    title={selected ? `Rimuovi ${loc} dai territori seguiti` : `Segui ${loc}`}
                  >
                    <MapPin className="w-3 h-3" />
                    <span>{loc}</span>
                    {selected && <X className="w-3 h-3 opacity-70" strokeWidth={2.5} />}
                  </Button>
                );
              })}
            </div>

            {/* Territorial Email Alerts ("Ricevi via email") */}
            {preferences.followedLocations.length > 0 && (
              <div className="mt-2 rounded-2xl bg-black/[0.03] dark:bg-white/[0.04] border border-black/5 dark:border-white/10 p-3 space-y-2">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-[#666666] dark:text-[#9A9A9A] inline-flex items-center gap-1.5">
                  <Bell className="w-3 h-3 text-[#65A30D] dark:text-[#c4f82a]" />
                  <span>Ricevi via email · Avvisi territoriali</span>
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {preferences.followedLocations.map((loc) => {
                    const alertActive = preferences.emailAlertLocations.includes(loc);
                    return (
                      <Button
                        key={`alert-${loc}`}
                        variant={alertActive ? 'primary' : 'secondary'}
                        size="xs"
                        onClick={() => onToggleLocationEmailAlert(loc)}
                        aria-pressed={alertActive}
                      >
                        {alertActive ? (
                          <BellRing className="w-3 h-3" strokeWidth={2.25} />
                        ) : (
                          <Bell className="w-3 h-3" strokeWidth={2.25} />
                        )}
                        <span>{stripHashPrefix(loc)}</span>
                      </Button>
                    );
                  })}
                </div>
              </div>
            )}
          </section>

          {/* 2. Primary Home City / Region (Only #Italia + User's Own Detected/Added Locations) */}
          <section className="space-y-2.5 pt-4 border-t border-black/5 dark:border-white/10">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-sm font-bold text-[#111111] dark:text-[#F5F5F5] inline-flex items-center gap-1.5">
                <MapPin className="w-4 h-4 text-[#666666] dark:text-[#9A9A9A]" />
                <span>Città o Regione principale</span>
              </h3>
              <span className="text-[11px] font-medium text-[#666666] dark:text-[#9A9A9A]">
                Priorità massima in «Per Te»
              </span>
            </div>

            <div className="flex flex-wrap gap-2">
              {(() => {
                const isNationalOnly =
                  !preferences.homeLocation ||
                  stripHashPrefix(preferences.homeLocation).toLowerCase() === 'italia';
                return (
                  <Button
                    variant={isNationalOnly ? 'primary' : 'secondary'}
                    size="sm"
                    onClick={() => onSetHomeLocation(null)}
                    aria-pressed={isNationalOnly}
                  >
                    {isNationalOnly && <Check className="w-3.5 h-3.5" />}
                    <span>Solo Nazionale (Italia)</span>
                  </Button>
                );
              })()}

              {userSpecificLocations.map((city) => {
                const isHome =
                  stripHashPrefix(preferences.homeLocation).toLowerCase() === city.toLowerCase();
                return (
                  <Button
                    key={`home-${city}`}
                    variant={isHome ? 'primary' : 'secondary'}
                    size="sm"
                    onClick={() => onSetHomeLocation(city)}
                    aria-pressed={isHome}
                  >
                    {isHome && <Check className="w-3.5 h-3.5" />}
                    <span>{city}</span>
                  </Button>
                );
              })}
            </div>

            {userSpecificLocations.length === 0 && (
              <p className="text-xs text-[#666666] dark:text-[#9A9A9A]">
                Rileva la tua posizione o aggiungi una città sopra per selezionarla come territorio principale.
              </p>
            )}
          </section>

          {/* 3. Followed Topics */}
          <section className="space-y-2.5 pt-4 border-t border-black/5 dark:border-white/10">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-[#111111] dark:text-[#F5F5F5] inline-flex items-center gap-1.5">
                <Compass className="w-4 h-4 text-[#65A30D] dark:text-[#c4f82a]" />
                <span>Argomenti preferiti</span>
              </h3>
              <span className="text-[11px] font-medium text-[#666666] dark:text-[#9A9A9A] tabular-nums-clean">
                {preferences.followedTopics.length} selezionati
              </span>
            </div>

            <div className="flex flex-wrap gap-2">
              {TOPIC_TAGS.map((topic) => {
                const selected = preferences.followedTopics.some(
                  (t) => stripHashPrefix(t).toLowerCase() === topic.toLowerCase()
                );
                return (
                  <Button
                    key={topic}
                    variant={selected ? 'primary' : 'secondary'}
                    size="sm"
                    onClick={() => onToggleTopic(topic)}
                    aria-pressed={selected}
                  >
                    {selected && <Check className="w-3.5 h-3.5" />}
                    <span>{topic}</span>
                  </Button>
                );
              })}
            </div>
          </section>

          {/* 4. Followed Authors */}
          <section className="space-y-2.5 pt-4 border-t border-black/5 dark:border-white/10">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-[#111111] dark:text-[#F5F5F5] inline-flex items-center gap-1.5">
                <Users className="w-4 h-4 text-[#84CC16] dark:text-[#A3E635]" />
                <span>Autori seguiti</span>
              </h3>
              <span className="text-[11px] font-medium text-[#666666] dark:text-[#9A9A9A] tabular-nums-clean">
                {followedAuthorsList.length}
              </span>
            </div>

            {followedAuthorsList.length === 0 ? (
              <p className="text-xs text-[#666666] dark:text-[#9A9A9A]">
                Tocca il nome di qualsiasi giornalista o contributore negli articoli per seguirlo.
              </p>
            ) : (
              <div className="flex flex-wrap gap-2">
                {followedAuthorsList.map((author) => (
                  <div
                    key={author.id}
                    className="inline-flex items-center gap-2 pl-2 pr-2.5 py-1.5 rounded-full bg-black/5 dark:bg-white/8 border border-black/8 dark:border-white/10 text-xs font-semibold text-[#111111] dark:text-[#F5F5F5]"
                  >
                    <span className="w-6 h-6 rounded-full bg-[#111111] dark:bg-[#F5F5F5] text-white dark:text-[#111111] text-[10px] font-bold flex items-center justify-center">
                      {getInitials(author.name)}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      {author.name}
                      {author.verified && (
                        <BadgeCheck className="w-3.5 h-3.5 text-[#84CC16] dark:text-[#A3E635]" />
                      )}
                    </span>
                    <IconButton
                      variant="secondary"
                      size="sm"
                      onClick={() => onToggleFollowAuthor(author.id)}
                      aria-label={`Smetti di seguire ${author.name}`}
                      className="!w-6 !h-6 text-[#666666] dark:text-[#9A9A9A] hover:text-red-500"
                    >
                      <X className="w-3 h-3" />
                    </IconButton>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>

        {/* Footer */}
        <div className="px-5 py-4 border-t border-black/5 dark:border-white/10 flex flex-wrap items-center justify-between gap-2.5 shrink-0">
          {onOpenQuickSetup ? (
            <Button
              variant="secondary"
              size="md"
              onClick={onOpenQuickSetup}
            >
              <Sparkles className="w-3.5 h-3.5 text-[#65A30D] dark:text-[#c4f82a]" />
              <span>Personalizza il tuo feed</span>
            </Button>
          ) : (
            <span />
          )}

          <Button
            variant="primary"
            size="lg"
            disabled={saving}
            onClick={() => void handleSaveAndRefresh()}
            className="ml-auto px-6"
          >
            {saving && <Loader2 className="w-4 h-4 animate-spin" />}
            <span>{saving ? 'Salvataggio...' : 'Salva e aggiorna «Per Te»'}</span>
          </Button>
        </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
