import { useCallback, useEffect, useState } from 'react';
import { SEED_ARTICLES } from '../data/seedArticles';
import { Article, NewArticleDraft, SourceVote, UserAccount } from '../types';
import { estimateReadingMinutes } from '../utils/dateUtils';

const ARTICLES_KEY = 'fonte_aperta_edition_v3';
const UPVOTED_KEY = 'fonte_aperta_upvotes_v3';
const SAVED_KEY = 'fonte_aperta_bookmarks_v3';
const SOURCE_VOTES_KEY = 'fonte_aperta_source_votes_v3';
const NOTE_VOTES_KEY = 'fonte_aperta_note_votes_v3';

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

export function useArchiveStore() {
  const [articles, setArticles] = useState<Article[]>(() => {
    const stored = readStorage<Article[]>(ARTICLES_KEY, []);
    return Array.isArray(stored) && stored.length > 0 ? stored : SEED_ARTICLES;
  });

  const [upvotedIds, setUpvotedIds] = useState<string[]>(() =>
    readStorage<string[]>(UPVOTED_KEY, [])
  );

  const [savedIds, setSavedIds] = useState<string[]>(() =>
    readStorage<string[]>(SAVED_KEY, ['dorsale-quantistica-torino-trieste'])
  );

  const [sourceVotes, setSourceVotes] = useState<Record<string, SourceVote>>(() =>
    readStorage<Record<string, SourceVote>>(SOURCE_VOTES_KEY, {})
  );

  const [votedNoteIds, setVotedNoteIds] = useState<string[]>(() =>
    readStorage<string[]>(NOTE_VOTES_KEY, [])
  );

  const [storageWarning, setStorageWarning] = useState<string | null>(null);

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
      window.localStorage.setItem(NOTE_VOTES_KEY, JSON.stringify(votedNoteIds));
    } catch {
      // Ignore
    }
  }, [votedNoteIds]);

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

  const toggleSaved = useCallback((articleId: string) => {
    setSavedIds((prev) =>
      prev.includes(articleId) ? prev.filter((id) => id !== articleId) : [articleId, ...prev]
    );
  }, []);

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

  const addContextNote = useCallback(
    (
      articleId: string,
      author: UserAccount,
      text: string,
      sectionRef?: string,
      sourceUrl?: string
    ) => {
      const cleanText = text.trim();
      if (!cleanText) return;

      const newNote = {
        id: `cn-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        authorId: author.id,
        authorName: author.name,
        authorHandle: author.handle,
        authorRole: author.role,
        authorVerified: author.verified,
        createdAt: Date.now(),
        sectionRef: sectionRef?.trim() || undefined,
        sourceUrl: sourceUrl?.trim() || undefined,
        text: cleanText,
        helpfulCount: 1,
      };

      setArticles((prev) =>
        prev.map((item) =>
          item.id === articleId
            ? { ...item, contextNotes: [newNote, ...item.contextNotes] }
            : item
        )
      );
      setVotedNoteIds((prev) => [newNote.id, ...prev]);
    },
    []
  );

  const toggleNoteHelpful = useCallback((articleId: string, noteId: string) => {
    setVotedNoteIds((prev) => {
      const already = prev.includes(noteId);
      setArticles((current) =>
        current.map((article) =>
          article.id === articleId
            ? {
                ...article,
                contextNotes: article.contextNotes.map((note) =>
                  note.id === noteId
                    ? {
                        ...note,
                        helpfulCount: Math.max(0, note.helpfulCount + (already ? -1 : 1)),
                      }
                    : note
                ),
              }
            : article
        )
      );
      return already ? prev.filter((id) => id !== noteId) : [...prev, noteId];
    });
  }, []);

  const publishArticle = useCallback((draft: NewArticleDraft, author: UserAccount): Article => {
    const slugBase = draft.title
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 48);

    const fullText = [draft.summary, ...draft.sections.map((s) => s.content)].join(' ');
    const readMinutes =
      draft.format === 'deep-dive' ? Math.max(2, estimateReadingMinutes(fullText)) : undefined;
    const now = Date.now();

    const cleanSources = draft.sources.filter((s) => s.label.trim() && s.url.trim());

    const newArticle: Article = {
      id: `${slugBase || 'articolo'}-${now}`,
      format: draft.format,
      isLive: draft.format === 'flash' ? Boolean(draft.isLive ?? true) : false,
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
      publishedAt: now,
      readMinutes,
      upvotes: 1,
      facts: draft.facts.filter((r) => r.key.trim() && r.value.trim()),
      sources: cleanSources,
      sourceTrustCount: cleanSources.length > 0 ? 1 : 0,
      sourceFlagCount: 0,
      liveUpdates:
        draft.format === 'flash'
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
      contextNotes: [],
    };

    setArticles((prev) => [newArticle, ...prev]);
    setUpvotedIds((prev) => [newArticle.id, ...prev]);
    return newArticle;
  }, []);

  const resetDemoEdition = useCallback(() => {
    setArticles(SEED_ARTICLES);
    setUpvotedIds([]);
    setSavedIds(['dorsale-quantistica-torino-trieste']);
    setSourceVotes({});
    setVotedNoteIds([]);
    setStorageWarning(null);
    try {
      window.localStorage.setItem(ARTICLES_KEY, JSON.stringify(SEED_ARTICLES));
      window.localStorage.setItem(UPVOTED_KEY, JSON.stringify([]));
      window.localStorage.setItem(
        SAVED_KEY,
        JSON.stringify(['dorsale-quantistica-torino-trieste'])
      );
      window.localStorage.setItem(SOURCE_VOTES_KEY, JSON.stringify({}));
      window.localStorage.setItem(NOTE_VOTES_KEY, JSON.stringify([]));
    } catch {
      // Ignore
    }
  }, []);

  return {
    articles,
    upvotedIds,
    savedIds,
    sourceVotes,
    votedNoteIds,
    storageWarning,
    toggleUseful,
    toggleSaved,
    voteSourceVerification,
    addLiveUpdate,
    addContextNote,
    toggleNoteHelpful,
    publishArticle,
    resetDemoEdition,
  };
}
