import { createClient, SupabaseClient, User as SupabaseAuthUser } from '@supabase/supabase-js';
import {
  Article,
  ArticleReport,
  ArticleSection,
  ArticleStatus,
  CivicPoll,
  CoAuthorInfo,
  FactRow,
  KeyDataTable,
  LiveUpdate,
  MarketTickerCard,
  ModerationQueueItem,
  PrimarySource,
  UserAccount,
  UserRole,
} from '../types';
import { isSystemRoleValue, normalizeUserRole } from '../components/RoleBadge';
import { estimateReadingMinutes } from '../utils/dateUtils';
import {
  hasLiveTag,
  isLiveTagLabel,
  sanitizeTagList,
  stripHashPrefix,
  withLiveTag,
} from '../utils/tagUtils';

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
export const ARTICLE_IMAGES_BUCKET = 'article-images';
export const AVATARS_BUCKET = 'avatars';
const MAX_COVER_UPLOAD_BYTES = 5 * 1024 * 1024;
const MAX_GALLERY_UPLOAD_BYTES = 8 * 1024 * 1024;
const MAX_AVATAR_UPLOAD_BYTES = 5 * 1024 * 1024;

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

export function normalizeHttpUrl(rawUrl: string | null | undefined): string {
  if (!rawUrl) return '';
  const trimmed = rawUrl.trim();
  if (!trimmed) return '';
  if (isSafeHttpUrl(trimmed)) return trimmed;
  if (!/^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(trimmed) && trimmed.includes('.')) {
    const prefixed = `https://${trimmed}`;
    if (isSafeHttpUrl(prefixed)) return prefixed;
  }
  return '';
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
  verified_articles_count?: number | null;
  email?: string | null;
  avatar_url?: string | null;
  avatar_gradient?: string | null;
  verified?: boolean | null;
  is_verified?: boolean | null;
  preferred_location?: string | null;
  followed_locations?: string[] | null;
  followed_topics?: string[] | null;
  onboarding_completed?: boolean | null;
  privacy_accepted_at?: string | null;
  created_at?: string | null;
}

export function normalizeArticleStatus(raw: unknown): ArticleStatus {
  if (typeof raw !== 'string') return 'published';
  const normalized = raw.trim().toLowerCase();
  if (normalized === 'pending' || normalized === 'pending_review') return 'pending';
  if (normalized === 'under_review' || normalized === 'in_review') return 'under_review';
  if (normalized === 'rejected') return 'rejected';
  return 'published';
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
  const metaBio = typeof meta.bio === 'string' ? meta.bio : '';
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

  // Authorization role hierarchy from public.profiles.role ('reader' | 'contributor' | 'editor' | 'admin')
  const accountRole: UserRole = normalizeUserRole(row?.role);
  const rawVerifiedCount = row?.verified_articles_count;
  const verifiedArticlesCount =
    typeof rawVerifiedCount === 'number' && Number.isFinite(rawVerifiedCount) && rawVerifiedCount >= 0
      ? Math.floor(rawVerifiedCount)
      : 0;

  // Editorial bio text (never display raw system role token like "reader" as bio)
  const bioFromRow =
    (row?.bio && row.bio.trim()) ||
    (row?.role && !isSystemRoleValue(row.role) ? row.role.trim() : '');
  const bioFromMeta =
    metaBio.trim() || (!isSystemRoleValue(metaRole) ? metaRole.trim() : '');
  const resolvedRole = (
    bioFromRow ||
    bioFromMeta ||
    'Lettore e contributore indipendente'
  ).trim();

  const rowAvatar = typeof row?.avatar_url === 'string' ? row.avatar_url.trim() : '';
  const avatarCandidate = rowAvatar || metaAvatar || undefined;
  const safeAvatar = sanitizeImageUrl(avatarCandidate) || undefined;
  const parsedDate = row?.created_at ? Date.parse(row.created_at) : NaN;

  const preferredLocation = sanitizeLocationTag(row?.preferred_location);
  const followedLocations = sanitizeLocationList(row?.followed_locations);
  const followedTopics = Array.isArray(row?.followed_topics)
    ? sanitizeTagList(row.followed_topics)
    : [];
  const onboardingCompleted =
    typeof row?.onboarding_completed === 'boolean' ? row.onboarding_completed : undefined;
  const metaPrivacyAcceptedAt =
    typeof meta.privacy_accepted_at === 'string' && meta.privacy_accepted_at.trim()
      ? meta.privacy_accepted_at.trim()
      : null;
  const privacyAcceptedAt =
    typeof row?.privacy_accepted_at === 'string' && row.privacy_accepted_at.trim()
      ? row.privacy_accepted_at.trim()
      : metaPrivacyAcceptedAt;

  return {
    id: row?.id || fallback.id,
    name: resolvedName,
    handle: resolvedHandle,
    role: resolvedRole,
    accountRole,
    verifiedArticlesCount,
    email,
    password: '',
    verified: Boolean(row?.verified ?? row?.is_verified ?? accountRole !== 'reader'),
    joinedAt: Number.isFinite(parsedDate) ? parsedDate : Date.now(),
    avatarUrl: safeAvatar,
    avatarGradient: row?.avatar_gradient || 'cobalt',
    authProvider: 'email',
    preferredLocation,
    followedLocations,
    followedTopics,
    onboardingCompleted,
    privacyAcceptedAt,
  };
}

export async function upsertUserProfile(user: UserAccount): Promise<UserAccount> {
  if (!supabase) return user;

  const safeAvatar = sanitizeImageUrl(user.avatarUrl) || null;
  // IMPORTANT: Never overwrite public.profiles.role with free-text bio strings.
  const fullPayload: Record<string, unknown> = {
    id: user.id,
    name: user.name,
    full_name: user.name,
    handle: user.handle,
    bio: user.role,
    email: user.email,
    avatar_url: safeAvatar,
    avatar_gradient: user.avatarGradient ?? 'cobalt',
    ...(typeof user.onboardingCompleted === 'boolean'
      ? { onboarding_completed: user.onboardingCompleted }
      : {}),
    ...(user.privacyAcceptedAt ? { privacy_accepted_at: user.privacyAcceptedAt } : {}),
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

    // Fallback 1: standard columns without optional email/avatar_gradient/full_name
    if (error && (error.code === 'PGRST204' || error.code === '42703')) {
      const alt1 = await supabase
        .from('profiles')
        .upsert(
          {
            id: user.id,
            name: user.name,
            handle: user.handle,
            bio: user.role,
            avatar_url: safeAvatar,
            ...(user.privacyAcceptedAt ? { privacy_accepted_at: user.privacyAcceptedAt } : {}),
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

      // Fallback 2: minimal columns (name, handle, avatar_url)
      const alt2 = await supabase
        .from('profiles')
        .upsert(
          {
            id: user.id,
            name: user.name,
            handle: user.handle,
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

      // Fallback 3: Supabase starter schema (full_name, username, avatar_url)
      const alt3 = await supabase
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

      if (!alt3.error && alt3.data) {
        return mapProfileRowToUser(alt3.data as ProfileRow, {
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

export async function uploadUserAvatarToSupabase(
  userId: string,
  file: File
): Promise<string> {
  if (!supabase) {
    throw new Error('Supabase non configurato. Impossibile caricare la foto profilo.');
  }
  if (!file || !file.type.startsWith('image/')) {
    throw new Error('Seleziona un file immagine valido (JPG, PNG, WebP o AVIF).');
  }
  if (file.size > MAX_AVATAR_UPLOAD_BYTES) {
    throw new Error('L’immagine supera il limite massimo di 5 MB. Scegli un file più leggero.');
  }

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user || user.id !== userId) {
    throw new Error('Sessione scaduta o non valida. Effettua nuovamente l’accesso.');
  }

  const nameParts = file.name.split('.');
  const rawExt = nameParts.length > 1 ? nameParts.pop()?.toLowerCase() ?? '' : '';
  const safeExtFromName = /^[a-z0-9]{2,5}$/.test(rawExt) ? rawExt : '';
  const extFromMime =
    file.type === 'image/png'
      ? 'png'
      : file.type === 'image/webp'
      ? 'webp'
      : file.type === 'image/avif'
      ? 'avif'
      : file.type === 'image/gif'
      ? 'gif'
      : 'jpg';
  const ext = safeExtFromName || extFromMime;

  const filePath = `${user.id}/${Date.now()}.${ext}`;

  const { error: uploadError } = await supabase.storage
    .from(AVATARS_BUCKET)
    .upload(filePath, file, {
      cacheControl: '3600',
      upsert: true,
      contentType: file.type || `image/${ext === 'jpg' ? 'jpeg' : ext}`,
    });

  if (uploadError) {
    throw new Error(
      `Impossibile caricare la foto profilo su Storage: ${formatSupabaseError(uploadError)}`
    );
  }

  const { data: publicUrlData } = supabase.storage
    .from(AVATARS_BUCKET)
    .getPublicUrl(filePath);

  const publicUrl = publicUrlData?.publicUrl?.trim() ?? '';
  if (!publicUrl || !isSafeHttpUrl(publicUrl)) {
    throw new Error('Impossibile ottenere l’URL pubblico della foto profilo.');
  }

  return publicUrl;
}

export async function updateUserAvatarInSupabase(
  userId: string,
  publicUrl: string | null
): Promise<UserAccount | null> {
  if (!supabase) {
    throw new Error('Supabase non configurato. Impossibile aggiornare la foto profilo.');
  }

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user || user.id !== userId) {
    throw new Error('Sessione scaduta o non valida. Effettua nuovamente l’accesso.');
  }

  const safeAvatar = publicUrl ? sanitizeImageUrl(publicUrl) || null : null;
  if (publicUrl && !safeAvatar) {
    throw new Error('URL della foto profilo non valido.');
  }

  let { data, error } = await supabase
    .from('profiles')
    .update({ avatar_url: safeAvatar })
    .eq('id', user.id)
    .select('*')
    .maybeSingle();

  if (!error && !data) {
    const upserted = await supabase
      .from('profiles')
      .upsert({ id: user.id, avatar_url: safeAvatar }, { onConflict: 'id' })
      .select('*')
      .maybeSingle();
    data = upserted.data;
    error = upserted.error;
  }

  if (error) {
    throw new Error(
      `Impossibile salvare la foto nel profilo: ${formatSupabaseError(error)}`
    );
  }

  const { error: metaError } = await supabase.auth.updateUser({
    data: { avatar_url: safeAvatar },
  });

  if (metaError) {
    throw new Error(
      `Foto salvata nel profilo ma impossibile aggiornare i metadati account: ${formatSupabaseError(metaError)}`
    );
  }

  if (!data) return null;
  return mapProfileRowToUser(data as ProfileRow, {
    id: user.id,
    email: user.email,
    metadata: {
      ...(user.user_metadata ?? {}),
      avatar_url: safeAvatar,
    },
  });
}

export async function updateUserProfileInSupabase(
  user: UserAccount
): Promise<UserAccount> {
  if (!supabase) {
    throw new Error('Supabase non configurato. Impossibile salvare il profilo.');
  }

  const {
    data: { user: authUser },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !authUser || authUser.id !== user.id) {
    throw new Error('Sessione scaduta o non valida. Effettua nuovamente l’accesso.');
  }

  const safeAvatar = user.avatarUrl ? sanitizeImageUrl(user.avatarUrl) || null : null;

  const candidatePayloads: Record<string, unknown>[] = [
    {
      name: user.name,
      full_name: user.name,
      bio: user.role,
      avatar_url: safeAvatar,
      avatar_gradient: user.avatarGradient ?? 'cobalt',
    },
    {
      name: user.name,
      bio: user.role,
      avatar_url: safeAvatar,
    },
    {
      full_name: user.name,
      avatar_url: safeAvatar,
    },
    {
      name: user.name,
      avatar_url: safeAvatar,
    },
    {
      avatar_url: safeAvatar,
    },
  ];

  let savedRow: ProfileRow | null = null;
  let lastError: unknown = null;

  for (const payload of candidatePayloads) {
    const res = await supabase
      .from('profiles')
      .update(payload)
      .eq('id', authUser.id)
      .select('*')
      .maybeSingle();

    if (!res.error) {
      if (res.data) {
        savedRow = res.data as ProfileRow;
        lastError = null;
        break;
      }
      // Profile row did not exist yet -> insert/upsert
      const upsertRes = await supabase
        .from('profiles')
        .upsert({ id: authUser.id, ...payload }, { onConflict: 'id' })
        .select('*')
        .maybeSingle();

      if (!upsertRes.error) {
        savedRow = (upsertRes.data as ProfileRow | null) ?? null;
        lastError = null;
        break;
      }
      lastError = upsertRes.error;
      if (upsertRes.error.code !== 'PGRST204' && upsertRes.error.code !== '42703') {
        break;
      }
      continue;
    }

    lastError = res.error;
    if (res.error.code !== 'PGRST204' && res.error.code !== '42703') {
      break;
    }
  }

  if (lastError) {
    throw new Error(
      `Impossibile aggiornare il profilo su Supabase: ${formatSupabaseError(lastError)}`
    );
  }

  const { error: metaError } = await supabase.auth.updateUser({
    data: {
      name: user.name,
      full_name: user.name,
      bio: user.role,
      avatar_url: safeAvatar,
    },
  });

  if (metaError) {
    throw new Error(
      `Profilo salvato ma impossibile aggiornare i metadati account: ${formatSupabaseError(metaError)}`
    );
  }

  if (savedRow) {
    const mapped = mapProfileRowToUser(savedRow, {
      id: authUser.id,
      email: authUser.email ?? user.email,
      metadata: {
        ...(authUser.user_metadata ?? {}),
        name: user.name,
        full_name: user.name,
        bio: user.role,
        avatar_url: safeAvatar,
      },
    });
    return {
      ...mapped,
      avatarUrl: safeAvatar ?? undefined,
      avatarGradient: user.avatarGradient ?? mapped.avatarGradient,
    };
  }

  return {
    ...user,
    avatarUrl: safeAvatar ?? undefined,
  };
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
    const rowHasPrivacyAccepted = Boolean((row.privacy_accepted_at || '').trim());
    if (
      (!rowHasName && mapped.name) ||
      (!rowHasAvatar && mapped.avatarUrl) ||
      (!rowHasPrivacyAccepted && mapped.privacyAcceptedAt)
    ) {
      return await upsertUserProfile(mapped);
    }

    return mapped;
  } catch {
    return fallbackUser;
  }
}

export async function updateUserPreferencesInSupabase(
  userId: string,
  payload: {
    preferredLocation: string | null;
    followedLocations: string[];
    followedTopics?: string[];
    onboardingCompleted?: boolean;
  }
): Promise<boolean> {
  if (!supabase || !userId) return false;

  try {
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user || user.id !== userId) return false;

    const cleanPreferred = sanitizeLocationTag(payload.preferredLocation);
    const cleanFollowed = sanitizeLocationList(payload.followedLocations);
    const hasTopics = Array.isArray(payload.followedTopics);
    const cleanTopics = hasTopics ? sanitizeTagList(payload.followedTopics!) : undefined;
    const hasOnboardingFlag = typeof payload.onboardingCompleted === 'boolean';

    const currentFields: Record<string, unknown> = {
      preferred_location: cleanPreferred,
      followed_locations: cleanFollowed,
    };
    if (hasTopics) {
      currentFields.followed_topics = cleanTopics;
    }
    if (hasOnboardingFlag) {
      currentFields.onboarding_completed = payload.onboardingCompleted;
    }

    const attemptSave = async (fields: Record<string, unknown>) => {
      const updated = await supabase
        .from('profiles')
        .update(fields)
        .eq('id', user.id)
        .select('id')
        .maybeSingle();

      if (!updated.error && updated.data) {
        return { ok: true as const, error: null };
      }

      if (!updated.error && !updated.data) {
        const upserted = await supabase
          .from('profiles')
          .upsert({ id: user.id, ...fields }, { onConflict: 'id' });
        return { ok: !upserted.error, error: upserted.error };
      }

      return { ok: false as const, error: updated.error };
    };

    const optionalCols = [
      'onboarding_completed',
      'followed_topics',
      'followed_locations',
      'preferred_location',
    ];

    // Iteratively drop only schema-absent optional columns if remote table omits them
    for (let attempt = 0; attempt < 5; attempt += 1) {
      if (Object.keys(currentFields).length === 0) break;

      const res = await attemptSave(currentFields);
      if (res.ok) return true;

      if (
        res.error &&
        (res.error.code === 'PGRST204' || res.error.code === '42703')
      ) {
        const errText = `${res.error.message ?? ''} ${res.error.details ?? ''}`.toLowerCase();
        const missingCol = optionalCols.find(
          (col) => col in currentFields && errText.includes(col)
        );
        if (missingCol) {
          delete currentFields[missingCol];
          continue;
        }
      }

      return false;
    }

    return false;
  } catch {
    return false;
  }
}

export async function updateUserLocationsInSupabase(
  userId: string,
  preferredLocation: string | null,
  followedLocations: string[]
): Promise<boolean> {
  return updateUserPreferencesInSupabase(userId, {
    preferredLocation,
    followedLocations,
  });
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
  status?: string | null;
  format?: string | null;
  is_live?: boolean | null;
  title?: string | null;
  subtitle?: string | null;
  summary?: string | null;
  content?: string | null;
  category?: string | null;
  cover_url?: string | null;
  image_url?: string | null;
  cover_image?: string | null;
  cover_image_url?: string | null;
  cover_caption?: string | null;
  gallery_images?: string[] | null;
  tags?: string[] | null;
  local_tags?: string[] | null;
  location?: string | null;
  location_tags?: string[] | null;
  location_tag?: string | null;
  updated_at?: string | null;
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
  key_data?: unknown;
  sources?: unknown;
  verified_sources?: unknown;
  source_trust_count?: number | null;
  source_flag_count?: number | null;
  live_updates?: LiveUpdate[] | null;
  poll?: unknown;
  market_ticker?: unknown;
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
  let parsedRaw: unknown = raw;
  if (typeof raw === 'string' && raw.trim().startsWith('[')) {
    try {
      parsedRaw = JSON.parse(raw);
    } catch {
      parsedRaw = null;
    }
  }

  if (Array.isArray(parsedRaw) && parsedRaw.length > 0) {
    return parsedRaw
      .map((item, idx): ArticleSection | null => {
        if (!item || typeof item !== 'object') return null;
        const obj = item as Record<string, unknown>;
        const content =
          typeof obj.content === 'string'
            ? obj.content
            : typeof obj.text === 'string'
            ? obj.text
            : '';
        const rawImage =
          typeof obj.image_url === 'string'
            ? obj.image_url
            : typeof obj.imageUrl === 'string'
            ? obj.imageUrl
            : '';
        const imageUrl = sanitizeImageUrl(rawImage);
        const rawHeading =
          typeof obj.heading === 'string'
            ? obj.heading
            : typeof obj.title === 'string'
            ? obj.title
            : '';
        const rawCaption =
          typeof obj.image_caption === 'string'
            ? obj.image_caption
            : typeof obj.imageCaption === 'string'
            ? obj.imageCaption
            : '';
        if (!content.trim() && !imageUrl && !rawHeading.trim()) return null;
        return {
          id: typeof obj.id === 'string' && obj.id ? obj.id : `sec-${idx + 1}`,
          heading: rawHeading.trim() ? rawHeading.trim() : undefined,
          content,
          imageUrl: imageUrl || undefined,
          image_url: imageUrl || undefined,
          imageCaption: rawCaption.trim() ? rawCaption.trim() : undefined,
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

function parseJsonIfString(raw: unknown): unknown {
  if (typeof raw !== 'string') return raw;
  const trimmed = raw.trim();
  if (!trimmed || (!trimmed.startsWith('[') && !trimmed.startsWith('{'))) return raw;
  try {
    return JSON.parse(trimmed);
  } catch {
    return raw;
  }
}

function normalizeSources(raw: unknown): PrimarySource[] {
  const parsed = parseJsonIfString(raw);
  if (!Array.isArray(parsed)) return [];
  return parsed
    .map((item, idx): PrimarySource | null => {
      if (typeof item === 'string') {
        const url = normalizeHttpUrl(item);
        if (!url) return null;
        return {
          id: `src-${idx + 1}`,
          label: url,
          url,
        };
      }
      if (!item || typeof item !== 'object') return null;
      const obj = item as Record<string, unknown>;
      const rawLabel =
        typeof obj.label === 'string'
          ? obj.label
          : typeof obj.name === 'string'
          ? obj.name
          : typeof obj.title === 'string'
          ? obj.title
          : '';
      const rawUrl = typeof obj.url === 'string' ? obj.url : '';
      const url = normalizeHttpUrl(rawUrl);
      const label = rawLabel.trim();
      if (!label || !url) return null;
      return {
        id: typeof obj.id === 'string' && obj.id ? obj.id : `src-${idx + 1}`,
        label,
        url,
      };
    })
    .filter((s): s is PrimarySource => Boolean(s));
}

function normalizeKeyData(
  rawKeyData: unknown,
  rawFacts: unknown
): { keyData?: KeyDataTable; facts?: FactRow[] } {
  const parseRows = (list: unknown): FactRow[] => {
    if (!Array.isArray(list)) return [];
    return list
      .map((item, idx): FactRow | null => {
        if (!item || typeof item !== 'object') return null;
        const obj = item as Record<string, unknown>;
        const rawKey =
          typeof obj.key === 'string'
            ? obj.key
            : typeof obj.label === 'string'
            ? obj.label
            : typeof obj.parameter === 'string'
            ? obj.parameter
            : '';
        const rawValue =
          typeof obj.value === 'string'
            ? obj.value
            : typeof obj.value === 'number'
            ? String(obj.value)
            : '';
        const key = rawKey.trim();
        const value = rawValue.trim();
        if (!key || !value) return null;
        return {
          id: typeof obj.id === 'string' && obj.id ? obj.id : `fact-${idx + 1}`,
          key,
          value,
        };
      })
      .filter((r): r is FactRow => Boolean(r));
  };

  const parsedKeyData = parseJsonIfString(rawKeyData);
  if (parsedKeyData && typeof parsedKeyData === 'object' && !Array.isArray(parsedKeyData)) {
    const obj = parsedKeyData as Record<string, unknown>;
    const title = typeof obj.title === 'string' && obj.title.trim() ? obj.title.trim() : undefined;
    const rows = parseRows(obj.rows ?? obj.items ?? obj.data);
    if (rows.length > 0) {
      return {
        keyData: { title, rows },
        facts: rows,
      };
    }
  } else if (Array.isArray(parsedKeyData)) {
    const rows = parseRows(parsedKeyData);
    if (rows.length > 0) {
      return {
        keyData: { rows },
        facts: rows,
      };
    }
  }

  const parsedFacts = parseRows(parseJsonIfString(rawFacts));
  if (parsedFacts.length > 0) {
    return {
      keyData: { rows: parsedFacts },
      facts: parsedFacts,
    };
  }

  return {};
}

function normalizePoll(raw: unknown): CivicPoll | undefined {
  const parsed = parseJsonIfString(raw);
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return undefined;
  const obj = parsed as Record<string, unknown>;
  const question = typeof obj.question === 'string' ? obj.question.trim() : '';
  if (!question || !Array.isArray(obj.options)) return undefined;

  const options = obj.options
    .map((opt, idx) => {
      if (typeof opt === 'string') {
        const label = opt.trim();
        return label ? { id: `opt-${idx + 1}`, label, votes: 0 } : null;
      }
      if (!opt || typeof opt !== 'object') return null;
      const o = opt as Record<string, unknown>;
      const rawLabel =
        typeof o.label === 'string'
          ? o.label
          : typeof o.text === 'string'
          ? o.text
          : '';
      const label = rawLabel.trim();
      if (!label) return null;
      const rawVotes = typeof o.votes === 'number' && Number.isFinite(o.votes) ? o.votes : 0;
      return {
        id: typeof o.id === 'string' && o.id ? o.id : `opt-${idx + 1}`,
        label,
        votes: Math.max(0, Math.floor(rawVotes)),
      };
    })
    .filter((o): o is { id: string; label: string; votes: number } => Boolean(o))
    .slice(0, 4);

  if (options.length < 2) return undefined;
  return { question, options };
}

function normalizeMarketTicker(raw: unknown): MarketTickerCard | undefined {
  const parsed = parseJsonIfString(raw);
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return undefined;
  const obj = parsed as Record<string, unknown>;
  const rawSymbol =
    typeof obj.symbol === 'string'
      ? obj.symbol
      : typeof obj.ticker === 'string'
      ? obj.ticker
      : '';
  const symbol = rawSymbol.trim().replace(/^\$+/, '').toUpperCase();
  const rawName = typeof obj.name === 'string' ? obj.name.trim() : '';
  const rawPrice =
    typeof obj.price === 'string'
      ? obj.price.trim()
      : typeof obj.price === 'number'
      ? String(obj.price)
      : typeof obj.value === 'string'
      ? obj.value.trim()
      : '';
  const rawChange =
    typeof obj.changePercent === 'string'
      ? obj.changePercent.trim()
      : typeof obj.change_percent === 'string'
      ? obj.change_percent.trim()
      : typeof obj.change === 'string'
      ? obj.change.trim()
      : typeof obj.changePercent === 'number'
      ? String(obj.changePercent)
      : typeof obj.change_percent === 'number'
      ? String(obj.change_percent)
      : '';

  if (!symbol && !rawName && !rawPrice) return undefined;
  return {
    symbol: symbol || rawName.toUpperCase().slice(0, 10),
    name: rawName || symbol,
    price: rawPrice,
    changePercent: rawChange,
  };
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

  const authorAccountRole: UserRole = normalizeUserRole(joinedProfile?.role);
  const authorRole = (
    joinedProfile?.bio ||
    (joinedProfile?.role && !isSystemRoleValue(joinedProfile.role) ? joinedProfile.role : '') ||
    row.author_role ||
    'Contributore indipendente'
  ).trim();

  const authorVerified = Boolean(
    joinedProfile?.verified ??
      joinedProfile?.is_verified ??
      row.author_verified ??
      authorAccountRole !== 'reader'
  );

  const authorAvatarUrl = sanitizeImageUrl(joinedProfile?.avatar_url) || undefined;

  const sections = normalizeSections(row.sections, row.content);
  const summary = (
    row.subtitle ??
    row.summary ??
    sections[0]?.content.slice(0, 180) ??
    title
  ).trim();
  const coverImage = sanitizeImageUrl(
    row.image_url || row.cover_url || row.cover_image || row.cover_image_url
  );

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
    ? sanitizeTagList(row.tags.filter((t): t is string => typeof t === 'string'))
    : [];
  const category = typeof row.category === 'string' ? stripHashPrefix(row.category) : '';
  const baseTags =
    rawTags.length > 0 ? rawTags : category ? [category] : ['Attualità'];
  const isLive = Boolean(row.is_live) || hasLiveTag(baseTags);
  const tags = isLive ? withLiveTag(baseTags) : baseTags;

  const mergedLocalTags = sanitizeLocationList([
    ...(row.location ? [row.location] : []),
    ...(row.location_tag ? [row.location_tag] : []),
    ...(Array.isArray(row.location_tags) ? row.location_tags : []),
    ...(Array.isArray(row.local_tags) ? row.local_tags : []),
  ]);
  const localTags = mergedLocalTags.length > 0 ? mergedLocalTags : ['Italia'];

  const format = row.format === 'flash' || isLive ? 'flash' : 'deep-dive';
  const primarySources = normalizeSources(row.sources);
  const sources =
    primarySources.length > 0 ? primarySources : normalizeSources(row.verified_sources);
  const { keyData, facts } = normalizeKeyData(row.key_data, row.facts);
  const poll = normalizePoll(row.poll);
  const marketTicker = normalizeMarketTicker(row.market_ticker);
  const status = normalizeArticleStatus(row.status);
  const galleryImages = Array.isArray(row.gallery_images)
    ? row.gallery_images
        .filter((url): url is string => typeof url === 'string')
        .map((url) => sanitizeImageUrl(url))
        .filter(Boolean)
    : [];

  return {
    id: String(row.id),
    status,
    format,
    isLive,
    title,
    summary,
    coverImage,
    coverCaption: (row.cover_caption ?? title).trim(),
    galleryImages,
    tags,
    localTags,
    authorId: row.author_id || joinedProfile?.id || 'redazione',
    authorName,
    authorHandle,
    authorRole,
    authorAccountRole,
    authorVerified,
    authorAvatarUrl,
    coAuthor: row.co_author ?? undefined,
    publishedAt,
    readMinutes,
    upvotes: typeof row.upvotes === 'number' && row.upvotes >= 0 ? row.upvotes : 0,
    facts,
    keyData,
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
    poll,
    marketTicker,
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

async function hydrateMissingProfilesForArticleRows(
  rows: ArticleRow[]
): Promise<ArticleRow[]> {
  if (!supabase || rows.length === 0) return rows;

  const missingAuthorIds = Array.from(
    new Set(
      rows
        .filter((row) => {
          if (!row.author_id) return false;
          const joined = Array.isArray(row.profiles)
            ? row.profiles[0] ?? null
            : row.profiles ?? null;
          return !joined || !joined.role || joined.avatar_url === undefined;
        })
        .map((row) => row.author_id!)
    )
  );

  if (missingAuthorIds.length === 0) return rows;

  try {
    let { data, error } = await supabase
      .from('profiles')
      .select('*')
      .in('id', missingAuthorIds);

    if (error) {
      const retryMinimal = await supabase
        .from('profiles')
        .select('id, full_name, role, avatar_url')
        .in('id', missingAuthorIds);
      data = retryMinimal.data;
      error = retryMinimal.error;
    }

    if (error || !Array.isArray(data) || data.length === 0) return rows;

    const byId = new Map<string, ProfileRow>();
    (data as ProfileRow[]).forEach((profile) => {
      if (profile.id) byId.set(profile.id, profile);
    });

    return rows.map((row) => {
      if (!row.author_id) return row;
      const fetched = byId.get(row.author_id);
      if (!fetched) return row;
      const existing = Array.isArray(row.profiles)
        ? row.profiles[0] ?? null
        : row.profiles ?? null;
      return {
        ...row,
        profiles: existing ? { ...existing, ...fetched } : fetched,
      };
    });
  } catch {
    return rows;
  }
}

export async function fetchArticlesFromSupabase(): Promise<Article[]> {
  if (!supabase) return [];

  try {
    let { data, error } = await supabase
      .from('articles')
      .select('*, profiles(*)')
      .eq('status', 'published')
      .order('created_at', { ascending: false })
      .limit(60);

    if (error && (error.code === 'PGRST204' || error.code === '42703')) {
      const retryNoStatus = await supabase
        .from('articles')
        .select('*, profiles(*)')
        .order('created_at', { ascending: false })
        .limit(60);
      data = retryNoStatus.data;
      error = retryNoStatus.error;
    }

    if (error) {
      const retryLightJoin = await supabase
        .from('articles')
        .select('*, profiles(full_name, role, avatar_url)')
        .eq('status', 'published')
        .order('created_at', { ascending: false })
        .limit(60);
      data = retryLightJoin.data;
      error = retryLightJoin.error;

      if (error && (error.code === 'PGRST204' || error.code === '42703')) {
        const retryLightNoStatus = await supabase
          .from('articles')
          .select('*, profiles(full_name, role, avatar_url)')
          .order('created_at', { ascending: false })
          .limit(60);
        data = retryLightNoStatus.data;
        error = retryLightNoStatus.error;
      }
    }

    if (error) {
      const retry = await supabase
        .from('articles')
        .select('*')
        .eq('status', 'published')
        .order('created_at', { ascending: false })
        .limit(60);
      data = retry.data;
      error = retry.error;

      if (error && (error.code === 'PGRST204' || error.code === '42703')) {
        const retryPlain = await supabase
          .from('articles')
          .select('*')
          .order('created_at', { ascending: false })
          .limit(60);
        data = retryPlain.data;
        error = retryPlain.error;
      }
    }

    if (error || !Array.isArray(data)) return [];

    const hydratedRows = await hydrateMissingProfilesForArticleRows(data as ArticleRow[]);

    return hydratedRows
      .map((row) => mapArticleRowToArticle(row))
      .filter((a): a is Article => a !== null && a.status === 'published');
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
      const retryLightJoin = await supabase
        .from('articles')
        .select('*, profiles(full_name, role, avatar_url)')
        .eq('author_id', userId)
        .order('created_at', { ascending: false });
      data = retryLightJoin.data;
      error = retryLightJoin.error;
    }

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

    const hydratedRows = await hydrateMissingProfilesForArticleRows(data as ArticleRow[]);

    return hydratedRows
      .map((row) => mapArticleRowToArticle(row))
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
      // Fallback to article-images bucket if article-covers bucket is unavailable
      const fallbackPath = `${safeUser}/covers/${Date.now()}-${safeSlug}.${parsed.extension}`;
      const { error: fallbackError } = await supabase.storage
        .from(ARTICLE_IMAGES_BUCKET)
        .upload(fallbackPath, parsed.blob, {
          contentType: parsed.contentType,
          cacheControl: '3600',
          upsert: false,
        });
      if (fallbackError) {
        return null;
      }
      const { data: fallbackData } = supabase.storage
        .from(ARTICLE_IMAGES_BUCKET)
        .getPublicUrl(fallbackPath);
      return isSafeHttpUrl(fallbackData?.publicUrl) ? fallbackData.publicUrl : null;
    }

    const { data } = supabase.storage.from(ARTICLE_COVERS_BUCKET).getPublicUrl(objectPath);
    return isSafeHttpUrl(data?.publicUrl) ? data.publicUrl : null;
  } catch {
    return null;
  }
}

export async function uploadArticleGalleryImageToSupabase(
  userId: string,
  file: File,
  index = 0
): Promise<string> {
  if (!supabase) {
    throw new Error(
      'Supabase non configurato. Imposta VITE_SUPABASE_URL e VITE_SUPABASE_ANON_KEY.'
    );
  }

  if (!file.type || !file.type.startsWith('image/')) {
    throw new Error(`Il file "${file.name}" non è un’immagine valida.`);
  }

  if (file.size > MAX_GALLERY_UPLOAD_BYTES) {
    throw new Error(
      `L’immagine "${file.name}" supera il limite di 8 MB (${(file.size / (1024 * 1024)).toFixed(1)} MB).`
    );
  }

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError) {
    throw new Error(formatSupabaseError(authError));
  }

  const resolvedUserId = user?.id || userId;
  if (!resolvedUserId) {
    throw new Error('Effettua l’accesso per caricare immagini aggiuntive.');
  }

  const nameExtMatch = /\.([a-zA-Z0-9]+)$/.exec(file.name.trim());
  const rawExt = (nameExtMatch?.[1] || file.type.split('/')[1] || 'jpg').toLowerCase();
  const ext = ['jpg', 'jpeg', 'png', 'webp', 'gif', 'avif'].includes(rawExt)
    ? rawExt === 'jpeg'
      ? 'jpg'
      : rawExt
    : 'jpg';

  const filePath = `${resolvedUserId}/${Date.now()}-${index}.${ext}`;

  const { error: uploadError } = await supabase.storage
    .from(ARTICLE_IMAGES_BUCKET)
    .upload(filePath, file, {
      contentType: file.type || 'image/jpeg',
      cacheControl: '3600',
      upsert: false,
    });

  if (uploadError) {
    throw new Error(
      `Upload fallito su '${ARTICLE_IMAGES_BUCKET}' per "${file.name}": ${formatSupabaseError(
        uploadError
      )}`
    );
  }

  const { data } = supabase.storage.from(ARTICLE_IMAGES_BUCKET).getPublicUrl(filePath);
  const publicUrl = data?.publicUrl?.trim() ?? '';
  if (!isSafeHttpUrl(publicUrl)) {
    throw new Error(
      `Impossibile ottenere l’URL pubblico dell’immagine "${file.name}" dal bucket '${ARTICLE_IMAGES_BUCKET}'.`
    );
  }

  return publicUrl;
}

async function resolveGalleryImagesForSupabase(
  userId: string,
  rawImages: string[] | undefined
): Promise<string[]> {
  if (!supabase || !Array.isArray(rawImages) || rawImages.length === 0) return [];

  const resolved: string[] = [];
  for (let idx = 0; idx < rawImages.length; idx += 1) {
    const cleaned = sanitizeImageUrl(rawImages[idx]);
    if (!cleaned) continue;
    if (isSafeHttpUrl(cleaned)) {
      if (!resolved.includes(cleaned)) resolved.push(cleaned);
      continue;
    }

    const parsed = parseAllowedImageDataUrl(cleaned);
    if (!parsed) continue;

    const filePath = `${userId}/${Date.now()}-gallery-${idx}.${parsed.extension}`;
    const { error: uploadError } = await supabase.storage
      .from(ARTICLE_IMAGES_BUCKET)
      .upload(filePath, parsed.blob, {
        contentType: parsed.contentType,
        cacheControl: '3600',
        upsert: false,
      });

    if (uploadError) {
      throw new Error(
        `Impossibile caricare l’immagine aggiuntiva #${idx + 1} su '${ARTICLE_IMAGES_BUCKET}': ${formatSupabaseError(
          uploadError
        )}`
      );
    }

    const { data } = supabase.storage.from(ARTICLE_IMAGES_BUCKET).getPublicUrl(filePath);
    if (isSafeHttpUrl(data?.publicUrl) && !resolved.includes(data.publicUrl)) {
      resolved.push(data.publicUrl);
    }
  }

  return resolved;
}

export async function uploadArticleSectionImageToSupabase(
  userId: string,
  sectionId: string,
  file: File
): Promise<string> {
  if (!supabase) {
    throw new Error(
      'Supabase non configurato. Imposta VITE_SUPABASE_URL e VITE_SUPABASE_ANON_KEY.'
    );
  }

  if (!file.type || !file.type.startsWith('image/')) {
    throw new Error(`Il file "${file.name}" non è un’immagine valida.`);
  }

  if (file.size > MAX_GALLERY_UPLOAD_BYTES) {
    throw new Error(
      `L’immagine "${file.name}" supera il limite di 8 MB (${(file.size / (1024 * 1024)).toFixed(1)} MB).`
    );
  }

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError) {
    throw new Error(formatSupabaseError(authError));
  }

  const resolvedUserId = user?.id || userId;
  if (!resolvedUserId) {
    throw new Error('Effettua l’accesso per caricare immagini nelle sezioni.');
  }

  const nameExtMatch = /\.([a-zA-Z0-9]+)$/.exec(file.name.trim());
  const rawExt = (nameExtMatch?.[1] || file.type.split('/')[1] || 'jpg').toLowerCase();
  const ext = ['jpg', 'jpeg', 'png', 'webp', 'gif', 'avif'].includes(rawExt)
    ? rawExt === 'jpeg'
      ? 'jpg'
      : rawExt
    : 'jpg';

  const safeSectionId = sectionId.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 40) || 'section';
  const filePath = `${resolvedUserId}/sections/${Date.now()}-${safeSectionId}.${ext}`;

  const { error: uploadError } = await supabase.storage
    .from(ARTICLE_IMAGES_BUCKET)
    .upload(filePath, file, {
      contentType: file.type || 'image/jpeg',
      cacheControl: '3600',
      upsert: false,
    });

  if (uploadError) {
    throw new Error(
      `Upload immagine sezione fallito su '${ARTICLE_IMAGES_BUCKET}': ${formatSupabaseError(
        uploadError
      )}`
    );
  }

  const { data } = supabase.storage.from(ARTICLE_IMAGES_BUCKET).getPublicUrl(filePath);
  const publicUrl = data?.publicUrl?.trim() ?? '';
  if (!isSafeHttpUrl(publicUrl)) {
    throw new Error(
      `Impossibile ottenere l’URL pubblico dell’immagine di sezione dal bucket '${ARTICLE_IMAGES_BUCKET}'.`
    );
  }

  return publicUrl;
}

interface SerializedArticleSection {
  id: string;
  heading?: string;
  content: string;
  image_url?: string;
  imageUrl?: string;
  image_caption?: string;
  imageCaption?: string;
}

async function resolveSectionsForSupabase(
  userId: string,
  rawSections: ArticleSection[]
): Promise<{ persistedSections: SerializedArticleSection[]; normalizedSections: ArticleSection[] }> {
  const persistedSections: SerializedArticleSection[] = [];
  const normalizedSections: ArticleSection[] = [];

  for (let idx = 0; idx < rawSections.length; idx += 1) {
    const sec = rawSections[idx];
    const secId = sec.id || `sec-${idx + 1}`;
    const heading = sec.heading?.trim() || undefined;
    const content = sec.content ?? '';
    const caption = sec.imageCaption?.trim() || undefined;
    const rawImg = (sec.imageUrl ?? sec.image_url ?? '').trim();

    let resolvedImageUrl: string | undefined;

    if (rawImg) {
      if (rawImg.startsWith('blob:')) {
        throw new Error(
          `L’immagine nella sezione ${idx + 1} non ha completato il caricamento su Storage. Ricaricala prima di pubblicare.`
        );
      } else if (isSafeHttpUrl(rawImg)) {
        resolvedImageUrl = rawImg;
      } else if (supabase) {
        const parsed = parseAllowedImageDataUrl(rawImg);
        if (parsed) {
          const safeSecId = secId.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 40) || `sec-${idx + 1}`;
          const filePath = `${userId}/sections/${Date.now()}-${safeSecId}.${parsed.extension}`;
          const { error: uploadError } = await supabase.storage
            .from(ARTICLE_IMAGES_BUCKET)
            .upload(filePath, parsed.blob, {
              contentType: parsed.contentType,
              cacheControl: '3600',
              upsert: false,
            });
          if (uploadError) {
            throw new Error(
              `Upload immagine della sezione ${idx + 1} fallito su '${ARTICLE_IMAGES_BUCKET}': ${formatSupabaseError(
                uploadError
              )}`
            );
          }
          const { data } = supabase.storage.from(ARTICLE_IMAGES_BUCKET).getPublicUrl(filePath);
          if (!isSafeHttpUrl(data?.publicUrl)) {
            throw new Error(
              `Impossibile ottenere l’URL pubblico per l’immagine della sezione ${idx + 1}.`
            );
          }
          resolvedImageUrl = data.publicUrl;
        }
      }
    }

    if (!content.trim() && !resolvedImageUrl && !heading) continue;

    persistedSections.push({
      id: secId,
      ...(heading ? { heading } : {}),
      content,
      ...(resolvedImageUrl ? { image_url: resolvedImageUrl, imageUrl: resolvedImageUrl } : {}),
      ...(caption ? { image_caption: caption, imageCaption: caption } : {}),
    });

    normalizedSections.push({
      id: secId,
      heading,
      content,
      imageUrl: resolvedImageUrl,
      image_url: resolvedImageUrl,
      imageCaption: caption,
    });
  }

  return { persistedSections, normalizedSections };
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

  const safeSources: PrimarySource[] = (article.sources ?? [])
    .map((s) => ({
      id: s.id,
      label: s.label.trim(),
      url: normalizeHttpUrl(s.url),
    }))
    .filter((s) => Boolean(s.label && s.url));
  const cleanFactRows: FactRow[] = (article.keyData?.rows ?? article.facts ?? [])
    .map((row) => ({
      id: row.id,
      key: row.key.trim(),
      value: row.value.trim(),
    }))
    .filter((row) => Boolean(row.key && row.value));
  const persistedKeyData =
    cleanFactRows.length > 0
      ? {
          ...(article.keyData?.title?.trim() ? { title: article.keyData.title.trim() } : {}),
          rows: cleanFactRows,
        }
      : null;
  const persistedPoll = normalizePoll(article.poll) ?? null;
  const normalizedTickerCard = normalizeMarketTicker(article.marketTicker);
  const persistedMarketTicker = normalizedTickerCard
    ? {
        symbol: normalizedTickerCard.symbol,
        name: normalizedTickerCard.name,
        price: normalizedTickerCard.price,
        changePercent: normalizedTickerCard.changePercent,
        change_percent: normalizedTickerCard.changePercent,
      }
    : null;

  const rawCleanedTags = sanitizeTagList(article.tags);
  const isLiveFlag = Boolean(article.isLive || hasLiveTag(rawCleanedTags));
  const cleanedTags = isLiveFlag ? withLiveTag(rawCleanedTags) : rawCleanedTags;
  const primaryCategory =
    cleanedTags.find((t) => !isLiveTagLabel(t)) ?? cleanedTags[0] ?? 'Attualità';
  const cleanedLocalTags = sanitizeLocationList(article.localTags);
  const primaryLocationTag =
    cleanedLocalTags.find((loc) => loc.toLowerCase() !== 'italia') ??
    cleanedLocalTags[0] ??
    null;
  const cleanedTickers = (article.marketTickers ?? [])
    .map((t) => t.trim().replace(/^\$+/, '').toUpperCase())
    .filter(Boolean);
  const cleanedGalleryImages = await resolveGalleryImagesForSupabase(
    user.id,
    article.galleryImages
  );
  const { persistedSections, normalizedSections } = await resolveSectionsForSupabase(
    user.id,
    article.sections
  );
  const hasSectionImages = persistedSections.some((s) => Boolean(s.image_url));

  const serializedContent = normalizedSections
    .map((sec) => {
      const parts: string[] = [];
      if (sec.heading?.trim()) parts.push(`## ${sec.heading.trim()}`);
      if (sec.content.trim()) parts.push(sec.content.trim());
      return parts.join('\n\n');
    })
    .filter(Boolean)
    .join('\n\n');

  // Verify author's actual role from public.profiles so base 'reader' accounts ALWAYS insert with status: 'pending'
  let resolvedStatus: ArticleStatus = article.status;
  try {
    const { data: authorProfile } = await supabase
      .from('profiles')
      .select('role')
      .eq('id', user.id)
      .maybeSingle();

    const dbRole = normalizeUserRole((authorProfile as { role?: unknown } | null)?.role);
    if (dbRole === 'reader') {
      resolvedStatus = 'pending';
    }
  } catch {
    // Keep caller-derived status if profiles read is unavailable
  }

  const insertPayload: Record<string, unknown> = {
    author_id: user.id,
    title: article.title.trim(),
    cover_url: uploadedCoverUrl,
    image_url: uploadedCoverUrl,
    sections: persistedSections,
    gallery_images: cleanedGalleryImages,
    key_data: persistedKeyData,
    sources: safeSources,
    poll: persistedPoll,
    market_ticker: persistedMarketTicker,
    status: resolvedStatus,
    is_live: isLiveFlag,
  };

  if (article.summary.trim()) {
    insertPayload.subtitle = article.summary.trim();
  }
  if (serializedContent) {
    insertPayload.content = serializedContent;
  }
  if (cleanedTags.length > 0) {
    insertPayload.category = primaryCategory;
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
  if (cleanedTickers.length > 0) {
    insertPayload.market_tickers = Array.from(new Set(cleanedTickers));
  }

  let currentInsertPayload: Record<string, unknown> = { ...insertPayload };
  let { data, error } = await supabase
    .from('articles')
    .insert(currentInsertPayload)
    .select('*')
    .maybeSingle();

  // Graceful retry if remote articles table omits schema-absent optional columns
  const optionalInsertCols: string[] = [
    'verified_sources',
    'image_url',
    'cover_url',
    'is_live',
    'market_tickers',
    'market_ticker',
    'key_data',
    'sources',
    'poll',
    'status',
  ];
  if (!hasSectionImages) optionalInsertCols.unshift('sections');
  if (cleanedGalleryImages.length === 0) optionalInsertCols.unshift('gallery_images');

  for (let attempt = 0; attempt < optionalInsertCols.length; attempt += 1) {
    if (!error || (error.code !== 'PGRST204' && error.code !== '42703')) break;
    const errText = `${error.message ?? ''} ${error.details ?? ''}`.toLowerCase();
    const missingCol = optionalInsertCols.find(
      (col) =>
        col in currentInsertPayload &&
        (errText.includes(`'${col}'`) ||
          errText.includes(`"${col}"`) ||
          new RegExp(`\\b${col}\\b`).test(errText))
    );
    if (!missingCol) break;
    const fallbackPayload = { ...currentInsertPayload };
    delete fallbackPayload[missingCol];
    currentInsertPayload = fallbackPayload;
    const retry = await supabase
      .from('articles')
      .insert(currentInsertPayload)
      .select('*')
      .maybeSingle();
    data = retry.data;
    error = retry.error;
  }

  if (error) {
    throw new Error(formatSupabaseError(error));
  }

  if (!data) {
    throw new Error('Inserimento completato senza dati restituiti dal database.');
  }

  const mapped = mapArticleRowToArticle(data as ArticleRow);
  const resolvedSections =
    mapped && mapped.sections.some((s) => Boolean(s.imageUrl || s.image_url))
      ? mapped.sections
      : normalizedSections.length > 0
      ? normalizedSections
      : mapped?.sections ?? article.sections;

  return mapped
    ? {
        ...article,
        ...mapped,
        status:
          typeof (data as ArticleRow).status === 'string'
            ? normalizeArticleStatus((data as ArticleRow).status)
            : article.status,
        authorName: article.authorName,
        authorHandle: article.authorHandle,
        authorRole: article.authorRole,
        authorAccountRole: article.authorAccountRole,
        authorVerified: article.authorVerified,
        authorAvatarUrl: article.authorAvatarUrl,
        coverImage: mapped.coverImage || uploadedCoverUrl || '',
        galleryImages:
          mapped.galleryImages && mapped.galleryImages.length > 0
            ? mapped.galleryImages
            : cleanedGalleryImages,
        sections: resolvedSections,
        keyData: mapped.keyData ?? (persistedKeyData ?? undefined),
        facts: mapped.facts ?? (cleanFactRows.length > 0 ? cleanFactRows : undefined),
        sources: mapped.sources && mapped.sources.length > 0 ? mapped.sources : safeSources,
        poll: mapped.poll ?? (persistedPoll ?? undefined),
        marketTicker: mapped.marketTicker ?? normalizedTickerCard,
        marketTickers:
          mapped.marketTickers && mapped.marketTickers.length > 0
            ? mapped.marketTickers
            : cleanedTickers.length > 0
            ? Array.from(new Set(cleanedTickers))
            : undefined,
      }
    : {
        ...article,
        coverImage: uploadedCoverUrl || '',
        galleryImages: cleanedGalleryImages,
        sections: normalizedSections.length > 0 ? normalizedSections : article.sections,
        keyData: persistedKeyData ?? undefined,
        facts: cleanFactRows.length > 0 ? cleanFactRows : undefined,
        sources: safeSources,
        poll: persistedPoll ?? undefined,
        marketTicker: normalizedTickerCard,
      };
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

  const safeSources: PrimarySource[] = (article.sources ?? [])
    .map((s) => ({
      id: s.id,
      label: s.label.trim(),
      url: normalizeHttpUrl(s.url),
    }))
    .filter((s) => Boolean(s.label && s.url));
  const cleanFactRows: FactRow[] = (article.keyData?.rows ?? article.facts ?? [])
    .map((row) => ({
      id: row.id,
      key: row.key.trim(),
      value: row.value.trim(),
    }))
    .filter((row) => Boolean(row.key && row.value));
  const persistedKeyData =
    cleanFactRows.length > 0
      ? {
          ...(article.keyData?.title?.trim() ? { title: article.keyData.title.trim() } : {}),
          rows: cleanFactRows,
        }
      : null;
  const persistedPoll = normalizePoll(article.poll) ?? null;
  const normalizedTickerCard = normalizeMarketTicker(article.marketTicker);
  const persistedMarketTicker = normalizedTickerCard
    ? {
        symbol: normalizedTickerCard.symbol,
        name: normalizedTickerCard.name,
        price: normalizedTickerCard.price,
        changePercent: normalizedTickerCard.changePercent,
        change_percent: normalizedTickerCard.changePercent,
      }
    : null;

  const rawCleanedTags = sanitizeTagList(article.tags);
  const isLiveFlag = Boolean(article.isLive || hasLiveTag(rawCleanedTags));
  const cleanedTags = isLiveFlag ? withLiveTag(rawCleanedTags) : rawCleanedTags;
  const primaryCategory =
    cleanedTags.find((t) => !isLiveTagLabel(t)) ?? cleanedTags[0] ?? 'Attualità';
  const cleanedLocalTags = sanitizeLocationList(article.localTags);
  const primaryLocationTag =
    cleanedLocalTags.find((loc) => loc.toLowerCase() !== 'italia') ??
    cleanedLocalTags[0] ??
    'Italia';
  const cleanedTickers = (article.marketTickers ?? [])
    .map((t) => t.trim().replace(/^\$+/, '').toUpperCase())
    .filter(Boolean);
  const cleanedGalleryImages = await resolveGalleryImagesForSupabase(
    user.id,
    article.galleryImages
  );
  const { persistedSections, normalizedSections } = await resolveSectionsForSupabase(
    user.id,
    article.sections
  );
  const hasSectionImages = persistedSections.some((s) => Boolean(s.image_url));

  const serializedContent = normalizedSections
    .map((sec) => {
      const parts: string[] = [];
      if (sec.heading?.trim()) parts.push(`## ${sec.heading.trim()}`);
      if (sec.content.trim()) parts.push(sec.content.trim());
      return parts.join('\n\n');
    })
    .filter(Boolean)
    .join('\n\n');

  const payload: Record<string, unknown> = {
    title: article.title.trim(),
    subtitle: article.summary.trim() || null,
    content: serializedContent,
    image_url: resolvedCoverUrl,
    category: primaryCategory,
    tags: cleanedTags.length > 0 ? cleanedTags : ['Attualità'],
    location: primaryLocationTag,
    is_live: isLiveFlag,
    sections: persistedSections,
    gallery_images: cleanedGalleryImages,
    key_data: persistedKeyData,
    sources: safeSources,
    poll: persistedPoll,
    market_ticker: persistedMarketTicker,
    updated_at: new Date().toISOString(),
  };

  // Ensure no nested join objects or immutable keys are ever included in update payload
  delete payload.profiles;
  delete payload.author;
  delete payload.id;
  delete payload.created_at;

  const attemptUpdate = async (updateFields: Record<string, unknown>) =>
    supabase
      .from('articles')
      .update(updateFields)
      .eq('id', articleId)
      .select()
      .single();

  let currentPayload: Record<string, unknown> = { ...payload };
  let { data, error } = await attemptUpdate(currentPayload);

  // Gracefully omit schema-absent optional columns only if remote table schema lacks them
  const optionalUpdateCols: string[] = [
    'updated_at',
    'location',
    'subtitle',
    'image_url',
    'is_live',
    'market_ticker',
    'key_data',
    'sources',
    'poll',
  ];
  if (!hasSectionImages) optionalUpdateCols.unshift('sections');
  if (cleanedGalleryImages.length === 0) optionalUpdateCols.unshift('gallery_images');

  for (let attempt = 0; attempt < optionalUpdateCols.length; attempt += 1) {
    if (!error || (error.code !== 'PGRST204' && error.code !== '42703')) break;
    const errText = `${error.message ?? ''} ${error.details ?? ''}`.toLowerCase();
    const missingCol = optionalUpdateCols.find(
      (col) =>
        col in currentPayload &&
        (errText.includes(`'${col}'`) ||
          errText.includes(`"${col}"`) ||
          new RegExp(`\\b${col}\\b`).test(errText))
    );
    if (!missingCol) break;
    const nextPayload = { ...currentPayload };
    delete nextPayload[missingCol];
    currentPayload = nextPayload;
    const retry = await attemptUpdate(currentPayload);
    data = retry.data;
    error = retry.error;
  }

  if (error) {
    throw new Error(error.message || formatSupabaseError(error));
  }

  if (!data) {
    throw new Error('Aggiornamento non riuscito: articolo non trovato o permessi insufficienti.');
  }

  const mapped = mapArticleRowToArticle(data as ArticleRow);
  const resolvedSections =
    mapped && mapped.sections.some((s) => Boolean(s.imageUrl || s.image_url))
      ? mapped.sections
      : normalizedSections.length > 0
      ? normalizedSections
      : mapped?.sections ?? article.sections;

  return mapped
    ? {
        ...article,
        ...mapped,
        authorName: article.authorName,
        authorHandle: article.authorHandle,
        authorRole: article.authorRole,
        authorAccountRole: article.authorAccountRole,
        authorVerified: article.authorVerified,
        authorAvatarUrl: article.authorAvatarUrl,
        coverImage: resolvedCoverUrl ?? '',
        galleryImages: mapped.galleryImages ?? cleanedGalleryImages,
        localTags:
          mapped.localTags.length > 0
            ? mapped.localTags
            : cleanedLocalTags.length > 0
            ? cleanedLocalTags
            : ['Italia'],
        sections: resolvedSections,
        keyData: persistedKeyData ?? undefined,
        facts: cleanFactRows.length > 0 ? cleanFactRows : undefined,
        sources: safeSources,
        poll: persistedPoll ?? undefined,
        marketTicker: normalizedTickerCard,
        marketTickers:
          cleanedTickers.length > 0 ? Array.from(new Set(cleanedTickers)) : undefined,
      }
    : {
        ...article,
        coverImage: resolvedCoverUrl ?? '',
        galleryImages: cleanedGalleryImages,
        sections: normalizedSections.length > 0 ? normalizedSections : article.sections,
        keyData: persistedKeyData ?? undefined,
        facts: cleanFactRows.length > 0 ? cleanFactRows : undefined,
        sources: safeSources,
        poll: persistedPoll ?? undefined,
        marketTicker: normalizedTickerCard,
      };
}

export async function updateArticlePollInSupabase(
  articleId: string,
  poll: CivicPoll
): Promise<void> {
  if (!supabase || !articleId) return;
  try {
    await supabase.from('articles').update({ poll }).eq('id', articleId);
  } catch {
    // Silent fallback: poll vote remains active locally if RLS restricts updates to author
  }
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
  created_at?: string | null;
}

export async function fetchUserBookmarksFromSupabase(
  userId: string
): Promise<string[] | null> {
  if (!supabase) return null;

  try {
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user || user.id !== userId) return null;

    const { data, error } = await supabase
      .from('bookmarks')
      .select('article_id, created_at')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false });

    if (error || !Array.isArray(data)) return null;

    const savedSet = new Set<string>();
    (data as BookmarkRow[]).forEach((row) => {
      const articleId = row.article_id ? String(row.article_id) : '';
      if (articleId) savedSet.add(articleId);
    });

    return Array.from(savedSet);
  } catch {
    return null;
  }
}

export async function saveBookmarkInSupabase(
  userId: string,
  articleId: string
): Promise<boolean> {
  if (!supabase) return false;

  try {
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user || user.id !== userId) return false;

    const existing = await supabase
      .from('bookmarks')
      .select('id')
      .eq('user_id', user.id)
      .eq('article_id', articleId)
      .limit(1);

    if (!existing.error && existing.data && existing.data.length > 0) {
      return true;
    }

    const { error } = await supabase.from('bookmarks').insert({
      user_id: user.id,
      article_id: articleId,
    });

    return !error;
  } catch {
    return false;
  }
}

export async function removeBookmarkInSupabase(
  userId: string,
  articleId: string
): Promise<boolean> {
  if (!supabase) return false;

  try {
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user || user.id !== userId) return false;

    const { error } = await supabase
      .from('bookmarks')
      .delete()
      .eq('user_id', user.id)
      .eq('article_id', articleId);

    return !error;
  } catch {
    return false;
  }
}

interface ArticleLikeRow {
  article_id?: string | null;
  user_id?: string | null;
}

export interface ArticleLikesSummary {
  countsByArticleId: Record<string, number>;
  likedArticleIds: string[];
}

export async function fetchArticleLikesFromSupabase(
  articleIds: string[],
  currentUserId?: string | null
): Promise<ArticleLikesSummary> {
  const empty: ArticleLikesSummary = {
    countsByArticleId: {},
    likedArticleIds: [],
  };
  if (!supabase) return empty;

  const uniqueArticleIds = Array.from(
    new Set(articleIds.map((id) => String(id).trim()).filter(Boolean))
  );
  if (uniqueArticleIds.length === 0) return empty;

  try {
    const { data, error } = await supabase
      .from('article_likes')
      .select('article_id, user_id')
      .in('article_id', uniqueArticleIds);

    if (error || !Array.isArray(data)) return empty;

    const usersByArticle = new Map<string, Set<string>>();
    const likedSet = new Set<string>();

    (data as ArticleLikeRow[]).forEach((row) => {
      const aid = row.article_id ? String(row.article_id) : '';
      const uid = row.user_id ? String(row.user_id) : '';
      if (!aid || !uid) return;

      let set = usersByArticle.get(aid);
      if (!set) {
        set = new Set<string>();
        usersByArticle.set(aid, set);
      }
      set.add(uid);

      if (currentUserId && uid === currentUserId) {
        likedSet.add(aid);
      }
    });

    const countsByArticleId: Record<string, number> = {};
    uniqueArticleIds.forEach((aid) => {
      countsByArticleId[aid] = usersByArticle.get(aid)?.size ?? 0;
    });

    return {
      countsByArticleId,
      likedArticleIds: Array.from(likedSet),
    };
  } catch {
    return empty;
  }
}

export async function addArticleLikeInSupabase(
  articleId: string,
  userId: string
): Promise<{ ok: boolean; duplicate?: boolean }> {
  if (!supabase || !articleId || !userId) return { ok: false };

  try {
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user || user.id !== userId) return { ok: false };

    const { error } = await supabase.from('article_likes').insert({
      article_id: articleId,
      user_id: user.id,
    });

    if (error) {
      if (error.code === '23505') {
        return { ok: true, duplicate: true };
      }
      return { ok: false };
    }

    return { ok: true };
  } catch {
    return { ok: false };
  }
}

export async function removeArticleLikeInSupabase(
  articleId: string,
  userId: string
): Promise<boolean> {
  if (!supabase || !articleId || !userId) return false;

  try {
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user || user.id !== userId) return false;

    const { error } = await supabase
      .from('article_likes')
      .delete()
      .eq('article_id', articleId)
      .eq('user_id', user.id);

    return !error;
  } catch {
    return false;
  }
}

interface ArticleReportRow {
  id?: string;
  article_id?: string;
  reporter_id?: string;
  reason?: string | null;
  details?: string | null;
  status?: string | null;
  created_at?: string | null;
}

export async function reportArticleInSupabase(
  articleId: string,
  expectedReporterId: string,
  reason: string,
  details?: string
): Promise<void> {
  if (!supabase) {
    throw new Error('Supabase non configurato.');
  }

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError) {
    throw new Error(formatSupabaseError(authError));
  }
  if (!user || user.id !== expectedReporterId) {
    throw new Error('Effettua l’accesso per inviare una segnalazione.');
  }

  const cleanReason = reason.trim();
  const cleanDetails = details?.trim() ?? '';
  if (!cleanReason) {
    throw new Error('Seleziona un motivo per la segnalazione.');
  }

  const combinedReason = cleanDetails ? `${cleanReason}: ${cleanDetails}` : cleanReason;

  let payload: Record<string, unknown> = {
    article_id: articleId,
    reporter_id: user.id,
    reason: cleanReason,
    details: cleanDetails || null,
    status: 'open',
  };

  let { error } = await supabase.from('article_reports').insert(payload);

  // Gracefully omit optional columns (details, status) if absent in remote article_reports schema
  for (const optionalCol of ['details', 'status'] as const) {
    if (
      error &&
      (error.code === 'PGRST204' || error.code === '42703') &&
      optionalCol in payload &&
      `${error.message ?? ''} ${error.details ?? ''}`.toLowerCase().includes(optionalCol)
    ) {
      const nextPayload = { ...payload };
      delete nextPayload[optionalCol];
      if (optionalCol === 'details' && cleanDetails) {
        nextPayload.reason = combinedReason;
      }
      payload = nextPayload;
      const retry = await supabase.from('article_reports').insert(payload);
      error = retry.error;
    }
  }

  if (error) {
    if (error.code === '23505') {
      throw new Error('Hai già segnalato questo articolo.');
    }
    throw new Error(formatSupabaseError(error));
  }
}

export interface ModerationQueueFetchResult {
  items: ModerationQueueItem[];
  error: string | null;
}

export async function fetchModerationQueueFromSupabase(): Promise<ModerationQueueFetchResult> {
  if (!supabase) return { items: [], error: null };

  try {
    // Direct query on public.articles without nested SQL joins to avoid schema/FK failures
    const { data, error } = await supabase
      .from('articles')
      .select('*')
      .in('status', ['pending', 'under_review', 'in_review', 'pending_review'])
      .order('created_at', { ascending: false });

    if (error) {
      console.error('[Fonte Aperta] Errore caricamento Coda di Moderazione:', error);
      return {
        items: [],
        error: formatSupabaseError(error),
      };
    }

    if (!Array.isArray(data) || data.length === 0) {
      return { items: [], error: null };
    }

    // Fetch matching author profiles separately via .in('id', authorIds); falls back to row.author_name if absent
    const hydratedRows = await hydrateMissingProfilesForArticleRows(data as ArticleRow[]);

    const queuedArticles = hydratedRows
      .map((row) => mapArticleRowToArticle(row))
      .filter(
        (a): a is Article =>
          a !== null && (a.status === 'pending' || a.status === 'under_review')
      );

    if (queuedArticles.length === 0) {
      return { items: [], error: null };
    }

    const articleIds = queuedArticles.map((a) => a.id);
    const reportsByArticle = new Map<string, ArticleReport[]>();

    try {
      const { data: reportsData, error: reportsError } = await supabase
        .from('article_reports')
        .select('*')
        .in('article_id', articleIds)
        .order('created_at', { ascending: false });

      if (reportsError) {
        console.warn('[Fonte Aperta] Impossibile leggere segnalazioni collegate:', reportsError);
      } else if (Array.isArray(reportsData)) {
        (reportsData as ArticleReportRow[]).forEach((row, idx) => {
          const aid = row.article_id ? String(row.article_id) : '';
          if (!aid) return;
          const parsedAt = row.created_at ? Date.parse(row.created_at) : NaN;
          const report: ArticleReport = {
            id: row.id ? String(row.id) : `rep-${aid}-${idx}`,
            articleId: aid,
            reporterId: row.reporter_id ? String(row.reporter_id) : '',
            reason: (row.reason ?? 'Segnalazione utente').trim(),
            details: row.details?.trim() || undefined,
            status: (row.status ?? 'open').trim(),
            createdAt: Number.isFinite(parsedAt) ? parsedAt : Date.now(),
          };
          const list = reportsByArticle.get(aid) ?? [];
          list.push(report);
          reportsByArticle.set(aid, list);
        });
      }
    } catch (reportsErr) {
      console.warn('[Fonte Aperta] Errore lettura article_reports:', reportsErr);
    }

    return {
      items: queuedArticles.map((article) => ({
        article,
        reports: reportsByArticle.get(article.id) ?? [],
      })),
      error: null,
    };
  } catch (err) {
    console.error('[Fonte Aperta] Eccezione caricamento Coda di Moderazione:', err);
    return {
      items: [],
      error:
        err instanceof Error && err.message.trim()
          ? err.message
          : 'Errore imprevisto nel caricamento della Coda di Moderazione.',
    };
  }
}

export async function moderateArticleInSupabase(
  articleId: string,
  decision: 'approve' | 'reject'
): Promise<ArticleStatus> {
  if (!supabase) {
    throw new Error('Supabase non configurato.');
  }

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError) {
    throw new Error(formatSupabaseError(authError));
  }
  if (!user) {
    throw new Error('Sessione scaduta. Effettua nuovamente l’accesso.');
  }

  const nextArticleStatus: ArticleStatus = decision === 'approve' ? 'published' : 'rejected';
  const nextReportStatus = decision === 'approve' ? 'dismissed' : 'confirmed';

  const { data: updatedRows, error: articleError } = await supabase
    .from('articles')
    .update({ status: nextArticleStatus })
    .eq('id', articleId)
    .select('id, status');

  if (articleError) {
    throw new Error(formatSupabaseError(articleError));
  }

  if (!Array.isArray(updatedRows) || updatedRows.length === 0) {
    throw new Error(
      'Nessun articolo aggiornato su Supabase: verifica i permessi RLS per il ruolo Editor/Admin.'
    );
  }

  // Close/update any open reports tied to this article
  try {
    const { error: reportError } = await supabase
      .from('article_reports')
      .update({ status: nextReportStatus })
      .eq('article_id', articleId)
      .eq('status', 'open');

    if (reportError) {
      await supabase
        .from('article_reports')
        .update({ status: nextReportStatus })
        .eq('article_id', articleId);
    }
  } catch {
    // Ignore if article_reports has no matching rows or different status constraints
  }

  return nextArticleStatus;
}

export async function fetchPendingModerationCountFromSupabase(): Promise<number | null> {
  if (!supabase) return null;

  try {
    const { count, error } = await supabase
      .from('articles')
      .select('id', { count: 'exact', head: true })
      .in('status', ['pending', 'under_review', 'in_review', 'pending_review']);

    if (error) {
      console.error('[Fonte Aperta] Errore conteggio coda moderazione:', error);
      return null;
    }

    return typeof count === 'number' && Number.isFinite(count) ? count : 0;
  } catch (err) {
    console.error('[Fonte Aperta] Eccezione conteggio coda moderazione:', err);
    return null;
  }
}

export type ArticleSourceVoteType = 'reliable' | 'missing';

interface ArticleSourceVoteRow {
  article_id?: string | null;
  user_id?: string | null;
  vote_type?: string | null;
}

export interface ArticleSourceVotesSummary {
  reliableCount: number;
  missingCount: number;
  userVote: ArticleSourceVoteType | null;
  loaded: boolean;
}

export async function fetchArticleSourceVotesFromSupabase(
  articleId: string,
  currentUserId?: string | null
): Promise<ArticleSourceVotesSummary> {
  const empty: ArticleSourceVotesSummary = {
    reliableCount: 0,
    missingCount: 0,
    userVote: null,
    loaded: false,
  };
  if (!supabase || !articleId) return empty;

  try {
    const { data, error } = await supabase
      .from('article_source_votes')
      .select('user_id, vote_type')
      .eq('article_id', articleId);

    if (error || !Array.isArray(data)) {
      return empty;
    }

    let reliableCount = 0;
    let missingCount = 0;
    let userVote: ArticleSourceVoteType | null = null;

    (data as ArticleSourceVoteRow[]).forEach((row) => {
      const type = (row.vote_type ?? '').trim().toLowerCase();
      if (type === 'reliable') reliableCount += 1;
      else if (type === 'missing') missingCount += 1;

      if (currentUserId && row.user_id && String(row.user_id) === currentUserId) {
        if (type === 'reliable') userVote = 'reliable';
        else if (type === 'missing') userVote = 'missing';
      }
    });

    return {
      reliableCount,
      missingCount,
      userVote,
      loaded: true,
    };
  } catch {
    return empty;
  }
}

export async function upsertArticleSourceVoteInSupabase(
  articleId: string,
  expectedUserId: string,
  voteType: ArticleSourceVoteType
): Promise<{ ok: boolean; error?: string }> {
  if (!supabase || !articleId || !expectedUserId) {
    return { ok: false, error: 'Servizio database non disponibile.' };
  }

  try {
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError) {
      return { ok: false, error: formatSupabaseError(authError) };
    }
    if (!user || user.id !== expectedUserId) {
      return { ok: false, error: 'Effettua l’accesso per votare le fonti.' };
    }

    const { error } = await supabase
      .from('article_source_votes')
      .upsert(
        {
          article_id: articleId,
          user_id: user.id,
          vote_type: voteType,
        },
        { onConflict: 'article_id,user_id' }
      );

    if (error) {
      return { ok: false, error: formatSupabaseError(error) };
    }

    return { ok: true };
  } catch (err) {
    return { ok: false, error: formatSupabaseError(err, 'Errore durante il salvataggio del voto.') };
  }
}

export async function deleteArticleSourceVoteInSupabase(
  articleId: string,
  expectedUserId: string
): Promise<{ ok: boolean; error?: string }> {
  if (!supabase || !articleId || !expectedUserId) {
    return { ok: false, error: 'Servizio database non disponibile.' };
  }

  try {
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError) {
      return { ok: false, error: formatSupabaseError(authError) };
    }
    if (!user || user.id !== expectedUserId) {
      return { ok: false, error: 'Effettua l’accesso per rimuovere il voto.' };
    }

    const { error } = await supabase
      .from('article_source_votes')
      .delete()
      .eq('article_id', articleId)
      .eq('user_id', user.id);

    if (error) {
      return { ok: false, error: formatSupabaseError(error) };
    }

    return { ok: true };
  } catch (err) {
    return { ok: false, error: formatSupabaseError(err, 'Errore durante la rimozione del voto.') };
  }
}

export interface AuthorProfileRemoteStats {
  totalLikes: number | null;
  reliableSourceVotes: number | null;
}

/**
 * Fetches real aggregate likes (article_likes) and reliable source verification votes
 * (article_source_votes where vote_type = 'reliable') across the user's authored articles.
 */
export async function fetchAuthorProfileStatsFromSupabase(
  articleIds: string[]
): Promise<AuthorProfileRemoteStats> {
  if (!supabase) {
    return { totalLikes: null, reliableSourceVotes: null };
  }

  const uniqueIds = Array.from(
    new Set(articleIds.map((id) => String(id).trim()).filter(Boolean))
  );
  if (uniqueIds.length === 0) {
    return { totalLikes: 0, reliableSourceVotes: 0 };
  }

  const [likesRes, votesRes] = await Promise.allSettled([
    supabase.from('article_likes').select('article_id, user_id').in('article_id', uniqueIds),
    supabase
      .from('article_source_votes')
      .select('article_id, vote_type')
      .in('article_id', uniqueIds)
      .eq('vote_type', 'reliable'),
  ]);

  let totalLikes: number | null = null;
  if (
    likesRes.status === 'fulfilled' &&
    !likesRes.value.error &&
    Array.isArray(likesRes.value.data)
  ) {
    totalLikes = likesRes.value.data.length;
  }

  let reliableSourceVotes: number | null = null;
  if (
    votesRes.status === 'fulfilled' &&
    !votesRes.value.error &&
    Array.isArray(votesRes.value.data)
  ) {
    reliableSourceVotes = votesRes.value.data.length;
  }

  return { totalLikes, reliableSourceVotes };
}

