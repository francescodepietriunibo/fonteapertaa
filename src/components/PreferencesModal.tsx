import React, { useEffect, useMemo } from 'react';
import {
  BadgeCheck,
  Bell,
  BellRing,
  Check,
  Compass,
  MapPin,
  SlidersHorizontal,
  Users,
  X,
} from 'lucide-react';
import { SEED_AUTHORS } from '../data/seedArticles';
import {
  Article,
  LOCAL_TAGS,
  ReaderPreferences,
  TOPIC_TAGS,
  UserAccount,
} from '../types';
import { getInitials } from '../utils/dateUtils';

interface PreferencesModalProps {
  open: boolean;
  preferences: ReaderPreferences;
  articles: Article[];
  users: UserAccount[];
  onSetHomeLocation: (location: string | null) => void;
  onToggleLocation: (location: string) => void;
  onToggleLocationEmailAlert: (location: string) => void;
  onToggleTopic: (topic: string) => void;
  onToggleFollowAuthor: (authorId: string) => void;
  onClose: () => void;
}

export const PreferencesModal: React.FC<PreferencesModalProps> = ({
  open,
  preferences,
  articles,
  users,
  onSetHomeLocation,
  onToggleLocation,
  onToggleLocationEmailAlert,
  onToggleTopic,
  onToggleFollowAuthor,
  onClose,
}) => {
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  const followedAuthorsList = useMemo(() => {
    return preferences.followedAuthorIds
      .map((id) => {
        if (SEED_AUTHORS[id]) {
          return {
            id,
            name: SEED_AUTHORS[id].name,
            handle: SEED_AUTHORS[id].handle,
            verified: SEED_AUTHORS[id].verified,
          };
        }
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

  if (!open) return null;

  const cityChoices = LOCAL_TAGS.filter((loc) => loc !== 'Italia');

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
              Personalizza il feed «Per Te» scegliendo città, territori e temi che vuoi seguire.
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
          {/* 1. Home City / Region */}
          <section className="space-y-2.5">
            <div className="flex items-center justify-between">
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
                <span>Solo Nazionale (#Italia)</span>
              </button>

              {cityChoices.map((city) => {
                const isHome = preferences.homeLocation === city;
                return (
                  <button
                    key={city}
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
                    <span>#{city}</span>
                  </button>
                );
              })}
            </div>
          </section>

          {/* 2. Additional Followed Territories */}
          <section className="space-y-2.5 pt-4 border-t border-black/5 dark:border-white/10">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-[#111111] dark:text-[#F5F5F5]">
                Territori e città seguiti
              </h3>
              <span className="text-[11px] font-medium text-[#666666] dark:text-[#9A9A9A] tabular-nums-clean">
                {preferences.followedLocations.length} attivi
              </span>
            </div>
            <p className="text-xs text-[#666666] dark:text-[#9A9A9A]">
              Le cronache locali di altre città non selezionate saranno mostrate in fondo al feed «Per Te».
            </p>

            <div className="flex flex-wrap gap-2">
              {LOCAL_TAGS.map((loc) => {
                const selected = preferences.followedLocations.includes(loc);
                return (
                  <button
                    key={loc}
                    type="button"
                    onClick={() => onToggleLocation(loc)}
                    aria-pressed={selected}
                    className={`min-h-[36px] px-3.5 rounded-full text-xs font-semibold inline-flex items-center gap-1.5 transition-all cursor-pointer ${
                      selected
                        ? 'bg-[#BEF264] text-[#111111] shadow-sm'
                        : 'bg-black/5 dark:bg-white/8 text-[#111111] dark:text-[#F5F5F5]'
                    }`}
                  >
                    <MapPin className="w-3 h-3" />
                    <span>#{loc}</span>
                  </button>
                );
              })}
            </div>

            {/* Territorial Email Alerts ("Ricevi via email") */}
            {preferences.followedLocations.length > 0 && (
              <div className="mt-3 rounded-2xl bg-black/[0.03] dark:bg-white/[0.04] border border-black/5 dark:border-white/10 p-3 space-y-2">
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
                        <span>#{loc}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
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
                    <span>#{topic}</span>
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
            onClick={onClose}
            className="min-h-[44px] px-6 rounded-full bg-[#BEF264] text-[#111111] text-sm font-semibold shadow-sm hover:opacity-95 transition-opacity cursor-pointer"
          >
            Salva e aggiorna «Per Te»
          </button>
        </div>
      </div>
    </div>
  );
};
