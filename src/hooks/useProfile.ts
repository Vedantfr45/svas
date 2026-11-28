import { useState, useEffect, useCallback } from 'react';
import { ActionItem, UserProfile } from '@/types';
import { STORAGE_KEYS } from '@/lib/constants';
import { generateDefaultActions } from '@/lib/impact';
import { logger } from '@/lib/logger';

/** Merge freshly generated impact actions while preserving completed flags. */
export function mergePreservedActions(
  previous: ActionItem[],
  fresh: ActionItem[]
): ActionItem[] {
  const completedIds = new Set(previous.filter((a) => a.completed).map((a) => a.id));
  return fresh.map((item) => ({
    ...item,
    completed: completedIds.has(item.id),
  }));
}

/** Return value of the `useProfile` hook. */
export interface UseProfileResult {
  profile: UserProfile | null;
  actions: ActionItem[];
  hasLoadedStorage: boolean;
  isOnboardingOpen: boolean;
  setIsOnboardingOpen: (open: boolean) => void;
  persistProfile: (newProfile: UserProfile) => void;
  syncActionsForPm25: (targetProfile: UserProfile | null, pm25: number) => void;
  replaceActionsForPm25: (targetProfile: UserProfile | null, pm25: number) => void;
  toggleAction: (id: string) => void;
}

/**
 * Manage user profile and impact actions in localStorage, including automatic
 * migration from legacy `haze_*` keys to `svas_*`.
 */
export function useProfile(): UseProfileResult {
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [actions, setActions] = useState<ActionItem[]>([]);
  const [hasLoadedStorage, setHasLoadedStorage] = useState(false);
  const [isOnboardingOpen, setIsOnboardingOpen] = useState(false);

  useEffect(() => {
    try {
      const legacyProfile = localStorage.getItem(STORAGE_KEYS.legacyProfile);
      if (legacyProfile && !localStorage.getItem(STORAGE_KEYS.profile)) {
        localStorage.setItem(STORAGE_KEYS.profile, legacyProfile);
      }
      localStorage.removeItem(STORAGE_KEYS.legacyProfile);

      const legacyActions = localStorage.getItem(STORAGE_KEYS.legacyActions);
      if (legacyActions && !localStorage.getItem(STORAGE_KEYS.actions)) {
        localStorage.setItem(STORAGE_KEYS.actions, legacyActions);
      }
      localStorage.removeItem(STORAGE_KEYS.legacyActions);
      localStorage.removeItem(STORAGE_KEYS.legacyPlanV1);
      localStorage.removeItem(STORAGE_KEYS.legacyPlanV2);

      const storedProfile = localStorage.getItem(STORAGE_KEYS.profile);
      if (storedProfile) {
        setProfile(JSON.parse(storedProfile) as UserProfile);
      } else {
        setIsOnboardingOpen(true);
      }

      const storedActions = localStorage.getItem(STORAGE_KEYS.actions);
      if (storedActions) {
        setActions(JSON.parse(storedActions) as ActionItem[]);
      }
    } catch (err: unknown) {
      logger.warn('Profile', 'Failed reading profile/actions from localStorage', err);
    } finally {
      setHasLoadedStorage(true);
    }
  }, []);

  const persistProfile = useCallback((newProfile: UserProfile): void => {
    setProfile(newProfile);
    localStorage.setItem(STORAGE_KEYS.profile, JSON.stringify(newProfile));
  }, []);

  const syncActionsForPm25 = useCallback(
    (targetProfile: UserProfile | null, pm25: number): void => {
      setActions((prev) => {
        const merged = mergePreservedActions(
          prev,
          generateDefaultActions(targetProfile, pm25)
        );
        localStorage.setItem(STORAGE_KEYS.actions, JSON.stringify(merged));
        return merged;
      });
    },
    []
  );

  const replaceActionsForPm25 = useCallback(
    (targetProfile: UserProfile | null, pm25: number): void => {
      const fresh = generateDefaultActions(targetProfile, pm25);
      setActions(fresh);
      localStorage.setItem(STORAGE_KEYS.actions, JSON.stringify(fresh));
    },
    []
  );

  const toggleAction = useCallback((id: string): void => {
    setActions((prev) => {
      const updated = prev.map((a) =>
        a.id === id
          ? { ...a, completed: !a.completed, dateCompleted: new Date().toISOString() }
          : a
      );
      localStorage.setItem(STORAGE_KEYS.actions, JSON.stringify(updated));
      return updated;
    });
  }, []);

  return {
    profile,
    actions,
    hasLoadedStorage,
    isOnboardingOpen,
    setIsOnboardingOpen,
    persistProfile,
    syncActionsForPm25,
    replaceActionsForPm25,
    toggleAction,
  };
}
