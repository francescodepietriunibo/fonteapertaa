import { useCallback, useEffect, useState } from 'react';
import { isSupabaseConfigured, supabase } from '../lib/supabase';
import { UserAccount, UserRole } from '../types';

export const MODERATION_UPDATED_EVENT = 'fonte-aperta:moderation-updated';

export const PENDING_MODERATION_STATUSES = [
  'pending',
  'under_review',
  'in_review',
  'pending_review',
] as const;

export type ModeratorProfileLike =
  | Pick<UserAccount, 'id' | 'accountRole'>
  | {
      id?: string | null;
      role?: string | null;
      accountRole?: UserRole | string | null;
    }
  | null
  | undefined;

export function getEffectiveProfileRole(profile: ModeratorProfileLike): string {
  if (!profile) return '';
  if (
    'accountRole' in profile &&
    typeof profile.accountRole === 'string' &&
    profile.accountRole.trim()
  ) {
    return profile.accountRole.trim().toLowerCase();
  }
  if ('role' in profile && typeof profile.role === 'string' && profile.role.trim()) {
    return profile.role.trim().toLowerCase();
  }
  return '';
}

export function isAdminOrEditorRole(role: string | null | undefined): boolean {
  const normalized = (role ?? '').trim().toLowerCase();
  return normalized === 'admin' || normalized === 'editor';
}

export function isAdminOrEditorProfile(profile: ModeratorProfileLike): boolean {
  return isAdminOrEditorRole(getEffectiveProfileRole(profile));
}

export function notifyModerationUpdated(): void {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent(MODERATION_UPDATED_EVENT));
  }
}

export interface ResolvedModeratorSession {
  userId: string | null;
  role: string | null;
  isModerator: boolean;
}

/**
 * Directly queries Supabase Auth + public.profiles to determine whether the
 * currently authenticated user has role 'admin' or 'editor' — zero dependency on external props.
 */
export async function resolveCurrentModeratorFromSupabase(): Promise<ResolvedModeratorSession> {
  if (!isSupabaseConfigured || !supabase) {
    return { userId: null, role: null, isModerator: false };
  }

  try {
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return { userId: null, role: null, isModerator: false };
    }

    const { data: profileRow, error: profileError } = await supabase
      .from('profiles')
      .select('role')
      .eq('id', user.id)
      .single();

    if (profileError || !profileRow) {
      return { userId: user.id, role: null, isModerator: false };
    }

    const rawRole =
      typeof (profileRow as { role?: unknown }).role === 'string'
        ? (profileRow as { role: string }).role.trim().toLowerCase()
        : null;

    return {
      userId: user.id,
      role: rawRole,
      isModerator: isAdminOrEditorRole(rawRole),
    };
  } catch {
    return { userId: null, role: null, isModerator: false };
  }
}

/**
 * Reusable autonomous hook returning the exact live count of articles awaiting
 * moderation (['pending', 'under_review', 'in_review', 'pending_review']) from Supabase.
 * Resolves the current user's role directly from supabase.auth.getUser() + public.profiles.
 */
export function usePendingArticlesCount(profile?: ModeratorProfileLike): number {
  const propRoleHint = getEffectiveProfileRole(profile);
  const propIdHint = profile?.id ?? '';

  const [sessionState, setSessionState] = useState<ResolvedModeratorSession>(() => ({
    userId: propIdHint || null,
    role: propRoleHint || null,
    isModerator: isAdminOrEditorRole(propRoleHint),
  }));
  const [pendingCount, setPendingCount] = useState<number>(0);

  // Authoritatively verify user + role directly via Supabase Auth & public.profiles
  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) {
      setSessionState({ userId: null, role: null, isModerator: false });
      return;
    }

    let cancelled = false;
    const syncRole = () => {
      void resolveCurrentModeratorFromSupabase().then((resolved) => {
        if (cancelled) return;
        setSessionState(resolved);
      });
    };

    syncRole();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(() => {
      syncRole();
    });

    return () => {
      cancelled = true;
      subscription.unsubscribe();
    };
  }, [propIdHint, propRoleHint]);

  const fetchExactCount = useCallback(async () => {
    if (!sessionState.isModerator || !isSupabaseConfigured || !supabase) {
      setPendingCount(0);
      return;
    }

    try {
      const { count, error } = await supabase
        .from('articles')
        .select('id', { count: 'exact', head: true })
        .in('status', [...PENDING_MODERATION_STATUSES]);

      if (error) {
        console.error('[Fonte Aperta] Errore conteggio articoli da moderare:', error);
        return;
      }

      setPendingCount(typeof count === 'number' && Number.isFinite(count) ? count : 0);
    } catch (err) {
      console.error('[Fonte Aperta] Eccezione conteggio articoli da moderare:', err);
    }
  }, [sessionState.isModerator]);

  useEffect(() => {
    if (!sessionState.isModerator || !isSupabaseConfigured || !supabase) {
      setPendingCount(0);
      return;
    }

    let cancelled = false;
    const runFetch = () => {
      if (cancelled) return;
      void fetchExactCount();
    };

    runFetch();

    const client = supabase;
    const channel = client
      .channel(`pending-articles-count-${sessionState.userId || 'mod'}`)
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'articles' },
        () => {
          runFetch();
        }
      )
      .subscribe();

    const handleLocalUpdate = () => {
      runFetch();
    };
    window.addEventListener(MODERATION_UPDATED_EVENT, handleLocalUpdate);

    return () => {
      cancelled = true;
      window.removeEventListener(MODERATION_UPDATED_EVENT, handleLocalUpdate);
      void client.removeChannel(channel);
    };
  }, [sessionState.isModerator, sessionState.userId, fetchExactCount]);

  return sessionState.isModerator ? pendingCount : 0;
}
