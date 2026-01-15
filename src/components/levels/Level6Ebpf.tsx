import React, { useState, useCallback } from 'react';
import { motion } from 'framer-motion';
import { Terminal, createTerminalLine } from '../common/Terminal';
import { AddressInput } from '../common/AddressInput';
import { Card } from '../common/Card';
import { Button } from '../common/Button';
import { MissionBriefing } from '../layout/MissionBriefing';
import { RegisterDisplay } from '../visualizers/RegisterDisplay';
import type { TerminalLine, BpfInstruction, LevelId } from '../../types';
import { LEVELS } from '../../data/levels';
import { EbpfVerifier, EbpfExecutor, AVAILABLE_OPCODES, AVAILABLE_ALU_OPS } from '../../simulation/ebpf';
import type { KernelSimulator } from '../../simulation/kernel';
import { formatAddress } from '../../utils/address';

interface Level6Props {
  kernel: KernelSimulator;
  onVictory: (level: LevelId, time: number) => void;
  hintsUsed: number;
  onUseHint: () => void;
}

export const Level6Ebpf: React.FC<Level6Props> = ({
  kernel,
  onVictory,
  hintsUsed,
  onUseHint,
}) => {
  const [lines, setLines] = useState<TerminalLine[]>([
    createTerminalLine('Welcome to Level 6: eBPF Escape', 'info'),
    createTerminalLine('The final challenge. Bypass the eBPF verifier.', 'info'),
    createTerminalLine('Exploit the ALU32 bounds tracking bug.', 'info'),
    createTerminalLine('Type "help" for available commands.', 'info'),
  ]);

  const [program, setProgram] = useState<BpfInstruction[]>([]);
  const [verifier] = useState(() => new EbpfVerifier());
  const [executor] = useState(() => new EbpfExecutor(kernel));
  const [registers, setRegisters] = useState<bigint[]>(Array(11).fill(0n));
  const [, setVerifierBounds] = useState<Map<number, { min: bigint; max: bigint }>>(new Map());
  const [leakedAddress, setLeakedAddress] = useState<bigint | null>(null);
  const [startTime] = useState(() => Date.now());
  const [isVictory, setIsVictory] = useState(false);

  const level = LEVELS.find((l) => l.id === 6)!;

  const addLine = useCallback((content: string, type: TerminalLine['type'] = 'output') => {
    setLines((prev) => [...prev, createTerminalLine(content, type)]);
  }, []);

  const handleCommand = useCallback(
    (command: string) => {
      setLines((prev) => [...prev, createTerminalLine(command, 'input')]);

      const parts = command.split(/\s+/);
      const cmd = parts[0].toLowerCase();

      switch (cmd) {
        case 'help':
          addLine('Available commands:');
          addLine('  add <opcode> <dst> <src/imm> [off] [alu_op] - Add instruction');
          addLine('  list              - List current program');
          addLine('  clear_prog        - Clear program');
          addLine('  verify            - Run verifier on program');
          addLine('  run               - Execute program');
          addLine('  example           - Show exploit example');
          addLine('  opcodes           - List available opcodes');
          addLine('  exploit           - Load pre-built exploit');
          addLine('  clear             - Clear terminal');
          break;

        case 'clear':
          setLines([]);
          break;

        case 'opcodes':
          addLine('Available opcodes:');
          AVAILABLE_OPCODES.forEach((op) => addLine(`  ${op}`));
          addLine('ALU operations:');
          AVAILABLE_ALU_OPS.forEach((op) => addLine(`  ${op}`));
          break;

        case 'example':
          addLine('=== Exploit Example ===');
          addLine('The ALU32 bug allows bounds confusion:');
          addLine('');
          addLine('1. BPF_MOV64_IMM R0, 1       // R0 = 1');
          addLine('2. BPF_ALU32_IMM R0, LSH, 0  // Verifier "forgets" bounds');
          addLine('3. BPF_ALU64_IMM R0, LSH, 32 // R0 = 0x100000000 (but verifier thinks small)');
          addLine('4. BPF_ALU64_IMM R0, ADD, 0x100 // Add offset to context');
          addLine('5. BPF_LDX_MEM R0, R1, 0     // OOB read! (R1=ctx ptr)');
          addLine('6. BPF_EXIT                   // Return leaked value');
          addLine('');
          addLine('Use "exploit" to load this program.', 'info');
          break;

        case 'add': {
          if (parts.length < 4) {
            addLine('Usage: add <opcode> <dst> <src/imm> [off] [alu_op]', 'error');
            addLine('Example: add BPF_MOV64_IMM 0 1', 'info');
            break;
          }

          const opcode = parts[1].toUpperCase() as BpfInstruction['opcode'];
          const dst = parseInt(parts[2]);
          const srcOrImm = parseInt(parts[3]);
          const off = parseInt(parts[4]) || 0;
          const aluOp = parts[5]?.toUpperCase() as BpfInstruction['aluOp'];

          if (!AVAILABLE_OPCODES.includes(opcode)) {
            addLine(`Unknown opcode: ${opcode}`, 'error');
            break;
          }

          const inst: BpfInstruction = {
            opcode,
            dst,
            src: opcode.includes('REG') ? srcOrImm : 0,
            imm: opcode.includes('IMM') ? srcOrImm : 0,
            off,
            aluOp,
          };

          setProgram((prev) => [...prev, inst]);
          addLine(`Added: ${formatInstruction(inst)}`, 'success');
          break;
        }

        case 'list':
          if (program.length === 0) {
            addLine('Program is empty.', 'info');
            break;
          }
          addLine('=== Current Program ===');
          program.forEach((inst, i) => {
            addLine(`${i}: ${formatInstruction(inst)}`);
          });
          break;

        case 'clear_prog':
          setProgram([]);
          setRegisters(Array(11).fill(0n));
          setVerifierBounds(new Map());
          setLeakedAddress(null);
          addLine('Program cleared.', 'info');
          break;

        case 'verify': {
          if (program.length === 0) {
            addLine('Program is empty.', 'error');
            break;
          }

          addLine('=== Running Verifier ===');
          const result = verifier.verify(program);
          setVerifierBounds(result.registerBounds);

          if (result.errors.length > 0) {
            addLine('Errors:', 'error');
            result.errors.forEach((e) => addLine(`  ${e}`, 'error'));
          }

          if (result.warnings.length > 0) {
            addLine('Warnings:');
            result.warnings.forEach((w) => addLine(`  ${w}`));
          }

          if (result.valid) {
            addLine('Verifier: PASSED', 'success');
            addLine('Program is considered safe (but is it?)', 'info');
          } else {
            addLine('Verifier: REJECTED', 'error');
          }
          break;
        }

        case 'run': {
          if (program.length === 0) {
            addLine('Program is empty.', 'error');
            break;
          }

          // First verify
          const verifyResult = verifier.verify(program);
          if (!verifyResult.valid) {
            addLine('Program rejected by verifier. Cannot execute.', 'error');
            break;
          }

          addLine('=== Executing Program ===');
          const result = executor.execute(program);
          setRegisters(executor.getRegisters());

          result.trace.forEach((line) => {
            if (line.includes('KERNEL ADDRESS LEAKED')) {
              addLine(line, 'success');
            } else {
              addLine(line);
            }
          });

          if (result.leaked) {
            setLeakedAddress(result.leaked);
            addLine('', 'info');
            addLine('=== EXPLOIT SUCCESSFUL ===', 'success');
            addLine(`Leaked kernel address: ${formatAddress(result.leaked)}`, 'success');

            // Calculate base
            const base = result.leaked & ~0x1fffffn;
            addLine(`Potential kernel base: ${formatAddress(base)}`, 'success');
          }
          break;
        }

        case 'exploit': {
          addLine('Loading pre-built exploit...', 'info');

          const exploitProgram: BpfInstruction[] = [
            { opcode: 'BPF_MOV64_IMM', dst: 0, src: 0, imm: 1, off: 0 },
            { opcode: 'BPF_ALU32_IMM', dst: 0, src: 0, imm: 0, off: 0, aluOp: 'LSH' },
            { opcode: 'BPF_ALU64_IMM', dst: 0, src: 0, imm: 32, off: 0, aluOp: 'LSH' },
            { opcode: 'BPF_ALU64_REG', dst: 0, src: 1, imm: 0, off: 0, aluOp: 'ADD' },
            { opcode: 'BPF_LDX_MEM', dst: 0, src: 0, imm: 0, off: 0 },
            { opcode: 'BPF_EXIT', dst: 0, src: 0, imm: 0, off: 0 },
          ];

          setProgram(exploitProgram);
          addLine('Exploit loaded:', 'success');
          exploitProgram.forEach((inst, i) => {
            addLine(`${i}: ${formatInstruction(inst)}`);
          });
          addLine('');
          addLine('Run "verify" then "run" to execute.', 'info');
          break;
        }

        default:
          addLine(`bash: ${cmd}: command not found`, 'error');
          addLine('Type "help" for available commands.', 'info');
      }
    },
    [program, verifier, executor, addLine]
  );

  const handleSubmit = useCallback(
    (guess: bigint) => {
      const isCorrect = kernel.validateBase(guess);
      const hint = kernel.getHint(guess);

      if (isCorrect) {
        addLine(`Verifying ${formatAddress(guess)}...`, 'info');
        addLine('GAME COMPLETE!', 'success');
        addLine('You have mastered all KASLR bypass techniques!', 'success');
        setIsVictory(true);
        onVictory(6, (Date.now() - startTime) / 1000);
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

        {/* Registers */}
        <Card title="Registers">
          <RegisterDisplay
            registers={registers}
            highlightRegisters={leakedAddress ? [0] : []}
          />
        </Card>

        {/* Quick actions */}
        <div className="flex gap-2">
          <Button
            onClick={() => handleCommand('exploit')}
            variant="secondary"
            size="sm"
            className="flex-1"
            disabled={isVictory}
          >
            Load Exploit
          </Button>
          <Button
            onClick={() => handleCommand('run')}
            variant="primary"
            size="sm"
            className="flex-1"
            disabled={isVictory || program.length === 0}
          >
            Run Program
          </Button>
        </div>
      </div>

      <div className="lg:col-span-2 flex flex-col gap-4">
        <Terminal
          lines={lines}
          onCommand={handleCommand}
          disabled={isVictory}
          className="flex-1 min-h-[300px]"
        />

        {/* Leaked address display */}
        {leakedAddress && (
          <Card variant="leak">
            <div className="text-center">
              <div className="text-sm text-text-dim">Leaked Address</div>
              <div className="text-xl font-mono text-accent-leak">
                {formatAddress(leakedAddress)}
              </div>
              <div className="text-sm text-text-secondary mt-1">
                Base (aligned): {formatAddress(leakedAddress & ~0x1fffffn)}
              </div>
            </div>
          </Card>
        )}

        <Card title="Submit Answer" variant={isVictory ? 'user' : 'default'}>
          {isVictory ? (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="text-center py-4"
            >
              <div className="text-3xl text-accent-success mb-2">
                CONGRATULATIONS!
              </div>
              <div className="text-text-secondary">
                You've completed all 6 levels and mastered KASLR bypass techniques.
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

// Helper function
function formatInstruction(inst: BpfInstruction): string {
  const aluOp = inst.aluOp ? ` (${inst.aluOp})` : '';
  if (inst.opcode.includes('IMM')) {
    return `${inst.opcode}${aluOp} R${inst.dst}, ${inst.imm}`;
  }
  if (inst.opcode === 'BPF_EXIT') {
    return inst.opcode;
  }
  return `${inst.opcode}${aluOp} R${inst.dst}, R${inst.src}, ${inst.off}`;
}
