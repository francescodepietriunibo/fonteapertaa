import React, { useCallback, useEffect, useState } from 'react';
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
  X,
} from 'lucide-react';
import {
  isSupabaseConfigured,
  mapArticleRowToArticle,
  moderateArticleInSupabase,
  ProfileRow,
  supabase,
} from '../lib/supabase';
import {
  MODERATION_UPDATED_EVENT,
  ModeratorProfileLike,
  PENDING_MODERATION_STATUSES,
  ResolvedModeratorSession,
  getEffectiveProfileRole,
  isAdminOrEditorRole,
  notifyModerationUpdated,
  resolveCurrentModeratorFromSupabase,
  usePendingArticlesCount,
} from '../hooks/usePendingArticlesCount';
import {
  Article,
  ArticleReport,
  ArticleStatus,
  ModerationQueueItem,
} from '../types';
import { formatFullTimestamp } from '../utils/dateUtils';
import { stripHashPrefix } from '../utils/tagUtils';
import { RoleBadge } from './RoleBadge';
import { Button, IconButton } from './Button';

export { usePendingArticlesCount };

export interface ModerationQueueProps {
  /** Optional profile hint; role is always verified autonomously against Supabase Auth + public.profiles */
  profile?: ModeratorProfileLike;
  onArticleModerated?: (
    articleId: string,
    nextStatus: ArticleStatus
  ) => void | Promise<void>;
  onOpenArticle?: (articleId: string, article?: Article) => void;
}

interface RawArticleReportRow {
  id?: string;
  article_id?: string;
  reporter_id?: string;
  reason?: string | null;
  details?: string | null;
  status?: string | null;
  created_at?: string | null;
}

export const ModerationQueue: React.FC<ModerationQueueProps> = ({
  profile,
  onArticleModerated,
  onOpenArticle,
}) => {
  const propRoleHint = getEffectiveProfileRole(profile);
  const propIdHint = profile?.id ?? '';

  const [sessionState, setSessionState] = useState<ResolvedModeratorSession>(() => ({
    userId: propIdHint || null,
    role: propRoleHint || null,
    isModerator: isAdminOrEditorRole(propRoleHint),
  }));
  const [roleChecked, setRoleChecked] = useState<boolean>(() =>
    isAdminOrEditorRole(propRoleHint)
  );

  const [items, setItems] = useState<ModerationQueueItem[]>([]);
  const [loading, setLoading] = useState<boolean>(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [busyMap, setBusyMap] = useState<Record<string, 'approve' | 'reject'>>({});
  const [actionError, setActionError] = useState<string | null>(null);
  const [previewArticle, setPreviewArticle] = useState<Article | null>(null);

  // 1. Autonomous role check directly via supabase.auth.getUser() + public.profiles
  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) {
      setSessionState({ userId: null, role: null, isModerator: false });
      setRoleChecked(true);
      return;
    }

    let cancelled = false;
    const syncRole = () => {
      void resolveCurrentModeratorFromSupabase().then((resolved) => {
        if (cancelled) return;
        setSessionState(resolved);
        setRoleChecked(true);
      });
    };

    syncRole();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(() => {
      syncRole();
    });

    return () => {
      cancelled = true;
      subscription.unsubscribe();
    };
  }, [propIdHint, propRoleHint]);

  const canModerate = sessionState.isModerator;

  // 2. Direct flexible query on public.articles for all pending/review statuses
  const loadQueue = useCallback(async () => {
    if (!canModerate) {
      setItems([]);
      setLoadError(null);
      setLoading(false);
      return;
    }

    if (!isSupabaseConfigured || !supabase) {
      setItems([]);
      setLoadError(null);
      setLoading(false);
      return;
    }

    setLoading(true);
    setLoadError(null);

    try {
      const { data, error } = await supabase
        .from('articles')
        .select('*')
        .in('status', [...PENDING_MODERATION_STATUSES])
        .order('created_at', { ascending: false });

      if (error) {
        console.error('[Fonte Aperta] Errore caricamento Coda di Moderazione:', error);
        setLoadError(error.message || 'Errore nel caricamento della coda di moderazione.');
        setItems([]);
        return;
      }

      const rawRows = Array.isArray(data) ? data : [];
      if (rawRows.length === 0) {
        setItems([]);
        return;
      }

      // Hydrate author profiles separately so missing SQL FKs never block moderation
      const authorIds = Array.from(
        new Set(
          rawRows
            .map((row) => (typeof row.author_id === 'string' ? row.author_id : ''))
            .filter(Boolean)
        )
      );

      const profilesById = new Map<string, ProfileRow>();
      if (authorIds.length > 0) {
        try {
          let { data: profData, error: profError } = await supabase
            .from('profiles')
            .select('*')
            .in('id', authorIds);

          if (profError) {
            const retry = await supabase
              .from('profiles')
              .select('id, full_name, role, avatar_url')
              .in('id', authorIds);
            profData = retry.data;
            profError = retry.error;
          }

          if (!profError && Array.isArray(profData)) {
            (profData as ProfileRow[]).forEach((p) => {
              if (p.id) profilesById.set(p.id, p);
            });
          }
        } catch {
          // Keep row fallback author metadata
        }
      }

      const queuedArticles = rawRows
        .map((row) => {
          const authorProfile =
            typeof row.author_id === 'string' ? profilesById.get(row.author_id) : undefined;
          return mapArticleRowToArticle(
            authorProfile ? { ...row, profiles: authorProfile } : row
          );
        })
        .filter((article): article is Article => article !== null);

      if (queuedArticles.length === 0) {
        setItems([]);
        return;
      }

      // Fetch any reader reports attached to queued articles
      const reportsByArticle = new Map<string, ArticleReport[]>();
      try {
        const articleIds = queuedArticles.map((a) => a.id);
        const { data: reportsData, error: reportsError } = await supabase
          .from('article_reports')
          .select('*')
          .in('article_id', articleIds)
          .order('created_at', { ascending: false });

        if (!reportsError && Array.isArray(reportsData)) {
          (reportsData as RawArticleReportRow[]).forEach((row, idx) => {
            const aid = row.article_id ? String(row.article_id) : '';
            if (!aid) return;
            const parsedAt = row.created_at ? Date.parse(row.created_at) : NaN;
            const report: ArticleReport = {
              id: row.id ? String(row.id) : `rep-${aid}-${idx}`,
              articleId: aid,
              reporterId: row.reporter_id ? String(row.reporter_id) : '',
              reason: (row.reason ?? 'Segnalazione utente').trim(),
              details: row.details?.trim() || undefined,
              status: (row.status ?? 'open').trim(),
              createdAt: Number.isFinite(parsedAt) ? parsedAt : Date.now(),
            };
            const list = reportsByArticle.get(aid) ?? [];
            list.push(report);
            reportsByArticle.set(aid, list);
          });
        }
      } catch {
        // Reports are supplemental; never block moderation queue
      }

      setItems(
        queuedArticles.map((article) => ({
          article,
          reports: reportsByArticle.get(article.id) ?? [],
        }))
      );
    } catch (err) {
      console.error('[Fonte Aperta] Eccezione Coda di Moderazione:', err);
      setLoadError(
        err instanceof Error && err.message.trim()
          ? err.message
          : 'Errore imprevisto nel caricamento della coda di moderazione.'
      );
      setItems([]);
    } finally {
      setLoading(false);
    }
  }, [canModerate]);

  // Initial load + Supabase Realtime subscription on public.articles
  useEffect(() => {
    if (!canModerate) {
      setItems([]);
      setLoadError(null);
      setLoading(false);
      return;
    }

    let cancelled = false;
    const refreshSafe = () => {
      if (cancelled) return;
      void loadQueue();
    };

    refreshSafe();

    const client = supabase;
    const channel = client
      ? client
          .channel(`moderation-queue-realtime-${sessionState.userId || 'mod'}`)
          .on(
            'postgres_changes',
            { event: '*', schema: 'public', table: 'articles' },
            () => {
              refreshSafe();
            }
          )
          .subscribe()
      : null;

    const handleLocalUpdate = () => {
      refreshSafe();
    };
    window.addEventListener(MODERATION_UPDATED_EVENT, handleLocalUpdate);

    return () => {
      cancelled = true;
      window.removeEventListener(MODERATION_UPDATED_EVENT, handleLocalUpdate);
      if (client && channel) {
        void client.removeChannel(channel);
      }
    };
  }, [canModerate, sessionState.userId, loadQueue]);

  // Render strictly nothing ONLY when the logged-in user is NOT admin or editor
  if (!roleChecked || !canModerate) {
    return null;
  }

  const handleOpen = (article: Article) => {
    if (onOpenArticle) {
      onOpenArticle(article.id, article);
    } else {
      setPreviewArticle(article);
    }
  };

  const handleAction = async (articleId: string, decision: 'approve' | 'reject') => {
    if (busyMap[articleId]) return;
    setActionError(null);
    setBusyMap((prev) => ({ ...prev, [articleId]: decision }));

    try {
      const nextStatus = await moderateArticleInSupabase(articleId, decision);

      setItems((prev) => prev.filter((item) => item.article.id !== articleId));
      setPreviewArticle((prev) => (prev?.id === articleId ? null : prev));

      notifyModerationUpdated();
      await onArticleModerated?.(articleId, nextStatus);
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
    <>
      <section
        aria-labelledby="moderation-queue-heading"
        className="rounded-[24px] bg-black/[0.035] dark:bg-white/[0.05] backdrop-blur-md border border-black/8 dark:border-white/[0.08] p-5 sm:p-6 space-y-5"
      >
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <span
              className={`w-9 h-9 rounded-full flex items-center justify-center shrink-0 border ${
                items.length > 0
                  ? 'bg-[#c4f82a]/18 border-[#c4f82a]/45 text-[#4D7C0F] dark:text-[#c4f82a]'
                  : 'bg-black/[0.04] dark:bg-white/[0.06] border-black/10 dark:border-white/10 text-[#4D7C0F] dark:text-[#c4f82a]'
              }`}
            >
              <ShieldAlert className="w-4 h-4" strokeWidth={2.25} />
            </span>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h2
                  id="moderation-queue-heading"
                  className="text-base sm:text-lg font-bold tracking-tight text-[#111111] dark:text-[#F5F5F5] tabular-nums-clean"
                >
                  Coda di Moderazione ({items.length})
                </h2>
                {items.length > 0 && (
                  <span className="inline-flex items-center justify-center min-w-[22px] h-[20px] px-1.5 rounded-full bg-[#c4f82a] text-[#09090b] text-[11px] font-bold tabular-nums-clean">
                    {items.length}
                  </span>
                )}
              </div>
              <p className="text-xs text-[#666666] dark:text-[#9A9A9A]">
                Articoli in attesa di approvazione o segnalati dai lettori
              </p>
            </div>
          </div>

          <IconButton
            variant="secondary"
            size="md"
            onClick={() => void loadQueue()}
            disabled={loading}
            aria-label="Aggiorna coda di moderazione"
            title="Aggiorna"
          >
            <RefreshCw
              className={`w-[18px] h-[18px] shrink-0 ${loading ? 'animate-spin text-[#4D7C0F] dark:text-[#c4f82a]' : ''}`}
              strokeWidth={2}
            />
          </IconButton>
        </div>

        {(loadError || actionError) && (
          <div
            role="alert"
            className="rounded-2xl bg-[#EF4444]/10 border border-[#EF4444]/25 px-3.5 py-2.5 text-xs font-medium text-[#DC2626] dark:text-[#F87171] flex items-start gap-2"
          >
            <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" strokeWidth={2.2} />
            <div className="space-y-0.5 min-w-0">
              {loadError && (
                <p className="break-words">
                  Errore caricamento coda di moderazione: {loadError}
                </p>
              )}
              {actionError && <p className="break-words">{actionError}</p>}
            </div>
          </div>
        )}

        {loading && items.length === 0 ? (
          <div className="py-8 flex items-center justify-center gap-2 text-sm text-[#666666] dark:text-[#9A9A9A]">
            <Loader2 className="w-4 h-4 animate-spin text-[#65A30D] dark:text-[#c4f82a]" />
            <span>Verifica coda di moderazione...</span>
          </div>
        ) : items.length === 0 ? (
          <div className="rounded-2xl bg-black/[0.025] dark:bg-white/[0.03] border border-black/8 dark:border-white/[0.06] px-6 py-8 text-center">
            <p className="text-sm font-medium text-[#666666] dark:text-[#9A9A9A]">
              Nessun articolo in attesa di revisione al momento.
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
                    transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
                    className="rounded-2xl bg-white/60 dark:bg-white/[0.04] backdrop-blur-md border border-black/8 dark:border-white/[0.08] p-4 space-y-3.5"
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

                      <Button
                        variant="secondary"
                        size="xs"
                        onClick={() => handleOpen(article)}
                        className="shrink-0"
                      >
                        <span>Apri articolo</span>
                        <ArrowUpRight className="w-3.5 h-3.5" strokeWidth={2.25} />
                      </Button>
                    </div>

                    {/* Title, Summary & Author */}
                    <div className="space-y-1.5">
                      <button
                        type="button"
                        onClick={() => handleOpen(article)}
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
                      <div className="rounded-xl bg-[#EF4444]/[0.06] dark:bg-[#EF4444]/[0.08] border border-[#EF4444]/20 p-3 space-y-1.5">
                        <div className="flex items-center gap-1.5 text-[11px] font-bold text-[#DC2626] dark:text-[#F87171]">
                          <Flag className="w-3 h-3" strokeWidth={2.3} />
                          <span>
                            {reports.length}{' '}
                            {reports.length === 1
                              ? 'segnalazione ricevuta'
                              : 'segnalazioni ricevute'}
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

                    {/* Moderation Actions */}
                    <div className="pt-2.5 border-t border-black/8 dark:border-white/[0.08] flex flex-wrap items-center gap-2.5">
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
                        <span>Rifiuta</span>
                      </Button>
                    </div>
                  </motion.article>
                );
              })}
            </AnimatePresence>
          </div>
        )}
      </section>

      {/* Standalone Quick Reader Fallback when no external onOpenArticle handler is provided */}
      <AnimatePresence>
        {previewArticle && (
          <motion.div
            key="moderation-preview-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setPreviewArticle(null)}
            className="fixed inset-0 z-50 bg-black/70 backdrop-blur-md flex items-center justify-center p-4"
          >
            <motion.div
              role="dialog"
              aria-modal="true"
              aria-labelledby="moderation-preview-title"
              initial={{ opacity: 0, y: 16, scale: 0.97 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 10, scale: 0.97 }}
              transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-2xl max-h-[85vh] overflow-y-auto rounded-[28px] bg-white dark:bg-[#09090b] border border-black/10 dark:border-white/10 p-5 sm:p-6 space-y-4 shadow-2xl"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="space-y-1 min-w-0">
                  <p className="text-xs font-semibold text-[#4D7C0F] dark:text-[#c4f82a]">
                    Anteprima articolo in moderazione
                  </p>
                  <h3
                    id="moderation-preview-title"
                    className="text-lg sm:text-xl font-bold text-[#111111] dark:text-[#F5F5F5] leading-snug"
                  >
                    {previewArticle.title}
                  </h3>
                </div>
                <IconButton
                  variant="secondary"
                  size="md"
                  onClick={() => setPreviewArticle(null)}
                  aria-label="Chiudi anteprima articolo"
                >
                  <X className="w-[18px] h-[18px] shrink-0" strokeWidth={2} />
                </IconButton>
              </div>

              {previewArticle.coverImage && (
                <img
                  src={previewArticle.coverImage}
                  alt={previewArticle.title}
                  className="w-full max-h-64 object-cover rounded-2xl border border-black/8 dark:border-white/10"
                />
              )}

              <p className="text-sm font-medium text-[#444444] dark:text-zinc-300 leading-relaxed">
                {previewArticle.summary}
              </p>

              <div className="space-y-3 pt-1">
                {previewArticle.sections.map((section) => (
                  <div key={section.id} className="space-y-2">
                    {section.heading && (
                      <h4 className="text-sm font-bold text-[#111111] dark:text-zinc-100">
                        {section.heading}
                      </h4>
                    )}
                    {section.content && (
                      <p className="text-sm text-[#333333] dark:text-zinc-300 whitespace-pre-line leading-relaxed">
                        {section.content}
                      </p>
                    )}
                    {(section.image_url || section.imageUrl) && (
                      <img
                        src={section.image_url || section.imageUrl}
                        alt={section.imageCaption || section.heading || previewArticle.title}
                        className="w-full max-h-60 object-cover rounded-xl border border-black/8 dark:border-white/10"
                      />
                    )}
                  </div>
                ))}
              </div>

              <div className="pt-4 border-t border-black/8 dark:border-white/10 flex flex-wrap items-center justify-end gap-2.5">
                <Button
                  variant="danger"
                  size="sm"
                  disabled={Boolean(busyMap[previewArticle.id])}
                  onClick={() => void handleAction(previewArticle.id, 'reject')}
                >
                  {busyMap[previewArticle.id] === 'reject' ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <EyeOff className="w-3.5 h-3.5" strokeWidth={2.25} />
                  )}
                  <span>Rifiuta</span>
                </Button>
                <Button
                  variant="primary"
                  size="sm"
                  disabled={Boolean(busyMap[previewArticle.id])}
                  onClick={() => void handleAction(previewArticle.id, 'approve')}
                >
                  {busyMap[previewArticle.id] === 'approve' ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Check className="w-3.5 h-3.5" strokeWidth={2.5} />
                  )}
                  <span>Approva e Pubblica</span>
                </Button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
};
