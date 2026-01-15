import React from 'react';
import { motion } from 'framer-motion';
import type { LevelId } from '../../types';
import { formatTime } from '../../utils/format';

interface StatusBarProps {
  currentLevel: LevelId;
  completedLevels: Set<LevelId>;
  time: number;
  hintsUsed: number;
  className?: string;
}

export const StatusBar: React.FC<StatusBarProps> = ({
  currentLevel,
  completedLevels,
  time,
  hintsUsed,
  className = '',
}) => {
  const totalLevels = 6;
  const progress = (completedLevels.size / totalLevels) * 100;

  return (
    <footer
      className={`
        bg-bg-primary border-t border-border py-2 px-4
        ${className}
      `}
    >
      <div className="container mx-auto flex items-center justify-between text-sm">
        {/* Progress bar */}
        <div className="flex items-center gap-4 flex-1">
          <span className="text-text-dim">Progress:</span>
          <div className="flex-1 max-w-xs h-2 bg-bg-elevated rounded-full overflow-hidden">
            <motion.div
              initial={{ width: 0 }}
              animate={{ width: `${progress}%` }}
              transition={{ duration: 0.5, ease: 'easeOut' }}
              className="h-full bg-accent-success"
            />
          </div>
          <span className="text-text-secondary font-mono">
            {Math.round(progress)}%
          </span>
        </div>

        {/* Level dots */}
        <div className="flex items-center gap-2 mx-4">
          {Array.from({ length: totalLevels }, (_, i) => {
            const levelId = (i + 1) as LevelId;
            const isCompleted = completedLevels.has(levelId);
            const isCurrent = levelId === currentLevel;

            return (
              <motion.div
                key={i}
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                transition={{ delay: i * 0.05 }}
                className={`
                  w-3 h-3 rounded-full transition-colors duration-200
                  ${
                    isCompleted
                      ? 'bg-accent-success'
                      : isCurrent
                      ? 'bg-accent-kernel animate-pulse'
                      : 'bg-bg-elevated border border-border'
                  }
                `}
                title={`Level ${levelId}${isCompleted ? ' (completed)' : isCurrent ? ' (current)' : ''}`}
              />
            );
          })}
        </div>

        {/* Stats */}
        <div className="flex items-center gap-6 text-text-secondary">
          <div className="flex items-center gap-2">
            <span className="text-text-dim">Hints:</span>
            <span
              className={`font-mono ${
                hintsUsed > 0 ? 'text-accent-leak' : 'text-accent-success'
              }`}
            >
              {hintsUsed}/3
            </span>
          </div>

          <div className="flex items-center gap-2">
            <span className="text-text-dim">Time:</span>
            <span className="font-mono">{formatTime(time)}</span>
          </div>
        </div>
      </div>
    </footer>
  );
};

// Victory screen component
interface VictoryScreenProps {
  time: number;
  hintsUsed: number;
  kernelBase: bigint;
  onNextLevel: () => void;
  onReplay: () => void;
  isLastLevel?: boolean;
}

export const VictoryScreen: React.FC<VictoryScreenProps> = ({
  time,
  hintsUsed,
  kernelBase,
  onNextLevel,
  onReplay,
  isLastLevel = false,
}) => {
  const score = Math.max(0, 1000 - Math.floor(time * 10) - hintsUsed * 100);

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.9 }}
      animate={{ opacity: 1, scale: 1 }}
      className="fixed inset-0 bg-bg-void/90 flex items-center justify-center z-50"
    >
      <motion.div
        initial={{ y: 50 }}
        animate={{ y: 0 }}
        className="bg-bg-card border border-accent-success rounded-lg p-8 max-w-md w-full mx-4 text-center"
      >
        <motion.div
          initial={{ scale: 0 }}
          animate={{ scale: 1 }}
          transition={{ delay: 0.2, type: 'spring' }}
          className="text-6xl mb-4"
        >
          !
        </motion.div>

        <h2 className="text-2xl font-bold text-accent-success mb-2">
          {isLastLevel ? 'GAME COMPLETE!' : 'LEVEL COMPLETE!'}
        </h2>

        <p className="text-text-secondary mb-6">
          Kernel base found at{' '}
          <span className="font-mono text-accent-leak">
            0x{kernelBase.toString(16)}
          </span>
        </p>

        {/* Stats */}
        <div className="grid grid-cols-3 gap-4 mb-6">
          <div className="bg-bg-elevated rounded p-3">
            <div className="text-2xl font-bold text-text-primary">{formatTime(time)}</div>
            <div className="text-xs text-text-dim">Time</div>
          </div>
          <div className="bg-bg-elevated rounded p-3">
            <div className="text-2xl font-bold text-text-primary">{hintsUsed}</div>
            <div className="text-xs text-text-dim">Hints</div>
          </div>
          <div className="bg-bg-elevated rounded p-3">
            <div className="text-2xl font-bold text-accent-success">{score}</div>
            <div className="text-xs text-text-dim">Score</div>
          </div>
        </div>

        {/* Buttons */}
        <div className="flex gap-3">
          <button
            onClick={onReplay}
            className="flex-1 py-3 px-4 rounded border border-border text-text-secondary hover:bg-bg-elevated transition-colors"
          >
            Replay
          </button>
          {!isLastLevel && (
            <button
              onClick={onNextLevel}
              className="flex-1 py-3 px-4 rounded bg-accent-success text-bg-void font-bold hover:bg-accent-success/80 transition-colors"
            >
              Next Level
            </button>
          )}
        </div>
      </motion.div>
    </motion.div>
  );
};
