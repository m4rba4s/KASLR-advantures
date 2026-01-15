import React, { useState, useCallback } from 'react';
import { motion } from 'framer-motion';
import { Terminal, createTerminalLine } from '../common/Terminal';
import { AddressInput } from '../common/AddressInput';
import { Card } from '../common/Card';
import { MissionBriefing } from '../layout/MissionBriefing';
import type { TerminalLine, LevelId } from '../../types';
import { LEVELS } from '../../data/levels';
import { ProcFsSimulator } from '../../simulation/procfs';
import type { KernelSimulator } from '../../simulation/kernel';
import { formatAddress } from '../../utils/address';

interface Level1Props {
  kernel: KernelSimulator;
  procfs: ProcFsSimulator;
  onVictory: (level: LevelId, time: number) => void;
  hintsUsed: number;
  onUseHint: () => void;
}

export const Level1Kallsyms: React.FC<Level1Props> = ({
  kernel,
  procfs,
  onVictory,
  hintsUsed,
  onUseHint,
}) => {
  const [lines, setLines] = useState<TerminalLine[]>([
    createTerminalLine('Welcome to Level 1: Loose Lips', 'info'),
    createTerminalLine('The kernel.kptr_restrict is set to 0.', 'info'),
    createTerminalLine('Type "help" for available commands.', 'info'),
  ]);
  const [startTime] = useState(() => Date.now());
  const [isVictory, setIsVictory] = useState(false);

  const level = LEVELS.find((l) => l.id === 1)!;

  const addLine = useCallback((content: string, type: TerminalLine['type'] = 'output') => {
    setLines((prev) => [...prev, createTerminalLine(content, type)]);
  }, []);

  const handleCommand = useCallback(
    (command: string) => {
      // Add the command to history
      setLines((prev) => [...prev, createTerminalLine(command, 'input')]);

      const parts = command.toLowerCase().split(/\s+/);
      const cmd = parts[0];

      switch (cmd) {
        case 'help':
          addLine('Available commands:');
          addLine('  cat /proc/kallsyms    - View kernel symbol table');
          addLine('  cat /proc/kallsyms | head - View first lines');
          addLine('  cat /proc/kallsyms | grep <pattern> - Search symbols');
          addLine('  cat /proc/version     - View kernel version');
          addLine('  sysctl kernel.kptr_restrict - Check restriction status');
          addLine('  clear                 - Clear terminal');
          addLine('  help                  - Show this help');
          break;

        case 'clear':
          setLines([]);
          break;

        case 'cat':
          if (parts[1] === '/proc/kallsyms') {
            const output = procfs.readKallsyms(100);

            // Handle grep
            if (parts[2] === '|' && parts[3] === 'grep' && parts[4]) {
              const pattern = parts[4].toLowerCase();
              const filtered = output.filter((line) =>
                line.toLowerCase().includes(pattern)
              );
              if (filtered.length === 0) {
                addLine('(no matches)', 'info');
              } else {
                filtered.slice(0, 20).forEach((line) => addLine(line));
                if (filtered.length > 20) {
                  addLine(`... and ${filtered.length - 20} more matches`, 'info');
                }
              }
            }
            // Handle head
            else if (parts[2] === '|' && parts[3] === 'head') {
              const count = parseInt(parts[4]) || 10;
              output.slice(0, count).forEach((line) => addLine(line));
            }
            // Handle tail
            else if (parts[2] === '|' && parts[3] === 'tail') {
              const count = parseInt(parts[4]) || 10;
              output.slice(-count).forEach((line) => addLine(line));
            }
            // No filter
            else {
              output.slice(0, 30).forEach((line) => addLine(line));
              addLine('... (use | head or | grep to filter)', 'info');
            }
          } else if (parts[1] === '/proc/version') {
            const content = procfs.readFile('/proc/version');
            if (content) addLine(content);
          } else {
            addLine(`cat: ${parts[1] || '(no file specified)'}: No such file`, 'error');
          }
          break;

        case 'sysctl':
          if (parts[1] === 'kernel.kptr_restrict') {
            addLine('kernel.kptr_restrict = 0');
            addLine('(Kernel pointers are EXPOSED!)', 'success');
          } else {
            addLine(`sysctl: unknown key: ${parts[1] || ''}`, 'error');
          }
          break;

        case 'ls':
          if (parts[1] === '/proc' || parts[1] === '-la' || !parts[1]) {
            addLine('1      acpi       buddyinfo  cmdline    cpuinfo');
            addLine('bus    cgroups    consoles   crypto     devices');
            addLine('fb     filesystems iomem     ioports    irq');
            addLine('kallsyms kcore    key-users  kmsg       kpagecount');
            addLine('loadavg  locks    meminfo    misc       modules');
            addLine('mounts   mtrr     net        pagetypeinfo partitions');
            addLine('sched_debug schedstat scsi   self       slabinfo');
            addLine('softirqs stat     swaps      sys        sysrq-trigger');
            addLine('timer_list timer_stats uptime version   vmallocinfo');
            addLine('vmstat   zoneinfo');
          }
          break;

        default:
          addLine(`bash: ${cmd}: command not found`, 'error');
          addLine('Type "help" for available commands.', 'info');
      }
    },
    [procfs, addLine]
  );

  const handleSubmit = useCallback(
    (guess: bigint) => {
      const isCorrect = kernel.validateBase(guess);
      const hint = kernel.getHint(guess);

      if (isCorrect) {
        addLine(`Checking ${formatAddress(guess)}...`, 'info');
        addLine('ACCESS GRANTED!', 'success');
        addLine(`Kernel base: ${formatAddress(guess)}`, 'success');
        setIsVictory(true);
        onVictory(1, (Date.now() - startTime) / 1000);
      } else {
        addLine(`Checking ${formatAddress(guess)}...`, 'info');
        addLine(`Incorrect. ${hint}`, 'error');
      }
    },
    [kernel, addLine, onVictory, startTime]
  );

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 h-full">
      {/* Mission Briefing */}
      <div className="lg:col-span-1">
        <MissionBriefing
          level={level}
          hints={level.hints}
          hintsUsed={hintsUsed}
          onUseHint={onUseHint}
          className="h-full"
        />
      </div>

      {/* Main area */}
      <div className="lg:col-span-2 flex flex-col gap-4">
        {/* Terminal */}
        <Terminal
          lines={lines}
          onCommand={handleCommand}
          disabled={isVictory}
          className="flex-1 min-h-[300px]"
        />

        {/* Submit area */}
        <Card title="Submit Answer" variant={isVictory ? 'user' : 'default'}>
          {isVictory ? (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="text-center py-4"
            >
              <div className="text-2xl text-accent-success mb-2">Victory!</div>
              <div className="text-text-secondary">
                You found the kernel base address.
              </div>
            </motion.div>
          ) : (
            <AddressInput
              onSubmit={handleSubmit}
              label="Enter the kernel base address"
              placeholder="0xffffffff81000000"
            />
          )}
        </Card>
      </div>
    </div>
  );
};
