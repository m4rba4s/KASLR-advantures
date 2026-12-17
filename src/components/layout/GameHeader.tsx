import React from 'react';
import { motion } from 'framer-motion';
import type { LevelId } from '../../types';
import { LEVELS } from '../../data/levels';
import { formatTime } from '../../utils/format';

interface GameHeaderProps {
  currentLevel: LevelId;
  time: number;
  hintsRemaining: number;
  onHintClick: () => void;
  onSettingsClick?: () => void;
  onHelpClick?: () => void;
}

export const GameHeader: React.FC<GameHeaderProps> = ({
  currentLevel,
  time,
  hintsRemaining,
  onHintClick,
  onSettingsClick,
  onHelpClick,
}) => {
  const level = LEVELS.find((l) => l.id === currentLevel);

  return (
    <header className="bg-bg-primary border-b border-border">
      <div className="container mx-auto px-4 py-3">
        <div className="flex items-center justify-between gap-3 flex-wrap">
          {/* Logo / Title */}
          <div className="flex items-center gap-3">
            <motion.span
              initial={{ opacity: 0, scale: 0.8 }}
              animate={{ opacity: 1, scale: 1 }}
              className="text-2xl"
            >
              K
            </motion.span>
            <div>
              <h1 className="text-lg sm:text-xl font-bold text-accent-kernel">
                KERNEL HUNTER
              </h1>
              <p className="text-xs text-text-dim">KASLR Bypass Training &bull; by the 0utspoken</p>
            </div>
          </div>

          {/* Level indicator & Hub links */}
          <div className="flex items-center gap-3 sm:gap-5 flex-wrap">
            <div className="text-center">
              <div className="text-xs text-text-dim uppercase tracking-wider">
                Level
              </div>
              <div className="text-lg font-bold text-text-primary">
                {currentLevel}
                <span className="text-text-dim">/6</span>
              </div>
            </div>

            {/* Level name */}
            {level && (
              <div className="hidden md:block">
                <div className="text-xs text-text-dim uppercase tracking-wider">
                  Mission
                </div>
                <div className="text-sm font-medium text-accent-timing">
                  {level.name}
                </div>
              </div>
            )}

            {/* Timer */}
            <div className="text-center">
              <div className="text-xs text-text-dim uppercase tracking-wider">
                Time
              </div>
              <div className="text-lg font-mono text-text-primary">
                {formatTime(time)}
              </div>
            </div>

            {/* Hints */}
            <motion.button
              onClick={onHintClick}
              disabled={hintsRemaining === 0}
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              className={`
                px-3 py-2 rounded border transition-colors
                ${
                  hintsRemaining > 0
                    ? 'border-accent-leak text-accent-leak hover:bg-accent-leak/10'
                    : 'border-border text-text-dim cursor-not-allowed'
                }
              `}
            >
              <div className="text-xs uppercase tracking-wider">Hints</div>
              <div className="font-bold">{hintsRemaining}/3</div>
            </motion.button>

            {/* Settings / Help / Hub links */}
            <div className="flex items-center gap-2 flex-wrap">
              <a
                href="https://low-level-labs.org/"
                className="px-2.5 py-1.5 rounded border border-border text-xs text-text-secondary hover:text-text-primary hover:border-accent-timing transition-colors"
              >
                &larr; Portal
              </a>
              <a
                href="https://github.com/m4rba4s/KASLR-advantures"
                target="_blank"
                rel="noopener noreferrer"
                className="px-2 py-1.5 text-xs text-text-dim hover:text-text-primary transition-colors"
              >
                GitHub &nearr;
              </a>
              {onHelpClick && (
                <button
                  onClick={onHelpClick}
                  className="p-2 text-text-dim hover:text-text-primary transition-colors"
                  title="Help"
                >
                  ?
                </button>
              )}
              {onSettingsClick && (
                <button
                  onClick={onSettingsClick}
                  className="p-2 text-text-dim hover:text-text-primary transition-colors"
                  title="Settings"
                >
                  S
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </header>
  );
};
