import type { TimingResult } from '../types';
import type { KernelSimulator } from './kernel';

export interface TimingScanConfig {
  samples: number;
  noise: number;
  threshold: number;
}

const DEFAULT_TIMING_CONFIG: TimingScanConfig = {
  samples: 10,
  noise: 0.15, // 15% noise
  threshold: 100, // cycles threshold for cached/uncached
};

export class TimingSimulator {
  private kernel: KernelSimulator;
  private config: TimingScanConfig;

  constructor(kernel: KernelSimulator, config: Partial<TimingScanConfig> = {}) {
    this.kernel = kernel;
    this.config = { ...DEFAULT_TIMING_CONFIG, ...config };
  }

  // Simulate a single prefetch timing
  private simulateSinglePrefetch(addr: bigint): number {
    const isKernel = this.kernel.isKernelAddress(addr);

    // Base timing
    let baseTiming: number;
    if (isKernel) {
      // Kernel page: 40-60 cycles
      baseTiming = 50;
    } else if (addr >= 0xffffffff80000000n && addr < 0xffffffffc0000000n) {
      // Potential kernel range but unmapped: 180-280 cycles
      baseTiming = 230;
    } else {
      // Completely out of range
      baseTiming = 280;
    }

    // Add noise
    const noiseRange = baseTiming * this.config.noise;
    const noise = (Math.random() - 0.5) * 2 * noiseRange;

    return Math.max(10, Math.round(baseTiming + noise));
  }

  // Perform prefetch timing with multiple samples
  prefetch(addr: bigint): TimingResult {
    let total = 0;

    for (let i = 0; i < this.config.samples; i++) {
      total += this.simulateSinglePrefetch(addr);
    }

    const avgCycles = Math.round(total / this.config.samples);
    const isCached = avgCycles < this.config.threshold;

    return {
      address: addr,
      cycles: avgCycles,
      isCached,
    };
  }

  // Scan a range of addresses
  scanRange(start: bigint, step: bigint, count: number): TimingResult[] {
    const results: TimingResult[] = [];

    for (let i = 0; i < count; i++) {
      const addr = start + step * BigInt(i);
      results.push(this.prefetch(addr));
    }

    return results;
  }

  // Find the kernel base by scanning
  findKernelBase(
    startAddr: bigint = 0xffffffff80000000n,
    endAddr: bigint = 0xffffffffc0000000n,
    step: bigint = 0x200000n
  ): { base: bigint | null; results: TimingResult[] } {
    const results: TimingResult[] = [];
    let currentAddr = startAddr;
    let kernelBase: bigint | null = null;
    let foundTransition = false;

    while (currentAddr < endAddr) {
      const result = this.prefetch(currentAddr);
      results.push(result);

      // Look for transition from slow to fast
      if (!foundTransition && result.isCached) {
        kernelBase = currentAddr;
        foundTransition = true;
      }

      currentAddr += step;
    }

    return { base: kernelBase, results };
  }

  // Get timing statistics
  getStatistics(results: TimingResult[]): {
    mean: number;
    stdDev: number;
    min: number;
    max: number;
    cachedCount: number;
    uncachedCount: number;
  } {
    if (results.length === 0) {
      return { mean: 0, stdDev: 0, min: 0, max: 0, cachedCount: 0, uncachedCount: 0 };
    }

    const cycles = results.map((r) => r.cycles);
    const mean = cycles.reduce((a, b) => a + b, 0) / cycles.length;
    const variance = cycles.reduce((sum, c) => sum + Math.pow(c - mean, 2), 0) / cycles.length;
    const stdDev = Math.sqrt(variance);

    return {
      mean: Math.round(mean),
      stdDev: Math.round(stdDev),
      min: Math.min(...cycles),
      max: Math.max(...cycles),
      cachedCount: results.filter((r) => r.isCached).length,
      uncachedCount: results.filter((r) => !r.isCached).length,
    };
  }
}
