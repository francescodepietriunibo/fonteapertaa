import { useCallback, useEffect, useMemo, useState } from 'react';
import { DEMO_USER } from '../data/seedArticles';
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

  const [hasCompletedOnboarding, setHasCompletedOnboarding] = useState<boolean>(() =>
    readStorage<boolean>(ONBOARDING_KEY, false)
  );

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

  const currentUser = useMemo(
    () => users.find((u) => u.id === sessionUserId) ?? null,
    [users, sessionUserId]
  );

  const register = useCallback(
    (input: RegisterInput): { ok: true; user: UserAccount } | { ok: false; error: string } => {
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
      if (cleanPassword.length < 4) {
        return { ok: false, error: 'La password deve avere almeno 4 caratteri.' };
      }

      const handle = `@${rawHandle}`;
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
    (
      emailOrHandle: string,
      password: string
    ): { ok: true; user: UserAccount } | { ok: false; error: string } => {
      const identifier = emailOrHandle.trim().toLowerCase();
      const pass = password.trim();
      if (!identifier || !pass) {
        return { ok: false, error: 'Inserisci email (o handle) e password.' };
      }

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
   * Local Google sign-in bridge structured cleanly to connect directly
   * to Supabase Auth / Firebase Auth Google OAuth in production.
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
      if (!sessionUserId) return;
      setUsers((prev) =>
        prev.map((u) => {
          if (u.id !== sessionUserId) return u;
          return {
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
          };
        })
      );
    },
    [sessionUserId]
  );

  const completeOnboarding = useCallback(() => {
    setHasCompletedOnboarding(true);
  }, []);

  const logout = useCallback(() => {
    setSessionUserId(null);
  }, []);

  const resetAuthDemo = useCallback(() => {
    setUsers([DEMO_USER]);
    setSessionUserId(null);
    setHasCompletedOnboarding(false);
  }, []);

  return {
    currentUser,
    users,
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
