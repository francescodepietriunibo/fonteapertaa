import { useCallback, useEffect, useState } from 'react';
import {
  ensureProfileForAuthUser,
  fetchProfilesFromSupabase,
  isSupabaseConfigured,
  supabase,
  updateUserAvatarInSupabase,
  updateUserProfileInSupabase,
  uploadUserAvatarToSupabase,
  upsertUserProfile,
} from '../lib/supabase';
import { UserAccount } from '../types';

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
  privacyAccepted?: boolean;
  privacyAcceptedAt?: string;
}

export interface UpdateProfilePatch {
  name?: string;
  role?: string;
  avatarUrl?: string | null;
  avatarGradient?: string;
}

export type AuthActionResult =
  | { ok: true; user?: UserAccount; notice?: string }
  | { ok: false; error: string };

const MISSING_CONFIG_ERROR =
  'Servizio di autenticazione non configurato. Imposta VITE_SUPABASE_URL e VITE_SUPABASE_ANON_KEY nelle variabili d’ambiente.';

export function useAuthStore() {
  const [currentUser, setCurrentUser] = useState<UserAccount | null>(null);
  const [users, setUsers] = useState<UserAccount[]>([]);
  const [authReady, setAuthReady] = useState<boolean>(() => !isSupabaseConfigured);
  const [authError, setAuthError] = useState<string | null>(null);
  const [justRegistered, setJustRegistered] = useState<boolean>(false);

  // Restore active Supabase session and hydrate public.profiles
  useEffect(() => {
    if (!supabase) {
      setAuthReady(true);
      return;
    }

    let cancelled = false;

    const syncAuthSession = async (
      sessionUser: Parameters<typeof ensureProfileForAuthUser>[0] | null
    ) => {
      if (!sessionUser) {
        if (!cancelled) {
          setCurrentUser(null);
          setAuthReady(true);
        }
        return;
      }

      try {
        const profile = await ensureProfileForAuthUser(sessionUser);
        if (cancelled) return;

        setCurrentUser(profile);
        setAuthError(null);
        setUsers((prev) => [profile, ...prev.filter((u) => u.id !== profile.id)]);

        const allProfiles = await fetchProfilesFromSupabase();
        if (!cancelled && allProfiles.length > 0) {
          setUsers((prev) => {
            const byId = new Map<string, UserAccount>();
            allProfiles.forEach((p) => byId.set(p.id, p));
            prev.forEach((p) => byId.set(p.id, p));
            byId.set(profile.id, profile);
            return Array.from(byId.values());
          });
        }
      } catch {
        if (!cancelled) {
          setAuthError('Impossibile caricare il profilo utente. Riprova ad accedere.');
        }
      } finally {
        if (!cancelled) {
          setAuthReady(true);
        }
      }
    };

    void supabase.auth
      .getSession()
      .then(({ data, error }) => {
        if (error && !cancelled) {
          setAuthError(formatSupabaseAuthError(error.message));
        }
        return syncAuthSession(data.session?.user ?? null);
      })
      .catch(() => {
        if (!cancelled) {
          setAuthError('Impossibile verificare la sessione di accesso. Riprova.');
          setAuthReady(true);
        }
      });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      void syncAuthSession(session?.user ?? null);
    });

    return () => {
      cancelled = true;
      subscription.unsubscribe();
    };
  }, []);

  const clearAuthError = useCallback(() => {
    setAuthError(null);
  }, []);

  const clearJustRegistered = useCallback(() => {
    setJustRegistered(false);
  }, []);

  const register = useCallback(async (input: RegisterInput): Promise<AuthActionResult> => {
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
    if (cleanPassword.length < 6) {
      return { ok: false, error: 'La password deve avere almeno 6 caratteri.' };
    }
    if (input.privacyAccepted === false) {
      return {
        ok: false,
        error: 'Devi accettare i Termini di Servizio e l’Informativa sulla Privacy per registrarti.',
      };
    }

    if (!supabase) {
      return { ok: false, error: MISSING_CONFIG_ERROR };
    }

    const handle = `@${rawHandle}`;
    const privacyAcceptedAt = input.privacyAcceptedAt ?? new Date().toISOString();

    try {
      const { data, error } = await supabase.auth.signUp({
        email: cleanEmail,
        password: cleanPassword,
        options: {
          emailRedirectTo: window.location.origin,
          data: {
            name: cleanName,
            full_name: cleanName,
            handle,
            bio: cleanRole,
            privacy_accepted_at: privacyAcceptedAt,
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

      if (!data.session) {
        return {
          ok: true,
          notice:
            'Account creato! Controlla la tua casella email per confermare l’indirizzo e poi effettua l’accesso.',
        };
      }

      const draftAccount: UserAccount = {
        id: data.user.id,
        name: cleanName,
        handle,
        role: cleanRole,
        accountRole: 'reader',
        verifiedArticlesCount: 0,
        email: cleanEmail,
        password: '',
        verified: false,
        joinedAt: Date.now(),
        avatarGradient: 'cobalt',
        authProvider: 'email',
        onboardingCompleted: false,
        privacyAcceptedAt,
      };

      const savedProfile = await upsertUserProfile(draftAccount);
      // Explicitly persist privacy_accepted_at on public.profiles if the column exists
      try {
        await supabase
          .from('profiles')
          .update({ privacy_accepted_at: privacyAcceptedAt })
          .eq('id', data.user.id);
      } catch {
        // Ignore if schema omits privacy_accepted_at
      }

      setJustRegistered(true);
      setCurrentUser(savedProfile);
      setAuthError(null);
      setUsers((prev) => [savedProfile, ...prev.filter((u) => u.id !== savedProfile.id)]);
      return { ok: true, user: savedProfile };
    } catch {
      return {
        ok: false,
        error: 'Connessione al servizio di autenticazione non riuscita. Riprova.',
      };
    }
  }, []);

  const login = useCallback(
    async (emailInput: string, password: string): Promise<AuthActionResult> => {
      const cleanEmail = emailInput.trim().toLowerCase();
      const pass = password.trim();
      if (!cleanEmail || !pass) {
        return { ok: false, error: 'Inserisci email e password.' };
      }
      if (!cleanEmail.includes('@')) {
        return { ok: false, error: 'Inserisci un indirizzo email valido.' };
      }

      if (!supabase) {
        return { ok: false, error: MISSING_CONFIG_ERROR };
      }

      try {
        const { data, error } = await supabase.auth.signInWithPassword({
          email: cleanEmail,
          password: pass,
        });

        if (error || !data.user) {
          return {
            ok: false,
            error: formatSupabaseAuthError(error?.message || 'Invalid login credentials'),
          };
        }

        const profile = await ensureProfileForAuthUser(data.user);
        setCurrentUser(profile);
        setAuthError(null);
        setUsers((prev) => [profile, ...prev.filter((u) => u.id !== profile.id)]);
        return { ok: true, user: profile };
      } catch {
        return {
          ok: false,
          error: 'Errore di rete durante l’accesso. Controlla la connessione e riprova.',
        };
      }
    },
    []
  );

  const uploadCurrentUserAvatar = useCallback(
    async (file: File): Promise<AuthActionResult> => {
      if (!currentUser) {
        return { ok: false, error: 'Effettua l’accesso per aggiornare la foto profilo.' };
      }
      if (!supabase) {
        return { ok: false, error: MISSING_CONFIG_ERROR };
      }

      try {
        const publicUrl = await uploadUserAvatarToSupabase(currentUser.id, file);
        const persisted = await updateUserAvatarInSupabase(currentUser.id, publicUrl);

        const updated: UserAccount = {
          ...(persisted ?? currentUser),
          avatarUrl: publicUrl,
        };

        setCurrentUser(updated);
        setUsers((prev) => [updated, ...prev.filter((u) => u.id !== updated.id)]);
        return { ok: true, user: updated };
      } catch (err) {
        const message =
          err instanceof Error && err.message.trim()
            ? err.message.trim()
            : 'Impossibile aggiornare la foto profilo. Riprova.';
        return { ok: false, error: message };
      }
    },
    [currentUser]
  );

  const updateCurrentUserProfile = useCallback(
    async (patch: UpdateProfilePatch): Promise<AuthActionResult> => {
      if (!currentUser) {
        return { ok: false, error: 'Effettua l’accesso per modificare il profilo.' };
      }

      const candidate: UserAccount = {
        ...currentUser,
        name: patch.name !== undefined && patch.name.trim() ? patch.name.trim() : currentUser.name,
        role: patch.role !== undefined ? patch.role.trim() || currentUser.role : currentUser.role,
        avatarUrl:
          patch.avatarUrl === null
            ? undefined
            : patch.avatarUrl !== undefined
            ? patch.avatarUrl
            : currentUser.avatarUrl,
        avatarGradient:
          patch.avatarGradient !== undefined ? patch.avatarGradient : currentUser.avatarGradient,
      };

      if (!supabase) {
        setCurrentUser(candidate);
        setUsers((prev) => prev.map((u) => (u.id === candidate.id ? candidate : u)));
        return { ok: true, user: candidate };
      }

      try {
        const saved = await updateUserProfileInSupabase(candidate);
        const merged: UserAccount = {
          ...candidate,
          ...saved,
          avatarUrl:
            patch.avatarUrl === null ? undefined : saved.avatarUrl ?? candidate.avatarUrl,
          avatarGradient: candidate.avatarGradient,
        };
        setCurrentUser(merged);
        setUsers((prev) => [merged, ...prev.filter((u) => u.id !== merged.id)]);
        return { ok: true, user: merged };
      } catch (err) {
        const message =
          err instanceof Error && err.message.trim()
            ? err.message.trim()
            : 'Impossibile salvare le modifiche al profilo. Riprova.';
        return { ok: false, error: message };
      }
    },
    [currentUser]
  );

  const syncCurrentUserLocations = useCallback(
    (
      preferredLocation: string | null,
      followedLocations: string[],
      followedTopics?: string[],
      onboardingCompleted?: boolean
    ) => {
      setCurrentUser((prev) => {
        if (!prev) return prev;
        return {
          ...prev,
          preferredLocation,
          followedLocations,
          ...(followedTopics !== undefined ? { followedTopics } : {}),
          ...(onboardingCompleted !== undefined ? { onboardingCompleted } : {}),
        };
      });
      setUsers((prev) =>
        prev.map((u) =>
          currentUser && u.id === currentUser.id
            ? {
                ...u,
                preferredLocation,
                followedLocations,
                ...(followedTopics !== undefined ? { followedTopics } : {}),
                ...(onboardingCompleted !== undefined ? { onboardingCompleted } : {}),
              }
            : u
        )
      );
    },
    [currentUser]
  );

  const refreshCurrentUserProfile = useCallback(async () => {
    if (!supabase) return;
    try {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) return;
      const profile = await ensureProfileForAuthUser(user);
      setCurrentUser(profile);
      setUsers((prev) => [profile, ...prev.filter((u) => u.id !== profile.id)]);
    } catch {
      // Keep existing profile on transient failure
    }
  }, []);

  const logout = useCallback(async () => {
    if (supabase) {
      try {
        await supabase.auth.signOut();
      } catch {
        // Proceed clearing local state
      }
    }
    setCurrentUser(null);
    setJustRegistered(false);
    setAuthError(null);
  }, []);

  const deleteOwnAccount = useCallback(async (): Promise<AuthActionResult> => {
    if (!supabase) {
      return { ok: false, error: MISSING_CONFIG_ERROR };
    }

    const deletedUserId = currentUser?.id ?? null;

    try {
      const { error } = await supabase.rpc('delete_own_account');

      if (error) {
        const message = error.message?.trim()
          ? `Impossibile eliminare definitivamente il profilo: ${error.message.trim()}`
          : 'Impossibile eliminare definitivamente il profilo. Riprova tra poco.';
        return { ok: false, error: message };
      }

      try {
        await supabase.auth.signOut();
      } catch {
        // Session may already be invalidated after auth user deletion
      }

      try {
        const keysToClear = [
          'fonte_aperta_prefs_v5',
          'fonte_aperta_onboarding_done_v1',
          'fonte_aperta_source_votes_v4',
          'fonte_aperta_poll_votes_v2',
          'fonte_aperta_read_history_v2',
        ];
        keysToClear.forEach((key) => window.localStorage.removeItem(key));
      } catch {
        // Ignore storage errors
      }

      setCurrentUser(null);
      setJustRegistered(false);
      setAuthError(null);
      if (deletedUserId) {
        setUsers((prev) => prev.filter((u) => u.id !== deletedUserId));
      }

      return { ok: true };
    } catch {
      return {
        ok: false,
        error: 'Errore di rete durante l’eliminazione del profilo. Riprova.',
      };
    }
  }, [currentUser?.id]);

  return {
    currentUser,
    users,
    authReady,
    authError,
    justRegistered,
    isSupabaseSession: Boolean(currentUser),
    clearAuthError,
    clearJustRegistered,
    register,
    login,
    uploadCurrentUserAvatar,
    updateCurrentUserProfile,
    syncCurrentUserLocations,
    refreshCurrentUserProfile,
    logout,
    deleteOwnAccount,
  };
}
