import type { BpfInstruction, BpfOpcode, BpfAluOp, VerifierState } from '../types';
import type { KernelSimulator } from './kernel';

// Register bounds tracking
interface RegisterBounds {
  min: bigint;
  max: bigint;
  known: boolean;
  is32bit: boolean;
}

const INITIAL_BOUNDS: RegisterBounds = {
  min: 0n,
  max: 0xffffffffffffffffn,
  known: false,
  is32bit: false,
};

export const AVAILABLE_OPCODES: BpfOpcode[] = [
  'BPF_MOV64_IMM',
  'BPF_MOV64_REG',
  'BPF_ALU64_IMM',
  'BPF_ALU64_REG',
  'BPF_ALU32_IMM',
  'BPF_ALU32_REG',
  'BPF_JMP_IMM',
  'BPF_LDX_MEM',
  'BPF_STX_MEM',
  'BPF_EXIT',
];

export const AVAILABLE_ALU_OPS: BpfAluOp[] = [
  'ADD',
  'SUB',
  'MUL',
  'AND',
  'OR',
  'XOR',
  'LSH',
  'RSH',
  'NEG',
];

export class EbpfVerifier {
  private registers: RegisterBounds[];
  private errors: string[];
  private warnings: string[];
  private hasVulnerableBug: boolean;

  constructor() {
    this.registers = Array(11)
      .fill(null)
      .map(() => ({ ...INITIAL_BOUNDS }));
    this.errors = [];
    this.warnings = [];
    this.hasVulnerableBug = true; // ALU32 bug enabled
  }

  reset(): void {
    this.registers = Array(11)
      .fill(null)
      .map(() => ({ ...INITIAL_BOUNDS }));
    this.errors = [];
    this.warnings = [];
  }

  // Verify a single instruction
  private verifyInstruction(inst: BpfInstruction, index: number): boolean {
    // Basic validation
    if (inst.dst < 0 || inst.dst > 10) {
      this.errors.push(`Instruction ${index}: Invalid dst register R${inst.dst}`);
      return false;
    }

    if (inst.src < 0 || inst.src > 10) {
      if (
        inst.opcode !== 'BPF_MOV64_IMM' &&
        inst.opcode !== 'BPF_ALU64_IMM' &&
        inst.opcode !== 'BPF_ALU32_IMM' &&
        inst.opcode !== 'BPF_JMP_IMM' &&
        inst.opcode !== 'BPF_EXIT'
      ) {
        this.errors.push(`Instruction ${index}: Invalid src register R${inst.src}`);
        return false;
      }
    }

    switch (inst.opcode) {
      case 'BPF_MOV64_IMM':
        this.registers[inst.dst] = {
          min: BigInt(inst.imm),
          max: BigInt(inst.imm),
          known: true,
          is32bit: false,
        };
        break;

      case 'BPF_MOV64_REG':
        this.registers[inst.dst] = { ...this.registers[inst.src] };
        break;

      case 'BPF_ALU64_IMM':
      case 'BPF_ALU64_REG':
        return this.verifyAlu64(inst);

      case 'BPF_ALU32_IMM':
      case 'BPF_ALU32_REG':
        return this.verifyAlu32(inst);

      case 'BPF_JMP_IMM':
        // Simplified: just allow jumps for now
        break;

      case 'BPF_LDX_MEM':
        return this.verifyMemAccess(inst, index);

      case 'BPF_STX_MEM':
        return this.verifyMemAccess(inst, index);

      case 'BPF_EXIT':
        // Check R0 is set
        if (!this.registers[0].known) {
          this.warnings.push(`Instruction ${index}: R0 may be uninitialized at exit`);
        }
        break;

      default:
        this.errors.push(`Instruction ${index}: Unknown opcode ${inst.opcode}`);
        return false;
    }

    return true;
  }

  private verifyAlu64(inst: BpfInstruction): boolean {
    const dst = this.registers[inst.dst];
    const srcVal =
      inst.opcode === 'BPF_ALU64_IMM' ? BigInt(inst.imm) : this.registers[inst.src].max;

    switch (inst.aluOp) {
      case 'ADD':
        dst.max = dst.max + srcVal;
        dst.min = dst.min + (inst.opcode === 'BPF_ALU64_IMM' ? srcVal : this.registers[inst.src].min);
        break;

      case 'SUB':
        dst.max = dst.max - (inst.opcode === 'BPF_ALU64_IMM' ? srcVal : this.registers[inst.src].min);
        dst.min = dst.min - srcVal;
        if (dst.min < 0n) dst.min = 0n;
        break;

      case 'LSH': {
        const shift = inst.opcode === 'BPF_ALU64_IMM' ? inst.imm : 63;
        dst.max = dst.max << BigInt(shift);
        dst.min = dst.min << BigInt(shift);
        // Keep in 64-bit range
        dst.max = dst.max & 0xffffffffffffffffn;
        dst.min = dst.min & 0xffffffffffffffffn;
        break;
      }

      case 'RSH': {
        const rshift = inst.opcode === 'BPF_ALU64_IMM' ? inst.imm : 0;
        dst.max = dst.max >> BigInt(rshift);
        dst.min = dst.min >> BigInt(rshift);
        break;
      }

      case 'AND':
        dst.max = dst.max & srcVal;
        break;

      case 'OR':
        dst.max = dst.max | srcVal;
        break;

      case 'MUL':
        dst.max = dst.max * srcVal;
        dst.max = dst.max & 0xffffffffffffffffn;
        break;
    }

    dst.is32bit = false;
    return true;
  }

  private verifyAlu32(inst: BpfInstruction): boolean {
    const dst = this.registers[inst.dst];
    const srcVal =
      inst.opcode === 'BPF_ALU32_IMM' ? BigInt(inst.imm) : this.registers[inst.src].max;

    // THE BUG: When doing 32-bit operations, verifier should truncate tracking
    // but the bug causes it to incorrectly maintain/lose bounds

    switch (inst.aluOp) {
      case 'ADD':
        // Bug: verifier truncates to 32-bit but may not properly track
        if (this.hasVulnerableBug) {
          // Verifier thinks result is 32-bit bounded, but it's actually not tracked correctly
          dst.max = (dst.max + srcVal) & 0xffffffffn;
          dst.min = 0n;
          dst.is32bit = true; // Verifier marks as 32-bit
        } else {
          dst.max = (dst.max + srcVal) & 0xffffffffn;
          dst.min = (dst.min + srcVal) & 0xffffffffn;
        }
        break;

      case 'LSH':
        // Bug: 32-bit left shift, but verifier loses track when combined with 64-bit
        if (this.hasVulnerableBug && inst.imm === 0) {
          // This is the key: ALU32 with shift 0 makes verifier "forget" upper 32 bits
          dst.is32bit = true;
          // Verifier thinks value is small, but upper bits could be anything
        }
        dst.max = (dst.max << BigInt(inst.imm)) & 0xffffffffn;
        break;

      case 'AND':
        dst.max = dst.max & srcVal & 0xffffffffn;
        dst.is32bit = true;
        break;

      default:
        // Other 32-bit ops
        dst.is32bit = true;
    }

    return true;
  }

  private verifyMemAccess(inst: BpfInstruction, index: number): boolean {
    // Check if memory access is within bounds
    // For LDX: R[dst] = *(R[src] + off)
    // For STX: *(R[dst] + off) = R[src]

    const baseReg = inst.opcode === 'BPF_LDX_MEM' ? inst.src : inst.dst;
    const bounds = this.registers[baseReg];

    // Check if this could be an OOB access
    const accessAddr = bounds.max + BigInt(inst.off);

    // If verifier thinks bounds are small but they're actually large (due to bug)
    // this is where the exploit succeeds
    if (bounds.is32bit && this.hasVulnerableBug) {
      // Verifier thinks this is safe because bounds look small
      // But in reality, after 64-bit shift, value could be huge
      this.warnings.push(
        `Instruction ${index}: Memory access at R${baseReg}+${inst.off} (verifier bounds: 0-0x${bounds.max.toString(16)})`
      );

      // Check if actual value after potential 64-bit shift would be OOB
      // This is detected at runtime, not by verifier
      return true; // Verifier allows it!
    }

    // Normal bounds check
    if (!bounds.known) {
      this.errors.push(
        `Instruction ${index}: Memory access with unknown pointer R${baseReg}`
      );
      return false;
    }

    // Check against allowed memory regions (simplified)
    const maxAllowedAddr = 0x10000n; // Stack/map limit
    if (accessAddr > maxAllowedAddr) {
      this.errors.push(
        `Instruction ${index}: Out of bounds memory access at 0x${accessAddr.toString(16)}`
      );
      return false;
    }

    return true;
  }

  // Verify entire program
  verify(program: BpfInstruction[]): VerifierState {
    this.reset();

    // R1 = context pointer (for maps, etc.)
    this.registers[1] = {
      min: 0x100n,
      max: 0x200n,
      known: true,
      is32bit: false,
    };

    // R10 = frame pointer
    this.registers[10] = {
      min: 0n,
      max: 0n,
      known: true,
      is32bit: false,
    };

    let valid = true;

    for (let i = 0; i < program.length; i++) {
      if (!this.verifyInstruction(program[i], i)) {
        valid = false;
      }
    }

    // Check for EXIT
    const hasExit = program.some((inst) => inst.opcode === 'BPF_EXIT');
    if (!hasExit) {
      this.errors.push('Program does not contain BPF_EXIT');
      valid = false;
    }

    // Check instruction count
    if (program.length > 4096) {
      this.errors.push('Program exceeds maximum instruction count (4096)');
      valid = false;
    }

    return {
      valid: valid || this.errors.length === 0, // Bug: might pass even with warnings
      errors: this.errors,
      warnings: this.warnings,
      registerBounds: new Map(
        this.registers.map((r, i) => [i, { min: r.min, max: r.max }])
      ),
    };
  }

  // Get register state for display
  getRegisterState(): RegisterBounds[] {
    return this.registers.map((r) => ({ ...r }));
  }
}

// eBPF Executor (simulates running the program)
export class EbpfExecutor {
  private kernel: KernelSimulator;
  private registers: bigint[];
  private memory: Map<bigint, bigint>;

  constructor(kernel: KernelSimulator) {
    this.kernel = kernel;
    this.registers = Array(11).fill(0n);
    this.memory = new Map();
  }

  reset(): void {
    this.registers = Array(11).fill(0n);
    this.memory = new Map();

    // Set up initial state
    this.registers[1] = 0x100n; // Context pointer
    this.registers[10] = 0x1000n; // Frame pointer

    // Set up some memory including kernel pointer
    const kernelBase = this.kernel.getBase();
    this.memory.set(0x100n, kernelBase); // Leak target!
  }

  execute(program: BpfInstruction[]): {
    result: bigint;
    leaked: bigint | null;
    trace: string[];
  } {
    this.reset();
    const trace: string[] = [];
    let leaked: bigint | null = null;

    for (let i = 0; i < program.length; i++) {
      const inst = program[i];
      trace.push(`${i}: ${this.formatInstruction(inst)}`);

      switch (inst.opcode) {
        case 'BPF_MOV64_IMM':
          this.registers[inst.dst] = BigInt(inst.imm);
          trace.push(`    R${inst.dst} = 0x${this.registers[inst.dst].toString(16)}`);
          break;

        case 'BPF_MOV64_REG':
          this.registers[inst.dst] = this.registers[inst.src];
          trace.push(`    R${inst.dst} = 0x${this.registers[inst.dst].toString(16)}`);
          break;

        case 'BPF_ALU64_IMM':
        case 'BPF_ALU64_REG':
          this.executeAlu64(inst);
          trace.push(`    R${inst.dst} = 0x${this.registers[inst.dst].toString(16)}`);
          break;

        case 'BPF_ALU32_IMM':
        case 'BPF_ALU32_REG':
          this.executeAlu32(inst);
          trace.push(`    R${inst.dst} = 0x${this.registers[inst.dst].toString(16)}`);
          break;

        case 'BPF_LDX_MEM': {
          const addr = this.registers[inst.src] + BigInt(inst.off);
          const value = this.memory.get(addr) ?? 0n;
          this.registers[inst.dst] = value;
          trace.push(
            `    R${inst.dst} = *(R${inst.src}+${inst.off}) = mem[0x${addr.toString(16)}] = 0x${value.toString(16)}`
          );

          // Check if we leaked kernel address
          if (value >= 0xffffffff80000000n && value < 0xffffffffffffffffn) {
            leaked = value;
            trace.push(`    [!] KERNEL ADDRESS LEAKED: 0x${value.toString(16)}`);
          }
          break;
        }

        case 'BPF_EXIT':
          trace.push(`    Exit with R0 = 0x${this.registers[0].toString(16)}`);
          return { result: this.registers[0], leaked, trace };
      }
    }

    return { result: this.registers[0], leaked, trace };
  }

  private executeAlu64(inst: BpfInstruction): void {
    const srcVal =
      inst.opcode === 'BPF_ALU64_IMM'
        ? BigInt(inst.imm)
        : this.registers[inst.src];

    switch (inst.aluOp) {
      case 'ADD':
        this.registers[inst.dst] =
          (this.registers[inst.dst] + srcVal) & 0xffffffffffffffffn;
        break;
      case 'SUB':
        this.registers[inst.dst] =
          (this.registers[inst.dst] - srcVal) & 0xffffffffffffffffn;
        break;
      case 'LSH':
        this.registers[inst.dst] =
          (this.registers[inst.dst] << srcVal) & 0xffffffffffffffffn;
        break;
      case 'RSH':
        this.registers[inst.dst] = this.registers[inst.dst] >> srcVal;
        break;
      case 'AND':
        this.registers[inst.dst] = this.registers[inst.dst] & srcVal;
        break;
      case 'OR':
        this.registers[inst.dst] = this.registers[inst.dst] | srcVal;
        break;
      case 'MUL':
        this.registers[inst.dst] =
          (this.registers[inst.dst] * srcVal) & 0xffffffffffffffffn;
        break;
    }
  }

  private executeAlu32(inst: BpfInstruction): void {
    const srcVal =
      inst.opcode === 'BPF_ALU32_IMM'
        ? BigInt(inst.imm)
        : this.registers[inst.src] & 0xffffffffn;

    const dst32 = this.registers[inst.dst] & 0xffffffffn;
    let result: bigint;

    switch (inst.aluOp) {
      case 'ADD':
        result = (dst32 + srcVal) & 0xffffffffn;
        break;
      case 'SUB':
        result = (dst32 - srcVal) & 0xffffffffn;
        break;
      case 'LSH':
        result = (dst32 << srcVal) & 0xffffffffn;
        break;
      case 'RSH':
        result = dst32 >> srcVal;
        break;
      case 'AND':
        result = dst32 & srcVal;
        break;
      default:
        result = dst32;
    }

    // Zero-extend to 64-bit (this is the bug!)
    // The upper 32 bits should be zeroed, but in the buggy scenario
    // the verifier doesn't track this correctly
    this.registers[inst.dst] = result;
  }

  private formatInstruction(inst: BpfInstruction): string {
    const aluOp = inst.aluOp ? ` (${inst.aluOp})` : '';
    if (inst.opcode.includes('IMM')) {
      return `${inst.opcode}${aluOp} R${inst.dst}, ${inst.imm}`;
    }
    return `${inst.opcode}${aluOp} R${inst.dst}, R${inst.src}, ${inst.off}`;
  }

  getRegisters(): bigint[] {
    return [...this.registers];
  }
}
