import React, { useMemo } from 'react';
import {
  BadgeCheck,
  Bookmark,
  Clock,
  Heart,
  PenSquare,
  Radio,
} from 'lucide-react';
import { Article, DEFAULT_NEWS_TAGS, FeedFilter } from '../types';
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
  activeTag: string;
  onSelectTag: (tag: string) => void;
  onOpenArticle: (articleId: string) => void;
  upvotedIds: string[];
  savedIds: string[];
  onToggleUseful: (articleId: string) => void;
  onToggleSaved: (articleId: string) => void;
  onRequestWrite: () => void;
}

export const FeedView: React.FC<FeedViewProps> = ({
  articles,
  feedFilter,
  onSelectFilter,
  activeTag,
  onSelectTag,
  onOpenArticle,
  upvotedIds,
  savedIds,
  onToggleUseful,
  onToggleSaved,
  onRequestWrite,
}) => {
  const mastheadDate = useMemo(() => formatMastheadDate(new Date()), []);

  const allTags = useMemo(() => {
    const tagSet = new Set<string>(DEFAULT_NEWS_TAGS);
    articles.forEach((article) => {
      article.tags.forEach((tag) => tagSet.add(tag));
    });
    return Array.from(tagSet);
  }, [articles]);

  const liveCount = useMemo(
    () => articles.filter((a) => a.format === 'flash').length,
    [articles]
  );

  const filteredArticles = useMemo(() => {
    return articles.filter((article) => {
      if (feedFilter === 'in-diretta' && article.format !== 'flash') return false;
      if (feedFilter === 'approfondimenti' && article.format !== 'deep-dive') return false;
      if (
        activeTag !== 'TUTTI' &&
        !article.tags.some((t) => t.toLowerCase() === activeTag.toLowerCase())
      ) {
        return false;
      }
      return true;
    });
  }, [articles, feedFilter, activeTag]);

  const [heroArticle, ...streamArticles] = filteredArticles;

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 pt-5 sm:pt-7 pb-10 space-y-6">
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

        {/* iOS Liquid Glass Segmented Control */}
        <div
          role="tablist"
          aria-label="Formato editoriale"
          className="inline-grid grid-cols-3 p-1 rounded-full liquid-glass self-start md:self-auto"
        >
          <button
            type="button"
            role="tab"
            aria-selected={feedFilter === 'tutti'}
            onClick={() => onSelectFilter('tutti')}
            className={`min-h-[38px] px-3.5 sm:px-4 rounded-full text-xs sm:text-sm font-medium transition-all whitespace-nowrap cursor-pointer ${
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
            className={`min-h-[38px] px-3.5 sm:px-4 rounded-full text-xs sm:text-sm font-medium transition-all whitespace-nowrap inline-flex items-center justify-center gap-1.5 cursor-pointer ${
              feedFilter === 'in-diretta'
                ? 'bg-[#FF3B30] dark:bg-[#FF453A] text-white shadow-sm'
                : 'text-[#6E6E73] dark:text-[#8E8E93] hover:text-[#1D1D1F] dark:hover:text-[#F5F5F7]'
            }`}
          >
            <Radio className="w-3.5 h-3.5 shrink-0" />
            <span>In Diretta</span>
            <span className="text-[11px] opacity-80 tabular-nums-clean">({liveCount})</span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={feedFilter === 'approfondimenti'}
            onClick={() => onSelectFilter('approfondimenti')}
            className={`min-h-[38px] px-3.5 sm:px-4 rounded-full text-xs sm:text-sm font-medium transition-all whitespace-nowrap cursor-pointer ${
              feedFilter === 'approfondimenti'
                ? 'bg-[#007AFF] dark:bg-[#0A84FF] text-white shadow-sm'
                : 'text-[#6E6E73] dark:text-[#8E8E93] hover:text-[#1D1D1F] dark:hover:text-[#F5F5F7]'
            }`}
          >
            Approfondimenti
          </button>
        </div>
      </section>

      {/* Scrollable Horizontal #Tag Pills */}
      <div
        role="tablist"
        aria-label="Sezioni e temi"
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

        {allTags.map((tag) => {
          const isActive = activeTag.toLowerCase() === tag.toLowerCase();
          return (
            <button
              key={tag}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => onSelectTag(tag)}
              className={`min-h-[38px] px-4 rounded-full text-xs sm:text-sm font-medium transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                isActive
                  ? 'bg-[#007AFF] dark:bg-[#0A84FF] text-white shadow-sm'
                  : 'liquid-glass text-[#1D1D1F] dark:text-[#F5F5F7] hover:opacity-85'
              }`}
            >
              #{tag}
            </button>
          );
        })}
      </div>

      {/* Empty State */}
      {filteredArticles.length === 0 ? (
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
          {heroArticle && (
            <article className="group rounded-3xl liquid-glass overflow-hidden transition-transform duration-200">
              <div className="grid grid-cols-1 lg:grid-cols-12 items-stretch">
                {/* Large Rounded Cover Photography */}
                <div className="lg:col-span-7 p-3 sm:p-4 flex flex-col">
                  <button
                    type="button"
                    onClick={() => onOpenArticle(heroArticle.id)}
                    className="relative block w-full flex-1 rounded-2xl overflow-hidden cursor-pointer text-left"
                  >
                    <SwissImage
                      src={heroArticle.coverImage}
                      alt={heroArticle.title}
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
                        {heroArticle.format === 'flash' ? (
                          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#FF3B30]/12 dark:bg-[#FF453A]/20 text-[#FF3B30] dark:text-[#FF453A] text-xs font-semibold">
                            <Radio className="w-3.5 h-3.5" />
                            <span>{heroArticle.isLive ? 'In Diretta' : 'Notizia'}</span>
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#007AFF]/12 dark:bg-[#0A84FF]/20 text-[#007AFF] dark:text-[#0A84FF] text-xs font-semibold">
                            <span>Approfondimento</span>
                          </span>
                        )}

                        <span className="text-xs font-medium text-[#6E6E73] dark:text-[#8E8E93] inline-flex items-center gap-1 tabular-nums-clean">
                          <Clock className="w-3.5 h-3.5" />
                          {heroArticle.format === 'deep-dive' && heroArticle.readMinutes
                            ? `${heroArticle.readMinutes} min di lettura`
                            : formatRelativeTime(heroArticle.publishedAt)}
                        </span>
                      </div>

                      <button
                        type="button"
                        onClick={() => onToggleSaved(heroArticle.id)}
                        aria-label={
                          savedIds.includes(heroArticle.id)
                            ? `Rimuovi ${heroArticle.title} dai salvati`
                            : `Salva ${heroArticle.title}`
                        }
                        className={`min-w-[40px] min-h-[40px] rounded-full flex items-center justify-center transition-colors cursor-pointer shrink-0 ${
                          savedIds.includes(heroArticle.id)
                            ? 'bg-[#007AFF] dark:bg-[#0A84FF] text-white'
                            : 'bg-black/5 dark:bg-white/10 text-[#6E6E73] dark:text-[#8E8E93] hover:text-[#1D1D1F] dark:hover:text-[#F5F5F7]'
                        }`}
                      >
                        <Bookmark
                          className="w-4 h-4"
                          fill={savedIds.includes(heroArticle.id) ? 'currentColor' : 'none'}
                        />
                      </button>
                    </div>

                    {/* Bold Tight Editorial Headline */}
                    <button
                      type="button"
                      onClick={() => onOpenArticle(heroArticle.id)}
                      className="block text-left cursor-pointer"
                    >
                      <h2 className="text-2xl sm:text-[28px] font-bold tracking-tight text-[#1D1D1F] dark:text-[#F5F5F7] leading-[1.16] text-balance group-hover:text-[#007AFF] dark:group-hover:text-[#0A84FF] transition-colors">
                        {heroArticle.title}
                      </h2>
                    </button>

                    <p className="text-sm sm:text-[15px] leading-relaxed text-[#6E6E73] dark:text-[#A1A1A6] line-clamp-3">
                      {heroArticle.summary}
                    </p>

                    {/* Clickable #Tags */}
                    <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                      {heroArticle.tags.map((tag) => (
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

                  {/* Author Chip & Consiglia Upvote */}
                  <div className="pt-3.5 border-t border-black/5 dark:border-white/10 flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span className="w-8 h-8 rounded-full bg-[#1D1D1F] dark:bg-[#F5F5F7] text-white dark:text-[#000000] text-xs font-bold flex items-center justify-center shrink-0">
                        {getInitials(heroArticle.authorName)}
                      </span>
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-[#1D1D1F] dark:text-[#F5F5F7] inline-flex items-center gap-1 truncate max-w-full">
                          <span className="truncate">{heroArticle.authorName}</span>
                          {heroArticle.authorVerified && (
                            <BadgeCheck className="w-3.5 h-3.5 text-[#007AFF] dark:text-[#0A84FF] shrink-0" />
                          )}
                        </p>
                        <p className="text-[11px] text-[#6E6E73] dark:text-[#8E8E93] truncate">
                          {heroArticle.authorRole} · {formatRelativeTime(heroArticle.publishedAt)}
                        </p>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => onToggleUseful(heroArticle.id)}
                      aria-pressed={upvotedIds.includes(heroArticle.id)}
                      className={`min-h-[38px] px-3.5 rounded-full text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer tabular-nums-clean whitespace-nowrap shrink-0 ${
                        upvotedIds.includes(heroArticle.id)
                          ? 'bg-[#007AFF] dark:bg-[#0A84FF] text-white'
                          : 'bg-black/5 dark:bg-white/10 text-[#1D1D1F] dark:text-[#F5F5F7] hover:bg-black/10 dark:hover:bg-white/15'
                      }`}
                    >
                      <Heart
                        className="w-3.5 h-3.5"
                        fill={upvotedIds.includes(heroArticle.id) ? 'currentColor' : 'none'}
                      />
                      <span>Consiglia · {heroArticle.upvotes}</span>
                    </button>
                  </div>
                </div>
              </div>
            </article>
          )}

          {/* Chronological & Tag-Indexed Editorial Stream */}
          {streamArticles.length > 0 && (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {streamArticles.map((article) => {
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

                      {/* Tags */}
                      <div className="px-1 flex flex-wrap gap-1.5">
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

                    {/* Footer: Author + Consiglia */}
                    <div className="px-1 pt-3 border-t border-black/5 dark:border-white/10 flex items-center justify-between gap-2">
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-[#1D1D1F] dark:text-[#F5F5F7] inline-flex items-center gap-1 truncate max-w-full">
                          <span className="truncate">{article.authorName}</span>
                          {article.authorVerified && (
                            <BadgeCheck className="w-3.5 h-3.5 text-[#007AFF] dark:text-[#0A84FF] shrink-0" />
                          )}
                        </p>
                        <p className="text-[11px] text-[#6E6E73] dark:text-[#8E8E93] truncate">
                          {article.authorHandle}
                        </p>
                      </div>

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
