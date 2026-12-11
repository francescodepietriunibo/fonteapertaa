export type ArticleFormat = 'flash' | 'deep-dive';

export interface FactRow {
  id: string;
  key: string;
  value: string;
}

export interface PrimarySource {
  id: string;
  label: string;
  url: string;
}

export interface LiveUpdate {
  id: string;
  timestamp: number;
  headline?: string;
  text: string;
}

export interface ArticleSection {
  id: string;
  heading?: string;
  content: string;
  imageUrl?: string;
  imageCaption?: string;
}

export interface ContextNote {
  id: string;
  authorId: string;
  authorName: string;
  authorHandle: string;
  authorRole: string;
  authorVerified?: boolean;
  createdAt: number;
  sectionRef?: string;
  sourceUrl?: string;
  text: string;
  helpfulCount: number;
}

export interface Article {
  id: string;
  format: ArticleFormat;
  isLive?: boolean;
  title: string;
  summary: string;
  coverImage: string;
  coverCaption: string;
  tags: string[];
  localTags: string[];
  authorId: string;
  authorName: string;
  authorHandle: string;
  authorRole: string;
  authorVerified?: boolean;
  publishedAt: number;
  readMinutes?: number;
  upvotes: number;
  facts?: FactRow[];
  sources?: PrimarySource[];
  sourceTrustCount: number;
  sourceFlagCount: number;
  liveUpdates?: LiveUpdate[];
  sections: ArticleSection[];
  contextNotes: ContextNote[];
}

export interface NewArticleDraft {
  format: ArticleFormat;
  isLive?: boolean;
  title: string;
  summary: string;
  coverImage: string;
  coverCaption: string;
  tags: string[];
  localTags: string[];
  facts: FactRow[];
  sources: PrimarySource[];
  sections: ArticleSection[];
}

export interface UserAccount {
  id: string;
  name: string;
  handle: string;
  role: string;
  email: string;
  password: string;
  verified: boolean;
  joinedAt: number;
}

export interface AuthorProfileSummary {
  id: string;
  name: string;
  handle: string;
  role: string;
  verified: boolean;
  baseFollowers: number;
}

export interface ReaderPreferences {
  homeLocation: string | null;
  followedLocations: string[];
  followedTopics: string[];
  followedAuthorIds: string[];
}

export type NavTab = 'prima-pagina' | 'esplora' | 'scrivi' | 'profilo';
export type FeedFilter = 'tutti' | 'in-diretta' | 'approfondimenti';
export type FeedSort = 'per-te' | 'recenti';
export type SourceVote = 'trust' | 'flag';

export const TOPIC_TAGS = [
  'Attualità',
  'Tecnologia',
  'Politica',
  'Cultura',
  'Economia',
  'Sport',
  'Scienza',
] as const;

export const LOCAL_TAGS = [
  'Italia',
  'Milano',
  'Roma',
  'EmiliaRomagna',
  'Sassuolo',
  'Torino',
  'Napoli',
] as const;

export const DEFAULT_NEWS_TAGS = [...TOPIC_TAGS] as const;
