import React, { useEffect, useMemo, useState } from 'react';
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
import { stripHashPrefix } from '../utils/tagUtils';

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
  onClose: () => void;
}

interface NominatimAddress {
  city?: string;
  town?: string;
  village?: string;
  municipality?: string;
  hamlet?: string;
  state?: string;
  region?: string;
}

interface NominatimResponse {
  address?: NominatimAddress;
}

function formatLocationTag(raw: string): string {
  const cleaned = raw
    .trim()
    .replace(/^#+/, '')
    .replace(/[\u0000-\u001F\u007F]/g, '');

  if (!cleaned) return '';

  const parts = cleaned
    .split(/[\s\-_/']+/)
    .map((part) => part.replace(/[^\p{L}\p{N}]/gu, ''))
    .filter(Boolean);

  if (parts.length === 0) return '';

  return parts
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join('')
    .slice(0, 48);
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

  const handleDetectLocation = () => {
    if (locating) return;
    setGeoFeedback(null);

    if (typeof navigator === 'undefined' || !('geolocation' in navigator)) {
      setGeoFeedback({
        type: 'error',
        message:
          'La geolocalizzazione non è supportata dal tuo browser. Puoi aggiungere manualmente la tua città qui sotto.',
      });
      return;
    }

    setLocating(true);

    navigator.geolocation.getCurrentPosition(
      async (position) => {
        const { latitude, longitude } = position.coords;
        if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) {
          setLocating(false);
          setGeoFeedback({
            type: 'error',
            message:
              'Coordinate non valide ricevute dal dispositivo. Inserisci la città manualmente qui sotto.',
          });
          return;
        }

        const controller = new AbortController();
        const timeoutId = window.setTimeout(() => controller.abort(), 10000);

        try {
          const url = `https://nominatim.openstreetmap.org/reverse?format=json&lat=${encodeURIComponent(
            String(latitude)
          )}&lon=${encodeURIComponent(String(longitude))}&accept-language=it`;

          const response = await fetch(url, {
            method: 'GET',
            headers: { Accept: 'application/json' },
            signal: controller.signal,
          });

          if (!response.ok) {
            throw new Error(`HTTP ${response.status}`);
          }

          const data = (await response.json()) as NominatimResponse;
          const addr = data?.address;

          const rawCity =
            addr?.city ||
            addr?.town ||
            addr?.village ||
            addr?.municipality ||
            addr?.hamlet ||
            '';
          const rawRegion = addr?.state || addr?.region || '';

          const cityTag = formatLocationTag(rawCity);
          const regionTag = formatLocationTag(rawRegion);

          const detectedTags: string[] = [];
          if (cityTag && cityTag.toLowerCase() !== 'italia') {
            detectedTags.push(cityTag);
          }
          if (
            regionTag &&
            regionTag.toLowerCase() !== 'italia' &&
            regionTag.toLowerCase() !== cityTag.toLowerCase()
          ) {
            detectedTags.push(regionTag);
          }

          if (detectedTags.length === 0) {
            setGeoFeedback({
              type: 'error',
              message:
                'Posizione rilevata, ma non è stato possibile identificare città o regione. Aggiungile manualmente qui sotto.',
            });
            return;
          }

          const primaryLocation = cityTag || regionTag;
          await onAddLocations(detectedTags, { setAsHome: primaryLocation });

          setGeoFeedback({
            type: 'success',
            message: `Posizione rilevata: ${detectedTags.join(' · ')} — salvata nel profilo.`,
          });
        } catch {
          setGeoFeedback({
            type: 'error',
            message:
              'Impossibile recuperare il nome della località in questo momento. Riprova o inserisci la città manualmente.',
          });
        } finally {
          window.clearTimeout(timeoutId);
          setLocating(false);
        }
      },
      (geoError) => {
        setLocating(false);
        if (geoError.code === geoError.PERMISSION_DENIED) {
          setGeoFeedback({
            type: 'error',
            message:
              'Permesso di geolocalizzazione negato. Abilita la posizione nelle impostazioni del browser oppure aggiungi manualmente la tua città.',
          });
        } else if (geoError.code === geoError.TIMEOUT) {
          setGeoFeedback({
            type: 'error',
            message:
              'Tempo scaduto durante il rilevamento della posizione. Riprova o inserisci la città manualmente.',
          });
        } else {
          setGeoFeedback({
            type: 'error',
            message:
              'Posizione attuale non disponibile al momento. Puoi comunque aggiungere manualmente la tua città qui sotto.',
          });
        }
      },
      {
        enableHighAccuracy: false,
        timeout: 10000,
        maximumAge: 300000,
      }
    );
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

  if (!open) return null;

  const isItaliaFollowed = preferences.followedLocations.some(
    (l) => l.toLowerCase() === 'italia'
  );

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="preferences-modal-title"
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/45 backdrop-blur-md ios-backdrop-enter"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full sm:max-w-xl max-h-[90dvh] flex flex-col rounded-t-3xl sm:rounded-3xl liquid-glass-sheet ios-sheet-enter overflow-hidden pb-safe">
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

          <button
            type="button"
            onClick={onClose}
            aria-label="Chiudi preferenze"
            className="w-9 h-9 rounded-full bg-black/5 dark:bg-white/10 text-[#111111] dark:text-[#F5F5F5] flex items-center justify-center hover:bg-black/10 dark:hover:bg-white/15 active:scale-[0.95] transition-all duration-150 cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="overflow-y-auto px-5 py-5 space-y-6">
          {/* 1. Followed Territories: Auto-Detect + Manual Search + Active Chips */}
          <section className="space-y-3.5">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-sm font-bold text-[#111111] dark:text-[#F5F5F5] inline-flex items-center gap-1.5">
                <MapPin className="w-4 h-4 text-[#84CC16] dark:text-[#A3E635]" />
                <span>Territori e città seguiti</span>
              </h3>
              <span className="text-[11px] font-medium text-[#666666] dark:text-[#9A9A9A] tabular-nums-clean">
                {preferences.followedLocations.length}{' '}
                {preferences.followedLocations.length === 1 ? 'attivo' : 'attivi'}
              </span>
            </div>

            {/* Prominent Geolocation Button */}
            <button
              type="button"
              onClick={handleDetectLocation}
              disabled={locating}
              className="w-full min-h-[46px] px-4 rounded-2xl bg-[#BEF264] text-[#111111] text-sm font-semibold shadow-[inset_0_1px_0_0_rgba(255,255,255,0.65),0_4px_14px_rgba(190,242,100,0.22)] hover:opacity-95 active:scale-[0.98] disabled:opacity-70 disabled:pointer-events-none transition-all inline-flex items-center justify-center gap-2 cursor-pointer"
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
            </button>

            {/* Manual City / Region Search & Add Input */}
            <form onSubmit={(e) => void handleManualAddLocation(e)} className="flex items-center gap-2">
              <div className="relative flex-1 flex items-center rounded-2xl bg-black/[0.04] dark:bg-white/[0.06] border border-black/10 dark:border-white/12 focus-within:ring-2 focus-within:ring-[#84CC16]/50 transition-shadow">
                <Search className="w-4 h-4 text-[#666666] dark:text-[#9A9A9A] ml-3.5 shrink-0" />
                <input
                  type="text"
                  value={manualLocationInput}
                  onChange={(e) => setManualLocationInput(e.target.value)}
                  placeholder="Cerca o aggiungi la tua città/regione..."
                  aria-label="Cerca o aggiungi città o regione"
                  className="w-full min-h-[44px] px-2.5 bg-transparent text-sm text-[#111111] dark:text-[#F5F5F5] placeholder:text-[#666666] dark:placeholder:text-[#9A9A9A] focus:outline-none"
                />
              </div>
              <button
                type="submit"
                disabled={!manualLocationInput.trim()}
                className="min-h-[44px] px-4 rounded-2xl bg-[#111111] dark:bg-[#F5F5F5] text-white dark:text-[#111111] text-xs sm:text-sm font-semibold hover:opacity-90 active:scale-[0.97] disabled:opacity-40 disabled:pointer-events-none transition-all inline-flex items-center gap-1.5 cursor-pointer shrink-0"
              >
                <Plus className="w-3.5 h-3.5" strokeWidth={2.5} />
                <span>Aggiungi</span>
              </button>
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
              <button
                type="button"
                onClick={() => onToggleLocation('Italia')}
                aria-pressed={isItaliaFollowed}
                className={`min-h-[38px] px-3.5 rounded-full text-xs font-semibold inline-flex items-center gap-1.5 transition-all cursor-pointer ${
                  isItaliaFollowed
                    ? 'bg-[#BEF264] text-[#111111] shadow-sm'
                    : 'bg-black/5 dark:bg-white/8 text-[#111111] dark:text-[#F5F5F5]'
                }`}
              >
                <MapPin className="w-3 h-3" />
                <span>Italia</span>
                {isItaliaFollowed && <Check className="w-3 h-3" strokeWidth={2.5} />}
              </button>

              {userSpecificLocations.map((loc) => {
                const selected = preferences.followedLocations.some(
                  (f) => stripHashPrefix(f).toLowerCase() === loc.toLowerCase()
                );
                return (
                  <button
                    key={loc}
                    type="button"
                    onClick={() => onToggleLocation(loc)}
                    aria-pressed={selected}
                    title={selected ? `Rimuovi ${loc} dai territori seguiti` : `Segui ${loc}`}
                    className={`min-h-[38px] px-3.5 rounded-full text-xs font-semibold inline-flex items-center gap-1.5 transition-all cursor-pointer ${
                      selected
                        ? 'bg-[#BEF264] text-[#111111] shadow-sm'
                        : 'bg-black/5 dark:bg-white/8 text-[#111111] dark:text-[#F5F5F5]'
                    }`}
                  >
                    <MapPin className="w-3 h-3" />
                    <span>{loc}</span>
                    {selected && <X className="w-3 h-3 opacity-70" strokeWidth={2.5} />}
                  </button>
                );
              })}
            </div>

            {/* Territorial Email Alerts ("Ricevi via email") */}
            {preferences.followedLocations.length > 0 && (
              <div className="mt-2 rounded-2xl bg-black/[0.03] dark:bg-white/[0.04] border border-black/5 dark:border-white/10 p-3 space-y-2">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-[#666666] dark:text-[#9A9A9A] inline-flex items-center gap-1.5">
                  <Bell className="w-3 h-3 text-[#84CC16] dark:text-[#A3E635]" />
                  <span>Ricevi via email · Avvisi territoriali</span>
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {preferences.followedLocations.map((loc) => {
                    const alertActive = preferences.emailAlertLocations.includes(loc);
                    return (
                      <button
                        key={`alert-${loc}`}
                        type="button"
                        onClick={() => onToggleLocationEmailAlert(loc)}
                        aria-pressed={alertActive}
                        className={`min-h-[32px] px-3 rounded-full text-xs font-semibold inline-flex items-center gap-1.5 transition-all cursor-pointer ${
                          alertActive
                            ? 'bg-[#BEF264] text-[#111111] shadow-sm'
                            : 'bg-white/80 dark:bg-white/8 border border-black/8 dark:border-white/10 text-[#666666] dark:text-[#A1A1A6] hover:text-[#111111] dark:hover:text-[#F5F5F5]'
                        }`}
                      >
                        {alertActive ? (
                          <BellRing className="w-3 h-3" strokeWidth={2.25} />
                        ) : (
                          <Bell className="w-3 h-3" strokeWidth={2.25} />
                        )}
                        <span>{stripHashPrefix(loc)}</span>
                      </button>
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
              <button
                type="button"
                onClick={() => onSetHomeLocation(null)}
                aria-pressed={preferences.homeLocation === null}
                className={`min-h-[38px] px-3.5 rounded-full text-xs font-semibold inline-flex items-center gap-1.5 transition-all cursor-pointer ${
                  preferences.homeLocation === null
                    ? 'bg-[#BEF264] text-[#111111] shadow-sm'
                    : 'bg-black/5 dark:bg-white/8 text-[#111111] dark:text-[#F5F5F5]'
                }`}
              >
                {preferences.homeLocation === null && <Check className="w-3.5 h-3.5" />}
                <span>Solo Nazionale (Italia)</span>
              </button>

              {userSpecificLocations.map((city) => {
                const isHome =
                  stripHashPrefix(preferences.homeLocation).toLowerCase() === city.toLowerCase();
                return (
                  <button
                    key={`home-${city}`}
                    type="button"
                    onClick={() => onSetHomeLocation(city)}
                    aria-pressed={isHome}
                    className={`min-h-[38px] px-3.5 rounded-full text-xs font-semibold inline-flex items-center gap-1.5 transition-all cursor-pointer ${
                      isHome
                        ? 'bg-[#BEF264] text-[#111111] shadow-sm'
                        : 'bg-black/5 dark:bg-white/8 text-[#111111] dark:text-[#F5F5F5]'
                    }`}
                  >
                    {isHome && <Check className="w-3.5 h-3.5" />}
                    <span>{city}</span>
                  </button>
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
                <Compass className="w-4 h-4 text-[#84CC16] dark:text-[#A3E635]" />
                <span>Argomenti preferiti</span>
              </h3>
              <span className="text-[11px] font-medium text-[#666666] dark:text-[#9A9A9A] tabular-nums-clean">
                {preferences.followedTopics.length} selezionati
              </span>
            </div>

            <div className="flex flex-wrap gap-2">
              {TOPIC_TAGS.map((topic) => {
                const selected = preferences.followedTopics.includes(topic);
                return (
                  <button
                    key={topic}
                    type="button"
                    onClick={() => onToggleTopic(topic)}
                    aria-pressed={selected}
                    className={`min-h-[38px] px-3.5 rounded-full text-xs font-semibold inline-flex items-center gap-1.5 transition-all cursor-pointer ${
                      selected
                        ? 'bg-[#BEF264] text-[#111111] shadow-sm'
                        : 'bg-black/5 dark:bg-white/8 text-[#111111] dark:text-[#F5F5F5]'
                    }`}
                  >
                    {selected && <Check className="w-3.5 h-3.5" />}
                    <span>{topic}</span>
                  </button>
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
                    <button
                      type="button"
                      onClick={() => onToggleFollowAuthor(author.id)}
                      aria-label={`Smetti di seguire ${author.name}`}
                      className="w-5 h-5 rounded-full bg-black/5 dark:bg-white/10 flex items-center justify-center text-[#666666] dark:text-[#9A9A9A] hover:text-[#EF4444] cursor-pointer"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>

        {/* Footer */}
        <div className="px-5 py-4 border-t border-black/5 dark:border-white/10 flex justify-end shrink-0">
          <button
            type="button"
            disabled={saving}
            onClick={() => void handleSaveAndRefresh()}
            className="min-h-[44px] px-6 rounded-full bg-[#BEF264] text-[#111111] text-sm font-semibold shadow-sm hover:opacity-95 disabled:opacity-70 disabled:pointer-events-none transition-opacity inline-flex items-center gap-2 cursor-pointer"
          >
            {saving && <Loader2 className="w-4 h-4 animate-spin" />}
            <span>{saving ? 'Salvataggio...' : 'Salva e aggiorna «Per Te»'}</span>
          </button>
        </div>
      </div>
    </div>
  );
};
