import React, { useMemo } from 'react';
import { AnimatePresence, LayoutGroup, motion, useReducedMotion } from 'motion/react';
import {
  ArrowRight,
  Bell,
  BellRing,
  MapPin,
  PenSquare,
  ShieldAlert,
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
  LIVE_TAG,
  isArticleLive,
  isLiveTagLabel,
  stripHashPrefix,
} from '../utils/tagUtils';
import { Button, getButtonVariantClasses } from './Button';
import { PWAInstallCard } from './PWAInstallButton';
import { EconomiaMarketStrip } from './MarketWidgets';
import {
  FEED_EASE_SILK,
  HeroArticleCard,
  StreamArticleCard,
} from './FeedCardMotion';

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
  pendingModerationCount?: number;
  onOpenModerationQueue?: () => void;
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

  // Keep "In diretta" tag visible first on live stories so it is never truncated
  if (isArticleLive(article)) {
    pushTag(LIVE_TAG, false);
  }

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
  pendingModerationCount = 0,
  onOpenModerationQueue,
}) => {
  const prefersReduced = Boolean(useReducedMotion());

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

  const filteredPublishedArticles = useMemo(() => {
    return publishedArticles.filter((article) => {
      if (activeTag !== 'TUTTI') {
        const needle = activeTag.toLowerCase();
        if (isLiveTagLabel(activeTag) && isArticleLive(article)) return true;
        const matchesTopic = article.tags.some((t) => t.toLowerCase() === needle);
        const matchesLocal = article.localTags.some((t) => t.toLowerCase() === needle);
        if (!matchesTopic && !matchesLocal) return false;
      }
      return true;
    });
  }, [publishedArticles, activeTag]);

  // Dynamic Hero Card: ONLY the most recent published live article matching active filters
  const heroArticle = useMemo<Article | null>(() => {
    const liveCandidates = filteredPublishedArticles
      .filter((article) => isArticleLive(article))
      .sort((a, b) => b.publishedAt - a.publishedAt);
    return liveCandidates[0] ?? null;
  }, [filteredPublishedArticles]);

  const streamItems = useMemo<RankedArticle[]>(() => {
    const remaining = heroArticle
      ? filteredPublishedArticles.filter((article) => article.id !== heroArticle.id)
      : filteredPublishedArticles;

    if (feedSort === 'recenti') {
      return [...remaining]
        .sort((a, b) => b.publishedAt - a.publishedAt)
        .map((article) => ({ article, score: 0, reasonBadge: null }));
    }

    const followedLocLower = new Set(preferences.followedLocations.map((l) => l.toLowerCase()));
    const homeLower = preferences.homeLocation?.toLowerCase() ?? null;
    const followedTopicsLower = new Set(preferences.followedTopics.map((t) => t.toLowerCase()));
    const followedAuthors = new Set(preferences.followedAuthorIds);
    const now = Date.now();

    const scored = remaining.map((article) => {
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

      // Subtle freshness boost so newly published stories surface naturally
      const ageHours = Math.max(0, (now - article.publishedAt) / 3_600_000);
      if (ageHours < 6) {
        score += 25;
      } else if (ageHours < 24) {
        score += 12;
      }

      return { article, score, reasonBadge };
    });

    return scored.sort(
      (a, b) => b.score - a.score || b.article.publishedAt - a.article.publishedAt
    );
  }, [filteredPublishedArticles, heroArticle, feedSort, preferences]);

  const feedContextKey = `${feedSort}::${activeTag.toLowerCase()}`;

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 pt-3.5 sm:pt-5 pb-24 sm:pb-28 space-y-4">
      <h1 className="sr-only">Prima Pagina — Fonte Aperta</h1>

      {/* Editor / Admin Moderation Alert Pill at Top of Feed */}
      <AnimatePresence initial={false}>
        {pendingModerationCount > 0 && onOpenModerationQueue && (
          <motion.div
            key="feed-moderation-alert-pill"
            initial={prefersReduced ? { opacity: 0 } : { opacity: 0, y: -8, scale: 0.985 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={prefersReduced ? { opacity: 0 } : { opacity: 0, y: -6, scale: 0.985 }}
            transition={{ duration: 0.24, ease: FEED_EASE_SILK }}
          >
            <button
              type="button"
              onClick={onOpenModerationQueue}
              className="w-full sm:w-auto inline-flex items-center justify-between sm:justify-start gap-2.5 px-4 py-2.5 rounded-full bg-black/[0.04] dark:bg-white/[0.05] backdrop-blur-md border border-[#c4f82a] shadow-[inset_0_1px_0_rgba(255,255,255,0.65)] dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.08)] hover:bg-[#c4f82a]/12 dark:hover:bg-[#c4f82a]/10 active:scale-[0.98] transition-all duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] cursor-pointer text-left"
            >
              <span className="inline-flex items-center gap-2 min-w-0">
                <ShieldAlert
                  className="w-4 h-4 text-[#4D7C0F] dark:text-[#c4f82a] shrink-0"
                  strokeWidth={2.2}
                />
                <span className="text-xs sm:text-sm font-semibold text-[#111111] dark:text-[#F5F5F5] tabular-nums-clean truncate">
                  {pendingModerationCount}{' '}
                  {pendingModerationCount === 1 ? 'articolo' : 'articoli'} in attesa di revisione ·{' '}
                  <span className="text-[#4D7C0F] dark:text-[#c4f82a]">Apri</span>
                </span>
              </span>
              <ArrowRight
                className="w-3.5 h-3.5 text-[#4D7C0F] dark:text-[#c4f82a] shrink-0"
                strokeWidth={2.3}
              />
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Consolidated Above-the-Fold Control Row: [Per Te | Ultime] Sliding Liquid Glass Pill + [Preferenze] */}
      <div className="flex items-center justify-between gap-3">
        <div
          role="tablist"
          aria-label="Ordinamento Prima Pagina"
          className="relative inline-grid grid-cols-2 p-1 rounded-full bg-black/[0.04] dark:bg-white/[0.05] backdrop-blur-md border border-black/10 dark:border-white/10 shadow-[inset_0_1px_0_rgba(255,255,255,0.65)] dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.08)]"
        >
          <button
            type="button"
            role="tab"
            aria-selected={feedSort === 'per-te'}
            onClick={() => onSelectSort('per-te')}
            className={`relative z-10 h-9 px-4 sm:px-5 rounded-full text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-1.5 active:scale-[0.96] transition-all duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] cursor-pointer whitespace-nowrap ${
              feedSort === 'per-te'
                ? 'text-white dark:text-[#09090b]'
                : 'text-[#666666] dark:text-zinc-400 hover:text-[#111111] dark:hover:text-zinc-100'
            }`}
          >
            {feedSort === 'per-te' && (
              <motion.span
                layoutId="feed-sort-pill"
                transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                className="absolute inset-0 -z-10 rounded-full bg-[#111111] dark:bg-zinc-100"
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
            className={`relative z-10 h-9 px-4 sm:px-5 rounded-full text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-1.5 active:scale-[0.96] transition-all duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] cursor-pointer whitespace-nowrap ${
              feedSort === 'recenti'
                ? 'text-white dark:text-[#09090b]'
                : 'text-[#666666] dark:text-zinc-400 hover:text-[#111111] dark:hover:text-zinc-100'
            }`}
          >
            {feedSort === 'recenti' && (
              <motion.span
                layoutId="feed-sort-pill"
                transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                className="absolute inset-0 -z-10 rounded-full bg-[#111111] dark:bg-zinc-100"
              />
            )}
            <span>Ultime</span>
          </button>
        </div>

        <Button
          variant="secondary"
          size="md"
          onClick={onOpenPreferences}
          className="pl-2.5 pr-4 shrink-0"
        >
          <span className="w-6 h-6 rounded-full bg-black/[0.06] dark:bg-white/[0.08] flex items-center justify-center shrink-0">
            <SlidersHorizontal
              className="w-[14px] h-[14px] text-[#111111] dark:text-[#c4f82a]"
              strokeWidth={1.9}
            />
          </span>
          <span>Preferenze</span>
        </Button>
      </div>

      {/* Unified Filter Pills: Primary #c4f82a (Active) / Liquid Glass Secondary (Inactive) */}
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
            className={`relative h-10 px-4 rounded-full text-xs sm:text-sm font-semibold active:scale-[0.96] transition-all duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] whitespace-nowrap shrink-0 cursor-pointer inline-flex items-center justify-center ${
              activeTag === 'TUTTI'
                ? 'text-[#09090b] border border-transparent'
                : getButtonVariantClasses('secondary')
            }`}
          >
            {activeTag === 'TUTTI' && (
              <motion.span
                layoutId="feed-active-tab-pill"
                transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                className="absolute inset-0 rounded-full bg-[#c4f82a]"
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
                className={`relative h-10 px-4 rounded-full text-xs sm:text-sm font-semibold active:scale-[0.96] transition-all duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] whitespace-nowrap shrink-0 inline-flex items-center justify-center gap-1.5 cursor-pointer ${
                  isActive
                    ? 'text-[#09090b] border border-transparent'
                    : getButtonVariantClasses('secondary')
                }`}
              >
                {isActive && (
                  <motion.span
                    layoutId="feed-active-tab-pill"
                    transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                    className="absolute inset-0 rounded-full bg-[#c4f82a]"
                  />
                )}
                {isLocal && (
                  <MapPin
                    className={`relative z-10 w-3.5 h-3.5 shrink-0 ${
                      isActive ? 'text-[#09090b]' : 'text-[#666666] dark:text-zinc-400'
                    }`}
                    strokeWidth={1.9}
                  />
                )}
                <span className="relative z-10">{label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Live Market Ticker Strip revealed when Economia is selected */}
      <AnimatePresence initial={false}>
        {activeTag.toLowerCase() === 'economia' && (
          <motion.div
            key="economia-market-strip"
            initial={prefersReduced ? { opacity: 0 } : { opacity: 0, y: -8, scale: 0.99 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={prefersReduced ? { opacity: 0 } : { opacity: 0, y: -6, scale: 0.99 }}
            transition={{ duration: 0.24, ease: FEED_EASE_SILK }}
          >
            <EconomiaMarketStrip />
          </motion.div>
        )}
      </AnimatePresence>

      {/* Territory Email Alert Strip when a City/Region Tag is Selected */}
      <AnimatePresence initial={false}>
        {activeTerritory && (
          <motion.div
            key={`territory-strip-${activeTerritory.toLowerCase()}`}
            initial={prefersReduced ? { opacity: 0 } : { opacity: 0, y: -8, scale: 0.99 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={prefersReduced ? { opacity: 0 } : { opacity: 0, y: -6, scale: 0.99 }}
            transition={{ duration: 0.24, ease: FEED_EASE_SILK }}
            className="rounded-2xl liquid-glass px-4 py-2.5 flex items-center justify-between gap-3"
          >
            <div className="flex items-center gap-2 min-w-0 text-xs">
              <MapPin className="w-3.5 h-3.5 text-[#4D7C0F] dark:text-[#c4f82a] shrink-0" strokeWidth={2.25} />
              <span className="font-semibold text-[#111111] dark:text-[#F5F5F5] truncate">
                Cronaca {stripHashPrefix(activeTerritory)}
              </span>
              <span className="hidden sm:inline text-[#666666] dark:text-[#9A9A9A] truncate">
                · Digest pulito quando escono nuovi articoli locali
              </span>
            </div>

            <Button
              variant={preferences.emailAlertLocations.includes(activeTerritory) ? 'primary' : 'secondary'}
              size="xs"
              onClick={() => onToggleLocationAlert(activeTerritory)}
              aria-pressed={preferences.emailAlertLocations.includes(activeTerritory)}
              className="shrink-0"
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
            </Button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Loading, Empty States & Animated Prima Pagina Cards */}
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
        <motion.div
          initial={prefersReduced ? { opacity: 0 } : { opacity: 0, y: 14, scale: 0.985 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 0.36, ease: FEED_EASE_SILK }}
          className="rounded-3xl liquid-glass p-8 sm:p-14 text-center space-y-4"
        >
          <div className="mx-auto w-12 h-12 rounded-full bg-[#c4f82a] text-[#09090b] flex items-center justify-center">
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
            <Button variant="primary" size="lg" onClick={onRequestWrite}>
              <PenSquare className="w-4 h-4" strokeWidth={2.25} />
              <span>Scrivi il primo articolo</span>
            </Button>
          </div>
        </motion.div>
      ) : (
        <LayoutGroup id="prima-pagina-feed">
          <AnimatePresence mode="wait">
            {filteredPublishedArticles.length === 0 ? (
              <motion.div
                key={`empty-${feedContextKey}`}
                initial={prefersReduced ? { opacity: 0 } : { opacity: 0, y: 12, scale: 0.985 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={prefersReduced ? { opacity: 0 } : { opacity: 0, y: -8, scale: 0.99 }}
                transition={{ duration: 0.24, ease: FEED_EASE_SILK }}
                className="rounded-3xl liquid-glass p-8 sm:p-12 text-center space-y-4"
              >
                <h2 className="text-xl font-bold text-[#111111] dark:text-[#F5F5F5]">
                  Nessun articolo in questa sezione
                </h2>
                <p className="text-sm text-[#666666] dark:text-[#9A9A9A] max-w-md mx-auto">
                  Prova a rimuovere il filtro attivo oppure pubblica tu il primo aggiornamento su {stripHashPrefix(activeTag)}.
                </p>
                <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
                  <Button variant="secondary" size="md" onClick={() => onSelectTag('TUTTI')}>
                    Mostra tutte
                  </Button>
                  <Button variant="primary" size="md" onClick={onRequestWrite}>
                    <PenSquare className="w-4 h-4" strokeWidth={2.25} />
                    <span>Scrivi un articolo</span>
                  </Button>
                </div>
              </motion.div>
            ) : (
              <motion.div
                key={`feed-${feedContextKey}`}
                initial={{ opacity: 1 }}
                animate={{ opacity: 1 }}
                exit={prefersReduced ? { opacity: 0 } : { opacity: 0, y: -6 }}
                transition={{ duration: 0.16, ease: FEED_EASE_SILK }}
                className="space-y-5"
              >
                {/* Dynamic Featured Live Hero Card (shown only when a live published article exists) */}
                {heroArticle && (
                  <HeroArticleCard
                    key={`hero-${heroArticle.id}`}
                    article={heroArticle}
                    tags={buildUnifiedCardTags(heroArticle, 4)}
                    isUpvoted={upvotedIds.includes(heroArticle.id)}
                    isSaved={savedIds.includes(heroArticle.id)}
                    onOpenArticle={onOpenArticle}
                    onOpenAuthor={onOpenAuthor}
                    onSelectTag={onSelectTag}
                    onToggleUseful={onToggleUseful}
                    onToggleSaved={onToggleSaved}
                  />
                )}

                {/* Subsequent Stories: Sleek Apple News Compact Horizontal Row Layout */}
                {streamItems.length > 0 && (
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-3.5">
                    {streamItems.map(({ article }, idx) => (
                      <StreamArticleCard
                        key={article.id}
                        article={article}
                        index={idx}
                        tags={buildUnifiedCardTags(article, 3)}
                        isUpvoted={upvotedIds.includes(article.id)}
                        isSaved={savedIds.includes(article.id)}
                        onOpenArticle={onOpenArticle}
                        onOpenAuthor={onOpenAuthor}
                        onSelectTag={onSelectTag}
                        onToggleUseful={onToggleUseful}
                        onToggleSaved={onToggleSaved}
                      />
                    ))}
                  </div>
                )}
              </motion.div>
            )}
          </AnimatePresence>
        </LayoutGroup>
      )}

      {/* Dismissible Apple Liquid Glass Install Card */}
      <div className="pt-2">
        <PWAInstallCard dismissible />
      </div>
    </div>
  );
};
