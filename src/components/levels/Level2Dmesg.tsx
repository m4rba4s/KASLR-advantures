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
import { formatAddress, calculateKernelBase } from '../../utils/address';
import { KNOWN_OFFSETS } from '../../data/symbols';

interface Level2Props {
  kernel: KernelSimulator;
  procfs: ProcFsSimulator;
  onVictory: (level: LevelId, time: number) => void;
  hintsUsed: number;
  onUseHint: () => void;
}

export const Level2Dmesg: React.FC<Level2Props> = ({
  kernel,
  procfs,
  onVictory,
  hintsUsed,
  onUseHint,
}) => {
  const [lines, setLines] = useState<TerminalLine[]>([
    createTerminalLine('Welcome to Level 2: Chatty Kernel', 'info'),
    createTerminalLine('kptr_restrict is now enabled. kallsyms shows zeros.', 'info'),
    createTerminalLine('But the kernel logs might tell a different story...', 'info'),
    createTerminalLine('Type "help" for available commands.', 'info'),
  ]);
  const [startTime] = useState(() => Date.now());
  const [isVictory, setIsVictory] = useState(false);

  const level = LEVELS.find((l) => l.id === 2)!;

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
          addLine('  dmesg              - View kernel ring buffer');
          addLine('  dmesg | grep <pattern> - Search kernel logs');
          addLine('  cat /proc/kallsyms - View symbol table (restricted)');
          addLine('  offset <name>      - Look up known offset');
          addLine('  calc <addr> - <offset> - Calculate base');
          addLine('  clear              - Clear terminal');
          break;

        case 'clear':
          setLines([]);
          break;

        case 'dmesg': {
          const dmesgOutput = procfs.readDmesg(2);

          // Handle grep
          if (parts[1] === '|' && parts[2] === 'grep' && parts[3]) {
            const pattern = parts[3].toLowerCase();
            const filtered = dmesgOutput.filter((line) =>
              line.toLowerCase().includes(pattern)
            );
            if (filtered.length === 0) {
              addLine('(no matches)', 'info');
            } else {
              filtered.forEach((line) => addLine(line));
            }
          }
          // Handle head
          else if (parts[1] === '|' && parts[2] === 'head') {
            const count = parseInt(parts[3]) || 10;
            dmesgOutput.slice(0, count).forEach((line) => addLine(line));
          }
          // No filter
          else {
            dmesgOutput.forEach((line) => addLine(line));
          }
          break;
        }

        case 'cat':
          if (parts[1] === '/proc/kallsyms') {
            procfs.setKptrRestrict(1);
            const output = procfs.readKallsyms(10);
            output.forEach((line) => addLine(line));
            addLine('(addresses hidden due to kptr_restrict=1)', 'info');
          } else {
            addLine(`cat: ${parts[1] || ''}: No such file`, 'error');
          }
          break;

        case 'offset': {
          const name = parts[1];
          if (!name) {
            addLine('Known offsets:', 'info');
            Object.entries(KNOWN_OFFSETS).slice(0, 10).forEach(([n, o]) => {
              addLine(`  ${n}: 0x${o.toString(16)}`);
            });
            addLine('Usage: offset <symbol_name>', 'info');
          } else {
            const offset = KNOWN_OFFSETS[name];
            if (offset !== undefined) {
              addLine(`${name}: 0x${offset.toString(16)}`);
            } else {
              addLine(`Unknown offset: ${name}`, 'error');
              addLine('Try: usb_bus_list, acpi_root, init_net', 'info');
            }
          }
          break;
        }

        case 'calc': {
          // Parse: calc 0xaddr - 0xoffset
          const match = command.match(/calc\s+(0x[0-9a-f]+)\s*-\s*(0x[0-9a-f]+)/i);
          if (match) {
            try {
              const addr = BigInt(match[1]);
              const offset = BigInt(match[2]);
              const base = calculateKernelBase(addr, offset);
              addLine(`${formatAddress(addr)} - ${formatAddress(offset)}`);
              addLine(`= ${formatAddress(base)}`);
              addLine(`Aligned base: ${formatAddress(base)}`, 'success');
            } catch {
              addLine('Invalid address format', 'error');
            }
          } else {
            addLine('Usage: calc <leaked_addr> - <known_offset>', 'error');
            addLine('Example: calc 0xffffffff81c23450 - 0xc23450', 'info');
          }
          break;
        }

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
        setIsVictory(true);
        onVictory(2, (Date.now() - startTime) / 1000);
      } else {
        addLine(`Checking ${formatAddress(guess)}...`, 'info');
        addLine(`Incorrect. ${hint}`, 'error');
      }
    },
    [kernel, addLine, onVictory, startTime]
  );

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 h-full">
      <div className="lg:col-span-1">
        <MissionBriefing
          level={level}
          hints={level.hints}
          hintsUsed={hintsUsed}
          onUseHint={onUseHint}
          className="h-full"
        />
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
                dmesg leaks are a classic source of kernel pointers.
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
