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
  subtitle?: string | null;
  summary?: string | null;
  content?: string | null;
  category?: string | null;
  cover_url?: string | null;
  cover_image?: string | null;
  cover_image_url?: string | null;
  cover_caption?: string | null;
  tags?: string[] | null;
  local_tags?: string[] | null;
  location_tags?: string[] | null;
  location_tag?: string | null;
  author_id?: string | null;
  author_name?: string | null;
  author_handle?: string | null;
  author_role?: string | null;
  author_verified?: boolean | null;
  co_author?: CoAuthorInfo | null;
  created_at?: string | null;
  published_at?: string | number | null;
  read_time?: number | string | null;
  read_minutes?: number | null;
  upvotes?: number | null;
  facts?: FactRow[] | null;
  sources?: PrimarySource[] | null;
  verified_sources?: unknown;
  source_trust_count?: number | null;
  source_flag_count?: number | null;
  live_updates?: LiveUpdate[] | null;
  poll?: CivicPoll | null;
  market_tickers?: string[] | null;
  sections?: ArticleSection[] | null;
  profiles?: ProfileRow | ProfileRow[] | null;
}

function formatSupabaseError(error: unknown, fallback = 'Errore sconosciuto di Supabase'): string {
  if (!error) return fallback;
  if (typeof error === 'object') {
    const errObj = error as { message?: unknown; details?: unknown; hint?: unknown };
    const message =
      typeof errObj.message === 'string' && errObj.message.trim() ? errObj.message.trim() : '';
    const details =
      typeof errObj.details === 'string' && errObj.details.trim() ? errObj.details.trim() : '';
    const hint =
      typeof errObj.hint === 'string' && errObj.hint.trim() ? errObj.hint.trim() : '';

    if (message) {
      const extra = [details, hint].filter(Boolean).join(' · ');
      return extra ? `${message} (${extra})` : message;
    }
  }
  if (error instanceof Error && error.message.trim()) {
    return error.message.trim();
  }
  return String(error) || fallback;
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
    const trimmed = fallbackContent.trim();
    if (/^##\s+/m.test(trimmed)) {
      const blocks = trimmed
        .split(/(?=^##\s+)/m)
        .map((block) => block.trim())
        .filter(Boolean);
      const parsed = blocks
        .map((block, idx): ArticleSection | null => {
          const headingMatch = /^##\s+(.+?)(?:\n+([\s\S]*))?$/.exec(block);
          if (headingMatch) {
            const heading = headingMatch[1].trim();
            const body = (headingMatch[2] ?? '').trim();
            if (!heading && !body) return null;
            return {
              id: `sec-${idx + 1}`,
              heading: heading || undefined,
              content: body,
            };
          }
          return {
            id: `sec-${idx + 1}`,
            content: block,
          };
        })
        .filter((s): s is ArticleSection => Boolean(s));
      if (parsed.length > 0) return parsed;
    }

    return [
      {
        id: 'sec-1',
        content: trimmed,
      },
    ];
  }

  return [];
}

function normalizeSources(raw: unknown): PrimarySource[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .map((item, idx): PrimarySource | null => {
      if (typeof item === 'string') {
        const url = item.trim();
        if (!isSafeHttpUrl(url)) return null;
        return {
          id: `src-${idx + 1}`,
          label: url,
          url,
        };
      }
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

function parseReadMinutes(raw: number | string | null | undefined): number | null {
  if (typeof raw === 'number' && Number.isFinite(raw) && raw > 0) {
    return Math.round(raw);
  }
  if (typeof raw === 'string') {
    const match = /\d+/.exec(raw);
    if (match) {
      const parsed = Number.parseInt(match[0], 10);
      if (Number.isFinite(parsed) && parsed > 0) return parsed;
    }
  }
  return null;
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
  const summary = (
    row.subtitle ??
    row.summary ??
    sections[0]?.content.slice(0, 180) ??
    title
  ).trim();
  const coverImage = sanitizeImageUrl(row.cover_url || row.cover_image || row.cover_image_url);

  const rawTime = row.published_at ?? row.created_at;
  const parsedTime =
    typeof rawTime === 'number'
      ? rawTime
      : typeof rawTime === 'string'
      ? Date.parse(rawTime)
      : NaN;
  const publishedAt = Number.isFinite(parsedTime) ? parsedTime : Date.now();

  const combinedText = [summary, ...sections.map((s) => s.content)].join(' ');
  const parsedReadMinutes =
    parseReadMinutes(row.read_time) ?? parseReadMinutes(row.read_minutes);
  const readMinutes =
    parsedReadMinutes ?? Math.max(1, estimateReadingMinutes(combinedText));

  const rawTags = Array.isArray(row.tags)
    ? row.tags.filter((t): t is string => typeof t === 'string' && t.trim().length > 0)
    : [];
  const category = typeof row.category === 'string' ? row.category.trim() : '';
  const tags =
    rawTags.length > 0 ? rawTags : category ? [category] : ['Attualità'];

  const mergedLocalTags = sanitizeLocationList([
    ...(row.location_tag ? [row.location_tag] : []),
    ...(Array.isArray(row.location_tags) ? row.location_tags : []),
    ...(Array.isArray(row.local_tags) ? row.local_tags : []),
  ]);
  const localTags = mergedLocalTags.length > 0 ? mergedLocalTags : ['Italia'];

  const format = row.format === 'flash' || row.is_live ? 'flash' : 'deep-dive';
  const sources = normalizeSources(row.verified_sources ?? row.sources);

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

export async function fetchUserArticlesFromSupabase(userId: string): Promise<Article[]> {
  if (!supabase || !userId) return [];

  try {
    let { data, error } = await supabase
      .from('articles')
      .select('*, profiles(*)')
      .eq('author_id', userId)
      .order('created_at', { ascending: false });

    if (error) {
      const retry = await supabase
        .from('articles')
        .select('*')
        .eq('author_id', userId)
        .order('created_at', { ascending: false });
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
): Promise<string | null> {
  const trimmed = coverImage.trim();
  if (!trimmed) return null;
  if (isSafeHttpUrl(trimmed)) return trimmed;
  if (!supabase) return null;

  const parsed = parseAllowedImageDataUrl(trimmed);
  if (!parsed) return null;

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
      return null;
    }

    const { data } = supabase.storage.from(ARTICLE_COVERS_BUCKET).getPublicUrl(objectPath);
    return isSafeHttpUrl(data?.publicUrl) ? data.publicUrl : null;
  } catch {
    return null;
  }
}

export async function insertArticleToSupabase(
  article: Article,
  expectedUserId: string
): Promise<Article> {
  if (!supabase) {
    throw new Error(
      'Supabase non configurato. Imposta VITE_SUPABASE_URL e VITE_SUPABASE_ANON_KEY.'
    );
  }

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError) {
    throw new Error(formatSupabaseError(authError));
  }
  if (!user || user.id !== expectedUserId) {
    throw new Error('Sessione utente non valida o scaduta. Effettua nuovamente l’accesso.');
  }

  // Ensure author profile row exists in public.profiles before inserting article
  const { error: profileUpsertError } = await supabase
    .from('profiles')
    .upsert({ id: user.id }, { onConflict: 'id' });

  if (profileUpsertError) {
    const { data: existingProfile } = await supabase
      .from('profiles')
      .select('id')
      .eq('id', user.id)
      .maybeSingle();

    if (!existingProfile) {
      throw new Error(formatSupabaseError(profileUpsertError));
    }
  }

  // Upload cover image if present; proceed with cover_url: null if absent or upload fails
  const uploadedCoverUrl = article.coverImage.trim()
    ? await uploadArticleCover(
        user.id,
        article.coverImage,
        article.title
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, '-')
          .slice(0, 32)
      )
    : null;

  const safeSources = (article.sources ?? []).filter((s) => isSafeHttpUrl(s.url));
  const cleanedTags = article.tags.map((t) => t.trim()).filter(Boolean);
  const cleanedLocalTags = sanitizeLocationList(article.localTags);
  const primaryLocationTag =
    cleanedLocalTags.find((loc) => loc.toLowerCase() !== 'italia') ??
    cleanedLocalTags[0] ??
    null;

  const serializedContent = article.sections
    .map((sec) => {
      const parts: string[] = [];
      if (sec.heading?.trim()) parts.push(`## ${sec.heading.trim()}`);
      if (sec.content.trim()) parts.push(sec.content.trim());
      return parts.join('\n\n');
    })
    .filter(Boolean)
    .join('\n\n');

  const insertPayload: Record<string, unknown> = {
    author_id: user.id,
    title: article.title.trim(),
    cover_url: uploadedCoverUrl,
  };

  if (article.summary.trim()) {
    insertPayload.subtitle = article.summary.trim();
  }
  if (serializedContent) {
    insertPayload.content = serializedContent;
  }
  if (cleanedTags.length > 0) {
    insertPayload.category = cleanedTags[0];
    insertPayload.tags = cleanedTags;
  }
  if (primaryLocationTag) {
    insertPayload.location_tag = primaryLocationTag;
  }
  if (cleanedLocalTags.length > 0) {
    insertPayload.location_tags = cleanedLocalTags;
  }
  if (typeof article.readMinutes === 'number' && article.readMinutes > 0) {
    insertPayload.read_time = article.readMinutes;
  }
  if (safeSources.length > 0) {
    insertPayload.verified_sources = safeSources;
  }

  const { data, error } = await supabase
    .from('articles')
    .insert(insertPayload)
    .select('*')
    .maybeSingle();

  if (error) {
    throw new Error(formatSupabaseError(error));
  }

  if (!data) {
    throw new Error('Inserimento completato senza dati restituiti dal database.');
  }

  const mapped = mapArticleRowToArticle(data as ArticleRow);
  return mapped
    ? {
        ...article,
        ...mapped,
        authorName: article.authorName,
        authorHandle: article.authorHandle,
        authorRole: article.authorRole,
        authorVerified: article.authorVerified,
        authorAvatarUrl: article.authorAvatarUrl,
        coverImage: mapped.coverImage || uploadedCoverUrl || '',
      }
    : { ...article, coverImage: uploadedCoverUrl || '' };
}

export async function updateArticleInSupabase(
  articleId: string,
  article: Article,
  expectedUserId: string
): Promise<Article> {
  if (!supabase) {
    throw new Error(
      'Supabase non configurato. Imposta VITE_SUPABASE_URL e VITE_SUPABASE_ANON_KEY.'
    );
  }

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError) {
    throw new Error(formatSupabaseError(authError));
  }
  if (!user || user.id !== expectedUserId || user.id !== article.authorId) {
    throw new Error('Puoi modificare esclusivamente gli articoli pubblicati con il tuo account.');
  }

  const rawCover = article.coverImage.trim();
  const resolvedCoverUrl = rawCover
    ? await uploadArticleCover(
        user.id,
        rawCover,
        article.title
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, '-')
          .slice(0, 32)
      )
    : null;

  const cleanedTags = article.tags.map((t) => t.trim()).filter(Boolean);
  const cleanedLocalTags = sanitizeLocationList(article.localTags);
  const primaryLocationTag =
    cleanedLocalTags.find((loc) => loc.toLowerCase() !== 'italia') ??
    cleanedLocalTags[0] ??
    'Italia';

  const serializedContent = article.sections
    .map((sec) => {
      const parts: string[] = [];
      if (sec.heading?.trim()) parts.push(`## ${sec.heading.trim()}`);
      if (sec.content.trim()) parts.push(sec.content.trim());
      return parts.join('\n\n');
    })
    .filter(Boolean)
    .join('\n\n');

  const basePayload: Record<string, unknown> = {
    title: article.title.trim(),
    subtitle: article.summary.trim() || null,
    content: serializedContent,
    category: cleanedTags[0] || 'Attualità',
    tags: cleanedTags.length > 0 ? cleanedTags : ['Attualità'],
    location_tag: primaryLocationTag,
    location_tags: cleanedLocalTags.length > 0 ? cleanedLocalTags : ['Italia'],
    cover_url: resolvedCoverUrl,
  };

  let { data, error } = await supabase
    .from('articles')
    .update({
      ...basePayload,
      updated_at: new Date().toISOString(),
    })
    .eq('id', articleId)
    .eq('author_id', user.id)
    .select('*')
    .maybeSingle();

  // Graceful retry if the table schema does not include an updated_at column
  if (
    error &&
    (error.code === 'PGRST204' || error.code === '42703') &&
    `${error.message ?? ''} ${error.details ?? ''}`.toLowerCase().includes('updated_at')
  ) {
    const retry = await supabase
      .from('articles')
      .update(basePayload)
      .eq('id', articleId)
      .eq('author_id', user.id)
      .select('*')
      .maybeSingle();
    data = retry.data;
    error = retry.error;
  }

  if (error) {
    throw new Error(formatSupabaseError(error));
  }

  if (!data) {
    throw new Error('Aggiornamento non riuscito: articolo non trovato o permessi insufficienti.');
  }

  const mapped = mapArticleRowToArticle(data as ArticleRow);
  return mapped
    ? {
        ...article,
        ...mapped,
        authorName: article.authorName,
        authorHandle: article.authorHandle,
        authorRole: article.authorRole,
        authorVerified: article.authorVerified,
        authorAvatarUrl: article.authorAvatarUrl,
        coverImage: resolvedCoverUrl ?? '',
      }
    : { ...article, coverImage: resolvedCoverUrl ?? '' };
}

function extractArticleCoverStoragePath(coverUrl: string | null | undefined): string | null {
  if (!coverUrl) return null;
  const trimmed = coverUrl.trim();
  if (!isSafeHttpUrl(trimmed)) return null;

  try {
    const parsed = new URL(trimmed);
    const marker = `/storage/v1/object/public/${ARTICLE_COVERS_BUCKET}/`;
    const idx = parsed.pathname.indexOf(marker);
    if (idx === -1) return null;
    const rawPath = decodeURIComponent(parsed.pathname.slice(idx + marker.length)).replace(
      /^\/+/,
      ''
    );
    if (!rawPath || rawPath.includes('..')) return null;
    return rawPath;
  } catch {
    return null;
  }
}

export async function deleteArticleFromSupabase(
  article: Pick<Article, 'id' | 'authorId' | 'coverImage'>,
  expectedUserId: string
): Promise<void> {
  if (!supabase) {
    throw new Error(
      'Supabase non configurato. Imposta VITE_SUPABASE_URL e VITE_SUPABASE_ANON_KEY.'
    );
  }

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError) {
    throw new Error(formatSupabaseError(authError));
  }
  if (!user || user.id !== expectedUserId || user.id !== article.authorId) {
    throw new Error('Puoi eliminare esclusivamente gli articoli pubblicati con il tuo account.');
  }

  const { error } = await supabase
    .from('articles')
    .delete()
    .eq('id', article.id)
    .eq('author_id', user.id);

  if (error) {
    throw new Error(formatSupabaseError(error));
  }

  // Best-effort removal of cover image from article-covers Storage bucket
  const storagePath = extractArticleCoverStoragePath(article.coverImage);
  if (storagePath) {
    try {
      await supabase.storage.from(ARTICLE_COVERS_BUCKET).remove([storagePath]);
    } catch {
      // Ignore storage cleanup errors after successful article deletion
    }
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
