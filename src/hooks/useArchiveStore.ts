import { useCallback, useEffect, useState } from 'react';
import {
  deleteArticleFromSupabase,
  fetchArticlesFromSupabase,
  fetchModerationQueueFromSupabase,
  fetchUserArticlesFromSupabase,
  fetchUserBookmarksFromSupabase,
  insertArticleToSupabase,
  isSafeHttpUrl,
  isSupabaseConfigured,
  moderateArticleInSupabase,
  removeBookmarkInSupabase,
  reportArticleInSupabase,
  saveBookmarkInSupabase,
  updateArticleInSupabase,
} from '../lib/supabase';
import { canPublishDirectly, isModeratorRole } from '../components/RoleBadge';
import {
  Article,
  ArticleStatus,
  ModerationQueueItem,
  NewArticleDraft,
  ReadHistoryEntry,
  SourceVote,
  UserAccount,
} from '../types';
import { estimateReadingMinutes } from '../utils/dateUtils';
import { sanitizeTagList } from '../utils/tagUtils';

const UPVOTED_KEY = 'fonte_aperta_upvotes_v4';
const SOURCE_VOTES_KEY = 'fonte_aperta_source_votes_v4';
const POLL_VOTES_KEY = 'fonte_aperta_poll_votes_v2';
const READ_HISTORY_KEY = 'fonte_aperta_read_history_v2';

function readStorage<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as T;
    return parsed ?? fallback;
  } catch {
    return fallback;
  }
}

export interface ArchiveStoreOptions {
  currentUser?: UserAccount | null;
}

export function useArchiveStore(options?: ArchiveStoreOptions) {
  const activeUserId = options?.currentUser?.id ?? null;
  const activeUserRole = options?.currentUser?.accountRole ?? 'reader';
  const canModerate = isModeratorRole(activeUserRole);

  const [articles, setArticles] = useState<Article[]>([]);
  const [articlesLoading, setArticlesLoading] = useState<boolean>(
    () => isSupabaseConfigured && Boolean(activeUserId)
  );
  const [myArticles, setMyArticles] = useState<Article[]>([]);
  const [myArticlesLoading, setMyArticlesLoading] = useState<boolean>(
    () => isSupabaseConfigured && Boolean(activeUserId)
  );
  const [moderationQueue, setModerationQueue] = useState<ModerationQueueItem[]>([]);
  const [moderationLoading, setModerationLoading] = useState<boolean>(false);

  const [upvotedIds, setUpvotedIds] = useState<string[]>(() =>
    readStorage<string[]>(UPVOTED_KEY, [])
  );

  const [savedIds, setSavedIds] = useState<string[]>([]);

  const [sourceVotes, setSourceVotes] = useState<Record<string, SourceVote>>(() =>
    readStorage<Record<string, SourceVote>>(SOURCE_VOTES_KEY, {})
  );

  const [pollVotes, setPollVotes] = useState<Record<string, string>>(() =>
    readStorage<Record<string, string>>(POLL_VOTES_KEY, {})
  );

  const [readHistory, setReadHistory] = useState<ReadHistoryEntry[]>(() =>
    readStorage<ReadHistoryEntry[]>(READ_HISTORY_KEY, [])
  );

  // Load main feed exclusively from Supabase public.articles (ordered by created_at desc)
  useEffect(() => {
    if (!isSupabaseConfigured || !activeUserId) {
      setArticles([]);
      setArticlesLoading(false);
      return;
    }

    let cancelled = false;
    setArticlesLoading(true);

    void fetchArticlesFromSupabase()
      .then((remoteArticles) => {
        if (cancelled) return;
        setArticles(remoteArticles);
      })
      .finally(() => {
        if (!cancelled) setArticlesLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [activeUserId]);

  // Load authenticated user's own articles (author_id === user.id) ordered newest first
  useEffect(() => {
    if (!isSupabaseConfigured || !activeUserId) {
      setMyArticles([]);
      setMyArticlesLoading(false);
      return;
    }

    let cancelled = false;
    setMyArticlesLoading(true);

    void fetchUserArticlesFromSupabase(activeUserId)
      .then((remoteMyArticles) => {
        if (cancelled) return;
        setMyArticles(remoteMyArticles);
      })
      .finally(() => {
        if (!cancelled) setMyArticlesLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [activeUserId]);

  // Load user's saved bookmarks exclusively from Supabase public.bookmarks
  useEffect(() => {
    if (!isSupabaseConfigured || !activeUserId) {
      setSavedIds([]);
      return;
    }

    let cancelled = false;
    void fetchUserBookmarksFromSupabase(activeUserId).then((remoteSavedIds) => {
      if (cancelled || !remoteSavedIds) return;
      setSavedIds(remoteSavedIds);
    });

    return () => {
      cancelled = true;
    };
  }, [activeUserId]);

  const refreshModerationQueue = useCallback(async () => {
    if (!isSupabaseConfigured || !activeUserId || !canModerate) {
      setModerationQueue([]);
      setModerationLoading(false);
      return;
    }

    setModerationLoading(true);
    try {
      const items = await fetchModerationQueueFromSupabase();
      setModerationQueue(items);
    } finally {
      setModerationLoading(false);
    }
  }, [activeUserId, canModerate]);

  // Load moderation queue automatically for Editors and Admins
  useEffect(() => {
    if (!isSupabaseConfigured || !activeUserId || !canModerate) {
      setModerationQueue([]);
      setModerationLoading(false);
      return;
    }

    let cancelled = false;
    setModerationLoading(true);
    void fetchModerationQueueFromSupabase()
      .then((items) => {
        if (!cancelled) setModerationQueue(items);
      })
      .finally(() => {
        if (!cancelled) setModerationLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [activeUserId, canModerate]);

  useEffect(() => {
    try {
      window.localStorage.setItem(UPVOTED_KEY, JSON.stringify(upvotedIds));
    } catch {
      // Ignore
    }
  }, [upvotedIds]);

  useEffect(() => {
    try {
      window.localStorage.setItem(SOURCE_VOTES_KEY, JSON.stringify(sourceVotes));
    } catch {
      // Ignore
    }
  }, [sourceVotes]);

  useEffect(() => {
    try {
      window.localStorage.setItem(POLL_VOTES_KEY, JSON.stringify(pollVotes));
    } catch {
      // Ignore
    }
  }, [pollVotes]);

  useEffect(() => {
    try {
      window.localStorage.setItem(READ_HISTORY_KEY, JSON.stringify(readHistory));
    } catch {
      // Ignore
    }
  }, [readHistory]);

  const recordArticleRead = useCallback((article: Article) => {
    setReadHistory((prev) => {
      const now = Date.now();
      const filtered = prev.filter((e) => e.articleId !== article.id);
      const next: ReadHistoryEntry[] = [
        {
          articleId: article.id,
          readAt: now,
          tags: article.tags,
          readMinutes: article.readMinutes ?? 3,
        },
        ...filtered,
      ].slice(0, 60);
      return next;
    });
  }, []);

  const toggleUseful = useCallback((articleId: string) => {
    setUpvotedIds((prev) => {
      const already = prev.includes(articleId);
      setArticles((current) =>
        current.map((item) =>
          item.id === articleId
            ? { ...item, upvotes: Math.max(0, item.upvotes + (already ? -1 : 1)) }
            : item
        )
      );
      return already ? prev.filter((id) => id !== articleId) : [...prev, articleId];
    });
  }, []);

  const toggleSaved = useCallback(
    (articleId: string) => {
      if (!activeUserId) return;
      setSavedIds((prev) => {
        const exists = prev.includes(articleId);
        if (exists) {
          void removeBookmarkInSupabase(activeUserId, articleId);
          return prev.filter((id) => id !== articleId);
        }

        void saveBookmarkInSupabase(activeUserId, articleId);
        return [articleId, ...prev];
      });
    },
    [activeUserId]
  );

  const voteSourceVerification = useCallback((articleId: string, vote: SourceVote) => {
    setSourceVotes((prev) => {
      const currentVote = prev[articleId];
      const next = { ...prev };

      let trustDelta = 0;
      let flagDelta = 0;

      if (currentVote === vote) {
        delete next[articleId];
        if (vote === 'trust') trustDelta = -1;
        else flagDelta = -1;
      } else {
        next[articleId] = vote;
        if (vote === 'trust') {
          trustDelta = 1;
          if (currentVote === 'flag') flagDelta = -1;
        } else {
          flagDelta = 1;
          if (currentVote === 'trust') trustDelta = -1;
        }
      }

      setArticles((list) =>
        list.map((article) =>
          article.id === articleId
            ? {
                ...article,
                sourceTrustCount: Math.max(0, article.sourceTrustCount + trustDelta),
                sourceFlagCount: Math.max(0, article.sourceFlagCount + flagDelta),
              }
            : article
        )
      );

      return next;
    });
  }, []);

  const voteCivicPoll = useCallback((articleId: string, optionId: string) => {
    setPollVotes((prev) => {
      const previousOptionId = prev[articleId];
      if (previousOptionId === optionId) return prev;

      setArticles((list) =>
        list.map((article) => {
          if (article.id !== articleId || !article.poll) return article;
          return {
            ...article,
            poll: {
              ...article.poll,
              options: article.poll.options.map((opt) => {
                let votes = opt.votes;
                if (opt.id === previousOptionId) votes = Math.max(0, votes - 1);
                if (opt.id === optionId) votes += 1;
                return { ...opt, votes };
              }),
            },
          };
        })
      );

      return { ...prev, [articleId]: optionId };
    });
  }, []);

  const addLiveUpdate = useCallback(
    (articleId: string, headline: string, text: string) => {
      const cleanText = text.trim();
      if (!cleanText) return;
      const newUpdate = {
        id: `lu-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        timestamp: Date.now(),
        headline: headline.trim() || undefined,
        text: cleanText,
      };
      setArticles((prev) =>
        prev.map((article) =>
          article.id === articleId
            ? {
                ...article,
                isLive: true,
                publishedAt: Date.now(),
                liveUpdates: [newUpdate, ...(article.liveUpdates ?? [])],
              }
            : article
        )
      );
    },
    []
  );

  const publishArticle = useCallback(
    async (draft: NewArticleDraft, author: UserAccount): Promise<Article> => {
      const slugBase = draft.title
        .toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '')
        .slice(0, 48);

      const fullText = [draft.summary, ...draft.sections.map((s) => s.content)].join(' ');
      const readMinutes = Math.max(1, estimateReadingMinutes(fullText));
      const now = Date.now();

      const cleanSources = draft.sources.filter(
        (s) => s.label.trim() && isSafeHttpUrl(s.url)
      );
      const hasLiveThread = Boolean(draft.isLive);

      const validPoll =
        draft.poll &&
        draft.poll.question.trim() &&
        draft.poll.options.filter((o) => o.label.trim()).length >= 2
          ? {
              question: draft.poll.question.trim(),
              options: draft.poll.options
                .filter((o) => o.label.trim())
                .slice(0, 3)
                .map((o) => ({ id: o.id, label: o.label.trim(), votes: 0 })),
            }
          : undefined;

      const cleanTags = sanitizeTagList(draft.tags);
      const cleanLocalTags = sanitizeTagList(draft.localTags);

      const targetStatus: ArticleStatus = canPublishDirectly(author.accountRole)
        ? 'published'
        : 'pending';

      const draftArticle: Article = {
        id: `${slugBase || 'articolo'}-${now}`,
        status: targetStatus,
        format: hasLiveThread ? 'flash' : 'deep-dive',
        isLive: hasLiveThread,
        title: draft.title.trim(),
        summary: draft.summary.trim(),
        coverImage: draft.coverImage.trim(),
        coverCaption: draft.coverCaption.trim() || draft.title.trim(),
        tags: cleanTags.length > 0 ? cleanTags : ['Attualità'],
        localTags: cleanLocalTags.length > 0 ? cleanLocalTags : ['Italia'],
        authorId: author.id,
        authorName: author.name,
        authorHandle: author.handle,
        authorRole: author.role,
        authorAccountRole: author.accountRole,
        authorVerified: author.verified,
        authorAvatarUrl: author.avatarUrl,
        coAuthor: draft.coAuthor,
        publishedAt: now,
        readMinutes,
        upvotes: 1,
        facts: draft.facts.filter((r) => r.key.trim() && r.value.trim()),
        sources: cleanSources,
        sourceTrustCount: cleanSources.length > 0 ? 1 : 0,
        sourceFlagCount: 0,
        poll: validPoll,
        marketTickers:
          draft.marketTickers && draft.marketTickers.length > 0
            ? Array.from(new Set(draft.marketTickers))
            : undefined,
        liveUpdates: hasLiveThread
          ? [
              {
                id: `lu-init-${now}`,
                timestamp: now,
                headline: 'Prima pubblicazione in diretta',
                text: draft.summary.trim(),
              },
            ]
          : undefined,
        sections: draft.sections.filter((s) => s.content.trim() || s.imageUrl?.trim()),
      };

      const persisted = await insertArticleToSupabase(draftArticle, author.id);

      if (persisted.status === 'published') {
        setArticles((prev) => [persisted, ...prev.filter((a) => a.id !== persisted.id)]);
      }
      setMyArticles((prev) => [persisted, ...prev.filter((a) => a.id !== persisted.id)]);
      setUpvotedIds((prev) => [persisted.id, ...prev]);
      return persisted;
    },
    []
  );

  const updateArticle = useCallback(
    async (
      existing: Article,
      draft: NewArticleDraft,
      author: UserAccount
    ): Promise<Article> => {
      if (author.id !== existing.authorId) {
        throw new Error('Puoi modificare esclusivamente gli articoli pubblicati da te.');
      }

      const fullText = [draft.summary, ...draft.sections.map((s) => s.content)].join(' ');
      const readMinutes = Math.max(1, estimateReadingMinutes(fullText));
      const cleanSources = draft.sources.filter(
        (s) => s.label.trim() && isSafeHttpUrl(s.url)
      );
      const hasLiveThread = Boolean(draft.isLive);

      const cleanTags = sanitizeTagList(draft.tags);
      const cleanLocalTags = sanitizeTagList(draft.localTags);

      const updatedDraft: Article = {
        ...existing,
        format: hasLiveThread ? 'flash' : 'deep-dive',
        isLive: hasLiveThread,
        title: draft.title.trim(),
        summary: draft.summary.trim(),
        coverImage: draft.coverImage.trim(),
        coverCaption: draft.coverCaption.trim() || draft.title.trim(),
        tags: cleanTags.length > 0 ? cleanTags : ['Attualità'],
        localTags: cleanLocalTags.length > 0 ? cleanLocalTags : ['Italia'],
        readMinutes,
        facts: draft.facts.filter((r) => r.key.trim() && r.value.trim()),
        sources: cleanSources,
        marketTickers:
          draft.marketTickers && draft.marketTickers.length > 0
            ? Array.from(new Set(draft.marketTickers))
            : undefined,
        sections: draft.sections.filter((s) => s.content.trim() || s.imageUrl?.trim()),
      };

      const persisted = await updateArticleInSupabase(existing.id, updatedDraft, author.id);

      setArticles((prev) => prev.map((a) => (a.id === persisted.id ? persisted : a)));
      setMyArticles((prev) => {
        const exists = prev.some((a) => a.id === persisted.id);
        return exists
          ? prev.map((a) => (a.id === persisted.id ? persisted : a))
          : [persisted, ...prev];
      });
      return persisted;
    },
    []
  );

  const deleteArticle = useCallback(
    async (article: Article, author: UserAccount): Promise<void> => {
      if (author.id !== article.authorId) {
        throw new Error('Puoi eliminare esclusivamente gli articoli pubblicati da te.');
      }

      await deleteArticleFromSupabase(article, author.id);

      setArticles((prev) => prev.filter((a) => a.id !== article.id));
      setMyArticles((prev) => prev.filter((a) => a.id !== article.id));
      setModerationQueue((prev) => prev.filter((item) => item.article.id !== article.id));
      setSavedIds((prev) => prev.filter((id) => id !== article.id));
      setUpvotedIds((prev) => prev.filter((id) => id !== article.id));
      setReadHistory((prev) => prev.filter((entry) => entry.articleId !== article.id));
    },
    []
  );

  const reportArticle = useCallback(
    async (articleId: string, reason: string, details?: string): Promise<void> => {
      if (!activeUserId) {
        throw new Error('Accedi al tuo account per segnalare una notizia.');
      }
      await reportArticleInSupabase(articleId, activeUserId, reason, details);
      // Sync feed & moderation queue in case DB triggers move the article to under_review
      const refreshedArticles = await fetchArticlesFromSupabase();
      setArticles(refreshedArticles);
      if (canModerate) {
        void refreshModerationQueue();
      }
    },
    [activeUserId, canModerate, refreshModerationQueue]
  );

  const moderateArticle = useCallback(
    async (articleId: string, decision: 'approve' | 'reject'): Promise<ArticleStatus> => {
      const nextStatus = await moderateArticleInSupabase(articleId, decision);

      setModerationQueue((prev) => prev.filter((item) => item.article.id !== articleId));
      setMyArticles((prev) =>
        prev.map((a) => (a.id === articleId ? { ...a, status: nextStatus } : a))
      );

      if (nextStatus === 'published') {
        const refreshed = await fetchArticlesFromSupabase();
        setArticles(refreshed);
      } else {
        setArticles((prev) => prev.filter((a) => a.id !== articleId));
      }

      return nextStatus;
    },
    []
  );

  return {
    articles,
    articlesLoading,
    myArticles,
    myArticlesLoading,
    moderationQueue,
    moderationLoading,
    upvotedIds,
    savedIds,
    sourceVotes,
    pollVotes,
    readHistory,
    recordArticleRead,
    toggleUseful,
    toggleSaved,
    voteSourceVerification,
    voteCivicPoll,
    addLiveUpdate,
    publishArticle,
    updateArticle,
    deleteArticle,
    refreshModerationQueue,
    reportArticle,
    moderateArticle,
  };
}
