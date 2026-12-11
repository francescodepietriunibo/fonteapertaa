import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  BadgeCheck,
  Bookmark,
  Check,
  CheckCircle2,
  Clock,
  ExternalLink,
  FileText,
  Heart,
  Link2,
  Lock,
  MapPin,
  Plus,
  Radio,
  Share2,
  ShieldCheck,
  ThumbsUp,
  UserCheck,
  UserPlus,
} from 'lucide-react';
import { Article, SourceVote, UserAccount } from '../types';
import {
  formatFullTimestamp,
  formatRelativeTime,
  formatTimeItalian,
  getInitials,
} from '../utils/dateUtils';
import { SwissImage } from './SwissImage';

interface ArticleReaderViewProps {
  article: Article;
  currentUser: UserAccount | null;
  isUpvoted: boolean;
  isSaved: boolean;
  isAuthorFollowed: boolean;
  sourceVote?: SourceVote;
  votedNoteIds: string[];
  onBack: () => void;
  onSelectTag: (tag: string) => void;
  onOpenAuthor: (authorId: string) => void;
  onToggleFollowAuthor: (authorId: string) => void;
  onToggleUseful: (articleId: string) => void;
  onToggleSaved: (articleId: string) => void;
  onVoteSource: (articleId: string, vote: SourceVote) => void;
  onAddLiveUpdate: (articleId: string, headline: string, text: string) => void;
  onAddContextNote: (
    articleId: string,
    author: UserAccount,
    text: string,
    sectionRef?: string,
    sourceUrl?: string
  ) => void;
  onToggleNoteHelpful: (articleId: string, noteId: string) => void;
  onRequireAuth: (reason: string) => void;
}

const COMMUNITY_NOTE_PROMOTE_THRESHOLD = 3;

export const ArticleReaderView: React.FC<ArticleReaderViewProps> = ({
  article,
  currentUser,
  isUpvoted,
  isSaved,
  isAuthorFollowed,
  sourceVote,
  votedNoteIds,
  onBack,
  onSelectTag,
  onOpenAuthor,
  onToggleFollowAuthor,
  onToggleUseful,
  onToggleSaved,
  onVoteSource,
  onAddLiveUpdate,
  onAddContextNote,
  onToggleNoteHelpful,
  onRequireAuth,
}) => {
  // Share state
  const [shareFeedback, setShareFeedback] = useState<string | null>(null);

  // Live update composer state (visible when logged-in user is author of a flash article)
  const [showLiveComposer, setShowLiveComposer] = useState(false);
  const [liveHeadline, setLiveHeadline] = useState('');
  const [liveText, setLiveText] = useState('');
  const [liveError, setLiveError] = useState<string | null>(null);

  // Community Context Note composer state
  const [showNoteComposer, setShowNoteComposer] = useState(false);
  const [noteText, setNoteText] = useState('');
  const [noteSectionRef, setNoteSectionRef] = useState('');
  const [noteSourceUrl, setNoteSourceUrl] = useState('');
  const [noteError, setNoteError] = useState<string | null>(null);

  const isFlash = article.format === 'flash';
  const isAuthorSelf = currentUser?.id === article.authorId;

  const sectionHeadings = useMemo(
    () =>
      article.sections
        .map((sec) => sec.heading?.trim())
        .filter((h): h is string => Boolean(h)),
    [article.sections]
  );

  const promotedNotes = useMemo(
    () =>
      article.contextNotes
        .filter((n) => n.helpfulCount >= COMMUNITY_NOTE_PROMOTE_THRESHOLD)
        .sort((a, b) => b.helpfulCount - a.helpfulCount || b.createdAt - a.createdAt),
    [article.contextNotes]
  );

  const sortedAllNotes = useMemo(
    () =>
      [...article.contextNotes].sort(
        (a, b) => b.helpfulCount - a.helpfulCount || b.createdAt - a.createdAt
      ),
    [article.contextNotes]
  );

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

  const handleOpenNoteComposer = () => {
    if (!currentUser) {
      onRequireAuth('Accedi per proporre una Nota di Contesto su Fonte Aperta');
      return;
    }
    setShowNoteComposer((prev) => !prev);
  };

  const handleSubmitContextNote = (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser) {
      onRequireAuth('Accedi per proporre una Nota di Contesto su Fonte Aperta');
      return;
    }
    if (!noteText.trim()) {
      setNoteError('Scrivi il testo della nota di contesto prima di inviare.');
      return;
    }
    onAddContextNote(
      article.id,
      currentUser,
      noteText,
      noteSectionRef || undefined,
      noteSourceUrl || undefined
    );
    setNoteText('');
    setNoteSectionRef('');
    setNoteSourceUrl('');
    setNoteError(null);
    setShowNoteComposer(false);
  };

  const formatSafeHref = (rawUrl: string): string => {
    const trimmed = rawUrl.trim();
    if (/^https?:\/\//i.test(trimmed)) return trimmed;
    return `https://${trimmed}`;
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

          {article.localTags.map((loc) => (
            <button
              key={loc}
              type="button"
              onClick={() => onSelectTag(loc)}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-black/5 dark:bg-white/10 text-xs font-medium text-[#1D1D1F] dark:text-[#F5F5F7] hover:text-[#FF3B30] transition-colors cursor-pointer"
            >
              <MapPin className="w-3 h-3 text-[#FF3B30] dark:text-[#FF453A]" />
              <span>#{loc}</span>
            </button>
          ))}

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

        {/* Clickable Author Glass Header Strip + Follow CTA */}
        <div className="pt-2 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => onOpenAuthor(article.authorId)}
              className="flex items-center gap-3 text-left group/author cursor-pointer min-w-0"
            >
              <span className="w-11 h-11 rounded-full bg-[#1D1D1F] dark:bg-[#F5F5F7] text-white dark:text-[#000000] text-sm font-bold flex items-center justify-center shrink-0">
                {getInitials(article.authorName)}
              </span>
              <div className="min-w-0">
                <p className="text-sm font-semibold text-[#1D1D1F] dark:text-[#F5F5F7] group-hover/author:text-[#007AFF] dark:group-hover/author:text-[#0A84FF] transition-colors inline-flex items-center gap-1.5 max-w-full">
                  <span className="truncate">{article.authorName}</span>
                  {article.authorVerified && (
                    <BadgeCheck className="w-4 h-4 text-[#007AFF] dark:text-[#0A84FF] shrink-0" />
                  )}
                </p>
                <p className="text-xs text-[#6E6E73] dark:text-[#8E8E93] truncate">
                  {article.authorRole} · {article.authorHandle}
                </p>
              </div>
            </button>

            <button
              type="button"
              onClick={() => onToggleFollowAuthor(article.authorId)}
              aria-pressed={isAuthorFollowed}
              className={`min-h-[34px] px-3 rounded-full text-xs font-semibold inline-flex items-center gap-1 transition-colors cursor-pointer shrink-0 ${
                isAuthorFollowed
                  ? 'bg-black/8 dark:bg-white/14 text-[#1D1D1F] dark:text-[#F5F5F7]'
                  : 'bg-[#007AFF]/12 dark:bg-[#0A84FF]/20 text-[#007AFF] dark:text-[#0A84FF] hover:bg-[#007AFF] hover:text-white'
              }`}
            >
              {isAuthorFollowed ? (
                <>
                  <UserCheck className="w-3.5 h-3.5" />
                  <span>Seguito</span>
                </>
              ) : (
                <>
                  <UserPlus className="w-3.5 h-3.5" />
                  <span>Segui</span>
                </>
              )}
            </button>
          </div>

          <span className="text-xs font-medium text-[#6E6E73] dark:text-[#8E8E93] tabular-nums-clean">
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

      {/* Promoted Community Context Note(s) Pinned at Top of Article */}
      {promotedNotes.length > 0 && (
        <section
          aria-label="Nota di Contesto Verificata dai Lettori"
          className="mb-8 max-w-3xl space-y-3"
        >
          {promotedNotes.map((note) => (
            <div
              key={`promoted-${note.id}`}
              className="rounded-2xl p-4 sm:p-5 backdrop-blur-2xl bg-[#007AFF]/[0.07] dark:bg-[#0A84FF]/[0.14] border border-[#007AFF]/30 dark:border-[#0A84FF]/35 shadow-sm space-y-2.5"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#007AFF] dark:text-[#0A84FF]">
                  <ShieldCheck className="w-4 h-4 shrink-0" />
                  <span>Nota di Contesto Verificata dai Lettori</span>
                </span>
                <span className="text-[11px] font-semibold text-[#007AFF] dark:text-[#0A84FF] tabular-nums-clean">
                  {note.helpfulCount} lettori la ritengono utile
                </span>
              </div>

              {note.sectionRef && (
                <p className="text-[11px] font-semibold text-[#6E6E73] dark:text-[#A1A1A6]">
                  Riferita a: «{note.sectionRef}»
                </p>
              )}

              <p className="text-sm sm:text-[15px] leading-relaxed text-[#1D1D1F] dark:text-[#F5F5F7]">
                {note.text}
              </p>

              <div className="pt-1 flex flex-wrap items-center justify-between gap-2 text-xs">
                <button
                  type="button"
                  onClick={() => onOpenAuthor(note.authorId)}
                  className="text-[#6E6E73] dark:text-[#A1A1A6] hover:text-[#007AFF] dark:hover:text-[#0A84FF] transition-colors cursor-pointer"
                >
                  Proposta da <strong className="font-semibold">{note.authorName}</strong> (
                  {note.authorHandle})
                </button>

                {note.sourceUrl && (
                  <a
                    href={formatSafeHref(note.sourceUrl)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 font-semibold text-[#007AFF] dark:text-[#0A84FF] hover:underline"
                  >
                    <span>Verifica fonte</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                )}
              </div>
            </div>
          ))}
        </section>
      )}

      {/* Live Thread (Aggiornamenti in Diretta) for Flash Articles */}
      {isFlash && (
        <section
          aria-label="Aggiornamenti in diretta"
          className="mb-9 max-w-3xl rounded-3xl liquid-glass p-4 sm:p-6 space-y-4"
        >
          <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-black/5 dark:border-white/10">
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-[#FF3B30] dark:bg-[#FF453A] animate-pulse shrink-0" />
              <h2 className="text-sm sm:text-base font-bold text-[#1D1D1F] dark:text-[#F5F5F7]">
                Aggiornamenti in Diretta · Live Thread
              </h2>
            </div>

            {isAuthorSelf && (
              <button
                type="button"
                onClick={() => setShowLiveComposer((v) => !v)}
                className="min-h-[36px] px-3.5 rounded-full bg-[#FF3B30] dark:bg-[#FF453A] text-white text-xs font-semibold inline-flex items-center gap-1.5 shadow-sm hover:opacity-95 transition-opacity cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Aggiungi aggiornamento in diretta</span>
              </button>
            )}
          </div>

          {/* Author Inline Live Update Composer */}
          {isAuthorSelf && showLiveComposer && (
            <form
              onSubmit={handlePublishLiveUpdate}
              className="rounded-2xl bg-white/80 dark:bg-[#161618] border border-[#FF3B30]/25 p-4 space-y-3"
            >
              <p className="text-xs font-semibold text-[#FF3B30] dark:text-[#FF453A]">
                Nuovo dispaccio in tempo reale ({formatTimeItalian(Date.now())})
              </p>

              <input
                type="text"
                value={liveHeadline}
                onChange={(e) => setLiveHeadline(e.target.value)}
                placeholder="Titolo breve aggiornamento (opzionale, es. Nuova nota RFI...)"
                aria-label="Titolo aggiornamento in diretta"
                className="w-full min-h-[42px] px-3.5 rounded-xl bg-white dark:bg-[#1C1C1E] border border-black/10 dark:border-white/10 text-sm font-medium text-[#1D1D1F] dark:text-[#F5F5F7] focus:outline-none focus:ring-2 focus:ring-[#FF3B30]/40"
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
                className="w-full p-3.5 rounded-xl bg-white dark:bg-[#1C1C1E] border border-black/10 dark:border-white/10 text-sm text-[#1D1D1F] dark:text-[#F5F5F7] focus:outline-none focus:ring-2 focus:ring-[#FF3B30]/40 resize-y"
              />

              {liveError && (
                <p role="alert" className="text-xs font-medium text-[#FF3B30] dark:text-[#FF453A]">
                  {liveError}
                </p>
              )}

              <div className="flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowLiveComposer(false)}
                  className="min-h-[38px] px-4 rounded-full bg-black/5 dark:bg-white/10 text-xs font-semibold text-[#1D1D1F] dark:text-[#F5F5F7] cursor-pointer"
                >
                  Annulla
                </button>
                <button
                  type="submit"
                  className="min-h-[38px] px-4 rounded-full bg-[#FF3B30] dark:bg-[#FF453A] text-white text-xs font-semibold cursor-pointer"
                >
                  Pubblica aggiornamento
                </button>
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
                    className={`absolute -left-5 top-1.5 w-2.5 h-2.5 rounded-full ring-4 ring-white/80 dark:ring-[#1C1C1E] ${
                      idx === 0
                        ? 'bg-[#FF3B30] dark:bg-[#FF453A]'
                        : 'bg-[#6E6E73]/50 dark:bg-[#8E8E93]/50'
                    }`}
                  />

                  <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
                    <span className="text-xs font-bold text-[#FF3B30] dark:text-[#FF453A] tabular-nums-clean">
                      {formatTimeItalian(update.timestamp)}
                    </span>
                    {update.headline && (
                      <span className="text-sm font-bold text-[#1D1D1F] dark:text-[#F5F5F7]">
                        – {update.headline}
                      </span>
                    )}
                  </div>

                  <p className="text-sm leading-relaxed text-[#1D1D1F]/85 dark:text-[#F5F5F7]/85">
                    {update.text}
                  </p>
                </li>
              ))}
            </ol>
          ) : (
            <p className="text-sm text-[#6E6E73] dark:text-[#8E8E93]">
              In attesa di nuovi sviluppi in diretta dall’autore.
            </p>
          )}
        </section>
      )}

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

      {/* Structured Editorial Body — Dual-Font Reading Experience (Newsreader Serif) */}
      <div className="max-w-3xl space-y-8">
        {article.sections.map((section) => (
          <section key={section.id} className="space-y-3.5">
            {section.heading && (
              <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-[#1D1D1F] dark:text-[#F5F5F7]">
                {section.heading}
              </h2>
            )}

            {section.content && (
              <div className="font-editorial-body space-y-4 text-[17px] leading-[1.75] text-[#1D1D1F]/92 dark:text-[#F5F5F7]/92">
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

        {/* Verifiable "Fonti & Documenti Primari" Liquid Glass Box */}
        <section
          aria-label="Fonti e Documenti Primari"
          className="rounded-3xl liquid-glass p-5 sm:p-6 space-y-4"
        >
          <div className="flex items-center justify-between gap-2 pb-3 border-b border-black/5 dark:border-white/10">
            <h2 className="text-sm sm:text-base font-bold text-[#1D1D1F] dark:text-[#F5F5F7] inline-flex items-center gap-2">
              <FileText className="w-4 h-4 text-[#007AFF] dark:text-[#0A84FF]" />
              <span>Fonti &amp; Documenti Primari</span>
            </h2>
            <span className="text-xs font-medium text-[#6E6E73] dark:text-[#8E8E93] tabular-nums-clean">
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
                    className="group flex items-center justify-between gap-3 p-3 rounded-2xl bg-white/75 dark:bg-white/[0.04] border border-black/5 dark:border-white/10 hover:border-[#007AFF]/40 active:scale-[0.98] transition-all duration-150"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-[#1D1D1F] dark:text-[#F5F5F7] group-hover:text-[#007AFF] dark:group-hover:text-[#0A84FF] transition-colors truncate">
                        {src.label}
                      </p>
                      <p className="text-xs text-[#6E6E73] dark:text-[#8E8E93] truncate">
                        {src.url}
                      </p>
                    </div>
                    <ExternalLink className="w-4 h-4 text-[#6E6E73] group-hover:text-[#007AFF] dark:group-hover:text-[#0A84FF] shrink-0" />
                  </a>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-xs sm:text-sm text-[#6E6E73] dark:text-[#8E8E93]">
              Nessun documento esterno allegato dall’autore. I lettori possono segnalare la mancanza di riscontro o integrare fonti nelle Note di Contesto qui sotto.
            </p>
          )}

          {/* Community Source Verification Controls */}
          <div className="pt-2 flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => onVoteSource(article.id, 'trust')}
              aria-pressed={sourceVote === 'trust'}
              className={`min-h-[40px] px-4 rounded-full text-xs sm:text-sm font-semibold inline-flex items-center gap-1.5 active:scale-[0.98] transition-all duration-150 cursor-pointer tabular-nums-clean ${
                sourceVote === 'trust'
                  ? 'bg-emerald-600 dark:bg-emerald-500 text-white shadow-sm'
                  : 'bg-emerald-500/10 dark:bg-emerald-400/15 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-500/20'
              }`}
            >
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>✓ Fonti attendibili</span>
              <span className="opacity-85">({article.sourceTrustCount})</span>
            </button>

            <button
              type="button"
              onClick={() => onVoteSource(article.id, 'flag')}
              aria-pressed={sourceVote === 'flag'}
              className={`min-h-[40px] px-4 rounded-full text-xs sm:text-sm font-semibold inline-flex items-center gap-1.5 active:scale-[0.98] transition-all duration-150 cursor-pointer tabular-nums-clean ${
                sourceVote === 'flag'
                  ? 'bg-amber-600 dark:bg-amber-500 text-white shadow-sm'
                  : 'bg-amber-500/10 dark:bg-amber-400/15 text-amber-800 dark:text-amber-300 hover:bg-amber-500/20'
              }`}
            >
              <AlertTriangle className="w-4 h-4 shrink-0" />
              <span>⚠ Segnala mancanza di riscontro</span>
              <span className="opacity-85">({article.sourceFlagCount})</span>
            </button>
          </div>
        </section>

        {/* Clickable Local & Topic Tags */}
        <div className="pt-2 flex flex-wrap items-center gap-2">
          {article.localTags.map((loc) => (
            <button
              key={`bottom-loc-${loc}`}
              type="button"
              onClick={() => onSelectTag(loc)}
              className="px-3.5 py-1.5 rounded-full liquid-glass text-xs font-semibold text-[#FF3B30] dark:text-[#FF453A] inline-flex items-center gap-1 hover:opacity-80 active:scale-[0.98] transition-all duration-150 cursor-pointer"
            >
              <MapPin className="w-3 h-3" />
              <span>#{loc}</span>
            </button>
          ))}
          {article.tags.map((tag) => (
            <button
              key={tag}
              type="button"
              onClick={() => onSelectTag(tag)}
              className="px-3.5 py-1.5 rounded-full liquid-glass text-xs font-semibold text-[#1D1D1F] dark:text-[#F5F5F7] hover:text-[#007AFF] dark:hover:text-[#0A84FF] active:scale-[0.98] transition-all duration-150 cursor-pointer"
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
              className={`min-h-[44px] px-5 rounded-full text-sm font-semibold inline-flex items-center gap-2 active:scale-[0.98] transition-all duration-150 cursor-pointer tabular-nums-clean ${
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
              className={`min-h-[44px] px-5 rounded-full text-sm font-semibold inline-flex items-center gap-2 active:scale-[0.98] transition-all duration-150 cursor-pointer ${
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
              className="min-h-[44px] px-5 rounded-full liquid-glass text-sm font-semibold text-[#1D1D1F] dark:text-[#F5F5F7] inline-flex items-center gap-2 hover:opacity-85 active:scale-[0.98] transition-all duration-150 cursor-pointer"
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

        {/* Community Context Notes Section (replaces generic comments) */}
        <section className="pt-8 border-t border-black/10 dark:border-white/10 space-y-5">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="space-y-1">
              <h2 className="text-lg font-bold text-[#1D1D1F] dark:text-[#F5F5F7] inline-flex items-center gap-2">
                <ShieldCheck className="w-5 h-5 text-[#007AFF] dark:text-[#0A84FF]" />
                <span>Note di Contesto della Community</span>
              </h2>
              <p className="text-xs text-[#6E6E73] dark:text-[#8E8E93]">
                Precisazioni fattuali, fonti aggiuntive e contesto utile. Le note con almeno{' '}
                <strong>{COMMUNITY_NOTE_PROMOTE_THRESHOLD} voti «Utile e pertinente»</strong> vengono promosse in cima all’articolo.
              </p>
            </div>

            <button
              type="button"
              onClick={handleOpenNoteComposer}
              className="min-h-[40px] px-4 rounded-full bg-[#007AFF] dark:bg-[#0A84FF] text-white text-xs sm:text-sm font-semibold inline-flex items-center gap-1.5 shadow-sm hover:opacity-95 transition-opacity cursor-pointer shrink-0"
            >
              <Plus className="w-4 h-4" />
              <span>Proponi Nota di Contesto</span>
            </button>
          </div>

          {/* Propose Context Note Form */}
          {showNoteComposer && currentUser && (
            <form
              onSubmit={handleSubmitContextNote}
              className="rounded-3xl liquid-glass p-4 sm:p-5 space-y-3.5"
            >
              <div className="flex items-center gap-2 text-xs text-[#6E6E73] dark:text-[#8E8E93]">
                <span className="w-6 h-6 rounded-full bg-[#007AFF] dark:bg-[#0A84FF] text-white text-[10px] font-bold flex items-center justify-center">
                  {getInitials(currentUser.name)}
                </span>
                <span>
                  Proponi una nota come{' '}
                  <strong className="text-[#1D1D1F] dark:text-[#F5F5F7]">
                    {currentUser.name}
                  </strong>{' '}
                  ({currentUser.handle})
                </span>
              </div>

              {sectionHeadings.length > 0 && (
                <div className="space-y-1">
                  <label
                    htmlFor="note-section-ref"
                    className="text-xs font-semibold text-[#6E6E73] dark:text-[#8E8E93]"
                  >
                    Sezione di riferimento (opzionale)
                  </label>
                  <select
                    id="note-section-ref"
                    value={noteSectionRef}
                    onChange={(e) => setNoteSectionRef(e.target.value)}
                    className="w-full min-h-[42px] px-3.5 rounded-xl bg-white/85 dark:bg-[#161618] border border-black/10 dark:border-white/10 text-sm text-[#1D1D1F] dark:text-[#F5F5F7] focus:outline-none focus:ring-2 focus:ring-[#007AFF]/40"
                  >
                    <option value="">Articolo nel suo complesso</option>
                    {sectionHeadings.map((heading) => (
                      <option key={heading} value={heading}>
                        {heading}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <textarea
                rows={3}
                value={noteText}
                onChange={(e) => {
                  setNoteText(e.target.value);
                  if (noteError) setNoteError(null);
                }}
                placeholder="Aggiungi un dato verificabile, una precisazione tecnica o un aggiornamento di contesto..."
                aria-label="Testo della Nota di Contesto"
                className="w-full p-3.5 rounded-xl bg-white/85 dark:bg-[#161618] border border-black/10 dark:border-white/10 text-sm text-[#1D1D1F] dark:text-[#F5F5F7] placeholder:text-[#6E6E73] dark:placeholder:text-[#8E8E93] focus:outline-none focus:ring-2 focus:ring-[#007AFF]/40 resize-y"
              />

              <div className="relative flex items-center">
                <Link2 className="w-4 h-4 text-[#6E6E73] absolute left-3.5 pointer-events-none" />
                <input
                  type="url"
                  value={noteSourceUrl}
                  onChange={(e) => setNoteSourceUrl(e.target.value)}
                  placeholder="URL fonte a supporto (opzionale, es. https://www.istat.it/...)"
                  aria-label="URL fonte a supporto"
                  className="w-full min-h-[42px] pl-10 pr-3.5 rounded-xl bg-white/85 dark:bg-[#161618] border border-black/10 dark:border-white/10 text-xs sm:text-sm text-[#1D1D1F] dark:text-[#F5F5F7] placeholder:text-[#6E6E73] focus:outline-none focus:ring-2 focus:ring-[#007AFF]/40"
                />
              </div>

              {noteError && (
                <p role="alert" className="text-xs font-medium text-[#FF3B30] dark:text-[#FF453A]">
                  {noteError}
                </p>
              )}

              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowNoteComposer(false)}
                  className="min-h-[40px] px-4 rounded-full bg-black/5 dark:bg-white/10 text-xs sm:text-sm font-semibold text-[#1D1D1F] dark:text-[#F5F5F7] cursor-pointer"
                >
                  Annulla
                </button>
                <button
                  type="submit"
                  className="min-h-[40px] px-5 rounded-full bg-[#007AFF] dark:bg-[#0A84FF] text-white text-xs sm:text-sm font-semibold hover:opacity-95 transition-opacity cursor-pointer"
                >
                  Pubblica Nota di Contesto
                </button>
              </div>
            </form>
          )}

          {!currentUser && (
            <div className="rounded-2xl liquid-glass p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-start gap-3">
                <span className="w-9 h-9 rounded-full bg-[#007AFF]/12 dark:bg-[#0A84FF]/20 text-[#007AFF] dark:text-[#0A84FF] flex items-center justify-center shrink-0">
                  <Lock className="w-4 h-4" />
                </span>
                <div>
                  <p className="text-sm font-semibold text-[#1D1D1F] dark:text-[#F5F5F7]">
                    Contribuisci alla verifica collettiva
                  </p>
                  <p className="text-xs text-[#6E6E73] dark:text-[#8E8E93] mt-0.5">
                    Puoi votare le note già presenti subito. Accedi con il tuo account gratuito per proporre una nuova Nota di Contesto.
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() =>
                  onRequireAuth('Accedi per proporre una Nota di Contesto su Fonte Aperta')
                }
                className="min-h-[40px] px-4 rounded-full bg-[#1D1D1F] dark:bg-[#F5F5F7] text-white dark:text-[#000000] text-xs sm:text-sm font-semibold hover:opacity-90 transition-opacity cursor-pointer whitespace-nowrap shrink-0"
              >
                Accedi o registrati
              </button>
            </div>
          )}

          {sortedAllNotes.length === 0 ? (
            <p className="text-sm text-[#6E6E73] dark:text-[#8E8E93] px-1">
              Ancora nessuna Nota di Contesto per questo articolo. Proponi la prima per arricchire la lettura.
            </p>
          ) : (
            <ul className="space-y-3">
              {sortedAllNotes.map((note) => {
                const isHelpfulVoted = votedNoteIds.includes(note.id);
                const isPromoted = note.helpfulCount >= COMMUNITY_NOTE_PROMOTE_THRESHOLD;

                return (
                  <li
                    key={note.id}
                    className={`rounded-2xl p-4 sm:p-5 space-y-3 ${
                      isPromoted
                        ? 'backdrop-blur-2xl bg-[#007AFF]/[0.05] dark:bg-[#0A84FF]/[0.1] border border-[#007AFF]/25 dark:border-[#0A84FF]/30'
                        : 'liquid-glass'
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => onOpenAuthor(note.authorId)}
                        className="flex items-center gap-2 min-w-0 text-left group/noteauthor cursor-pointer"
                      >
                        <span className="w-7 h-7 rounded-full bg-black/10 dark:bg-white/15 text-[#1D1D1F] dark:text-[#F5F5F7] text-[11px] font-bold flex items-center justify-center shrink-0">
                          {getInitials(note.authorName)}
                        </span>
                        <div className="min-w-0">
                          <p className="text-xs font-semibold text-[#1D1D1F] dark:text-[#F5F5F7] group-hover/noteauthor:text-[#007AFF] dark:group-hover/noteauthor:text-[#0A84FF] transition-colors inline-flex items-center gap-1 truncate">
                            <span>{note.authorName}</span>
                            {note.authorVerified && (
                              <BadgeCheck className="w-3.5 h-3.5 text-[#007AFF] dark:text-[#0A84FF]" />
                            )}
                            <span className="font-normal text-[#6E6E73] dark:text-[#8E8E93]">
                              · {note.authorHandle}
                            </span>
                          </p>
                        </div>
                      </button>

                      <div className="flex items-center gap-2 shrink-0">
                        {isPromoted && (
                          <span className="px-2.5 py-0.5 rounded-full bg-[#007AFF]/14 dark:bg-[#0A84FF]/25 text-[#007AFF] dark:text-[#0A84FF] text-[10px] font-bold inline-flex items-center gap-1">
                            <ShieldCheck className="w-3 h-3" />
                            <span>Promossa in cima</span>
                          </span>
                        )}
                        <span className="text-[11px] text-[#6E6E73] dark:text-[#8E8E93] tabular-nums-clean">
                          {formatRelativeTime(note.createdAt)}
                        </span>
                      </div>
                    </div>

                    {note.sectionRef && (
                      <p className="text-[11px] font-semibold text-[#6E6E73] dark:text-[#8E8E93]">
                        Sezione: «{note.sectionRef}»
                      </p>
                    )}

                    <p className="text-sm leading-relaxed text-[#1D1D1F]/90 dark:text-[#F5F5F7]/90">
                      {note.text}
                    </p>

                    <div className="pt-1 flex flex-wrap items-center justify-between gap-2.5">
                      <button
                        type="button"
                        onClick={() => onToggleNoteHelpful(article.id, note.id)}
                        aria-pressed={isHelpfulVoted}
                        className={`min-h-[36px] px-3.5 rounded-full text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer tabular-nums-clean ${
                          isHelpfulVoted
                            ? 'bg-[#007AFF] dark:bg-[#0A84FF] text-white shadow-sm'
                            : 'bg-black/5 dark:bg-white/10 text-[#1D1D1F] dark:text-[#F5F5F7] hover:bg-black/10 dark:hover:bg-white/15'
                        }`}
                      >
                        <ThumbsUp className="w-3.5 h-3.5" />
                        <span>Utile e pertinente · {note.helpfulCount}</span>
                      </button>

                      {note.sourceUrl && (
                        <a
                          href={formatSafeHref(note.sourceUrl)}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-xs font-semibold text-[#007AFF] dark:text-[#0A84FF] inline-flex items-center gap-1 hover:underline"
                        >
                          <span>Fonte allegata</span>
                          <ExternalLink className="w-3.5 h-3.5" />
                        </a>
                      )}
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      </div>
    </article>
  );
};
