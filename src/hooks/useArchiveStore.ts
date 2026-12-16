import { useCallback, useEffect, useRef, useState } from 'react';
import {
  addArticleLikeInSupabase,
  deleteArticleFromSupabase,
  fetchArticleLikesFromSupabase,
  fetchArticlesFromSupabase,
  fetchModerationQueueFromSupabase,
  fetchPendingModerationCountFromSupabase,
  fetchUserArticlesFromSupabase,
  fetchUserBookmarksFromSupabase,
  insertArticleToSupabase,
  isSupabaseConfigured,
  moderateArticleInSupabase,
  normalizeHttpUrl,
  removeArticleLikeInSupabase,
  removeBookmarkInSupabase,
  reportArticleInSupabase,
  saveBookmarkInSupabase,
  supabase,
  updateArticleInSupabase,
  updateArticlePollInSupabase,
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
import {
  hasLiveTag,
  sanitizeTagList,
  withLiveTag,
  withoutLiveTag,
} from '../utils/tagUtils';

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
  onRequireAuth?: () => void;
}

export function useArchiveStore(options?: ArchiveStoreOptions) {
  const activeUserId = options?.currentUser?.id ?? null;
  const onRequireAuth = options?.onRequireAuth;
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
  const [moderationError, setModerationError] = useState<string | null>(null);
  const [pendingModerationCount, setPendingModerationCount] = useState<number>(0);

  const [upvotedIds, setUpvotedIds] = useState<string[]>([]);
  const upvotedIdsRef = useRef<string[]>([]);
  const pendingLikeIdsRef = useRef<Set<string>>(new Set());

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

  useEffect(() => {
    upvotedIdsRef.current = upvotedIds;
  }, [upvotedIds]);

  const hydrateLikesForArticles = useCallback(
    async (list: Article[], userId: string | null): Promise<Article[]> => {
      if (list.length === 0) return list;
      const summary = await fetchArticleLikesFromSupabase(
        list.map((a) => a.id),
        userId
      );

      if (userId) {
        setUpvotedIds((prev) => {
          const loadedSet = new Set(list.map((a) => a.id));
          const preservedOtherIds = prev.filter((id) => !loadedSet.has(id));
          return Array.from(new Set([...preservedOtherIds, ...summary.likedArticleIds]));
        });
      }

      return list.map((article) => ({
        ...article,
        upvotes: summary.countsByArticleId[article.id] ?? 0,
      }));
    },
    []
  );

  // Load main feed exclusively from Supabase public.articles + hydrate public.article_likes
  useEffect(() => {
    if (!isSupabaseConfigured || !activeUserId) {
      setArticles([]);
      setUpvotedIds([]);
      setArticlesLoading(false);
      return;
    }

    let cancelled = false;
    setArticlesLoading(true);

    void fetchArticlesFromSupabase()
      .then(async (remoteArticles) => {
        if (cancelled) return;
        const withLikes = await hydrateLikesForArticles(remoteArticles, activeUserId);
        if (cancelled) return;
        setArticles(withLikes);
      })
      .finally(() => {
        if (!cancelled) setArticlesLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [activeUserId, hydrateLikesForArticles]);

  // Load authenticated user's own articles (author_id === user.id) + hydrate public.article_likes
  useEffect(() => {
    if (!isSupabaseConfigured || !activeUserId) {
      setMyArticles([]);
      setMyArticlesLoading(false);
      return;
    }

    let cancelled = false;
    setMyArticlesLoading(true);

    void fetchUserArticlesFromSupabase(activeUserId)
      .then(async (remoteMyArticles) => {
        if (cancelled) return;
        const withLikes = await hydrateLikesForArticles(remoteMyArticles, activeUserId);
        if (cancelled) return;
        setMyArticles(withLikes);
      })
      .finally(() => {
        if (!cancelled) setMyArticlesLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [activeUserId, hydrateLikesForArticles]);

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

  const refreshPendingModerationCount = useCallback(async () => {
    if (!isSupabaseConfigured || !activeUserId || !canModerate) {
      setPendingModerationCount(0);
      return;
    }

    const count = await fetchPendingModerationCountFromSupabase();
    if (count !== null) {
      setPendingModerationCount(count);
    }
  }, [activeUserId, canModerate]);

  const refreshModerationQueue = useCallback(async () => {
    if (!isSupabaseConfigured || !activeUserId || !canModerate) {
      setModerationQueue([]);
      setModerationError(null);
      setPendingModerationCount(0);
      setModerationLoading(false);
      return;
    }

    setModerationLoading(true);
    try {
      const [{ items, error }, exactCount] = await Promise.all([
        fetchModerationQueueFromSupabase(),
        fetchPendingModerationCountFromSupabase(),
      ]);
      setModerationQueue(items);
      setModerationError(error);
      if (exactCount !== null) {
        setPendingModerationCount(exactCount);
      } else if (!error) {
        setPendingModerationCount(items.length);
      }
    } finally {
      setModerationLoading(false);
    }
  }, [activeUserId, canModerate]);

  // Load moderation queue + live Realtime count subscription on public.articles for Editors and Admins
  useEffect(() => {
    if (!isSupabaseConfigured || !activeUserId || !canModerate) {
      setModerationQueue([]);
      setModerationError(null);
      setPendingModerationCount(0);
      setModerationLoading(false);
      return;
    }

    let cancelled = false;
    setModerationLoading(true);
    void Promise.all([
      fetchModerationQueueFromSupabase(),
      fetchPendingModerationCountFromSupabase(),
    ])
      .then(([{ items, error }, exactCount]) => {
        if (cancelled) return;
        setModerationQueue(items);
        setModerationError(error);
        if (exactCount !== null) {
          setPendingModerationCount(exactCount);
        } else if (!error) {
          setPendingModerationCount(items.length);
        }
      })
      .finally(() => {
        if (!cancelled) setModerationLoading(false);
      });

    const client = supabase;
    const channel = client
      ? client
          .channel(`moderation-pending-count-${activeUserId}`)
          .on(
            'postgres_changes',
            { event: '*', schema: 'public', table: 'articles' },
            () => {
              if (cancelled) return;
              void refreshPendingModerationCount();
              void refreshModerationQueue();
            }
          )
          .subscribe()
      : null;

    return () => {
      cancelled = true;
      if (client && channel) {
        void client.removeChannel(channel);
      }
    };
  }, [activeUserId, canModerate, refreshPendingModerationCount, refreshModerationQueue]);

  // Immediately propagate currentUser avatar / name / bio updates to all loaded articles
  const currentAvatarUrl = options?.currentUser?.avatarUrl;
  const currentName = options?.currentUser?.name;
  const currentRoleBio = options?.currentUser?.role;

  useEffect(() => {
    if (!activeUserId) return;

    const patchArticleAuthor = (article: Article): Article => {
      let changed = false;
      let next = article;

      if (article.authorId === activeUserId) {
        if (
          article.authorAvatarUrl !== currentAvatarUrl ||
          (currentName && article.authorName !== currentName) ||
          (currentRoleBio && article.authorRole !== currentRoleBio)
        ) {
          next = {
            ...next,
            authorAvatarUrl: currentAvatarUrl,
            ...(currentName ? { authorName: currentName } : {}),
            ...(currentRoleBio ? { authorRole: currentRoleBio } : {}),
          };
          changed = true;
        }
      }

      if (article.coAuthor && article.coAuthor.id === activeUserId) {
        if (
          article.coAuthor.avatarUrl !== currentAvatarUrl ||
          (currentName && article.coAuthor.name !== currentName)
        ) {
          next = {
            ...next,
            coAuthor: {
              ...article.coAuthor,
              avatarUrl: currentAvatarUrl,
              ...(currentName ? { name: currentName } : {}),
            },
          };
          changed = true;
        }
      }

      return changed ? next : article;
    };

    const patchList = (list: Article[]) => {
      let anyChanged = false;
      const mapped = list.map((a) => {
        const updated = patchArticleAuthor(a);
        if (updated !== a) anyChanged = true;
        return updated;
      });
      return anyChanged ? mapped : list;
    };

    setArticles(patchList);
    setMyArticles(patchList);
    setModerationQueue((prev) => {
      let anyChanged = false;
      const mapped = prev.map((entry) => {
        const updated = patchArticleAuthor(entry.article);
        if (updated !== entry.article) {
          anyChanged = true;
          return { ...entry, article: updated };
        }
        return entry;
      });
      return anyChanged ? mapped : prev;
    });
  }, [activeUserId, currentAvatarUrl, currentName, currentRoleBio]);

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

  const applyLikeDeltaLocally = useCallback(
    (articleId: string, nextLiked: boolean, delta: number) => {
      setUpvotedIds((prev) => {
        const exists = prev.includes(articleId);
        if (nextLiked && !exists) return [...prev, articleId];
        if (!nextLiked && exists) return prev.filter((id) => id !== articleId);
        return prev;
      });

      const adjustList = (list: Article[]) =>
        list.map((item) =>
          item.id === articleId
            ? { ...item, upvotes: Math.max(0, item.upvotes + delta) }
            : item
        );

      setArticles(adjustList);
      setMyArticles(adjustList);
      setModerationQueue((prev) =>
        prev.map((entry) =>
          entry.article.id === articleId
            ? {
                ...entry,
                article: {
                  ...entry.article,
                  upvotes: Math.max(0, entry.article.upvotes + delta),
                },
              }
            : entry
        )
      );
    },
    []
  );

  const toggleUseful = useCallback(
    (articleId: string) => {
      if (!activeUserId) {
        onRequireAuth?.();
        return;
      }

      if (pendingLikeIdsRef.current.has(articleId)) return;
      pendingLikeIdsRef.current.add(articleId);

      const alreadyLiked = upvotedIdsRef.current.includes(articleId);
      const nextLiked = !alreadyLiked;
      const delta = nextLiked ? 1 : -1;

      // Immediate Optimistic UI update
      applyLikeDeltaLocally(articleId, nextLiked, delta);

      const persistPromise = nextLiked
        ? addArticleLikeInSupabase(articleId, activeUserId).then((res) => res.ok)
        : removeArticleLikeInSupabase(articleId, activeUserId);

      void persistPromise
        .then((ok) => {
          if (!ok) {
            // Rollback optimistic update if Supabase write failed
            applyLikeDeltaLocally(articleId, alreadyLiked, -delta);
          }
        })
        .finally(() => {
          pendingLikeIdsRef.current.delete(articleId);
        });
    },
    [activeUserId, onRequireAuth, applyLikeDeltaLocally]
  );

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

      let updatedPollForPersist: Article['poll'] | null = null;

      const applyVoteToArticle = (article: Article): Article => {
        if (article.id !== articleId || !article.poll) return article;
        const nextPoll = {
          ...article.poll,
          options: article.poll.options.map((opt) => {
            let votes = opt.votes;
            if (opt.id === previousOptionId) votes = Math.max(0, votes - 1);
            if (opt.id === optionId) votes += 1;
            return { ...opt, votes };
          }),
        };
        updatedPollForPersist = nextPoll;
        return {
          ...article,
          poll: nextPoll,
        };
      };

      setArticles((list) => list.map(applyVoteToArticle));
      setMyArticles((list) => list.map(applyVoteToArticle));
      setModerationQueue((list) =>
        list.map((entry) =>
          entry.article.id === articleId
            ? { ...entry, article: applyVoteToArticle(entry.article) }
            : entry
        )
      );

      window.setTimeout(() => {
        if (updatedPollForPersist) {
          void updateArticlePollInSupabase(articleId, updatedPollForPersist);
        }
      }, 0);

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

      const cleanSources = draft.sources
        .map((s) => ({
          ...s,
          label: s.label.trim(),
          url: normalizeHttpUrl(s.url),
        }))
        .filter((s) => Boolean(s.label && s.url));
      const cleanFacts = (draft.keyData?.rows ?? draft.facts)
        .map((r) => ({ ...r, key: r.key.trim(), value: r.value.trim() }))
        .filter((r) => Boolean(r.key && r.value));
      const cleanKeyData =
        cleanFacts.length > 0
          ? {
              ...(draft.keyData?.title?.trim() ? { title: draft.keyData.title.trim() } : {}),
              rows: cleanFacts,
            }
          : undefined;
      const cleanTags = sanitizeTagList(draft.tags);
      const cleanLocalTags = sanitizeTagList(draft.localTags);
      const hasLiveThread = Boolean(draft.isLive || hasLiveTag(cleanTags));
      const baseTopicTags = withoutLiveTag(cleanTags);
      const normalizedTags = hasLiveThread
        ? withLiveTag(baseTopicTags.length > 0 ? baseTopicTags : ['Attualità'])
        : baseTopicTags.length > 0
          ? baseTopicTags
          : ['Attualità'];

      const validPoll =
        draft.poll &&
        draft.poll.question.trim() &&
        draft.poll.options.filter((o) => o.label.trim()).length >= 2
          ? {
              question: draft.poll.question.trim(),
              options: draft.poll.options
                .filter((o) => o.label.trim())
                .slice(0, 4)
                .map((o) => ({ id: o.id, label: o.label.trim(), votes: o.votes ?? 0 })),
            }
          : undefined;

      const cleanMarketTicker =
        draft.marketTicker &&
        (draft.marketTicker.symbol.trim() ||
          draft.marketTicker.name.trim() ||
          draft.marketTicker.price.trim())
          ? {
              symbol:
                draft.marketTicker.symbol.trim().replace(/^\$+/, '').toUpperCase() ||
                draft.marketTicker.name.trim().toUpperCase().slice(0, 10),
              name:
                draft.marketTicker.name.trim() ||
                draft.marketTicker.symbol.trim().replace(/^\$+/, '').toUpperCase(),
              price: draft.marketTicker.price.trim(),
              changePercent: draft.marketTicker.changePercent.trim(),
            }
          : undefined;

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
        galleryImages: draft.galleryImages ?? [],
        tags: normalizedTags,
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
        upvotes: 0,
        facts: cleanFacts.length > 0 ? cleanFacts : undefined,
        keyData: cleanKeyData,
        sources: cleanSources,
        sourceTrustCount: cleanSources.length > 0 ? 1 : 0,
        sourceFlagCount: 0,
        poll: validPoll,
        marketTicker: cleanMarketTicker,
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
        sections: draft.sections.filter(
          (s) => s.content.trim() || s.imageUrl?.trim() || s.image_url?.trim()
        ),
      };

      const persisted = await insertArticleToSupabase(draftArticle, author.id);
      const persistedWithZeroLikes: Article = { ...persisted, upvotes: 0 };

      if (persistedWithZeroLikes.status === 'published') {
        setArticles((prev) => [
          persistedWithZeroLikes,
          ...prev.filter((a) => a.id !== persistedWithZeroLikes.id),
        ]);
      }
      setMyArticles((prev) => [
        persistedWithZeroLikes,
        ...prev.filter((a) => a.id !== persistedWithZeroLikes.id),
      ]);
      return persistedWithZeroLikes;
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
      const cleanSources = draft.sources
        .map((s) => ({
          ...s,
          label: s.label.trim(),
          url: normalizeHttpUrl(s.url),
        }))
        .filter((s) => Boolean(s.label && s.url));
      const cleanFacts = (draft.keyData?.rows ?? draft.facts)
        .map((r) => ({ ...r, key: r.key.trim(), value: r.value.trim() }))
        .filter((r) => Boolean(r.key && r.value));
      const cleanKeyData =
        cleanFacts.length > 0
          ? {
              ...(draft.keyData?.title?.trim() ? { title: draft.keyData.title.trim() } : {}),
              rows: cleanFacts,
            }
          : undefined;

      const existingVotesByOptionId = new Map(
        (existing.poll?.options ?? []).map((o) => [o.id, o.votes])
      );
      const validPoll =
        draft.poll &&
        draft.poll.question.trim() &&
        draft.poll.options.filter((o) => o.label.trim()).length >= 2
          ? {
              question: draft.poll.question.trim(),
              options: draft.poll.options
                .filter((o) => o.label.trim())
                .slice(0, 4)
                .map((o) => ({
                  id: o.id,
                  label: o.label.trim(),
                  votes: existingVotesByOptionId.get(o.id) ?? o.votes ?? 0,
                })),
            }
          : undefined;

      const cleanMarketTicker =
        draft.marketTicker &&
        (draft.marketTicker.symbol.trim() ||
          draft.marketTicker.name.trim() ||
          draft.marketTicker.price.trim())
          ? {
              symbol:
                draft.marketTicker.symbol.trim().replace(/^\$+/, '').toUpperCase() ||
                draft.marketTicker.name.trim().toUpperCase().slice(0, 10),
              name:
                draft.marketTicker.name.trim() ||
                draft.marketTicker.symbol.trim().replace(/^\$+/, '').toUpperCase(),
              price: draft.marketTicker.price.trim(),
              changePercent: draft.marketTicker.changePercent.trim(),
            }
          : undefined;

      const cleanTags = sanitizeTagList(draft.tags);
      const cleanLocalTags = sanitizeTagList(draft.localTags);
      const hasLiveThread = Boolean(draft.isLive || hasLiveTag(cleanTags));
      const baseTopicTags = withoutLiveTag(cleanTags);
      const normalizedTags = hasLiveThread
        ? withLiveTag(baseTopicTags.length > 0 ? baseTopicTags : ['Attualità'])
        : baseTopicTags.length > 0
          ? baseTopicTags
          : ['Attualità'];

      const updatedDraft: Article = {
        ...existing,
        format: hasLiveThread ? 'flash' : 'deep-dive',
        isLive: hasLiveThread,
        title: draft.title.trim(),
        summary: draft.summary.trim(),
        coverImage: draft.coverImage.trim(),
        coverCaption: draft.coverCaption.trim() || draft.title.trim(),
        galleryImages: draft.galleryImages ?? [],
        tags: normalizedTags,
        localTags: cleanLocalTags.length > 0 ? cleanLocalTags : ['Italia'],
        readMinutes,
        facts: cleanFacts.length > 0 ? cleanFacts : undefined,
        keyData: cleanKeyData,
        sources: cleanSources,
        poll: validPoll,
        marketTicker: cleanMarketTicker,
        marketTickers:
          draft.marketTickers && draft.marketTickers.length > 0
            ? Array.from(new Set(draft.marketTickers))
            : undefined,
        sections: draft.sections.filter(
          (s) => s.content.trim() || s.imageUrl?.trim() || s.image_url?.trim()
        ),
      };

      const persisted = await updateArticleInSupabase(existing.id, updatedDraft, author.id);

      setArticles((prev) => {
        const exists = prev.some((a) => a.id === persisted.id);
        if (exists) {
          return prev.map((a) => (a.id === persisted.id ? persisted : a));
        }
        return persisted.status === 'published' ? [persisted, ...prev] : prev;
      });
      setMyArticles((prev) => {
        const exists = prev.some((a) => a.id === persisted.id);
        return exists
          ? prev.map((a) => (a.id === persisted.id ? persisted : a))
          : [persisted, ...prev];
      });
      setModerationQueue((prev) =>
        prev.map((entry) =>
          entry.article.id === persisted.id ? { ...entry, article: persisted } : entry
        )
      );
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
      if (article.status === 'pending' || article.status === 'under_review') {
        setPendingModerationCount((prev) => Math.max(0, prev - 1));
      }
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
      const withLikes = await hydrateLikesForArticles(refreshedArticles, activeUserId);
      setArticles(withLikes);
      if (canModerate) {
        void refreshModerationQueue();
      }
    },
    [activeUserId, canModerate, refreshModerationQueue, hydrateLikesForArticles]
  );

  const moderateArticle = useCallback(
    async (articleId: string, decision: 'approve' | 'reject'): Promise<ArticleStatus> => {
      const nextStatus = await moderateArticleInSupabase(articleId, decision);

      setModerationQueue((prev) => prev.filter((item) => item.article.id !== articleId));
      setPendingModerationCount((prev) => Math.max(0, prev - 1));
      setMyArticles((prev) =>
        prev.map((a) => (a.id === articleId ? { ...a, status: nextStatus } : a))
      );

      if (nextStatus === 'published') {
        const refreshed = await fetchArticlesFromSupabase();
        const withLikes = await hydrateLikesForArticles(refreshed, activeUserId);
        setArticles(withLikes.filter((a) => a.status === 'published'));
      } else {
        setArticles((prev) => prev.filter((a) => a.id !== articleId));
      }

      void refreshPendingModerationCount();
      return nextStatus;
    },
    [activeUserId, hydrateLikesForArticles, refreshPendingModerationCount]
  );

  const refreshAllData = useCallback(async () => {
    if (!isSupabaseConfigured || !activeUserId) return;

    await Promise.allSettled([
      fetchArticlesFromSupabase().then(async (remoteArticles) => {
        const withLikes = await hydrateLikesForArticles(remoteArticles, activeUserId);
        setArticles(withLikes);
      }),
      fetchUserArticlesFromSupabase(activeUserId).then(async (remoteMyArticles) => {
        const withLikes = await hydrateLikesForArticles(remoteMyArticles, activeUserId);
        setMyArticles(withLikes);
      }),
      fetchUserBookmarksFromSupabase(activeUserId).then((remoteSavedIds) => {
        if (remoteSavedIds) setSavedIds(remoteSavedIds);
      }),
      canModerate
        ? Promise.all([
            fetchModerationQueueFromSupabase(),
            fetchPendingModerationCountFromSupabase(),
          ]).then(([{ items, error }, exactCount]) => {
            setModerationQueue(items);
            setModerationError(error);
            if (exactCount !== null) {
              setPendingModerationCount(exactCount);
            } else if (!error) {
              setPendingModerationCount(items.length);
            }
          })
        : Promise.resolve(),
    ]);
  }, [activeUserId, canModerate, hydrateLikesForArticles]);

  return {
    articles,
    articlesLoading,
    myArticles,
    myArticlesLoading,
    moderationQueue,
    moderationLoading,
    moderationError,
    pendingModerationCount,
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
    refreshAllData,
    refreshModerationQueue,
    reportArticle,
    moderateArticle,
  };
}
