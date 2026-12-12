import { useCallback, useEffect, useRef, useState } from 'react';
import { updateUserLocationsInSupabase } from '../lib/supabase';
import { ReaderPreferences, UserAccount } from '../types';
import { sanitizeTagList, stripHashPrefix } from '../utils/tagUtils';

const PREFS_KEY = 'fonte_aperta_prefs_v5';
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
  onLocationsSynced?: (preferredLocation: string | null, followedLocations: string[]) => void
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

  // Authoritatively hydrate homeLocation and followedLocations from Supabase public.profiles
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
      };
      prefsRef.current = next;
      return next;
    });
  }, [currentUser]);

  const persistLocations = useCallback(
    async (nextHome: string | null, nextLocations: string[]): Promise<boolean> => {
      const cleanHome = stripHashPrefix(nextHome) || null;
      const cleanLocations = sanitizeTagList(nextLocations);
      onLocationsSynced?.(cleanHome, cleanLocations);
      if (!currentUser?.id) return true;
      return await updateUserLocationsInSupabase(currentUser.id, cleanHome, cleanLocations);
    },
    [currentUser?.id, onLocationsSynced]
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

      void persistLocations(cleanLocation, nextLocations);
    },
    [persistLocations]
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

      void persistLocations(nextHome, nextLocations);
    },
    [persistLocations]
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

      return await persistLocations(nextHome, nextLocations);
    },
    [persistLocations]
  );

  const saveLocationsToSupabase = useCallback(async (): Promise<boolean> => {
    const current = prefsRef.current;
    return await persistLocations(current.homeLocation, current.followedLocations);
  }, [persistLocations]);

  const toggleTopic = useCallback((topic: string) => {
    const cleanTopic = stripHashPrefix(topic);
    if (!cleanTopic) return;
    setPreferences((prev) => {
      const exists = prev.followedTopics.some(
        (t) => t.toLowerCase() === cleanTopic.toLowerCase()
      );
      return {
        ...prev,
        followedTopics: exists
          ? prev.followedTopics.filter((t) => t.toLowerCase() !== cleanTopic.toLowerCase())
          : [...prev.followedTopics, cleanTopic],
      };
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
    void persistLocations(
      DEFAULT_PREFERENCES.homeLocation,
      DEFAULT_PREFERENCES.followedLocations
    );
  }, [persistLocations]);

  return {
    preferences,
    setHomeLocation,
    toggleLocation,
    addLocations,
    saveLocationsToSupabase,
    toggleTopic,
    toggleFollowAuthor,
    toggleAuthorEmailAlert,
    toggleLocationEmailAlert,
    resetPreferences,
  };
}
