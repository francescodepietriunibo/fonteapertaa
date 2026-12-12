import React, { useEffect, useMemo } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  Award,
  Bell,
  BellRing,
  ChevronRight,
  MapPin,
  Radio,
  UserCheck,
  UserPlus,
  X,
} from 'lucide-react';
import { Article, UserAccount, UserRole } from '../types';
import { formatRelativeTime } from '../utils/dateUtils';
import { RoleBadge } from './RoleBadge';
import { SwissImage } from './SwissImage';
import { UserAvatar } from './UserAvatar';

interface AuthorProfileModalProps {
  authorId: string | null;
  articles: Article[];
  users: UserAccount[];
  followedAuthorIds: string[];
  emailAlertAuthorIds: string[];
  onToggleFollow: (authorId: string) => void;
  onToggleEmailAlert: (authorId: string) => void;
  onOpenArticle: (articleId: string) => void;
  onClose: () => void;
}

interface ResolvedAuthor {
  id: string;
  name: string;
  handle: string;
  role: string;
  accountRole: UserRole;
  verified: boolean;
  baseFollowers: number;
  avatarUrl?: string;
  avatarGradient?: string;
}

export const AuthorProfileModal: React.FC<AuthorProfileModalProps> = ({
  authorId,
  articles,
  users,
  followedAuthorIds,
  emailAlertAuthorIds,
  onToggleFollow,
  onToggleEmailAlert,
  onOpenArticle,
  onClose,
}) => {
  useEffect(() => {
    if (!authorId) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [authorId, onClose]);

  const authoredArticles = useMemo(() => {
    if (!authorId) return [];
    return articles
      .filter((a) => a.authorId === authorId || a.coAuthor?.id === authorId)
      .sort((a, b) => b.publishedAt - a.publishedAt);
  }, [articles, authorId]);

  const resolvedAuthor = useMemo<ResolvedAuthor | null>(() => {
    if (!authorId) return null;

    const registered = users.find((u) => u.id === authorId);
    if (registered) {
      return {
        id: registered.id,
        name: registered.name,
        handle: registered.handle,
        role: registered.role,
        accountRole: registered.accountRole,
        verified: registered.verified,
        baseFollowers: 0,
        avatarUrl: registered.avatarUrl,
        avatarGradient: registered.avatarGradient,
      };
    }

    const fromArticle = authoredArticles[0];
    if (fromArticle) {
      if (fromArticle.coAuthor && fromArticle.coAuthor.id === authorId) {
        return {
          id: fromArticle.coAuthor.id,
          name: fromArticle.coAuthor.name,
          handle: fromArticle.coAuthor.handle,
          role: fromArticle.coAuthor.role,
          accountRole: fromArticle.coAuthor.accountRole ?? 'reader',
          verified: Boolean(fromArticle.coAuthor.verified),
          baseFollowers: 0,
          avatarUrl: fromArticle.coAuthor.avatarUrl,
          avatarGradient: fromArticle.coAuthor.avatarGradient,
        };
      }
      return {
        id: fromArticle.authorId,
        name: fromArticle.authorName,
        handle: fromArticle.authorHandle,
        role: fromArticle.authorRole,
        accountRole: fromArticle.authorAccountRole,
        verified: Boolean(fromArticle.authorVerified),
        baseFollowers: 0,
        avatarUrl: fromArticle.authorAvatarUrl,
      };
    }

    return null;
  }, [authorId, users, authoredArticles]);

  const expertiseBadges = useMemo(() => {
    if (!authorId) return [];
    const topicCounts = new Map<string, number>();
    const localCounts = new Map<string, number>();

    authoredArticles.forEach((article) => {
      article.tags.forEach((tag) => {
        topicCounts.set(tag, (topicCounts.get(tag) ?? 0) + 1);
      });
      article.localTags.forEach((loc) => {
        if (loc !== 'Italia') {
          localCounts.set(loc, (localCounts.get(loc) ?? 0) + 1);
        }
      });
    });

    const badges: { label: string; kind: 'topic' | 'local' }[] = [];

    const sortedTopics = Array.from(topicCounts.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 3);
    sortedTopics.forEach(([tag]) => {
      badges.push({ label: tag, kind: 'topic' });
    });

    const sortedLocals = Array.from(localCounts.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 2);
    if (sortedLocals.length > 0) {
      badges.push({
        label: `Cronaca Locale · ${sortedLocals[0][0]}`,
        kind: 'local',
      });
    }

    if (badges.length === 0) {
      badges.push({ label: 'Contributore Community', kind: 'topic' });
    }

    return badges;
  }, [authorId, authoredArticles]);

  const totalUpvotes = useMemo(
    () => authoredArticles.reduce((acc, art) => acc + art.upvotes, 0),
    [authoredArticles]
  );

  const isFollowing = resolvedAuthor
    ? followedAuthorIds.includes(resolvedAuthor.id)
    : false;
  const isEmailAlertActive = resolvedAuthor
    ? emailAlertAuthorIds.includes(resolvedAuthor.id)
    : false;
  const followerCount = resolvedAuthor
    ? resolvedAuthor.baseFollowers + (isFollowing ? 1 : 0)
    : 0;

  return (
    <AnimatePresence>
      {authorId && resolvedAuthor && (
        <motion.div
          role="dialog"
          aria-modal="true"
          aria-labelledby="author-profile-title"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18 }}
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/50 backdrop-blur-md"
          onClick={(e) => {
            if (e.target === e.currentTarget) onClose();
          }}
        >
          <motion.div
            initial={{ opacity: 0, y: 26, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 18, scale: 0.97 }}
            transition={{ type: 'spring', stiffness: 380, damping: 32 }}
            className="w-full sm:max-w-xl max-h-[90dvh] flex flex-col rounded-t-3xl sm:rounded-3xl liquid-glass-sheet overflow-hidden pb-safe"
          >
        {/* Native iOS Bottom Sheet Grabber Handle */}
        <div className="pt-2.5 pb-1 flex justify-center shrink-0">
          <span
            aria-hidden="true"
            className="w-10 h-1.5 rounded-full bg-black/15 dark:bg-white/25"
          />
        </div>

        {/* Top Sheet Header */}
        <div className="px-5 pt-2.5 pb-4 border-b border-black/5 dark:border-white/10 flex items-start justify-between gap-4 shrink-0">
          <div className="flex items-center gap-3.5 min-w-0">
            <UserAvatar
              name={resolvedAuthor.name}
              avatarUrl={resolvedAuthor.avatarUrl}
              avatarGradient={resolvedAuthor.avatarGradient}
              sizeClassName="w-14 h-14"
              textClassName="text-lg"
              roundedClassName="rounded-2xl shadow-sm"
            />
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2 max-w-full">
                <h2
                  id="author-profile-title"
                  className="text-xl font-bold tracking-tight text-[#111111] dark:text-[#F5F5F5] truncate"
                >
                  {resolvedAuthor.name}
                </h2>
                <RoleBadge role={resolvedAuthor.accountRole} size="sm" />
              </div>
              <p className="text-xs font-medium text-[#666666] dark:text-[#9A9A9A] truncate">
                {resolvedAuthor.handle}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Chiudi profilo autore"
            className="w-9 h-9 rounded-full bg-black/5 dark:bg-white/10 text-[#111111] dark:text-[#F5F5F5] flex items-center justify-center hover:bg-black/10 dark:hover:bg-white/15 active:scale-[0.95] transition-all duration-150 cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Scrollable Sheet Body */}
        <div className="overflow-y-auto px-5 py-5 space-y-5">
          {/* Bio & Follow CTA Row */}
          <div className="space-y-3.5">
            <p className="text-sm leading-relaxed text-[#111111]/90 dark:text-[#F5F5F5]/90">
              {resolvedAuthor.role}
            </p>

            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-4 text-xs text-[#666666] dark:text-[#9A9A9A] tabular-nums-clean">
                <span>
                  <strong className="text-sm font-bold text-[#111111] dark:text-[#F5F5F5]">
                    {followerCount.toLocaleString('it-IT')}
                  </strong>{' '}
                  follower
                </span>
                <span aria-hidden="true">·</span>
                <span>
                  <strong className="text-sm font-bold text-[#111111] dark:text-[#F5F5F5]">
                    {authoredArticles.length}
                  </strong>{' '}
                  {authoredArticles.length === 1 ? 'articolo' : 'articoli'}
                </span>
                {totalUpvotes > 0 && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span>
                      <strong className="text-sm font-bold text-[#111111] dark:text-[#F5F5F5]">
                        {totalUpvotes}
                      </strong>{' '}
                      consigli
                    </span>
                  </>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => onToggleEmailAlert(resolvedAuthor.id)}
                  aria-pressed={isEmailAlertActive}
                  className={`min-h-[40px] px-3.5 rounded-full text-xs sm:text-sm font-semibold inline-flex items-center gap-1.5 transition-all cursor-pointer shrink-0 ${
                    isEmailAlertActive
                      ? 'bg-[#BEF264] text-[#111111] shadow-sm'
                      : 'bg-black/5 dark:bg-white/8 border border-black/8 dark:border-white/10 text-[#111111] dark:text-[#F5F5F5] hover:bg-black/10 dark:hover:bg-white/14'
                  }`}
                >
                  {isEmailAlertActive ? (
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

                <button
                  type="button"
                  onClick={() => onToggleFollow(resolvedAuthor.id)}
                  aria-pressed={isFollowing}
                  className={`min-h-[40px] px-4 rounded-full text-xs sm:text-sm font-semibold inline-flex items-center gap-1.5 transition-all cursor-pointer shrink-0 ${
                    isFollowing
                      ? 'bg-[#BEF264] text-[#111111] shadow-sm'
                      : 'bg-[#111111] dark:bg-[#F5F5F5] text-white dark:text-[#111111] shadow-sm hover:opacity-90'
                  }`}
                >
                  {isFollowing ? (
                    <>
                      <UserCheck className="w-4 h-4" />
                      <span>Seguito</span>
                    </>
                  ) : (
                    <>
                      <UserPlus className="w-4 h-4" />
                      <span>Segui Autore</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>

          {/* Automatic Expertise Badges */}
          <div className="rounded-2xl bg-black/[0.03] dark:bg-white/[0.05] border border-black/5 dark:border-white/10 p-3.5 space-y-2.5">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-[#666666] dark:text-[#9A9A9A]">
              <Award className="w-3.5 h-3.5 text-[#84CC16] dark:text-[#A3E635]" />
              <span>Badge di Competenza</span>
            </div>

            <div className="flex flex-wrap gap-1.5">
              {expertiseBadges.map((badge) => (
                <span
                  key={badge.label}
                  className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-semibold bg-black/5 dark:bg-white/8 text-[#111111] dark:text-[#F5F5F5]"
                >
                  {badge.kind === 'local' && <MapPin className="w-3 h-3 text-[#666666] dark:text-[#9A9A9A]" />}
                  <span>{badge.label}</span>
                </span>
              ))}
            </div>
          </div>

          {/* Published Articles List */}
          <div className="space-y-3">
            <h3 className="text-xs font-bold uppercase tracking-wider text-[#666666] dark:text-[#9A9A9A]">
              Articoli pubblicati su Fonte Aperta
            </h3>

            {authoredArticles.length === 0 ? (
              <p className="text-sm text-[#666666] dark:text-[#9A9A9A] rounded-2xl bg-black/[0.03] dark:bg-white/[0.05] p-4">
                Questo membro della community non ha ancora pubblicato articoli firmati su Fonte Aperta.
              </p>
            ) : (
              <div className="divide-y divide-black/5 dark:divide-white/10 rounded-2xl border border-black/5 dark:border-white/10 bg-white/60 dark:bg-white/[0.03] overflow-hidden">
                {authoredArticles.map((art) => (
                  <button
                    key={art.id}
                    type="button"
                    onClick={() => {
                      onClose();
                      onOpenArticle(art.id);
                    }}
                    className="w-full text-left p-3.5 hover:bg-black/[0.03] dark:hover:bg-white/[0.05] transition-colors flex items-center gap-3.5 cursor-pointer group"
                  >
                    <div className="w-16 h-16 rounded-xl overflow-hidden shrink-0">
                      <SwissImage
                        src={art.coverImage}
                        alt={art.title}
                        aspectClassName="aspect-square"
                        className="rounded-xl"
                      />
                    </div>
                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex flex-wrap items-center gap-2 text-[11px] font-bold">
                        {art.format === 'flash' ? (
                          <span className="text-[#EF4444] inline-flex items-center gap-1">
                            <Radio className="w-3 h-3" />
                            <span>{art.isLive ? 'IN DIRETTA' : 'NOTIZIA'}</span>
                          </span>
                        ) : (
                          <span className="text-[#4D7C0F] dark:text-[#A3E635]">
                            APPROFONDIMENTO
                          </span>
                        )}
                        {art.coAuthor?.id === resolvedAuthor.id && (
                          <span className="px-1.5 py-0.5 rounded-md bg-black/5 dark:bg-white/10 text-[10px] font-semibold text-[#111111] dark:text-[#F5F5F5]">
                            Co-autore
                          </span>
                        )}
                        <span className="text-[#666666] dark:text-[#9A9A9A] font-medium tabular-nums-clean">
                          · {formatRelativeTime(art.publishedAt)}
                        </span>
                      </div>
                      <p className="text-sm font-bold text-[#111111] dark:text-[#F5F5F5] group-hover:underline decoration-[#84CC16] underline-offset-2 transition-colors line-clamp-2 leading-snug">
                        {art.title}
                      </p>
                    </div>
                    <ChevronRight className="w-4 h-4 text-[#666666] dark:text-[#9A9A9A] shrink-0" />
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
