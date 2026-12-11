import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  BadgeCheck,
  BarChart3,
  Bookmark,
  Check,
  CheckCircle2,
  ChevronDown,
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
import { PressCardShareModal } from './PressCardShareModal';

interface ArticleReaderViewProps {
  article: Article;
  currentUser: UserAccount | null;
  isUpvoted: boolean;
  isSaved: boolean;
  isAuthorFollowed: boolean;
  sourceVote?: SourceVote;
  votedNoteIds: string[];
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
  votedNoteIds,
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
  onAddContextNote,
  onToggleNoteHelpful,
  onRequireAuth,
}) => {
  // Share Sheet Modal state
  const [shareSheetOpen, setShareSheetOpen] = useState(false);

  // Slim expandable top pill for verified context notes
  const [expandedTopNote, setExpandedTopNote] = useState(false);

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
  const isAuthorSelf =
    currentUser?.id === article.authorId || currentUser?.id === article.coAuthor?.id;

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
    <article className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 pt-5 sm:pt-7 pb-28">
      {/* Top Distraction-Free Utility Row */}
      <div className="mb-6 flex items-center justify-between gap-3">
        <button
          type="button"
          onClick={onBack}
          className="min-h-[40px] pl-3 pr-4 rounded-[12px] liquid-glass text-sm font-semibold text-[#111111] dark:text-[#F5F5F5] inline-flex items-center gap-1.5 hover:opacity-85 active:scale-[0.97] transition-all cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4 shrink-0" strokeWidth={2.25} />
          <span>Prima Pagina</span>
        </button>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => onToggleSaved(article.id)}
            aria-label={isSaved ? 'Rimuovi dai salvati' : 'Salva articolo'}
            className={`w-10 h-10 rounded-[12px] flex items-center justify-center active:scale-[0.94] transition-all cursor-pointer ${
              isSaved
                ? 'bg-[#BEF264] text-[#111111] shadow-sm'
                : 'liquid-glass text-[#111111] dark:text-[#F5F5F5]'
            }`}
          >
            <Bookmark
              className="w-[18px] h-[18px]"
              strokeWidth={2.25}
              fill={isSaved ? 'currentColor' : 'none'}
            />
          </button>

          <button
            type="button"
            onClick={() => setShareSheetOpen(true)}
            aria-label="Condividi articolo e genera Card Stampa"
            className="w-10 h-10 rounded-[12px] liquid-glass text-[#111111] dark:text-[#F5F5F5] flex items-center justify-center hover:opacity-85 active:scale-[0.94] transition-all cursor-pointer"
          >
            <Share2 className="w-[18px] h-[18px]" strokeWidth={2.25} />
          </button>
        </div>
      </div>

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

          {article.localTags.map((loc) => (
            <button
              key={loc}
              type="button"
              onClick={() => onSelectTag(loc)}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-black/5 dark:bg-white/8 text-xs font-medium text-[#111111] dark:text-[#F5F5F5] hover:bg-[#BEF264] hover:text-[#111111] transition-colors cursor-pointer"
            >
              <MapPin className="w-3 h-3 opacity-75" strokeWidth={2.25} />
              <span>#{loc}</span>
            </button>
          ))}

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

        {/* Slim Single-Line Expandable Pill for Verified Context Note(s) */}
        {promotedNotes.length > 0 && (
          <div className="space-y-2">
            <button
              type="button"
              onClick={() => setExpandedTopNote((v) => !v)}
              aria-expanded={expandedTopNote}
              className="inline-flex items-center gap-2 max-w-full px-3 py-1.5 rounded-full bg-black/[0.05] dark:bg-white/[0.06] border border-black/8 dark:border-white/12 text-xs font-semibold text-[#111111] dark:text-[#F5F5F5] hover:border-[#84CC16]/50 dark:hover:border-[#BEF264]/45 active:scale-[0.98] transition-all cursor-pointer"
            >
              <ShieldCheck
                className="w-3.5 h-3.5 text-[#4D7C0F] dark:text-[#BEF264] shrink-0"
                strokeWidth={2.3}
              />
              <span className="truncate">
                {promotedNotes.length === 1
                  ? '1 Nota di contesto verificata · Tocca per leggere'
                  : `${promotedNotes.length} Note di contesto verificate · Tocca per leggere`}
              </span>
              <ChevronDown
                className={`w-3.5 h-3.5 opacity-70 shrink-0 transition-transform duration-200 ${
                  expandedTopNote ? 'rotate-180' : ''
                }`}
                strokeWidth={2.3}
              />
            </button>

            {expandedTopNote && (
              <div className="space-y-2.5 pt-0.5">
                {promotedNotes.map((note) => (
                  <div
                    key={`inline-verified-${note.id}`}
                    className="rounded-2xl border-l-2 border-[#BEF264] bg-black/[0.03] dark:bg-white/[0.04] border-y border-r border-black/8 dark:border-white/10 p-3.5 sm:p-4 space-y-2"
                  >
                    <p className="text-sm leading-relaxed text-[#111111]/90 dark:text-[#F5F5F5]/90">
                      {note.text}
                    </p>
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#666666] dark:text-[#9A9A9A]">
                      <button
                        type="button"
                        onClick={() => onOpenAuthor(note.authorId)}
                        className="hover:text-[#111111] dark:hover:text-[#F5F5F5] cursor-pointer"
                      >
                        Proposta da <strong className="font-semibold">{note.authorName}</strong> ({note.authorHandle}) · {note.helpfulCount} voti utili
                      </button>
                      {note.sourceUrl && (
                        <a
                          href={formatSafeHref(note.sourceUrl)}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 font-semibold text-[#3F6212] dark:text-[#BEF264] hover:underline"
                        >
                          <span>Verifica fonte</span>
                          <ExternalLink className="w-3 h-3" strokeWidth={2.25} />
                        </a>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        <p className="text-[17px] sm:text-[19px] leading-[1.55] tracking-[-0.005em] text-[#666666] dark:text-[#A1A1A6]">
          {article.summary}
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
                <span className="w-10 h-10 rounded-[12px] bg-[#111111] dark:bg-[#F5F5F5] text-white dark:text-[#111111] text-xs font-bold flex items-center justify-center shrink-0">
                  {getInitials(article.authorName)}
                </span>
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-[#111111] dark:text-[#F5F5F5] group-hover/author:underline decoration-[#84CC16] underline-offset-2 transition-colors inline-flex items-center gap-1 max-w-full">
                    <span className="truncate">{article.authorName}</span>
                    {article.authorVerified && (
                      <BadgeCheck
                        className="w-3.5 h-3.5 text-[#84CC16] dark:text-[#A3E635] shrink-0"
                        strokeWidth={2.25}
                      />
                    )}
                  </p>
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
                      <p className="text-sm font-semibold text-[#111111] dark:text-[#F5F5F5] group-hover/coauthor:underline decoration-[#84CC16] underline-offset-2 transition-colors inline-flex items-center gap-1 max-w-full">
                        <span className="truncate">{article.coAuthor.name}</span>
                        {article.coAuthor.verified && (
                          <BadgeCheck
                            className="w-3.5 h-3.5 text-[#84CC16] dark:text-[#A3E635] shrink-0"
                            strokeWidth={2.25}
                          />
                        )}
                      </p>
                      <p className="text-[11px] text-[#666666] dark:text-[#9A9A9A] truncate">
                        Co-autore · {article.coAuthor.handle}
                      </p>
                    </div>
                  </button>
                </>
              )}
            </div>

            <button
              type="button"
              onClick={() => onToggleFollowAuthor(article.authorId)}
              aria-pressed={isAuthorFollowed}
              className={`min-h-[34px] px-3 rounded-[10px] text-xs font-semibold inline-flex items-center gap-1 transition-colors cursor-pointer shrink-0 ${
                isAuthorFollowed
                  ? 'bg-[#BEF264] text-[#111111]'
                  : 'bg-[#111111] dark:bg-[#F5F5F5] text-white dark:text-[#111111] hover:opacity-90'
              }`}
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
            </button>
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

      {/* Scannable 2-Column "Dati Chiave" iOS Widget Grid Right Below Cover Image */}
      {article.facts && article.facts.length > 0 && (
        <section
          aria-label="In sintesi · Dati chiave"
          className="mb-8 max-w-3xl space-y-2.5"
        >
          <div className="flex items-center justify-between px-0.5">
            <h2 className="text-xs font-bold uppercase tracking-wider text-[#666666] dark:text-[#9A9A9A]">
              In sintesi · Dati chiave
            </h2>
            <span className="text-[11px] font-medium text-[#666666] dark:text-[#9A9A9A] tabular-nums-clean">
              {article.facts.length} punti
            </span>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            {article.facts.map((fact) => (
              <div
                key={fact.id}
                className="p-3 sm:p-3.5 rounded-2xl bg-black/5 dark:bg-white/[0.05] border border-black/5 dark:border-white/10 backdrop-blur-xl flex flex-col justify-between"
              >
                <p className="text-[11px] font-semibold uppercase tracking-wider text-[#111111] dark:text-[#F5F5F5] opacity-60 mb-1 truncate">
                  {fact.key}
                </p>
                <p className="text-[14px] sm:text-[15px] font-bold leading-snug text-[#111111] dark:text-[#F5F5F5]">
                  {renderHighlightedFactValue(fact.value)}
                </p>
              </div>
            ))}
          </div>
        </section>
      )}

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
              <button
                type="button"
                onClick={() => setShowLiveComposer((v) => !v)}
                className="min-h-[36px] px-3.5 rounded-full bg-[#EF4444] text-white text-xs font-semibold inline-flex items-center gap-1.5 shadow-sm hover:opacity-95 transition-opacity cursor-pointer"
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
                <button
                  type="button"
                  onClick={() => setShowLiveComposer(false)}
                  className="min-h-[38px] px-4 rounded-full bg-black/5 dark:bg-white/10 text-xs font-semibold text-[#111111] dark:text-[#F5F5F5] cursor-pointer"
                >
                  Annulla
                </button>
                <button
                  type="submit"
                  className="min-h-[38px] px-4 rounded-full bg-[#BEF264] text-[#111111] text-xs font-semibold cursor-pointer"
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
                    {update.text}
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
        {article.sections.map((section) => (
          <section key={section.id} className="space-y-3.5">
            {section.heading && (
              <h2 className="text-xl sm:text-2xl font-bold tracking-[-0.015em] leading-snug text-[#111111] dark:text-[#F5F5F5]">
                {section.heading}
              </h2>
            )}

            {section.content && (
              <div className="font-editorial-body space-y-4 text-[17px] leading-[1.65] tracking-[-0.005em] text-[#111111]/92 dark:text-[#F5F5F5]/92">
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

        {/* Noise-Free Civic Poll ("Termometro dei Lettori") */}
        {article.poll && article.poll.options.length >= 2 && (
          <section
            aria-label="Termometro dei Lettori"
            className="rounded-3xl liquid-glass p-5 sm:p-6 space-y-4"
          >
            <div className="flex items-center justify-between gap-2 pb-3 border-b border-black/8 dark:border-white/10">
              <div className="flex items-center gap-2.5">
                <span className="w-7 h-7 rounded-[9px] bg-[#BEF264] text-[#111111] flex items-center justify-center shrink-0">
                  <BarChart3 className="w-4 h-4" strokeWidth={2.3} />
                </span>
                <div>
                  <h2 className="text-sm sm:text-base font-bold text-[#111111] dark:text-[#F5F5F5]">
                    Termometro dei Lettori
                  </h2>
                  <p className="text-[11px] text-[#666666] dark:text-[#9A9A9A]">
                    Sondaggio civico · Senza commenti rumorosi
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
                      className="w-full min-h-[46px] px-4 py-2.5 rounded-2xl bg-black/[0.04] dark:bg-white/[0.06] border border-black/8 dark:border-white/10 hover:border-[#84CC16] dark:hover:border-[#BEF264] text-left text-sm font-semibold text-[#111111] dark:text-[#F5F5F5] flex items-center justify-between gap-3 active:scale-[0.99] transition-all cursor-pointer"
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
                        ? 'border-[#84CC16] dark:border-[#BEF264] bg-black/[0.03] dark:bg-white/[0.04]'
                        : 'border-black/8 dark:border-white/10 bg-black/[0.02] dark:bg-white/[0.02]'
                    }`}
                  >
                    <div
                      aria-hidden="true"
                      className={`absolute inset-y-0 left-0 transition-all duration-500 ease-out ${
                        isSelected
                          ? 'bg-[#BEF264]/45 dark:bg-[#BEF264]/28'
                          : 'bg-black/[0.06] dark:bg-white/[0.08]'
                      }`}
                      style={{ width: `${Math.max(4, pct)}%` }}
                    />
                    <div className="relative z-10 flex items-center justify-between gap-3">
                      <span className="text-sm font-semibold text-[#111111] dark:text-[#F5F5F5] inline-flex items-center gap-2">
                        {isSelected && (
                          <Check
                            className="w-4 h-4 text-[#3F6212] dark:text-[#BEF264] shrink-0"
                            strokeWidth={2.5}
                          />
                        )}
                        <span>{opt.label}</span>
                      </span>
                      <span className="text-sm font-bold text-[#111111] dark:text-[#BEF264] tabular-nums-clean shrink-0">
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
              Nessun documento esterno allegato dall’autore. I lettori possono segnalare la mancanza di riscontro o integrare fonti nelle Note di Contesto qui sotto.
            </p>
          )}

          {/* Unified Monochrome Glass Source Verification Pills (Subtle Lime Tint when Active) */}
          <div className="pt-2 flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => onVoteSource(article.id, 'trust')}
              aria-pressed={sourceVote === 'trust'}
              className={`min-h-[40px] px-4 rounded-[14px] text-xs sm:text-sm font-semibold inline-flex items-center gap-1.5 border active:scale-[0.98] transition-all duration-150 cursor-pointer tabular-nums-clean ${
                sourceVote === 'trust'
                  ? 'bg-[#D9F99D]/80 dark:bg-[#BEF264]/20 border-[#84CC16]/60 dark:border-[#A3E635]/50 text-[#111111] dark:text-[#BEF264] shadow-sm'
                  : 'bg-black/5 dark:bg-white/8 border-black/10 dark:border-white/12 text-[#111111] dark:text-[#F5F5F5] hover:bg-black/10 dark:hover:bg-white/14'
              }`}
            >
              <CheckCircle2
                className={`w-4 h-4 shrink-0 ${
                  sourceVote === 'trust'
                    ? 'text-[#4D7C0F] dark:text-[#BEF264]'
                    : 'text-[#666666] dark:text-[#9A9A9A]'
                }`}
                strokeWidth={2.25}
              />
              <span>✓ Fonti attendibili</span>
              <span className="opacity-75">({article.sourceTrustCount})</span>
            </button>

            <button
              type="button"
              onClick={() => onVoteSource(article.id, 'flag')}
              aria-pressed={sourceVote === 'flag'}
              className={`min-h-[40px] px-4 rounded-[14px] text-xs sm:text-sm font-semibold inline-flex items-center gap-1.5 border active:scale-[0.98] transition-all duration-150 cursor-pointer tabular-nums-clean ${
                sourceVote === 'flag'
                  ? 'bg-[#D9F99D]/80 dark:bg-[#BEF264]/20 border-[#84CC16]/60 dark:border-[#A3E635]/50 text-[#111111] dark:text-[#BEF264] shadow-sm'
                  : 'bg-black/5 dark:bg-white/8 border-black/10 dark:border-white/12 text-[#111111] dark:text-[#F5F5F5] hover:bg-black/10 dark:hover:bg-white/14'
              }`}
            >
              <AlertTriangle
                className={`w-4 h-4 shrink-0 ${
                  sourceVote === 'flag'
                    ? 'text-[#4D7C0F] dark:text-[#BEF264]'
                    : 'text-[#666666] dark:text-[#9A9A9A]'
                }`}
                strokeWidth={2.25}
              />
              <span>⚠ Segnala mancanza di riscontro</span>
              <span className="opacity-75">({article.sourceFlagCount})</span>
            </button>
          </div>
        </section>

        {/* Unified Monochrome Local & Topic Tags */}
        <div className="pt-2 flex flex-wrap items-center gap-2">
          {article.localTags.map((loc) => (
            <button
              key={`bottom-loc-${loc}`}
              type="button"
              onClick={() => onSelectTag(loc)}
              className="px-3.5 py-1.5 rounded-full bg-black/5 dark:bg-white/8 text-xs font-semibold text-[#111111] dark:text-[#F5F5F5] hover:bg-[#BEF264] hover:text-[#111111] inline-flex items-center gap-1 active:scale-[0.98] transition-all duration-150 cursor-pointer"
            >
              <MapPin className="w-3 h-3 opacity-70" strokeWidth={2.25} />
              <span>#{loc}</span>
            </button>
          ))}
          {article.tags.map((tag) => (
            <button
              key={tag}
              type="button"
              onClick={() => onSelectTag(tag)}
              className="px-3.5 py-1.5 rounded-full bg-black/5 dark:bg-white/8 text-xs font-semibold text-[#111111] dark:text-[#F5F5F5] hover:bg-[#BEF264] hover:text-[#111111] active:scale-[0.98] transition-all duration-150 cursor-pointer"
            >
              #{tag}
            </button>
          ))}
        </div>

        {/* Interactive Action Buttons — Rounded Squircle Style */}
        <div className="pt-6 border-t border-black/10 dark:border-white/10">
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => onToggleUseful(article.id)}
              aria-pressed={isUpvoted}
              className={`min-h-[44px] px-4 rounded-[14px] text-sm font-semibold inline-flex items-center gap-2 active:scale-[0.98] transition-all duration-150 cursor-pointer tabular-nums-clean ${
                isUpvoted
                  ? 'bg-[#BEF264] text-[#111111] shadow-sm'
                  : 'liquid-glass text-[#111111] dark:text-[#F5F5F5]'
              }`}
            >
              <Heart
                className="w-4 h-4"
                strokeWidth={2.25}
                fill={isUpvoted ? 'currentColor' : 'none'}
              />
              <span>Consiglia · {article.upvotes}</span>
            </button>

            <button
              type="button"
              onClick={() => onToggleSaved(article.id)}
              aria-pressed={isSaved}
              className={`min-h-[44px] px-4 rounded-[14px] text-sm font-semibold inline-flex items-center gap-2 active:scale-[0.98] transition-all duration-150 cursor-pointer ${
                isSaved
                  ? 'bg-[#111111] dark:bg-[#F5F5F5] text-white dark:text-[#111111] shadow-sm'
                  : 'liquid-glass text-[#111111] dark:text-[#F5F5F5]'
              }`}
            >
              <Bookmark
                className="w-4 h-4"
                strokeWidth={2.25}
                fill={isSaved ? 'currentColor' : 'none'}
              />
              <span>{isSaved ? 'Salvato' : 'Salva'}</span>
            </button>

            <button
              type="button"
              onClick={() => setShareSheetOpen(true)}
              className="min-h-[44px] px-4 rounded-[14px] liquid-glass text-sm font-semibold text-[#111111] dark:text-[#F5F5F5] inline-flex items-center gap-2 hover:opacity-85 active:scale-[0.98] transition-all duration-150 cursor-pointer"
            >
              <Share2 className="w-4 h-4" strokeWidth={2.25} />
              <span>Condividi &amp; Card Stampa</span>
            </button>
          </div>
        </div>

        {/* Community Context Notes Section */}
        <section className="pt-8 border-t border-black/10 dark:border-white/10 space-y-5">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="space-y-1">
              <h2 className="text-lg font-bold tracking-[-0.015em] text-[#111111] dark:text-[#F5F5F5] inline-flex items-center gap-2.5">
                <span className="w-7 h-7 rounded-[9px] bg-[#BEF264]/35 dark:bg-[#BEF264]/15 flex items-center justify-center shrink-0">
                  <ShieldCheck
                    className="w-4 h-4 text-[#111111] dark:text-[#BEF264]"
                    strokeWidth={2.25}
                  />
                </span>
                <span>Note di Contesto della Community</span>
              </h2>
              <p className="text-xs text-[#666666] dark:text-[#9A9A9A]">
                Precisazioni fattuali, fonti aggiuntive e contesto utile. Le note con almeno{' '}
                <strong>{COMMUNITY_NOTE_PROMOTE_THRESHOLD} voti «Utile e pertinente»</strong> vengono promosse in cima all’articolo.
              </p>
            </div>

            <button
              type="button"
              onClick={handleOpenNoteComposer}
              className="min-h-[40px] px-4 rounded-[14px] bg-[#BEF264] text-[#111111] text-xs sm:text-sm font-semibold inline-flex items-center gap-1.5 shadow-sm hover:opacity-95 active:scale-[0.98] transition-all cursor-pointer shrink-0"
            >
              <Plus className="w-4 h-4" strokeWidth={2.35} />
              <span>Proponi Nota di Contesto</span>
            </button>
          </div>

          {/* Propose Context Note Form */}
          {showNoteComposer && currentUser && (
            <form
              onSubmit={handleSubmitContextNote}
              className="rounded-3xl liquid-glass p-4 sm:p-5 space-y-3.5"
            >
              <div className="flex items-center gap-2 text-xs text-[#666666] dark:text-[#9A9A9A]">
                <span className="w-6 h-6 rounded-full bg-[#111111] dark:bg-[#F5F5F5] text-white dark:text-[#111111] text-[10px] font-bold flex items-center justify-center">
                  {getInitials(currentUser.name)}
                </span>
                <span>
                  Proponi una nota come{' '}
                  <strong className="text-[#111111] dark:text-[#F5F5F5]">
                    {currentUser.name}
                  </strong>{' '}
                  ({currentUser.handle})
                </span>
              </div>

              {sectionHeadings.length > 0 && (
                <div className="space-y-1">
                  <label
                    htmlFor="note-section-ref"
                    className="text-xs font-semibold text-[#666666] dark:text-[#9A9A9A]"
                  >
                    Sezione di riferimento (opzionale)
                  </label>
                  <select
                    id="note-section-ref"
                    value={noteSectionRef}
                    onChange={(e) => setNoteSectionRef(e.target.value)}
                    className="w-full min-h-[42px] px-3.5 rounded-xl bg-white/90 dark:bg-[#1A1A1A] border border-black/10 dark:border-white/10 text-sm text-[#111111] dark:text-[#F5F5F5] focus:outline-none focus:ring-2 focus:ring-[#84CC16]/50"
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
                className="w-full p-3.5 rounded-xl bg-white/90 dark:bg-[#1A1A1A] border border-black/10 dark:border-white/10 text-sm text-[#111111] dark:text-[#F5F5F5] placeholder:text-[#666666] dark:placeholder:text-[#9A9A9A] focus:outline-none focus:ring-2 focus:ring-[#84CC16]/50 resize-y"
              />

              <div className="relative flex items-center">
                <Link2 className="w-4 h-4 text-[#666666] absolute left-3.5 pointer-events-none" strokeWidth={2.25} />
                <input
                  type="url"
                  value={noteSourceUrl}
                  onChange={(e) => setNoteSourceUrl(e.target.value)}
                  placeholder="URL fonte a supporto (opzionale, es. https://www.istat.it/...)"
                  aria-label="URL fonte a supporto"
                  className="w-full min-h-[42px] pl-10 pr-3.5 rounded-xl bg-white/90 dark:bg-[#1A1A1A] border border-black/10 dark:border-white/10 text-xs sm:text-sm text-[#111111] dark:text-[#F5F5F5] placeholder:text-[#666666] focus:outline-none focus:ring-2 focus:ring-[#84CC16]/50"
                />
              </div>

              {noteError && (
                <p role="alert" className="text-xs font-medium text-[#EF4444]">
                  {noteError}
                </p>
              )}

              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowNoteComposer(false)}
                  className="min-h-[40px] px-4 rounded-full bg-black/5 dark:bg-white/10 text-xs sm:text-sm font-semibold text-[#111111] dark:text-[#F5F5F5] cursor-pointer"
                >
                  Annulla
                </button>
                <button
                  type="submit"
                  className="min-h-[40px] px-5 rounded-full bg-[#BEF264] text-[#111111] text-xs sm:text-sm font-semibold hover:opacity-95 transition-opacity cursor-pointer"
                >
                  Pubblica Nota di Contesto
                </button>
              </div>
            </form>
          )}

          {!currentUser && (
            <div className="rounded-2xl liquid-glass p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-start gap-3">
                <span className="w-9 h-9 rounded-[11px] bg-black/5 dark:bg-white/10 text-[#111111] dark:text-[#BEF264] flex items-center justify-center shrink-0">
                  <Lock className="w-4 h-4" strokeWidth={2.25} />
                </span>
                <div>
                  <p className="text-sm font-semibold text-[#111111] dark:text-[#F5F5F5]">
                    Contribuisci alla verifica collettiva
                  </p>
                  <p className="text-xs text-[#666666] dark:text-[#9A9A9A] mt-0.5">
                    Puoi votare le note già presenti subito. Accedi con il tuo account gratuito per proporre una nuova Nota di Contesto.
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() =>
                  onRequireAuth('Accedi per proporre una Nota di Contesto su Fonte Aperta')
                }
                className="min-h-[40px] px-4 rounded-full bg-[#111111] dark:bg-[#F5F5F5] text-white dark:text-[#111111] text-xs sm:text-sm font-semibold hover:opacity-90 transition-opacity cursor-pointer whitespace-nowrap shrink-0"
              >
                Accedi o registrati
              </button>
            </div>
          )}

          {sortedAllNotes.length === 0 ? (
            <p className="text-sm text-[#666666] dark:text-[#9A9A9A] px-1">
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
                    className={`rounded-2xl p-4 sm:p-5 space-y-3 border-y border-r border-black/8 dark:border-white/10 ${
                      isPromoted
                        ? 'border-l-2 border-l-[#BEF264] bg-black/[0.03] dark:bg-white/[0.04] backdrop-blur-2xl'
                        : 'border-l-2 border-l-black/15 dark:border-l-white/20 bg-black/[0.02] dark:bg-white/[0.03] backdrop-blur-xl'
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => onOpenAuthor(note.authorId)}
                        className="flex items-center gap-2 min-w-0 text-left group/noteauthor cursor-pointer"
                      >
                        <span className="w-7 h-7 rounded-[9px] bg-black/10 dark:bg-white/15 text-[#111111] dark:text-[#F5F5F5] text-[11px] font-bold flex items-center justify-center shrink-0">
                          {getInitials(note.authorName)}
                        </span>
                        <div className="min-w-0">
                          <p className="text-xs font-semibold text-[#111111] dark:text-[#F5F5F5] group-hover/noteauthor:underline decoration-[#84CC16] underline-offset-2 transition-colors inline-flex items-center gap-1 truncate">
                            <span>{note.authorName}</span>
                            {note.authorVerified && (
                              <BadgeCheck
                                className="w-3.5 h-3.5 text-[#84CC16] dark:text-[#A3E635]"
                                strokeWidth={2.25}
                              />
                            )}
                            <span className="font-normal text-[#666666] dark:text-[#9A9A9A]">
                              · {note.authorHandle}
                            </span>
                          </p>
                        </div>
                      </button>

                      <div className="flex items-center gap-2 shrink-0">
                        {isPromoted && (
                          <span className="px-2.5 py-0.5 rounded-full bg-[#BEF264] text-[#111111] text-[10px] font-bold inline-flex items-center gap-1">
                            <ShieldCheck className="w-3 h-3" strokeWidth={2.25} />
                            <span>Verificata</span>
                          </span>
                        )}
                        <span className="text-[11px] text-[#666666] dark:text-[#9A9A9A] tabular-nums-clean">
                          {formatRelativeTime(note.createdAt)}
                        </span>
                      </div>
                    </div>

                    {note.sectionRef && (
                      <p className="text-[11px] font-semibold text-[#666666] dark:text-[#9A9A9A]">
                        Sezione: «{note.sectionRef}»
                      </p>
                    )}

                    <p className="text-sm leading-relaxed text-[#111111]/90 dark:text-[#F5F5F5]/90">
                      {note.text}
                    </p>

                    <div className="pt-1 flex flex-wrap items-center justify-between gap-2.5">
                      <button
                        type="button"
                        onClick={() => onToggleNoteHelpful(article.id, note.id)}
                        aria-pressed={isHelpfulVoted}
                        className={`min-h-[36px] px-3.5 rounded-[12px] text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer tabular-nums-clean ${
                          isHelpfulVoted
                            ? 'bg-[#BEF264] text-[#111111] shadow-sm'
                            : 'bg-black/5 dark:bg-white/8 text-[#111111] dark:text-[#F5F5F5] hover:bg-black/10 dark:hover:bg-white/14'
                        }`}
                      >
                        <ThumbsUp
                          className="w-3.5 h-3.5"
                          strokeWidth={2.25}
                          fill={isHelpfulVoted ? 'currentColor' : 'none'}
                        />
                        <span>Utile e pertinente · {note.helpfulCount}</span>
                      </button>

                      {note.sourceUrl && (
                        <a
                          href={formatSafeHref(note.sourceUrl)}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-xs font-semibold text-[#3F6212] dark:text-[#A3E635] inline-flex items-center gap-1 hover:underline"
                        >
                          <span>Fonte allegata</span>
                          <ExternalLink className="w-3.5 h-3.5" strokeWidth={2.25} />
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

      {/* Share Sheet & Instant 1080x1350 Press Card Modal */}
      <PressCardShareModal
        open={shareSheetOpen}
        article={article}
        onClose={() => setShareSheetOpen(false)}
      />
    </article>
  );
};
