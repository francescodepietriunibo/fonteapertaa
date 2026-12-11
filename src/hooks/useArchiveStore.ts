import { useCallback, useEffect, useState } from 'react';
import { SEED_ARTICLES } from '../data/seedArticles';
import { Article, NewArticleDraft, UserAccount } from '../types';
import { estimateReadingMinutes } from '../utils/dateUtils';

const ARTICLES_KEY = 'fonte_aperta_edition_v2';
const UPVOTED_KEY = 'fonte_aperta_upvotes_v2';
const SAVED_KEY = 'fonte_aperta_bookmarks_v2';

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
      // Ignore secondary storage errors
    }
  }, [upvotedIds]);

  useEffect(() => {
    try {
      window.localStorage.setItem(SAVED_KEY, JSON.stringify(savedIds));
    } catch {
      // Ignore secondary storage errors
    }
  }, [savedIds]);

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

  const addComment = useCallback((articleId: string, author: UserAccount, text: string) => {
    const cleanText = text.trim();
    if (!cleanText) return;

    const newComment = {
      id: `comment-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      authorId: author.id,
      authorName: author.name,
      authorHandle: author.handle,
      authorRole: author.role,
      authorVerified: author.verified,
      createdAt: Date.now(),
      text: cleanText,
    };

    setArticles((prev) =>
      prev.map((item) =>
        item.id === articleId ? { ...item, comments: [newComment, ...item.comments] } : item
      )
    );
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

    const newArticle: Article = {
      id: `${slugBase || 'articolo'}-${Date.now()}`,
      format: draft.format,
      isLive: draft.format === 'flash' ? Boolean(draft.isLive ?? true) : false,
      title: draft.title.trim(),
      summary: draft.summary.trim(),
      coverImage: draft.coverImage.trim(),
      coverCaption: draft.coverCaption.trim() || draft.title.trim(),
      tags: draft.tags.length > 0 ? draft.tags : ['Attualità'],
      authorId: author.id,
      authorName: author.name,
      authorHandle: author.handle,
      authorRole: author.role,
      authorVerified: author.verified,
      publishedAt: Date.now(),
      readMinutes,
      upvotes: 1,
      facts: draft.facts.filter((r) => r.key.trim() && r.value.trim()),
      sections: draft.sections.filter((s) => s.content.trim() || s.imageUrl?.trim()),
      comments: [],
    };

    setArticles((prev) => [newArticle, ...prev]);
    setUpvotedIds((prev) => [newArticle.id, ...prev]);
    return newArticle;
  }, []);

  const resetDemoEdition = useCallback(() => {
    setArticles(SEED_ARTICLES);
    setUpvotedIds([]);
    setSavedIds(['dorsale-quantistica-torino-trieste']);
    setStorageWarning(null);
    try {
      window.localStorage.setItem(ARTICLES_KEY, JSON.stringify(SEED_ARTICLES));
      window.localStorage.setItem(UPVOTED_KEY, JSON.stringify([]));
      window.localStorage.setItem(
        SAVED_KEY,
        JSON.stringify(['dorsale-quantistica-torino-trieste'])
      );
    } catch {
      // Ignore
    }
  }, []);

  return {
    articles,
    upvotedIds,
    savedIds,
    storageWarning,
    toggleUseful,
    toggleSaved,
    addComment,
    publishArticle,
    resetDemoEdition,
  };
}
