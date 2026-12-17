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
  const isSuite = import.meta.env.BASE_URL.startsWith('/labs/');
  const portalUrl = isSuite ? '/' : 'https://low-level-labs.org/';
  const aslrUrl = isSuite ? '/labs/aslr/' : 'https://low-level-labs.org/labs/aslr/';

  return (
    <header className="bg-bg-primary/95 backdrop-blur border-b border-border">
      <div className="container mx-auto px-4 py-3">
        <div className="flex items-center justify-between gap-3 flex-wrap">
          {/* Logo / Title */}
          <div className="flex items-center gap-3">
            <motion.div
              initial={{ opacity: 0, scale: 0.85 }}
              animate={{ opacity: 1, scale: 1 }}
              className="w-9 h-9 rounded-lg bg-accent-kernel/15 border border-accent-kernel/40 flex items-center justify-center font-mono font-bold text-accent-kernel text-sm shrink-0"
            >
              KH
            </motion.div>
            <div>
              <h1 className="text-base sm:text-lg font-bold font-mono text-accent-kernel">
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
                href={portalUrl}
                className="px-2.5 py-1.5 rounded-lg border border-border bg-bg-secondary text-xs font-mono text-text-secondary hover:text-text-primary hover:border-accent-timing transition-colors"
              >
                &larr; Portal
              </a>
              <a
                href={aslrUrl}
                className="px-2.5 py-1.5 rounded-lg border border-border bg-bg-secondary text-xs font-mono text-text-secondary hover:text-text-primary hover:border-accent-kernel transition-colors"
              >
                ASLR Lab
              </a>
              <a
                href="https://github.com/m4rba4s/KASLR-advantures"
                target="_blank"
                rel="noopener noreferrer"
                className="px-2 py-1.5 text-xs font-mono text-text-dim hover:text-text-primary transition-colors"
              >
                GitHub &nearr;
              </a>
              {onHelpClick && (
                <button
                  onClick={onHelpClick}
                  className="px-2.5 py-1.5 rounded-lg border border-border text-xs font-mono text-text-secondary hover:text-text-primary hover:border-accent-timing transition-colors"
                  title="Help"
                  aria-label="Open help dialog"
                >
                  ?
                </button>
              )}
              {onSettingsClick && (
                <button
                  onClick={onSettingsClick}
                  className="px-2.5 py-1.5 rounded-lg border border-border text-xs font-mono text-text-secondary hover:text-text-primary hover:border-accent-kernel transition-colors"
                  title="Back to Mission Select"
                >
                  Levels
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </header>
  );
};
