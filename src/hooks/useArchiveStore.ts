import { useCallback, useEffect, useState } from 'react';
import { SEED_ARTICLES } from '../data/seedArticles';
import {
  deleteDossierInSupabase,
  fetchArticlesFromSupabase,
  fetchUserBookmarksFromSupabase,
  insertArticleToSupabase,
  isSafeHttpUrl,
  isSupabaseConfigured,
  removeBookmarkInSupabase,
  saveBookmarkInSupabase,
} from '../lib/supabase';
import {
  Article,
  BookmarkDossier,
  NewArticleDraft,
  ReadHistoryEntry,
  SourceVote,
  UserAccount,
} from '../types';
import { estimateReadingMinutes } from '../utils/dateUtils';

const ARTICLES_KEY = 'fonte_aperta_edition_v3';
const UPVOTED_KEY = 'fonte_aperta_upvotes_v3';
const SAVED_KEY = 'fonte_aperta_bookmarks_v3';
const SOURCE_VOTES_KEY = 'fonte_aperta_source_votes_v3';
const POLL_VOTES_KEY = 'fonte_aperta_poll_votes_v1';
const DOSSIERS_KEY = 'fonte_aperta_dossiers_v1';
const READ_HISTORY_KEY = 'fonte_aperta_read_history_v1';

const DAY_MS = 24 * 60 * 60 * 1000;

const DEFAULT_SAVED_IDS = [
  'dorsale-quantistica-torino-trieste',
  'milano-passante-ferroviario-riapertura',
  'ritorno-librerie-indipendenti-quartiere',
];

const DEFAULT_DOSSIERS: BookmarkDossier[] = [
  {
    id: 'dossier-trasporti',
    name: 'Inchieste trasporti',
    articleIds: ['milano-passante-ferroviario-riapertura'],
    createdAt: Date.now() - 3 * DAY_MS,
  },
  {
    id: 'dossier-weekend',
    name: 'Da leggere nel weekend',
    articleIds: [
      'dorsale-quantistica-torino-trieste',
      'ritorno-librerie-indipendenti-quartiere',
    ],
    createdAt: Date.now() - 2 * DAY_MS,
  },
];

const DEFAULT_READ_HISTORY: ReadHistoryEntry[] = [
  {
    articleId: 'dorsale-quantistica-torino-trieste',
    readAt: Date.now() - 1 * DAY_MS,
    tags: ['Tecnologia', 'Economia', 'Scienza'],
    readMinutes: 7,
  },
  {
    articleId: 'milano-passante-ferroviario-riapertura',
    readAt: Date.now() - 2 * DAY_MS,
    tags: ['Attualità'],
    readMinutes: 3,
  },
  {
    articleId: 'bce-tassi-invariati-inflazione-eurozona',
    readAt: Date.now() - 3 * DAY_MS,
    tags: ['Economia', 'Politica'],
    readMinutes: 4,
  },
];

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

/**
 * Hydrate stored articles with newly added 2026 seed fields (polls, coAuthor)
 * while preserving user-published articles, votes, notes, and live updates.
 */
function hydrateStoredArticles(stored: Article[]): Article[] {
  const seedById = new Map(SEED_ARTICLES.map((a) => [a.id, a]));
  return stored.map((item) => {
    const seed = seedById.get(item.id);
    if (!seed) return item;
    return {
      ...item,
      coAuthor: item.coAuthor ?? seed.coAuthor,
      poll: item.poll ?? seed.poll,
      marketTickers: item.marketTickers ?? seed.marketTickers,
    };
  });
}

export interface ArchiveStoreOptions {
  currentUser?: UserAccount | null;
  isSupabaseSession?: boolean;
}

export function useArchiveStore(options?: ArchiveStoreOptions) {
  const activeSupabaseUserId =
    options?.isSupabaseSession && options.currentUser ? options.currentUser.id : null;

  const [articles, setArticles] = useState<Article[]>(() => {
    const stored = readStorage<Article[]>(ARTICLES_KEY, []);
    return Array.isArray(stored) && stored.length > 0
      ? hydrateStoredArticles(stored)
      : SEED_ARTICLES;
  });

  const [upvotedIds, setUpvotedIds] = useState<string[]>(() =>
    readStorage<string[]>(UPVOTED_KEY, [])
  );

  const [savedIds, setSavedIds] = useState<string[]>(() =>
    readStorage<string[]>(SAVED_KEY, DEFAULT_SAVED_IDS)
  );

  const [sourceVotes, setSourceVotes] = useState<Record<string, SourceVote>>(() =>
    readStorage<Record<string, SourceVote>>(SOURCE_VOTES_KEY, {})
  );

  const [pollVotes, setPollVotes] = useState<Record<string, string>>(() =>
    readStorage<Record<string, string>>(POLL_VOTES_KEY, {})
  );

  const [dossiers, setDossiers] = useState<BookmarkDossier[]>(() => {
    const stored = readStorage<BookmarkDossier[]>(DOSSIERS_KEY, []);
    return Array.isArray(stored) && stored.length > 0 ? stored : DEFAULT_DOSSIERS;
  });

  const [readHistory, setReadHistory] = useState<ReadHistoryEntry[]>(() => {
    const stored = readStorage<ReadHistoryEntry[]>(READ_HISTORY_KEY, []);
    return Array.isArray(stored) && stored.length > 0 ? stored : DEFAULT_READ_HISTORY;
  });

  const [storageWarning, setStorageWarning] = useState<string | null>(null);

  // Load main feed from Supabase public.articles (ordered by created_at desc with profiles join)
  useEffect(() => {
    if (!isSupabaseConfigured) return;

    let cancelled = false;
    void fetchArticlesFromSupabase().then((remoteArticles) => {
      if (cancelled || !remoteArticles || remoteArticles.length === 0) return;
      setArticles(remoteArticles);
    });

    return () => {
      cancelled = true;
    };
  }, []);

  // Load user's saved bookmarks & dossiers from Supabase public.bookmarks on authenticated session
  useEffect(() => {
    if (!isSupabaseConfigured || !activeSupabaseUserId) return;

    let cancelled = false;
    void fetchUserBookmarksFromSupabase(activeSupabaseUserId).then((remote) => {
      if (cancelled || !remote) return;
      setSavedIds(remote.savedIds);
      setDossiers(remote.dossiers);
    });

    return () => {
      cancelled = true;
    };
  }, [activeSupabaseUserId]);

  useEffect(() => {
    try {
      window.localStorage.setItem(ARTICLES_KEY, JSON.stringify(articles));
      setStorageWarning(null);
    } catch {
      setStorageWarning(
        'Memoria locale del browser quasi esaurita. Riduci le immagini o ripristina l’edizione demo dal Profilo.'
      );
    }
  }, [articles]);

  useEffect(() => {
    try {
      window.localStorage.setItem(UPVOTED_KEY, JSON.stringify(upvotedIds));
    } catch {
      // Ignore
    }
  }, [upvotedIds]);

  useEffect(() => {
    try {
      window.localStorage.setItem(SAVED_KEY, JSON.stringify(savedIds));
    } catch {
      // Ignore
    }
  }, [savedIds]);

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
      window.localStorage.setItem(DOSSIERS_KEY, JSON.stringify(dossiers));
    } catch {
      // Ignore
    }
  }, [dossiers]);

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
      setSavedIds((prev) => {
        const exists = prev.includes(articleId);
        if (exists) {
          setDossiers((curr) =>
            curr.map((d) => ({
              ...d,
              articleIds: d.articleIds.filter((id) => id !== articleId),
            }))
          );
          if (activeSupabaseUserId) {
            void removeBookmarkInSupabase(activeSupabaseUserId, articleId);
          }
          return prev.filter((id) => id !== articleId);
        }

        if (activeSupabaseUserId) {
          void saveBookmarkInSupabase(activeSupabaseUserId, articleId);
        }
        return [articleId, ...prev];
      });
    },
    [activeSupabaseUserId]
  );

  const createDossier = useCallback((name: string): BookmarkDossier | null => {
    const clean = name.trim();
    if (!clean) return null;
    const created: BookmarkDossier = {
      id: `dossier-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      name: clean,
      articleIds: [],
      createdAt: Date.now(),
    };
    setDossiers((prev) => [created, ...prev]);
    return created;
  }, []);

  const deleteDossier = useCallback(
    (dossierId: string) => {
      setDossiers((prev) => {
        const target = prev.find((d) => d.id === dossierId);
        if (target && activeSupabaseUserId) {
          void deleteDossierInSupabase(activeSupabaseUserId, target.name);
        }
        return prev.filter((d) => d.id !== dossierId);
      });
    },
    [activeSupabaseUserId]
  );

  const toggleArticleInDossier = useCallback(
    (dossierId: string, articleId: string) => {
      setSavedIds((prev) => (prev.includes(articleId) ? prev : [articleId, ...prev]));
      setDossiers((prev) =>
        prev.map((d) => {
          if (d.id !== dossierId) return d;
          const has = d.articleIds.includes(articleId);
          if (activeSupabaseUserId) {
            if (has) {
              void removeBookmarkInSupabase(activeSupabaseUserId, articleId, d.name);
            } else {
              void saveBookmarkInSupabase(activeSupabaseUserId, articleId, d.name);
            }
          }
          return {
            ...d,
            articleIds: has
              ? d.articleIds.filter((id) => id !== articleId)
              : [articleId, ...d.articleIds],
          };
        })
      );
    },
    [activeSupabaseUserId]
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

      const draftArticle: Article = {
        id: `${slugBase || 'articolo'}-${now}`,
        format: hasLiveThread ? 'flash' : 'deep-dive',
        isLive: hasLiveThread,
        title: draft.title.trim(),
        summary: draft.summary.trim(),
        coverImage: draft.coverImage.trim(),
        coverCaption: draft.coverCaption.trim() || draft.title.trim(),
        tags: draft.tags.length > 0 ? draft.tags : ['Attualità'],
        localTags: draft.localTags.length > 0 ? draft.localTags : ['Italia'],
        authorId: author.id,
        authorName: author.name,
        authorHandle: author.handle,
        authorRole: author.role,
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

      let finalArticle = draftArticle;
      if (isSupabaseConfigured && activeSupabaseUserId && author.id === activeSupabaseUserId) {
        const persisted = await insertArticleToSupabase(draftArticle, activeSupabaseUserId);
        if (persisted) {
          finalArticle = persisted;
        }
      }

      setArticles((prev) => [finalArticle, ...prev.filter((a) => a.id !== finalArticle.id)]);
      setUpvotedIds((prev) => [finalArticle.id, ...prev]);
      return finalArticle;
    },
    [activeSupabaseUserId]
  );

  const resetDemoEdition = useCallback(() => {
    setArticles(SEED_ARTICLES);
    setUpvotedIds([]);
    setSavedIds(DEFAULT_SAVED_IDS);
    setSourceVotes({});
    setPollVotes({});
    setDossiers(DEFAULT_DOSSIERS);
    setReadHistory(DEFAULT_READ_HISTORY);
    setStorageWarning(null);
    try {
      window.localStorage.setItem(ARTICLES_KEY, JSON.stringify(SEED_ARTICLES));
      window.localStorage.setItem(UPVOTED_KEY, JSON.stringify([]));
      window.localStorage.setItem(SAVED_KEY, JSON.stringify(DEFAULT_SAVED_IDS));
      window.localStorage.setItem(SOURCE_VOTES_KEY, JSON.stringify({}));
      window.localStorage.setItem(POLL_VOTES_KEY, JSON.stringify({}));
      window.localStorage.setItem(DOSSIERS_KEY, JSON.stringify(DEFAULT_DOSSIERS));
      window.localStorage.setItem(READ_HISTORY_KEY, JSON.stringify(DEFAULT_READ_HISTORY));
    } catch {
      // Ignore
    }
  }, []);

  return {
    articles,
    upvotedIds,
    savedIds,
    sourceVotes,
    pollVotes,
    dossiers,
    readHistory,
    storageWarning,
    recordArticleRead,
    toggleUseful,
    toggleSaved,
    createDossier,
    deleteDossier,
    toggleArticleInDossier,
    voteSourceVerification,
    voteCivicPoll,
    addLiveUpdate,
    publishArticle,
    resetDemoEdition,
  };
}
