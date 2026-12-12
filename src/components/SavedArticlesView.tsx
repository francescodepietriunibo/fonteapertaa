import React, { useMemo } from 'react';
import { motion } from 'motion/react';
import { Bookmark } from 'lucide-react';
import { Article } from '../types';
import { stripHashPrefix } from '../utils/tagUtils';
import { RoleBadge } from './RoleBadge';
import { Button, IconButton } from './Button';
import { SwissImage } from './SwissImage';

const SHORT_MONTHS_IT = [
  'gen',
  'feb',
  'mar',
  'apr',
  'mag',
  'giu',
  'lug',
  'ago',
  'set',
  'ott',
  'nov',
  'dic',
];

function formatShortDayMonth(timestamp: number): string {
  const d = new Date(timestamp);
  return `${d.getDate()} ${SHORT_MONTHS_IT[d.getMonth()]}`;
}

interface SavedArticlesViewProps {
  articles: Article[];
  myArticles: Article[];
  savedIds: string[];
  onOpenArticle: (articleId: string) => void;
  onOpenAuthor?: (authorId: string) => void;
  onToggleSaved: (articleId: string) => void;
  onGoHome: () => void;
}

export const SavedArticlesView: React.FC<SavedArticlesViewProps> = ({
  articles,
  myArticles,
  savedIds,
  onOpenArticle,
  onOpenAuthor,
  onToggleSaved,
  onGoHome,
}) => {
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

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 sm:pt-8 pb-28 space-y-6">
      {/* Minimal Header: Title + Compact Count */}
      <header className="flex items-center gap-3">
        <span className="w-10 h-10 rounded-2xl bg-[#c4f82a]/15 border border-[#c4f82a]/30 text-[#4D7C0F] dark:text-[#c4f82a] flex items-center justify-center shrink-0">
          <Bookmark className="w-[18px] h-[18px]" strokeWidth={2.2} />
        </span>
        <div className="flex items-center gap-2.5 min-w-0">
          <h1 className="text-2xl sm:text-[28px] font-bold tracking-[-0.025em] leading-tight text-[#111111] dark:text-[#F5F5F5] truncate">
            Articoli Salvati
          </h1>
          <span className="inline-flex items-center justify-center min-w-[26px] h-[24px] px-2 rounded-full bg-black/[0.06] dark:bg-[#1A1A1A] border border-black/10 dark:border-[#262626] text-xs font-bold text-[#4D7C0F] dark:text-[#c4f82a] tabular-nums-clean shrink-0">
            {savedArticles.length}
          </span>
        </div>
      </header>

      {/* Empty State or Minimal Saved Article Cards */}
      {savedArticles.length === 0 ? (
        <motion.section
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.24, ease: 'easeOut' }}
          className="rounded-3xl bg-white dark:bg-[#141414] border border-black/10 dark:border-[#262626] px-6 py-14 sm:py-16 text-center space-y-4"
        >
          <div className="mx-auto w-14 h-14 rounded-2xl bg-black/[0.04] dark:bg-[#1A1A1A] border border-black/8 dark:border-[#262626] flex items-center justify-center text-[#666666] dark:text-[#8E8E93]">
            <Bookmark className="w-6 h-6" strokeWidth={1.85} />
          </div>
          <div className="space-y-1.5 max-w-md mx-auto">
            <h2 className="text-lg font-bold tracking-tight text-[#111111] dark:text-[#F5F5F5]">
              Nessun articolo salvato
            </h2>
            <p className="text-sm text-[#666666] dark:text-[#9A9A9A] leading-relaxed">
              Tocca l&apos;icona segnalibro su qualsiasi notizia per ritrovarla qui.
            </p>
          </div>
          <div className="pt-1">
            <Button variant="primary" size="lg" onClick={onGoHome}>
              Esplora la Prima Pagina
            </Button>
          </div>
        </motion.section>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {savedArticles.map((article, idx) => {
            const primaryCategory = stripHashPrefix(article.tags[0]) || 'Attualità';
            const shortDate = formatShortDayMonth(article.publishedAt);
            const readMinutes = article.readMinutes ?? 1;

            return (
              <motion.article
                key={article.id}
                role="button"
                tabIndex={0}
                onClick={() => onOpenArticle(article.id)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    onOpenArticle(article.id);
                  }
                }}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{
                  duration: 0.22,
                  delay: Math.min(idx * 0.035, 0.18),
                  ease: 'easeOut',
                }}
                whileTap={{ scale: 0.99 }}
                className="group rounded-2xl bg-white dark:bg-[#141414] border border-black/10 dark:border-[#262626] hover:border-black/20 dark:hover:border-[#363636] p-4 sm:p-5 space-y-3.5 transition-colors cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#c4f82a]/60"
              >
                {/* Clean Top Meta Row + Compact 32x32 Translucent Bookmark Button */}
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-1.5 text-xs text-[#666666] dark:text-[#9A9A9A] tabular-nums-clean min-w-0 truncate">
                    <span className="font-semibold text-[#4D7C0F] dark:text-[#c4f82a] shrink-0">
                      {primaryCategory}
                    </span>
                    <span aria-hidden="true" className="opacity-60">
                      ·
                    </span>
                    <span className="shrink-0">{shortDate}</span>
                    <span aria-hidden="true" className="opacity-60">
                      ·
                    </span>
                    <span className="shrink-0">{readMinutes} min</span>
                  </div>

                  <IconButton
                    variant="secondary"
                    size="sm"
                    onClick={(e) => {
                      e.stopPropagation();
                      onToggleSaved(article.id);
                    }}
                    aria-label={`Rimuovi ${article.title} dai salvati`}
                    title="Rimuovi dai salvati"
                    className="text-[#4D7C0F] dark:text-[#c4f82a]"
                  >
                    <Bookmark className="w-4 h-4 shrink-0" strokeWidth={2.1} fill="currentColor" />
                  </IconButton>
                </div>

                {/* Airy Main Body: Square Rounded Thumbnail + Title (max 2 lines) + 1-line Summary + Author & Role Icon */}
                <div className="flex items-start gap-4">
                  {article.coverImage && (
                    <div className="w-[84px] h-[84px] sm:w-[92px] sm:h-[92px] rounded-xl overflow-hidden shrink-0">
                      <SwissImage
                        src={article.coverImage}
                        alt={article.title}
                        aspectClassName="aspect-square"
                        className="rounded-xl"
                      />
                    </div>
                  )}

                  <div className="min-w-0 flex-1 flex flex-col justify-between gap-1.5">
                    <h2 className="text-[15px] sm:text-base font-bold tracking-[-0.015em] text-[#111111] dark:text-[#F5F5F5] group-hover:underline decoration-[#84CC16] dark:decoration-[#c4f82a] decoration-2 underline-offset-2 leading-snug line-clamp-2">
                      {article.title}
                    </h2>

                    <p className="text-xs sm:text-[13px] text-zinc-500 dark:text-zinc-400 line-clamp-1 leading-relaxed">
                      {article.summary}
                    </p>

                    <div className="flex items-center gap-1.5 pt-1 text-xs text-zinc-500 dark:text-zinc-400">
                      {onOpenAuthor ? (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onOpenAuthor(article.authorId);
                          }}
                          className="font-medium text-[#111111]/85 dark:text-zinc-200 hover:underline truncate cursor-pointer"
                        >
                          {article.authorName}
                        </button>
                      ) : (
                        <span className="font-medium text-[#111111]/85 dark:text-zinc-200 truncate">
                          {article.authorName}
                        </span>
                      )}
                      <RoleBadge role={article.authorAccountRole} size="xs" />
                    </div>
                  </div>
                </div>
              </motion.article>
            );
          })}
        </div>
      )}
    </div>
  );
};
