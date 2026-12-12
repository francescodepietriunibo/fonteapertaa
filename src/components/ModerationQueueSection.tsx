import React, { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  AlertTriangle,
  ArrowUpRight,
  Check,
  Clock,
  EyeOff,
  Flag,
  Loader2,
  RefreshCw,
  ShieldAlert,
} from 'lucide-react';
import { ArticleStatus, ModerationQueueItem } from '../types';
import { formatFullTimestamp } from '../utils/dateUtils';
import { stripHashPrefix } from '../utils/tagUtils';
import { RoleBadge } from './RoleBadge';
import { Button } from './Button';

interface ModerationQueueSectionProps {
  items: ModerationQueueItem[];
  loading: boolean;
  onRefresh: () => void;
  onOpenArticle: (articleId: string) => void;
  onModerate: (articleId: string, decision: 'approve' | 'reject') => Promise<ArticleStatus>;
}

export const ModerationQueueSection: React.FC<ModerationQueueSectionProps> = ({
  items,
  loading,
  onRefresh,
  onOpenArticle,
  onModerate,
}) => {
  const [busyMap, setBusyMap] = useState<Record<string, 'approve' | 'reject'>>({});
  const [actionError, setActionError] = useState<string | null>(null);

  const handleAction = async (articleId: string, decision: 'approve' | 'reject') => {
    if (busyMap[articleId]) return;
    setActionError(null);
    setBusyMap((prev) => ({ ...prev, [articleId]: decision }));
    try {
      await onModerate(articleId, decision);
    } catch (err) {
      setActionError(
        err instanceof Error
          ? err.message
          : 'Impossibile completare l’azione di moderazione.'
      );
    } finally {
      setBusyMap((prev) => {
        const next = { ...prev };
        delete next[articleId];
        return next;
      });
    }
  };

  return (
    <section
      aria-labelledby="moderation-queue-heading"
      className="rounded-[24px] bg-black/[0.035] dark:bg-white/[0.05] border border-black/8 dark:border-white/[0.08] p-5 sm:p-6 space-y-5"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <span
            className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 border ${
              items.length > 0
                ? 'bg-[#c4f82a]/18 border-[#c4f82a]/45 text-[#4D7C0F] dark:text-[#c4f82a]'
                : 'bg-amber-400/18 border-amber-500/30 text-amber-700 dark:text-amber-300'
            }`}
          >
            <ShieldAlert className="w-4 h-4" strokeWidth={2.25} />
          </span>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h2
                id="moderation-queue-heading"
                className="text-base sm:text-lg font-bold tracking-tight text-[#111111] dark:text-[#F5F5F5]"
              >
                Coda di Moderazione
              </h2>
              <span
                className={`inline-flex items-center justify-center min-w-[24px] h-[22px] px-2 rounded-full text-xs font-bold tabular-nums-clean ${
                  items.length > 0
                    ? 'bg-[#c4f82a] text-black'
                    : 'bg-black/[0.06] dark:bg-[#1F1F1F] text-[#666666] dark:text-[#8E8E93]'
                }`}
              >
                {items.length}
              </span>
            </div>
            <p className="text-xs text-[#666666] dark:text-[#9A9A9A]">
              Articoli in attesa di approvazione o segnalati dai lettori
            </p>
          </div>
        </div>

        <Button
          variant="secondary"
          size="sm"
          onClick={onRefresh}
          disabled={loading}
          aria-label="Aggiorna coda di moderazione"
          className="shrink-0"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} strokeWidth={2.1} />
          <span>Aggiorna</span>
        </Button>
      </div>

      {actionError && (
        <div
          role="alert"
          className="rounded-xl bg-[#EF4444]/10 border border-[#EF4444]/25 px-3.5 py-2.5 text-xs font-medium text-[#EF4444]"
        >
          {actionError}
        </div>
      )}

      {loading && items.length === 0 ? (
        <div className="py-8 flex items-center justify-center gap-2 text-sm text-[#666666] dark:text-[#9A9A9A]">
          <Loader2 className="w-4 h-4 animate-spin text-[#65A30D] dark:text-[#c4f82a]" />
          <span>Verifica coda di moderazione...</span>
        </div>
      ) : items.length === 0 ? (
        <div className="rounded-xl bg-black/[0.025] dark:bg-[#1A1A1A] border border-black/8 dark:border-[#262626] px-6 py-8 text-center">
          <p className="text-sm font-medium text-[#666666] dark:text-[#9A9A9A]">
            Nessun articolo in attesa di revisione
          </p>
        </div>
      ) : (
        <div className="space-y-3.5">
          <AnimatePresence mode="popLayout" initial={false}>
            {items.map(({ article, reports }) => {
              const busyAction = busyMap[article.id];
              const isUnderReview = article.status === 'under_review';
              const primaryCategory = stripHashPrefix(article.tags[0]) || 'Attualità';

              return (
                <motion.article
                  key={`mod-${article.id}`}
                  layout
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.96, y: -8 }}
                  transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
                  className="rounded-xl bg-black/[0.025] dark:bg-[#1A1A1A] border border-black/8 dark:border-[#262626] p-4 space-y-3.5"
                >
                {/* Status + Metadata */}
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    {isUnderReview ? (
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#EF4444]/12 text-[#DC2626] dark:text-[#F87171] border border-[#EF4444]/30 text-[11px] font-bold">
                        <AlertTriangle className="w-3 h-3" strokeWidth={2.3} />
                        <span>Segnalato · In revisione</span>
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-amber-400/18 text-amber-800 dark:text-amber-300 border border-amber-500/35 text-[11px] font-bold">
                        <Clock className="w-3 h-3" strokeWidth={2.3} />
                        <span>In attesa di approvazione</span>
                      </span>
                    )}

                    <span className="text-xs font-semibold text-[#4D7C0F] dark:text-[#c4f82a]">
                      {primaryCategory}
                    </span>
                    <span className="text-xs text-[#666666] dark:text-[#9A9A9A] tabular-nums-clean">
                      · {formatFullTimestamp(article.publishedAt)}
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={() => onOpenArticle(article.id)}
                    className="text-xs font-semibold text-[#111111] dark:text-[#c4f82a] inline-flex items-center gap-1 hover:underline cursor-pointer shrink-0"
                  >
                    <span>Apri articolo</span>
                    <ArrowUpRight className="w-3.5 h-3.5" strokeWidth={2.25} />
                  </button>
                </div>

                {/* Title, Summary & Author */}
                <div className="space-y-1.5">
                  <button
                    type="button"
                    onClick={() => onOpenArticle(article.id)}
                    className="text-left group block w-full cursor-pointer"
                  >
                    <h3 className="text-sm sm:text-base font-bold text-[#111111] dark:text-[#F5F5F5] group-hover:underline decoration-[#84CC16] dark:decoration-[#c4f82a] decoration-2 underline-offset-2 leading-snug">
                      {article.title}
                    </h3>
                  </button>
                  <p className="text-xs text-[#666666] dark:text-[#9A9A9A] line-clamp-2">
                    {article.summary}
                  </p>
                  <div className="flex flex-wrap items-center gap-1.5 pt-0.5 text-xs text-[#666666] dark:text-[#9A9A9A]">
                    <span>Autore:</span>
                    <span className="font-semibold text-[#111111] dark:text-[#F5F5F5]">
                      {article.authorName}
                    </span>
                    <RoleBadge role={article.authorAccountRole} size="xs" />
                    <span className="opacity-75">{article.authorHandle}</span>
                  </div>
                </div>

                {/* Attached User Reports (if any) */}
                {reports.length > 0 && (
                  <div className="rounded-lg bg-[#EF4444]/[0.06] dark:bg-[#EF4444]/[0.08] border border-[#EF4444]/20 p-3 space-y-1.5">
                    <div className="flex items-center gap-1.5 text-[11px] font-bold text-[#DC2626] dark:text-[#F87171]">
                      <Flag className="w-3 h-3" strokeWidth={2.3} />
                      <span>
                        {reports.length}{' '}
                        {reports.length === 1 ? 'segnalazione ricevuta' : 'segnalazioni ricevute'}
                      </span>
                    </div>
                    <ul className="space-y-1">
                      {reports.slice(0, 4).map((rep) => (
                        <li
                          key={rep.id}
                          className="text-xs text-[#111111]/85 dark:text-[#E5E5E5] leading-snug"
                        >
                          <span className="font-semibold">{rep.reason}</span>
                          {rep.details && (
                            <span className="text-[#666666] dark:text-[#A1A1A6]">
                              {' '}
                              — {rep.details}
                            </span>
                          )}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {/* Moderation Decisions: Approva e Pubblica / Rifiuta / Oscura */}
                <div className="pt-2.5 border-t border-black/8 dark:border-[#262626] flex flex-wrap items-center gap-2.5">
                  <Button
                    variant="primary"
                    size="sm"
                    disabled={Boolean(busyAction)}
                    onClick={() => void handleAction(article.id, 'approve')}
                  >
                    {busyAction === 'approve' ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Check className="w-3.5 h-3.5" strokeWidth={2.5} />
                    )}
                    <span>Approva e Pubblica</span>
                  </Button>

                  <Button
                    variant="danger"
                    size="sm"
                    disabled={Boolean(busyAction)}
                    onClick={() => void handleAction(article.id, 'reject')}
                  >
                    {busyAction === 'reject' ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <EyeOff className="w-3.5 h-3.5" strokeWidth={2.25} />
                    )}
                    <span>Rifiuta / Oscura</span>
                  </Button>
                </div>
                </motion.article>
              );
            })}
          </AnimatePresence>
        </div>
      )}
    </section>
  );
};
