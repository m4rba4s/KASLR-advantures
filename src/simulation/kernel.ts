import type { KernelConfig, KernelSymbol, MemoryRegion } from '../types';
import { LINUX_KERNEL_SYMBOLS } from '../data/symbols';

const DEFAULT_KERNEL_CONFIG: KernelConfig = {
  kaslrBits: 9, // 512 possible slots
  textBase: 0xffffffff81000000n,
  moduleBase: 0xffffffffa0000000n,
  physmapBase: 0xffff880000000000n,
};

export class KernelSimulator {
  private config: KernelConfig;
  private kaslrOffset: bigint;
  private symbols: KernelSymbol[];
  private _kernelSize: bigint = 0x2000000n; // ~32MB kernel image

  constructor(config: Partial<KernelConfig> = {}) {
    this.config = { ...DEFAULT_KERNEL_CONFIG, ...config };
    this.symbols = [...LINUX_KERNEL_SYMBOLS];
    this.kaslrOffset = 0n;
    this.randomize();
  }

  randomize(): void {
    // KASLR: random offset, 2MB aligned (huge page size)
    const slots = 2 ** this.config.kaslrBits;
    const slot = Math.floor(Math.random() * slots);
    this.kaslrOffset = BigInt(slot) * 0x200000n;
  }

  getBase(): bigint {
    return this.config.textBase + this.kaslrOffset;
  }

  getKaslrOffset(): bigint {
    return this.kaslrOffset;
  }

  getSymbols(): KernelSymbol[] {
    return this.symbols;
  }

  getSymbolAddress(name: string): bigint | null {
    const sym = this.symbols.find((s) => s.name === name);
    if (!sym) return null;
    return this.getBase() + sym.offset;
  }

  getSymbolByAddress(addr: bigint): KernelSymbol | null {
    const base = this.getBase();
    for (const sym of this.symbols) {
      if (base + sym.offset === addr) {
        return sym;
      }
    }
    return null;
  }

  // Check if an address is within kernel range
  isKernelAddress(addr: bigint): boolean {
    const base = this.getBase();
    const end = base + this._kernelSize;
    return addr >= base && addr < end;
  }

  // Simulate prefetch timing (for timing attack level)
  simulatePrefetchTiming(addr: bigint): number {
    const base = this.getBase();
    const kernelEnd = base + this._kernelSize;

    if (addr >= base && addr < kernelEnd) {
      // Kernel page: fast (cached) - 40-60 cycles
      return 40 + Math.floor(Math.random() * 20);
    } else if (addr >= 0xffffffff80000000n && addr < 0xffffffffc0000000n) {
      // Potential kernel range but unmapped: slow
      return 180 + Math.floor(Math.random() * 100);
    } else {
      // Completely out of range
      return 250 + Math.floor(Math.random() * 50);
    }
  }

  // Simulate timing with some noise for realism
  simulatePrefetchTimingWithNoise(addr: bigint, samples: number = 10): number {
    let total = 0;
    for (let i = 0; i < samples; i++) {
      total += this.simulatePrefetchTiming(addr);
    }
    return Math.floor(total / samples);
  }

  // Get memory regions for visualization
  getMemoryRegions(): MemoryRegion[] {
    const base = this.getBase();
    return [
      {
        name: 'User Space',
        start: 0x0n,
        end: 0x00007fffffffffffn,
        permissions: 'rwx',
        color: 'user',
      },
      {
        name: 'Physical Map',
        start: this.config.physmapBase,
        end: this.config.physmapBase + 0x40000000000n,
        permissions: 'rw-',
        color: 'physmap',
      },
      {
        name: 'Kernel Text',
        start: base,
        end: base + this._kernelSize,
        permissions: 'r-x',
        color: 'kernel',
      },
      {
        name: 'Kernel Modules',
        start: this.config.moduleBase + this.kaslrOffset,
        end: this.config.moduleBase + this.kaslrOffset + 0x10000000n,
        permissions: 'rwx',
        color: 'module',
      },
    ];
  }

  // Validate if a guessed base is correct
  validateBase(guess: bigint): boolean {
    return guess === this.getBase();
  }

  // Get hint based on guess proximity
  getHint(guess: bigint): string {
    const base = this.getBase();
    const diff = guess > base ? guess - base : base - guess;

    if (diff === 0n) {
      return 'EXACT MATCH!';
    } else if (diff < 0x200000n) {
      return 'Very close! Within one KASLR slot.';
    } else if (diff < 0x1000000n) {
      return 'Close! Within a few slots.';
    } else if (diff < 0x10000000n) {
      return 'In the right region.';
    } else {
      return 'Far from the target.';
    }
  }
}

// Singleton instance for the game session
let kernelInstance: KernelSimulator | null = null;

export const getKernel = (): KernelSimulator => {
  if (!kernelInstance) {
    kernelInstance = new KernelSimulator();
  }
  return kernelInstance;
};

export const resetKernel = (): KernelSimulator => {
  kernelInstance = new KernelSimulator();
  return kernelInstance;
};
