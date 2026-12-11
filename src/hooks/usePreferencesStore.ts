import { useCallback, useEffect, useState } from 'react';
import { ReaderPreferences } from '../types';

const PREFS_KEY = 'fonte_aperta_prefs_v3';

export const DEFAULT_PREFERENCES: ReaderPreferences = {
  homeLocation: 'Milano',
  followedLocations: ['Milano', 'Italia'],
  followedTopics: ['Attualità', 'Tecnologia'],
  followedAuthorIds: ['author-elena-marchetti'],
  emailAlertAuthorIds: [],
  emailAlertLocations: ['Milano'],
};

function readPrefs(): ReaderPreferences {
  try {
    const raw = window.localStorage.getItem(PREFS_KEY);
    if (!raw) return DEFAULT_PREFERENCES;
    const parsed = JSON.parse(raw) as Partial<ReaderPreferences>;
    return {
      homeLocation: parsed.homeLocation ?? DEFAULT_PREFERENCES.homeLocation,
      followedLocations: Array.isArray(parsed.followedLocations)
        ? parsed.followedLocations
        : DEFAULT_PREFERENCES.followedLocations,
      followedTopics: Array.isArray(parsed.followedTopics)
        ? parsed.followedTopics
        : DEFAULT_PREFERENCES.followedTopics,
      followedAuthorIds: Array.isArray(parsed.followedAuthorIds)
        ? parsed.followedAuthorIds
        : DEFAULT_PREFERENCES.followedAuthorIds,
      emailAlertAuthorIds: Array.isArray(parsed.emailAlertAuthorIds)
        ? parsed.emailAlertAuthorIds
        : DEFAULT_PREFERENCES.emailAlertAuthorIds,
      emailAlertLocations: Array.isArray(parsed.emailAlertLocations)
        ? parsed.emailAlertLocations
        : DEFAULT_PREFERENCES.emailAlertLocations,
    };
  } catch {
    return DEFAULT_PREFERENCES;
  }
}

export function usePreferencesStore() {
  const [preferences, setPreferences] = useState<ReaderPreferences>(readPrefs);

  useEffect(() => {
    try {
      window.localStorage.setItem(PREFS_KEY, JSON.stringify(preferences));
    } catch {
      // Ignore storage errors
    }
  }, [preferences]);

  const setHomeLocation = useCallback((location: string | null) => {
    setPreferences((prev) => {
      const nextLocations = new Set(prev.followedLocations);
      if (prev.homeLocation && prev.homeLocation !== 'Italia') {
        nextLocations.delete(prev.homeLocation);
      }
      if (location) {
        nextLocations.add(location);
      }
      return {
        ...prev,
        homeLocation: location,
        followedLocations: Array.from(nextLocations),
      };
    });
  }, []);

  const toggleLocation = useCallback((location: string) => {
    setPreferences((prev) => {
      const exists = prev.followedLocations.includes(location);
      const nextLocations = exists
        ? prev.followedLocations.filter((l) => l !== location)
        : [...prev.followedLocations, location];
      const nextHome =
        exists && prev.homeLocation === location ? null : prev.homeLocation;
      return {
        ...prev,
        homeLocation: nextHome,
        followedLocations: nextLocations,
      };
    });
  }, []);

  const toggleTopic = useCallback((topic: string) => {
    setPreferences((prev) => {
      const exists = prev.followedTopics.includes(topic);
      return {
        ...prev,
        followedTopics: exists
          ? prev.followedTopics.filter((t) => t !== topic)
          : [...prev.followedTopics, topic],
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
    setPreferences((prev) => {
      const exists = prev.emailAlertLocations.includes(location);
      return {
        ...prev,
        emailAlertLocations: exists
          ? prev.emailAlertLocations.filter((l) => l !== location)
          : [...prev.emailAlertLocations, location],
      };
    });
  }, []);

  const resetPreferences = useCallback(() => {
    setPreferences(DEFAULT_PREFERENCES);
  }, []);

  return {
    preferences,
    setHomeLocation,
    toggleLocation,
    toggleTopic,
    toggleFollowAuthor,
    toggleAuthorEmailAlert,
    toggleLocationEmailAlert,
    resetPreferences,
  };
}
