import React, { useMemo, useState } from 'react';
import {
  ArrowUpRight,
  BadgeCheck,
  Bookmark,
  ChevronRight,
  Edit3,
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
import { formatRelativeTime } from '../utils/dateUtils';
import { SwissImage } from './SwissImage';
import { UserAvatar } from './UserAvatar';
import { PWAInstallCard } from './PWAInstallButton';

interface SearchSavedViewProps {
  mode: 'esplora' | 'profilo';
  articles: Article[];
  savedIds: string[];
  currentUser: UserAccount | null;
  preferences: ReaderPreferences;
  onOpenArticle: (articleId: string) => void;
  onOpenAuthor: (authorId: string) => void;
  onOpenPreferences: () => void;
  onOpenEditProfile: () => void;
  onToggleSaved: (articleId: string) => void;
  onSelectTagInFeed: (tag: string) => void;
  onRequestAuth: (reason?: string) => void;
  onLoginWithGoogle: () => void;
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
  onOpenEditProfile,
  onToggleSaved,
  onSelectTagInFeed,
  onRequestAuth,
  onLoginWithGoogle,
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

  // VIEW: ESPLORA — Compact & Slim Above-the-Fold Mobile-Native Discovery
  if (mode === 'esplora') {
    return (
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 pt-5 sm:pt-7 pb-28 space-y-4">
        <div className="flex items-center justify-between gap-3">
          <h1 className="text-[32px] sm:text-[38px] font-bold tracking-[-0.025em] leading-tight text-[#111111] dark:text-[#F5F5F5]">
            Esplora
          </h1>

          <button
            type="button"
            onClick={onOpenPreferences}
            className="min-h-[38px] pl-2 pr-3.5 rounded-[14px] liquid-glass text-xs font-semibold text-[#111111] dark:text-[#F5F5F5] inline-flex items-center gap-2 hover:opacity-85 active:scale-[0.98] transition-all duration-150 cursor-pointer shrink-0"
          >
            <span className="w-6 h-6 rounded-[8px] bg-black/[0.06] dark:bg-white/[0.1] flex items-center justify-center shrink-0">
              <SlidersHorizontal
                className="w-3.5 h-3.5 text-[#111111] dark:text-[#BEF264]"
                strokeWidth={2.25}
              />
            </span>
            <span>Preferenze</span>
          </button>
        </div>

        {/* Frosted Spotlight Search Bar */}
        <div className="relative flex items-center rounded-2xl liquid-glass focus-within:ring-2 focus-within:ring-[#84CC16]/50">
          <span className="w-8 h-8 rounded-[10px] bg-black/[0.05] dark:bg-white/[0.08] flex items-center justify-center ml-2.5 shrink-0">
            <Search className="w-4 h-4 text-[#111111] dark:text-[#F5F5F5]" strokeWidth={2.35} />
          </span>
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Cerca notizie, città, firme o fonti primarie..."
            aria-label="Cerca su Fonte Aperta"
            className="w-full min-h-[48px] px-3 text-sm sm:text-base text-[#111111] dark:text-[#F5F5F5] placeholder:text-[#666666] dark:placeholder:text-[#9A9A9A] bg-transparent focus:outline-none"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              aria-label="Cancella ricerca"
              className="mr-2.5 w-7 h-7 rounded-[10px] bg-black/10 dark:bg-white/15 flex items-center justify-center text-[#111111] dark:text-[#F5F5F5] active:scale-[0.95] cursor-pointer shrink-0"
            >
              <X className="w-3.5 h-3.5" strokeWidth={2.35} />
            </button>
          )}
        </div>

        {/* Two Slim Single-Row Horizontal Swipeable Monochrome Pill Strips */}
        <div className="space-y-2.5 pt-0.5">
          {/* Strip 1: Città e Territori */}
          <div className="space-y-1.5">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-[#666666] dark:text-[#9A9A9A] inline-flex items-center gap-1 px-0.5">
              <MapPin className="w-3 h-3 opacity-75" strokeWidth={2.25} />
              <span>Città e Territori</span>
            </p>
            <div className="flex items-center flex-nowrap gap-1.5 overflow-x-auto no-scrollbar -mx-4 px-4 sm:mx-0 sm:px-0 py-0.5">
              {localTagCounts.map(([loc, count]) => {
                const isSelected = query.trim().toLowerCase() === loc.toLowerCase();
                return (
                  <button
                    key={loc}
                    type="button"
                    onClick={() => setQuery(isSelected ? '' : loc)}
                    className={`px-3 py-1.5 rounded-full text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 active:scale-[0.97] transition-all duration-150 cursor-pointer tabular-nums-clean ${
                      isSelected
                        ? 'bg-[#BEF264] text-[#111111] shadow-sm'
                        : 'bg-black/5 dark:bg-white/8 text-[#111111] dark:text-[#F5F5F5] hover:bg-black/10 dark:hover:bg-white/14'
                    }`}
                  >
                    <span>#{loc}</span>
                    <span className="opacity-60 text-[11px]">{count}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Strip 2: Temi e sezioni */}
          <div className="space-y-1.5">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-[#666666] dark:text-[#9A9A9A] px-0.5">
              Temi e sezioni
            </p>
            <div className="flex items-center flex-nowrap gap-1.5 overflow-x-auto no-scrollbar -mx-4 px-4 sm:mx-0 sm:px-0 py-0.5">
              {topicTagCounts.map(([tag, count]) => {
                const isSelected = query.trim().toLowerCase() === tag.toLowerCase();
                return (
                  <button
                    key={tag}
                    type="button"
                    onClick={() => setQuery(isSelected ? '' : tag)}
                    className={`px-3 py-1.5 rounded-full text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 active:scale-[0.97] transition-all duration-150 cursor-pointer tabular-nums-clean ${
                      isSelected
                        ? 'bg-[#BEF264] text-[#111111] shadow-sm'
                        : 'bg-black/5 dark:bg-white/8 text-[#111111] dark:text-[#F5F5F5] hover:bg-black/10 dark:hover:bg-white/14'
                    }`}
                  >
                    <span>#{tag}</span>
                    <span className="opacity-60 text-[11px]">{count}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Immediate Above-the-Fold Article Stream */}
        <div className="pt-1 space-y-2.5">
          <div className="flex items-center justify-between px-0.5">
            <h2 className="text-sm font-bold text-[#111111] dark:text-[#F5F5F5]">
              {query.trim() ? `Risultati per «${query.trim()}»` : 'Tutti gli articoli'}
            </h2>
            <span className="text-xs text-[#666666] dark:text-[#9A9A9A] tabular-nums-clean">
              {searchResults.length} {searchResults.length === 1 ? 'articolo' : 'articoli'}
            </span>
          </div>

          {searchResults.length === 0 ? (
            <div className="rounded-3xl liquid-glass p-8 text-center space-y-3">
              <p className="text-base font-bold text-[#111111] dark:text-[#F5F5F5]">
                Nessun articolo trovato
              </p>
              <p className="text-sm text-[#666666] dark:text-[#9A9A9A]">
                Prova con un’altra parola chiave oppure seleziona uno dei tag qui sopra.
              </p>
              <button
                type="button"
                onClick={() => setQuery('')}
                className="mt-1 min-h-[42px] px-5 rounded-full bg-[#111111] dark:bg-[#F5F5F5] text-white dark:text-[#111111] text-sm font-semibold active:scale-[0.98] cursor-pointer"
              >
                Mostra tutta l’edizione
              </button>
            </div>
          ) : (
            <div className="rounded-3xl liquid-glass divide-y divide-black/8 dark:divide-white/10 overflow-hidden">
              {searchResults.map((article) => (
                <div
                  key={article.id}
                  className="p-4 hover:bg-black/[0.025] dark:hover:bg-white/[0.04] transition-colors flex items-center gap-3.5 group"
                >
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-bold">
                      {article.format === 'flash' && article.isLive ? (
                        <span className="text-[#EF4444] inline-flex items-center gap-1">
                          <Radio className="w-3 h-3" strokeWidth={2.25} />
                          <span>IN DIRETTA</span>
                        </span>
                      ) : (
                        <span className="text-[#666666] dark:text-[#9A9A9A] font-semibold">
                          {article.readMinutes ?? 5} min di lettura
                        </span>
                      )}
                      <span className="text-[#666666] dark:text-[#9A9A9A] font-medium tabular-nums-clean">
                        · {formatRelativeTime(article.publishedAt)}
                      </span>
                    </div>

                    <button
                      type="button"
                      onClick={() => onOpenArticle(article.id)}
                      className="block text-left cursor-pointer"
                    >
                      <h3 className="text-[15px] sm:text-base font-bold tracking-[-0.015em] text-[#111111] dark:text-[#F5F5F5] group-hover:underline decoration-[#84CC16] dark:decoration-[#A3E635] decoration-2 underline-offset-2 transition-colors line-clamp-2 leading-snug">
                        {article.title}
                      </h3>
                    </button>

                    <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-[#666666] dark:text-[#9A9A9A]">
                      <button
                        type="button"
                        onClick={() => onOpenAuthor(article.authorId)}
                        className="font-semibold text-[#111111] dark:text-[#F5F5F5] hover:underline decoration-[#84CC16] underline-offset-2 transition-colors cursor-pointer"
                      >
                        {article.authorName}
                      </button>
                      <span aria-hidden="true">·</span>
                      <span className="truncate">
                        {[...article.localTags, ...article.tags].slice(0, 3).map((t) => `#${t}`).join(' ')}
                      </span>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => onOpenArticle(article.id)}
                    className="w-[74px] h-[74px] sm:w-20 sm:h-20 rounded-2xl overflow-hidden shrink-0 cursor-pointer block border border-black/8 dark:border-white/10"
                  >
                    <SwissImage
                      src={article.coverImage}
                      alt={article.title}
                      aspectClassName="aspect-square"
                      className="rounded-2xl transition-transform duration-300 group-hover:scale-[1.03]"
                    />
                  </button>

                  <button
                    type="button"
                    onClick={() => onOpenArticle(article.id)}
                    aria-label={`Leggi ${article.title}`}
                    className="hidden sm:flex p-1.5 text-[#666666] dark:text-[#9A9A9A] shrink-0 group-hover:translate-x-0.5 transition-transform cursor-pointer"
                  >
                    <ChevronRight className="w-4 h-4" strokeWidth={2.25} />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    );
  }

  // VIEW: PROFILO (Account Autore, Modifica Foto/Bio, Preferenze & Articoli Salvati)
  const displayedList =
    profileSection === 'pubblicati' && currentUser ? authoredArticles : savedArticles;

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 sm:pt-8 pb-28 space-y-6">
      {/* Author Account Card */}
      {currentUser ? (
        <section className="rounded-3xl liquid-glass p-5 sm:p-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-5">
            <div className="flex items-center gap-4">
              <UserAvatar
                name={currentUser.name}
                avatarUrl={currentUser.avatarUrl}
                avatarGradient={currentUser.avatarGradient}
                sizeClassName="w-16 h-16"
                textClassName="text-xl"
                roundedClassName="rounded-2xl shadow-sm"
              />
              <div className="space-y-0.5 min-w-0">
                <h1 className="text-2xl sm:text-[28px] font-bold tracking-[-0.02em] leading-tight text-[#111111] dark:text-[#F5F5F5] inline-flex items-center gap-1.5 max-w-full">
                  <span className="truncate">{currentUser.name}</span>
                  {currentUser.verified && (
                    <BadgeCheck
                      className="w-5 h-5 text-[#84CC16] dark:text-[#A3E635] shrink-0"
                      strokeWidth={2.25}
                    />
                  )}
                </h1>
                <p className="text-sm text-[#666666] dark:text-[#9A9A9A] truncate">
                  {currentUser.role} · {currentUser.handle}
                </p>
                <div className="flex items-center gap-3 pt-1 text-xs font-medium text-[#666666] dark:text-[#9A9A9A] tabular-nums-clean">
                  <span>
                    <strong className="text-[#111111] dark:text-[#F5F5F5]">
                      {authoredArticles.length}
                    </strong>{' '}
                    pubblicati
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>
                    <strong className="text-[#111111] dark:text-[#F5F5F5]">
                      {savedArticles.length}
                    </strong>{' '}
                    salvati
                  </span>
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={onOpenEditProfile}
                className="min-h-[42px] px-4 rounded-[14px] bg-black/5 dark:bg-white/8 border border-black/8 dark:border-white/10 text-xs sm:text-sm font-semibold text-[#111111] dark:text-[#F5F5F5] inline-flex items-center gap-1.5 hover:bg-black/10 dark:hover:bg-white/14 active:scale-[0.98] transition-all duration-150 cursor-pointer"
              >
                <Edit3 className="w-3.5 h-3.5 text-[#84CC16] dark:text-[#A3E635]" strokeWidth={2.25} />
                <span>Modifica profilo</span>
              </button>

              <button
                type="button"
                onClick={onRequestWrite}
                className="min-h-[42px] px-4 rounded-[14px] bg-[#BEF264] text-[#111111] text-xs sm:text-sm font-semibold inline-flex items-center gap-1.5 shadow-sm hover:opacity-95 active:scale-[0.98] transition-all duration-150 cursor-pointer"
              >
                <PenSquare className="w-3.5 h-3.5" strokeWidth={2.25} />
                <span>Scrivi</span>
              </button>

              <button
                type="button"
                onClick={onLogout}
                className="min-h-[42px] px-3.5 rounded-[14px] bg-black/5 dark:bg-white/8 text-xs sm:text-sm font-medium text-[#111111] dark:text-[#F5F5F5] inline-flex items-center gap-1.5 hover:text-[#EF4444] active:scale-[0.98] transition-all duration-150 cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" strokeWidth={2.25} />
                <span>Esci</span>
              </button>
            </div>
          </div>
        </section>
      ) : (
        <section className="rounded-3xl liquid-glass p-6 sm:p-7 space-y-4">
          <div className="space-y-1.5">
            <h1 className="text-[28px] sm:text-[32px] font-bold tracking-[-0.025em] leading-tight text-[#111111] dark:text-[#F5F5F5]">
              Profilo e Redazione
            </h1>
            <p className="text-sm sm:text-base text-[#666666] dark:text-[#9A9A9A] max-w-xl">
              Leggere su Fonte Aperta è sempre gratuito e aperto. Accedi per personalizzare foto profilo e bio, pubblicare articoli e proporre Note di Contesto.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 pt-1">
            <button
              type="button"
              onClick={onLoginWithGoogle}
              className="min-h-[46px] px-5 rounded-full bg-white dark:bg-[#1E1E1E] border border-black/10 dark:border-white/15 text-sm font-semibold text-[#111111] dark:text-[#F5F5F5] inline-flex items-center gap-2.5 shadow-sm hover:opacity-95 active:scale-[0.98] transition-all duration-150 cursor-pointer"
            >
              <svg viewBox="0 0 24 24" className="w-4 h-4 shrink-0" aria-hidden="true">
                <path
                  fill="#4285F4"
                  d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17z"
                />
                <path
                  fill="#34A853"
                  d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24z"
                />
                <path
                  fill="#FBBC05"
                  d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14z"
                />
                <path
                  fill="#EA4335"
                  d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96z"
                />
              </svg>
              <span>Continua con Google</span>
            </button>

            <button
              type="button"
              onClick={() => onRequestAuth('Accedi per pubblicare su Fonte Aperta')}
              className="min-h-[46px] px-5 rounded-full bg-[#BEF264] text-[#111111] text-sm font-semibold inline-flex items-center gap-2 shadow-sm hover:opacity-95 active:scale-[0.98] transition-all duration-150 cursor-pointer"
            >
              <LogIn className="w-4 h-4" strokeWidth={2.25} />
              <span>Accedi con Email</span>
            </button>

            <button
              type="button"
              onClick={onLoginDemo}
              className="min-h-[46px] px-4 rounded-full bg-black/5 dark:bg-white/8 text-sm font-semibold text-[#111111] dark:text-[#F5F5F5] inline-flex items-center gap-2 hover:opacity-85 active:scale-[0.98] transition-all duration-150 cursor-pointer"
            >
              <UserCheck className="w-4 h-4 text-[#84CC16] dark:text-[#A3E635]" strokeWidth={2.25} />
              <span>Demo @g_ferretti</span>
            </button>
          </div>
        </section>
      )}

      {/* Reader Preferences Summary Card */}
      <section className="rounded-3xl liquid-glass p-5 sm:p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-2">
          <h2 className="text-base font-bold text-[#111111] dark:text-[#F5F5F5] inline-flex items-center gap-2.5">
            <span className="w-7 h-7 rounded-[9px] bg-[#BEF264]/35 dark:bg-[#BEF264]/15 flex items-center justify-center shrink-0">
              <SlidersHorizontal
                className="w-4 h-4 text-[#111111] dark:text-[#BEF264]"
                strokeWidth={2.25}
              />
            </span>
            <span>Le tue Preferenze · Città e Temi</span>
          </h2>

          <div className="flex flex-wrap items-center gap-1.5">
            {preferences.homeLocation && (
              <span className="px-2.5 py-1 rounded-full bg-[#BEF264] text-[#111111] text-xs font-semibold inline-flex items-center gap-1">
                <MapPin className="w-3 h-3" strokeWidth={2.25} />
                <span>Città principale: #{preferences.homeLocation}</span>
              </span>
            )}
            {preferences.followedLocations
              .filter((loc) => loc !== preferences.homeLocation)
              .map((loc) => (
                <span
                  key={loc}
                  className="px-2.5 py-1 rounded-full bg-black/5 dark:bg-white/8 text-xs font-medium text-[#111111] dark:text-[#F5F5F5]"
                >
                  #{loc}
                </span>
              ))}
            {preferences.followedTopics.map((topic) => (
              <span
                key={topic}
                className="px-2.5 py-1 rounded-full bg-black/5 dark:bg-white/8 text-xs font-medium text-[#111111] dark:text-[#F5F5F5]"
              >
                #{topic}
              </span>
            ))}
          </div>
        </div>

        <button
          type="button"
          onClick={onOpenPreferences}
          className="self-start md:self-auto min-h-[42px] px-5 rounded-full bg-[#111111] dark:bg-[#F5F5F5] text-white dark:text-[#111111] text-xs sm:text-sm font-semibold hover:opacity-90 active:scale-[0.98] transition-all duration-150 cursor-pointer whitespace-nowrap shrink-0"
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
            className={`min-h-[38px] px-4 rounded-full text-xs sm:text-sm font-semibold active:scale-[0.98] transition-all duration-150 cursor-pointer tabular-nums-clean ${
              profileSection === 'salvati'
                ? 'bg-[#111111] text-white dark:bg-[#F5F5F5] dark:text-[#111111] shadow-sm'
                : 'text-[#666666] dark:text-[#9A9A9A]'
            }`}
          >
            Salvati ({savedArticles.length})
          </button>

          <button
            type="button"
            onClick={() => setProfileSection('pubblicati')}
            className={`min-h-[38px] px-4 rounded-full text-xs sm:text-sm font-semibold active:scale-[0.98] transition-all duration-150 cursor-pointer tabular-nums-clean ${
              profileSection === 'pubblicati'
                ? 'bg-[#111111] text-white dark:bg-[#F5F5F5] dark:text-[#111111] shadow-sm'
                : 'text-[#666666] dark:text-[#9A9A9A]'
            }`}
          >
            I miei articoli ({authoredArticles.length})
          </button>
        </div>
      </div>

      {/* Article Cards Grid for Selected Profile Section */}
      {displayedList.length === 0 ? (
        <div className="rounded-3xl liquid-glass p-10 text-center space-y-3">
          <h2 className="text-lg font-bold text-[#111111] dark:text-[#F5F5F5]">
            {profileSection === 'pubblicati'
              ? currentUser
                ? 'Non hai ancora pubblicato articoli'
                : 'Accedi per gestire i tuoi articoli'
              : 'Nessun articolo salvato'}
          </h2>
          <p className="text-sm text-[#666666] dark:text-[#9A9A9A] max-w-sm mx-auto">
            {profileSection === 'pubblicati'
              ? currentUser
                ? 'Scrivi un articolo con sezioni, foto e fonti primarie: apparirà subito in Prima Pagina.'
                : 'Accedi con Google, crea un account o usa l’Account Demo per iniziare a scrivere.'
              : 'Tocca il segnalibro su qualsiasi articolo per conservarlo qui.'}
          </p>
          <div className="pt-2">
            {profileSection === 'pubblicati' ? (
              <button
                type="button"
                onClick={onRequestWrite}
                className="min-h-[44px] px-5 rounded-full bg-[#BEF264] text-[#111111] text-sm font-semibold active:scale-[0.98] cursor-pointer"
              >
                Scrivi il primo articolo
              </button>
            ) : (
              <button
                type="button"
                onClick={onGoHome}
                className="min-h-[44px] px-5 rounded-full bg-[#111111] dark:bg-[#F5F5F5] text-white dark:text-[#111111] text-sm font-semibold active:scale-[0.98] cursor-pointer"
              >
                Torna a Prima Pagina
              </button>
            )}
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {displayedList.map((article) => (
            <article
              key={article.id}
              className="rounded-2xl liquid-glass p-4 flex flex-col justify-between gap-4 active:scale-[0.99] transition-transform duration-150"
            >
              <div className="flex items-start gap-4">
                <button
                  type="button"
                  onClick={() => onOpenArticle(article.id)}
                  className="w-22 h-22 rounded-xl overflow-hidden shrink-0 cursor-pointer block"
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
                      <h3 className="text-base font-bold tracking-[-0.015em] text-[#111111] dark:text-[#F5F5F5] group-hover:underline decoration-[#84CC16] dark:decoration-[#A3E635] decoration-2 underline-offset-2 transition-colors leading-snug line-clamp-2">
                        {article.title}
                      </h3>
                    </button>

                    {profileSection === 'salvati' && (
                      <button
                        type="button"
                        onClick={() => onToggleSaved(article.id)}
                        aria-label={`Rimuovi ${article.title} dai salvati`}
                        className="w-[34px] h-[34px] rounded-[10px] bg-[#BEF264] text-[#111111] flex items-center justify-center hover:opacity-85 active:scale-[0.95] transition-all cursor-pointer shrink-0 shadow-sm"
                      >
                        <Bookmark className="w-4 h-4" strokeWidth={2.25} fill="currentColor" />
                      </button>
                    )}
                  </div>

                  <p className="text-xs text-[#666666] dark:text-[#9A9A9A] line-clamp-2">
                    {article.summary}
                  </p>
                </div>
              </div>

              <div className="pt-3 border-t border-black/8 dark:border-white/10 flex items-center justify-between gap-2">
                <div className="flex flex-wrap gap-1.5">
                  {article.localTags.map((loc) => (
                    <button
                      key={`loc-${loc}`}
                      type="button"
                      onClick={() => onSelectTagInFeed(loc)}
                      className="px-2 py-0.5 rounded-full bg-black/5 dark:bg-white/8 text-xs font-medium text-[#111111] dark:text-[#F5F5F5] hover:bg-[#BEF264] hover:text-[#111111] cursor-pointer"
                    >
                      #{loc}
                    </button>
                  ))}
                  {article.tags.map((tag) => (
                    <button
                      key={tag}
                      type="button"
                      onClick={() => onSelectTagInFeed(tag)}
                      className="px-2.5 py-0.5 rounded-full bg-black/5 dark:bg-white/8 text-xs font-medium text-[#666666] dark:text-[#A1A1A6] hover:bg-[#BEF264] hover:text-[#111111] cursor-pointer"
                    >
                      #{tag}
                    </button>
                  ))}
                </div>

                <button
                  type="button"
                  onClick={() => onOpenArticle(article.id)}
                  className="text-xs font-semibold text-[#111111] dark:text-[#BEF264] inline-flex items-center gap-1 hover:underline decoration-[#84CC16] cursor-pointer shrink-0"
                >
                  <span>Leggi</span>
                  <ArrowUpRight className="w-3.5 h-3.5" strokeWidth={2.25} />
                </button>
              </div>
            </article>
          ))}
        </div>
      )}

      {/* Dedicated "Installa App sul Telefono" Section */}
      <PWAInstallCard sectionLabel="Installa App sul Telefono" />

      {/* Profile Footer: Edizione locale & Ripristina Edizione Demo */}
      <section className="rounded-3xl liquid-glass p-5 sm:p-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-5">
          <div className="space-y-1">
            <h2 className="text-base font-bold text-[#111111] dark:text-[#F5F5F5]">
              Edizione locale sul dispositivo
            </h2>
            <p className="text-sm text-[#666666] dark:text-[#9A9A9A] max-w-xl">
              Articoli, profilo, preferenze territoriali e segnalibri sono salvati sul tuo dispositivo. Puoi ripristinare in qualsiasi momento l’edizione dimostrativa iniziale.
            </p>
            {resetDoneMessage && (
              <p role="status" className="pt-1 text-xs font-semibold text-[#3F6212] dark:text-[#A3E635]">
                Edizione Demo ripristinata correttamente.
              </p>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            {!confirmReset ? (
              <button
                type="button"
                onClick={() => setConfirmReset(true)}
                className="min-h-[44px] px-4 rounded-[14px] bg-black/5 dark:bg-white/8 border border-black/8 dark:border-white/10 text-sm font-semibold text-[#111111] dark:text-[#F5F5F5] inline-flex items-center gap-2 hover:opacity-85 active:scale-[0.98] transition-all cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" strokeWidth={2.25} />
                <span>Ripristina Edizione Demo</span>
              </button>
            ) : (
              <div className="flex items-center gap-2 rounded-full bg-white/95 dark:bg-[#1E1E1E] border border-[#EF4444]/35 p-1.5 pl-4">
                <span className="text-xs font-semibold text-[#EF4444]">
                  Confermi?
                </span>
                <button
                  type="button"
                  onClick={handleConfirmReset}
                  className="min-h-[34px] px-3.5 rounded-full bg-[#EF4444] text-white text-xs font-semibold cursor-pointer"
                >
                  Ripristina
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmReset(false)}
                  className="min-h-[34px] px-3 rounded-full bg-black/5 dark:bg-white/10 text-xs font-medium text-[#111111] dark:text-[#F5F5F5] cursor-pointer"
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
