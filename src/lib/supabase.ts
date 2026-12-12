import { createClient, SupabaseClient, User as SupabaseAuthUser } from '@supabase/supabase-js';
import {
  Article,
  ArticleSection,
  BookmarkDossier,
  CivicPoll,
  CoAuthorInfo,
  FactRow,
  LiveUpdate,
  PrimarySource,
  UserAccount,
} from '../types';
import { estimateReadingMinutes } from '../utils/dateUtils';

const rawSupabaseUrl = (import.meta.env.VITE_SUPABASE_URL as string | undefined)?.trim() ?? '';
const rawSupabaseAnonKey =
  (import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined)?.trim() ?? '';

function isValidSupabaseUrl(url: string): boolean {
  if (!url) return false;
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export const isSupabaseConfigured: boolean =
  isValidSupabaseUrl(rawSupabaseUrl) && rawSupabaseAnonKey.length > 0;

export const supabase: SupabaseClient | null = isSupabaseConfigured
  ? createClient(rawSupabaseUrl, rawSupabaseAnonKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
      },
    })
  : null;

export const ARTICLE_COVERS_BUCKET = 'article-covers';
const MAX_COVER_UPLOAD_BYTES = 5 * 1024 * 1024;

export function isSafeHttpUrl(rawUrl: string | null | undefined): boolean {
  if (!rawUrl) return false;
  const trimmed = rawUrl.trim();
  if (!trimmed) return false;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

function sanitizeImageUrl(rawUrl: string | null | undefined): string {
  if (!rawUrl) return '';
  const trimmed = rawUrl.trim();
  if (isSafeHttpUrl(trimmed)) return trimmed;
  if (/^data:image\/(jpeg|jpg|png|webp|avif);base64,[A-Za-z0-9+/=]+$/.test(trimmed)) {
    return trimmed;
  }
  return '';
}

function parseAllowedImageDataUrl(
  dataUrl: string
): { blob: Blob; contentType: string; extension: string } | null {
  const match = /^data:(image\/(?:jpeg|jpg|png|webp|avif));base64,([A-Za-z0-9+/=]+)$/.exec(
    dataUrl.trim()
  );
  if (!match) return null;

  const rawMime = match[1].toLowerCase();
  const contentType = rawMime === 'image/jpg' ? 'image/jpeg' : rawMime;
  const extension =
    contentType === 'image/png'
      ? 'png'
      : contentType === 'image/webp'
      ? 'webp'
      : contentType === 'image/avif'
      ? 'avif'
      : 'jpg';

  try {
    const binary = window.atob(match[2]);
    if (binary.length === 0 || binary.length > MAX_COVER_UPLOAD_BYTES) return null;
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i += 1) {
      bytes[i] = binary.charCodeAt(i);
    }
    return {
      blob: new Blob([bytes], { type: contentType }),
      contentType,
      extension,
    };
  } catch {
    return null;
  }
}

function normalizeHandle(raw: string | null | undefined, fallbackSeed: string): string {
  const base = (raw || fallbackSeed)
    .trim()
    .replace(/^@+/, '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-zA-Z0-9._-]/g, '_')
    .replace(/_+/g, '_')
    .replace(/^_+|_+$/g, '')
    .toLowerCase();
  return `@${base || 'lettore'}`;
}

function sanitizeLocationTag(raw: unknown): string | null {
  if (typeof raw !== 'string') return null;
  const cleaned = raw
    .trim()
    .replace(/^#+/, '')
    .replace(/[\u0000-\u001F\u007F]/g, '')
    .slice(0, 60)
    .trim();
  return cleaned || null;
}

function sanitizeLocationList(raw: unknown): string[] {
  if (!Array.isArray(raw)) return [];
  const seen = new Set<string>();
  const result: string[] = [];
  for (const item of raw) {
    const cleaned = sanitizeLocationTag(item);
    if (!cleaned) continue;
    const key = cleaned.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    result.push(cleaned);
    if (result.length >= 30) break;
  }
  return result;
}

export interface ProfileRow {
  id: string;
  name?: string | null;
  full_name?: string | null;
  display_name?: string | null;
  handle?: string | null;
  username?: string | null;
  role?: string | null;
  bio?: string | null;
  email?: string | null;
  avatar_url?: string | null;
  avatar_gradient?: string | null;
  verified?: boolean | null;
  is_verified?: boolean | null;
  preferred_location?: string | null;
  followed_locations?: string[] | null;
  created_at?: string | null;
}

export function mapProfileRowToUser(
  row: ProfileRow | null | undefined,
  fallback: {
    id: string;
    email?: string;
    metadata?: Record<string, unknown>;
  }
): UserAccount {
  const meta = fallback.metadata ?? {};
  const metaName =
    typeof meta.full_name === 'string' && meta.full_name.trim()
      ? meta.full_name
      : typeof meta.name === 'string' && meta.name.trim()
      ? meta.name
      : '';
  const metaHandle = typeof meta.handle === 'string' ? meta.handle : '';
  const metaRole = typeof meta.role === 'string' ? meta.role : '';
  const metaAvatar =
    typeof meta.avatar_url === 'string' && meta.avatar_url.trim()
      ? meta.avatar_url
      : '';

  const email = (row?.email ?? fallback.email ?? '').trim().toLowerCase();
  const emailPrefix = email ? email.split('@')[0] : 'lettore';

  const resolvedName =
    (row?.name || row?.full_name || row?.display_name || metaName || emailPrefix).trim() ||
    'Lettore Fonte Aperta';
  const resolvedHandle = normalizeHandle(
    row?.handle || row?.username || metaHandle,
    emailPrefix || resolvedName
  );
  const resolvedRole = (
    row?.role ||
    row?.bio ||
    metaRole ||
    'Lettore e contributore indipendente'
  ).trim();
  const avatarCandidate = row?.avatar_url || metaAvatar || undefined;
  const safeAvatar = sanitizeImageUrl(avatarCandidate) || undefined;
  const parsedDate = row?.created_at ? Date.parse(row.created_at) : NaN;

  const preferredLocation = sanitizeLocationTag(row?.preferred_location);
  const followedLocations = sanitizeLocationList(row?.followed_locations);

  return {
    id: row?.id || fallback.id,
    name: resolvedName,
    handle: resolvedHandle,
    role: resolvedRole,
    email,
    password: '',
    verified: Boolean(row?.verified ?? row?.is_verified ?? false),
    joinedAt: Number.isFinite(parsedDate) ? parsedDate : Date.now(),
    avatarUrl: safeAvatar,
    avatarGradient: row?.avatar_gradient || 'cobalt',
    authProvider: 'email',
    preferredLocation,
    followedLocations,
  };
}

export async function upsertUserProfile(user: UserAccount): Promise<UserAccount> {
  if (!supabase) return user;

  const safeAvatar = sanitizeImageUrl(user.avatarUrl) || null;
  const fullPayload = {
    id: user.id,
    name: user.name,
    full_name: user.name,
    handle: user.handle,
    role: user.role,
    email: user.email,
    avatar_url: safeAvatar,
    avatar_gradient: user.avatarGradient ?? 'cobalt',
    verified: user.verified,
  };

  try {
    const { data, error } = await supabase
      .from('profiles')
      .upsert(fullPayload, { onConflict: 'id' })
      .select('*')
      .maybeSingle();

    if (!error && data) {
      return mapProfileRowToUser(data as ProfileRow, {
        id: user.id,
        email: user.email,
      });
    }

    // Fallback 1: common standard columns (name, handle, role, avatar_url)
    if (error && (error.code === 'PGRST204' || error.code === '42703')) {
      const alt1 = await supabase
        .from('profiles')
        .upsert(
          {
            id: user.id,
            name: user.name,
            handle: user.handle,
            role: user.role,
            avatar_url: safeAvatar,
          },
          { onConflict: 'id' }
        )
        .select('*')
        .maybeSingle();

      if (!alt1.error && alt1.data) {
        return mapProfileRowToUser(alt1.data as ProfileRow, {
          id: user.id,
          email: user.email,
        });
      }

      // Fallback 2: Supabase starter schema (full_name, username, avatar_url)
      const alt2 = await supabase
        .from('profiles')
        .upsert(
          {
            id: user.id,
            full_name: user.name,
            username: user.handle.replace(/^@+/, ''),
            avatar_url: safeAvatar,
          },
          { onConflict: 'id' }
        )
        .select('*')
        .maybeSingle();

      if (!alt2.error && alt2.data) {
        return mapProfileRowToUser(alt2.data as ProfileRow, {
          id: user.id,
          email: user.email,
        });
      }
    }
  } catch {
    // Keep hydrated user object if profile upsert is blocked by RLS
  }

  return user;
}

/**
 * Loads the authenticated user's profile from public.profiles.
 * If no profile row exists yet, creates it automatically from user metadata.
 */
export async function ensureProfileForAuthUser(
  authUser: SupabaseAuthUser
): Promise<UserAccount> {
  const metadata = (authUser.user_metadata ?? {}) as Record<string, unknown>;

  const fallbackUser = mapProfileRowToUser(null, {
    id: authUser.id,
    email: authUser.email,
    metadata,
  });

  if (!supabase) return fallbackUser;

  try {
    const { data, error } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', authUser.id)
      .maybeSingle();

    if (error) {
      return fallbackUser;
    }

    const row = data as ProfileRow | null;
    if (!row) {
      return await upsertUserProfile(fallbackUser);
    }

    const mapped = mapProfileRowToUser(row, {
      id: authUser.id,
      email: authUser.email,
      metadata,
    });

    const rowHasName = Boolean((row.name || row.full_name || row.display_name || '').trim());
    const rowHasAvatar = Boolean((row.avatar_url || '').trim());
    if ((!rowHasName && mapped.name) || (!rowHasAvatar && mapped.avatarUrl)) {
      return await upsertUserProfile(mapped);
    }

    return mapped;
  } catch {
    return fallbackUser;
  }
}

export async function updateUserLocationsInSupabase(
  userId: string,
  preferredLocation: string | null,
  followedLocations: string[]
): Promise<boolean> {
  if (!supabase || !userId) return false;

  try {
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user || user.id !== userId) return false;

    const cleanPreferred = sanitizeLocationTag(preferredLocation);
    const cleanFollowed = sanitizeLocationList(followedLocations);

    const { data, error } = await supabase
      .from('profiles')
      .update({
        preferred_location: cleanPreferred,
        followed_locations: cleanFollowed,
      })
      .eq('id', user.id)
      .select('id')
      .maybeSingle();

    if (!error && data) {
      return true;
    }

    if (!error && !data) {
      const { error: upsertError } = await supabase
        .from('profiles')
        .upsert(
          {
            id: user.id,
            preferred_location: cleanPreferred,
            followed_locations: cleanFollowed,
          },
          { onConflict: 'id' }
        );
      return !upsertError;
    }

    return false;
  } catch {
    return false;
  }
}

export async function fetchProfilesFromSupabase(): Promise<UserAccount[]> {
  if (!supabase) return [];

  try {
    const { data, error } = await supabase.from('profiles').select('*').limit(100);
    if (error || !Array.isArray(data)) return [];

    return (data as ProfileRow[])
      .filter((row) => Boolean(row.id))
      .map((row) => mapProfileRowToUser(row, { id: row.id }));
  } catch {
    return [];
  }
}

interface ArticleRow {
  id: string;
  format?: string | null;
  is_live?: boolean | null;
  title?: string | null;
  summary?: string | null;
  content?: string | null;
  cover_image?: string | null;
  cover_image_url?: string | null;
  cover_caption?: string | null;
  tags?: string[] | null;
  local_tags?: string[] | null;
  location_tag?: string | null;
  author_id?: string | null;
  author_name?: string | null;
  author_handle?: string | null;
  author_role?: string | null;
  author_verified?: boolean | null;
  co_author?: CoAuthorInfo | null;
  created_at?: string | null;
  published_at?: string | number | null;
  read_minutes?: number | null;
  upvotes?: number | null;
  facts?: FactRow[] | null;
  sources?: PrimarySource[] | null;
  source_trust_count?: number | null;
  source_flag_count?: number | null;
  live_updates?: LiveUpdate[] | null;
  poll?: CivicPoll | null;
  market_tickers?: string[] | null;
  sections?: ArticleSection[] | null;
  profiles?: ProfileRow | ProfileRow[] | null;
}

function normalizeSections(raw: unknown, fallbackContent?: string | null): ArticleSection[] {
  if (Array.isArray(raw) && raw.length > 0) {
    return raw
      .map((item, idx): ArticleSection | null => {
        if (!item || typeof item !== 'object') return null;
        const obj = item as Record<string, unknown>;
        const content = typeof obj.content === 'string' ? obj.content : '';
        const imageUrl =
          typeof obj.imageUrl === 'string' ? sanitizeImageUrl(obj.imageUrl) : undefined;
        if (!content.trim() && !imageUrl) return null;
        return {
          id: typeof obj.id === 'string' && obj.id ? obj.id : `sec-${idx + 1}`,
          heading: typeof obj.heading === 'string' && obj.heading.trim() ? obj.heading : undefined,
          content,
          imageUrl: imageUrl || undefined,
          imageCaption:
            typeof obj.imageCaption === 'string' && obj.imageCaption.trim()
              ? obj.imageCaption
              : undefined,
        };
      })
      .filter((s): s is ArticleSection => Boolean(s));
  }

  if (fallbackContent && fallbackContent.trim()) {
    return [
      {
        id: 'sec-1',
        content: fallbackContent.trim(),
      },
    ];
  }

  return [];
}

function normalizeSources(raw: unknown): PrimarySource[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .map((item, idx): PrimarySource | null => {
      if (!item || typeof item !== 'object') return null;
      const obj = item as Record<string, unknown>;
      const label = typeof obj.label === 'string' ? obj.label.trim() : '';
      const url = typeof obj.url === 'string' ? obj.url.trim() : '';
      if (!label || !isSafeHttpUrl(url)) return null;
      return {
        id: typeof obj.id === 'string' && obj.id ? obj.id : `src-${idx + 1}`,
        label,
        url,
      };
    })
    .filter((s): s is PrimarySource => Boolean(s));
}

export function mapArticleRowToArticle(row: ArticleRow): Article | null {
  const title = (row.title ?? '').trim();
  if (!row.id || !title) return null;

  const joinedProfile = Array.isArray(row.profiles)
    ? row.profiles[0] ?? null
    : row.profiles ?? null;

  const authorName = (
    joinedProfile?.name ||
    joinedProfile?.full_name ||
    joinedProfile?.display_name ||
    row.author_name ||
    'Redazione Fonte Aperta'
  ).trim();

  const authorHandle = normalizeHandle(
    joinedProfile?.handle || joinedProfile?.username || row.author_handle,
    authorName
  );

  const authorRole = (
    joinedProfile?.role ||
    joinedProfile?.bio ||
    row.author_role ||
    'Contributore indipendente'
  ).trim();

  const authorVerified = Boolean(
    joinedProfile?.verified ?? joinedProfile?.is_verified ?? row.author_verified ?? false
  );

  const authorAvatarUrl = sanitizeImageUrl(joinedProfile?.avatar_url) || undefined;

  const sections = normalizeSections(row.sections, row.content);
  const summary = (row.summary ?? sections[0]?.content.slice(0, 180) ?? title).trim();
  const coverImage = sanitizeImageUrl(row.cover_image || row.cover_image_url);

  const rawTime = row.published_at ?? row.created_at;
  const parsedTime =
    typeof rawTime === 'number'
      ? rawTime
      : typeof rawTime === 'string'
      ? Date.parse(rawTime)
      : NaN;
  const publishedAt = Number.isFinite(parsedTime) ? parsedTime : Date.now();

  const combinedText = [summary, ...sections.map((s) => s.content)].join(' ');
  const readMinutes =
    typeof row.read_minutes === 'number' && row.read_minutes > 0
      ? row.read_minutes
      : Math.max(1, estimateReadingMinutes(combinedText));

  const tags =
    Array.isArray(row.tags) && row.tags.length > 0
      ? row.tags.filter((t): t is string => typeof t === 'string' && t.trim().length > 0)
      : ['Attualità'];

  const mergedLocalTags = sanitizeLocationList([
    ...(row.location_tag ? [row.location_tag] : []),
    ...(Array.isArray(row.local_tags) ? row.local_tags : []),
  ]);
  const localTags = mergedLocalTags.length > 0 ? mergedLocalTags : ['Italia'];

  const format = row.format === 'flash' || row.is_live ? 'flash' : 'deep-dive';
  const sources = normalizeSources(row.sources);

  return {
    id: String(row.id),
    format,
    isLive: Boolean(row.is_live),
    title,
    summary,
    coverImage,
    coverCaption: (row.cover_caption ?? title).trim(),
    tags,
    localTags,
    authorId: row.author_id || joinedProfile?.id || 'redazione',
    authorName,
    authorHandle,
    authorRole,
    authorVerified,
    authorAvatarUrl,
    coAuthor: row.co_author ?? undefined,
    publishedAt,
    readMinutes,
    upvotes: typeof row.upvotes === 'number' && row.upvotes >= 0 ? row.upvotes : 0,
    facts: Array.isArray(row.facts) ? row.facts : undefined,
    sources,
    sourceTrustCount:
      typeof row.source_trust_count === 'number' && row.source_trust_count >= 0
        ? row.source_trust_count
        : sources.length > 0
        ? 1
        : 0,
    sourceFlagCount:
      typeof row.source_flag_count === 'number' && row.source_flag_count >= 0
        ? row.source_flag_count
        : 0,
    liveUpdates: Array.isArray(row.live_updates) ? row.live_updates : undefined,
    poll: row.poll ?? undefined,
    marketTickers: Array.isArray(row.market_tickers) ? row.market_tickers : undefined,
    sections:
      sections.length > 0
        ? sections
        : [
            {
              id: 'sec-default',
              content: summary,
            },
          ],
  };
}

export async function fetchArticlesFromSupabase(): Promise<Article[]> {
  if (!supabase) return [];

  try {
    let { data, error } = await supabase
      .from('articles')
      .select('*, profiles(*)')
      .order('created_at', { ascending: false })
      .limit(60);

    if (error) {
      const retry = await supabase
        .from('articles')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(60);
      data = retry.data;
      error = retry.error;
    }

    if (error || !Array.isArray(data)) return [];

    return data
      .map((row) => mapArticleRowToArticle(row as ArticleRow))
      .filter((a): a is Article => Boolean(a));
  } catch {
    return [];
  }
}

export async function uploadArticleCover(
  userId: string,
  coverImage: string,
  slugBase: string
): Promise<string> {
  const trimmed = coverImage.trim();
  if (!trimmed) return '';
  if (isSafeHttpUrl(trimmed)) return trimmed;
  if (!supabase) return sanitizeImageUrl(trimmed);

  const parsed = parseAllowedImageDataUrl(trimmed);
  if (!parsed) return '';

  const safeSlug = (slugBase || 'cover').replace(/[^a-z0-9-]/gi, '').slice(0, 32) || 'cover';
  const safeUser = userId.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 48) || 'author';
  const objectPath = `${safeUser}/${Date.now()}-${safeSlug}.${parsed.extension}`;

  try {
    const { error } = await supabase.storage
      .from(ARTICLE_COVERS_BUCKET)
      .upload(objectPath, parsed.blob, {
        contentType: parsed.contentType,
        cacheControl: '3600',
        upsert: false,
      });

    if (error) {
      return trimmed;
    }

    const { data } = supabase.storage.from(ARTICLE_COVERS_BUCKET).getPublicUrl(objectPath);
    return isSafeHttpUrl(data?.publicUrl) ? data.publicUrl : trimmed;
  } catch {
    return trimmed;
  }
}

export async function insertArticleToSupabase(
  article: Article,
  expectedUserId: string
): Promise<Article | null> {
  if (!supabase) return null;

  try {
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user || user.id !== expectedUserId) {
      return null;
    }

    const uploadedCoverUrl = await uploadArticleCover(
      user.id,
      article.coverImage,
      article.title
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .slice(0, 32)
    );

    const safeSources = (article.sources ?? []).filter((s) => isSafeHttpUrl(s.url));
    const cleanedLocalTags = sanitizeLocationList(article.localTags);
    const primaryLocationTag =
      cleanedLocalTags.find((loc) => loc.toLowerCase() !== 'italia') ??
      cleanedLocalTags[0] ??
      'Italia';

    const fullPayload = {
      title: article.title,
      summary: article.summary,
      format: article.format,
      is_live: Boolean(article.isLive),
      cover_image: uploadedCoverUrl,
      cover_caption: article.coverCaption,
      tags: article.tags,
      local_tags: cleanedLocalTags.length > 0 ? cleanedLocalTags : ['Italia'],
      location_tag: primaryLocationTag,
      author_id: user.id,
      read_minutes: article.readMinutes ?? 3,
      upvotes: article.upvotes,
      facts: article.facts ?? [],
      sources: safeSources,
      source_trust_count: article.sourceTrustCount,
      source_flag_count: article.sourceFlagCount,
      live_updates: article.liveUpdates ?? null,
      poll: article.poll ?? null,
      market_tickers: article.marketTickers ?? null,
      sections: article.sections,
    };

    let { data, error } = await supabase
      .from('articles')
      .insert(fullPayload)
      .select('*, profiles(*)')
      .maybeSingle();

    if (error && (error.code === 'PGRST204' || error.code === '42703')) {
      const compactPayload = {
        title: article.title,
        summary: article.summary,
        cover_image: uploadedCoverUrl,
        tags: article.tags,
        location_tag: primaryLocationTag,
        sections: article.sections,
        author_id: user.id,
      };
      const retry = await supabase
        .from('articles')
        .insert(compactPayload)
        .select('*, profiles(*)')
        .maybeSingle();
      data = retry.data;
      error = retry.error;
    }

    if (error || !data) {
      return uploadedCoverUrl !== article.coverImage
        ? { ...article, coverImage: uploadedCoverUrl }
        : null;
    }

    const mapped = mapArticleRowToArticle(data as ArticleRow);
    return mapped
      ? {
          ...article,
          ...mapped,
          coverImage: mapped.coverImage || uploadedCoverUrl,
        }
      : { ...article, coverImage: uploadedCoverUrl };
  } catch {
    return null;
  }
}

interface BookmarkRow {
  id?: string;
  user_id?: string;
  article_id?: string;
  dossier_name?: string | null;
  dossier?: string | null;
  created_at?: string | null;
}

export async function fetchUserBookmarksFromSupabase(
  userId: string
): Promise<{ savedIds: string[]; dossiers: BookmarkDossier[] } | null> {
  if (!supabase) return null;

  try {
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user || user.id !== userId) return null;

    const { data, error } = await supabase
      .from('bookmarks')
      .select('*')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false });

    if (error || !Array.isArray(data)) return null;

    const savedSet = new Set<string>();
    const dossierMap = new Map<string, BookmarkDossier>();

    (data as BookmarkRow[]).forEach((row) => {
      const articleId = row.article_id ? String(row.article_id) : '';
      if (!articleId) return;
      savedSet.add(articleId);

      const dossierName = (row.dossier_name ?? row.dossier ?? '').trim();
      if (dossierName) {
        const key = dossierName.toLowerCase();
        const existing = dossierMap.get(key);
        const createdAt = row.created_at ? Date.parse(row.created_at) : Date.now();
        if (existing) {
          if (!existing.articleIds.includes(articleId)) {
            existing.articleIds.push(articleId);
          }
        } else {
          dossierMap.set(key, {
            id: `dossier-${key.replace(/[^a-z0-9]+/g, '-')}`,
            name: dossierName,
            articleIds: [articleId],
            createdAt: Number.isFinite(createdAt) ? createdAt : Date.now(),
          });
        }
      }
    });

    return {
      savedIds: Array.from(savedSet),
      dossiers: Array.from(dossierMap.values()),
    };
  } catch {
    return null;
  }
}

export async function saveBookmarkInSupabase(
  userId: string,
  articleId: string,
  dossierName?: string | null
): Promise<boolean> {
  if (!supabase) return false;

  try {
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user || user.id !== userId) return false;

    const cleanDossier = dossierName?.trim() || null;

    let existingQuery = supabase
      .from('bookmarks')
      .select('id')
      .eq('user_id', user.id)
      .eq('article_id', articleId);

    if (cleanDossier) {
      existingQuery = existingQuery.eq('dossier_name', cleanDossier);
    }

    const existing = await existingQuery.limit(1);
    if (!existing.error && existing.data && existing.data.length > 0) {
      return true;
    }

    const payload: Record<string, unknown> = {
      user_id: user.id,
      article_id: articleId,
    };
    if (cleanDossier) {
      payload.dossier_name = cleanDossier;
    }

    let { error } = await supabase.from('bookmarks').insert(payload);

    if (error && (error.code === 'PGRST204' || error.code === '42703') && cleanDossier) {
      const retry = await supabase.from('bookmarks').insert({
        user_id: user.id,
        article_id: articleId,
      });
      error = retry.error;
    }

    return !error;
  } catch {
    return false;
  }
}

export async function removeBookmarkInSupabase(
  userId: string,
  articleId: string,
  dossierName?: string | null
): Promise<boolean> {
  if (!supabase) return false;

  try {
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user || user.id !== userId) return false;

    let query = supabase
      .from('bookmarks')
      .delete()
      .eq('user_id', user.id)
      .eq('article_id', articleId);

    if (dossierName?.trim()) {
      query = query.eq('dossier_name', dossierName.trim());
    }

    const { error } = await query;
    return !error;
  } catch {
    return false;
  }
}

export async function deleteDossierInSupabase(
  userId: string,
  dossierName: string
): Promise<boolean> {
  if (!supabase || !dossierName.trim()) return false;

  try {
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user || user.id !== userId) return false;

    const { error } = await supabase
      .from('bookmarks')
      .delete()
      .eq('user_id', user.id)
      .eq('dossier_name', dossierName.trim());

    return !error;
  } catch {
    return false;
  }
}
