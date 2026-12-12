import React, { useMemo } from 'react';
import {
  ArrowUpRight,
  BadgeCheck,
  Bell,
  Bookmark,
  Edit3,
  FileText,
  Loader2,
  LogOut,
  Plus,
  SlidersHorizontal,
  Trash2,
} from 'lucide-react';
import { Article, ReaderPreferences, UserAccount } from '../types';
import { formatFullTimestamp } from '../utils/dateUtils';
import { SwissImage } from './SwissImage';
import { UserAvatar } from './UserAvatar';
import { PWAInstallCard } from './PWAInstallButton';
import { ProfileActivityDashboard } from './ProfileActivityDashboard';

interface SearchSavedViewProps {
  articles: Article[];
  myArticles: Article[];
  myArticlesLoading?: boolean;
  savedIds: string[];
  currentUser: UserAccount;
  preferences: ReaderPreferences;
  onOpenArticle: (articleId: string) => void;
  onOpenPreferences: () => void;
  onOpenEditProfile: () => void;
  onToggleSaved: (articleId: string) => void;
  onSelectTagInFeed: (tag: string) => void;
  onRequestEditArticle?: (article: Article) => void;
  onRequestDeleteArticle?: (article: Article) => void;
  onLogout: () => void;
  onRequestWrite: () => void;
  onGoHome: () => void;
}

export const SearchSavedView: React.FC<SearchSavedViewProps> = ({
  articles,
  myArticles,
  myArticlesLoading = false,
  savedIds,
  currentUser,
  preferences,
  onOpenArticle,
  onOpenPreferences,
  onOpenEditProfile,
  onToggleSaved,
  onSelectTagInFeed,
  onRequestEditArticle,
  onRequestDeleteArticle,
  onLogout,
  onRequestWrite,
  onGoHome,
}) => {
  // Author's own articles strictly matching author_id === user.id, sorted newest first
  const authoredArticles = useMemo(() => {
    const map = new Map<string, Article>();
    myArticles.forEach((a) => {
      if (a.authorId === currentUser.id) map.set(a.id, a);
    });
    articles.forEach((a) => {
      if (a.authorId === currentUser.id && !map.has(a.id)) {
        map.set(a.id, a);
      }
    });
    return Array.from(map.values()).sort((a, b) => b.publishedAt - a.publishedAt);
  }, [myArticles, articles, currentUser.id]);

  // Saved articles matched across all loaded articles (feed + user's own articles)
  const savedArticles = useMemo(() => {
    const byId = new Map<string, Article>();
    articles.forEach((a) => byId.set(a.id, a));
    myArticles.forEach((a) => {
      if (!byId.has(a.id)) byId.set(a.id, a);
    });

    const list: Article[] = [];
    savedIds.forEach((id) => {
      const found = byId.get(id);
      if (found) list.push(found);
    });
    return list;
  }, [articles, myArticles, savedIds]);

  // Deduplicated list of followed territories from user's Supabase preferences
  const followedTerritories = useMemo(() => {
    const seen = new Set<string>();
    const result: string[] = [];

    const addIfValid = (raw?: string | null) => {
      const clean = (raw ?? '').replace(/^#/, '').trim();
      if (!clean) return;
      const key = clean.toLowerCase();
      if (seen.has(key)) return;
      seen.add(key);
      result.push(clean);
    };

    addIfValid(preferences.homeLocation);
    preferences.followedLocations.forEach(addIfValid);
    return result;
  }, [preferences.homeLocation, preferences.followedLocations]);

  const activeEmailAlertsCount =
    preferences.emailAlertAuthorIds.length + preferences.emailAlertLocations.length;

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 sm:pt-8 pb-28 space-y-6">
      {/* 1. Profile Header Card (Essential actions only: Modifica profilo & Esci) */}
      <section className="rounded-2xl bg-white dark:bg-[#141414] border border-black/10 dark:border-[#262626] p-5 sm:p-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-5">
          <div className="flex items-center gap-4 min-w-0">
            <UserAvatar
              name={currentUser.name}
              avatarUrl={currentUser.avatarUrl}
              avatarGradient={currentUser.avatarGradient}
              sizeClassName="w-16 h-16"
              textClassName="text-xl"
              roundedClassName="rounded-2xl"
            />
            <div className="space-y-1 min-w-0">
              <h1 className="text-2xl sm:text-[26px] font-bold tracking-[-0.02em] leading-tight text-[#111111] dark:text-[#F5F5F5] inline-flex items-center gap-1.5 max-w-full">
                <span className="truncate">{currentUser.name}</span>
                {currentUser.verified && (
                  <BadgeCheck
                    className="w-5 h-5 text-[#65A30D] dark:text-[#c4f82a] shrink-0"
                    strokeWidth={2.25}
                  />
                )}
              </h1>
              <p className="text-sm text-[#666666] dark:text-[#9A9A9A] truncate">
                {currentUser.role} · {currentUser.handle}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={onOpenEditProfile}
              className="min-h-[42px] px-4 rounded-xl bg-black/[0.04] dark:bg-[#1A1A1A] border border-black/10 dark:border-[#262626] text-xs sm:text-sm font-semibold text-[#111111] dark:text-[#F5F5F5] inline-flex items-center gap-2 hover:bg-black/[0.08] dark:hover:bg-[#222222] active:scale-[0.98] transition-all duration-150 cursor-pointer whitespace-nowrap shrink-0"
            >
              <Edit3 className="w-4 h-4 text-[#65A30D] dark:text-[#c4f82a]" strokeWidth={2.1} />
              <span>Modifica profilo</span>
            </button>

            <button
              type="button"
              onClick={onLogout}
              className="min-h-[42px] px-4 rounded-xl bg-black/[0.04] dark:bg-[#1A1A1A] border border-black/10 dark:border-[#262626] text-xs sm:text-sm font-medium text-[#666666] dark:text-[#CCCCCC] inline-flex items-center gap-2 hover:text-[#EF4444] dark:hover:text-[#F87171] hover:border-[#EF4444]/40 active:scale-[0.98] transition-all duration-150 cursor-pointer whitespace-nowrap shrink-0"
            >
              <LogOut className="w-4 h-4" strokeWidth={2.1} />
              <span>Esci</span>
            </button>
          </div>
        </div>
      </section>

      {/* 2. Attività e Statistiche (3 real Supabase KPIs + 2 responsive charts) */}
      <ProfileActivityDashboard
        authoredArticles={authoredArticles}
        savedArticles={savedArticles}
        savedCount={savedIds.length}
        followedTerritories={followedTerritories}
        onSelectTagInFeed={onSelectTagInFeed}
      />

      {/* 3. I miei articoli (Single "+ Nuovo articolo" button in card header) */}
      <section
        aria-labelledby="my-articles-heading"
        className="rounded-2xl bg-white dark:bg-[#141414] border border-black/10 dark:border-[#262626] p-5 sm:p-6 space-y-5"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="w-8 h-8 rounded-[10px] bg-[#c4f82a]/20 dark:bg-[#c4f82a]/15 text-[#4D7C0F] dark:text-[#c4f82a] flex items-center justify-center shrink-0">
              <FileText className="w-4 h-4" strokeWidth={2.25} />
            </span>
            <div className="min-w-0">
              <div className="flex items-baseline gap-2">
                <h2
                  id="my-articles-heading"
                  className="text-base sm:text-lg font-bold tracking-tight text-[#111111] dark:text-[#F5F5F5]"
                >
                  I miei articoli
                </h2>
                <span className="text-xs font-semibold text-[#666666] dark:text-[#8E8E93] tabular-nums-clean">
                  {authoredArticles.length}
                </span>
              </div>
              <p className="text-xs text-[#666666] dark:text-[#9A9A9A]">
                Gestisci, modifica o elimina gli articoli pubblicati con il tuo account
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onRequestWrite}
            className="min-h-[40px] px-4 rounded-xl bg-[#c4f82a] text-[#111111] text-xs sm:text-sm font-semibold inline-flex items-center gap-1.5 hover:brightness-95 active:scale-[0.98] transition-all cursor-pointer whitespace-nowrap shrink-0"
          >
            <Plus className="w-4 h-4" strokeWidth={2.4} />
            <span>Nuovo articolo</span>
          </button>
        </div>

        {myArticlesLoading && authoredArticles.length === 0 ? (
          <div className="py-10 flex items-center justify-center gap-2 text-sm text-[#666666] dark:text-[#9A9A9A]">
            <Loader2 className="w-4 h-4 animate-spin text-[#65A30D] dark:text-[#c4f82a]" />
            <span>Caricamento dei tuoi articoli...</span>
          </div>
        ) : authoredArticles.length === 0 ? (
          <div className="rounded-xl bg-black/[0.025] dark:bg-[#1A1A1A] border border-black/8 dark:border-[#262626] px-6 py-10 text-center">
            <p className="text-sm font-medium text-[#666666] dark:text-[#9A9A9A]">
              Non hai ancora pubblicato articoli
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            {authoredArticles.map((article) => {
              const primaryCategory = article.tags[0] ?? 'Attualità';
              const primaryLocation =
                article.localTags.find((loc) => loc.toLowerCase() !== 'italia') ??
                article.localTags[0] ??
                'Italia';

              return (
                <article
                  key={`my-${article.id}`}
                  className="rounded-xl bg-black/[0.025] dark:bg-[#1A1A1A] border border-black/8 dark:border-[#262626] p-4 flex flex-col justify-between gap-4"
                >
                  <div className="flex items-start gap-3.5">
                    {article.coverImage && (
                      <button
                        type="button"
                        onClick={() => onOpenArticle(article.id)}
                        className="w-16 h-16 rounded-lg overflow-hidden shrink-0 cursor-pointer block"
                      >
                        <SwissImage
                          src={article.coverImage}
                          alt={article.title}
                          aspectClassName="aspect-square"
                          className="rounded-lg"
                        />
                      </button>
                    )}

                    <div className="min-w-0 flex-1 space-y-1.5">
                      <div className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-xs text-[#666666] dark:text-[#9A9A9A] tabular-nums-clean">
                        <span className="font-semibold text-[#4D7C0F] dark:text-[#c4f82a]">
                          #{primaryCategory}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>#{primaryLocation}</span>
                        <span aria-hidden="true">·</span>
                        <span>{formatFullTimestamp(article.publishedAt)}</span>
                      </div>

                      <button
                        type="button"
                        onClick={() => onOpenArticle(article.id)}
                        className="text-left group cursor-pointer block w-full"
                      >
                        <h3 className="text-sm sm:text-base font-bold tracking-[-0.015em] text-[#111111] dark:text-[#F5F5F5] group-hover:underline decoration-[#84CC16] dark:decoration-[#c4f82a] decoration-2 underline-offset-2 leading-snug line-clamp-2">
                          {article.title}
                        </h3>
                      </button>
                    </div>
                  </div>

                  {/* Distinct Author Actions: Modifica & Elimina */}
                  <div className="pt-3 border-t border-black/8 dark:border-[#262626] flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      {currentUser.id === article.authorId && onRequestEditArticle && (
                        <button
                          type="button"
                          onClick={() => onRequestEditArticle(article)}
                          aria-label={`Modifica ${article.title}`}
                          className="min-h-[36px] px-3 rounded-lg bg-[#c4f82a] text-[#111111] text-xs font-semibold hover:brightness-95 active:scale-[0.97] transition-all inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
                        >
                          <Edit3 className="w-3.5 h-3.5" strokeWidth={2.25} />
                          <span>Modifica</span>
                        </button>
                      )}

                      {currentUser.id === article.authorId && onRequestDeleteArticle && (
                        <button
                          type="button"
                          onClick={() => onRequestDeleteArticle(article)}
                          aria-label={`Elimina ${article.title}`}
                          className="min-h-[36px] px-3 rounded-lg bg-black/[0.04] dark:bg-[#141414] border border-black/10 dark:border-[#262626] text-[#666666] dark:text-[#CCCCCC] hover:text-[#EF4444] dark:hover:text-[#F87171] hover:border-[#EF4444]/40 hover:bg-[#EF4444]/10 active:scale-[0.97] transition-all inline-flex items-center gap-1.5 text-xs font-semibold cursor-pointer whitespace-nowrap shrink-0"
                        >
                          <Trash2 className="w-3.5 h-3.5 text-[#EF4444]/85" strokeWidth={2.1} />
                          <span>Elimina</span>
                        </button>
                      )}
                    </div>

                    <button
                      type="button"
                      onClick={() => onOpenArticle(article.id)}
                      className="text-xs font-semibold text-[#111111] dark:text-[#c4f82a] inline-flex items-center gap-1 hover:underline decoration-[#84CC16] cursor-pointer whitespace-nowrap shrink-0"
                    >
                      <span>Leggi</span>
                      <ArrowUpRight className="w-3.5 h-3.5" strokeWidth={2.25} />
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* 4. Salvati Section (Clean bookmarks only, zero Dossiers) */}
      <section
        aria-labelledby="saved-articles-heading"
        className="rounded-2xl bg-white dark:bg-[#141414] border border-black/10 dark:border-[#262626] p-5 sm:p-6 space-y-5"
      >
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="w-8 h-8 rounded-[10px] bg-[#c4f82a]/20 dark:bg-[#c4f82a]/15 text-[#4D7C0F] dark:text-[#c4f82a] flex items-center justify-center shrink-0">
              <Bookmark className="w-4 h-4" strokeWidth={2.25} />
            </span>
            <div className="min-w-0">
              <div className="flex items-baseline gap-2">
                <h2
                  id="saved-articles-heading"
                  className="text-base sm:text-lg font-bold tracking-tight text-[#111111] dark:text-[#F5F5F5]"
                >
                  Salvati
                </h2>
                <span className="text-xs font-semibold text-[#666666] dark:text-[#8E8E93] tabular-nums-clean">
                  {savedArticles.length}
                </span>
              </div>
              <p className="text-xs text-[#666666] dark:text-[#9A9A9A]">
                La tua raccolta di articoli salvati per la lettura
              </p>
            </div>
          </div>
        </div>

        {savedArticles.length === 0 ? (
          <div className="rounded-xl bg-black/[0.025] dark:bg-[#1A1A1A] border border-black/8 dark:border-[#262626] px-6 py-10 text-center space-y-3">
            <h3 className="text-sm sm:text-base font-bold text-[#111111] dark:text-[#F5F5F5]">
              Nessun articolo salvato
            </h3>
            <p className="text-xs sm:text-sm text-[#666666] dark:text-[#9A9A9A] max-w-md mx-auto">
              Tocca il segnalibro su qualsiasi articolo per ritrovarlo qui.
            </p>
            <div className="pt-1">
              <button
                type="button"
                onClick={onGoHome}
                className="min-h-[40px] px-4 rounded-xl bg-black/[0.05] dark:bg-[#141414] border border-black/10 dark:border-[#262626] text-xs sm:text-sm font-semibold text-[#111111] dark:text-[#F5F5F5] hover:bg-black/[0.09] dark:hover:bg-[#222222] active:scale-[0.98] transition-all cursor-pointer whitespace-nowrap"
              >
                Torna a Prima Pagina
              </button>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            {savedArticles.map((article) => (
              <article
                key={article.id}
                className="rounded-xl bg-black/[0.025] dark:bg-[#1A1A1A] border border-black/8 dark:border-[#262626] p-4 flex flex-col justify-between gap-4"
              >
                <div className="flex items-start gap-3.5">
                  {article.coverImage && (
                    <button
                      type="button"
                      onClick={() => onOpenArticle(article.id)}
                      className="w-16 h-16 rounded-lg overflow-hidden shrink-0 cursor-pointer block"
                    >
                      <SwissImage
                        src={article.coverImage}
                        alt={article.title}
                        aspectClassName="aspect-square"
                        className="rounded-lg"
                      />
                    </button>
                  )}

                  <div className="min-w-0 flex-1 space-y-1.5">
                    <div className="flex items-start justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => onOpenArticle(article.id)}
                        className="text-left group cursor-pointer flex-1 min-w-0"
                      >
                        <h3 className="text-sm sm:text-base font-bold tracking-[-0.015em] text-[#111111] dark:text-[#F5F5F5] group-hover:underline decoration-[#84CC16] dark:decoration-[#c4f82a] decoration-2 underline-offset-2 transition-colors leading-snug line-clamp-2">
                          {article.title}
                        </h3>
                      </button>

                      <button
                        type="button"
                        onClick={() => onToggleSaved(article.id)}
                        aria-label={`Rimuovi ${article.title} dai salvati`}
                        title="Rimuovi dai salvati"
                        className="w-9 h-9 rounded-lg bg-[#c4f82a] text-[#111111] flex items-center justify-center hover:brightness-95 active:scale-[0.95] transition-all cursor-pointer shrink-0"
                      >
                        <Bookmark className="w-4 h-4" strokeWidth={2.25} fill="currentColor" />
                      </button>
                    </div>

                    <p className="text-xs text-[#666666] dark:text-[#9A9A9A] line-clamp-2">
                      {article.summary}
                    </p>
                  </div>
                </div>

                <div className="pt-3 border-t border-black/8 dark:border-[#262626] flex items-center justify-between gap-3">
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-1 min-w-0">
                    {article.localTags.map((loc) => (
                      <button
                        key={`loc-${loc}`}
                        type="button"
                        onClick={() => onSelectTagInFeed(loc)}
                        className="text-xs font-medium text-[#111111] dark:text-[#E5E5E5] hover:text-[#4D7C0F] dark:hover:text-[#c4f82a] transition-colors cursor-pointer"
                      >
                        #{loc}
                      </button>
                    ))}
                    {article.tags.map((tag) => (
                      <button
                        key={tag}
                        type="button"
                        onClick={() => onSelectTagInFeed(tag)}
                        className="text-xs font-medium text-[#666666] dark:text-[#9A9A9A] hover:text-[#4D7C0F] dark:hover:text-[#c4f82a] transition-colors cursor-pointer"
                      >
                        #{tag}
                      </button>
                    ))}
                  </div>

                  <button
                    type="button"
                    onClick={() => onOpenArticle(article.id)}
                    className="text-xs font-semibold text-[#111111] dark:text-[#c4f82a] inline-flex items-center gap-1 hover:underline decoration-[#84CC16] cursor-pointer whitespace-nowrap shrink-0"
                  >
                    <span>Leggi</span>
                    <ArrowUpRight className="w-3.5 h-3.5" strokeWidth={2.25} />
                  </button>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      {/* 5. Reader Preferences Summary Card */}
      <section className="rounded-2xl bg-white dark:bg-[#141414] border border-black/10 dark:border-[#262626] p-5 sm:p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-2 min-w-0">
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="w-8 h-8 rounded-[10px] bg-[#c4f82a]/20 dark:bg-[#c4f82a]/15 text-[#4D7C0F] dark:text-[#c4f82a] flex items-center justify-center shrink-0">
              <SlidersHorizontal className="w-4 h-4" strokeWidth={2.25} />
            </span>
            <div className="min-w-0">
              <h2 className="text-base font-bold text-[#111111] dark:text-[#F5F5F5] leading-tight">
                Le tue Preferenze · Città e Temi
              </h2>
              {activeEmailAlertsCount > 0 && (
                <p className="text-xs text-[#4D7C0F] dark:text-[#c4f82a] inline-flex items-center gap-1 mt-0.5 tabular-nums-clean">
                  <Bell className="w-3 h-3" strokeWidth={2.25} />
                  <span>{activeEmailAlertsCount} alert email attivi</span>
                </p>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[#666666] dark:text-[#9A9A9A] pt-0.5">
            {followedTerritories.map((loc, idx) => (
              <React.Fragment key={`pref-loc-${loc}`}>
                {idx > 0 && <span aria-hidden="true">·</span>}
                <span
                  className={
                    preferences.homeLocation?.toLowerCase() === loc.toLowerCase()
                      ? 'font-semibold text-[#4D7C0F] dark:text-[#c4f82a]'
                      : 'font-medium text-[#111111] dark:text-[#E5E5E5]'
                  }
                >
                  #{loc}
                </span>
              </React.Fragment>
            ))}
            {preferences.followedTopics.length > 0 && followedTerritories.length > 0 && (
              <span aria-hidden="true" className="opacity-50">
                /
              </span>
            )}
            {preferences.followedTopics.map((topic, idx) => (
              <React.Fragment key={`pref-topic-${topic}`}>
                {idx > 0 && <span aria-hidden="true">·</span>}
                <span>#{topic}</span>
              </React.Fragment>
            ))}
          </div>
        </div>

        <button
          type="button"
          onClick={onOpenPreferences}
          className="self-start md:self-auto min-h-[42px] px-4 rounded-xl bg-black/[0.04] dark:bg-[#1A1A1A] border border-black/10 dark:border-[#262626] text-xs sm:text-sm font-semibold text-[#111111] dark:text-[#F5F5F5] hover:bg-black/[0.08] dark:hover:bg-[#222222] active:scale-[0.98] transition-all duration-150 cursor-pointer whitespace-nowrap shrink-0"
        >
          Modifica preferenze
        </button>
      </section>

      {/* 6. Dedicated "Installa App sul Telefono" Section */}
      <PWAInstallCard sectionLabel="Installa App sul Telefono" />
    </div>
  );
};
