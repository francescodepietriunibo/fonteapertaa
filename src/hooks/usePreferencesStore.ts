import { useCallback, useEffect, useRef, useState } from 'react';
import { updateUserPreferencesInSupabase } from '../lib/supabase';
import { ReaderPreferences, UserAccount } from '../types';
import { sanitizeTagList, stripHashPrefix } from '../utils/tagUtils';

const PREFS_KEY = 'fonte_aperta_prefs_v5';
const ONBOARDING_DONE_KEY = 'fonte_aperta_onboarding_done_v1';
const LEGACY_PREFS_KEYS = [
  'fonte_aperta_prefs_v1',
  'fonte_aperta_prefs_v2',
  'fonte_aperta_prefs_v3',
  'fonte_aperta_prefs_v4',
];

export const DEFAULT_PREFERENCES: ReaderPreferences = {
  homeLocation: null,
  followedLocations: ['Italia'],
  followedTopics: ['Attualità', 'Tecnologia', 'Economia'],
  followedAuthorIds: [],
  emailAlertAuthorIds: [],
  emailAlertLocations: [],
};

function clearLegacyPreferenceKeys() {
  try {
    LEGACY_PREFS_KEYS.forEach((key) => {
      window.localStorage.removeItem(key);
    });
  } catch {
    // Ignore storage errors
  }
}

export function hasLocalOnboardingCompleted(userId: string): boolean {
  if (!userId) return false;
  try {
    const raw = window.localStorage.getItem(ONBOARDING_DONE_KEY);
    if (!raw) return false;
    const parsed = JSON.parse(raw) as unknown;
    return Array.isArray(parsed) && parsed.includes(userId);
  } catch {
    return false;
  }
}

export function markLocalOnboardingCompleted(userId: string): void {
  if (!userId) return;
  try {
    const raw = window.localStorage.getItem(ONBOARDING_DONE_KEY);
    const parsed = raw ? (JSON.parse(raw) as unknown) : [];
    const list = Array.isArray(parsed)
      ? parsed.filter((item): item is string => typeof item === 'string')
      : [];
    if (!list.includes(userId)) {
      list.push(userId);
      window.localStorage.setItem(ONBOARDING_DONE_KEY, JSON.stringify(list));
    }
  } catch {
    // Ignore storage errors
  }
}

function readPrefs(): ReaderPreferences {
  clearLegacyPreferenceKeys();
  try {
    const raw = window.localStorage.getItem(PREFS_KEY);
    if (!raw) return DEFAULT_PREFERENCES;
    const parsed = JSON.parse(raw) as Partial<ReaderPreferences>;
    return {
      homeLocation: null,
      followedLocations: [...DEFAULT_PREFERENCES.followedLocations],
      followedTopics: Array.isArray(parsed.followedTopics)
        ? sanitizeTagList(parsed.followedTopics)
        : DEFAULT_PREFERENCES.followedTopics,
      followedAuthorIds: Array.isArray(parsed.followedAuthorIds)
        ? parsed.followedAuthorIds
        : DEFAULT_PREFERENCES.followedAuthorIds,
      emailAlertAuthorIds: Array.isArray(parsed.emailAlertAuthorIds)
        ? parsed.emailAlertAuthorIds
        : DEFAULT_PREFERENCES.emailAlertAuthorIds,
      emailAlertLocations: Array.isArray(parsed.emailAlertLocations)
        ? sanitizeTagList(parsed.emailAlertLocations)
        : DEFAULT_PREFERENCES.emailAlertLocations,
    };
  } catch {
    return DEFAULT_PREFERENCES;
  }
}

export function usePreferencesStore(
  currentUser?: UserAccount | null,
  onPreferencesSynced?: (
    preferredLocation: string | null,
    followedLocations: string[],
    followedTopics?: string[],
    onboardingCompleted?: boolean
  ) => void
) {
  const [preferences, setPreferences] = useState<ReaderPreferences>(readPrefs);
  const prefsRef = useRef<ReaderPreferences>(preferences);
  const hydratedUserIdRef = useRef<string | null>(null);

  useEffect(() => {
    prefsRef.current = preferences;
    try {
      window.localStorage.setItem(PREFS_KEY, JSON.stringify(preferences));
    } catch {
      // Ignore storage errors
    }
  }, [preferences]);

  // Authoritatively hydrate homeLocation, followedLocations, and followedTopics from Supabase profiles
  useEffect(() => {
    if (!currentUser) {
      if (hydratedUserIdRef.current !== null) {
        hydratedUserIdRef.current = null;
        setPreferences((prev) => ({
          ...prev,
          homeLocation: null,
          followedLocations: ['Italia'],
        }));
      }
      return;
    }

    if (hydratedUserIdRef.current === currentUser.id) return;
    hydratedUserIdRef.current = currentUser.id;

    const remoteHome = stripHashPrefix(currentUser.preferredLocation) || null;
    const remoteFollowed = Array.isArray(currentUser.followedLocations)
      ? sanitizeTagList(currentUser.followedLocations)
      : [];
    const remoteTopics = Array.isArray(currentUser.followedTopics)
      ? sanitizeTagList(currentUser.followedTopics)
      : [];

    const mergedFollowed: string[] = [];
    const seen = new Set<string>();
    const pushUnique = (loc: string) => {
      const clean = stripHashPrefix(loc);
      if (!clean) return;
      const key = clean.toLowerCase();
      if (seen.has(key)) return;
      seen.add(key);
      mergedFollowed.push(clean);
    };

    if (remoteHome) {
      pushUnique(remoteHome);
    }
    remoteFollowed.forEach(pushUnique);

    const authoritativeLocations =
      mergedFollowed.length > 0 ? mergedFollowed : ['Italia'];

    setPreferences((prev) => {
      const next: ReaderPreferences = {
        ...prev,
        homeLocation: remoteHome,
        followedLocations: authoritativeLocations,
        followedTopics:
          remoteTopics.length > 0 ? remoteTopics : prev.followedTopics,
      };
      prefsRef.current = next;
      return next;
    });
  }, [currentUser]);

  const persistPreferences = useCallback(
    async (
      nextHome: string | null,
      nextLocations: string[],
      nextTopics?: string[],
      onboardingCompleted?: boolean
    ): Promise<boolean> => {
      const cleanHome = stripHashPrefix(nextHome) || null;
      const cleanLocations = sanitizeTagList(nextLocations);
      const cleanTopics =
        nextTopics !== undefined ? sanitizeTagList(nextTopics) : undefined;
      onPreferencesSynced?.(cleanHome, cleanLocations, cleanTopics, onboardingCompleted);
      if (!currentUser?.id) return true;
      return await updateUserPreferencesInSupabase(currentUser.id, {
        preferredLocation: cleanHome,
        followedLocations: cleanLocations,
        followedTopics: cleanTopics,
        onboardingCompleted,
      });
    },
    [currentUser?.id, onPreferencesSynced]
  );

  const setHomeLocation = useCallback(
    (location: string | null) => {
      const cleanLocation = stripHashPrefix(location) || null;
      const prev = prefsRef.current;
      const nextLocations = [...prev.followedLocations];
      if (
        cleanLocation &&
        !nextLocations.some((l) => l.toLowerCase() === cleanLocation.toLowerCase())
      ) {
        nextLocations.push(cleanLocation);
      }
      const nextPrefs: ReaderPreferences = {
        ...prev,
        homeLocation: cleanLocation,
        followedLocations: nextLocations,
      };
      prefsRef.current = nextPrefs;
      setPreferences(nextPrefs);

      void persistPreferences(cleanLocation, nextLocations);
    },
    [persistPreferences]
  );

  const toggleLocation = useCallback(
    (location: string) => {
      const cleanLocation = stripHashPrefix(location);
      if (!cleanLocation) return;
      const prev = prefsRef.current;
      const lower = cleanLocation.toLowerCase();
      const exists = prev.followedLocations.some((l) => l.toLowerCase() === lower);
      const nextLocations = exists
        ? prev.followedLocations.filter((l) => l.toLowerCase() !== lower)
        : [...prev.followedLocations, cleanLocation];
      const nextHome =
        exists && prev.homeLocation && prev.homeLocation.toLowerCase() === lower
          ? null
          : prev.homeLocation;
      const nextPrefs: ReaderPreferences = {
        ...prev,
        homeLocation: nextHome,
        followedLocations: nextLocations,
      };
      prefsRef.current = nextPrefs;
      setPreferences(nextPrefs);

      void persistPreferences(nextHome, nextLocations);
    },
    [persistPreferences]
  );

  const addLocations = useCallback(
    async (
      locations: string[],
      options?: { setAsHome?: string | null }
    ): Promise<boolean> => {
      const cleaned = sanitizeTagList(locations);
      if (cleaned.length === 0) return false;

      const prev = prefsRef.current;
      const nextLocations = [...prev.followedLocations];
      for (const loc of cleaned) {
        if (!nextLocations.some((existing) => existing.toLowerCase() === loc.toLowerCase())) {
          nextLocations.push(loc);
        }
      }

      let nextHome = prev.homeLocation;
      if (options?.setAsHome !== undefined) {
        nextHome = options.setAsHome;
      } else if (!nextHome) {
        const firstSpecific = cleaned.find((l) => l.toLowerCase() !== 'italia');
        if (firstSpecific) {
          nextHome = firstSpecific;
        }
      }

      const nextPrefs: ReaderPreferences = {
        ...prev,
        homeLocation: nextHome,
        followedLocations: nextLocations,
      };
      prefsRef.current = nextPrefs;
      setPreferences(nextPrefs);

      return await persistPreferences(nextHome, nextLocations);
    },
    [persistPreferences]
  );

  const saveLocationsToSupabase = useCallback(async (): Promise<boolean> => {
    const current = prefsRef.current;
    return await persistPreferences(
      current.homeLocation,
      current.followedLocations,
      current.followedTopics
    );
  }, [persistPreferences]);

  const applyOnboardingPreferences = useCallback(
    async (input: {
      followedTopics: string[];
      homeLocation: string | null;
      followedLocations: string[];
    }): Promise<boolean> => {
      const cleanTopics = sanitizeTagList(input.followedTopics);
      const cleanLocations = sanitizeTagList(input.followedLocations);
      const ensuredLocations =
        cleanLocations.length > 0 ? cleanLocations : ['Italia'];
      const cleanHome = stripHashPrefix(input.homeLocation) || null;

      if (
        cleanHome &&
        !ensuredLocations.some((l) => l.toLowerCase() === cleanHome.toLowerCase())
      ) {
        ensuredLocations.unshift(cleanHome);
      }

      const prev = prefsRef.current;
      const nextPrefs: ReaderPreferences = {
        ...prev,
        homeLocation: cleanHome,
        followedLocations: ensuredLocations,
        followedTopics: cleanTopics.length > 0 ? cleanTopics : prev.followedTopics,
      };

      prefsRef.current = nextPrefs;
      setPreferences(nextPrefs);

      if (currentUser?.id) {
        markLocalOnboardingCompleted(currentUser.id);
      }

      return await persistPreferences(
        nextPrefs.homeLocation,
        nextPrefs.followedLocations,
        nextPrefs.followedTopics,
        true
      );
    },
    [currentUser?.id, persistPreferences]
  );

  const toggleTopic = useCallback((topic: string) => {
    const cleanTopic = stripHashPrefix(topic);
    if (!cleanTopic) return;
    setPreferences((prev) => {
      const exists = prev.followedTopics.some(
        (t) => t.toLowerCase() === cleanTopic.toLowerCase()
      );
      const nextTopics = exists
        ? prev.followedTopics.filter((t) => t.toLowerCase() !== cleanTopic.toLowerCase())
        : [...prev.followedTopics, cleanTopic];
      const nextPrefs = {
        ...prev,
        followedTopics: nextTopics,
      };
      prefsRef.current = nextPrefs;
      return nextPrefs;
    });
  }, []);

  const toggleFollowAuthor = useCallback((authorId: string) => {
    setPreferences((prev) => {
      const exists = prev.followedAuthorIds.includes(authorId);
      return {
        ...prev,
        followedAuthorIds: exists
          ? prev.followedAuthorIds.filter((id) => id !== authorId)
          : [...prev.followedAuthorIds, authorId],
      };
    });
  }, []);

  const toggleAuthorEmailAlert = useCallback((authorId: string) => {
    setPreferences((prev) => {
      const exists = prev.emailAlertAuthorIds.includes(authorId);
      return {
        ...prev,
        emailAlertAuthorIds: exists
          ? prev.emailAlertAuthorIds.filter((id) => id !== authorId)
          : [...prev.emailAlertAuthorIds, authorId],
      };
    });
  }, []);

  const toggleLocationEmailAlert = useCallback((location: string) => {
    const cleanLoc = stripHashPrefix(location);
    if (!cleanLoc) return;
    setPreferences((prev) => {
      const exists = prev.emailAlertLocations.some(
        (l) => l.toLowerCase() === cleanLoc.toLowerCase()
      );
      return {
        ...prev,
        emailAlertLocations: exists
          ? prev.emailAlertLocations.filter((l) => l.toLowerCase() !== cleanLoc.toLowerCase())
          : [...prev.emailAlertLocations, cleanLoc],
      };
    });
  }, []);

  const resetPreferences = useCallback(() => {
    prefsRef.current = DEFAULT_PREFERENCES;
    setPreferences(DEFAULT_PREFERENCES);
    void persistPreferences(
      DEFAULT_PREFERENCES.homeLocation,
      DEFAULT_PREFERENCES.followedLocations,
      DEFAULT_PREFERENCES.followedTopics
    );
  }, [persistPreferences]);

  return {
    preferences,
    setHomeLocation,
    toggleLocation,
    addLocations,
    saveLocationsToSupabase,
    applyOnboardingPreferences,
    toggleTopic,
    toggleFollowAuthor,
    toggleAuthorEmailAlert,
    toggleLocationEmailAlert,
    resetPreferences,
  };
}
