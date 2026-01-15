import React, { useState, useCallback } from 'react';
import { motion } from 'framer-motion';
import { Terminal, createTerminalLine } from '../common/Terminal';
import { AddressInput } from '../common/AddressInput';
import { Card } from '../common/Card';
import { MissionBriefing } from '../layout/MissionBriefing';
import type { TerminalLine, FileSystemEntry, LevelId } from '../../types';
import { LEVELS } from '../../data/levels';
import { DebugFsSimulator } from '../../simulation/debugfs';
import type { KernelSimulator } from '../../simulation/kernel';
import { formatAddress } from '../../utils/address';

interface Level4Props {
  kernel: KernelSimulator;
  debugfs: DebugFsSimulator;
  onVictory: (level: LevelId, time: number) => void;
  hintsUsed: number;
  onUseHint: () => void;
}

export const Level4Debugfs: React.FC<Level4Props> = ({
  kernel,
  debugfs,
  onVictory,
  hintsUsed,
  onUseHint,
}) => {
  const [lines, setLines] = useState<TerminalLine[]>([
    createTerminalLine('Welcome to Level 4: Debug Me', 'info'),
    createTerminalLine('Debugfs is mounted at /sys/kernel/debug', 'info'),
    createTerminalLine('Explore the filesystem for kernel addresses.', 'info'),
    createTerminalLine('Type "help" for available commands.', 'info'),
  ]);
  const [currentPath, setCurrentPath] = useState('/sys/kernel/debug');
  const [startTime] = useState(Date.now());
  const [isVictory, setIsVictory] = useState(false);

  const level = LEVELS.find((l) => l.id === 4)!;

  const addLine = useCallback((content: string, type: TerminalLine['type'] = 'output') => {
    setLines((prev) => [...prev, createTerminalLine(content, type)]);
  }, []);

  // Get filesystem tree for navigation
  const fsTree = debugfs.getFilesystemTree();

  const findEntry = useCallback(
    (path: string): FileSystemEntry | null => {
      const parts = path.replace('/sys/kernel/', '').split('/').filter(Boolean);

      if (parts[0] !== 'debug') return null;

      let current: FileSystemEntry = fsTree;
      for (let i = 1; i < parts.length; i++) {
        if (current.type !== 'directory' || !current.children) return null;
        const found = current.children.find((c) => c.name === parts[i]);
        if (!found) return null;
        current = found;
      }
      return current;
    },
    [fsTree]
  );

  const handleCommand = useCallback(
    (command: string) => {
      setLines((prev) => [...prev, createTerminalLine(command, 'input')]);

      const parts = command.split(/\s+/);
      const cmd = parts[0].toLowerCase();

      switch (cmd) {
        case 'help':
          addLine('Available commands:');
          addLine('  ls [path]           - List directory');
          addLine('  cat <file>          - View file contents');
          addLine('  cd <dir>            - Change directory');
          addLine('  pwd                 - Print current directory');
          addLine('  grep <pattern> <file> - Search in file');
          addLine('  clear               - Clear terminal');
          break;

        case 'clear':
          setLines([]);
          break;

        case 'pwd':
          addLine(currentPath);
          break;

        case 'ls': {
          const targetPath = parts[1] || currentPath;
          const fullPath = targetPath.startsWith('/')
            ? targetPath
            : `${currentPath}/${targetPath}`.replace(/\/+/g, '/');

          const entry = findEntry(fullPath);

          if (!entry) {
            addLine(`ls: cannot access '${targetPath}': No such file or directory`, 'error');
            break;
          }

          if (entry.type === 'file') {
            addLine(entry.name);
          } else if (entry.children) {
            entry.children.forEach((child) => {
              const suffix = child.type === 'directory' ? '/' : '';
              addLine(`${child.name}${suffix}`);
            });
          }
          break;
        }

        case 'cd': {
          const targetPath = parts[1];
          if (!targetPath) {
            addLine('Usage: cd <directory>', 'error');
            break;
          }

          if (targetPath === '..') {
            const parentPath = currentPath.split('/').slice(0, -1).join('/') || '/sys/kernel/debug';
            setCurrentPath(parentPath);
            break;
          }

          const fullPath = targetPath.startsWith('/')
            ? targetPath
            : `${currentPath}/${targetPath}`.replace(/\/+/g, '/');

          const entry = findEntry(fullPath);

          if (!entry) {
            addLine(`cd: ${targetPath}: No such file or directory`, 'error');
          } else if (entry.type !== 'directory') {
            addLine(`cd: ${targetPath}: Not a directory`, 'error');
          } else {
            setCurrentPath(fullPath);
          }
          break;
        }

        case 'cat': {
          const targetPath = parts[1];
          if (!targetPath) {
            addLine('Usage: cat <file>', 'error');
            break;
          }

          // Try debugfs files first
          const fullPath = targetPath.startsWith('/')
            ? targetPath
            : `${currentPath}/${targetPath}`.replace(/\/+/g, '/');

          const content = debugfs.readFile(fullPath);

          if (content) {
            content.split('\n').forEach((line) => {
              // Highlight addresses
              if (line.match(/0x[0-9a-f]{8,}/i)) {
                addLine(line, 'success');
              } else {
                addLine(line);
              }
            });
          } else {
            // Try filesystem entry
            const entry = findEntry(fullPath);
            if (entry && entry.type === 'file' && entry.content) {
              entry.content.split('\n').forEach((line) => {
                if (line.match(/0x[0-9a-f]{8,}/i)) {
                  addLine(line, 'success');
                } else {
                  addLine(line);
                }
              });
            } else {
              addLine(`cat: ${targetPath}: No such file`, 'error');
            }
          }
          break;
        }

        case 'grep': {
          const pattern = parts[1];
          const filePath = parts[2];

          if (!pattern || !filePath) {
            addLine('Usage: grep <pattern> <file>', 'error');
            break;
          }

          const fullPath = filePath.startsWith('/')
            ? filePath
            : `${currentPath}/${filePath}`.replace(/\/+/g, '/');

          const content = debugfs.readFile(fullPath);

          if (content) {
            const matches = content
              .split('\n')
              .filter((line) => line.toLowerCase().includes(pattern.toLowerCase()));
            if (matches.length > 0) {
              matches.forEach((line) => addLine(line, 'success'));
            } else {
              addLine('(no matches)', 'info');
            }
          } else {
            addLine(`grep: ${filePath}: No such file`, 'error');
          }
          break;
        }

        default:
          addLine(`bash: ${cmd}: command not found`, 'error');
          addLine('Type "help" for available commands.', 'info');
      }
    },
    [currentPath, debugfs, findEntry, addLine]
  );

  const handleSubmit = useCallback(
    (guess: bigint) => {
      const isCorrect = kernel.validateBase(guess);
      const hint = kernel.getHint(guess);

      if (isCorrect) {
        addLine(`Verifying ${formatAddress(guess)}...`, 'info');
        addLine('KERNEL BASE FOUND!', 'success');
        setIsVictory(true);
        onVictory(4, (Date.now() - startTime) / 1000);
      } else {
        addLine(`Checking ${formatAddress(guess)}...`, 'info');
        addLine(`Incorrect. ${hint}`, 'error');
      }
    },
    [kernel, addLine, onVictory, startTime]
  );

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 h-full">
      <div className="lg:col-span-1 space-y-4">
        <MissionBriefing
          level={level}
          hints={level.hints}
          hintsUsed={hintsUsed}
          onUseHint={onUseHint}
        />

        {/* File browser hint */}
        <Card title="Interesting Files" variant="leak">
          <div className="space-y-2 text-sm">
            <div className="text-text-dim">Try exploring:</div>
            <ul className="space-y-1">
              <li className="text-accent-timing">kernel_page_tables</li>
              <li className="text-accent-timing">x86/pat_memtype_list</li>
              <li className="text-accent-timing">kprobes/list</li>
            </ul>
            <div className="text-xs text-text-dim mt-2">
              Current: {currentPath}
            </div>
          </div>
        </Card>
      </div>

      <div className="lg:col-span-2 flex flex-col gap-4">
        <Terminal
          lines={lines}
          onCommand={handleCommand}
          prompt={`root@target:${currentPath.replace('/sys/kernel/debug', '~')}#`}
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
                Debugfs should never be world-readable.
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
