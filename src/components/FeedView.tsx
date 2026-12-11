import React, { useMemo } from 'react';
import {
  ArrowRight,
  BadgeCheck,
  Bell,
  BellRing,
  Bookmark,
  Clock,
  Heart,
  MapPin,
  PenSquare,
  SlidersHorizontal,
  Sparkles,
  Sun,
} from 'lucide-react';
import {
  Article,
  FeedSort,
  LOCAL_TAGS,
  ReaderPreferences,
} from '../types';
import {
  formatMastheadDate,
  formatRelativeTime,
  getInitials,
} from '../utils/dateUtils';
import { SwissImage } from './SwissImage';
import { PWAInstallCard } from './PWAInstallButton';

interface FeedViewProps {
  articles: Article[];
  feedSort: FeedSort;
  onSelectSort: (sort: FeedSort) => void;
  activeTag: string;
  onSelectTag: (tag: string) => void;
  preferences: ReaderPreferences;
  onOpenPreferences: () => void;
  onOpenMorningBriefing: () => void;
  onToggleLocationAlert: (location: string) => void;
  onOpenAuthor: (authorId: string) => void;
  onOpenArticle: (articleId: string) => void;
  upvotedIds: string[];
  savedIds: string[];
  onToggleUseful: (articleId: string) => void;
  onToggleSaved: (articleId: string) => void;
  onRequestWrite: () => void;
}

interface RankedArticle {
  article: Article;
  score: number;
  reasonBadge: string | null;
}

const STREAMLINED_SECTIONS = [
  'Attualità',
  'Tecnologia',
  'Economia',
  'Cultura',
  'Scienza',
  'Sport',
] as const;

export const FeedView: React.FC<FeedViewProps> = ({
  articles,
  feedSort,
  onSelectSort,
  activeTag,
  onSelectTag,
  preferences,
  onOpenPreferences,
  onOpenMorningBriefing,
  onToggleLocationAlert,
  onOpenAuthor,
  onOpenArticle,
  upvotedIds,
  savedIds,
  onToggleUseful,
  onToggleSaved,
  onRequestWrite,
}) => {
  const mastheadDate = useMemo(() => formatMastheadDate(new Date()), []);

  const activeTerritory = useMemo(() => {
    if (activeTag === 'TUTTI') return null;
    const lower = activeTag.toLowerCase();
    const isKnownLocal =
      LOCAL_TAGS.some((l) => l.toLowerCase() === lower) ||
      articles.some((a) => a.localTags.some((l) => l.toLowerCase() === lower));
    return isKnownLocal ? activeTag : null;
  }, [activeTag, articles]);

  const morningLabel = useMemo(() => {
    const parts: string[] = [];
    if (preferences.homeLocation && preferences.homeLocation !== 'Italia') {
      parts.push(`#${preferences.homeLocation}`);
    }
    if (preferences.followedTopics.length > 0) {
      parts.push(...preferences.followedTopics.slice(0, 2).map((t) => `#${t}`));
    }
    return parts.length > 0 ? parts.join(' · ') : 'Selezione nazionale';
  }, [preferences.homeLocation, preferences.followedTopics]);

  // Streamlined horizontal section pills: Tutte + Home City (if set) + 6 main editorial sections
  const sectionPills = useMemo(() => {
    const pills: { label: string; isLocal: boolean }[] = [];
    if (preferences.homeLocation && preferences.homeLocation !== 'Italia') {
      pills.push({ label: preferences.homeLocation, isLocal: true });
    }
    STREAMLINED_SECTIONS.forEach((sec) => {
      pills.push({ label: sec, isLocal: false });
    });

    // If the user navigated here via a specific tag not in the streamlined list, keep it visible
    if (
      activeTag !== 'TUTTI' &&
      !pills.some((p) => p.label.toLowerCase() === activeTag.toLowerCase())
    ) {
      pills.unshift({ label: activeTag, isLocal: false });
    }
    return pills;
  }, [preferences.homeLocation, activeTag]);

  const rankedArticles = useMemo<RankedArticle[]>(() => {
    const filtered = articles.filter((article) => {
      if (activeTag !== 'TUTTI') {
        const needle = activeTag.toLowerCase();
        const matchesTopic = article.tags.some((t) => t.toLowerCase() === needle);
        const matchesLocal = article.localTags.some((t) => t.toLowerCase() === needle);
        if (!matchesTopic && !matchesLocal) return false;
      }
      return true;
    });

    if (feedSort === 'recenti') {
      return [...filtered]
        .sort((a, b) => b.publishedAt - a.publishedAt)
        .map((article) => ({ article, score: 0, reasonBadge: null }));
    }

    const followedLocLower = new Set(preferences.followedLocations.map((l) => l.toLowerCase()));
    const homeLower = preferences.homeLocation?.toLowerCase() ?? null;
    const followedTopicsLower = new Set(preferences.followedTopics.map((t) => t.toLowerCase()));
    const followedAuthors = new Set(preferences.followedAuthorIds);

    const scored = filtered.map((article) => {
      let score = 0;
      let reasonBadge: string | null = null;

      const specificLocals = article.localTags.filter((l) => l.toLowerCase() !== 'italia');
      const hasHomeMatch = homeLower
        ? article.localTags.some((l) => l.toLowerCase() === homeLower)
        : false;
      const matchedFollowedCity = specificLocals.find((l) =>
        followedLocLower.has(l.toLowerCase())
      );
      const hasNationalTag = article.localTags.some((l) => l.toLowerCase() === 'italia');

      if (hasHomeMatch && preferences.homeLocation) {
        score += 60;
        reasonBadge = `Per te · #${preferences.homeLocation}`;
      } else if (matchedFollowedCity) {
        score += 45;
        reasonBadge = `Per te · #${matchedFollowedCity}`;
      } else if (specificLocals.length > 0 && !hasNationalTag) {
        score -= 45;
      } else if (hasNationalTag && followedLocLower.has('italia')) {
        score += 12;
      }

      if (followedAuthors.has(article.authorId)) {
        score += 35;
        if (!reasonBadge) {
          reasonBadge = 'Per te · Autore seguito';
        }
      }

      const matchedTopics = article.tags.filter((t) => followedTopicsLower.has(t.toLowerCase()));
      if (matchedTopics.length > 0) {
        score += matchedTopics.length * 20;
        if (!reasonBadge) {
          reasonBadge = `Per te · #${matchedTopics[0]}`;
        }
      }

      return { article, score, reasonBadge };
    });

    return scored.sort(
      (a, b) => b.score - a.score || b.article.publishedAt - a.article.publishedAt
    );
  }, [articles, activeTag, feedSort, preferences]);

  const [heroItem, ...streamItems] = rankedArticles;

  const renderStoryMetaBadge = (article: Article) => {
    if (article.format === 'flash' && article.isLive) {
      return (
        <span className="inline-flex items-center gap-1.5 text-[11px] font-bold tracking-wide text-[#EF4444]">
          <span className="w-1.5 h-1.5 rounded-full bg-[#EF4444] animate-pulse shrink-0" />
          <span>IN DIRETTA</span>
        </span>
      );
    }
    if (article.format === 'flash') {
      return (
        <span className="inline-flex items-center gap-1 text-[11px] font-bold tracking-wide text-[#EF4444]">
          <span>ULTIMA ORA</span>
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#666666] dark:text-[#9A9A9A] tabular-nums-clean">
        <Clock className="w-3 h-3 shrink-0" strokeWidth={2.25} />
        <span>{article.readMinutes ?? 5} min di lettura</span>
      </span>
    );
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 pt-5 sm:pt-7 pb-28 space-y-5">
      {/* Clean Editorial Title — Apple HIG Large Title */}
      <section className="space-y-1">
        <p className="text-xs sm:text-sm font-semibold text-[#666666] dark:text-[#9A9A9A]">
          {mastheadDate}
        </p>
        <h1 className="text-[32px] sm:text-[38px] font-bold tracking-[-0.025em] leading-tight text-[#111111] dark:text-[#F5F5F5]">
          Prima Pagina
        </h1>
      </section>

      {/* Edizione del Mattino · 5 notizie in 60s Liquid Glass Briefing Card */}
      {articles.length > 0 && (
        <button
          type="button"
          onClick={onOpenMorningBriefing}
          className="group w-full text-left rounded-3xl liquid-glass p-4 sm:p-5 flex items-center justify-between gap-4 hover:border-[#84CC16]/45 dark:hover:border-[#BEF264]/35 active:scale-[0.99] transition-all duration-150 cursor-pointer relative overflow-hidden"
        >
          <div className="flex items-center gap-3.5 min-w-0">
            <span className="w-11 h-11 rounded-[14px] bg-[#BEF264] text-[#111111] flex items-center justify-center shrink-0 shadow-sm">
              <Sun className="w-5 h-5" strokeWidth={2.35} />
            </span>

            <div className="min-w-0 space-y-0.5">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-sm sm:text-[15px] font-bold tracking-[-0.015em] text-[#111111] dark:text-[#F5F5F5]">
                  Edizione del Mattino
                </span>
                <span className="px-2 py-0.5 rounded-full bg-[#BEF264] text-[#111111] text-[10.5px] font-bold tabular-nums-clean whitespace-nowrap">
                  5 notizie in 60s
                </span>
              </div>
              <p className="text-xs text-[#666666] dark:text-[#9A9A9A] truncate">
                Personalizzata per te · {morningLabel}
              </p>
            </div>
          </div>

          <span className="w-9 h-9 rounded-[11px] bg-[#111111] dark:bg-[#F5F5F5] text-[#BEF264] dark:text-[#111111] flex items-center justify-center shrink-0 group-hover:translate-x-0.5 transition-transform">
            <ArrowRight className="w-4 h-4" strokeWidth={2.4} />
          </span>
        </button>
      )}

      {/* Consolidated Single Filter Row: [Per Te | Ultime] on Left, [Preferenze] on Right */}
      <div className="flex items-center justify-between gap-3">
        <div
          role="tablist"
          aria-label="Ordinamento Prima Pagina"
          className="inline-grid grid-cols-2 p-1 rounded-full liquid-glass"
        >
          <button
            type="button"
            role="tab"
            aria-selected={feedSort === 'per-te'}
            onClick={() => onSelectSort('per-te')}
            className={`min-h-[36px] px-4 rounded-full text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-1.5 transition-all active:scale-[0.98] duration-150 cursor-pointer whitespace-nowrap ${
              feedSort === 'per-te'
                ? 'bg-[#111111] dark:bg-[#F5F5F5] text-white dark:text-[#111111] shadow-sm'
                : 'text-[#666666] dark:text-[#9A9A9A] hover:text-[#111111] dark:hover:text-[#F5F5F5]'
            }`}
          >
            <Sparkles
              className="w-3.5 h-3.5 shrink-0"
              strokeWidth={2.25}
              fill={feedSort === 'per-te' ? 'currentColor' : 'none'}
            />
            <span>Per Te</span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={feedSort === 'recenti'}
            onClick={() => onSelectSort('recenti')}
            className={`min-h-[36px] px-4 rounded-full text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-1.5 transition-all active:scale-[0.98] duration-150 cursor-pointer whitespace-nowrap ${
              feedSort === 'recenti'
                ? 'bg-[#111111] dark:bg-[#F5F5F5] text-white dark:text-[#111111] shadow-sm'
                : 'text-[#666666] dark:text-[#9A9A9A] hover:text-[#111111] dark:hover:text-[#F5F5F5]'
            }`}
          >
            <span>Ultime</span>
          </button>
        </div>

        <button
          type="button"
          onClick={onOpenPreferences}
          className="min-h-[40px] pl-2 pr-3.5 rounded-[14px] liquid-glass text-xs sm:text-sm font-semibold text-[#111111] dark:text-[#F5F5F5] inline-flex items-center gap-2 hover:opacity-85 active:scale-[0.98] transition-all duration-150 cursor-pointer whitespace-nowrap shrink-0"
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

      {/* Unified Monochrome & Citron-Lime Section Pills */}
      <div
        role="tablist"
        aria-label="Sezioni editoriali"
        className="flex items-center gap-2 overflow-x-auto no-scrollbar -mx-4 px-4 sm:mx-0 sm:px-0 py-0.5"
      >
        <button
          type="button"
          role="tab"
          aria-selected={activeTag === 'TUTTI'}
          onClick={() => onSelectTag('TUTTI')}
          className={`min-h-[36px] px-4 rounded-full text-xs sm:text-sm font-semibold transition-all active:scale-[0.98] duration-150 whitespace-nowrap shrink-0 cursor-pointer ${
            activeTag === 'TUTTI'
              ? 'bg-[#BEF264] text-[#111111] shadow-sm'
              : 'bg-black/5 dark:bg-white/8 text-[#111111] dark:text-[#F5F5F5] hover:bg-black/10 dark:hover:bg-white/14'
          }`}
        >
          Tutte
        </button>

        {sectionPills.map(({ label, isLocal }) => {
          const isActive = activeTag.toLowerCase() === label.toLowerCase();
          return (
            <button
              key={label}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => onSelectTag(label)}
              className={`min-h-[36px] px-3.5 rounded-full text-xs sm:text-sm font-semibold transition-all active:scale-[0.98] duration-150 whitespace-nowrap shrink-0 inline-flex items-center gap-1 cursor-pointer ${
                isActive
                  ? 'bg-[#BEF264] text-[#111111] shadow-sm'
                  : 'bg-black/5 dark:bg-white/8 text-[#111111] dark:text-[#F5F5F5] hover:bg-black/10 dark:hover:bg-white/14'
              }`}
            >
              {isLocal && (
                <MapPin
                  className={`w-3 h-3 shrink-0 ${
                    isActive ? 'text-[#111111]' : 'text-[#666666] dark:text-[#9A9A9A]'
                  }`}
                  strokeWidth={2.25}
                />
              )}
              <span>#{label}</span>
            </button>
          );
        })}
      </div>

      {/* Territory Email Alert Strip when a City/Region Tag is Selected */}
      {activeTerritory && (
        <div className="rounded-2xl liquid-glass px-4 py-2.5 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2 min-w-0 text-xs">
            <MapPin className="w-3.5 h-3.5 text-[#84CC16] dark:text-[#BEF264] shrink-0" strokeWidth={2.25} />
            <span className="font-semibold text-[#111111] dark:text-[#F5F5F5] truncate">
              Cronaca #{activeTerritory}
            </span>
            <span className="hidden sm:inline text-[#666666] dark:text-[#9A9A9A] truncate">
              · Digest pulito quando escono nuovi articoli locali
            </span>
          </div>

          <button
            type="button"
            onClick={() => onToggleLocationAlert(activeTerritory)}
            aria-pressed={preferences.emailAlertLocations.includes(activeTerritory)}
            className={`min-h-[34px] px-3 rounded-[10px] text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 active:scale-[0.96] transition-all cursor-pointer ${
              preferences.emailAlertLocations.includes(activeTerritory)
                ? 'bg-[#BEF264] text-[#111111] shadow-sm'
                : 'bg-black/6 dark:bg-white/10 text-[#111111] dark:text-[#F5F5F5]'
            }`}
          >
            {preferences.emailAlertLocations.includes(activeTerritory) ? (
              <>
                <BellRing className="w-3.5 h-3.5" strokeWidth={2.25} />
                <span>Alert email attivo</span>
              </>
            ) : (
              <>
                <Bell className="w-3.5 h-3.5" strokeWidth={2.25} />
                <span>Ricevi via email</span>
              </>
            )}
          </button>
        </div>
      )}

      {/* Empty State */}
      {rankedArticles.length === 0 ? (
        <div className="rounded-3xl liquid-glass p-8 sm:p-12 text-center space-y-4">
          <h2 className="text-xl font-bold text-[#111111] dark:text-[#F5F5F5]">
            Nessun articolo in questa sezione
          </h2>
          <p className="text-sm text-[#666666] dark:text-[#9A9A9A] max-w-md mx-auto">
            Prova a rimuovere il filtro attivo oppure pubblica tu il primo aggiornamento su #{activeTag}.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
            <button
              type="button"
              onClick={() => onSelectTag('TUTTI')}
              className="min-h-[44px] px-5 rounded-full bg-[#111111] dark:bg-[#F5F5F5] text-white dark:text-[#111111] text-sm font-semibold active:scale-[0.98] transition-transform duration-150 cursor-pointer"
            >
              Mostra tutte
            </button>
            <button
              type="button"
              onClick={onRequestWrite}
              className="min-h-[44px] px-5 rounded-full bg-[#BEF264] text-[#111111] text-sm font-semibold inline-flex items-center gap-2 active:scale-[0.98] transition-transform duration-150 cursor-pointer"
            >
              <PenSquare className="w-4 h-4" strokeWidth={2.25} />
              <span>Scrivi un articolo</span>
            </button>
          </div>
        </div>
      ) : (
        <div className="space-y-5">
          {/* #1 Featured Hero Card */}
          {heroItem && (
            <article className="group rounded-3xl liquid-glass overflow-hidden transition-transform duration-150 active:scale-[0.99]">
              <div className="grid grid-cols-1 lg:grid-cols-12 items-stretch">
                {/* Wide Rounded Cover Photography */}
                <div className="lg:col-span-7 p-3 sm:p-4 flex flex-col">
                  <button
                    type="button"
                    onClick={() => onOpenArticle(heroItem.article.id)}
                    className="relative block w-full flex-1 rounded-2xl overflow-hidden cursor-pointer text-left"
                  >
                    <SwissImage
                      src={heroItem.article.coverImage}
                      alt={heroItem.article.title}
                      aspectClassName="aspect-[16/10] lg:h-full lg:aspect-auto min-h-[220px]"
                      className="rounded-2xl transition-transform duration-300 group-hover:scale-[1.015]"
                    />
                  </button>
                </div>

                {/* Editorial Lead Copy */}
                <div className="lg:col-span-5 px-4 pb-5 pt-1 sm:px-6 sm:pb-6 lg:py-6 lg:pr-6 lg:pl-2 flex flex-col justify-between gap-4">
                  <div className="space-y-3">
                    {/* Metadata Row */}
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center flex-wrap gap-2">
                        {renderStoryMetaBadge(heroItem.article)}

                        <span className="text-xs text-[#666666] dark:text-[#9A9A9A] tabular-nums-clean">
                          · {formatRelativeTime(heroItem.article.publishedAt)}
                        </span>

                        {heroItem.reasonBadge && (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#D9F99D] text-[11px] font-semibold text-[#111111]">
                            <span>{heroItem.reasonBadge}</span>
                          </span>
                        )}
                      </div>

                      <button
                        type="button"
                        onClick={() => onToggleSaved(heroItem.article.id)}
                        aria-label={
                          savedIds.includes(heroItem.article.id)
                            ? `Rimuovi ${heroItem.article.title} dai salvati`
                            : `Salva ${heroItem.article.title}`
                        }
                        className={`w-[36px] h-[36px] rounded-[10px] flex items-center justify-center transition-all active:scale-[0.95] duration-150 cursor-pointer shrink-0 ${
                          savedIds.includes(heroItem.article.id)
                            ? 'bg-[#BEF264] text-[#111111] shadow-sm'
                            : 'bg-black/5 dark:bg-white/8 text-[#666666] dark:text-[#9A9A9A] hover:text-[#111111] dark:hover:text-[#F5F5F5]'
                        }`}
                      >
                        <Bookmark
                          className="w-4 h-4"
                          strokeWidth={2.25}
                          fill={savedIds.includes(heroItem.article.id) ? 'currentColor' : 'none'}
                        />
                      </button>
                    </div>

                    {/* Prominent Headline */}
                    <button
                      type="button"
                      onClick={() => onOpenArticle(heroItem.article.id)}
                      className="block text-left cursor-pointer"
                    >
                      <h2 className="text-2xl sm:text-[27px] font-bold tracking-[-0.015em] text-[#111111] dark:text-[#F5F5F5] leading-snug text-balance group-hover:underline decoration-[#84CC16] dark:decoration-[#A3E635] decoration-2 underline-offset-4 transition-colors">
                        {heroItem.article.title}
                      </h2>
                    </button>

                    <p className="text-sm sm:text-[15px] leading-relaxed text-[#666666] dark:text-[#A1A1A6] line-clamp-3">
                      {heroItem.article.summary}
                    </p>

                    {/* Unified Monochrome Tags */}
                    <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                      {heroItem.article.localTags
                        .filter((l) => l !== 'Italia')
                        .slice(0, 1)
                        .map((loc) => (
                          <button
                            key={`loc-${loc}`}
                            type="button"
                            onClick={() => onSelectTag(loc)}
                            className="px-2.5 py-0.5 rounded-full bg-black/5 dark:bg-white/8 text-xs font-medium text-[#111111] dark:text-[#F5F5F5] hover:bg-[#BEF264] hover:text-[#111111] inline-flex items-center gap-1 active:scale-[0.98] transition-all duration-150 cursor-pointer"
                          >
                            <MapPin className="w-3 h-3 opacity-70" strokeWidth={2.25} />
                            <span>#{loc}</span>
                          </button>
                        ))}
                      {heroItem.article.tags.slice(0, 3).map((tag) => (
                        <button
                          key={tag}
                          type="button"
                          onClick={() => onSelectTag(tag)}
                          className="px-2.5 py-0.5 rounded-full bg-black/5 dark:bg-white/8 text-xs font-medium text-[#111111] dark:text-[#F5F5F5] hover:bg-[#BEF264] hover:text-[#111111] active:scale-[0.98] transition-all duration-150 cursor-pointer"
                        >
                          #{tag}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Clickable Author & Consiglia */}
                  <div className="pt-3 border-t border-black/8 dark:border-white/10 flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <button
                        type="button"
                        onClick={() => onOpenAuthor(heroItem.article.authorId)}
                        className="flex items-center gap-2.5 min-w-0 text-left group/author active:scale-[0.98] transition-transform duration-150 cursor-pointer"
                      >
                        <div className="flex items-center -space-x-2 shrink-0">
                          <span className="w-8 h-8 rounded-[10px] bg-[#111111] dark:bg-[#F5F5F5] text-white dark:text-[#111111] text-xs font-bold flex items-center justify-center ring-2 ring-white dark:ring-[#151515]">
                            {getInitials(heroItem.article.authorName)}
                          </span>
                          {heroItem.article.coAuthor && (
                            <span className="w-8 h-8 rounded-[10px] bg-[#BEF264] text-[#111111] text-xs font-bold flex items-center justify-center ring-2 ring-white dark:ring-[#151515]">
                              {getInitials(heroItem.article.coAuthor.name)}
                            </span>
                          )}
                        </div>
                        <div className="min-w-0">
                          <p className="text-xs font-semibold text-[#111111] dark:text-[#F5F5F5] group-hover/author:underline decoration-[#84CC16] underline-offset-2 transition-colors inline-flex items-center gap-1 truncate max-w-full">
                            <span className="truncate">
                              {heroItem.article.authorName}
                              {heroItem.article.coAuthor
                                ? ` & ${heroItem.article.coAuthor.name}`
                                : ''}
                            </span>
                            {heroItem.article.authorVerified && (
                              <BadgeCheck
                                className="w-3.5 h-3.5 text-[#84CC16] dark:text-[#A3E635] shrink-0"
                                strokeWidth={2.25}
                              />
                            )}
                          </p>
                          <p className="text-[11px] text-[#666666] dark:text-[#9A9A9A] truncate">
                            {heroItem.article.coAuthor
                              ? `${heroItem.article.authorHandle} · ${heroItem.article.coAuthor.handle}`
                              : heroItem.article.authorHandle}
                          </p>
                        </div>
                      </button>
                    </div>

                    <button
                      type="button"
                      onClick={() => onToggleUseful(heroItem.article.id)}
                      aria-pressed={upvotedIds.includes(heroItem.article.id)}
                      className={`min-h-[36px] px-3 rounded-[10px] text-xs font-semibold inline-flex items-center gap-1.5 active:scale-[0.98] transition-all duration-150 cursor-pointer tabular-nums-clean whitespace-nowrap shrink-0 ${
                        upvotedIds.includes(heroItem.article.id)
                          ? 'bg-[#BEF264] text-[#111111] shadow-sm'
                          : 'bg-black/5 dark:bg-white/8 text-[#111111] dark:text-[#F5F5F5] hover:bg-black/10 dark:hover:bg-white/14'
                      }`}
                    >
                      <Heart
                        className="w-3.5 h-3.5"
                        strokeWidth={2.25}
                        fill={upvotedIds.includes(heroItem.article.id) ? 'currentColor' : 'none'}
                      />
                      <span>{heroItem.article.upvotes}</span>
                    </button>
                  </div>
                </div>
              </div>
            </article>
          )}

          {/* Subsequent Stories: Sleek Apple News Compact Horizontal Row Layout */}
          {streamItems.length > 0 && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-3.5">
              {streamItems.map(({ article, reasonBadge }) => {
                const isUpvoted = upvotedIds.includes(article.id);
                const isSaved = savedIds.includes(article.id);
                const primaryCity = article.localTags.find((l) => l !== 'Italia');

                return (
                  <article
                    key={article.id}
                    className="group rounded-2xl liquid-glass p-4 flex flex-col justify-between gap-3 active:scale-[0.98] transition-transform duration-150"
                  >
                    {/* Top Horizontal Row: Text Left, Crisp 88x88 Square Thumbnail Right */}
                    <div className="flex items-start justify-between gap-3.5">
                      <div className="min-w-0 flex-1 space-y-1.5">
                        {/* Compact Status & Time Line */}
                        <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                          {renderStoryMetaBadge(article)}
                          <span className="text-[11px] text-[#666666] dark:text-[#9A9A9A] tabular-nums-clean">
                            · {formatRelativeTime(article.publishedAt)}
                          </span>
                          {reasonBadge && (
                            <span className="text-[10.5px] font-semibold text-[#4D7C0F] dark:text-[#A3E635]">
                              · {reasonBadge.replace('Per te · ', '')}
                            </span>
                          )}
                        </div>

                        {/* Story Headline */}
                        <button
                          type="button"
                          onClick={() => onOpenArticle(article.id)}
                          className="block text-left cursor-pointer"
                        >
                          <h3 className="text-[16px] sm:text-[17px] font-bold tracking-[-0.015em] text-[#111111] dark:text-[#F5F5F5] leading-snug line-clamp-3 group-hover:underline decoration-[#84CC16] dark:decoration-[#A3E635] decoration-2 underline-offset-2 transition-colors">
                            {article.title}
                          </h3>
                        </button>

                        {/* Unified Monochrome Inline Tags */}
                        <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                          {primaryCity && (
                            <button
                              type="button"
                              onClick={() => onSelectTag(primaryCity)}
                              className="px-2 py-0.5 rounded-full bg-black/5 dark:bg-white/8 text-[11px] font-medium text-[#111111] dark:text-[#F5F5F5] hover:bg-[#BEF264] hover:text-[#111111] inline-flex items-center gap-0.5 active:scale-[0.98] transition-all duration-150 cursor-pointer"
                            >
                              <MapPin className="w-2.5 h-2.5 opacity-70" strokeWidth={2.25} />
                              <span>#{primaryCity}</span>
                            </button>
                          )}
                          {article.tags.slice(0, 2).map((tag) => (
                            <button
                              key={tag}
                              type="button"
                              onClick={() => onSelectTag(tag)}
                              className="px-2 py-0.5 rounded-full bg-black/5 dark:bg-white/8 text-[11px] font-medium text-[#666666] dark:text-[#A1A1A6] hover:bg-[#BEF264] hover:text-[#111111] active:scale-[0.98] transition-all duration-150 cursor-pointer"
                            >
                              #{tag}
                            </button>
                          ))}
                        </div>
                      </div>

                      {/* Crisp Square 88x88px Thumbnail on Right */}
                      <button
                        type="button"
                        onClick={() => onOpenArticle(article.id)}
                        className="w-[88px] h-[88px] sm:w-24 sm:h-24 rounded-2xl overflow-hidden shrink-0 cursor-pointer block border border-black/8 dark:border-white/10"
                      >
                        <SwissImage
                          src={article.coverImage}
                          alt={article.title}
                          aspectClassName="aspect-square"
                          className="rounded-2xl transition-transform duration-300 group-hover:scale-[1.04]"
                        />
                      </button>
                    </div>

                    {/* Subtle Footer Row: Author + Quick Actions */}
                    <div className="pt-2.5 border-t border-black/8 dark:border-white/10 flex items-center justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => onOpenAuthor(article.authorId)}
                        className="flex items-center gap-2 min-w-0 text-left group/author active:scale-[0.98] transition-transform duration-150 cursor-pointer"
                      >
                        <div className="flex items-center -space-x-1.5 shrink-0">
                          <span className="w-6 h-6 rounded-[8px] bg-[#111111] dark:bg-[#F5F5F5] text-white dark:text-[#111111] text-[10px] font-bold flex items-center justify-center ring-1 ring-white dark:ring-[#151515]">
                            {getInitials(article.authorName)}
                          </span>
                          {article.coAuthor && (
                            <span className="w-6 h-6 rounded-[8px] bg-[#BEF264] text-[#111111] text-[10px] font-bold flex items-center justify-center ring-1 ring-white dark:ring-[#151515]">
                              {getInitials(article.coAuthor.name)}
                            </span>
                          )}
                        </div>
                        <span className="text-xs font-semibold text-[#111111] dark:text-[#F5F5F5] group-hover/author:underline decoration-[#84CC16] underline-offset-2 transition-colors inline-flex items-center gap-1 truncate">
                          <span className="truncate">
                            {article.authorName}
                            {article.coAuthor ? ` & ${article.coAuthor.name}` : ''}
                          </span>
                          {article.authorVerified && (
                            <BadgeCheck
                              className="w-3.5 h-3.5 text-[#84CC16] dark:text-[#A3E635] shrink-0"
                              strokeWidth={2.25}
                            />
                          )}
                        </span>
                      </button>

                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => onToggleUseful(article.id)}
                          aria-pressed={isUpvoted}
                          className={`min-h-[32px] px-2.5 rounded-[10px] text-xs font-semibold inline-flex items-center gap-1 active:scale-[0.96] transition-all duration-150 cursor-pointer tabular-nums-clean ${
                            isUpvoted
                              ? 'bg-[#BEF264] text-[#111111]'
                              : 'bg-black/5 dark:bg-white/8 text-[#666666] dark:text-[#A1A1A6] hover:text-[#111111] dark:hover:text-[#F5F5F5]'
                          }`}
                        >
                          <Heart
                            className="w-3.5 h-3.5"
                            strokeWidth={2.25}
                            fill={isUpvoted ? 'currentColor' : 'none'}
                          />
                          <span>{article.upvotes}</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => onToggleSaved(article.id)}
                          aria-label={
                            isSaved
                              ? `Rimuovi ${article.title} dai salvati`
                              : `Salva ${article.title}`
                          }
                          className={`w-[32px] h-[32px] rounded-[10px] flex items-center justify-center active:scale-[0.95] transition-all duration-150 cursor-pointer ${
                            isSaved
                              ? 'bg-[#BEF264] text-[#111111]'
                              : 'bg-black/5 dark:bg-white/8 text-[#666666] dark:text-[#A1A1A6] hover:text-[#111111] dark:hover:text-[#F5F5F5]'
                          }`}
                        >
                          <Bookmark
                            className="w-3.5 h-3.5"
                            strokeWidth={2.25}
                            fill={isSaved ? 'currentColor' : 'none'}
                          />
                        </button>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Dismissible Apple Liquid Glass Install Card */}
      <div className="pt-2">
        <PWAInstallCard dismissible />
      </div>
    </div>
  );
};
