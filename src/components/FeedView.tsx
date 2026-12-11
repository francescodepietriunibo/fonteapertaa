import React, { useMemo } from 'react';
import {
  BadgeCheck,
  Bookmark,
  Clock,
  Heart,
  MapPin,
  PenSquare,
  Radio,
  SlidersHorizontal,
  Sparkles,
} from 'lucide-react';
import {
  Article,
  FeedFilter,
  FeedSort,
  LOCAL_TAGS,
  ReaderPreferences,
  TOPIC_TAGS,
} from '../types';
import {
  formatMastheadDate,
  formatRelativeTime,
  getInitials,
} from '../utils/dateUtils';
import { SwissImage } from './SwissImage';

interface FeedViewProps {
  articles: Article[];
  feedFilter: FeedFilter;
  onSelectFilter: (filter: FeedFilter) => void;
  feedSort: FeedSort;
  onSelectSort: (sort: FeedSort) => void;
  activeTag: string;
  onSelectTag: (tag: string) => void;
  preferences: ReaderPreferences;
  onOpenPreferences: () => void;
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

export const FeedView: React.FC<FeedViewProps> = ({
  articles,
  feedFilter,
  onSelectFilter,
  feedSort,
  onSelectSort,
  activeTag,
  onSelectTag,
  preferences,
  onOpenPreferences,
  onOpenAuthor,
  onOpenArticle,
  upvotedIds,
  savedIds,
  onToggleUseful,
  onToggleSaved,
  onRequestWrite,
}) => {
  const mastheadDate = useMemo(() => formatMastheadDate(new Date()), []);

  const localTagSet = useMemo(() => new Set<string>(LOCAL_TAGS.map((t) => t.toLowerCase())), []);

  const filterTagList = useMemo(() => {
    const items: { label: string; isLocal: boolean }[] = [];
    const seen = new Set<string>();

    // Show user's home city & followed cities first for fast 1-tap filtering
    const prioritizedLocals = [
      ...(preferences.homeLocation ? [preferences.homeLocation] : []),
      ...preferences.followedLocations,
      ...LOCAL_TAGS,
    ];
    prioritizedLocals.forEach((loc) => {
      const key = loc.toLowerCase();
      if (!seen.has(key)) {
        seen.add(key);
        items.push({ label: loc, isLocal: true });
      }
    });

    const allTopics = [...TOPIC_TAGS, ...articles.flatMap((a) => a.tags)];
    allTopics.forEach((tag) => {
      const key = tag.toLowerCase();
      if (!seen.has(key)) {
        seen.add(key);
        items.push({ label: tag, isLocal: localTagSet.has(key) });
      }
    });

    return items;
  }, [articles, preferences.homeLocation, preferences.followedLocations, localTagSet]);

  const rankedArticles = useMemo<RankedArticle[]>(() => {
    const filtered = articles.filter((article) => {
      if (feedFilter === 'in-diretta' && article.format !== 'flash') return false;
      if (feedFilter === 'approfondimenti' && article.format !== 'deep-dive') return false;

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
        // Purely local story from a non-followed city: deprioritize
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
  }, [articles, feedFilter, activeTag, feedSort, preferences]);

  const [heroItem, ...streamItems] = rankedArticles;

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 pt-5 sm:pt-7 pb-10 space-y-5">
      {/* Apple News Editorial Masthead */}
      <section className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div className="space-y-1">
          <p className="text-xs sm:text-sm font-semibold text-[#6E6E73] dark:text-[#8E8E93]">
            {mastheadDate}
          </p>
          <h1 className="text-3xl sm:text-5xl font-bold tracking-tight text-[#1D1D1F] dark:text-[#F5F5F7] leading-none">
            Prima Pagina
          </h1>
          <p className="text-sm text-[#6E6E73] dark:text-[#8E8E93] pt-1">
            Giornalismo collaborativo aperto · Senza pubblicità · Senza paywall
          </p>
        </div>

        {/* Fixed Mobile-Safe 3-Column Liquid Glass Segmented Control */}
        <div
          role="tablist"
          aria-label="Formato editoriale"
          className="grid grid-cols-3 w-full md:w-auto md:min-w-[332px] p-1 rounded-full liquid-glass"
        >
          <button
            type="button"
            role="tab"
            aria-selected={feedFilter === 'tutti'}
            onClick={() => onSelectFilter('tutti')}
            className={`min-h-[38px] px-2 py-2 rounded-full text-xs font-semibold transition-all whitespace-nowrap truncate flex items-center justify-center cursor-pointer ${
              feedFilter === 'tutti'
                ? 'bg-[#1D1D1F] text-white dark:bg-[#F5F5F7] dark:text-[#000000] shadow-sm'
                : 'text-[#6E6E73] dark:text-[#8E8E93] hover:text-[#1D1D1F] dark:hover:text-[#F5F5F7]'
            }`}
          >
            Tutti
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={feedFilter === 'in-diretta'}
            onClick={() => onSelectFilter('in-diretta')}
            className={`min-h-[38px] px-2 py-2 rounded-full text-xs font-semibold transition-all whitespace-nowrap truncate flex items-center justify-center gap-1.5 cursor-pointer ${
              feedFilter === 'in-diretta'
                ? 'bg-[#FF3B30] dark:bg-[#FF453A] text-white shadow-sm'
                : 'text-[#6E6E73] dark:text-[#8E8E93] hover:text-[#1D1D1F] dark:hover:text-[#F5F5F7]'
            }`}
          >
            <span
              aria-hidden="true"
              className={`w-1.5 h-1.5 rounded-full shrink-0 ${
                feedFilter === 'in-diretta'
                  ? 'bg-white'
                  : 'bg-[#FF3B30] dark:bg-[#FF453A]'
              }`}
            />
            <span className="truncate">In Diretta</span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={feedFilter === 'approfondimenti'}
            onClick={() => onSelectFilter('approfondimenti')}
            className={`min-h-[38px] px-2 py-2 rounded-full text-xs font-semibold transition-all whitespace-nowrap truncate flex items-center justify-center cursor-pointer ${
              feedFilter === 'approfondimenti'
                ? 'bg-[#007AFF] dark:bg-[#0A84FF] text-white shadow-sm'
                : 'text-[#6E6E73] dark:text-[#8E8E93] hover:text-[#1D1D1F] dark:hover:text-[#F5F5F7]'
            }`}
          >
            Approfondimenti
          </button>
        </div>
      </section>

      {/* Personalization Bar: Per Te vs Più Recenti + Preferenze Città e Temi */}
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <div
          role="group"
          aria-label="Ordinamento articoli"
          className="inline-flex items-center p-1 rounded-full liquid-glass"
        >
          <button
            type="button"
            onClick={() => onSelectSort('per-te')}
            aria-pressed={feedSort === 'per-te'}
            className={`min-h-[34px] px-3.5 rounded-full text-xs font-semibold inline-flex items-center gap-1.5 transition-all cursor-pointer whitespace-nowrap ${
              feedSort === 'per-te'
                ? 'bg-[#007AFF] dark:bg-[#0A84FF] text-white shadow-sm'
                : 'text-[#6E6E73] dark:text-[#8E8E93] hover:text-[#1D1D1F] dark:hover:text-[#F5F5F7]'
            }`}
          >
            <Sparkles className="w-3.5 h-3.5 shrink-0" />
            <span>Per Te</span>
          </button>

          <button
            type="button"
            onClick={() => onSelectSort('recenti')}
            aria-pressed={feedSort === 'recenti'}
            className={`min-h-[34px] px-3.5 rounded-full text-xs font-semibold inline-flex items-center gap-1.5 transition-all cursor-pointer whitespace-nowrap ${
              feedSort === 'recenti'
                ? 'bg-[#1D1D1F] dark:bg-[#F5F5F7] text-white dark:text-[#000000] shadow-sm'
                : 'text-[#6E6E73] dark:text-[#8E8E93] hover:text-[#1D1D1F] dark:hover:text-[#F5F5F7]'
            }`}
          >
            <Clock className="w-3.5 h-3.5 shrink-0" />
            <span>Più Recenti</span>
          </button>
        </div>

        <button
          type="button"
          onClick={onOpenPreferences}
          className="min-h-[40px] px-3.5 rounded-full liquid-glass text-xs font-semibold text-[#1D1D1F] dark:text-[#F5F5F7] inline-flex items-center gap-2 hover:opacity-85 transition-opacity cursor-pointer"
        >
          <SlidersHorizontal className="w-3.5 h-3.5 text-[#007AFF] dark:text-[#0A84FF] shrink-0" />
          <span>Città e Temi</span>
          {preferences.homeLocation && (
            <span className="px-2 py-0.5 rounded-full bg-[#FF3B30]/12 dark:bg-[#FF453A]/20 text-[#FF3B30] dark:text-[#FF453A] text-[11px] font-semibold inline-flex items-center gap-0.5">
              <MapPin className="w-2.5 h-2.5" />
              {preferences.homeLocation}
            </span>
          )}
        </button>
      </div>

      {/* Scrollable Horizontal Local + Topic #Tag Pills */}
      <div
        role="tablist"
        aria-label="Territori e sezioni"
        className="flex items-center gap-2 overflow-x-auto no-scrollbar -mx-4 px-4 sm:mx-0 sm:px-0 py-0.5"
      >
        <button
          type="button"
          role="tab"
          aria-selected={activeTag === 'TUTTI'}
          onClick={() => onSelectTag('TUTTI')}
          className={`min-h-[38px] px-4 rounded-full text-xs sm:text-sm font-medium transition-all whitespace-nowrap shrink-0 cursor-pointer ${
            activeTag === 'TUTTI'
              ? 'bg-[#007AFF] dark:bg-[#0A84FF] text-white shadow-sm'
              : 'liquid-glass text-[#1D1D1F] dark:text-[#F5F5F7] hover:opacity-85'
          }`}
        >
          Tutte le sezioni
        </button>

        {filterTagList.map(({ label, isLocal }) => {
          const isActive = activeTag.toLowerCase() === label.toLowerCase();
          return (
            <button
              key={label}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => onSelectTag(label)}
              className={`min-h-[38px] px-3.5 rounded-full text-xs sm:text-sm font-medium transition-all whitespace-nowrap shrink-0 inline-flex items-center gap-1 cursor-pointer ${
                isActive
                  ? isLocal
                    ? 'bg-[#FF3B30] dark:bg-[#FF453A] text-white shadow-sm'
                    : 'bg-[#007AFF] dark:bg-[#0A84FF] text-white shadow-sm'
                  : 'liquid-glass text-[#1D1D1F] dark:text-[#F5F5F7] hover:opacity-85'
              }`}
            >
              {isLocal && (
                <MapPin
                  className={`w-3 h-3 shrink-0 ${
                    isActive ? 'text-white' : 'text-[#FF3B30] dark:text-[#FF453A]'
                  }`}
                />
              )}
              <span>#{label}</span>
            </button>
          );
        })}
      </div>

      {/* Empty State */}
      {rankedArticles.length === 0 ? (
        <div className="rounded-3xl liquid-glass p-8 sm:p-12 text-center space-y-4">
          <h2 className="text-xl font-bold text-[#1D1D1F] dark:text-[#F5F5F7]">
            Nessun articolo in questa sezione
          </h2>
          <p className="text-sm text-[#6E6E73] dark:text-[#8E8E93] max-w-md mx-auto">
            Prova a rimuovere i filtri attivi oppure pubblica tu il primo aggiornamento su #{activeTag}.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
            <button
              type="button"
              onClick={() => {
                onSelectTag('TUTTI');
                onSelectFilter('tutti');
              }}
              className="min-h-[44px] px-5 rounded-full bg-[#1D1D1F] dark:bg-[#F5F5F7] text-white dark:text-[#000000] text-sm font-medium cursor-pointer"
            >
              Torna a Prima Pagina
            </button>
            <button
              type="button"
              onClick={onRequestWrite}
              className="min-h-[44px] px-5 rounded-full bg-[#007AFF] dark:bg-[#0A84FF] text-white text-sm font-medium inline-flex items-center gap-2 cursor-pointer"
            >
              <PenSquare className="w-4 h-4" />
              <span>Scrivi una notizia</span>
            </button>
          </div>
        </div>
      ) : (
        <div className="space-y-6">
          {/* Hero Lead Story */}
          {heroItem && (
            <article className="group rounded-3xl liquid-glass overflow-hidden transition-transform duration-200">
              <div className="grid grid-cols-1 lg:grid-cols-12 items-stretch">
                {/* Large Rounded Cover Photography */}
                <div className="lg:col-span-7 p-3 sm:p-4 flex flex-col">
                  <button
                    type="button"
                    onClick={() => onOpenArticle(heroItem.article.id)}
                    className="relative block w-full flex-1 rounded-2xl overflow-hidden cursor-pointer text-left"
                  >
                    <SwissImage
                      src={heroItem.article.coverImage}
                      alt={heroItem.article.title}
                      aspectClassName="aspect-[16/10] lg:h-full lg:aspect-auto min-h-[230px]"
                      className="rounded-2xl transition-transform duration-300 group-hover:scale-[1.015]"
                    />
                  </button>
                </div>

                {/* Editorial Lead Copy */}
                <div className="lg:col-span-5 px-4 pb-5 pt-1 sm:px-6 sm:pb-6 lg:py-6 lg:pr-6 lg:pl-2 flex flex-col justify-between gap-5">
                  <div className="space-y-3.5">
                    {/* Format & Time Metadata Row */}
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center flex-wrap gap-2">
                        {heroItem.article.format === 'flash' ? (
                          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#FF3B30]/12 dark:bg-[#FF453A]/20 text-[#FF3B30] dark:text-[#FF453A] text-xs font-semibold">
                            <Radio className="w-3.5 h-3.5" />
                            <span>{heroItem.article.isLive ? 'In Diretta' : 'Notizia'}</span>
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#007AFF]/12 dark:bg-[#0A84FF]/20 text-[#007AFF] dark:text-[#0A84FF] text-xs font-semibold">
                            <span>Approfondimento</span>
                          </span>
                        )}

                        {heroItem.reasonBadge && (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-black/5 dark:bg-white/10 text-[11px] font-semibold text-[#1D1D1F] dark:text-[#F5F5F7]">
                            <Sparkles className="w-3 h-3 text-[#007AFF] dark:text-[#0A84FF]" />
                            <span>{heroItem.reasonBadge}</span>
                          </span>
                        )}

                        <span className="text-xs font-medium text-[#6E6E73] dark:text-[#8E8E93] inline-flex items-center gap-1 tabular-nums-clean">
                          <Clock className="w-3.5 h-3.5" />
                          {heroItem.article.format === 'deep-dive' && heroItem.article.readMinutes
                            ? `${heroItem.article.readMinutes} min di lettura`
                            : formatRelativeTime(heroItem.article.publishedAt)}
                        </span>
                      </div>

                      <button
                        type="button"
                        onClick={() => onToggleSaved(heroItem.article.id)}
                        aria-label={
                          savedIds.includes(heroItem.article.id)
                            ? `Rimuovi ${heroItem.article.title} dai salvati`
                            : `Salva ${heroItem.article.title}`
                        }
                        className={`min-w-[40px] min-h-[40px] rounded-full flex items-center justify-center transition-colors cursor-pointer shrink-0 ${
                          savedIds.includes(heroItem.article.id)
                            ? 'bg-[#007AFF] dark:bg-[#0A84FF] text-white'
                            : 'bg-black/5 dark:bg-white/10 text-[#6E6E73] dark:text-[#8E8E93] hover:text-[#1D1D1F] dark:hover:text-[#F5F5F7]'
                        }`}
                      >
                        <Bookmark
                          className="w-4 h-4"
                          fill={savedIds.includes(heroItem.article.id) ? 'currentColor' : 'none'}
                        />
                      </button>
                    </div>

                    {/* Bold Tight Editorial Headline */}
                    <button
                      type="button"
                      onClick={() => onOpenArticle(heroItem.article.id)}
                      className="block text-left cursor-pointer"
                    >
                      <h2 className="text-2xl sm:text-[28px] font-bold tracking-tight text-[#1D1D1F] dark:text-[#F5F5F7] leading-[1.16] text-balance group-hover:text-[#007AFF] dark:group-hover:text-[#0A84FF] transition-colors">
                        {heroItem.article.title}
                      </h2>
                    </button>

                    <p className="text-sm sm:text-[15px] leading-relaxed text-[#6E6E73] dark:text-[#A1A1A6] line-clamp-3">
                      {heroItem.article.summary}
                    </p>

                    {/* Clickable Local & Topic #Tags */}
                    <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                      {heroItem.article.localTags.map((loc) => (
                        <button
                          key={`loc-${loc}`}
                          type="button"
                          onClick={() => onSelectTag(loc)}
                          className="px-2.5 py-1 rounded-full bg-[#FF3B30]/10 dark:bg-[#FF453A]/15 text-xs font-medium text-[#FF3B30] dark:text-[#FF453A] inline-flex items-center gap-1 hover:opacity-80 transition-opacity cursor-pointer"
                        >
                          <MapPin className="w-3 h-3" />
                          <span>#{loc}</span>
                        </button>
                      ))}
                      {heroItem.article.tags.map((tag) => (
                        <button
                          key={tag}
                          type="button"
                          onClick={() => onSelectTag(tag)}
                          className="px-2.5 py-1 rounded-full bg-black/5 dark:bg-white/10 text-xs font-medium text-[#1D1D1F] dark:text-[#F5F5F7] hover:text-[#007AFF] dark:hover:text-[#0A84FF] transition-colors cursor-pointer"
                        >
                          #{tag}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Clickable Author Chip & Consiglia Upvote */}
                  <div className="pt-3.5 border-t border-black/5 dark:border-white/10 flex items-center justify-between gap-3">
                    <button
                      type="button"
                      onClick={() => onOpenAuthor(heroItem.article.authorId)}
                      className="flex items-center gap-2.5 min-w-0 text-left group/author cursor-pointer"
                    >
                      <span className="w-8 h-8 rounded-full bg-[#1D1D1F] dark:bg-[#F5F5F7] text-white dark:text-[#000000] text-xs font-bold flex items-center justify-center shrink-0">
                        {getInitials(heroItem.article.authorName)}
                      </span>
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-[#1D1D1F] dark:text-[#F5F5F7] group-hover/author:text-[#007AFF] dark:group-hover/author:text-[#0A84FF] transition-colors inline-flex items-center gap-1 truncate max-w-full">
                          <span className="truncate">{heroItem.article.authorName}</span>
                          {heroItem.article.authorVerified && (
                            <BadgeCheck className="w-3.5 h-3.5 text-[#007AFF] dark:text-[#0A84FF] shrink-0" />
                          )}
                        </p>
                        <p className="text-[11px] text-[#6E6E73] dark:text-[#8E8E93] truncate">
                          {heroItem.article.authorRole} ·{' '}
                          {formatRelativeTime(heroItem.article.publishedAt)}
                        </p>
                      </div>
                    </button>

                    <button
                      type="button"
                      onClick={() => onToggleUseful(heroItem.article.id)}
                      aria-pressed={upvotedIds.includes(heroItem.article.id)}
                      className={`min-h-[38px] px-3.5 rounded-full text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer tabular-nums-clean whitespace-nowrap shrink-0 ${
                        upvotedIds.includes(heroItem.article.id)
                          ? 'bg-[#007AFF] dark:bg-[#0A84FF] text-white'
                          : 'bg-black/5 dark:bg-white/10 text-[#1D1D1F] dark:text-[#F5F5F7] hover:bg-black/10 dark:hover:bg-white/15'
                      }`}
                    >
                      <Heart
                        className="w-3.5 h-3.5"
                        fill={upvotedIds.includes(heroItem.article.id) ? 'currentColor' : 'none'}
                      />
                      <span>Consiglia · {heroItem.article.upvotes}</span>
                    </button>
                  </div>
                </div>
              </div>
            </article>
          )}

          {/* Editorial Stream Grid */}
          {streamItems.length > 0 && (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {streamItems.map(({ article, reasonBadge }) => {
                const isUpvoted = upvotedIds.includes(article.id);
                const isSaved = savedIds.includes(article.id);
                const isFlash = article.format === 'flash';

                return (
                  <article
                    key={article.id}
                    className="group rounded-2xl liquid-glass p-3.5 flex flex-col justify-between gap-4 transition-all hover:translate-y-[-1px]"
                  >
                    <div className="space-y-3">
                      {/* Cover Photo with Floating Bookmark */}
                      <div className="relative">
                        <button
                          type="button"
                          onClick={() => onOpenArticle(article.id)}
                          className="block w-full rounded-xl overflow-hidden cursor-pointer text-left"
                        >
                          <SwissImage
                            src={article.coverImage}
                            alt={article.title}
                            aspectClassName="aspect-[16/10]"
                            className="rounded-xl transition-transform duration-300 group-hover:scale-[1.02]"
                          />
                        </button>

                        {reasonBadge && (
                          <span className="absolute top-2.5 left-2.5 px-2.5 py-1 rounded-full bg-white/85 dark:bg-[#161618]/85 backdrop-blur-xl text-[10px] font-semibold text-[#1D1D1F] dark:text-[#F5F5F7] inline-flex items-center gap-1 shadow-sm">
                            <Sparkles className="w-2.5 h-2.5 text-[#007AFF] dark:text-[#0A84FF]" />
                            <span>{reasonBadge}</span>
                          </span>
                        )}

                        <button
                          type="button"
                          onClick={() => onToggleSaved(article.id)}
                          aria-label={
                            isSaved
                              ? `Rimuovi ${article.title} dai salvati`
                              : `Salva ${article.title}`
                          }
                          className={`absolute top-2.5 right-2.5 min-w-[38px] min-h-[38px] rounded-full backdrop-blur-xl flex items-center justify-center transition-colors cursor-pointer shadow-sm ${
                            isSaved
                              ? 'bg-[#007AFF] dark:bg-[#0A84FF] text-white'
                              : 'bg-white/80 dark:bg-[#161618]/80 text-[#1D1D1F] dark:text-[#F5F5F7]'
                          }`}
                        >
                          <Bookmark
                            className="w-4 h-4"
                            fill={isSaved ? 'currentColor' : 'none'}
                          />
                        </button>
                      </div>

                      {/* Format Label & Timestamp / Read-Time */}
                      <div className="px-1 flex items-center justify-between gap-2">
                        {isFlash ? (
                          <span className="inline-flex items-center gap-1 text-[11px] font-bold tracking-wide text-[#FF3B30] dark:text-[#FF453A]">
                            <Radio className="w-3 h-3" />
                            <span>{article.isLive ? 'IN DIRETTA' : 'NOTIZIA'}</span>
                          </span>
                        ) : (
                          <span className="text-[11px] font-bold tracking-wide text-[#007AFF] dark:text-[#0A84FF]">
                            APPROFONDIMENTO
                          </span>
                        )}

                        <span className="text-xs text-[#6E6E73] dark:text-[#8E8E93] tabular-nums-clean">
                          {isFlash
                            ? formatRelativeTime(article.publishedAt)
                            : `${article.readMinutes ?? 5} min di lettura`}
                        </span>
                      </div>

                      {/* Headline & 2-Line Excerpt */}
                      <div className="px-1 space-y-1.5">
                        <button
                          type="button"
                          onClick={() => onOpenArticle(article.id)}
                          className="block text-left cursor-pointer"
                        >
                          <h3 className="text-lg font-bold tracking-tight text-[#1D1D1F] dark:text-[#F5F5F7] leading-snug text-balance group-hover:text-[#007AFF] dark:group-hover:text-[#0A84FF] transition-colors">
                            {article.title}
                          </h3>
                        </button>
                        <p className="text-sm leading-relaxed text-[#6E6E73] dark:text-[#8E8E93] line-clamp-2">
                          {article.summary}
                        </p>
                      </div>

                      {/* Local + Topic Tags */}
                      <div className="px-1 flex flex-wrap gap-1.5">
                        {article.localTags.map((loc) => (
                          <button
                            key={`loc-${loc}`}
                            type="button"
                            onClick={() => onSelectTag(loc)}
                            className="px-2 py-0.5 rounded-full bg-[#FF3B30]/10 dark:bg-[#FF453A]/15 text-[11px] font-medium text-[#FF3B30] dark:text-[#FF453A] inline-flex items-center gap-0.5 hover:opacity-80 transition-opacity cursor-pointer"
                          >
                            <MapPin className="w-2.5 h-2.5" />
                            <span>#{loc}</span>
                          </button>
                        ))}
                        {article.tags.map((tag) => (
                          <button
                            key={tag}
                            type="button"
                            onClick={() => onSelectTag(tag)}
                            className="px-2.5 py-0.5 rounded-full bg-black/5 dark:bg-white/10 text-[11px] font-medium text-[#6E6E73] dark:text-[#A1A1A6] hover:text-[#007AFF] dark:hover:text-[#0A84FF] transition-colors cursor-pointer"
                          >
                            #{tag}
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Footer: Clickable Author + Consiglia */}
                    <div className="px-1 pt-3 border-t border-black/5 dark:border-white/10 flex items-center justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => onOpenAuthor(article.authorId)}
                        className="min-w-0 text-left group/author cursor-pointer"
                      >
                        <p className="text-xs font-semibold text-[#1D1D1F] dark:text-[#F5F5F7] group-hover/author:text-[#007AFF] dark:group-hover/author:text-[#0A84FF] transition-colors inline-flex items-center gap-1 truncate max-w-full">
                          <span className="truncate">{article.authorName}</span>
                          {article.authorVerified && (
                            <BadgeCheck className="w-3.5 h-3.5 text-[#007AFF] dark:text-[#0A84FF] shrink-0" />
                          )}
                        </p>
                        <p className="text-[11px] text-[#6E6E73] dark:text-[#8E8E93] truncate">
                          {article.authorHandle}
                        </p>
                      </button>

                      <button
                        type="button"
                        onClick={() => onToggleUseful(article.id)}
                        aria-pressed={isUpvoted}
                        className={`min-h-[36px] px-3 rounded-full text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer tabular-nums-clean shrink-0 ${
                          isUpvoted
                            ? 'bg-[#007AFF] dark:bg-[#0A84FF] text-white'
                            : 'bg-black/5 dark:bg-white/10 text-[#1D1D1F] dark:text-[#F5F5F7] hover:bg-black/10 dark:hover:bg-white/15'
                        }`}
                      >
                        <Heart
                          className="w-3.5 h-3.5"
                          fill={isUpvoted ? 'currentColor' : 'none'}
                        />
                        <span>{article.upvotes}</span>
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
