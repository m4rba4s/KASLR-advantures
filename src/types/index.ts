// Kernel simulation types

export interface KernelConfig {
  kaslrBits: number;
  textBase: bigint;
  moduleBase: bigint;
  physmapBase: bigint;
}

export interface KernelSymbol {
  name: string;
  offset: bigint;
  type: 'T' | 'D' | 'B' | 'R' | 'A' | 't' | 'd' | 'b' | 'r';
}

export interface TimingResult {
  address: bigint;
  cycles: number;
  isCached: boolean;
}

export interface CacheLine {
  index: number;
  accessed: boolean;
  timing: number;
}

// eBPF types
export type BpfOpcode =
  | 'BPF_MOV64_IMM'
  | 'BPF_MOV64_REG'
  | 'BPF_ALU64_IMM'
  | 'BPF_ALU64_REG'
  | 'BPF_ALU32_IMM'
  | 'BPF_ALU32_REG'
  | 'BPF_JMP_IMM'
  | 'BPF_JMP_REG'
  | 'BPF_LDX_MEM'
  | 'BPF_STX_MEM'
  | 'BPF_EXIT';

export type BpfAluOp = 'ADD' | 'SUB' | 'MUL' | 'DIV' | 'MOD' | 'AND' | 'OR' | 'XOR' | 'LSH' | 'RSH' | 'NEG';

export interface BpfInstruction {
  opcode: BpfOpcode;
  dst: number;
  src: number;
  off: number;
  imm: number;
  aluOp?: BpfAluOp;
}

export interface VerifierState {
  valid: boolean;
  errors: string[];
  warnings: string[];
  registerBounds: Map<number, { min: bigint; max: bigint }>;
}

// Level types
export type LevelId = 1 | 2 | 3 | 4 | 5 | 6;

export interface LevelConfig {
  id: LevelId;
  name: string;
  subtitle: string;
  story: string;
  objective: string;
  theory: string;
  cveReference?: string;
  hints: string[];
  tools: string[];
}

export interface LevelState {
  currentLevel: LevelId;
  completed: Set<LevelId>;
  hintsUsed: Map<LevelId, number>;
  times: Map<LevelId, number>;
  startTime: number | null;
}

// Game state types
export interface GameState {
  level: LevelState;
  kernelBase: bigint | null;
  guessedBase: bigint | null;
  isVictory: boolean;
  terminalHistory: TerminalLine[];
}

export interface TerminalLine {
  id: string;
  type: 'input' | 'output' | 'error' | 'success' | 'info';
  content: string;
  timestamp: number;
}

// Achievement types
export type AchievementId =
  | 'script_kiddie'
  | 'kernel_whisperer'
  | 'no_hints'
  | 'speed_demon'
  | 'ebpf_master'
  | 'timing_wizard'
  | 'leak_hunter'
  | 'full_chain';

export interface Achievement {
  id: AchievementId;
  name: string;
  description: string;
  icon: string;
  unlocked: boolean;
  unlockedAt?: number;
}

// UI types
export interface FileSystemEntry {
  name: string;
  type: 'file' | 'directory';
  content?: string;
  children?: FileSystemEntry[];
}

export interface MemoryRegion {
  name: string;
  start: bigint;
  end: bigint;
  permissions: string;
  color: 'kernel' | 'user' | 'module' | 'physmap';
}
