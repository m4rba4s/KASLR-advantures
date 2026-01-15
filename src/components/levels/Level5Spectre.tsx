import React, { useState, useCallback } from 'react';
import { motion } from 'framer-motion';
import { Terminal, createTerminalLine } from '../common/Terminal';
import { AddressInput } from '../common/AddressInput';
import { Card } from '../common/Card';
import { Button } from '../common/Button';
import { MissionBriefing } from '../layout/MissionBriefing';
import { CacheVisualizer, LeakProgress } from '../visualizers/CacheVisualizer';
import type { TerminalLine, CacheLine, LevelId } from '../../types';
import { LEVELS } from '../../data/levels';
import { CacheSimulator } from '../../simulation/cache';
import type { KernelSimulator } from '../../simulation/kernel';
import { formatAddress } from '../../utils/address';

interface Level5Props {
  kernel: KernelSimulator;
  cache: CacheSimulator;
  onVictory: (level: LevelId, time: number) => void;
  hintsUsed: number;
  onUseHint: () => void;
}

export const Level5Spectre: React.FC<Level5Props> = ({
  kernel,
  cache,
  onVictory,
  hintsUsed,
  onUseHint,
}) => {
  const [lines, setLines] = useState<TerminalLine[]>([
    createTerminalLine("Welcome to Level 5: Spectre's Ghost", 'info'),
    createTerminalLine('Modern CPUs speculate ahead, leaving cache traces.', 'info'),
    createTerminalLine('Use speculative execution to leak kernel addresses.', 'info'),
    createTerminalLine('Type "help" for available commands.', 'info'),
  ]);
  const [cacheState, setCacheState] = useState<CacheLine[]>(cache.getCacheState());
  const [leakedBytes, setLeakedBytes] = useState<number[]>([]);
  const [highlightedLine, setHighlightedLine] = useState<number | null>(null);
  const [isTrained, setIsTrained] = useState(false);
  const [startTime] = useState(() => Date.now());
  const [isVictory, setIsVictory] = useState(false);

  const level = LEVELS.find((l) => l.id === 5)!;

  const addLine = useCallback((content: string, type: TerminalLine['type'] = 'output') => {
    setLines((prev) => [...prev, createTerminalLine(content, type)]);
  }, []);

  const handleCommand = useCallback(
    (command: string) => {
      setLines((prev) => [...prev, createTerminalLine(command, 'input')]);

      const parts = command.toLowerCase().split(/\s+/);
      const cmd = parts[0];

      switch (cmd) {
        case 'help':
          addLine('Available commands:');
          addLine('  train               - Train the branch predictor');
          addLine('  flush               - Flush the cache');
          addLine('  speculate <index>   - Speculatively read byte at index');
          addLine('  probe               - Probe cache for leaked byte');
          addLine('  attack              - Run full attack cycle');
          addLine('  leak <count>        - Leak multiple bytes');
          addLine('  status              - Show current state');
          addLine('  clear               - Clear terminal');
          break;

        case 'clear':
          setLines([]);
          break;

        case 'train': {
          const rounds = parseInt(parts[1]) || 5;
          cache.trainBranch(rounds);
          setIsTrained(cache.isBranchTrained());

          addLine(`Training branch predictor (${rounds} rounds)...`);
          for (let i = 0; i < rounds; i++) {
            addLine(`  Round ${i + 1}: Training with safe values`);
          }
          addLine('Branch predictor trained!', 'success');
          addLine('The CPU will now speculatively execute out-of-bounds reads.', 'info');
          break;
        }

        case 'flush':
          cache.flushCache();
          setCacheState(cache.getCacheState());
          setHighlightedLine(null);
          addLine('Cache flushed. All 256 lines are now cold.', 'info');
          break;

        case 'speculate': {
          if (!isTrained) {
            addLine('Error: Branch predictor not trained!', 'error');
            addLine('Run "train" first.', 'info');
            break;
          }

          const index = parseInt(parts[1]) || 0;
          const targetAddr = kernel.getBase() + BigInt(index);

          addLine(`Speculatively reading from ${formatAddress(targetAddr)}...`);
          const result = cache.speculativeRead(targetAddr);

          if (result.success && result.leakedByte !== null) {
            addLine(
              `Speculative access touched cache line ${result.leakedByte} (0x${result.leakedByte.toString(16)})`,
              'success'
            );
            setHighlightedLine(result.leakedByte);
          } else {
            addLine('Speculation failed (CPU rolled back cleanly)', 'error');
          }

          setCacheState(cache.getCacheState());
          break;
        }

        case 'probe': {
          const result = cache.probeCache();
          setCacheState(cache.getCacheState());

          addLine('Probing cache timing...');
          if (result.leakedByte !== null) {
            addLine(`Cache line ${result.leakedByte} (0x${result.leakedByte.toString(16)}) shows faster access!`, 'success');
            addLine(`Leaked byte value: 0x${result.leakedByte.toString(16)} = ${result.leakedByte}`, 'success');
            setHighlightedLine(result.leakedByte);
          } else {
            addLine('No clear cache hit detected.', 'info');
          }
          break;
        }

        case 'attack': {
          if (!isTrained) {
            addLine('Error: Train branch predictor first!', 'error');
            break;
          }

          const byteIndex = leakedBytes.length;
          const targetAddr = kernel.getBase() + BigInt(byteIndex);

          addLine(`=== Spectre Attack Cycle (byte ${byteIndex}) ===`);
          addLine('1. Flushing cache...');
          addLine('2. Triggering speculative execution...');
          addLine('3. Probing cache...');

          const result = cache.spectreAttack(targetAddr);
          setCacheState(result.cacheState);

          if (result.success && result.leakedByte !== null) {
            addLine(`SUCCESS! Leaked byte: 0x${result.leakedByte.toString(16)}`, 'success');
            setHighlightedLine(result.leakedByte);
            setLeakedBytes((prev) => [...prev, result.leakedByte!]);
          } else {
            addLine('Attack failed. Retry or check training.', 'error');
          }
          break;
        }

        case 'leak': {
          const count = parseInt(parts[1]) || 8;
          addLine(`Attempting to leak ${count} bytes...`, 'info');

          cache.reset();
          cache.trainBranch();
          setIsTrained(true);

          const result = cache.leakAddress(kernel.getBase(), count);

          addLine('Leaked bytes:', 'success');
          result.bytes.forEach((b, i) => {
            addLine(`  Byte ${i}: 0x${b.toString(16).padStart(2, '0')}`);
          });

          if (result.success) {
            addLine(`Reconstructed address: ${formatAddress(result.address)}`, 'success');
          } else {
            addLine('Some bytes may be incorrect. Retry for better results.', 'info');
          }

          setLeakedBytes(result.bytes);
          setCacheState(cache.getCacheState());
          break;
        }

        case 'status':
          addLine('=== Spectre Attack Status ===');
          addLine(`Branch trained: ${isTrained ? 'Yes' : 'No'}`);
          addLine(`Bytes leaked: ${leakedBytes.length}/8`);
          addLine(`Cache hits: ${cacheState.filter((l) => l.accessed).length}/256`);
          if (leakedBytes.length > 0) {
            const partial = leakedBytes
              .map((b) => b.toString(16).padStart(2, '0'))
              .join('');
            addLine(`Partial address: 0x${partial.padEnd(16, '??')}`);
          }
          break;

        default:
          addLine(`bash: ${cmd}: command not found`, 'error');
          addLine('Type "help" for available commands.', 'info');
      }
    },
    [kernel, cache, isTrained, leakedBytes, cacheState, addLine]
  );

  const handleSubmit = useCallback(
    (guess: bigint) => {
      const isCorrect = kernel.validateBase(guess);
      const hint = kernel.getHint(guess);

      if (isCorrect) {
        addLine(`Verifying ${formatAddress(guess)}...`, 'info');
        addLine('SPECTRE SUCCESS!', 'success');
        setIsVictory(true);
        onVictory(5, (Date.now() - startTime) / 1000);
      } else {
        addLine(`Checking ${formatAddress(guess)}...`, 'info');
        addLine(`Incorrect. ${hint}`, 'error');
      }
    },
    [kernel, addLine, onVictory, startTime]
  );

  const handleAutoAttack = useCallback(() => {
    handleCommand('leak 8');
  }, [handleCommand]);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 h-full">
      <div className="lg:col-span-1 space-y-4">
        <MissionBriefing
          level={level}
          hints={level.hints}
          hintsUsed={hintsUsed}
          onUseHint={onUseHint}
        />

        {/* Leak progress */}
        <Card title="Leaked Data" variant="leak">
          <LeakProgress leakedBytes={leakedBytes} totalBytes={8} />
          <div className="mt-4">
            <Button
              onClick={handleAutoAttack}
              disabled={isVictory}
              variant="primary"
              className="w-full"
            >
              Run Full Spectre Attack
            </Button>
          </div>
        </Card>
      </div>

      <div className="lg:col-span-2 flex flex-col gap-4">
        {/* Cache visualizer */}
        <Card title="Cache State">
          <CacheVisualizer
            cacheLines={cacheState}
            highlightedLine={highlightedLine}
            compact
          />
        </Card>

        <Terminal
          lines={lines}
          onCommand={handleCommand}
          disabled={isVictory}
          className="flex-1 min-h-[200px]"
        />

        <Card title="Submit Answer" variant={isVictory ? 'user' : 'default'}>
          {isVictory ? (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="text-center py-4"
            >
              <div className="text-2xl text-accent-success mb-2">Victory!</div>
              <div className="text-text-secondary">
                CPU speculation leaves traces in the cache.
              </div>
            </motion.div>
          ) : (
            <AddressInput onSubmit={handleSubmit} />
          )}
        </Card>
      </div>
    </div>
  );
};
