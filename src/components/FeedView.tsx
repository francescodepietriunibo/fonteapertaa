import React, { useMemo } from 'react';
import { motion } from 'motion/react';
import {
  Bell,
  BellRing,
  Bookmark,
  Clock,
  Heart,
  MapPin,
  PenSquare,
  SlidersHorizontal,
  Sparkles,
} from 'lucide-react';
import {
  Article,
  FeedSort,
  LOCAL_TAGS,
  ReaderPreferences,
} from '../types';
import {
  formatRelativeTime,
  getInitials,
} from '../utils/dateUtils';
import { stripHashPrefix } from '../utils/tagUtils';
import { RoleBadge } from './RoleBadge';
import { SwissImage } from './SwissImage';
import { PWAInstallCard } from './PWAInstallButton';
import { EconomiaMarketStrip } from './MarketWidgets';

interface FeedViewProps {
  articles: Article[];
  articlesLoading?: boolean;
  feedSort: FeedSort;
  onSelectSort: (sort: FeedSort) => void;
  activeTag: string;
  onSelectTag: (tag: string) => void;
  preferences: ReaderPreferences;
  onOpenPreferences: () => void;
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

function buildUnifiedCardTags(
  article: Article,
  maxTotal: number
): { label: string; isLocal: boolean }[] {
  const result: { label: string; isLocal: boolean }[] = [];
  const seen = new Set<string>();

  const pushTag = (label: string, isLocal: boolean) => {
    const clean = stripHashPrefix(label);
    if (!clean) return;
    const key = clean.toLowerCase();
    if (seen.has(key) || result.length >= maxTotal) return;
    seen.add(key);
    result.push({ label: clean, isLocal });
  };

  // Specific cities/regions first (skip generic "Italia" unless no other tags exist)
  article.localTags
    .filter((loc) => loc.toLowerCase() !== 'italia')
    .slice(0, 1)
    .forEach((loc) => pushTag(loc, true));

  article.tags.forEach((tag) => pushTag(tag, false));

  if (result.length === 0) {
    article.localTags.forEach((loc) => pushTag(loc, true));
  }

  return result;
}

export const FeedView: React.FC<FeedViewProps> = ({
  articles,
  articlesLoading = false,
  feedSort,
  onSelectSort,
  activeTag,
  onSelectTag,
  preferences,
  onOpenPreferences,
  onToggleLocationAlert,
  onOpenAuthor,
  onOpenArticle,
  upvotedIds,
  savedIds,
  onToggleUseful,
  onToggleSaved,
  onRequestWrite,
}) => {
  const activeTerritory = useMemo(() => {
    if (activeTag === 'TUTTI') return null;
    const lower = activeTag.toLowerCase();
    const isKnownLocal =
      LOCAL_TAGS.some((l) => l.toLowerCase() === lower) ||
      preferences.homeLocation?.toLowerCase() === lower ||
      preferences.followedLocations.some((l) => l.toLowerCase() === lower) ||
      articles.some((a) => a.localTags.some((l) => l.toLowerCase() === lower));
    return isKnownLocal ? activeTag : null;
  }, [activeTag, articles, preferences.followedLocations, preferences.homeLocation]);

  // Dynamic filter pills synced directly to user's Supabase locations & followed topics
  const sectionPills = useMemo(() => {
    const pills: { label: string; isLocal: boolean }[] = [];
    const seen = new Set<string>();

    const pushPill = (label: string, isLocal: boolean) => {
      const clean = stripHashPrefix(label);
      if (!clean) return;
      const key = clean.toLowerCase();
      if (seen.has(key)) return;
      seen.add(key);
      pills.push({ label: clean, isLocal });
    };

    const specificLocations: string[] = [];
    const cleanHome = stripHashPrefix(preferences.homeLocation);
    if (cleanHome && cleanHome.toLowerCase() !== 'italia') {
      specificLocations.push(cleanHome);
    }
    preferences.followedLocations.forEach((loc) => {
      const clean = stripHashPrefix(loc);
      if (!clean || clean.toLowerCase() === 'italia') return;
      if (!specificLocations.some((s) => s.toLowerCase() === clean.toLowerCase())) {
        specificLocations.push(clean);
      }
    });

    const isItaliaFollowed = preferences.followedLocations.some(
      (loc) => stripHashPrefix(loc).toLowerCase() === 'italia'
    );

    if (specificLocations.length > 0) {
      specificLocations.forEach((loc) => pushPill(loc, true));
      if (isItaliaFollowed) {
        pushPill('Italia', true);
      }
    } else {
      pushPill('Italia', true);
    }

    const topicList =
      preferences.followedTopics.length > 0
        ? preferences.followedTopics
        : [...STREAMLINED_SECTIONS];
    topicList.forEach((topic) => pushPill(topic, false));

    // If the user navigated here via a specific tag not in the pill row, keep it visible
    if (
      activeTag !== 'TUTTI' &&
      !pills.some((p) => p.label.toLowerCase() === activeTag.toLowerCase())
    ) {
      pills.unshift({ label: activeTag, isLocal: Boolean(activeTerritory) });
    }
    return pills;
  }, [
    preferences.homeLocation,
    preferences.followedLocations,
    preferences.followedTopics,
    activeTag,
    activeTerritory,
  ]);

  const publishedArticles = useMemo(
    () => articles.filter((article) => article.status === 'published'),
    [articles]
  );

  const rankedArticles = useMemo<RankedArticle[]>(() => {
    const filtered = publishedArticles.filter((article) => {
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
        reasonBadge = `Per te · ${stripHashPrefix(preferences.homeLocation)}`;
      } else if (matchedFollowedCity) {
        score += 45;
        reasonBadge = `Per te · ${stripHashPrefix(matchedFollowedCity)}`;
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
          reasonBadge = `Per te · ${stripHashPrefix(matchedTopics[0])}`;
        }
      }

      return { article, score, reasonBadge };
    });

    return scored.sort(
      (a, b) => b.score - a.score || b.article.publishedAt - a.article.publishedAt
    );
  }, [publishedArticles, activeTag, feedSort, preferences]);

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
        <Clock className="w-3.5 h-3.5 shrink-0" strokeWidth={1.85} />
        <span>{article.readMinutes ?? 5} min di lettura</span>
      </span>
    );
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 pt-3.5 sm:pt-5 pb-24 sm:pb-28 space-y-4">
      <h1 className="sr-only">Prima Pagina — Fonte Aperta</h1>

      {/* Consolidated Above-the-Fold Control Row: [Per Te | Ultime] Sliding Liquid Glass Pill + [Preferenze] */}
      <div className="flex items-center justify-between gap-3">
        <div
          role="tablist"
          aria-label="Ordinamento Prima Pagina"
          className="relative inline-grid grid-cols-2 p-1 rounded-full liquid-glass-control"
        >
          <button
            type="button"
            role="tab"
            aria-selected={feedSort === 'per-te'}
            onClick={() => onSelectSort('per-te')}
            className={`relative z-10 min-h-[44px] px-4 sm:px-5 rounded-full text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-1.5 transition-colors duration-200 active:scale-[0.97] cursor-pointer whitespace-nowrap ${
              feedSort === 'per-te'
                ? 'text-white dark:text-[#111111]'
                : 'text-[#666666] dark:text-[#A1A1A6] hover:text-[#111111] dark:hover:text-[#F5F5F5]'
            }`}
          >
            {feedSort === 'per-te' && (
              <motion.span
                layoutId="feed-sort-pill"
                transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                className="absolute inset-0 -z-10 rounded-full bg-[#111111] dark:bg-[#F5F5F5] shadow-[0_2px_10px_rgba(0,0,0,0.16)]"
              />
            )}
            <Sparkles
              className="w-4 h-4 shrink-0"
              strokeWidth={1.85}
              fill={feedSort === 'per-te' ? 'currentColor' : 'none'}
            />
            <span>Per Te</span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={feedSort === 'recenti'}
            onClick={() => onSelectSort('recenti')}
            className={`relative z-10 min-h-[44px] px-4 sm:px-5 rounded-full text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-1.5 transition-colors duration-200 active:scale-[0.97] cursor-pointer whitespace-nowrap ${
              feedSort === 'recenti'
                ? 'text-white dark:text-[#111111]'
                : 'text-[#666666] dark:text-[#A1A1A6] hover:text-[#111111] dark:hover:text-[#F5F5F5]'
            }`}
          >
            {feedSort === 'recenti' && (
              <motion.span
                layoutId="feed-sort-pill"
                transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                className="absolute inset-0 -z-10 rounded-full bg-[#111111] dark:bg-[#F5F5F5] shadow-[0_2px_10px_rgba(0,0,0,0.16)]"
              />
            )}
            <span>Ultime</span>
          </button>
        </div>

        <button
          type="button"
          onClick={onOpenPreferences}
          className="min-h-[44px] pl-2.5 pr-4 rounded-full liquid-glass-control text-xs sm:text-sm font-semibold text-[#111111] dark:text-[#F5F5F5] inline-flex items-center gap-2 hover:opacity-90 active:scale-[0.97] ios-spring-nav transition-all duration-150 cursor-pointer whitespace-nowrap shrink-0"
        >
          <span className="w-7 h-7 rounded-full bg-black/[0.06] dark:bg-white/[0.1] flex items-center justify-center shrink-0">
            <SlidersHorizontal
              className="w-[15px] h-[15px] text-[#111111] dark:text-[#BEF264]"
              strokeWidth={1.85}
            />
          </span>
          <span>Preferenze</span>
        </button>
      </div>

      {/* Specular Liquid Glass Section Pills (44pt touch ergonomics + smooth right-edge fade) */}
      <div className="relative -mx-4 sm:mx-0">
        <div
          role="tablist"
          aria-label="Sezioni editoriali"
          className="flex items-center gap-2 overflow-x-auto no-scrollbar pl-4 pr-8 sm:pl-0 sm:pr-8 py-0.5 [mask-image:linear-gradient(to_right,black_0%,black_calc(100%-28px),transparent_100%)] [-webkit-mask-image:linear-gradient(to_right,black_0%,black_calc(100%-28px),transparent_100%)]"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeTag === 'TUTTI'}
            onClick={() => onSelectTag('TUTTI')}
            className={`relative min-h-[44px] px-4 rounded-full text-xs sm:text-sm font-semibold transition-colors active:scale-[0.97] duration-150 whitespace-nowrap shrink-0 cursor-pointer ${
              activeTag === 'TUTTI'
                ? 'text-[#111111]'
                : 'liquid-glass-control text-[#111111]/85 dark:text-[#F5F5F5]/85 hover:text-[#111111] dark:hover:text-[#F5F5F5]'
            }`}
          >
            {activeTag === 'TUTTI' && (
              <motion.span
                layoutId="feed-active-tab-pill"
                transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                className="absolute inset-0 rounded-full bg-[#BEF264] shadow-[inset_0_1px_0_0_rgba(255,255,255,0.65),0_4px_14px_rgba(190,242,100,0.28)]"
              />
            )}
            <span className="relative z-10">Tutte</span>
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
                className={`relative min-h-[44px] px-4 rounded-full text-xs sm:text-sm font-semibold transition-colors active:scale-[0.97] duration-150 whitespace-nowrap shrink-0 inline-flex items-center gap-1.5 cursor-pointer ${
                  isActive
                    ? 'text-[#111111]'
                    : 'liquid-glass-control text-[#111111]/85 dark:text-[#F5F5F5]/85 hover:text-[#111111] dark:hover:text-[#F5F5F5]'
                }`}
              >
                {isActive && (
                  <motion.span
                    layoutId="feed-active-tab-pill"
                    transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                    className="absolute inset-0 rounded-full bg-[#BEF264] shadow-[inset_0_1px_0_0_rgba(255,255,255,0.65),0_4px_14px_rgba(190,242,100,0.28)]"
                  />
                )}
                {isLocal && (
                  <MapPin
                    className={`relative z-10 w-3.5 h-3.5 shrink-0 ${
                      isActive ? 'text-[#111111]' : 'text-[#666666] dark:text-[#9A9A9A]'
                    }`}
                    strokeWidth={1.85}
                  />
                )}
                <span className="relative z-10">{label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Live Market Ticker Strip revealed when Economia is selected */}
      {activeTag.toLowerCase() === 'economia' && <EconomiaMarketStrip />}

      {/* Territory Email Alert Strip when a City/Region Tag is Selected */}
      {activeTerritory && (
        <div className="rounded-2xl liquid-glass px-4 py-2.5 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2 min-w-0 text-xs">
            <MapPin className="w-3.5 h-3.5 text-[#84CC16] dark:text-[#BEF264] shrink-0" strokeWidth={2.25} />
            <span className="font-semibold text-[#111111] dark:text-[#F5F5F5] truncate">
              Cronaca {stripHashPrefix(activeTerritory)}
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

      {/* Loading & Empty States */}
      {articlesLoading && publishedArticles.length === 0 ? (
        <div className="space-y-4" aria-busy="true" aria-label="Caricamento articoli">
          <div className="rounded-3xl liquid-glass p-5 sm:p-6 animate-pulse space-y-4">
            <div className="h-48 sm:h-60 rounded-2xl bg-black/[0.06] dark:bg-white/[0.07]" />
            <div className="h-6 w-3/4 rounded-lg bg-black/[0.06] dark:bg-white/[0.07]" />
            <div className="h-4 w-1/2 rounded-lg bg-black/[0.05] dark:bg-white/[0.05]" />
          </div>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-3.5">
            {[0, 1].map((idx) => (
              <div
                key={idx}
                className="rounded-2xl liquid-glass p-4 animate-pulse flex items-center justify-between gap-4"
              >
                <div className="flex-1 space-y-2.5">
                  <div className="h-3 w-24 rounded bg-black/[0.05] dark:bg-white/[0.06]" />
                  <div className="h-5 w-full rounded bg-black/[0.06] dark:bg-white/[0.07]" />
                  <div className="h-5 w-2/3 rounded bg-black/[0.06] dark:bg-white/[0.07]" />
                </div>
                <div className="w-[88px] h-[88px] rounded-2xl bg-black/[0.06] dark:bg-white/[0.07] shrink-0" />
              </div>
            ))}
          </div>
        </div>
      ) : publishedArticles.length === 0 ? (
        <div className="rounded-3xl liquid-glass p-8 sm:p-14 text-center space-y-4">
          <div className="mx-auto w-12 h-12 rounded-2xl bg-[#BEF264] text-[#111111] flex items-center justify-center shadow-sm">
            <PenSquare className="w-5 h-5" strokeWidth={2.25} />
          </div>
          <div className="space-y-1.5">
            <h2 className="text-xl sm:text-2xl font-bold tracking-[-0.02em] text-[#111111] dark:text-[#F5F5F5]">
              Nessun articolo pubblicato ancora
            </h2>
            <p className="text-sm text-[#666666] dark:text-[#9A9A9A] max-w-md mx-auto leading-relaxed">
              La Prima Pagina è pronta. Scrivi il primo articolo con fonti verificate per inaugurare l’edizione.
            </p>
          </div>
          <div className="pt-2">
            <button
              type="button"
              onClick={onRequestWrite}
              className="min-h-[46px] px-6 rounded-full bg-[#BEF264] text-[#111111] text-sm font-semibold shadow-sm inline-flex items-center gap-2 hover:opacity-95 active:scale-[0.98] transition-all duration-150 cursor-pointer"
            >
              <PenSquare className="w-4 h-4" strokeWidth={2.25} />
              <span>Scrivi il primo articolo</span>
            </button>
          </div>
        </div>
      ) : rankedArticles.length === 0 ? (
        <div className="rounded-3xl liquid-glass p-8 sm:p-12 text-center space-y-4">
          <h2 className="text-xl font-bold text-[#111111] dark:text-[#F5F5F5]">
            Nessun articolo in questa sezione
          </h2>
          <p className="text-sm text-[#666666] dark:text-[#9A9A9A] max-w-md mx-auto">
            Prova a rimuovere il filtro attivo oppure pubblica tu il primo aggiornamento su {stripHashPrefix(activeTag)}.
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
            <motion.article
              key={`hero-${heroItem.article.id}`}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              whileHover={{ y: -2 }}
              whileTap={{ scale: 0.992 }}
              transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
              className="group rounded-3xl liquid-glass overflow-hidden"
            >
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
                    {/* Top Metadata Kicker Line: strictly live/breaking status + timestamp or reading time */}
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center flex-wrap gap-2">
                        {renderStoryMetaBadge(heroItem.article)}

                        <span className="text-xs text-[#666666] dark:text-[#9A9A9A] tabular-nums-clean">
                          · {formatRelativeTime(heroItem.article.publishedAt)}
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
                        className={`w-[44px] h-[44px] rounded-xl flex items-center justify-center transition-all active:scale-[0.97] ios-spring-nav duration-150 cursor-pointer shrink-0 ${
                          savedIds.includes(heroItem.article.id)
                            ? 'bg-[#BEF264] text-[#111111] shadow-sm'
                            : 'bg-black/[0.04] dark:bg-white/[0.06] text-[#666666] dark:text-[#9A9A9A] hover:text-[#111111] dark:hover:text-[#F5F5F5]'
                        }`}
                      >
                        <Bookmark
                          className="w-[18px] h-[18px]"
                          strokeWidth={1.85}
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

                    {/* Single Unified Tag Row Directly Underneath Headline */}
                    <div className="flex flex-wrap items-center gap-1.5">
                      {buildUnifiedCardTags(heroItem.article, 4).map(({ label, isLocal }) => (
                        <button
                          key={`hero-tag-${label}`}
                          type="button"
                          onClick={() => onSelectTag(label)}
                          className="px-2.5 py-0.5 rounded-full bg-black/5 dark:bg-white/8 text-xs font-medium text-[#111111] dark:text-[#F5F5F5] hover:bg-[#BEF264] hover:text-[#111111] inline-flex items-center gap-1 active:scale-[0.98] transition-all duration-150 cursor-pointer"
                        >
                          {isLocal && <MapPin className="w-3 h-3 opacity-70" strokeWidth={2.25} />}
                          <span>{label}</span>
                        </button>
                      ))}
                    </div>

                    <p className="text-sm sm:text-[15px] leading-relaxed text-[#666666] dark:text-[#A1A1A6] line-clamp-3">
                      {heroItem.article.summary}
                    </p>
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
                          {heroItem.article.authorAvatarUrl ? (
                            <img
                              src={heroItem.article.authorAvatarUrl}
                              alt={heroItem.article.authorName}
                              className="w-8 h-8 rounded-[10px] object-cover ring-2 ring-white dark:ring-[#151515]"
                            />
                          ) : (
                            <span className="w-8 h-8 rounded-[10px] bg-[#111111] dark:bg-[#F5F5F5] text-white dark:text-[#111111] text-xs font-bold flex items-center justify-center ring-2 ring-white dark:ring-[#151515]">
                              {getInitials(heroItem.article.authorName)}
                            </span>
                          )}
                          {heroItem.article.coAuthor && (
                            <span className="w-8 h-8 rounded-[10px] bg-[#BEF264] text-[#111111] text-xs font-bold flex items-center justify-center ring-2 ring-white dark:ring-[#151515]">
                              {getInitials(heroItem.article.coAuthor.name)}
                            </span>
                          )}
                        </div>
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5 max-w-full">
                            <p className="text-xs font-semibold text-[#111111] dark:text-[#F5F5F5] group-hover/author:underline decoration-[#84CC16] underline-offset-2 transition-colors truncate">
                              {heroItem.article.authorName}
                              {heroItem.article.coAuthor
                                ? ` & ${heroItem.article.coAuthor.name}`
                                : ''}
                            </p>
                            <RoleBadge role={heroItem.article.authorAccountRole} size="xs" />
                          </div>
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
                      className={`min-h-[44px] min-w-[44px] px-3.5 rounded-xl text-xs font-semibold inline-flex items-center justify-center gap-1.5 active:scale-[0.97] ios-spring-nav transition-all duration-150 cursor-pointer tabular-nums-clean whitespace-nowrap shrink-0 ${
                        upvotedIds.includes(heroItem.article.id)
                          ? 'bg-[#BEF264] text-[#111111] shadow-sm'
                          : 'bg-black/[0.04] dark:bg-white/[0.06] text-[#111111] dark:text-[#F5F5F5] hover:bg-black/[0.08] dark:hover:bg-white/[0.11]'
                      }`}
                    >
                      <Heart
                        className="w-4 h-4"
                        strokeWidth={1.85}
                        fill={upvotedIds.includes(heroItem.article.id) ? 'currentColor' : 'none'}
                      />
                      <span>{heroItem.article.upvotes}</span>
                    </button>
                  </div>
                </div>
              </div>
            </motion.article>
          )}

          {/* Subsequent Stories: Sleek Apple News Compact Horizontal Row Layout */}
          {streamItems.length > 0 && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-3.5">
              {streamItems.map(({ article }, idx) => {
                const isUpvoted = upvotedIds.includes(article.id);
                const isSaved = savedIds.includes(article.id);
                const unifiedTags = buildUnifiedCardTags(article, 3);

                return (
                  <motion.article
                    key={article.id}
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    whileHover={{ y: -2 }}
                    whileTap={{ scale: 0.99 }}
                    transition={{
                      duration: 0.24,
                      delay: Math.min(idx * 0.035, 0.2),
                      ease: [0.22, 1, 0.36, 1],
                    }}
                    className="group rounded-2xl liquid-glass p-4 flex flex-col justify-between gap-3"
                  >
                    {/* Top Horizontal Row: Text Left, Crisp 88x88 Square Thumbnail Right */}
                    <div className="flex items-start justify-between gap-3.5">
                      <div className="min-w-0 flex-1 space-y-1.5">
                        {/* Top Metadata Kicker Line: strictly status + timestamp / reading time */}
                        <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                          {renderStoryMetaBadge(article)}
                          <span className="text-[11px] text-[#666666] dark:text-[#9A9A9A] tabular-nums-clean">
                            · {formatRelativeTime(article.publishedAt)}
                          </span>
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

                        {/* Single Unified Tag Row Below Headline (each tag once) */}
                        <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                          {unifiedTags.map(({ label, isLocal }) => (
                            <button
                              key={`stream-tag-${label}`}
                              type="button"
                              onClick={() => onSelectTag(label)}
                              className={`px-2 py-0.5 rounded-full bg-black/5 dark:bg-white/8 text-[11px] font-medium hover:bg-[#BEF264] hover:text-[#111111] inline-flex items-center gap-0.5 active:scale-[0.98] transition-all duration-150 cursor-pointer ${
                                isLocal
                                  ? 'text-[#111111] dark:text-[#F5F5F5]'
                                  : 'text-[#666666] dark:text-[#A1A1A6]'
                              }`}
                            >
                              {isLocal && (
                                <MapPin className="w-2.5 h-2.5 opacity-70" strokeWidth={2.25} />
                              )}
                              <span>{label}</span>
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
                          {article.authorAvatarUrl ? (
                            <img
                              src={article.authorAvatarUrl}
                              alt={article.authorName}
                              className="w-6 h-6 rounded-[8px] object-cover ring-1 ring-white dark:ring-[#151515]"
                            />
                          ) : (
                            <span className="w-6 h-6 rounded-[8px] bg-[#111111] dark:bg-[#F5F5F5] text-white dark:text-[#111111] text-[10px] font-bold flex items-center justify-center ring-1 ring-white dark:ring-[#151515]">
                              {getInitials(article.authorName)}
                            </span>
                          )}
                          {article.coAuthor && (
                            <span className="w-6 h-6 rounded-[8px] bg-[#BEF264] text-[#111111] text-[10px] font-bold flex items-center justify-center ring-1 ring-white dark:ring-[#151515]">
                              {getInitials(article.coAuthor.name)}
                            </span>
                          )}
                        </div>
                        <div className="flex items-center gap-1.5 min-w-0">
                          <span className="text-xs font-semibold text-[#111111] dark:text-[#F5F5F5] group-hover/author:underline decoration-[#84CC16] underline-offset-2 transition-colors truncate">
                            {article.authorName}
                            {article.coAuthor ? ` & ${article.coAuthor.name}` : ''}
                          </span>
                          <RoleBadge role={article.authorAccountRole} size="xs" />
                        </div>
                      </button>

                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => onToggleUseful(article.id)}
                          aria-pressed={isUpvoted}
                          className={`min-h-[40px] px-3 rounded-xl text-xs font-semibold inline-flex items-center justify-center gap-1.5 active:scale-[0.97] ios-spring-nav transition-all duration-150 cursor-pointer tabular-nums-clean ${
                            isUpvoted
                              ? 'bg-[#BEF264] text-[#111111]'
                              : 'bg-black/[0.04] dark:bg-white/[0.06] text-[#666666] dark:text-[#A1A1A6] hover:text-[#111111] dark:hover:text-[#F5F5F5]'
                          }`}
                        >
                          <Heart
                            className="w-[15px] h-[15px]"
                            strokeWidth={1.85}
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
                          className={`w-[40px] h-[40px] rounded-xl flex items-center justify-center active:scale-[0.97] ios-spring-nav transition-all duration-150 cursor-pointer ${
                            isSaved
                              ? 'bg-[#BEF264] text-[#111111]'
                              : 'bg-black/[0.04] dark:bg-white/[0.06] text-[#666666] dark:text-[#A1A1A6] hover:text-[#111111] dark:hover:text-[#F5F5F5]'
                          }`}
                        >
                          <Bookmark
                            className="w-[15px] h-[15px]"
                            strokeWidth={1.85}
                            fill={isSaved ? 'currentColor' : 'none'}
                          />
                        </button>
                      </div>
                    </div>
                  </motion.article>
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
