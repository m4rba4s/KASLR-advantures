import type { CacheLine } from '../types';
import type { KernelSimulator } from './kernel';

export interface SpectreSimConfig {
  cacheLines: number;
  trainingRounds: number;
  hitCycles: number;
  missCycles: number;
  successRate: number;
}

const DEFAULT_SPECTRE_CONFIG: SpectreSimConfig = {
  cacheLines: 256, // One per byte value
  trainingRounds: 5,
  hitCycles: 30,
  missCycles: 200,
  successRate: 0.85, // 85% success rate for leak
};

export class CacheSimulator {
  private kernel: KernelSimulator;
  private config: SpectreSimConfig;
  private cache: CacheLine[];
  private branchTrained: boolean;

  constructor(kernel: KernelSimulator, config: Partial<SpectreSimConfig> = {}) {
    this.kernel = kernel;
    this.config = { ...DEFAULT_SPECTRE_CONFIG, ...config };
    this.cache = this.initializeCache();
    this.branchTrained = false;
  }

  private initializeCache(): CacheLine[] {
    return Array.from({ length: this.config.cacheLines }, (_, i) => ({
      index: i,
      accessed: false,
      timing: this.config.missCycles,
    }));
  }

  // Reset cache to cold state
  flushCache(): void {
    this.cache = this.initializeCache();
  }

  // Train the branch predictor
  trainBranch(rounds: number = this.config.trainingRounds): void {
    // Simulated branch training
    this.branchTrained = rounds >= this.config.trainingRounds;
  }

  // Attempt speculative read of kernel byte
  speculativeRead(targetAddr: bigint): { success: boolean; leakedByte: number | null } {
    if (!this.branchTrained) {
      return { success: false, leakedByte: null };
    }

    // Get the actual byte from kernel address (simulated)
    const base = this.kernel.getBase();
    const offset = targetAddr - base;

    // Extract a byte from the address itself (for simulation)
    // In reality, this would be actual kernel memory content
    let secretByte: number;

    if (offset >= 0n && offset < 8n) {
      // Leak bytes from the kernel base address itself
      secretByte = Number((base >> (offset * 8n)) & 0xffn);
    } else {
      // Simulate some other kernel data
      secretByte = Number(offset % 256n);
    }

    // Check if speculation succeeds (random based on success rate)
    const success = Math.random() < this.config.successRate;

    if (success) {
      // Mark the cache line corresponding to the secret byte
      this.cache[secretByte].accessed = true;
      this.cache[secretByte].timing = this.config.hitCycles + Math.floor(Math.random() * 20);

      return { success: true, leakedByte: secretByte };
    }

    return { success: false, leakedByte: null };
  }

  // Probe cache to find accessed line
  probeCache(): { leakedByte: number | null; timings: number[] } {
    const timings: number[] = [];
    let leakedByte: number | null = null;
    let fastestTiming = Infinity;

    for (let i = 0; i < this.config.cacheLines; i++) {
      const line = this.cache[i];
      const timing = line.accessed
        ? this.config.hitCycles + Math.floor(Math.random() * 20)
        : this.config.missCycles + Math.floor(Math.random() * 50);

      timings.push(timing);

      if (timing < fastestTiming) {
        fastestTiming = timing;
        if (timing < (this.config.hitCycles + this.config.missCycles) / 2) {
          leakedByte = i;
        }
      }
    }

    return { leakedByte, timings };
  }

  // Complete Spectre attack cycle
  spectreAttack(targetAddr: bigint): {
    success: boolean;
    leakedByte: number | null;
    cacheState: CacheLine[];
  } {
    // 1. Flush cache
    this.flushCache();

    // 2. Train branch (should have been done before)
    if (!this.branchTrained) {
      this.trainBranch();
    }

    // 3. Speculative read
    const specResult = this.speculativeRead(targetAddr);

    // 4. Probe cache
    const probeResult = this.probeCache();

    return {
      success: specResult.success,
      leakedByte: probeResult.leakedByte,
      cacheState: [...this.cache],
    };
  }

  // Leak multiple bytes to reconstruct address
  leakAddress(
    startAddr: bigint,
    byteCount: number = 8
  ): { address: bigint; bytes: number[]; success: boolean } {
    const bytes: number[] = [];
    let allSuccess = true;

    for (let i = 0; i < byteCount; i++) {
      const result = this.spectreAttack(startAddr + BigInt(i));
      if (result.success && result.leakedByte !== null) {
        bytes.push(result.leakedByte);
      } else {
        bytes.push(0);
        allSuccess = false;
      }
      // Reset for next byte
      this.flushCache();
    }

    // Reconstruct address from bytes (little-endian)
    let address = 0n;
    for (let i = 0; i < bytes.length; i++) {
      address |= BigInt(bytes[i]) << BigInt(i * 8);
    }

    return { address, bytes, success: allSuccess };
  }

  // Get current cache state for visualization
  getCacheState(): CacheLine[] {
    return [...this.cache];
  }

  // Get whether branch is trained
  isBranchTrained(): boolean {
    return this.branchTrained;
  }

  // Reset state
  reset(): void {
    this.flushCache();
    this.branchTrained = false;
  }
}
