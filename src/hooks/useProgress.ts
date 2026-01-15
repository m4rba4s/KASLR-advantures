import { useState, useCallback, useEffect } from 'react';
import type { Achievement, AchievementId, LevelId } from '../types';

const ACHIEVEMENTS_KEY = 'kernel-hunter-achievements';

const DEFAULT_ACHIEVEMENTS: Achievement[] = [
  {
    id: 'script_kiddie',
    name: 'Script Kiddie',
    description: 'Complete Level 1',
    icon: '1',
    unlocked: false,
  },
  {
    id: 'leak_hunter',
    name: 'Leak Hunter',
    description: 'Complete Level 2',
    icon: '2',
    unlocked: false,
  },
  {
    id: 'timing_wizard',
    name: 'Timing Wizard',
    description: 'Complete Level 3',
    icon: '3',
    unlocked: false,
  },
  {
    id: 'kernel_whisperer',
    name: 'Kernel Whisperer',
    description: 'Complete all 6 levels',
    icon: '6',
    unlocked: false,
  },
  {
    id: 'no_hints',
    name: 'No Training Wheels',
    description: 'Complete any level without hints',
    icon: '!',
    unlocked: false,
  },
  {
    id: 'speed_demon',
    name: 'Speed Demon',
    description: 'Complete any level in under 60 seconds',
    icon: '<',
    unlocked: false,
  },
  {
    id: 'ebpf_master',
    name: 'eBPF Master',
    description: 'Complete Level 6',
    icon: 'B',
    unlocked: false,
  },
  {
    id: 'full_chain',
    name: 'Full Chain',
    description: 'Complete all levels in a single session',
    icon: '*',
    unlocked: false,
  },
];

interface UseProgressReturn {
  achievements: Achievement[];
  totalScore: number;
  unlockAchievement: (id: AchievementId) => void;
  checkAchievements: (
    level: LevelId,
    time: number,
    hintsUsed: number,
    completedLevels: Set<LevelId>
  ) => AchievementId[];
  getAchievement: (id: AchievementId) => Achievement | undefined;
  resetAchievements: () => void;
}

const loadAchievements = (): Achievement[] => {
  try {
    const saved = localStorage.getItem(ACHIEVEMENTS_KEY);
    if (saved) {
      const data = JSON.parse(saved) as Achievement[];
      // Merge with defaults to handle new achievements
      return DEFAULT_ACHIEVEMENTS.map((def) => {
        const saved = data.find((a) => a.id === def.id);
        return saved ? { ...def, ...saved } : def;
      });
    }
  } catch (e) {
    console.error('Failed to load achievements:', e);
  }
  return [...DEFAULT_ACHIEVEMENTS];
};

const saveAchievements = (achievements: Achievement[]): void => {
  try {
    localStorage.setItem(ACHIEVEMENTS_KEY, JSON.stringify(achievements));
  } catch (e) {
    console.error('Failed to save achievements:', e);
  }
};

export const useProgress = (): UseProgressReturn => {
  const [achievements, setAchievements] = useState<Achievement[]>(loadAchievements);

  // Save on changes
  useEffect(() => {
    saveAchievements(achievements);
  }, [achievements]);

  const unlockAchievement = useCallback((id: AchievementId) => {
    setAchievements((prev) =>
      prev.map((a) =>
        a.id === id && !a.unlocked
          ? { ...a, unlocked: true, unlockedAt: Date.now() }
          : a
      )
    );
  }, []);

  const checkAchievements = useCallback(
    (
      level: LevelId,
      time: number,
      hintsUsed: number,
      completedLevels: Set<LevelId>
    ): AchievementId[] => {
      const newlyUnlocked: AchievementId[] = [];

      // Level-specific achievements
      if (level === 1 && !achievements.find((a) => a.id === 'script_kiddie')?.unlocked) {
        newlyUnlocked.push('script_kiddie');
      }
      if (level === 2 && !achievements.find((a) => a.id === 'leak_hunter')?.unlocked) {
        newlyUnlocked.push('leak_hunter');
      }
      if (level === 3 && !achievements.find((a) => a.id === 'timing_wizard')?.unlocked) {
        newlyUnlocked.push('timing_wizard');
      }
      if (level === 6 && !achievements.find((a) => a.id === 'ebpf_master')?.unlocked) {
        newlyUnlocked.push('ebpf_master');
      }

      // No hints
      if (hintsUsed === 0 && !achievements.find((a) => a.id === 'no_hints')?.unlocked) {
        newlyUnlocked.push('no_hints');
      }

      // Speed demon
      if (time < 60 && !achievements.find((a) => a.id === 'speed_demon')?.unlocked) {
        newlyUnlocked.push('speed_demon');
      }

      // All levels completed
      const allCompleted = [1, 2, 3, 4, 5, 6].every((l) =>
        completedLevels.has(l as LevelId) || l === level
      );
      if (allCompleted && !achievements.find((a) => a.id === 'kernel_whisperer')?.unlocked) {
        newlyUnlocked.push('kernel_whisperer');
      }

      // Unlock achievements
      newlyUnlocked.forEach(unlockAchievement);

      return newlyUnlocked;
    },
    [achievements, unlockAchievement]
  );

  const getAchievement = useCallback(
    (id: AchievementId): Achievement | undefined => {
      return achievements.find((a) => a.id === id);
    },
    [achievements]
  );

  const resetAchievements = useCallback(() => {
    setAchievements([...DEFAULT_ACHIEVEMENTS]);
    localStorage.removeItem(ACHIEVEMENTS_KEY);
  }, []);

  // Calculate total score
  const totalScore = achievements.filter((a) => a.unlocked).length * 100;

  return {
    achievements,
    totalScore,
    unlockAchievement,
    checkAchievements,
    getAchievement,
    resetAchievements,
  };
};
