import { useCallback, useEffect, useMemo, useState } from 'react';
import { DEMO_USER } from '../data/seedArticles';
import { UserAccount } from '../types';

const USERS_KEY = 'fonte_aperta_users_v2';
const SESSION_KEY = 'fonte_aperta_session_v2';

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
      const cleanRole = input.role.trim() || 'Contributore indipendente';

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
          error: 'Credenziali non valide. Controlla i dati oppure usa l’Account Demo.',
        };
      }

      setSessionUserId(matched.id);
      return { ok: true, user: matched };
    },
    [users]
  );

  const loginDemo = useCallback((): UserAccount => {
    setUsers((prev) => (prev.some((u) => u.id === DEMO_USER.id) ? prev : [DEMO_USER, ...prev]));
    setSessionUserId(DEMO_USER.id);
    return DEMO_USER;
  }, []);

  const logout = useCallback(() => {
    setSessionUserId(null);
  }, []);

  const resetAuthDemo = useCallback(() => {
    setUsers([DEMO_USER]);
    setSessionUserId(null);
  }, []);

  return {
    currentUser,
    users,
    register,
    login,
    loginDemo,
    logout,
    resetAuthDemo,
  };
}
