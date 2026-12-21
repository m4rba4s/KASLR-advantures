import React, { lazy, Suspense, useState, useCallback, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { GameHeader } from './components/layout/GameHeader';
import { SuiteBar } from './components/layout/SuiteBar';
import { StatusBar, VictoryScreen } from './components/layout/StatusBar';
import { useKernel } from './hooks/useKernel';
import { useLevel } from './hooks/useLevel';
import { useTimer } from './hooks/useTimer';
import { useProgress } from './hooks/useProgress';
import { LEVELS } from './data/levels';
import type { LevelId } from './types';
import { Button } from './components/common/Button';
import { Card } from './components/common/Card';

const Level1Kallsyms = lazy(() =>
  import('./components/levels/Level1Kallsyms').then((m) => ({ default: m.Level1Kallsyms }))
);
const Level2Dmesg = lazy(() =>
  import('./components/levels/Level2Dmesg').then((m) => ({ default: m.Level2Dmesg }))
);
const Level3Timing = lazy(() =>
  import('./components/levels/Level3Timing').then((m) => ({ default: m.Level3Timing }))
);
const Level4Debugfs = lazy(() =>
  import('./components/levels/Level4Debugfs').then((m) => ({ default: m.Level4Debugfs }))
);
const Level5Spectre = lazy(() =>
  import('./components/levels/Level5Spectre').then((m) => ({ default: m.Level5Spectre }))
);
const Level6Ebpf = lazy(() =>
  import('./components/levels/Level6Ebpf').then((m) => ({ default: m.Level6Ebpf }))
);

const App: React.FC = () => {
  const kernel = useKernel();
  const level = useLevel();
  const timer = useTimer();
  const progress = useProgress();

  const [showVictory, setShowVictory] = useState(false);
  const [victoryData, setVictoryData] = useState<{
    level: LevelId;
    time: number;
  } | null>(null);
  const [showLevelSelect, setShowLevelSelect] = useState(true);
  const [showHelp, setShowHelp] = useState(false);

  useEffect(() => {
    if (!showHelp) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setShowHelp(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [showHelp]);

  // Configure kernel for current level
  const { configureForLevel } = kernel;
  useEffect(() => {
    configureForLevel(level.currentLevel);
  }, [level.currentLevel, configureForLevel]);

  // Start timer when entering a level
  const { start: startTimer } = timer;
  useEffect(() => {
    if (!showLevelSelect) {
      startTimer();
    }
  }, [showLevelSelect, startTimer]);

  const handleVictory = useCallback(
    (levelId: LevelId, time: number) => {
      timer.stop();
      level.completeLevel(levelId, time);

      // Check achievements
      progress.checkAchievements(
        levelId,
        time,
        level.hintsUsed,
        level.completedLevels
      );

      setVictoryData({ level: levelId, time });
      setShowVictory(true);
    },
    [level, timer, progress]
  );

  const handleNextLevel = useCallback(() => {
    if (victoryData && victoryData.level < 6) {
      const nextLevel = (victoryData.level + 1) as LevelId;
      kernel.reset();
      level.setLevel(nextLevel);
      level.resetHints();
      timer.reset();
      timer.start();
      setShowVictory(false);
      setVictoryData(null);
    }
  }, [victoryData, kernel, level, timer]);

  const handleReplay = useCallback(() => {
    kernel.reset();
    level.resetHints();
    timer.reset();
    timer.start();
    setShowVictory(false);
    setVictoryData(null);
  }, [kernel, level, timer]);

  const handleLevelSelect = useCallback(
    (levelId: LevelId) => {
      kernel.reset();
      level.setLevel(levelId);
      level.resetHints();
      timer.reset();
      setShowLevelSelect(false);
    },
    [kernel, level, timer]
  );

  const handleUseHint = useCallback(() => {
    level.useHint();
  }, [level]);

  const handleBackToMenu = useCallback(() => {
    timer.stop();
    timer.reset();
    setShowLevelSelect(true);
    setShowVictory(false);
    setVictoryData(null);
  }, [timer]);

  // Level select screen
  if (showLevelSelect) {
    return (
      <div className="min-h-screen bg-bg-void flex flex-col">
        <SuiteBar />
        {/* Header */}
        <header className="bg-bg-primary/95 border-b border-border py-7">
          <div className="container mx-auto px-4 text-center">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full border border-accent-kernel/35 bg-accent-kernel/10 text-accent-kernel font-mono text-xs mb-3">
              LINUX KERNEL SECURITY LAB &bull; {level.completedLevels.size}/6 MISSIONS CLEARED
            </div>
            <motion.h1
              initial={{ opacity: 0, y: -20 }}
              animate={{ opacity: 1, y: 0 }}
              className="text-3xl sm:text-4xl font-bold font-mono text-accent-kernel mb-2"
            >
              KERNEL HUNTER
            </motion.h1>
            <motion.p
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.2 }}
              className="text-text-secondary"
            >
              KASLR Bypass Training Simulator &bull; by the 0utspoken
            </motion.p>
            <motion.p
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.4 }}
              className="text-sm text-accent-leak mt-2 italic"
            >
              "Find the kernel. Break the protection. Get root."
            </motion.p>
            <div className="mt-4 flex items-center justify-center gap-2.5 flex-wrap">
              <button
                type="button"
                onClick={level.toggleFreeExplore}
                className={`px-3 py-1.5 rounded-lg border text-xs font-mono transition-colors ${
                  level.freeExplore
                    ? 'border-accent-success/50 bg-accent-success/15 text-accent-success'
                    : 'border-border bg-bg-secondary text-text-secondary hover:text-text-primary'
                }`}
              >
                {level.freeExplore ? 'Free Explore: ON (All Unlocked)' : 'Guided Mode (Sequential)'}
              </button>
              <a
                href="https://github.com/m4rba4s/KASLR-advantures"
                target="_blank"
                rel="noopener noreferrer"
                className="px-3 py-1.5 rounded-lg border border-border bg-bg-secondary text-xs font-mono text-text-secondary hover:text-text-primary transition-colors"
              >
                GitHub Source ↗
              </a>
            </div>
          </div>
        </header>

        {/* Level grid */}
        <main className="flex-1 container mx-auto px-4 py-8">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 max-w-5xl mx-auto">
            {LEVELS.map((lvl, index) => {
              const isUnlocked = level.isLevelUnlocked(lvl.id);
              const isCompleted = level.completedLevels.has(lvl.id);
              const bestTime = level.getLevelTime(lvl.id);

              return (
                <motion.div
                  key={lvl.id}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: index * 0.1 }}
                >
                  <Card
                    variant={isCompleted ? 'user' : isUnlocked ? 'kernel' : 'default'}
                    className={`
                      h-full cursor-pointer transition-all duration-200
                      ${isUnlocked ? 'hover:scale-[1.02]' : 'opacity-50 cursor-not-allowed'}
                    `}
                  >
                    <button
                      onClick={() => isUnlocked && handleLevelSelect(lvl.id)}
                      disabled={!isUnlocked}
                      className="w-full text-left"
                    >
                      <div className="flex items-start justify-between mb-2">
                        <div>
                          <span className="text-accent-timing text-sm">
                            Level {lvl.id}
                          </span>
                          <h3 className="text-lg font-bold text-text-primary">
                            {lvl.name}
                          </h3>
                        </div>
                        {isCompleted && (
                          <span className="text-accent-success shrink-0" aria-label="Completed">
                            <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                              <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
                              <polyline points="22 4 12 14.01 9 11.01" />
                            </svg>
                          </span>
                        )}
                        {!isUnlocked && (
                          <span className="text-text-dim shrink-0" aria-label="Locked">
                            <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                              <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
                              <path d="M7 11V7a5 5 0 0 1 10 0v4" />
                            </svg>
                          </span>
                        )}
                      </div>

                      <p className="text-sm text-text-secondary mb-2">
                        {lvl.subtitle}
                      </p>

                      {lvl.cveReference && (
                        <p className="text-xs text-accent-timing">
                          {lvl.cveReference}
                        </p>
                      )}

                      {bestTime && (
                        <p className="text-xs text-text-dim mt-2">
                          Best time: {Math.floor(bestTime)}s
                        </p>
                      )}
                    </button>
                  </Card>
                </motion.div>
              );
            })}
          </div>

          {/* Progress summary */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.6 }}
            className="mt-8 text-center"
          >
            <p className="text-text-secondary">
              Completed: {level.completedLevels.size}/6 levels
            </p>
            <p className="text-text-dim text-sm mt-1">
              Score: {progress.totalScore} points |{' '}
              Achievements: {progress.achievements.filter((a) => a.unlocked).length}/
              {progress.achievements.length}
            </p>
          </motion.div>

          {/* Achievements preview */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.8 }}
            className="mt-6 flex justify-center gap-2"
          >
            {progress.achievements.map((achievement) => (
              <div
                key={achievement.id}
                className={`
                  w-8 h-8 rounded-full flex items-center justify-center text-sm
                  ${
                    achievement.unlocked
                      ? 'bg-accent-success/20 text-accent-success border border-accent-success'
                      : 'bg-bg-elevated text-text-dim border border-border'
                  }
                `}
                title={`${achievement.name}: ${achievement.description}`}
              >
                {achievement.icon}
              </div>
            ))}
          </motion.div>
        </main>

        {/* Footer */}
        <footer className="bg-bg-primary border-t border-border py-4">
          <div className="container mx-auto px-4 text-center text-sm text-text-dim">
            <p>Educational KASLR Bypass Simulator | Client-side only | No real exploits</p>
            <p className="mt-1">
              Built for security education and defensive research
            </p>
          </div>
        </footer>
      </div>
    );
  }

  // Game screen
  const renderLevel = () => {
    switch (level.currentLevel) {
      case 1:
        return (
          <Level1Kallsyms
            kernel={kernel.kernel}
            procfs={kernel.procfs}
            onVictory={handleVictory}
            hintsUsed={level.hintsUsed}
            onUseHint={handleUseHint}
          />
        );
      case 2:
        return (
          <Level2Dmesg
            kernel={kernel.kernel}
            procfs={kernel.procfs}
            onVictory={handleVictory}
            hintsUsed={level.hintsUsed}
            onUseHint={handleUseHint}
          />
        );
      case 3:
        return (
          <Level3Timing
            kernel={kernel.kernel}
            timing={kernel.timing}
            onVictory={handleVictory}
            hintsUsed={level.hintsUsed}
            onUseHint={handleUseHint}
          />
        );
      case 4:
        return (
          <Level4Debugfs
            kernel={kernel.kernel}
            debugfs={kernel.debugfs}
            onVictory={handleVictory}
            hintsUsed={level.hintsUsed}
            onUseHint={handleUseHint}
          />
        );
      case 5:
        return (
          <Level5Spectre
            kernel={kernel.kernel}
            cache={kernel.cache}
            onVictory={handleVictory}
            hintsUsed={level.hintsUsed}
            onUseHint={handleUseHint}
          />
        );
      case 6:
        return (
          <Level6Ebpf
            kernel={kernel.kernel}
            onVictory={handleVictory}
            hintsUsed={level.hintsUsed}
            onUseHint={handleUseHint}
          />
        );
      default:
        return null;
    }
  };

  return (
    <div className="min-h-screen bg-bg-void flex flex-col">
      <SuiteBar />
      <GameHeader
        currentLevel={level.currentLevel}
        time={timer.time}
        hintsRemaining={level.getHintsRemaining()}
        onHintClick={handleUseHint}
        onHelpClick={() => setShowHelp(true)}
        onSettingsClick={handleBackToMenu}
      />

      <main className="flex-1 container mx-auto px-4 py-4 overflow-auto">
        <Suspense
          fallback={
            <div className="p-8 text-center font-mono text-sm text-text-secondary">
              Loading kernel challenge module...
            </div>
          }
        >
          {renderLevel()}
        </Suspense>
      </main>

      <StatusBar
        currentLevel={level.currentLevel}
        completedLevels={level.completedLevels}
        time={timer.time}
        hintsUsed={level.hintsUsed}
      />

      {/* Victory overlay */}
      <AnimatePresence>
        {showVictory && victoryData && (
          <VictoryScreen
            time={victoryData.time}
            hintsUsed={level.hintsUsed}
            kernelBase={kernel.getActualBase()}
            onNextLevel={handleNextLevel}
            onReplay={handleReplay}
            isLastLevel={victoryData.level === 6}
          />
        )}
      </AnimatePresence>

      {/* Help modal */}
      <AnimatePresence>
        {showHelp && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-bg-void/90 flex items-center justify-center z-50"
            onClick={() => setShowHelp(false)}
          >
            <motion.div
              initial={{ scale: 0.9 }}
              animate={{ scale: 1 }}
              exit={{ scale: 0.9 }}
              className="bg-bg-card border border-border rounded-lg p-6 max-w-lg w-full mx-4"
              onClick={(e) => e.stopPropagation()}
            >
              <h2 className="text-xl font-bold text-accent-kernel mb-4">
                How to Play
              </h2>
              <div className="space-y-3 text-sm text-text-secondary">
                <p>
                  Your goal is to find the kernel base address using various
                  techniques that bypass KASLR protection.
                </p>
                <p>
                  <span className="text-accent-timing">Use the terminal</span> to
                  explore the simulated system and gather information.
                </p>
                <p>
                  <span className="text-accent-leak">Hints</span> are available
                  if you get stuck, but using them reduces your score.
                </p>
                <p>
                  When you've found the kernel base, enter it in the submit box.
                  The address should be 16 hex digits starting with 0xffffffff8.
                </p>
              </div>
              <div className="mt-4 flex justify-end">
                <Button onClick={() => setShowHelp(false)}>Got it!</Button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default App;
