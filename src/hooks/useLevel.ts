import { useState, useCallback, useEffect, useMemo } from 'react';
import type { LevelId, LevelState } from '../types';
import { LEVELS } from '../data/levels';

const STORAGE_KEY = 'kernel-hunter-progress';
const FREE_EXPLORE_KEY = 'kaslr-free-explore';

interface UseLevelReturn {
  currentLevel: LevelId;
  completedLevels: Set<LevelId>;
  hintsUsed: number;
  freeExplore: boolean;
  toggleFreeExplore: () => void;
  setLevel: (level: LevelId) => void;
  completeLevel: (level: LevelId, time: number) => void;
  useHint: () => number;
  resetHints: () => void;
  getHintsRemaining: () => number;
  isLevelUnlocked: (level: LevelId) => boolean;
  getLevelTime: (level: LevelId) => number | null;
  resetProgress: () => void;
}

const isValidLevelId = (val: number): val is LevelId =>
  Number.isInteger(val) && val >= 1 && val <= 6;

const loadProgress = (): Partial<LevelState> => {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (!saved) return {};
    const data: unknown = JSON.parse(saved);
    if (typeof data !== 'object' || data === null || Array.isArray(data)) return {};
    const record = data as Record<string, unknown>;

    const completed = new Set<LevelId>();
    if (Array.isArray(record.completed)) {
      for (const item of record.completed) {
        if (typeof item === 'number' && isValidLevelId(item)) {
          completed.add(item);
        }
      }
    }

    const hintsUsed = new Map<LevelId, number>();
    if (typeof record.hintsUsed === 'object' && record.hintsUsed !== null && !Array.isArray(record.hintsUsed)) {
      for (const [k, v] of Object.entries(record.hintsUsed as Record<string, unknown>)) {
        const lid = Number(k);
        if (isValidLevelId(lid) && typeof v === 'number' && Number.isFinite(v) && v >= 0) {
          hintsUsed.set(lid, Math.floor(v));
        }
      }
    }

    const times = new Map<LevelId, number>();
    if (typeof record.times === 'object' && record.times !== null && !Array.isArray(record.times)) {
      for (const [k, v] of Object.entries(record.times as Record<string, unknown>)) {
        const lid = Number(k);
        if (isValidLevelId(lid) && typeof v === 'number' && Number.isFinite(v) && v >= 0) {
          times.set(lid, v);
        }
      }
    }

    return { completed, hintsUsed, times };
  } catch (e) {
    console.error('Failed to load progress:', e);
  }
  return {};
};

const saveProgress = (state: LevelState): void => {
  try {
    const data = {
      completed: Array.from(state.completed),
      hintsUsed: Object.fromEntries(state.hintsUsed),
      times: Object.fromEntries(state.times),
    };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch (e) {
    console.error('Failed to save progress:', e);
  }
};

export const useLevel = (): UseLevelReturn => {
  const [state, setState] = useState<LevelState>(() => {
    const saved = loadProgress();
    return {
      currentLevel: 1 as LevelId,
      completed: saved.completed || new Set(),
      hintsUsed: saved.hintsUsed || new Map(),
      times: saved.times || new Map(),
      startTime: null,
    };
  });
  const [freeExplore, setFreeExplore] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem(FREE_EXPLORE_KEY);
      return saved === null ? true : saved === '1';
    } catch {
      return true;
    }
  });

  const toggleFreeExplore = useCallback(() => {
    setFreeExplore((prev) => {
      const next = !prev;
      try {
        localStorage.setItem(FREE_EXPLORE_KEY, next ? '1' : '0');
      } catch {
        // ignore quota/private-mode errors
      }
      return next;
    });
  }, []);

  // Save progress on state changes
  useEffect(() => {
    saveProgress(state);
  }, [state]);

  const setLevel = useCallback((level: LevelId) => {
    setState((prev) => ({
      ...prev,
      currentLevel: level,
      startTime: Date.now(),
    }));
  }, []);

  const completeLevel = useCallback((level: LevelId, time: number) => {
    setState((prev) => {
      const newCompleted = new Set(prev.completed);
      newCompleted.add(level);

      const newTimes = new Map(prev.times);
      const existingTime = newTimes.get(level);
      if (!existingTime || time < existingTime) {
        newTimes.set(level, time);
      }

      return {
        ...prev,
        completed: newCompleted,
        times: newTimes,
      };
    });
  }, []);

  const useHint = useCallback((): number => {
    let newHintCount = 0;
    setState((prev) => {
      const currentHints = prev.hintsUsed.get(prev.currentLevel) || 0;
      const maxHints = LEVELS.find((l) => l.id === prev.currentLevel)?.hints.length || 3;

      if (currentHints >= maxHints) {
        newHintCount = currentHints;
        return prev;
      }

      newHintCount = currentHints + 1;
      const newHintsUsed = new Map(prev.hintsUsed);
      newHintsUsed.set(prev.currentLevel, newHintCount);

      return {
        ...prev,
        hintsUsed: newHintsUsed,
      };
    });
    return newHintCount;
  }, []);

  const resetHints = useCallback(() => {
    setState((prev) => {
      const newHintsUsed = new Map(prev.hintsUsed);
      newHintsUsed.set(prev.currentLevel, 0);
      return {
        ...prev,
        hintsUsed: newHintsUsed,
      };
    });
  }, []);

  const getHintsRemaining = useCallback((): number => {
    const level = LEVELS.find((l) => l.id === state.currentLevel);
    const maxHints = level?.hints.length || 3;
    const used = state.hintsUsed.get(state.currentLevel) || 0;
    return maxHints - used;
  }, [state.currentLevel, state.hintsUsed]);

  const isLevelUnlocked = useCallback(
    (level: LevelId): boolean => {
      if (freeExplore || level === 1) return true;
      // A level is unlocked if the previous level is completed
      return state.completed.has((level - 1) as LevelId);
    },
    [freeExplore, state.completed]
  );

  const getLevelTime = useCallback(
    (level: LevelId): number | null => {
      return state.times.get(level) || null;
    },
    [state.times]
  );

  const resetProgress = useCallback(() => {
    setState({
      currentLevel: 1 as LevelId,
      completed: new Set(),
      hintsUsed: new Map(),
      times: new Map(),
      startTime: null,
    });
    localStorage.removeItem(STORAGE_KEY);
  }, []);

  return useMemo(
    () => ({
      currentLevel: state.currentLevel,
      completedLevels: state.completed,
      hintsUsed: state.hintsUsed.get(state.currentLevel) || 0,
      freeExplore,
      toggleFreeExplore,
      setLevel,
      completeLevel,
      useHint,
      resetHints,
      getHintsRemaining,
      isLevelUnlocked,
      getLevelTime,
      resetProgress,
    }),
    [
      state.currentLevel,
      state.completed,
      state.hintsUsed,
      freeExplore,
      toggleFreeExplore,
      setLevel,
      completeLevel,
      useHint,
      resetHints,
      getHintsRemaining,
      isLevelUnlocked,
      getLevelTime,
      resetProgress,
    ]
  );
};
