export type ArticleFormat = 'flash' | 'deep-dive';
export type UserRole = 'reader' | 'contributor' | 'editor' | 'admin';
export type ArticleStatus = 'published' | 'pending' | 'under_review' | 'rejected';

export interface ArticleReport {
  id: string;
  articleId: string;
  reporterId: string;
  reason: string;
  details?: string;
  status: string;
  createdAt: number;
}

export interface ModerationQueueItem {
  article: Article;
  reports: ArticleReport[];
}

export interface FactRow {
  id: string;
  key: string;
  value: string;
}

export interface KeyDataTable {
  title?: string;
  rows: FactRow[];
}

export interface MarketTickerCard {
  symbol: string;
  name: string;
  price: string;
  changePercent: string;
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
  image_url?: string;
  imageCaption?: string;
}

export interface CivicPollOption {
  id: string;
  label: string;
  votes: number;
}

export interface CivicPoll {
  question: string;
  options: CivicPollOption[];
}

export interface CoAuthorInfo {
  id: string;
  name: string;
  handle: string;
  role: string;
  accountRole?: UserRole;
  verified?: boolean;
  avatarUrl?: string;
  avatarGradient?: string;
}

export interface ReadHistoryEntry {
  articleId: string;
  readAt: number;
  tags: string[];
  readMinutes: number;
}

export interface Article {
  id: string;
  status: ArticleStatus;
  format: ArticleFormat;
  isLive?: boolean;
  title: string;
  summary: string;
  coverImage: string;
  coverCaption: string;
  galleryImages?: string[];
  tags: string[];
  localTags: string[];
  authorId: string;
  authorName: string;
  authorHandle: string;
  authorRole: string;
  authorAccountRole: UserRole;
  authorVerified?: boolean;
  authorAvatarUrl?: string;
  coAuthor?: CoAuthorInfo;
  publishedAt: number;
  readMinutes?: number;
  upvotes: number;
  facts?: FactRow[];
  keyData?: KeyDataTable;
  sources?: PrimarySource[];
  sourceTrustCount: number;
  sourceFlagCount: number;
  liveUpdates?: LiveUpdate[];
  poll?: CivicPoll;
  marketTicker?: MarketTickerCard;
  marketTickers?: string[];
  sections: ArticleSection[];
}

export interface NewArticleDraft {
  format: ArticleFormat;
  isLive?: boolean;
  title: string;
  summary: string;
  coverImage: string;
  coverCaption: string;
  galleryImages?: string[];
  tags: string[];
  localTags: string[];
  coAuthor?: CoAuthorInfo;
  facts: FactRow[];
  keyData?: KeyDataTable;
  sources: PrimarySource[];
  poll?: CivicPoll;
  marketTicker?: MarketTickerCard;
  marketTickers?: string[];
  sections: ArticleSection[];
}

export interface UserAccount {
  id: string;
  name: string;
  handle: string;
  role: string;
  accountRole: UserRole;
  verifiedArticlesCount: number;
  email: string;
  password: string;
  verified: boolean;
  joinedAt: number;
  avatarUrl?: string;
  avatarGradient?: string;
  authProvider?: 'email';
  preferredLocation?: string | null;
  followedLocations?: string[];
  followedTopics?: string[];
  onboardingCompleted?: boolean;
  privacyAcceptedAt?: string | null;
}

export interface AvatarGradientPreset {
  id: string;
  label: string;
  className: string;
}

export const AVATAR_GRADIENT_PRESETS: AvatarGradientPreset[] = [
  {
    id: 'cobalt',
    label: 'Blu Editoriale',
    className: 'bg-gradient-to-br from-[#007AFF] via-[#2F6BFF] to-[#5856D6] text-white',
  },
  {
    id: 'crimson',
    label: 'Rosso Diretta',
    className: 'bg-gradient-to-br from-[#FF3B30] via-[#E63946] to-[#B5174E] text-white',
  },
  {
    id: 'emerald',
    label: 'Verde Alpino',
    className: 'bg-gradient-to-br from-[#10B981] via-[#059669] to-[#047857] text-white',
  },
  {
    id: 'amber',
    label: 'Ocra Stampa',
    className: 'bg-gradient-to-br from-[#F59E0B] via-[#EA580C] to-[#C2410C] text-white',
  },
  {
    id: 'violet',
    label: 'Indaco Notte',
    className: 'bg-gradient-to-br from-[#6366F1] via-[#7C3AED] to-[#4C1D95] text-white',
  },
  {
    id: 'graphite',
    label: 'Inchiostro',
    className: 'bg-gradient-to-br from-[#2C2C32] via-[#1D1D1F] to-[#090A0D] text-white',
  },
];

export interface ReaderPreferences {
  homeLocation: string | null;
  followedLocations: string[];
  followedTopics: string[];
  followedAuthorIds: string[];
  emailAlertAuthorIds: string[];
  emailAlertLocations: string[];
}

export type NavTab = 'prima-pagina' | 'scrivi' | 'salvati' | 'profilo';
export type FeedFilter = 'tutti' | 'in-diretta' | 'approfondimenti';
export type FeedSort = 'per-te' | 'recenti';
export type SourceVote = 'trust' | 'flag';

export const TOPIC_TAGS = [
  'Attualità',
  'Economia',
  'Finanza',
  'Tecnologia',
  'Intelligenza Artificiale',
  'Politica',
  'Esteri',
  'Scienza',
  'Clima ed Energia',
  'Salute',
  'Cultura',
  'Sport',
  'Curiosità',
  'Cronaca Locale',
] as const;

export const LOCAL_TAGS = ['Italia'] as const;

export const DEFAULT_NEWS_TAGS = [...TOPIC_TAGS] as const;
