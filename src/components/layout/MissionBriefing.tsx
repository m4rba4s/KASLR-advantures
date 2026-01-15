import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import type { LevelConfig } from '../../types';
import { CVE_DATABASE } from '../../data/cves';
import { Card } from '../common/Card';
import { Button } from '../common/Button';

interface MissionBriefingProps {
  level: LevelConfig;
  hints: string[];
  hintsUsed: number;
  onUseHint: () => void;
  className?: string;
}

export const MissionBriefing: React.FC<MissionBriefingProps> = ({
  level,
  hints,
  hintsUsed,
  onUseHint,
  className = '',
}) => {
  const [showTheory, setShowTheory] = useState(false);
  const cve = level.cveReference ? CVE_DATABASE[level.cveReference] : null;

  return (
    <Card title="Mission Briefing" className={className}>
      <div className="space-y-4">
        {/* Level header */}
        <div>
          <h2 className="text-xl font-bold text-accent-kernel flex items-center gap-2">
            <span className="text-accent-timing">#{level.id}</span>
            {level.name}
          </h2>
          <p className="text-sm text-text-secondary italic">{level.subtitle}</p>
        </div>

        {/* Story */}
        <div className="text-sm text-text-primary leading-relaxed whitespace-pre-line">
          {level.story}
        </div>

        {/* Objective */}
        <div className="bg-bg-elevated rounded p-3 border-l-4 border-accent-success">
          <div className="text-xs text-text-dim uppercase tracking-wider mb-1">
            Objective
          </div>
          <p className="text-sm text-text-primary">{level.objective}</p>
        </div>

        {/* CVE Reference */}
        {level.cveReference && (
          <div className="text-xs text-text-dim">
            <span className="text-accent-timing">[CVE]</span>{' '}
            {level.cveReference}
            {cve && (
              <span className="ml-2 text-text-secondary">- {cve.name}</span>
            )}
          </div>
        )}

        {/* Theory (collapsible) */}
        <div>
          <button
            onClick={() => setShowTheory(!showTheory)}
            className="flex items-center gap-2 text-sm text-accent-timing hover:text-accent-timing/80 transition-colors"
          >
            <span>{showTheory ? '-' : '+'}</span>
            <span>Technical Background</span>
          </button>

          <AnimatePresence>
            {showTheory && (
              <motion.div
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: 'auto', opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                transition={{ duration: 0.2 }}
                className="overflow-hidden"
              >
                <div className="mt-3 p-3 bg-bg-void rounded text-xs text-text-secondary font-mono whitespace-pre-wrap leading-relaxed">
                  {level.theory}
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Hints */}
        <div className="border-t border-border pt-4">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs text-text-dim uppercase tracking-wider">
              Hints ({hintsUsed}/{hints.length})
            </span>
            <Button
              onClick={onUseHint}
              disabled={hintsUsed >= hints.length}
              variant="ghost"
              size="sm"
            >
              Reveal Hint
            </Button>
          </div>

          <div className="space-y-2">
            {hints.slice(0, hintsUsed).map((hint, index) => (
              <motion.div
                key={index}
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                className="flex gap-2 text-sm"
              >
                <span className="text-accent-leak">[{index + 1}]</span>
                <span className="text-text-secondary">{hint}</span>
              </motion.div>
            ))}

            {hintsUsed < hints.length && (
              <div className="text-sm text-text-dim italic">
                {hints.length - hintsUsed} hint(s) remaining
              </div>
            )}
          </div>
        </div>
      </div>
    </Card>
  );
};

// Compact version for smaller displays
interface MissionBriefingCompactProps {
  level: LevelConfig;
  className?: string;
}

export const MissionBriefingCompact: React.FC<MissionBriefingCompactProps> = ({
  level,
  className = '',
}) => {
  return (
    <div className={`p-3 bg-bg-card rounded border border-border ${className}`}>
      <div className="flex items-center gap-2 mb-2">
        <span className="text-accent-timing font-bold">#{level.id}</span>
        <span className="text-text-primary font-medium">{level.name}</span>
      </div>
      <p className="text-xs text-text-secondary line-clamp-2">{level.objective}</p>
    </div>
  );
};
