import React, { useState } from 'react';
import {
  ArrowLeft,
  BadgeCheck,
  Bookmark,
  Check,
  Clock,
  Heart,
  Lock,
  MessageCircle,
  Radio,
  Share2,
} from 'lucide-react';
import { Article, UserAccount } from '../types';
import {
  formatFullTimestamp,
  formatRelativeTime,
  getInitials,
} from '../utils/dateUtils';
import { SwissImage } from './SwissImage';

interface ArticleReaderViewProps {
  article: Article;
  currentUser: UserAccount | null;
  isUpvoted: boolean;
  isSaved: boolean;
  onBack: () => void;
  onSelectTag: (tag: string) => void;
  onToggleUseful: (articleId: string) => void;
  onToggleSaved: (articleId: string) => void;
  onAddComment: (articleId: string, author: UserAccount, text: string) => void;
  onRequireAuth: (reason: string) => void;
}

export const ArticleReaderView: React.FC<ArticleReaderViewProps> = ({
  article,
  currentUser,
  isUpvoted,
  isSaved,
  onBack,
  onSelectTag,
  onToggleUseful,
  onToggleSaved,
  onAddComment,
  onRequireAuth,
}) => {
  const [commentText, setCommentText] = useState('');
  const [commentError, setCommentError] = useState<string | null>(null);
  const [shareFeedback, setShareFeedback] = useState<string | null>(null);

  const isFlash = article.format === 'flash';

  const handleShare = async () => {
    const shareUrl = `${window.location.origin}${window.location.pathname}#articolo-${article.id}`;
    const shareData = {
      title: `${article.title} — Fonte Aperta`,
      text: article.summary,
      url: shareUrl,
    };

    try {
      if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
        await navigator.share(shareData);
        setShareFeedback('Articolo condiviso');
      } else if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(`${article.title} — ${shareUrl}`);
        setShareFeedback('Link copiato negli appunti');
      } else {
        setShareFeedback('Link pronto nella barra indirizzi');
      }
    } catch (err) {
      if ((err as Error)?.name !== 'AbortError') {
        try {
          await navigator.clipboard?.writeText(`${article.title} — ${shareUrl}`);
          setShareFeedback('Link copiato negli appunti');
        } catch {
          setShareFeedback('Condivisione non disponibile');
        }
      }
    } finally {
      window.setTimeout(() => setShareFeedback(null), 2800);
    }
  };

  const handleSubmitComment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser) {
      onRequireAuth('Accedi per commentare su Fonte Aperta');
      return;
    }
    if (!commentText.trim()) {
      setCommentError('Scrivi un commento prima di pubblicare.');
      return;
    }
    onAddComment(article.id, currentUser, commentText);
    setCommentText('');
    setCommentError(null);
  };

  return (
    <article className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 pt-5 sm:pt-7 pb-14">
      {/* Top Distraction-Free Utility Row */}
      <div className="mb-6 flex items-center justify-between gap-3">
        <button
          type="button"
          onClick={onBack}
          className="min-h-[40px] pl-3 pr-4 rounded-full liquid-glass text-sm font-medium text-[#1D1D1F] dark:text-[#F5F5F7] inline-flex items-center gap-1.5 hover:opacity-85 transition-opacity cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4 shrink-0" />
          <span>Prima Pagina</span>
        </button>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => onToggleSaved(article.id)}
            aria-label={isSaved ? 'Rimuovi dai salvati' : 'Salva articolo'}
            className={`min-w-[40px] min-h-[40px] rounded-full flex items-center justify-center transition-colors cursor-pointer ${
              isSaved
                ? 'bg-[#007AFF] dark:bg-[#0A84FF] text-white'
                : 'liquid-glass text-[#1D1D1F] dark:text-[#F5F5F7]'
            }`}
          >
            <Bookmark className="w-4 h-4" fill={isSaved ? 'currentColor' : 'none'} />
          </button>

          <button
            type="button"
            onClick={() => void handleShare()}
            aria-label="Condividi articolo"
            className="min-w-[40px] min-h-[40px] rounded-full liquid-glass text-[#1D1D1F] dark:text-[#F5F5F7] flex items-center justify-center hover:opacity-85 transition-opacity cursor-pointer"
          >
            {shareFeedback ? (
              <Check className="w-4 h-4 text-[#007AFF] dark:text-[#0A84FF]" />
            ) : (
              <Share2 className="w-4 h-4" />
            )}
          </button>
        </div>
      </div>

      {/* Editorial Header */}
      <header className="max-w-3xl space-y-4">
        <div className="flex flex-wrap items-center gap-2.5">
          {isFlash ? (
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#FF3B30]/12 dark:bg-[#FF453A]/20 text-[#FF3B30] dark:text-[#FF453A] text-xs font-semibold">
              <Radio className="w-3.5 h-3.5" />
              <span>{article.isLive ? 'Notizia in diretta' : 'Ultima ora'}</span>
            </span>
          ) : (
            <span className="inline-flex items-center px-3 py-1 rounded-full bg-[#007AFF]/12 dark:bg-[#0A84FF]/20 text-[#007AFF] dark:text-[#0A84FF] text-xs font-semibold">
              Approfondimento
            </span>
          )}

          <span className="text-xs sm:text-sm font-medium text-[#6E6E73] dark:text-[#8E8E93] inline-flex items-center gap-1.5 tabular-nums-clean">
            <Clock className="w-3.5 h-3.5" />
            {isFlash
              ? formatRelativeTime(article.publishedAt)
              : `${article.readMinutes ?? 5} min di lettura`}
          </span>
        </div>

        <h1 className="text-3xl sm:text-[42px] font-bold tracking-tight text-[#1D1D1F] dark:text-[#F5F5F7] leading-[1.12] text-balance">
          {article.title}
        </h1>

        <p className="text-base sm:text-xl leading-relaxed text-[#6E6E73] dark:text-[#A1A1A6]">
          {article.summary}
        </p>

        {/* Author Glass Header Strip */}
        <div className="pt-2 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <span className="w-11 h-11 rounded-full bg-[#1D1D1F] dark:bg-[#F5F5F7] text-white dark:text-[#000000] text-sm font-bold flex items-center justify-center shrink-0">
              {getInitials(article.authorName)}
            </span>
            <div>
              <p className="text-sm font-semibold text-[#1D1D1F] dark:text-[#F5F5F7] inline-flex items-center gap-1.5">
                <span>{article.authorName}</span>
                {article.authorVerified && (
                  <BadgeCheck className="w-4 h-4 text-[#007AFF] dark:text-[#0A84FF]" />
                )}
              </p>
              <p className="text-xs text-[#6E6E73] dark:text-[#8E8E93]">
                {article.authorRole} · {article.authorHandle}
              </p>
            </div>
          </div>

          <span className="text-xs font-medium text-[#6E6E73] dark:text-[#8E8E93] tabular-nums-clean">
            {formatFullTimestamp(article.publishedAt)}
          </span>
        </div>
      </header>

      {/* Hero Photo */}
      <figure className="mt-7 mb-8">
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

      {/* Optional Compact "In Sintesi / Scheda Dati" Liquid Glass Box */}
      {article.facts && article.facts.length > 0 && (
        <section
          aria-label="In sintesi"
          className="mb-9 max-w-3xl rounded-2xl liquid-glass p-4 sm:p-5"
        >
          <div className="flex items-center justify-between pb-3 mb-2 border-b border-black/5 dark:border-white/10">
            <h2 className="text-sm font-bold text-[#1D1D1F] dark:text-[#F5F5F7]">
              In sintesi · Dati chiave
            </h2>
            <span className="text-xs text-[#6E6E73] dark:text-[#8E8E93] tabular-nums-clean">
              {article.facts.length} punti
            </span>
          </div>

          <dl className="divide-y divide-black/5 dark:divide-white/10">
            {article.facts.map((fact) => (
              <div
                key={fact.id}
                className="py-2.5 grid grid-cols-1 sm:grid-cols-12 gap-1 sm:gap-4 items-baseline"
              >
                <dt className="sm:col-span-4 text-xs sm:text-sm font-medium text-[#6E6E73] dark:text-[#8E8E93]">
                  {fact.key}
                </dt>
                <dd className="sm:col-span-8 text-sm font-semibold text-[#1D1D1F] dark:text-[#F5F5F7] leading-snug">
                  {fact.value}
                </dd>
              </div>
            ))}
          </dl>
        </section>
      )}

      {/* Structured Editorial Body */}
      <div className="max-w-3xl space-y-8">
        {article.sections.map((section) => (
          <section key={section.id} className="space-y-3.5">
            {section.heading && (
              <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-[#1D1D1F] dark:text-[#F5F5F7]">
                {section.heading}
              </h2>
            )}

            {section.content && (
              <div className="space-y-4 text-[16px] sm:text-[17px] leading-[1.8] text-[#1D1D1F]/90 dark:text-[#F5F5F7]/90">
                {section.content.split(/\n+/).map((paragraph, pIdx) => (
                  <p key={pIdx}>{paragraph}</p>
                ))}
              </div>
            )}

            {section.imageUrl && (
              <figure className="pt-2">
                <div className="rounded-2xl overflow-hidden border border-black/5 dark:border-white/10 shadow-sm">
                  <SwissImage
                    src={section.imageUrl}
                    alt={section.imageCaption || section.heading || article.title}
                    aspectClassName="aspect-[16/10]"
                    className="rounded-2xl"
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
        ))}

        {/* Clickable Tags */}
        <div className="pt-4 flex flex-wrap items-center gap-2">
          {article.tags.map((tag) => (
            <button
              key={tag}
              type="button"
              onClick={() => onSelectTag(tag)}
              className="px-3.5 py-1.5 rounded-full liquid-glass text-xs font-semibold text-[#1D1D1F] dark:text-[#F5F5F7] hover:text-[#007AFF] dark:hover:text-[#0A84FF] transition-colors cursor-pointer"
            >
              #{tag}
            </button>
          ))}
        </div>

        {/* Interactive Action Pills */}
        <div className="pt-6 border-t border-black/10 dark:border-white/10">
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => onToggleUseful(article.id)}
              aria-pressed={isUpvoted}
              className={`min-h-[44px] px-5 rounded-full text-sm font-semibold inline-flex items-center gap-2 transition-colors cursor-pointer tabular-nums-clean ${
                isUpvoted
                  ? 'bg-[#007AFF] dark:bg-[#0A84FF] text-white shadow-sm'
                  : 'liquid-glass text-[#1D1D1F] dark:text-[#F5F5F7]'
              }`}
            >
              <Heart className="w-4 h-4" fill={isUpvoted ? 'currentColor' : 'none'} />
              <span>Consiglia · {article.upvotes}</span>
            </button>

            <button
              type="button"
              onClick={() => onToggleSaved(article.id)}
              aria-pressed={isSaved}
              className={`min-h-[44px] px-5 rounded-full text-sm font-semibold inline-flex items-center gap-2 transition-colors cursor-pointer ${
                isSaved
                  ? 'bg-[#1D1D1F] dark:bg-[#F5F5F7] text-white dark:text-[#000000] shadow-sm'
                  : 'liquid-glass text-[#1D1D1F] dark:text-[#F5F5F7]'
              }`}
            >
              <Bookmark className="w-4 h-4" fill={isSaved ? 'currentColor' : 'none'} />
              <span>{isSaved ? 'Salvato' : 'Salva'}</span>
            </button>

            <button
              type="button"
              onClick={() => void handleShare()}
              className="min-h-[44px] px-5 rounded-full liquid-glass text-sm font-semibold text-[#1D1D1F] dark:text-[#F5F5F7] inline-flex items-center gap-2 hover:opacity-85 transition-opacity cursor-pointer"
            >
              {shareFeedback ? (
                <Check className="w-4 h-4 text-[#007AFF] dark:text-[#0A84FF]" />
              ) : (
                <Share2 className="w-4 h-4" />
              )}
              <span>{shareFeedback ? 'Copiato' : 'Condividi'}</span>
            </button>
          </div>

          {shareFeedback && (
            <p role="status" className="mt-2.5 text-xs font-medium text-[#007AFF] dark:text-[#0A84FF]">
              {shareFeedback}
            </p>
          )}
        </div>

        {/* Reader Comments Section (Requires Login to Post) */}
        <section className="pt-8 border-t border-black/10 dark:border-white/10 space-y-5">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold text-[#1D1D1F] dark:text-[#F5F5F7] inline-flex items-center gap-2">
              <MessageCircle className="w-4 h-4 text-[#007AFF] dark:text-[#0A84FF]" />
              <span>Commenti dei lettori</span>
            </h2>
            <span className="text-xs font-medium text-[#6E6E73] dark:text-[#8E8E93] tabular-nums-clean">
              {article.comments.length}{' '}
              {article.comments.length === 1 ? 'commento' : 'commenti'}
            </span>
          </div>

          {currentUser ? (
            <form
              onSubmit={handleSubmitComment}
              className="rounded-2xl liquid-glass p-4 sm:p-5 space-y-3"
            >
              <div className="flex items-center gap-2 text-xs text-[#6E6E73] dark:text-[#8E8E93]">
                <span className="w-6 h-6 rounded-full bg-[#007AFF] dark:bg-[#0A84FF] text-white text-[10px] font-bold flex items-center justify-center">
                  {getInitials(currentUser.name)}
                </span>
                <span>
                  Commenta come{' '}
                  <strong className="text-[#1D1D1F] dark:text-[#F5F5F7]">
                    {currentUser.name}
                  </strong>{' '}
                  ({currentUser.handle})
                </span>
              </div>

              <textarea
                rows={3}
                value={commentText}
                onChange={(e) => {
                  setCommentText(e.target.value);
                  if (commentError) setCommentError(null);
                }}
                placeholder="Condividi un’osservazione, una segnalazione sul campo o una fonte..."
                aria-label="Scrivi un commento"
                className="w-full p-3.5 rounded-xl bg-white/80 dark:bg-[#161618] border border-black/10 dark:border-white/10 text-sm text-[#1D1D1F] dark:text-[#F5F5F7] placeholder:text-[#6E6E73] dark:placeholder:text-[#8E8E93] focus:outline-none focus:ring-2 focus:ring-[#007AFF]/40 resize-y"
              />

              {commentError && (
                <p role="alert" className="text-xs font-medium text-[#FF3B30] dark:text-[#FF453A]">
                  {commentError}
                </p>
              )}

              <div className="flex justify-end">
                <button
                  type="submit"
                  className="min-h-[42px] px-5 rounded-full bg-[#007AFF] dark:bg-[#0A84FF] text-white text-sm font-semibold hover:opacity-95 transition-opacity cursor-pointer"
                >
                  Pubblica commento
                </button>
              </div>
            </form>
          ) : (
            <div className="rounded-2xl liquid-glass p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-start gap-3">
                <span className="w-9 h-9 rounded-full bg-[#007AFF]/12 dark:bg-[#0A84FF]/20 text-[#007AFF] dark:text-[#0A84FF] flex items-center justify-center shrink-0">
                  <Lock className="w-4 h-4" />
                </span>
                <div>
                  <p className="text-sm font-semibold text-[#1D1D1F] dark:text-[#F5F5F7]">
                    Partecipa alla discussione
                  </p>
                  <p className="text-xs text-[#6E6E73] dark:text-[#8E8E93] mt-0.5">
                    La lettura è sempre libera. Per pubblicare un commento accedi con il tuo account gratuito Fonte Aperta.
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => onRequireAuth('Accedi per commentare su Fonte Aperta')}
                className="min-h-[42px] px-5 rounded-full bg-[#007AFF] dark:bg-[#0A84FF] text-white text-sm font-semibold hover:opacity-95 transition-opacity cursor-pointer whitespace-nowrap shrink-0"
              >
                Accedi o registrati
              </button>
            </div>
          )}

          {article.comments.length === 0 ? (
            <p className="text-sm text-[#6E6E73] dark:text-[#8E8E93] px-1">
              Ancora nessun commento. Avvia tu la conversazione.
            </p>
          ) : (
            <ul className="space-y-3">
              {article.comments.map((comment) => (
                <li key={comment.id} className="rounded-2xl liquid-glass p-4 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="w-7 h-7 rounded-full bg-black/10 dark:bg-white/15 text-[#1D1D1F] dark:text-[#F5F5F7] text-[11px] font-bold flex items-center justify-center shrink-0">
                        {getInitials(comment.authorName)}
                      </span>
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-[#1D1D1F] dark:text-[#F5F5F7] inline-flex items-center gap-1 truncate">
                          <span>{comment.authorName}</span>
                          {comment.authorVerified && (
                            <BadgeCheck className="w-3.5 h-3.5 text-[#007AFF] dark:text-[#0A84FF]" />
                          )}
                          <span className="font-normal text-[#6E6E73] dark:text-[#8E8E93]">
                            · {comment.authorHandle}
                          </span>
                        </p>
                      </div>
                    </div>

                    <span className="text-[11px] text-[#6E6E73] dark:text-[#8E8E93] shrink-0 tabular-nums-clean">
                      {formatRelativeTime(comment.createdAt)}
                    </span>
                  </div>

                  <p className="text-sm leading-relaxed text-[#1D1D1F]/90 dark:text-[#F5F5F7]/90">
                    {comment.text}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </article>
  );
};
