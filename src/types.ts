export type ArticleFormat = 'flash' | 'deep-dive';

export interface FactRow {
  id: string;
  key: string;
  value: string;
}

export interface ArticleSection {
  id: string;
  heading?: string;
  content: string;
  imageUrl?: string;
  imageCaption?: string;
}

export interface ArticleComment {
  id: string;
  authorId: string;
  authorName: string;
  authorHandle: string;
  authorRole: string;
  authorVerified?: boolean;
  createdAt: number;
  text: string;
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
  authorId: string;
  authorName: string;
  authorHandle: string;
  authorRole: string;
  authorVerified?: boolean;
  publishedAt: number;
  readMinutes?: number;
  upvotes: number;
  facts?: FactRow[];
  sections: ArticleSection[];
  comments: ArticleComment[];
}

export interface NewArticleDraft {
  format: ArticleFormat;
  isLive?: boolean;
  title: string;
  summary: string;
  coverImage: string;
  coverCaption: string;
  tags: string[];
  facts: FactRow[];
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

export type NavTab = 'prima-pagina' | 'esplora' | 'scrivi' | 'profilo';
export type FeedFilter = 'tutti' | 'in-diretta' | 'approfondimenti';

export const DEFAULT_NEWS_TAGS = [
  'Attualità',
  'Tecnologia',
  'Politica',
  'Cultura',
  'Economia',
  'Sport',
  'Scienza',
  'Locale',
] as const;
