import React from 'react';
import {
  AnimatePresence,
  motion,
  useMotionTemplate,
  useMotionValue,
  useReducedMotion,
  useSpring,
} from 'motion/react';
import { Bookmark, Clock, Heart, MapPin } from 'lucide-react';
import { Article } from '../types';
import { formatRelativeTime, getInitials } from '../utils/dateUtils';
import { isArticleLive, isLiveTagLabel } from '../utils/tagUtils';
import { Button, IconButton } from './Button';
import { RoleBadge } from './RoleBadge';
import { SwissImage } from './SwissImage';

export const FEED_EASE_SILK = [0.16, 1, 0.3, 1] as const;

const HOVER_SPRING = {
  type: 'spring' as const,
  stiffness: 420,
  damping: 30,
  mass: 0.6,
};

const TAP_SPRING = {
  type: 'spring' as const,
  stiffness: 520,
  damping: 32,
};

export interface UnifiedCardTag {
  label: string;
  isLocal: boolean;
}

interface StoryMetaProps {
  article: Article;
}

const StoryMetaBadge: React.FC<StoryMetaProps> = ({ article }) => {
  const isLive = isArticleLive(article);
  const readTimeNode = (
    <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#666666] dark:text-[#9A9A9A] tabular-nums-clean">
      <Clock className="w-3.5 h-3.5 shrink-0" strokeWidth={1.85} />
      <span>{article.readMinutes ?? 5} min di lettura</span>
    </span>
  );

  if (isLive) {
    return (
      <>
        <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-red-500/15 border border-red-500/30 text-[11px] font-bold tracking-wide text-red-600 dark:text-red-400">
          <span className="relative flex h-2 w-2 shrink-0" aria-hidden="true">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75" />
            <span className="relative inline-flex rounded-full h-2 w-2 bg-red-500" />
          </span>
          <span>IN DIRETTA</span>
        </span>
        {readTimeNode}
      </>
    );
  }
  if (article.format === 'flash') {
    return (
      <>
        <span className="inline-flex items-center gap-1 text-[11px] font-bold tracking-wide text-[#EF4444]">
          <span>ULTIMA ORA</span>
        </span>
        {readTimeNode}
      </>
    );
  }
  return readTimeNode;
};

interface AnimatedLikeButtonProps {
  isUpvoted: boolean;
  upvotes: number;
  onToggle: () => void;
  compact?: boolean;
}

const AnimatedLikeButton: React.FC<AnimatedLikeButtonProps> = ({
  isUpvoted,
  upvotes,
  onToggle,
  compact = false,
}) => {
  const prefersReduced = useReducedMotion();

  return (
    <Button
      variant={isUpvoted ? 'primary' : 'secondary'}
      size="md"
      onClick={onToggle}
      aria-pressed={isUpvoted}
      className={`relative overflow-hidden ${compact ? 'px-3' : 'px-3.5'} text-xs tabular-nums-clean shrink-0`}
    >
      <span className="relative inline-flex items-center justify-center">
        {!prefersReduced && isUpvoted && (
          <motion.span
            key={`burst-${upvotes}`}
            aria-hidden="true"
            initial={{ scale: 0.6, opacity: 0.7 }}
            animate={{ scale: 1.9, opacity: 0 }}
            transition={{ duration: 0.42, ease: FEED_EASE_SILK }}
            className="pointer-events-none absolute inset-0 rounded-full border border-[#09090b]/40"
          />
        )}
        <motion.span
          key={isUpvoted ? 'liked' : 'unliked'}
          initial={prefersReduced ? false : { scale: isUpvoted ? 0.78 : 0.92 }}
          animate={
            prefersReduced
              ? { scale: 1 }
              : isUpvoted
                ? { scale: [0.78, 1.28, 0.94, 1] }
                : { scale: 1 }
          }
          transition={{ duration: 0.34, ease: FEED_EASE_SILK }}
          className="inline-flex items-center justify-center"
        >
          <Heart
            className={compact ? 'w-[15px] h-[15px]' : 'w-4 h-4'}
            strokeWidth={1.9}
            fill={isUpvoted ? 'currentColor' : 'none'}
          />
        </motion.span>
      </span>

      <span className="relative inline-flex items-center overflow-hidden min-w-[1ch] justify-center">
        <AnimatePresence mode="popLayout" initial={false}>
          <motion.span
            key={upvotes}
            initial={prefersReduced ? { opacity: 1 } : { opacity: 0, y: 7 }}
            animate={{ opacity: 1, y: 0 }}
            exit={prefersReduced ? { opacity: 0 } : { opacity: 0, y: -7 }}
            transition={{ duration: 0.18, ease: FEED_EASE_SILK }}
            className="inline-block"
          >
            {upvotes}
          </motion.span>
        </AnimatePresence>
      </span>
    </Button>
  );
};

interface AnimatedBookmarkButtonProps {
  isSaved: boolean;
  articleTitle: string;
  onToggle: () => void;
  compact?: boolean;
}

const AnimatedBookmarkButton: React.FC<AnimatedBookmarkButtonProps> = ({
  isSaved,
  articleTitle,
  onToggle,
  compact = false,
}) => {
  const prefersReduced = useReducedMotion();

  return (
    <IconButton
      variant={isSaved ? 'primary' : 'secondary'}
      size="md"
      onClick={onToggle}
      aria-label={
        isSaved
          ? `Rimuovi ${articleTitle} dai salvati`
          : `Salva ${articleTitle}`
      }
    >
      <motion.span
        key={isSaved ? 'saved' : 'unsaved'}
        initial={prefersReduced ? false : { scale: isSaved ? 0.8 : 0.94, y: 0 }}
        animate={
          prefersReduced
            ? { scale: 1, y: 0 }
            : isSaved
              ? { scale: [0.8, 1.22, 0.95, 1], y: [0, -2, 0] }
              : { scale: 1, y: 0 }
        }
        transition={{ duration: 0.32, ease: FEED_EASE_SILK }}
        className="inline-flex items-center justify-center"
      >
        <Bookmark
          className="w-[18px] h-[18px] shrink-0"
          strokeWidth={1.9}
          fill={isSaved ? 'currentColor' : 'none'}
        />
      </motion.span>
    </IconButton>
  );
};

function useCardSpotlight(disabled: boolean, radiusPx = 300) {
  const pointerX = useMotionValue(-radiusPx);
  const pointerY = useMotionValue(-radiusPx);

  const smoothX = useSpring(pointerX, { stiffness: 280, damping: 32, mass: 0.25 });
  const smoothY = useSpring(pointerY, { stiffness: 280, damping: 32, mass: 0.25 });

  const spotlightBackground = useMotionTemplate`radial-gradient(${radiusPx}px circle at ${smoothX}px ${smoothY}px, rgba(196, 248, 42, 0.085), transparent 72%)`;

  const handlePointerMove = (e: React.PointerEvent<HTMLElement>) => {
    if (disabled || e.pointerType === 'touch') return;
    const rect = e.currentTarget.getBoundingClientRect();
    pointerX.set(e.clientX - rect.left);
    pointerY.set(e.clientY - rect.top);
  };

  const handlePointerLeave = () => {
    pointerX.set(-radiusPx);
    pointerY.set(-radiusPx);
  };

  return {
    spotlightBackground,
    handlePointerMove,
    handlePointerLeave,
  };
}

export interface HeroArticleCardProps {
  article: Article;
  tags: UnifiedCardTag[];
  isUpvoted: boolean;
  isSaved: boolean;
  onOpenArticle: (articleId: string) => void;
  onOpenAuthor: (authorId: string) => void;
  onSelectTag: (tag: string) => void;
  onToggleUseful: (articleId: string) => void;
  onToggleSaved: (articleId: string) => void;
}

export const HeroArticleCard: React.FC<HeroArticleCardProps> = ({
  article,
  tags,
  isUpvoted,
  isSaved,
  onOpenArticle,
  onOpenAuthor,
  onSelectTag,
  onToggleUseful,
  onToggleSaved,
}) => {
  const prefersReduced = Boolean(useReducedMotion());
  const { spotlightBackground, handlePointerMove, handlePointerLeave } =
    useCardSpotlight(prefersReduced, 360);

  return (
    <motion.article
      layout="position"
      initial={prefersReduced ? { opacity: 0 } : { opacity: 0, y: 20, scale: 0.985 }}
      animate={prefersReduced ? { opacity: 1 } : { opacity: 1, y: 0, scale: 1 }}
      exit={prefersReduced ? { opacity: 0 } : { opacity: 0, y: -8, scale: 0.99 }}
      whileHover={prefersReduced ? undefined : { y: -3, transition: HOVER_SPRING }}
      whileTap={prefersReduced ? undefined : { scale: 0.992, transition: TAP_SPRING }}
      transition={{ duration: 0.44, ease: FEED_EASE_SILK }}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      className="group relative rounded-3xl liquid-glass overflow-hidden transition-[border-color,box-shadow] duration-300 hover:border-black/15 dark:hover:border-white/[0.17] will-change-transform"
    >
      {/* Razor specular top edge */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 z-20 h-px bg-gradient-to-r from-transparent via-black/15 dark:via-white/25 to-transparent opacity-45 group-hover:opacity-100 transition-opacity duration-300"
      />

      {/* 60fps pointer radial Liquid Glass sheen */}
      {!prefersReduced && (
        <motion.div
          aria-hidden="true"
          style={{ background: spotlightBackground }}
          className="pointer-events-none absolute inset-0 z-10 opacity-0 group-hover:opacity-100 transition-opacity duration-300"
        />
      )}

      <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 items-stretch">
        {/* Wide Rounded Cover Photography */}
        <div className="lg:col-span-7 p-3 sm:p-4 flex flex-col">
          <button
            type="button"
            onClick={() => onOpenArticle(article.id)}
            className="relative block w-full flex-1 rounded-2xl overflow-hidden cursor-pointer text-left"
          >
            <motion.div
              initial={prefersReduced ? false : { scale: 1.045, opacity: 0.85 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ duration: 0.56, ease: FEED_EASE_SILK }}
              className="w-full h-full"
            >
              <SwissImage
                src={article.coverImage}
                alt={article.title}
                aspectClassName="aspect-[16/10] lg:h-full lg:aspect-auto min-h-[220px]"
                className="rounded-2xl transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-[1.03]"
              />
            </motion.div>
          </button>
        </div>

        {/* Editorial Lead Copy */}
        <div className="lg:col-span-5 px-4 pb-5 pt-1 sm:px-6 sm:pb-6 lg:py-6 lg:pr-6 lg:pl-2 flex flex-col justify-between gap-4">
          <div className="space-y-3">
            {/* Top Metadata Kicker Line */}
            <motion.div
              initial={prefersReduced ? false : { opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.36, delay: 0.05, ease: FEED_EASE_SILK }}
              className="flex items-center justify-between gap-2"
            >
              <div className="flex items-center flex-wrap gap-2">
                <StoryMetaBadge article={article} />
                <span className="text-xs text-[#666666] dark:text-[#9A9A9A] tabular-nums-clean">
                  · {formatRelativeTime(article.publishedAt)}
                </span>
              </div>

              <AnimatedBookmarkButton
                isSaved={isSaved}
                articleTitle={article.title}
                onToggle={() => onToggleSaved(article.id)}
              />
            </motion.div>

            {/* Prominent Headline */}
            <motion.div
              initial={prefersReduced ? false : { opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4, delay: 0.09, ease: FEED_EASE_SILK }}
            >
              <button
                type="button"
                onClick={() => onOpenArticle(article.id)}
                className="block text-left cursor-pointer"
              >
                <h2 className="text-2xl sm:text-[27px] font-bold tracking-[-0.015em] text-[#111111] dark:text-[#F5F5F5] leading-snug text-balance group-hover:underline decoration-[#84CC16] dark:decoration-[#c4f82a] decoration-2 underline-offset-4 transition-colors">
                  {article.title}
                </h2>
              </button>
            </motion.div>

            {/* Single Unified Tag Row Directly Underneath Headline */}
            <motion.div
              initial={prefersReduced ? false : { opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.38, delay: 0.13, ease: FEED_EASE_SILK }}
              className="flex flex-wrap items-center gap-1.5"
            >
              {tags.map(({ label, isLocal }) => {
                const isLiveChip = !isLocal && isLiveTagLabel(label);
                return (
                  <motion.button
                    key={`hero-tag-${label}`}
                    type="button"
                    whileHover={prefersReduced ? undefined : { y: -1 }}
                    whileTap={prefersReduced ? undefined : { scale: 0.95 }}
                    onClick={() => onSelectTag(label)}
                    className={`px-2.5 py-0.5 rounded-full border text-xs font-medium hover:bg-[#c4f82a] hover:text-[#09090b] hover:border-transparent inline-flex items-center gap-1.5 transition-colors duration-200 cursor-pointer ${
                      isLiveChip
                        ? 'bg-red-500/12 border-red-500/30 text-red-600 dark:text-red-400 font-semibold'
                        : 'bg-black/[0.04] dark:bg-white/[0.05] border-black/10 dark:border-white/10 text-[#111111] dark:text-zinc-100'
                    }`}
                  >
                    {isLiveChip && (
                      <span className="relative flex h-1.5 w-1.5 shrink-0" aria-hidden="true">
                        <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75" />
                        <span className="relative inline-flex rounded-full h-1.5 w-1.5 bg-red-500" />
                      </span>
                    )}
                    {isLocal && <MapPin className="w-3 h-3 opacity-70" strokeWidth={2.25} />}
                    <span>{label}</span>
                  </motion.button>
                );
              })}
            </motion.div>

            <motion.p
              initial={prefersReduced ? false : { opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4, delay: 0.16, ease: FEED_EASE_SILK }}
              className="text-sm sm:text-[15px] leading-relaxed text-[#666666] dark:text-[#A1A1A6] line-clamp-3"
            >
              {article.summary}
            </motion.p>
          </div>

          {/* Clickable Author & Consiglia */}
          <motion.div
            initial={prefersReduced ? false : { opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.38, delay: 0.19, ease: FEED_EASE_SILK }}
            className="pt-3 border-t border-black/8 dark:border-white/10 flex items-center justify-between gap-3"
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <button
                type="button"
                onClick={() => onOpenAuthor(article.authorId)}
                className="flex items-center gap-2.5 min-w-0 text-left group/author active:scale-[0.98] transition-transform duration-150 cursor-pointer"
              >
                <div className="flex items-center -space-x-2 shrink-0">
                  {article.authorAvatarUrl ? (
                    <img
                      src={article.authorAvatarUrl}
                      alt={article.authorName}
                      className="w-8 h-8 rounded-[10px] object-cover ring-2 ring-white dark:ring-[#151515] transition-transform duration-200 group-hover/author:scale-105"
                    />
                  ) : (
                    <span className="w-8 h-8 rounded-[10px] bg-[#111111] dark:bg-[#F5F5F5] text-white dark:text-[#111111] text-xs font-bold flex items-center justify-center ring-2 ring-white dark:ring-[#151515] transition-transform duration-200 group-hover/author:scale-105">
                      {getInitials(article.authorName)}
                    </span>
                  )}
                  {article.coAuthor && (
                    <span className="w-8 h-8 rounded-[10px] bg-[#BEF264] text-[#111111] text-xs font-bold flex items-center justify-center ring-2 ring-white dark:ring-[#151515]">
                      {getInitials(article.coAuthor.name)}
                    </span>
                  )}
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5 max-w-full">
                    <p className="text-xs font-semibold text-[#111111] dark:text-[#F5F5F5] group-hover/author:underline decoration-[#84CC16] underline-offset-2 transition-colors truncate">
                      {article.authorName}
                      {article.coAuthor ? ` & ${article.coAuthor.name}` : ''}
                    </p>
                    <RoleBadge role={article.authorAccountRole} size="xs" />
                  </div>
                  <p className="text-[11px] text-[#666666] dark:text-[#9A9A9A] truncate">
                    {article.coAuthor
                      ? `${article.authorHandle} · ${article.coAuthor.handle}`
                      : article.authorHandle}
                  </p>
                </div>
              </button>
            </div>

            <AnimatedLikeButton
              isUpvoted={isUpvoted}
              upvotes={article.upvotes}
              onToggle={() => onToggleUseful(article.id)}
            />
          </motion.div>
        </div>
      </div>
    </motion.article>
  );
};

export interface StreamArticleCardProps {
  article: Article;
  index: number;
  tags: UnifiedCardTag[];
  isUpvoted: boolean;
  isSaved: boolean;
  onOpenArticle: (articleId: string) => void;
  onOpenAuthor: (authorId: string) => void;
  onSelectTag: (tag: string) => void;
  onToggleUseful: (articleId: string) => void;
  onToggleSaved: (articleId: string) => void;
}

export const StreamArticleCard: React.FC<StreamArticleCardProps> = ({
  article,
  index,
  tags,
  isUpvoted,
  isSaved,
  onOpenArticle,
  onOpenAuthor,
  onSelectTag,
  onToggleUseful,
  onToggleSaved,
}) => {
  const prefersReduced = Boolean(useReducedMotion());
  const { spotlightBackground, handlePointerMove, handlePointerLeave } =
    useCardSpotlight(prefersReduced, 260);

  // First 4 stream cards stagger immediately above/near the fold;
  // lower cards reveal smoothly on scroll so long feeds stay crisp and responsive.
  const isAboveFold = index < 4;
  const staggerDelay = isAboveFold ? Math.min(0.06 + index * 0.045, 0.22) : (index % 2) * 0.05;

  const entranceProps = prefersReduced
    ? {
        initial: { opacity: 0 },
        animate: { opacity: 1 },
        exit: { opacity: 0 },
        transition: { duration: 0.18 },
      }
    : isAboveFold
      ? {
          initial: { opacity: 0, y: 20, scale: 0.98 },
          animate: { opacity: 1, y: 0, scale: 1 },
          exit: { opacity: 0, y: -8, scale: 0.985, transition: { duration: 0.16, ease: FEED_EASE_SILK } },
          transition: {
            duration: 0.4,
            delay: staggerDelay,
            ease: FEED_EASE_SILK,
          },
        }
      : {
          initial: { opacity: 0, y: 22, scale: 0.98 },
          whileInView: { opacity: 1, y: 0, scale: 1 },
          viewport: { once: true, amount: 0.14, margin: '0px 0px -24px 0px' },
          exit: { opacity: 0, y: -8, scale: 0.985, transition: { duration: 0.16, ease: FEED_EASE_SILK } },
          transition: {
            duration: 0.42,
            delay: staggerDelay,
            ease: FEED_EASE_SILK,
          },
        };

  return (
    <motion.article
      layout="position"
      {...entranceProps}
      whileHover={prefersReduced ? undefined : { y: -3, transition: HOVER_SPRING }}
      whileTap={prefersReduced ? undefined : { scale: 0.988, transition: TAP_SPRING }}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      className="group relative rounded-2xl liquid-glass p-4 flex flex-col justify-between gap-3 overflow-hidden transition-[border-color,box-shadow] duration-300 hover:border-black/15 dark:hover:border-white/[0.17] will-change-transform"
    >
      {/* Razor specular top edge */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 z-20 h-px bg-gradient-to-r from-transparent via-black/15 dark:via-white/25 to-transparent opacity-35 group-hover:opacity-100 transition-opacity duration-300"
      />

      {/* 60fps pointer radial Liquid Glass sheen */}
      {!prefersReduced && (
        <motion.div
          aria-hidden="true"
          style={{ background: spotlightBackground }}
          className="pointer-events-none absolute inset-0 z-10 opacity-0 group-hover:opacity-100 transition-opacity duration-300"
        />
      )}

      {/* Top Horizontal Row: Text Left, Crisp 88x88 Square Thumbnail Right */}
      <div className="relative z-10 flex items-start justify-between gap-3.5">
        <div className="min-w-0 flex-1 space-y-1.5">
          {/* Top Metadata Kicker Line */}
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <StoryMetaBadge article={article} />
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
            <h3 className="text-[16px] sm:text-[17px] font-bold tracking-[-0.015em] text-[#111111] dark:text-[#F5F5F5] leading-snug line-clamp-3 group-hover:underline decoration-[#84CC16] dark:decoration-[#c4f82a] decoration-2 underline-offset-2 transition-colors">
              {article.title}
            </h3>
          </button>

          {/* Single Unified Tag Row Below Headline (each tag once) */}
          <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
            {tags.map(({ label, isLocal }) => {
              const isLiveChip = !isLocal && isLiveTagLabel(label);
              return (
                <motion.button
                  key={`stream-tag-${label}`}
                  type="button"
                  whileHover={prefersReduced ? undefined : { y: -1 }}
                  whileTap={prefersReduced ? undefined : { scale: 0.95 }}
                  onClick={() => onSelectTag(label)}
                  className={`px-2.5 py-0.5 rounded-full border text-[11px] font-medium hover:bg-[#c4f82a] hover:text-[#09090b] hover:border-transparent inline-flex items-center gap-1 transition-colors duration-200 cursor-pointer ${
                    isLiveChip
                      ? 'bg-red-500/12 border-red-500/30 text-red-600 dark:text-red-400 font-semibold'
                      : isLocal
                        ? 'bg-black/[0.04] dark:bg-white/[0.05] border-black/10 dark:border-white/10 text-[#111111] dark:text-zinc-100'
                        : 'bg-black/[0.04] dark:bg-white/[0.05] border-black/10 dark:border-white/10 text-[#666666] dark:text-zinc-400'
                  }`}
                >
                  {isLiveChip && (
                    <span className="relative flex h-1.5 w-1.5 shrink-0" aria-hidden="true">
                      <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75" />
                      <span className="relative inline-flex rounded-full h-1.5 w-1.5 bg-red-500" />
                    </span>
                  )}
                  {isLocal && (
                    <MapPin className="w-2.5 h-2.5 opacity-70" strokeWidth={2.25} />
                  )}
                  <span>{label}</span>
                </motion.button>
              );
            })}
          </div>
        </div>

        {/* Crisp Square 88x88px Thumbnail on Right */}
        <button
          type="button"
          onClick={() => onOpenArticle(article.id)}
          className="w-[88px] h-[88px] sm:w-24 sm:h-24 rounded-2xl overflow-hidden shrink-0 cursor-pointer block border border-black/8 dark:border-white/10 transition-colors duration-300 group-hover:border-black/15 dark:group-hover:border-white/20"
        >
          <SwissImage
            src={article.coverImage}
            alt={article.title}
            aspectClassName="aspect-square"
            className="rounded-2xl transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-[1.06]"
          />
        </button>
      </div>

      {/* Subtle Footer Row: Author + Quick Actions */}
      <div className="relative z-10 pt-2.5 border-t border-black/8 dark:border-white/10 flex items-center justify-between gap-2">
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
                className="w-6 h-6 rounded-[8px] object-cover ring-1 ring-white dark:ring-[#151515] transition-transform duration-200 group-hover/author:scale-105"
              />
            ) : (
              <span className="w-6 h-6 rounded-[8px] bg-[#111111] dark:bg-[#F5F5F5] text-white dark:text-[#111111] text-[10px] font-bold flex items-center justify-center ring-1 ring-white dark:ring-[#151515] transition-transform duration-200 group-hover/author:scale-105">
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
          <AnimatedLikeButton
            isUpvoted={isUpvoted}
            upvotes={article.upvotes}
            onToggle={() => onToggleUseful(article.id)}
            compact
          />

          <AnimatedBookmarkButton
            isSaved={isSaved}
            articleTitle={article.title}
            onToggle={() => onToggleSaved(article.id)}
            compact
          />
        </div>
      </div>
    </motion.article>
  );
};
