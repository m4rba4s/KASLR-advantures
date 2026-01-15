import React, { useState, useCallback } from 'react';
import { motion } from 'framer-motion';
import { Terminal, createTerminalLine } from '../common/Terminal';
import { AddressInput } from '../common/AddressInput';
import { Card } from '../common/Card';
import { MissionBriefing } from '../layout/MissionBriefing';
import { TimingGraph } from '../visualizers/TimingGraph';
import { Button } from '../common/Button';
import type { TerminalLine, TimingResult, LevelId } from '../../types';
import { LEVELS } from '../../data/levels';
import { TimingSimulator } from '../../simulation/timing';
import type { KernelSimulator } from '../../simulation/kernel';
import { formatAddress, parseAddress } from '../../utils/address';

interface Level3Props {
  kernel: KernelSimulator;
  timing: TimingSimulator;
  onVictory: (level: LevelId, time: number) => void;
  hintsUsed: number;
  onUseHint: () => void;
}

export const Level3Timing: React.FC<Level3Props> = ({
  kernel,
  timing,
  onVictory,
  hintsUsed,
  onUseHint,
}) => {
  const [lines, setLines] = useState<TerminalLine[]>([
    createTerminalLine('Welcome to Level 3: Timing is Everything', 'info'),
    createTerminalLine('All information leaks have been patched.', 'info'),
    createTerminalLine('But the CPU timing never lies...', 'info'),
    createTerminalLine('Type "help" for available commands.', 'info'),
  ]);
  const [timingResults, setTimingResults] = useState<TimingResult[]>([]);
  const [isScanning, setIsScanning] = useState(false);
  const [startTime] = useState(() => Date.now());
  const [isVictory, setIsVictory] = useState(false);

  const level = LEVELS.find((l) => l.id === 3)!;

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
          addLine('  prefetch <addr>     - Measure prefetch timing');
          addLine('  scan <start> <count> - Scan address range');
          addLine('  scan auto           - Auto-scan kernel range');
          addLine('  analyze             - Show timing statistics');
          addLine('  clear               - Clear terminal');
          break;

        case 'clear':
          setLines([]);
          break;

        case 'prefetch': {
          const addr = parseAddress(parts[1] || '');
          if (addr === null) {
            addLine('Usage: prefetch <hex_address>', 'error');
            addLine('Example: prefetch 0xffffffff81000000', 'info');
            break;
          }

          const result = timing.prefetch(addr);
          const statusText = result.isCached ? 'CACHED - kernel page exists!' : 'MISS - unmapped';
          const statusType = result.isCached ? 'success' : 'output';

          addLine(`Prefetching ${formatAddress(addr)}...`);
          addLine(`Timing: ${result.cycles} cycles (${statusText})`, statusType);

          setTimingResults((prev) => [...prev, result].slice(-50));
          break;
        }

        case 'scan': {
          if (parts[1] === 'auto') {
            addLine('Starting automatic kernel range scan...', 'info');
            addLine('Scanning 0xffffffff80000000 - 0xffffffff90000000', 'info');

            setIsScanning(true);

            // Simulate progressive scanning
            const results: TimingResult[] = [];
            const startAddr = 0xffffffff80000000n;
            const step = 0x1000000n; // 16MB steps for coarse scan
            const count = 16;

            for (let i = 0; i < count; i++) {
              const addr = startAddr + step * BigInt(i);
              const result = timing.prefetch(addr);
              results.push(result);
            }

            setTimingResults(results);

            // Find potential kernel base
            const kernelHit = results.find((r) => r.isCached);
            if (kernelHit) {
              addLine(
                `[!] Kernel detected around ${formatAddress(kernelHit.address)}!`,
                'success'
              );
              addLine('Run a finer scan around this address.', 'info');
            } else {
              addLine('No clear kernel signature found. Try a different range.', 'error');
            }

            setIsScanning(false);
            break;
          }

          const startAddr = parseAddress(parts[1] || '');
          const count = parseInt(parts[2]) || 16;

          if (startAddr === null) {
            addLine('Usage: scan <start_addr> <count>', 'error');
            addLine('Example: scan 0xffffffff81000000 16', 'info');
            break;
          }

          addLine(`Scanning ${count} addresses from ${formatAddress(startAddr)}...`, 'info');
          setIsScanning(true);

          const results = timing.scanRange(startAddr, 0x200000n, count);
          setTimingResults(results);

          results.forEach((r) => {
            const status = r.isCached ? 'HIT' : 'MISS';
            const type = r.isCached ? 'success' : 'output';
            addLine(`${formatAddress(r.address)}: ${r.cycles} cycles [${status}]`, type);
          });

          const firstHit = results.find((r) => r.isCached);
          if (firstHit) {
            addLine(
              `[!] Kernel base likely at ${formatAddress(firstHit.address)}`,
              'success'
            );
          }

          setIsScanning(false);
          break;
        }

        case 'analyze': {
          if (timingResults.length === 0) {
            addLine('No timing data. Run a scan first.', 'error');
            break;
          }

          const stats = timing.getStatistics(timingResults);
          addLine('=== Timing Analysis ===');
          addLine(`Samples: ${timingResults.length}`);
          addLine(`Mean: ${stats.mean} cycles`);
          addLine(`Std Dev: ${stats.stdDev} cycles`);
          addLine(`Min: ${stats.min} cycles`);
          addLine(`Max: ${stats.max} cycles`);
          addLine(`Cache Hits: ${stats.cachedCount}`);
          addLine(`Cache Misses: ${stats.uncachedCount}`);

          if (stats.cachedCount > 0) {
            const cachedAddrs = timingResults
              .filter((r) => r.isCached)
              .map((r) => formatAddress(r.address));
            addLine('Cached addresses (potential kernel):', 'success');
            cachedAddrs.forEach((addr) => addLine(`  ${addr}`, 'success'));
          }
          break;
        }

        default:
          addLine(`bash: ${cmd}: command not found`, 'error');
          addLine('Type "help" for available commands.', 'info');
      }
    },
    [timing, addLine, timingResults]
  );

  const handleSubmit = useCallback(
    (guess: bigint) => {
      const isCorrect = kernel.validateBase(guess);
      const hint = kernel.getHint(guess);

      if (isCorrect) {
        addLine(`Verifying ${formatAddress(guess)}...`, 'info');
        addLine('KASLR BYPASSED!', 'success');
        setIsVictory(true);
        onVictory(3, (Date.now() - startTime) / 1000);
      } else {
        addLine(`Checking ${formatAddress(guess)}...`, 'info');
        addLine(`Incorrect. ${hint}`, 'error');
      }
    },
    [kernel, addLine, onVictory, startTime]
  );

  const handleQuickScan = useCallback(() => {
    handleCommand('scan auto');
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

        {/* Timing visualizer */}
        <Card title="Timing Visualizer" variant="timing">
          <TimingGraph results={timingResults} className="h-48" />
          <div className="mt-4">
            <Button
              onClick={handleQuickScan}
              disabled={isScanning || isVictory}
              variant="secondary"
              className="w-full"
            >
              {isScanning ? 'Scanning...' : 'Quick Scan Kernel Range'}
            </Button>
          </div>
        </Card>
      </div>

      <div className="lg:col-span-2 flex flex-col gap-4">
        <Terminal
          lines={lines}
          onCommand={handleCommand}
          disabled={isVictory}
          className="flex-1 min-h-[300px]"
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
                Side-channel attacks bypass software protections.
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
