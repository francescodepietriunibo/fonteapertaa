import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  BarChart3,
  Bookmark,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Edit3,
  ExternalLink,
  EyeOff,
  FileText,
  Flag,
  Heart,
  Images,
  ListChecks,
  Loader2,
  MapPin,
  Maximize2,
  Plus,
  Radio,
  Share2,
  Trash2,
  TrendingDown,
  TrendingUp,
  UserCheck,
  UserPlus,
  X,
} from 'lucide-react';
import { Article, ArticleStatus, SourceVote, UserAccount } from '../types';
import {
  formatFullTimestamp,
  formatRelativeTime,
  formatTimeItalian,
  getInitials,
} from '../utils/dateUtils';
import { stripHashPrefix } from '../utils/tagUtils';
import { RoleBadge, isModeratorRole } from './RoleBadge';
import { Button, IconButton } from './Button';
import { SwissImage } from './SwissImage';
import { PressCardShareModal } from './PressCardShareModal';
import { ReportArticleModal } from './ReportArticleModal';
import { CitedMarketsSection, InlineTickerText } from './MarketWidgets';
import {
  collectArticleTickers,
  useMarketQuotes,
} from '../services/marketDataService';
import {
  ArticleSourceVoteType,
  deleteArticleSourceVoteInSupabase,
  fetchArticleSourceVotesFromSupabase,
  isSupabaseConfigured,
  upsertArticleSourceVoteInSupabase,
} from '../lib/supabase';

interface ArticleReaderViewProps {
  article: Article;
  currentUser: UserAccount | null;
  isUpvoted: boolean;
  isSaved: boolean;
  isAuthorFollowed: boolean;
  sourceVote?: SourceVote;
  pollVoteOptionId?: string;
  onBack: () => void;
  onSelectTag: (tag: string) => void;
  onOpenAuthor: (authorId: string) => void;
  onToggleFollowAuthor: (authorId: string) => void;
  onToggleUseful: (articleId: string) => void;
  onToggleSaved: (articleId: string) => void;
  onVoteSource: (articleId: string, vote: SourceVote) => void;
  onVotePoll: (articleId: string, optionId: string) => void;
  onAddLiveUpdate: (articleId: string, headline: string, text: string) => void;
  onRequestEdit?: (article: Article) => void;
  onRequestDelete?: (article: Article) => void;
  onRequireAuth?: () => void;
  onReportArticle?: (articleId: string, reason: string, details?: string) => Promise<void>;
  onModerateArticle?: (articleId: string, decision: 'approve' | 'reject') => Promise<ArticleStatus>;
}

/**
 * Highlight key numeric figures / status markers inside Dati Chiave widget tiles in Citron-Lime
 */
function renderHighlightedFactValue(value: string): React.ReactNode {
  const regex = /([+-]?\d[\d.,–-]*\s?(?:%|km|m|min|mq|°C|€|h)?|\b(?:202\d|Riaperta|Attiva|Invariati|Valida)\b)/g;
  const parts = value.split(regex);
  if (parts.length <= 1) return value;
  return parts.map((part, idx) => {
    if (!part) return null;
    if (idx % 2 === 1) {
      return (
        <span
          key={idx}
          className="text-[#3F6212] dark:text-[#BEF264] font-extrabold tabular-nums-clean"
        >
          {part}
        </span>
      );
    }
    return <React.Fragment key={idx}>{part}</React.Fragment>;
  });
}

export const ArticleReaderView: React.FC<ArticleReaderViewProps> = ({
  article,
  currentUser,
  isUpvoted,
  isSaved,
  isAuthorFollowed,
  sourceVote,
  pollVoteOptionId,
  onBack,
  onSelectTag,
  onOpenAuthor,
  onToggleFollowAuthor,
  onToggleUseful,
  onToggleSaved,
  onVoteSource,
  onVotePoll,
  onAddLiveUpdate,
  onRequestEdit,
  onRequestDelete,
  onRequireAuth,
  onReportArticle,
  onModerateArticle,
}) => {
  // Share Sheet & Report Modal state
  const [shareSheetOpen, setShareSheetOpen] = useState(false);
  const [reportModalOpen, setReportModalOpen] = useState(false);
  const [moderationBusy, setModerationBusy] = useState<'approve' | 'reject' | null>(null);
  const [moderationError, setModerationError] = useState<string | null>(null);

  // Live update composer state (visible when logged-in user is author of a flash article)
  const [showLiveComposer, setShowLiveComposer] = useState(false);
  const [liveHeadline, setLiveHeadline] = useState('');
  const [liveText, setLiveText] = useState('');
  const [liveError, setLiveError] = useState<string | null>(null);

  // Highlighted market card when an inline $TICKER pill is tapped
  const [highlightedTicker, setHighlightedTicker] = useState<string | null>(null);

  // Fullscreen gallery lightbox state
  const galleryImages = useMemo(
    () => (article.galleryImages ?? []).filter((url) => Boolean(url && url.trim())),
    [article.galleryImages]
  );
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);

  useEffect(() => {
    setLightboxIndex(null);
  }, [article.id]);

  useEffect(() => {
    if (lightboxIndex === null) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setLightboxIndex(null);
      } else if (e.key === 'ArrowLeft' && galleryImages.length > 1) {
        setLightboxIndex((prev) =>
          prev === null ? null : (prev - 1 + galleryImages.length) % galleryImages.length
        );
      } else if (e.key === 'ArrowRight' && galleryImages.length > 1) {
        setLightboxIndex((prev) =>
          prev === null ? null : (prev + 1) % galleryImages.length
        );
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [lightboxIndex, galleryImages.length]);

  // Real Supabase public.article_source_votes state (reliable / missing)
  const [sourceVotesState, setSourceVotesState] = useState<{
    reliableCount: number;
    missingCount: number;
    userVote: ArticleSourceVoteType | null;
  }>(() => ({
    reliableCount: isSupabaseConfigured ? 0 : article.sourceTrustCount,
    missingCount: isSupabaseConfigured ? 0 : article.sourceFlagCount,
    userVote: isSupabaseConfigured
      ? null
      : sourceVote === 'trust'
      ? 'reliable'
      : sourceVote === 'flag'
      ? 'missing'
      : null,
  }));
  const [sourceVoteError, setSourceVoteError] = useState<string | null>(null);
  const sourceVotePendingRef = useRef(false);

  useEffect(() => {
    setSourceVoteError(null);
    if (!isSupabaseConfigured) {
      setSourceVotesState({
        reliableCount: article.sourceTrustCount,
        missingCount: article.sourceFlagCount,
        userVote:
          sourceVote === 'trust'
            ? 'reliable'
            : sourceVote === 'flag'
            ? 'missing'
            : null,
      });
      return;
    }

    let cancelled = false;
    void fetchArticleSourceVotesFromSupabase(article.id, currentUser?.id).then((summary) => {
      if (cancelled || !summary.loaded) return;
      setSourceVotesState({
        reliableCount: summary.reliableCount,
        missingCount: summary.missingCount,
        userVote: summary.userVote,
      });
    });

    return () => {
      cancelled = true;
    };
  }, [article.id, article.sourceTrustCount, article.sourceFlagCount, currentUser?.id, sourceVote]);

  const handleSourceVoteClick = async (clickedType: ArticleSourceVoteType) => {
    if (!currentUser) {
      if (onRequireAuth) {
        onRequireAuth();
      } else {
        setSourceVoteError('Effettua l’accesso per votare le fonti dell’articolo.');
      }
      return;
    }

    if (!isSupabaseConfigured) {
      onVoteSource(article.id, clickedType === 'reliable' ? 'trust' : 'flag');
      return;
    }

    if (sourceVotePendingRef.current) return;
    sourceVotePendingRef.current = true;
    setSourceVoteError(null);

    const prevState = sourceVotesState;
    const isRemoving = prevState.userVote === clickedType;
    const nextUserVote: ArticleSourceVoteType | null = isRemoving ? null : clickedType;

    let nextReliable = prevState.reliableCount;
    let nextMissing = prevState.missingCount;

    if (prevState.userVote === 'reliable') nextReliable = Math.max(0, nextReliable - 1);
    if (prevState.userVote === 'missing') nextMissing = Math.max(0, nextMissing - 1);
    if (nextUserVote === 'reliable') nextReliable += 1;
    if (nextUserVote === 'missing') nextMissing += 1;

    // Optimistic UI update
    setSourceVotesState({
      reliableCount: nextReliable,
      missingCount: nextMissing,
      userVote: nextUserVote,
    });

    try {
      const result = isRemoving
        ? await deleteArticleSourceVoteInSupabase(article.id, currentUser.id)
        : await upsertArticleSourceVoteInSupabase(article.id, currentUser.id, clickedType);

      if (!result.ok) {
        setSourceVotesState(prevState);
        setSourceVoteError(
          result.error || 'Impossibile salvare il voto sulle fonti. Riprova.'
        );
      }
    } catch {
      setSourceVotesState(prevState);
      setSourceVoteError('Errore di rete durante il salvataggio del voto. Riprova.');
    } finally {
      sourceVotePendingRef.current = false;
    }
  };

  const isFlash = article.format === 'flash';
  const isAuthorSelf =
    currentUser?.id === article.authorId || currentUser?.id === article.coAuthor?.id;
  const isPrimaryAuthor = Boolean(currentUser && currentUser.id === article.authorId);
  const canModerate = isModeratorRole(currentUser?.accountRole);
  const canReport = Boolean(
    currentUser && currentUser.id !== article.authorId && onReportArticle
  );

  const citedTickerCodes = useMemo(() => collectArticleTickers(article), [article]);
  const {
    quotes: citedQuotes,
    quotesMap,
    updatedAt: marketsUpdatedAt,
    isLoading: marketsLoading,
    marketStatusSummary: marketsStatusSummary,
    refresh: refreshMarkets,
  } = useMarketQuotes(citedTickerCodes);

  const handleSelectInlineTicker = (code: string) => {
    setHighlightedTicker(code);
    const target =
      document.getElementById(`market-card-${code}`) ??
      document.getElementById('mercati-citati-section');
    target?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    window.setTimeout(() => {
      setHighlightedTicker((curr) => (curr === code ? null : curr));
    }, 2400);
  };

  const totalPollVotes = useMemo(() => {
    if (!article.poll) return 0;
    return article.poll.options.reduce((sum, opt) => sum + opt.votes, 0);
  }, [article.poll]);

  const handlePublishLiveUpdate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!liveText.trim()) {
      setLiveError('Scrivi il testo dell’aggiornamento in diretta.');
      return;
    }
    onAddLiveUpdate(article.id, liveHeadline, liveText);
    setLiveHeadline('');
    setLiveText('');
    setLiveError(null);
    setShowLiveComposer(false);
  };

  const formatSafeHref = (rawUrl: string): string => {
    const trimmed = rawUrl.trim();
    if (/^https?:\/\//i.test(trimmed)) return trimmed;
    return `https://${trimmed}`;
  };

  return (
    <article className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 pt-20 sm:pt-24 pb-28">
      {/* Top Distraction-Free Utility Row (Uniform 40x40px Circular IconButtons) */}
      <div className="mb-6 flex items-center justify-between gap-3">
        <IconButton
          variant="secondary"
          size="md"
          onClick={onBack}
          aria-label="Torna indietro"
          title="Torna indietro"
        >
          <ArrowLeft className="w-[18px] h-[18px] shrink-0" strokeWidth={1.9} />
        </IconButton>

        <div className="flex items-center gap-2">
          <IconButton
            variant={isSaved ? 'primary' : 'secondary'}
            size="md"
            onClick={() => onToggleSaved(article.id)}
            aria-label={isSaved ? 'Rimuovi dai salvati' : 'Salva articolo'}
          >
            <Bookmark
              className="w-[18px] h-[18px] shrink-0"
              strokeWidth={1.9}
              fill={isSaved ? 'currentColor' : 'none'}
            />
          </IconButton>

          <IconButton
            variant="secondary"
            size="md"
            onClick={() => setShareSheetOpen(true)}
            aria-label="Condividi articolo e genera Card Stampa"
          >
            <Share2 className="w-[18px] h-[18px] shrink-0" strokeWidth={1.9} />
          </IconButton>

          {isPrimaryAuthor && onRequestEdit && (
            <IconButton
              variant="secondary"
              size="md"
              onClick={() => onRequestEdit(article)}
              aria-label="Modifica articolo"
              title="Modifica articolo"
            >
              <Edit3
                className="w-[18px] h-[18px] shrink-0 text-[#4D7C0F] dark:text-[#c4f82a]"
                strokeWidth={1.9}
              />
            </IconButton>
          )}

          {isPrimaryAuthor && onRequestDelete && (
            <IconButton
              variant="danger"
              size="md"
              onClick={() => onRequestDelete(article)}
              aria-label="Elimina articolo"
              title="Elimina articolo"
            >
              <Trash2 className="w-[18px] h-[18px] shrink-0" strokeWidth={1.9} />
            </IconButton>
          )}
        </div>
      </div>

      {/* Moderation Status Banner when viewing pending / under_review / rejected articles */}
      {article.status !== 'published' && (
        <div
          className={`mb-5 max-w-3xl rounded-2xl border px-4 py-3 flex flex-wrap items-center justify-between gap-3 ${
            article.status === 'rejected'
              ? 'bg-[#EF4444]/10 border-[#EF4444]/30 text-[#DC2626] dark:text-[#F87171]'
              : article.status === 'under_review'
              ? 'bg-[#EF4444]/10 border-[#EF4444]/30 text-[#DC2626] dark:text-[#F87171]'
              : 'bg-amber-400/15 border-amber-500/35 text-amber-800 dark:text-amber-300'
          }`}
        >
          <div className="flex items-center gap-2 text-xs sm:text-sm font-semibold">
            {article.status === 'pending' ? (
              <>
                <Clock className="w-4 h-4 shrink-0" />
                <span>In revisione · In attesa di approvazione redazionale</span>
              </>
            ) : article.status === 'under_review' ? (
              <>
                <AlertTriangle className="w-4 h-4 shrink-0" />
                <span>Articolo segnalato · In revisione</span>
              </>
            ) : (
              <>
                <EyeOff className="w-4 h-4 shrink-0" />
                <span>Non approvato · Articolo oscurato dalla moderazione</span>
              </>
            )}
          </div>

          {canModerate &&
            onModerateArticle &&
            (article.status === 'pending' || article.status === 'under_review') && (
              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <Button
                  variant="primary"
                  size="sm"
                  disabled={Boolean(moderationBusy)}
                  onClick={async () => {
                    setModerationError(null);
                    setModerationBusy('approve');
                    try {
                      await onModerateArticle(article.id, 'approve');
                    } catch (err) {
                      setModerationError(
                        err instanceof Error
                          ? err.message
                          : 'Impossibile approvare l’articolo.'
                      );
                    } finally {
                      setModerationBusy(null);
                    }
                  }}
                >
                  {moderationBusy === 'approve' ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Check className="w-3.5 h-3.5" strokeWidth={2.5} />
                  )}
                  <span>Approva e Pubblica</span>
                </Button>
                <Button
                  variant="danger"
                  size="sm"
                  disabled={Boolean(moderationBusy)}
                  onClick={async () => {
                    setModerationError(null);
                    setModerationBusy('reject');
                    try {
                      await onModerateArticle(article.id, 'reject');
                    } catch (err) {
                      setModerationError(
                        err instanceof Error
                          ? err.message
                          : 'Impossibile rifiutare l’articolo.'
                      );
                    } finally {
                      setModerationBusy(null);
                    }
                  }}
                >
                  {moderationBusy === 'reject' ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <EyeOff className="w-3.5 h-3.5" strokeWidth={2.25} />
                  )}
                  <span>Rifiuta</span>
                </Button>
              </div>
            )}

          {moderationError && (
            <p
              role="alert"
              className="w-full text-xs font-medium text-red-600 dark:text-red-400 pt-1"
            >
              {moderationError}
            </p>
          )}
        </div>
      )}

      {/* Editorial Header */}
      <header className="max-w-3xl space-y-4">
        <div className="flex flex-wrap items-center gap-2.5">
          {isFlash ? (
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#EF4444]/12 text-[#EF4444] text-xs font-semibold">
              <Radio className="w-3.5 h-3.5" strokeWidth={2.25} />
              <span>{article.isLive ? 'Notizia in diretta' : 'Ultima ora'}</span>
            </span>
          ) : (
            <span className="inline-flex items-center px-3 py-1 rounded-full bg-[#D9F99D] text-[#111111] text-xs font-semibold">
              Approfondimento
            </span>
          )}

          {article.localTags.map((loc) => {
            const cleanLoc = stripHashPrefix(loc);
            if (!cleanLoc) return null;
            return (
              <button
                key={loc}
                type="button"
                onClick={() => onSelectTag(cleanLoc)}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-black/[0.04] dark:bg-white/[0.05] border border-black/10 dark:border-white/10 text-xs font-medium text-[#111111] dark:text-zinc-100 hover:bg-[#c4f82a] hover:text-[#09090b] hover:border-transparent active:scale-[0.96] transition-all duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] cursor-pointer"
              >
                <MapPin className="w-3 h-3 opacity-75" strokeWidth={2.25} />
                <span>{cleanLoc}</span>
              </button>
            );
          })}

          <span className="text-xs sm:text-sm font-medium text-[#666666] dark:text-[#9A9A9A] inline-flex items-center gap-1.5 tabular-nums-clean">
            <Clock className="w-3.5 h-3.5" strokeWidth={2.25} />
            {isFlash
              ? formatRelativeTime(article.publishedAt)
              : `${article.readMinutes ?? 5} min di lettura`}
          </span>
        </div>

        <h1 className="text-[28px] sm:text-[38px] font-bold tracking-[-0.015em] text-[#111111] dark:text-[#F5F5F5] leading-snug text-balance">
          {article.title}
        </h1>

        <p className="text-[17px] sm:text-[19px] leading-[1.55] tracking-[-0.005em] text-[#666666] dark:text-[#A1A1A6]">
          <InlineTickerText
            text={article.summary}
            quotesMap={quotesMap}
            onSelectTicker={handleSelectInlineTicker}
          />
        </p>

        {/* Clickable Author (+ Optional Co-Author) Header Strip + Follow CTA */}
        <div className="pt-2 flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-3 min-w-0">
            <div className="flex items-center gap-2.5 min-w-0">
              <button
                type="button"
                onClick={() => onOpenAuthor(article.authorId)}
                className="flex items-center gap-2.5 text-left group/author cursor-pointer min-w-0"
              >
                {article.authorAvatarUrl ? (
                  <img
                    src={article.authorAvatarUrl}
                    alt={article.authorName}
                    className="w-10 h-10 rounded-[12px] object-cover shrink-0"
                  />
                ) : (
                  <span className="w-10 h-10 rounded-[12px] bg-[#111111] dark:bg-[#F5F5F5] text-white dark:text-[#111111] text-xs font-bold flex items-center justify-center shrink-0">
                    {getInitials(article.authorName)}
                  </span>
                )}
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-1.5 max-w-full">
                    <p className="text-sm font-semibold text-[#111111] dark:text-[#F5F5F5] group-hover/author:underline decoration-[#84CC16] underline-offset-2 transition-colors truncate">
                      {article.authorName}
                    </p>
                    <RoleBadge role={article.authorAccountRole} size="xs" />
                  </div>
                  <p className="text-[11px] text-[#666666] dark:text-[#9A9A9A] truncate">
                    {article.authorHandle}
                  </p>
                </div>
              </button>

              {article.coAuthor && (
                <>
                  <span className="text-xs font-semibold text-[#666666] dark:text-[#9A9A9A]" aria-hidden="true">
                    &amp;
                  </span>
                  <button
                    type="button"
                    onClick={() => onOpenAuthor(article.coAuthor!.id)}
                    className="flex items-center gap-2.5 text-left group/coauthor cursor-pointer min-w-0"
                  >
                    <span className="w-10 h-10 rounded-[12px] bg-[#BEF264] text-[#111111] text-xs font-bold flex items-center justify-center shrink-0">
                      {getInitials(article.coAuthor.name)}
                    </span>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5 max-w-full">
                        <p className="text-sm font-semibold text-[#111111] dark:text-[#F5F5F5] group-hover/coauthor:underline decoration-[#84CC16] underline-offset-2 transition-colors truncate">
                          {article.coAuthor.name}
                        </p>
                        <RoleBadge role={article.coAuthor.accountRole} size="xs" />
                      </div>
                      <p className="text-[11px] text-[#666666] dark:text-[#9A9A9A] truncate">
                        Co-autore · {article.coAuthor.handle}
                      </p>
                    </div>
                  </button>
                </>
              )}
            </div>

            <Button
              variant={isAuthorFollowed ? 'primary' : 'secondary'}
              size="xs"
              onClick={() => onToggleFollowAuthor(article.authorId)}
              aria-pressed={isAuthorFollowed}
              className="shrink-0"
            >
              {isAuthorFollowed ? (
                <>
                  <UserCheck className="w-3.5 h-3.5" strokeWidth={2.25} />
                  <span>Seguito</span>
                </>
              ) : (
                <>
                  <UserPlus className="w-3.5 h-3.5" strokeWidth={2.25} />
                  <span>Segui</span>
                </>
              )}
            </Button>
          </div>

          <span className="text-xs font-medium text-[#666666] dark:text-[#9A9A9A] tabular-nums-clean">
            {formatFullTimestamp(article.publishedAt)}
          </span>
        </div>
      </header>

      {/* Hero Photo */}
      <figure className="mt-7 mb-7">
        <div className="rounded-3xl overflow-hidden border border-black/5 dark:border-white/10 shadow-[0_8px_32px_rgba(0,0,0,0.06)]">
          <SwissImage
            src={article.coverImage}
            alt={article.title}
            aspectClassName="aspect-[16/9]"
            className="rounded-3xl"
          />
        </div>
        {article.coverCaption && (
          <figcaption className="mt-2.5 px-1 text-xs sm:text-sm text-[#6E6E73] dark:text-[#8E8E93] leading-relaxed">
            {article.coverCaption}
          </figcaption>
        )}
      </figure>

      {/* Tabella Dati Chiave (key_data jsonb) — Clean 2-Column Aligned Liquid Glass Table */}
      {(() => {
        const keyDataRows = article.keyData?.rows ?? article.facts ?? [];
        if (keyDataRows.length === 0) return null;
        const tableTitle = article.keyData?.title?.trim() || 'Tabella Dati Chiave';
        return (
          <section
            aria-label={tableTitle}
            className="mb-8 max-w-3xl rounded-3xl liquid-glass overflow-hidden"
          >
            <div className="px-4 sm:px-5 py-3.5 border-b border-black/8 dark:border-white/10 flex items-center justify-between gap-2">
              <h2 className="text-xs sm:text-sm font-bold text-[#111111] dark:text-[#F5F5F5] inline-flex items-center gap-2">
                <span className="w-6 h-6 rounded-lg bg-[#c4f82a]/30 dark:bg-[#c4f82a]/15 flex items-center justify-center shrink-0">
                  <ListChecks
                    className="w-3.5 h-3.5 text-[#111111] dark:text-[#c4f82a]"
                    strokeWidth={2.25}
                  />
                </span>
                <span>{tableTitle}</span>
              </h2>
              <span className="text-[11px] font-medium text-[#666666] dark:text-[#9A9A9A] tabular-nums-clean">
                {keyDataRows.length} {keyDataRows.length === 1 ? 'voce' : 'voci'}
              </span>
            </div>

            <div className="divide-y divide-black/[0.06] dark:divide-white/[0.08]">
              {keyDataRows.map((fact) => (
                <div
                  key={fact.id}
                  className="px-4 sm:px-5 py-3 flex items-baseline justify-between gap-4 hover:bg-black/[0.02] dark:hover:bg-white/[0.02] transition-colors"
                >
                  <span className="text-xs sm:text-sm font-medium text-[#666666] dark:text-[#A1A1A6] shrink-0 max-w-[48%]">
                    {fact.key}
                  </span>
                  <span className="text-xs sm:text-sm font-bold text-right text-[#111111] dark:text-[#F5F5F5] tabular-nums-clean break-words">
                    {renderHighlightedFactValue(fact.value)}
                  </span>
                </div>
              ))}
            </div>
          </section>
        );
      })()}

      {/* Compact Financial Ticker Pill/Card (market_ticker jsonb) */}
      {article.marketTicker && (() => {
        const ticker = article.marketTicker;
        const rawChange = ticker.changePercent.trim();
        const numericChange = Number.parseFloat(
          rawChange.replace('%', '').replace(',', '.')
        );
        const isNegative =
          rawChange.startsWith('-') || (Number.isFinite(numericChange) && numericChange < 0);
        const isPositive =
          rawChange.startsWith('+') || (Number.isFinite(numericChange) && numericChange > 0);
        const formattedChange = rawChange
          ? rawChange.includes('%')
            ? rawChange
            : `${isPositive && !rawChange.startsWith('+') ? '+' : ''}${rawChange}%`
          : '';

        return (
          <section
            aria-label={`Scheda mercato ${ticker.symbol}`}
            className="mb-8 max-w-3xl"
          >
            <div className="rounded-3xl liquid-glass px-4 sm:px-5 py-3.5 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <span className="px-3 py-1 rounded-full bg-[#09090b] dark:bg-white/10 text-[#c4f82a] font-mono text-xs sm:text-sm font-bold tracking-tight shrink-0">
                  {ticker.symbol}
                </span>
                {ticker.name && ticker.name.toUpperCase() !== ticker.symbol.toUpperCase() && (
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-[#111111] dark:text-[#F5F5F5] truncate">
                      {ticker.name}
                    </p>
                    <p className="text-[11px] text-[#666666] dark:text-[#9A9A9A]">
                      Scheda Titolo / Mercato
                    </p>
                  </div>
                )}
              </div>

              <div className="flex items-center gap-2.5 shrink-0 ml-auto">
                {ticker.price && (
                  <span className="text-base sm:text-lg font-extrabold text-[#111111] dark:text-[#F5F5F5] tabular-nums-clean">
                    {ticker.price}
                  </span>
                )}
                {formattedChange && (
                  <span
                    className={`inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-bold tabular-nums-clean ${
                      isNegative
                        ? 'bg-red-500/15 text-red-600 dark:text-red-400 border border-red-500/30'
                        : isPositive
                        ? 'bg-[#c4f82a]/25 text-[#3F6212] dark:text-[#c4f82a] border border-[#c4f82a]/40'
                        : 'bg-black/8 dark:bg-white/10 text-[#666666] dark:text-zinc-300 border border-black/10 dark:border-white/10'
                    }`}
                  >
                    {isNegative ? (
                      <TrendingDown className="w-3.5 h-3.5 shrink-0" strokeWidth={2.3} />
                    ) : (
                      <TrendingUp className="w-3.5 h-3.5 shrink-0" strokeWidth={2.3} />
                    )}
                    <span>{formattedChange}</span>
                  </span>
                )}
              </div>
            </div>
          </section>
        );
      })()}

      {/* Interactive "Mercati Citati" Mini-Widget Grid */}
      <CitedMarketsSection
        quotes={citedQuotes}
        updatedAt={marketsUpdatedAt}
        marketStatusSummary={marketsStatusSummary}
        isLoading={marketsLoading}
        onRefresh={refreshMarkets}
        highlightedCode={highlightedTicker}
      />

      {/* Live Thread (Aggiornamenti in Diretta) for Flash Articles */}
      {isFlash && (
        <section
          aria-label="Aggiornamenti in diretta"
          className="mb-9 max-w-3xl rounded-3xl liquid-glass p-4 sm:p-6 space-y-4"
        >
          <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-black/8 dark:border-white/10">
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-[#EF4444] animate-pulse shrink-0" />
              <h2 className="text-sm sm:text-base font-bold text-[#111111] dark:text-[#F5F5F5]">
                Aggiornamenti in Diretta · Live Thread
              </h2>
            </div>

            {isAuthorSelf && (
              <Button
                variant="danger"
                size="sm"
                onClick={() => setShowLiveComposer((v) => !v)}
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Aggiungi aggiornamento in diretta</span>
              </Button>
            )}
          </div>

          {/* Author Inline Live Update Composer */}
          {isAuthorSelf && showLiveComposer && (
            <form
              onSubmit={handlePublishLiveUpdate}
              className="rounded-2xl bg-white/85 dark:bg-[#151515] border border-[#EF4444]/30 p-4 space-y-3"
            >
              <p className="text-xs font-semibold text-[#EF4444]">
                Nuovo dispaccio in tempo reale ({formatTimeItalian(Date.now())})
              </p>

              <input
                type="text"
                value={liveHeadline}
                onChange={(e) => setLiveHeadline(e.target.value)}
                placeholder="Titolo breve aggiornamento (opzionale, es. Nuova nota RFI...)"
                aria-label="Titolo aggiornamento in diretta"
                className="w-full min-h-[42px] px-3.5 rounded-xl bg-white dark:bg-[#1E1E1E] border border-black/10 dark:border-white/10 text-sm font-medium text-[#111111] dark:text-[#F5F5F5] focus:outline-none focus:ring-2 focus:ring-[#84CC16]/50"
              />

              <textarea
                rows={3}
                value={liveText}
                onChange={(e) => {
                  setLiveText(e.target.value);
                  if (liveError) setLiveError(null);
                }}
                placeholder="Scrivi il nuovo aggiornamento confermato dal campo..."
                aria-label="Testo aggiornamento in diretta"
                className="w-full p-3.5 rounded-xl bg-white dark:bg-[#1E1E1E] border border-black/10 dark:border-white/10 text-sm text-[#111111] dark:text-[#F5F5F5] focus:outline-none focus:ring-2 focus:ring-[#84CC16]/50 resize-y"
              />

              {liveError && (
                <p role="alert" className="text-xs font-medium text-[#EF4444]">
                  {liveError}
                </p>
              )}

              <div className="flex items-center justify-end gap-2">
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => setShowLiveComposer(false)}
                >
                  Annulla
                </Button>
                <Button type="submit" variant="primary" size="sm">
                  Pubblica aggiornamento
                </Button>
              </div>
            </form>
          )}

          {/* Vertical Chronological Timeline */}
          {article.liveUpdates && article.liveUpdates.length > 0 ? (
            <ol className="relative pl-5 space-y-5 before:content-[''] before:absolute before:left-[5px] before:top-2 before:bottom-2 before:w-px before:bg-black/10 dark:before:bg-white/15">
              {article.liveUpdates.map((update, idx) => (
                <li key={update.id} className="relative space-y-1">
                  <span
                    aria-hidden="true"
                    className={`absolute -left-5 top-1.5 w-2.5 h-2.5 rounded-full ring-4 ring-white/85 dark:ring-[#151515] ${
                      idx === 0
                        ? 'bg-[#EF4444]'
                        : 'bg-[#666666]/50 dark:bg-[#9A9A9A]/50'
                    }`}
                  />

                  <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
                    <span className="text-xs font-bold text-[#EF4444] tabular-nums-clean">
                      {formatTimeItalian(update.timestamp)}
                    </span>
                    {update.headline && (
                      <span className="text-sm font-bold text-[#111111] dark:text-[#F5F5F5]">
                        – {update.headline}
                      </span>
                    )}
                  </div>

                  <p className="text-sm leading-relaxed text-[#111111]/85 dark:text-[#F5F5F5]/85">
                    <InlineTickerText
                      text={update.text}
                      quotesMap={quotesMap}
                      onSelectTicker={handleSelectInlineTicker}
                    />
                  </p>
                </li>
              ))}
            </ol>
          ) : (
            <p className="text-sm text-[#666666] dark:text-[#9A9A9A]">
              In attesa di nuovi sviluppi in diretta dall’autore.
            </p>
          )}
        </section>
      )}

      {/* Live Thread End -> Directly Into Editorial Body */}

      {/* Structured Editorial Body — Native Apple SF Pro Reading Proportions */}
      <div className="max-w-3xl space-y-8">
        {article.sections.map((section) => {
          const sectionImageSrc = (section.imageUrl || section.image_url || '').trim();
          return (
            <section key={section.id} className="space-y-3.5">
              {section.heading && (
                <h2 className="text-xl sm:text-2xl font-bold tracking-[-0.015em] leading-snug text-[#111111] dark:text-[#F5F5F5]">
                  {section.heading}
                </h2>
              )}

              {section.content && (
                <div className="font-editorial-body space-y-4 text-[17px] leading-[1.65] tracking-[-0.005em] text-[#111111]/92 dark:text-[#F5F5F5]/92">
                  {section.content.split(/\n+/).map((paragraph, pIdx) => (
                    <p key={pIdx}>
                      <InlineTickerText
                        text={paragraph}
                        quotesMap={quotesMap}
                        onSelectTicker={handleSelectInlineTicker}
                      />
                    </p>
                  ))}
                </div>
              )}

              {sectionImageSrc && (
                <figure className="pt-2">
                  <div className="w-full rounded-2xl overflow-hidden border border-black/8 dark:border-white/10 bg-black/[0.03] dark:bg-white/[0.03] shadow-sm">
                    <SwissImage
                      src={sectionImageSrc}
                      alt={section.imageCaption || section.heading || article.title}
                      aspectClassName="aspect-[16/10]"
                      className="w-full rounded-2xl object-cover"
                    />
                  </div>
                  {section.imageCaption && (
                    <figcaption className="mt-2 px-1 text-xs sm:text-sm text-[#6E6E73] dark:text-[#8E8E93]">
                      {section.imageCaption}
                    </figcaption>
                  )}
                </figure>
              )}
            </section>
          );
        })}

        {/* Article Secondary Photo Gallery */}
        {galleryImages.length > 0 && (
          <section
            aria-label="Galleria fotografica"
            className="rounded-[24px] liquid-glass p-4 sm:p-5 space-y-3.5"
          >
            <div className="flex items-center justify-between gap-2 pb-3 border-b border-black/8 dark:border-white/10">
              <h2 className="text-sm sm:text-base font-bold text-[#111111] dark:text-[#F5F5F5] inline-flex items-center gap-2.5">
                <span className="w-7 h-7 rounded-[9px] bg-[#c4f82a]/30 dark:bg-[#c4f82a]/15 flex items-center justify-center shrink-0">
                  <Images
                    className="w-4 h-4 text-[#111111] dark:text-[#c4f82a]"
                    strokeWidth={2.2}
                  />
                </span>
                <span>Galleria fotografica</span>
              </h2>
              <span className="text-xs font-medium text-[#666666] dark:text-[#9A9A9A] tabular-nums-clean">
                {galleryImages.length} {galleryImages.length === 1 ? 'foto' : 'foto'}
              </span>
            </div>

            <div
              className={
                galleryImages.length === 1
                  ? 'grid grid-cols-1'
                  : 'grid grid-cols-2 sm:grid-cols-3 gap-2.5'
              }
            >
              {galleryImages.map((imgUrl, idx) => (
                <button
                  key={`${imgUrl}-${idx}`}
                  type="button"
                  onClick={() => setLightboxIndex(idx)}
                  aria-label={`Apri foto ${idx + 1} di ${galleryImages.length} a schermo intero`}
                  className={`group relative overflow-hidden rounded-2xl border border-black/10 dark:border-white/10 bg-black/[0.04] dark:bg-white/[0.04] text-left cursor-pointer focus:outline-none focus:ring-2 focus:ring-[#c4f82a] active:scale-[0.98] transition-all duration-200 ${
                    galleryImages.length === 1 ? 'aspect-[16/9]' : 'aspect-[4/3]'
                  }`}
                >
                  <img
                    src={imgUrl}
                    alt={`${article.title} — immagine ${idx + 1}`}
                    loading="lazy"
                    className="w-full h-full object-cover transition-transform duration-300 ease-out group-hover:scale-[1.04]"
                  />
                  <span
                    aria-hidden="true"
                    className="absolute top-2.5 right-2.5 w-8 h-8 rounded-full bg-black/55 backdrop-blur-md border border-white/15 text-white flex items-center justify-center opacity-85 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity duration-200"
                  >
                    <Maximize2 className="w-3.5 h-3.5 shrink-0" strokeWidth={2} />
                  </span>
                </button>
              ))}
            </div>
          </section>
        )}

        {/* Interactive Readers Poll (poll jsonb) */}
        {article.poll && article.poll.options.length >= 2 && (
          <section
            aria-label="Sondaggio lettori"
            className="rounded-3xl liquid-glass p-5 sm:p-6 space-y-4"
          >
            <div className="flex items-center justify-between gap-2 pb-3 border-b border-black/8 dark:border-white/10">
              <div className="flex items-center gap-2.5">
                <span className="w-7 h-7 rounded-[9px] bg-[#c4f82a] text-[#09090b] flex items-center justify-center shrink-0">
                  <BarChart3 className="w-4 h-4" strokeWidth={2.3} />
                </span>
                <div>
                  <h2 className="text-sm sm:text-base font-bold text-[#111111] dark:text-[#F5F5F5]">
                    Sondaggio lettori
                  </h2>
                  <p className="text-[11px] text-[#666666] dark:text-[#9A9A9A]">
                    Termometro della community · Vota un’opzione
                  </p>
                </div>
              </div>
              <span className="text-xs font-semibold text-[#666666] dark:text-[#9A9A9A] tabular-nums-clean">
                {totalPollVotes.toLocaleString('it-IT')}{' '}
                {totalPollVotes === 1 ? 'voto' : 'voti'}
              </span>
            </div>

            <p className="text-[16px] sm:text-[17px] font-bold tracking-[-0.015em] leading-snug text-[#111111] dark:text-[#F5F5F5]">
              {article.poll.question}
            </p>

            <div className="space-y-2.5">
              {article.poll.options.map((opt) => {
                const hasVoted = Boolean(pollVoteOptionId);
                const isSelected = pollVoteOptionId === opt.id;
                const pct =
                  totalPollVotes > 0 ? Math.round((opt.votes / totalPollVotes) * 100) : 0;

                if (!hasVoted) {
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => onVotePoll(article.id, opt.id)}
                      className="w-full min-h-[46px] px-4 py-2.5 rounded-full bg-black/[0.04] dark:bg-white/[0.06] border border-black/8 dark:border-white/10 hover:border-[#84CC16] dark:hover:border-[#c4f82a] text-left text-sm font-semibold text-[#111111] dark:text-[#F5F5F5] flex items-center justify-between gap-3 active:scale-[0.99] transition-all cursor-pointer"
                    >
                      <span>{opt.label}</span>
                      <span className="w-5 h-5 rounded-full border-2 border-black/20 dark:border-white/25 shrink-0" />
                    </button>
                  );
                }

                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => onVotePoll(article.id, opt.id)}
                    aria-pressed={isSelected}
                    className={`relative w-full min-h-[48px] px-4 py-2.5 rounded-2xl border overflow-hidden text-left transition-all cursor-pointer ${
                      isSelected
                        ? 'border-[#84CC16] dark:border-[#c4f82a] bg-black/[0.03] dark:bg-white/[0.04]'
                        : 'border-black/8 dark:border-white/10 bg-black/[0.02] dark:bg-white/[0.02]'
                    }`}
                  >
                    <div
                      aria-hidden="true"
                      className={`absolute inset-y-0 left-0 transition-all duration-500 ease-out ${
                        isSelected
                          ? 'bg-[#c4f82a]/45 dark:bg-[#c4f82a]/28'
                          : 'bg-[#c4f82a]/18 dark:bg-[#c4f82a]/12'
                      }`}
                      style={{ width: `${Math.max(4, pct)}%` }}
                    />
                    <div className="relative z-10 flex items-center justify-between gap-3">
                      <span className="text-sm font-semibold text-[#111111] dark:text-[#F5F5F5] inline-flex items-center gap-2">
                        {isSelected && (
                          <Check
                            className="w-4 h-4 text-[#3F6212] dark:text-[#c4f82a] shrink-0"
                            strokeWidth={2.5}
                          />
                        )}
                        <span>{opt.label}</span>
                      </span>
                      <span className="text-sm font-bold text-[#3F6212] dark:text-[#c4f82a] tabular-nums-clean shrink-0">
                        {pct}%
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          </section>
        )}

        {/* Verifiable "Fonti & Documenti Primari" Liquid Glass Box */}
        <section
          aria-label="Fonti e Documenti Primari"
          className="rounded-3xl liquid-glass p-5 sm:p-6 space-y-4"
        >
          <div className="flex items-center justify-between gap-2 pb-3 border-b border-black/8 dark:border-white/10">
            <h2 className="text-sm sm:text-base font-bold text-[#111111] dark:text-[#F5F5F5] inline-flex items-center gap-2.5">
              <span className="w-7 h-7 rounded-[9px] bg-[#BEF264]/35 dark:bg-[#BEF264]/15 flex items-center justify-center shrink-0">
                <FileText
                  className="w-4 h-4 text-[#111111] dark:text-[#BEF264]"
                  strokeWidth={2.25}
                />
              </span>
              <span>Fonti &amp; Documenti Primari</span>
            </h2>
            <span className="text-xs font-medium text-[#666666] dark:text-[#9A9A9A] tabular-nums-clean">
              {article.sources?.length ?? 0}{' '}
              {(article.sources?.length ?? 0) === 1 ? 'documento' : 'documenti'}
            </span>
          </div>

          {article.sources && article.sources.length > 0 ? (
            <ul className="space-y-2.5">
              {article.sources.map((src) => (
                <li key={src.id}>
                  <a
                    href={formatSafeHref(src.url)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="group flex items-center justify-between gap-3 p-3 rounded-2xl bg-black/[0.03] dark:bg-white/[0.04] border border-black/8 dark:border-white/10 hover:border-[#84CC16]/60 dark:hover:border-[#A3E635]/50 active:scale-[0.98] transition-all duration-150"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-[#111111] dark:text-[#F5F5F5] group-hover:underline decoration-[#84CC16] dark:decoration-[#A3E635] underline-offset-2 transition-colors truncate">
                        {src.label}
                      </p>
                      <p className="text-xs text-[#666666] dark:text-[#9A9A9A] truncate">
                        {src.url}
                      </p>
                    </div>
                    <ExternalLink
                      className="w-4 h-4 text-[#666666] group-hover:text-[#84CC16] dark:group-hover:text-[#A3E635] shrink-0"
                      strokeWidth={2.25}
                    />
                  </a>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-xs sm:text-sm text-[#666666] dark:text-[#9A9A9A]">
              Nessun documento esterno allegato dall’autore. I lettori possono segnalare la mancanza di riscontro utilizzando il pulsante qui sotto.
            </p>
          )}

          {/* Source Verification Buttons connected to Supabase public.article_source_votes */}
          <div className="pt-2 space-y-2">
            <div className="flex flex-wrap items-center gap-2.5">
              <Button
                variant={sourceVotesState.userVote === 'reliable' ? 'primary' : 'secondary'}
                size="md"
                onClick={() => void handleSourceVoteClick('reliable')}
                aria-pressed={sourceVotesState.userVote === 'reliable'}
                className="tabular-nums-clean"
              >
                <CheckCircle2 className="w-4 h-4 shrink-0" strokeWidth={2.1} />
                <span>Fonti attendibili</span>
                <span className="opacity-75">({sourceVotesState.reliableCount})</span>
              </Button>

              <Button
                variant={sourceVotesState.userVote === 'missing' ? 'danger' : 'secondary'}
                size="md"
                onClick={() => void handleSourceVoteClick('missing')}
                aria-pressed={sourceVotesState.userVote === 'missing'}
                className="tabular-nums-clean"
              >
                <AlertTriangle className="w-4 h-4 shrink-0" strokeWidth={2.1} />
                <span>Segnala mancanza di riscontro</span>
                <span className="opacity-75">({sourceVotesState.missingCount})</span>
              </Button>
            </div>

            {sourceVoteError && (
              <p
                role="alert"
                className="text-xs font-medium text-red-500 dark:text-red-400"
              >
                {sourceVoteError}
              </p>
            )}
          </div>
        </section>

        {/* Unified Local & Topic Tags */}
        <div className="pt-2 flex flex-wrap items-center gap-2">
          {article.localTags.map((loc) => {
            const cleanLoc = stripHashPrefix(loc);
            if (!cleanLoc) return null;
            return (
              <button
                key={`bottom-loc-${loc}`}
                type="button"
                onClick={() => onSelectTag(cleanLoc)}
                className="px-3.5 py-1.5 rounded-full bg-black/[0.04] dark:bg-white/[0.05] border border-black/10 dark:border-white/10 text-xs font-semibold text-[#111111] dark:text-zinc-100 hover:bg-[#c4f82a] hover:text-[#09090b] hover:border-transparent inline-flex items-center gap-1 active:scale-[0.96] transition-all duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] cursor-pointer"
              >
                <MapPin className="w-3 h-3 opacity-70" strokeWidth={2.25} />
                <span>{cleanLoc}</span>
              </button>
            );
          })}
          {article.tags.map((tag) => {
            const cleanTag = stripHashPrefix(tag);
            if (!cleanTag) return null;
            return (
              <button
                key={tag}
                type="button"
                onClick={() => onSelectTag(cleanTag)}
                className="px-3.5 py-1.5 rounded-full bg-black/[0.04] dark:bg-white/[0.05] border border-black/10 dark:border-white/10 text-xs font-semibold text-[#111111] dark:text-zinc-100 hover:bg-[#c4f82a] hover:text-[#09090b] hover:border-transparent active:scale-[0.96] transition-all duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] cursor-pointer"
              >
                {cleanTag}
              </button>
            );
          })}
        </div>

        {/* Interactive Action Buttons — Unified Pill Design System */}
        <div className="pt-6 border-t border-black/10 dark:border-white/10">
          <div className="flex flex-wrap items-center gap-2.5">
            <Button
              variant={isUpvoted ? 'primary' : 'secondary'}
              size="md"
              onClick={() => onToggleUseful(article.id)}
              aria-pressed={isUpvoted}
              className="tabular-nums-clean"
            >
              <Heart
                className="w-4 h-4"
                strokeWidth={2.1}
                fill={isUpvoted ? 'currentColor' : 'none'}
              />
              <span>Consiglia · {article.upvotes}</span>
            </Button>

            <Button
              variant={isSaved ? 'primary' : 'secondary'}
              size="md"
              onClick={() => onToggleSaved(article.id)}
              aria-pressed={isSaved}
            >
              <Bookmark
                className="w-4 h-4"
                strokeWidth={2.1}
                fill={isSaved ? 'currentColor' : 'none'}
              />
              <span>{isSaved ? 'Salvato' : 'Salva'}</span>
            </Button>

            <Button
              variant="secondary"
              size="md"
              onClick={() => setShareSheetOpen(true)}
            >
              <Share2 className="w-4 h-4" strokeWidth={2.1} />
              <span>Condividi &amp; Card Stampa</span>
            </Button>

            {canReport && (
              <Button
                variant="danger"
                size="md"
                onClick={() => setReportModalOpen(true)}
                className="ml-auto"
              >
                <Flag className="w-3.5 h-3.5" strokeWidth={2.1} />
                <span>Segnala notizia</span>
              </Button>
            )}
          </div>
        </div>
      </div>

      {/* Share Sheet & Instant 1080x1350 Press Card Modal */}
      <PressCardShareModal
        open={shareSheetOpen}
        article={article}
        onClose={() => setShareSheetOpen(false)}
      />

      {/* Discreet Article Report Modal */}
      {canReport && onReportArticle && (
        <ReportArticleModal
          open={reportModalOpen}
          article={article}
          onSubmit={onReportArticle}
          onClose={() => setReportModalOpen(false)}
        />
      )}

      {/* Fullscreen Photo Gallery Lightbox */}
      {lightboxIndex !== null && galleryImages[lightboxIndex] && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`Immagine ${lightboxIndex + 1} di ${galleryImages.length}`}
          onClick={() => setLightboxIndex(null)}
          className="fixed inset-0 z-[90] bg-black/92 backdrop-blur-xl flex flex-col items-center justify-between p-4 sm:p-6"
        >
          {/* Top Bar: Counter + Rounded-Full Close Button */}
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-5xl flex items-center justify-between gap-3"
          >
            <span className="px-3.5 py-1.5 rounded-full bg-white/[0.08] backdrop-blur-md border border-white/12 text-xs font-semibold text-zinc-100 tabular-nums-clean">
              {lightboxIndex + 1} / {galleryImages.length}
            </span>

            <IconButton
              type="button"
              variant="secondary"
              darkSurface
              size="md"
              onClick={() => setLightboxIndex(null)}
              aria-label="Chiudi galleria a schermo intero"
              title="Chiudi"
            >
              <X className="w-[18px] h-[18px] shrink-0" strokeWidth={2} />
            </IconButton>
          </div>

          {/* Centered Fullscreen Image */}
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative flex-1 w-full max-w-5xl flex items-center justify-center my-4 min-h-0"
          >
            {galleryImages.length > 1 && (
              <IconButton
                type="button"
                variant="secondary"
                darkSurface
                size="md"
                onClick={() =>
                  setLightboxIndex(
                    (lightboxIndex - 1 + galleryImages.length) % galleryImages.length
                  )
                }
                aria-label="Immagine precedente"
                className="hidden sm:flex absolute left-2 z-10 bg-black/55"
              >
                <ChevronLeft className="w-[18px] h-[18px] shrink-0" strokeWidth={2} />
              </IconButton>
            )}

            <img
              src={galleryImages[lightboxIndex]}
              alt={`${article.title} — immagine ${lightboxIndex + 1}`}
              className="max-h-[74vh] max-w-full w-auto h-auto object-contain rounded-[20px] border border-white/10 shadow-2xl select-none"
            />

            {galleryImages.length > 1 && (
              <IconButton
                type="button"
                variant="secondary"
                darkSurface
                size="md"
                onClick={() => setLightboxIndex((lightboxIndex + 1) % galleryImages.length)}
                aria-label="Immagine successiva"
                className="hidden sm:flex absolute right-2 z-10 bg-black/55"
              >
                <ChevronRight className="w-[18px] h-[18px] shrink-0" strokeWidth={2} />
              </IconButton>
            )}
          </div>

          {/* Mobile/Bottom Navigation Controls */}
          {galleryImages.length > 1 ? (
            <div
              onClick={(e) => e.stopPropagation()}
              className="flex items-center gap-3"
            >
              <IconButton
                type="button"
                variant="secondary"
                darkSurface
                size="md"
                onClick={() =>
                  setLightboxIndex(
                    (lightboxIndex - 1 + galleryImages.length) % galleryImages.length
                  )
                }
                aria-label="Immagine precedente"
              >
                <ChevronLeft className="w-[18px] h-[18px] shrink-0" strokeWidth={2} />
              </IconButton>

              <div className="flex items-center gap-1.5 px-2">
                {galleryImages.map((thumbUrl, idx) => (
                  <button
                    key={`lb-dot-${thumbUrl}-${idx}`}
                    type="button"
                    onClick={() => setLightboxIndex(idx)}
                    aria-label={`Vai alla foto ${idx + 1}`}
                    className={`h-2 rounded-full transition-all duration-200 cursor-pointer ${
                      idx === lightboxIndex
                        ? 'w-6 bg-[#c4f82a]'
                        : 'w-2 bg-white/35 hover:bg-white/60'
                    }`}
                  />
                ))}
              </div>

              <IconButton
                type="button"
                variant="secondary"
                darkSurface
                size="md"
                onClick={() => setLightboxIndex((lightboxIndex + 1) % galleryImages.length)}
                aria-label="Immagine successiva"
              >
                <ChevronRight className="w-[18px] h-[18px] shrink-0" strokeWidth={2} />
              </IconButton>
            </div>
          ) : (
            <div className="h-4" aria-hidden="true" />
          )}
        </div>
      )}
    </article>
  );
};
