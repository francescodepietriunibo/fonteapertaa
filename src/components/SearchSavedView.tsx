import React, { useMemo, useState } from 'react';
import {
  ArrowUpRight,
  BadgeCheck,
  Bookmark,
  ChevronRight,
  LogIn,
  LogOut,
  MapPin,
  PenSquare,
  Radio,
  RotateCcw,
  Search,
  SlidersHorizontal,
  UserCheck,
  X,
} from 'lucide-react';
import { Article, ReaderPreferences, UserAccount } from '../types';
import { formatRelativeTime, getInitials } from '../utils/dateUtils';
import { SwissImage } from './SwissImage';
import { PWAInstallButton } from './PWAInstallButton';

interface SearchSavedViewProps {
  mode: 'esplora' | 'profilo';
  articles: Article[];
  savedIds: string[];
  currentUser: UserAccount | null;
  preferences: ReaderPreferences;
  onOpenArticle: (articleId: string) => void;
  onOpenAuthor: (authorId: string) => void;
  onOpenPreferences: () => void;
  onToggleSaved: (articleId: string) => void;
  onSelectTagInFeed: (tag: string) => void;
  onRequestAuth: (reason?: string) => void;
  onLoginDemo: () => void;
  onLogout: () => void;
  onRequestWrite: () => void;
  onResetDemo: () => void;
  onGoHome: () => void;
}

export const SearchSavedView: React.FC<SearchSavedViewProps> = ({
  mode,
  articles,
  savedIds,
  currentUser,
  preferences,
  onOpenArticle,
  onOpenAuthor,
  onOpenPreferences,
  onToggleSaved,
  onSelectTagInFeed,
  onRequestAuth,
  onLoginDemo,
  onLogout,
  onRequestWrite,
  onResetDemo,
  onGoHome,
}) => {
  const [query, setQuery] = useState('');
  const [profileSection, setProfileSection] = useState<'salvati' | 'pubblicati'>('salvati');
  const [confirmReset, setConfirmReset] = useState(false);
  const [resetDoneMessage, setResetDoneMessage] = useState(false);

  const topicTagCounts = useMemo(() => {
    const map = new Map<string, number>();
    articles.forEach((article) => {
      article.tags.forEach((tag) => {
        map.set(tag, (map.get(tag) ?? 0) + 1);
      });
    });
    return Array.from(map.entries()).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
  }, [articles]);

  const localTagCounts = useMemo(() => {
    const map = new Map<string, number>();
    articles.forEach((article) => {
      article.localTags.forEach((loc) => {
        map.set(loc, (map.get(loc) ?? 0) + 1);
      });
    });
    return Array.from(map.entries()).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
  }, [articles]);

  const searchResults = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return articles;

    return articles.filter((article) => {
      if (article.title.toLowerCase().includes(q)) return true;
      if (article.summary.toLowerCase().includes(q)) return true;
      if (article.authorName.toLowerCase().includes(q)) return true;
      if (article.authorHandle.toLowerCase().includes(q)) return true;
      if (
        article.tags.some(
          (t) => t.toLowerCase().includes(q) || `#${t.toLowerCase()}`.includes(q)
        )
      ) {
        return true;
      }
      if (
        article.localTags.some(
          (l) => l.toLowerCase().includes(q) || `#${l.toLowerCase()}`.includes(q)
        )
      ) {
        return true;
      }
      if (
        article.sources?.some(
          (src) => src.label.toLowerCase().includes(q) || src.url.toLowerCase().includes(q)
        )
      ) {
        return true;
      }
      if (
        article.facts?.some(
          (row) => row.key.toLowerCase().includes(q) || row.value.toLowerCase().includes(q)
        )
      ) {
        return true;
      }
      if (
        article.sections.some(
          (sec) =>
            (sec.heading && sec.heading.toLowerCase().includes(q)) ||
            sec.content.toLowerCase().includes(q)
        )
      ) {
        return true;
      }
      return false;
    });
  }, [articles, query]);

  const savedArticles = useMemo(
    () => articles.filter((a) => savedIds.includes(a.id)),
    [articles, savedIds]
  );

  const authoredArticles = useMemo(() => {
    if (!currentUser) return [];
    return articles.filter((a) => a.authorId === currentUser.id);
  }, [articles, currentUser]);

  const handleConfirmReset = () => {
    onResetDemo();
    setConfirmReset(false);
    setResetDoneMessage(true);
    window.setTimeout(() => setResetDoneMessage(false), 3500);
  };

  // VIEW: ESPLORA (Tag, Città, Fonti & Ricerca)
  if (mode === 'esplora') {
    return (
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 sm:pt-8 pb-12 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
          <div className="space-y-1">
            <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-[#1D1D1F] dark:text-[#F5F5F7]">
              Esplora
            </h1>
            <p className="text-sm sm:text-base text-[#6E6E73] dark:text-[#8E8E93]">
              Cerca notizie, approfondimenti, città, autori, fonti primarie e #tag dell’edizione.
            </p>
          </div>

          <button
            type="button"
            onClick={onOpenPreferences}
            className="self-start sm:self-auto min-h-[40px] px-4 rounded-full liquid-glass text-xs font-semibold text-[#1D1D1F] dark:text-[#F5F5F7] inline-flex items-center gap-2 hover:opacity-85 transition-opacity cursor-pointer"
          >
            <SlidersHorizontal className="w-3.5 h-3.5 text-[#007AFF] dark:text-[#0A84FF]" />
            <span>Segui Città e Temi</span>
          </button>
        </div>

        {/* Liquid Glass Spotlight Search */}
        <div className="relative flex items-center rounded-2xl liquid-glass focus-within:ring-2 focus-within:ring-[#007AFF]/40">
          <Search className="w-4 h-4 text-[#6E6E73] dark:text-[#8E8E93] ml-4 shrink-0" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Cerca argomenti, città, autori o fonti (es. Milano, Sassuolo, BCE, INRIM)..."
            aria-label="Cerca su Fonte Aperta"
            className="w-full min-h-[50px] px-3 text-sm sm:text-base text-[#1D1D1F] dark:text-[#F5F5F7] placeholder:text-[#6E6E73] dark:placeholder:text-[#8E8E93] bg-transparent focus:outline-none"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              aria-label="Cancella ricerca"
              className="mr-2 w-8 h-8 rounded-full bg-black/10 dark:bg-white/15 flex items-center justify-center text-[#1D1D1F] dark:text-[#F5F5F7] cursor-pointer shrink-0"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Local & Topic Tag Directory */}
          <aside className="lg:col-span-4 space-y-4">
            <div className="rounded-3xl liquid-glass p-4 sm:p-5 space-y-3.5">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-bold text-[#1D1D1F] dark:text-[#F5F5F7] inline-flex items-center gap-1.5">
                  <MapPin className="w-4 h-4 text-[#FF3B30] dark:text-[#FF453A]" />
                  <span>Città e Territori</span>
                </h2>
                <span className="text-xs text-[#6E6E73] dark:text-[#8E8E93] tabular-nums-clean">
                  {localTagCounts.length}
                </span>
              </div>

              <div className="flex flex-wrap gap-2">
                {localTagCounts.map(([loc, count]) => {
                  const isSelected = query.trim().toLowerCase() === loc.toLowerCase();
                  return (
                    <button
                      key={loc}
                      type="button"
                      onClick={() => setQuery(isSelected ? '' : loc)}
                      className={`min-h-[36px] px-3 rounded-full text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer tabular-nums-clean ${
                        isSelected
                          ? 'bg-[#FF3B30] dark:bg-[#FF453A] text-white'
                          : 'bg-white/80 dark:bg-[#2C2C2E] border border-black/5 dark:border-white/10 text-[#1D1D1F] dark:text-[#F5F5F7]'
                      }`}
                    >
                      <span>#{loc}</span>
                      <span className="opacity-65">{count}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="rounded-3xl liquid-glass p-4 sm:p-5 space-y-3.5">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-bold text-[#1D1D1F] dark:text-[#F5F5F7]">
                  Temi e sezioni
                </h2>
                <span className="text-xs text-[#6E6E73] dark:text-[#8E8E93] tabular-nums-clean">
                  {topicTagCounts.length} tag
                </span>
              </div>

              <div className="flex flex-wrap gap-2">
                {topicTagCounts.map(([tag, count]) => {
                  const isSelected = query.trim().toLowerCase() === tag.toLowerCase();
                  return (
                    <button
                      key={tag}
                      type="button"
                      onClick={() => setQuery(isSelected ? '' : tag)}
                      className={`min-h-[36px] px-3.5 rounded-full text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer tabular-nums-clean ${
                        isSelected
                          ? 'bg-[#007AFF] dark:bg-[#0A84FF] text-white'
                          : 'bg-white/80 dark:bg-[#2C2C2E] border border-black/5 dark:border-white/10 text-[#1D1D1F] dark:text-[#F5F5F7]'
                      }`}
                    >
                      <span>#{tag}</span>
                      <span className="opacity-65">{count}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </aside>

          {/* Filtered Article Results */}
          <div className="lg:col-span-8 space-y-3">
            <div className="flex items-center justify-between px-1">
              <h2 className="text-sm font-bold text-[#1D1D1F] dark:text-[#F5F5F7]">
                {query.trim() ? `Risultati per "${query.trim()}"` : 'Tutti gli articoli'}
              </h2>
              <span className="text-xs text-[#6E6E73] dark:text-[#8E8E93] tabular-nums-clean">
                {searchResults.length} {searchResults.length === 1 ? 'articolo' : 'articoli'}
              </span>
            </div>

            {searchResults.length === 0 ? (
              <div className="rounded-3xl liquid-glass p-8 text-center space-y-3">
                <p className="text-base font-bold text-[#1D1D1F] dark:text-[#F5F5F7]">
                  Nessun articolo trovato
                </p>
                <p className="text-sm text-[#6E6E73] dark:text-[#8E8E93]">
                  Prova con un’altra parola chiave oppure seleziona un territorio o tema a fianco.
                </p>
                <button
                  type="button"
                  onClick={() => setQuery('')}
                  className="mt-1 min-h-[42px] px-5 rounded-full bg-[#1D1D1F] dark:bg-[#F5F5F7] text-white dark:text-[#000000] text-sm font-medium cursor-pointer"
                >
                  Mostra tutta l’edizione
                </button>
              </div>
            ) : (
              <div className="rounded-3xl liquid-glass divide-y divide-black/5 dark:divide-white/10 overflow-hidden">
                {searchResults.map((article) => (
                  <div
                    key={article.id}
                    className="p-4 sm:p-5 hover:bg-black/[0.03] dark:hover:bg-white/[0.04] transition-colors flex items-center gap-4 group"
                  >
                    <button
                      type="button"
                      onClick={() => onOpenArticle(article.id)}
                      className="w-16 h-16 sm:w-20 sm:h-20 rounded-xl overflow-hidden shrink-0 cursor-pointer block"
                    >
                      <SwissImage
                        src={article.coverImage}
                        alt={article.title}
                        aspectClassName="aspect-square"
                        className="rounded-xl"
                      />
                    </button>

                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex flex-wrap items-center gap-2 text-[11px] font-bold">
                        {article.format === 'flash' ? (
                          <span className="text-[#FF3B30] dark:text-[#FF453A] inline-flex items-center gap-1">
                            <Radio className="w-3 h-3" />
                            <span>{article.isLive ? 'IN DIRETTA' : 'NOTIZIA'}</span>
                          </span>
                        ) : (
                          <span className="text-[#007AFF] dark:text-[#0A84FF]">
                            APPROFONDIMENTO
                          </span>
                        )}
                        <span className="text-[#6E6E73] dark:text-[#8E8E93] font-medium tabular-nums-clean">
                          · {formatRelativeTime(article.publishedAt)}
                        </span>
                      </div>

                      <button
                        type="button"
                        onClick={() => onOpenArticle(article.id)}
                        className="block text-left cursor-pointer"
                      >
                        <h3 className="text-base font-bold text-[#1D1D1F] dark:text-[#F5F5F7] group-hover:text-[#007AFF] dark:group-hover:text-[#0A84FF] transition-colors line-clamp-2 leading-snug">
                          {article.title}
                        </h3>
                      </button>

                      <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-[#6E6E73] dark:text-[#8E8E93]">
                        <button
                          type="button"
                          onClick={() => onOpenAuthor(article.authorId)}
                          className="font-semibold text-[#1D1D1F] dark:text-[#F5F5F7] hover:text-[#007AFF] dark:hover:text-[#0A84FF] transition-colors cursor-pointer"
                        >
                          {article.authorName}
                        </button>
                        <span aria-hidden="true">·</span>
                        <span className="truncate">
                          {[...article.localTags, ...article.tags].map((t) => `#${t}`).join(' ')}
                        </span>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => onOpenArticle(article.id)}
                      aria-label={`Leggi ${article.title}`}
                      className="p-2 text-[#6E6E73] dark:text-[#8E8E93] shrink-0 group-hover:translate-x-0.5 transition-transform cursor-pointer"
                    >
                      <ChevronRight className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    );
  }

  // VIEW: PROFILO (Account Autore, Preferenze Città/Temi & Articoli Salvati)
  const displayedList =
    profileSection === 'pubblicati' && currentUser ? authoredArticles : savedArticles;

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 sm:pt-8 pb-14 space-y-6">
      {/* Author Account Card */}
      {currentUser ? (
        <section className="rounded-3xl liquid-glass p-5 sm:p-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-5">
            <div className="flex items-center gap-4">
              <span className="w-16 h-16 rounded-2xl bg-[#007AFF] dark:bg-[#0A84FF] text-white text-xl font-bold flex items-center justify-center shadow-sm shrink-0">
                {getInitials(currentUser.name)}
              </span>
              <div className="space-y-0.5">
                <h1 className="text-2xl font-bold tracking-tight text-[#1D1D1F] dark:text-[#F5F5F7] inline-flex items-center gap-1.5">
                  <span>{currentUser.name}</span>
                  {currentUser.verified && (
                    <BadgeCheck className="w-5 h-5 text-[#007AFF] dark:text-[#0A84FF]" />
                  )}
                </h1>
                <p className="text-sm text-[#6E6E73] dark:text-[#8E8E93]">
                  {currentUser.role} · {currentUser.handle}
                </p>
                <div className="flex items-center gap-3 pt-1 text-xs font-medium text-[#6E6E73] dark:text-[#8E8E93] tabular-nums-clean">
                  <span>
                    <strong className="text-[#1D1D1F] dark:text-[#F5F5F7]">
                      {authoredArticles.length}
                    </strong>{' '}
                    pubblicati
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>
                    <strong className="text-[#1D1D1F] dark:text-[#F5F5F7]">
                      {savedArticles.length}
                    </strong>{' '}
                    salvati
                  </span>
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 shrink-0">
              <button
                type="button"
                onClick={onRequestWrite}
                className="min-h-[44px] px-5 rounded-full bg-[#007AFF] dark:bg-[#0A84FF] text-white text-sm font-semibold inline-flex items-center gap-2 shadow-sm hover:opacity-95 transition-opacity cursor-pointer"
              >
                <PenSquare className="w-4 h-4" />
                <span>Scrivi articolo</span>
              </button>

              <button
                type="button"
                onClick={onLogout}
                className="min-h-[44px] px-4 rounded-full bg-black/5 dark:bg-white/10 text-sm font-medium text-[#1D1D1F] dark:text-[#F5F5F7] inline-flex items-center gap-2 hover:text-[#FF3B30] dark:hover:text-[#FF453A] transition-colors cursor-pointer"
              >
                <LogOut className="w-4 h-4" />
                <span>Esci</span>
              </button>
            </div>
          </div>
        </section>
      ) : (
        <section className="rounded-3xl liquid-glass p-6 sm:p-7 space-y-4">
          <div className="space-y-1.5">
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#1D1D1F] dark:text-[#F5F5F7]">
              Profilo e Redazione
            </h1>
            <p className="text-sm sm:text-base text-[#6E6E73] dark:text-[#8E8E93] max-w-xl">
              Leggere su Fonte Aperta è sempre gratuito e aperto. Accedi o crea un account per pubblicare notizie in tempo reale, aggiornare il Live Thread e proporre Note di Contesto.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-1">
            <button
              type="button"
              onClick={() => onRequestAuth('Accedi per pubblicare su Fonte Aperta')}
              className="min-h-[46px] px-6 rounded-full bg-[#007AFF] dark:bg-[#0A84FF] text-white text-sm font-semibold inline-flex items-center gap-2 shadow-sm hover:opacity-95 transition-opacity cursor-pointer"
            >
              <LogIn className="w-4 h-4" />
              <span>Accedi o registrati</span>
            </button>

            <button
              type="button"
              onClick={onLoginDemo}
              className="min-h-[46px] px-5 rounded-full bg-white/85 dark:bg-[#2C2C2E] border border-black/10 dark:border-white/10 text-sm font-semibold text-[#1D1D1F] dark:text-[#F5F5F7] inline-flex items-center gap-2 hover:opacity-90 transition-opacity cursor-pointer"
            >
              <UserCheck className="w-4 h-4 text-[#007AFF] dark:text-[#0A84FF]" />
              <span>Continua con Account Demo</span>
            </button>
          </div>
        </section>
      )}

      {/* Reader Preferences Summary Card ("Le tue Preferenze · Città e Temi") */}
      <section className="rounded-3xl liquid-glass p-5 sm:p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-2">
          <h2 className="text-base font-bold text-[#1D1D1F] dark:text-[#F5F5F7] inline-flex items-center gap-2">
            <SlidersHorizontal className="w-4 h-4 text-[#007AFF] dark:text-[#0A84FF]" />
            <span>Le tue Preferenze · Città e Temi</span>
          </h2>

          <div className="flex flex-wrap items-center gap-1.5">
            {preferences.homeLocation && (
              <span className="px-2.5 py-1 rounded-full bg-[#FF3B30]/12 dark:bg-[#FF453A]/20 text-[#FF3B30] dark:text-[#FF453A] text-xs font-semibold inline-flex items-center gap-1">
                <MapPin className="w-3 h-3" />
                <span>Città principale: #{preferences.homeLocation}</span>
              </span>
            )}
            {preferences.followedLocations
              .filter((loc) => loc !== preferences.homeLocation)
              .map((loc) => (
                <span
                  key={loc}
                  className="px-2.5 py-1 rounded-full bg-black/5 dark:bg-white/10 text-xs font-medium text-[#1D1D1F] dark:text-[#F5F5F7]"
                >
                  #{loc}
                </span>
              ))}
            {preferences.followedTopics.map((topic) => (
              <span
                key={topic}
                className="px-2.5 py-1 rounded-full bg-[#007AFF]/10 dark:bg-[#0A84FF]/18 text-xs font-semibold text-[#007AFF] dark:text-[#0A84FF]"
              >
                #{topic}
              </span>
            ))}
          </div>
        </div>

        <button
          type="button"
          onClick={onOpenPreferences}
          className="self-start md:self-auto min-h-[42px] px-5 rounded-full bg-[#1D1D1F] dark:bg-[#F5F5F7] text-white dark:text-[#000000] text-xs sm:text-sm font-semibold hover:opacity-90 transition-opacity cursor-pointer whitespace-nowrap shrink-0"
        >
          Modifica preferenze
        </button>
      </section>

      {/* Segmented Switch: Articoli Salvati vs I Miei Articoli */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="inline-grid grid-cols-2 p-1 rounded-full liquid-glass self-start">
          <button
            type="button"
            onClick={() => setProfileSection('salvati')}
            className={`min-h-[38px] px-4 rounded-full text-xs sm:text-sm font-semibold transition-all cursor-pointer tabular-nums-clean ${
              profileSection === 'salvati'
                ? 'bg-[#1D1D1F] text-white dark:bg-[#F5F5F7] dark:text-[#000000] shadow-sm'
                : 'text-[#6E6E73] dark:text-[#8E8E93]'
            }`}
          >
            Salvati ({savedArticles.length})
          </button>

          <button
            type="button"
            onClick={() => setProfileSection('pubblicati')}
            className={`min-h-[38px] px-4 rounded-full text-xs sm:text-sm font-semibold transition-all cursor-pointer tabular-nums-clean ${
              profileSection === 'pubblicati'
                ? 'bg-[#1D1D1F] text-white dark:bg-[#F5F5F7] dark:text-[#000000] shadow-sm'
                : 'text-[#6E6E73] dark:text-[#8E8E93]'
            }`}
          >
            I miei articoli ({authoredArticles.length})
          </button>
        </div>
      </div>

      {/* Article Cards Grid for Selected Profile Section */}
      {displayedList.length === 0 ? (
        <div className="rounded-3xl liquid-glass p-10 text-center space-y-3">
          <h2 className="text-lg font-bold text-[#1D1D1F] dark:text-[#F5F5F7]">
            {profileSection === 'pubblicati'
              ? currentUser
                ? 'Non hai ancora pubblicato articoli'
                : 'Accedi per gestire i tuoi articoli'
              : 'Nessun articolo salvato'}
          </h2>
          <p className="text-sm text-[#6E6E73] dark:text-[#8E8E93] max-w-sm mx-auto">
            {profileSection === 'pubblicati'
              ? currentUser
                ? 'Scrivi una notizia flash o un approfondimento editoriale: apparirà subito in Prima Pagina.'
                : 'Usa l’Account Demo o crea il tuo profilo gratuito per iniziare a scrivere.'
              : 'Tocca il segnalibro su qualsiasi notizia o approfondimento per conservarlo qui.'}
          </p>
          <div className="pt-2">
            {profileSection === 'pubblicati' ? (
              <button
                type="button"
                onClick={onRequestWrite}
                className="min-h-[44px] px-5 rounded-full bg-[#007AFF] dark:bg-[#0A84FF] text-white text-sm font-semibold cursor-pointer"
              >
                Scrivi il primo articolo
              </button>
            ) : (
              <button
                type="button"
                onClick={onGoHome}
                className="min-h-[44px] px-5 rounded-full bg-[#1D1D1F] dark:bg-[#F5F5F7] text-white dark:text-[#000000] text-sm font-semibold cursor-pointer"
              >
                Torna a Prima Pagina
              </button>
            )}
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {displayedList.map((article) => (
            <article
              key={article.id}
              className="rounded-2xl liquid-glass p-4 flex flex-col justify-between gap-4"
            >
              <div className="flex items-start gap-4">
                <button
                  type="button"
                  onClick={() => onOpenArticle(article.id)}
                  className="w-24 h-24 rounded-xl overflow-hidden shrink-0 cursor-pointer block"
                >
                  <SwissImage
                    src={article.coverImage}
                    alt={article.title}
                    aspectClassName="aspect-square"
                    className="rounded-xl"
                  />
                </button>

                <div className="min-w-0 flex-1 space-y-1.5">
                  <div className="flex items-start justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => onOpenArticle(article.id)}
                      className="text-left group cursor-pointer"
                    >
                      <h3 className="text-base font-bold text-[#1D1D1F] dark:text-[#F5F5F7] group-hover:text-[#007AFF] dark:group-hover:text-[#0A84FF] transition-colors leading-snug line-clamp-2">
                        {article.title}
                      </h3>
                    </button>

                    {profileSection === 'salvati' && (
                      <button
                        type="button"
                        onClick={() => onToggleSaved(article.id)}
                        aria-label={`Rimuovi ${article.title} dai salvati`}
                        className="min-w-[36px] min-h-[36px] rounded-full bg-[#007AFF]/12 text-[#007AFF] dark:text-[#0A84FF] flex items-center justify-center hover:bg-[#007AFF] hover:text-white transition-colors cursor-pointer shrink-0"
                      >
                        <Bookmark className="w-4 h-4" fill="currentColor" />
                      </button>
                    )}
                  </div>

                  <p className="text-xs text-[#6E6E73] dark:text-[#8E8E93] line-clamp-2">
                    {article.summary}
                  </p>
                </div>
              </div>

              <div className="pt-3 border-t border-black/5 dark:border-white/10 flex items-center justify-between gap-2">
                <div className="flex flex-wrap gap-1.5">
                  {article.localTags.map((loc) => (
                    <button
                      key={`loc-${loc}`}
                      type="button"
                      onClick={() => onSelectTagInFeed(loc)}
                      className="px-2 py-0.5 rounded-full bg-[#FF3B30]/10 dark:bg-[#FF453A]/15 text-xs font-medium text-[#FF3B30] dark:text-[#FF453A] cursor-pointer"
                    >
                      #{loc}
                    </button>
                  ))}
                  {article.tags.map((tag) => (
                    <button
                      key={tag}
                      type="button"
                      onClick={() => onSelectTagInFeed(tag)}
                      className="px-2.5 py-0.5 rounded-full bg-black/5 dark:bg-white/10 text-xs font-medium text-[#6E6E73] dark:text-[#A1A1A6] hover:text-[#007AFF] cursor-pointer"
                    >
                      #{tag}
                    </button>
                  ))}
                </div>

                <button
                  type="button"
                  onClick={() => onOpenArticle(article.id)}
                  className="text-xs font-semibold text-[#007AFF] dark:text-[#0A84FF] inline-flex items-center gap-1 hover:underline cursor-pointer shrink-0"
                >
                  <span>Leggi</span>
                  <ArrowUpRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </article>
          ))}
        </div>
      )}

      {/* Profile Footer: PWA Install & Ripristina Edizione Demo */}
      <section className="rounded-3xl liquid-glass p-5 sm:p-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-5">
          <div className="space-y-1">
            <h2 className="text-base font-bold text-[#1D1D1F] dark:text-[#F5F5F7]">
              Edizione locale e app sul dispositivo
            </h2>
            <p className="text-sm text-[#6E6E73] dark:text-[#8E8E93] max-w-xl">
              Articoli, preferenze territoriali, Note di Contesto e segnalibri sono salvati sul tuo dispositivo. Puoi ripristinare in qualsiasi momento l’edizione dimostrativa iniziale.
            </p>
            {resetDoneMessage && (
              <p role="status" className="pt-1 text-xs font-semibold text-[#007AFF] dark:text-[#0A84FF]">
                Edizione Demo ripristinata correttamente.
              </p>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <PWAInstallButton />

            {!confirmReset ? (
              <button
                type="button"
                onClick={() => setConfirmReset(true)}
                className="min-h-[44px] px-4 rounded-full bg-white/85 dark:bg-[#2C2C2E] border border-black/10 dark:border-white/10 text-sm font-medium text-[#1D1D1F] dark:text-[#F5F5F7] inline-flex items-center gap-2 hover:opacity-85 transition-opacity cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
                <span>Ripristina Edizione Demo</span>
              </button>
            ) : (
              <div className="flex items-center gap-2 rounded-full bg-white/95 dark:bg-[#2C2C2E] border border-[#FF3B30]/35 p-1.5 pl-4">
                <span className="text-xs font-semibold text-[#FF3B30] dark:text-[#FF453A]">
                  Confermi?
                </span>
                <button
                  type="button"
                  onClick={handleConfirmReset}
                  className="min-h-[34px] px-3.5 rounded-full bg-[#FF3B30] text-white text-xs font-semibold cursor-pointer"
                >
                  Ripristina
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmReset(false)}
                  className="min-h-[34px] px-3 rounded-full bg-black/5 dark:bg-white/10 text-xs font-medium text-[#1D1D1F] dark:text-[#F5F5F7] cursor-pointer"
                >
                  Annulla
                </button>
              </div>
            )}
          </div>
        </div>
      </section>
    </div>
  );
};
