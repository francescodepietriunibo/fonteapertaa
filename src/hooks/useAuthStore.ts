import { useCallback, useEffect, useMemo, useState } from 'react';
import { DEMO_USER } from '../data/seedArticles';
import {
  fetchProfileById,
  isSupabaseConfigured,
  supabase,
  upsertUserProfile,
} from '../lib/supabase';
import { UserAccount } from '../types';

const USERS_KEY = 'fonte_aperta_users_v2';
const SESSION_KEY = 'fonte_aperta_session_v2';
const ONBOARDING_KEY = 'fonte_aperta_onboarding_done_v1';

const GOOGLE_PRESET_USER: UserAccount = {
  id: 'user-google-marco',
  name: 'Marco Bellini',
  handle: '@m_bellini',
  role: 'Lettore e cronista urbano',
  email: 'marco.bellini@gmail.com',
  password: '',
  verified: true,
  joinedAt: Date.now(),
  avatarGradient: 'cobalt',
  authProvider: 'google',
};

function readStorage<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return (JSON.parse(raw) as T) ?? fallback;
  } catch {
    return fallback;
  }
}

function formatSupabaseAuthError(message: string): string {
  const lower = message.toLowerCase();
  if (lower.includes('invalid login credentials')) {
    return 'Email o password non corretti. Riprova.';
  }
  if (lower.includes('email not confirmed')) {
    return 'Conferma il tuo indirizzo email tramite il link ricevuto prima di accedere.';
  }
  if (lower.includes('already registered') || lower.includes('already exists')) {
    return 'Esiste già un account registrato con questa email.';
  }
  if (lower.includes('at least 6 characters') || lower.includes('weak password')) {
    return 'La password deve avere almeno 6 caratteri.';
  }
  if (lower.includes('rate limit') || lower.includes('too many requests')) {
    return 'Troppi tentativi ravvicinati. Attendi un minuto e riprova.';
  }
  return 'Impossibile completare l’operazione di accesso. Riprova tra poco.';
}

export interface RegisterInput {
  name: string;
  handle: string;
  role: string;
  email: string;
  password: string;
}

export interface UpdateProfilePatch {
  name?: string;
  role?: string;
  avatarUrl?: string | null;
  avatarGradient?: string;
}

export type AuthActionResult =
  | { ok: true; user: UserAccount }
  | { ok: false; error: string };

export function useAuthStore() {
  const [users, setUsers] = useState<UserAccount[]>(() => {
    const stored = readStorage<UserAccount[]>(USERS_KEY, []);
    if (Array.isArray(stored) && stored.length > 0) {
      const hasDemo = stored.some((u) => u.id === DEMO_USER.id);
      return hasDemo ? stored : [DEMO_USER, ...stored];
    }
    return [DEMO_USER];
  });

  const [sessionUserId, setSessionUserId] = useState<string | null>(() =>
    readStorage<string | null>(SESSION_KEY, null)
  );

  const [supabaseUser, setSupabaseUser] = useState<UserAccount | null>(null);
  const [authReady, setAuthReady] = useState<boolean>(() => !isSupabaseConfigured);

  const [hasCompletedOnboarding, setHasCompletedOnboarding] = useState<boolean>(() =>
    readStorage<boolean>(ONBOARDING_KEY, false)
  );

  // Sync active Supabase Auth session & load user record from public.profiles
  useEffect(() => {
    if (!supabase) {
      setAuthReady(true);
      return;
    }

    let cancelled = false;

    const hydrateSessionUser = async (
      authUser: { id: string; email?: string; user_metadata?: Record<string, unknown> } | null
    ) => {
      if (!authUser) {
        if (!cancelled) {
          setSupabaseUser(null);
          setAuthReady(true);
        }
        return;
      }

      const profile = await fetchProfileById(authUser.id, {
        email: authUser.email,
        metadata: authUser.user_metadata,
      });

      if (cancelled) return;

      if (profile) {
        setSupabaseUser(profile);
        setUsers((prev) => {
          const exists = prev.some((u) => u.id === profile.id);
          return exists
            ? prev.map((u) => (u.id === profile.id ? profile : u))
            : [profile, ...prev];
        });
        setSessionUserId(profile.id);
      }
      setAuthReady(true);
    };

    void supabase.auth
      .getSession()
      .then(({ data }) => hydrateSessionUser(data.session?.user ?? null))
      .catch(() => {
        if (!cancelled) setAuthReady(true);
      });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      void hydrateSessionUser(session?.user ?? null);
    });

    return () => {
      cancelled = true;
      subscription.unsubscribe();
    };
  }, []);

  useEffect(() => {
    try {
      window.localStorage.setItem(USERS_KEY, JSON.stringify(users));
    } catch {
      // Ignore storage quota errors
    }
  }, [users]);

  useEffect(() => {
    try {
      window.localStorage.setItem(SESSION_KEY, JSON.stringify(sessionUserId));
    } catch {
      // Ignore
    }
  }, [sessionUserId]);

  useEffect(() => {
    try {
      window.localStorage.setItem(ONBOARDING_KEY, JSON.stringify(hasCompletedOnboarding));
    } catch {
      // Ignore
    }
  }, [hasCompletedOnboarding]);

  const currentUser = useMemo(() => {
    if (supabaseUser) return supabaseUser;
    return users.find((u) => u.id === sessionUserId) ?? null;
  }, [supabaseUser, users, sessionUserId]);

  const isSupabaseSession = Boolean(supabaseUser);

  const register = useCallback(
    async (input: RegisterInput): Promise<AuthActionResult> => {
      const cleanName = input.name.trim();
      const cleanEmail = input.email.trim().toLowerCase();
      const cleanPassword = input.password.trim();
      const rawHandle = input.handle.trim().replace(/^@+/, '').replace(/\s+/g, '_').toLowerCase();
      const cleanRole = input.role.trim() || 'Lettore e contributore indipendente';

      if (!cleanName) return { ok: false, error: 'Inserisci il tuo nome e cognome.' };
      if (!rawHandle) return { ok: false, error: 'Scegli un handle autore (es. @nome).' };
      if (!cleanEmail || !cleanEmail.includes('@')) {
        return { ok: false, error: 'Inserisci un indirizzo email valido.' };
      }

      const minLength = isSupabaseConfigured ? 6 : 4;
      if (cleanPassword.length < minLength) {
        return {
          ok: false,
          error: `La password deve avere almeno ${minLength} caratteri.`,
        };
      }

      const handle = `@${rawHandle}`;

      if (supabase) {
        try {
          const { data, error } = await supabase.auth.signUp({
            email: cleanEmail,
            password: cleanPassword,
            options: {
              data: {
                name: cleanName,
                full_name: cleanName,
                handle,
                role: cleanRole,
              },
            },
          });

          if (error) {
            return { ok: false, error: formatSupabaseAuthError(error.message) };
          }

          if (!data.user) {
            return {
              ok: false,
              error: 'Impossibile completare la registrazione. Riprova tra poco.',
            };
          }

          const draftAccount: UserAccount = {
            id: data.user.id,
            name: cleanName,
            handle,
            role: cleanRole,
            email: cleanEmail,
            password: '',
            verified: false,
            joinedAt: Date.now(),
            avatarGradient: 'cobalt',
            authProvider: 'email',
          };

          if (!data.session) {
            return {
              ok: false,
              error:
                'Account creato! Controlla la tua email per confermare l’indirizzo, poi effettua l’accesso.',
            };
          }

          const savedProfile = await upsertUserProfile(draftAccount);
          setSupabaseUser(savedProfile);
          setUsers((prev) => [
            savedProfile,
            ...prev.filter((u) => u.id !== savedProfile.id),
          ]);
          setSessionUserId(savedProfile.id);
          return { ok: true, user: savedProfile };
        } catch {
          return {
            ok: false,
            error: 'Connessione al servizio di autenticazione non riuscita. Riprova.',
          };
        }
      }

      // Safe local preview fallback when Supabase env vars are omitted
      if (users.some((u) => u.email.toLowerCase() === cleanEmail)) {
        return { ok: false, error: 'Esiste già un account registrato con questa email.' };
      }
      if (users.some((u) => u.handle.toLowerCase() === handle.toLowerCase())) {
        return { ok: false, error: 'Questo handle è già in uso, provane un altro.' };
      }

      const newUser: UserAccount = {
        id: `user-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        name: cleanName,
        handle,
        role: cleanRole,
        email: cleanEmail,
        password: cleanPassword,
        verified: false,
        joinedAt: Date.now(),
        avatarGradient: 'cobalt',
        authProvider: 'email',
      };

      setUsers((prev) => [newUser, ...prev]);
      setSessionUserId(newUser.id);
      return { ok: true, user: newUser };
    },
    [users]
  );

  const login = useCallback(
    async (emailOrHandle: string, password: string): Promise<AuthActionResult> => {
      const identifier = emailOrHandle.trim().toLowerCase();
      const pass = password.trim();
      if (!identifier || !pass) {
        return { ok: false, error: 'Inserisci email e password.' };
      }

      if (supabase) {
        if (!identifier.includes('@')) {
          return {
            ok: false,
            error: 'Inserisci il tuo indirizzo email per accedere al tuo account.',
          };
        }

        try {
          const { data, error } = await supabase.auth.signInWithPassword({
            email: identifier,
            password: pass,
          });

          if (error || !data.user) {
            return {
              ok: false,
              error: formatSupabaseAuthError(error?.message || 'Invalid login credentials'),
            };
          }

          const profile =
            (await fetchProfileById(data.user.id, {
              email: data.user.email,
              metadata: data.user.user_metadata,
            })) ?? {
              id: data.user.id,
              name: identifier.split('@')[0],
              handle: `@${identifier.split('@')[0]}`,
              role: 'Lettore e contributore indipendente',
              email: identifier,
              password: '',
              verified: false,
              joinedAt: Date.now(),
              avatarGradient: 'cobalt',
              authProvider: 'email' as const,
            };

          setSupabaseUser(profile);
          setUsers((prev) => [profile, ...prev.filter((u) => u.id !== profile.id)]);
          setSessionUserId(profile.id);
          return { ok: true, user: profile };
        } catch {
          return {
            ok: false,
            error: 'Errore di rete durante l’accesso. Controlla la connessione e riprova.',
          };
        }
      }

      // Safe local preview fallback when Supabase env vars are omitted
      const matched = users.find(
        (u) =>
          (u.email.toLowerCase() === identifier || u.handle.toLowerCase() === identifier) &&
          u.password === pass
      );

      if (!matched) {
        return {
          ok: false,
          error: 'Credenziali non valide. Controlla i dati oppure usa Continua con Google.',
        };
      }

      setSessionUserId(matched.id);
      return { ok: true, user: matched };
    },
    [users]
  );

  /**
   * Instant Google preview account bridge (keeps onboarding and iframe preview smooth).
   */
  const loginWithGoogle = useCallback((): UserAccount => {
    const existing = users.find((u) => u.id === GOOGLE_PRESET_USER.id);
    if (existing) {
      setSessionUserId(existing.id);
      return existing;
    }
    const created: UserAccount = {
      ...GOOGLE_PRESET_USER,
      joinedAt: Date.now(),
    };
    setUsers((prev) => [created, ...prev]);
    setSessionUserId(created.id);
    return created;
  }, [users]);

  const loginDemo = useCallback((): UserAccount => {
    setUsers((prev) => (prev.some((u) => u.id === DEMO_USER.id) ? prev : [DEMO_USER, ...prev]));
    setSessionUserId(DEMO_USER.id);
    return DEMO_USER;
  }, []);

  const updateCurrentUserProfile = useCallback(
    (patch: UpdateProfilePatch) => {
      const targetId = supabaseUser?.id ?? sessionUserId;
      if (!targetId) return;

      const applyPatch = (u: UserAccount): UserAccount => ({
        ...u,
        name: patch.name !== undefined && patch.name.trim() ? patch.name.trim() : u.name,
        role: patch.role !== undefined ? patch.role.trim() || u.role : u.role,
        avatarUrl:
          patch.avatarUrl === null
            ? undefined
            : patch.avatarUrl !== undefined
            ? patch.avatarUrl
            : u.avatarUrl,
        avatarGradient:
          patch.avatarGradient !== undefined ? patch.avatarGradient : u.avatarGradient,
      });

      setUsers((prev) => prev.map((u) => (u.id === targetId ? applyPatch(u) : u)));

      if (supabaseUser && supabaseUser.id === targetId) {
        const updated = applyPatch(supabaseUser);
        setSupabaseUser(updated);
        void upsertUserProfile(updated);
      }
    },
    [sessionUserId, supabaseUser]
  );

  const completeOnboarding = useCallback(() => {
    setHasCompletedOnboarding(true);
  }, []);

  const logout = useCallback(async () => {
    if (supabase) {
      try {
        await supabase.auth.signOut();
      } catch {
        // Proceed with local session clear even if signOut fails offline
      }
    }
    setSupabaseUser(null);
    setSessionUserId(null);
  }, []);

  const resetAuthDemo = useCallback(() => {
    if (supabase) {
      void supabase.auth.signOut().catch(() => {});
    }
    setSupabaseUser(null);
    setUsers([DEMO_USER]);
    setSessionUserId(null);
    setHasCompletedOnboarding(false);
  }, []);

  return {
    currentUser,
    users,
    authReady,
    isSupabaseSession,
    hasCompletedOnboarding,
    register,
    login,
    loginWithGoogle,
    loginDemo,
    updateCurrentUserProfile,
    completeOnboarding,
    logout,
    resetAuthDemo,
  };
}
