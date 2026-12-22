# Kernel Hunter — KASLR Bypass Training Simulator

Live demo: **[https://low-level-labs.org/labs/kaslr/](https://low-level-labs.org/labs/kaslr/)** • Part of **[Low-Level Labs](https://low-level-labs.org)**

Interactive client-side simulator for learning Linux kernel KASLR concepts and mitigations through 6 hands-on levels.

![TypeScript](https://img.shields.io/badge/TypeScript-5.9-blue)
![React](https://img.shields.io/badge/React-19-61dafb)
![Vite](https://img.shields.io/badge/Vite-7-646cff)
![License](https://img.shields.io/badge/License-Educational-green)

## Overview

Kernel Hunter is a client-side security education simulator that teaches KASLR (Kernel Address Space Layout Randomization) bypass techniques through 6 progressive levels:

| Level | Name | Technique | CVE Reference |
|-------|------|-----------|---------------|
| 1 | Loose Lips | /proc/kallsyms leak | `kptr_restrict=0` |
| 2 | Chatty Kernel | dmesg pointer leak | `dmesg_restrict=0` / kernel log exposure |
| 3 | Timing is Everything | Prefetch side-channel | Microarchitectural timing |
| 4 | Debug Me | debugfs infoleak | Misconfiguration |
| 5 | Spectre's Ghost | Cache timing attack | CVE-2017-5753 |
| 6 | eBPF Escape | Verifier bypass | CVE-2020-8835 |

## Quick Start

```bash
# One-command local start
npm install && npm run dev

# Production build
npm run build
```

### Docker

```bash
# Build image
docker build -t kernel-hunter:latest .

# Run container
docker run -d -p 3000:80 kernel-hunter:latest

# Open http://localhost:3000
```

## Project Structure

```
src/
├── components/
│   ├── common/          # Reusable UI components
│   │   ├── Terminal.tsx     # Interactive terminal emulator
│   │   ├── AddressInput.tsx # Hex address input with validation
│   │   ├── HexViewer.tsx    # Memory hex dump viewer
│   │   ├── Button.tsx       # Styled button component
│   │   └── Card.tsx         # Container card component
│   ├── layout/          # Layout components
│   │   ├── GameHeader.tsx   # Top navigation bar
│   │   ├── MissionBriefing.tsx # Level info panel
│   │   ├── StatusBar.tsx    # Bottom status bar
│   │   └── ToolPanel.tsx    # Tool selection panel
│   ├── levels/          # Level-specific components
│   │   ├── Level1Kallsyms.tsx
│   │   ├── Level2Dmesg.tsx
│   │   ├── Level3Timing.tsx
│   │   ├── Level4Debugfs.tsx
│   │   ├── Level5Spectre.tsx
│   │   └── Level6Ebpf.tsx
│   └── visualizers/     # Data visualization
│       ├── MemoryMap.tsx    # Kernel memory layout
│       ├── TimingGraph.tsx  # Prefetch timing chart
│       ├── CacheVisualizer.tsx # Cache state display
│       └── RegisterDisplay.tsx # eBPF registers
├── simulation/          # Core simulation logic
│   ├── kernel.ts        # KASLR kernel simulator
│   ├── procfs.ts        # /proc filesystem
│   ├── debugfs.ts       # /sys/kernel/debug
│   ├── timing.ts        # Prefetch timing simulator
│   ├── cache.ts         # Spectre cache simulator
│   └── ebpf.ts          # eBPF verifier/executor
├── hooks/               # React hooks
│   ├── useKernel.ts     # Kernel state management
│   ├── useLevel.ts      # Level progression
│   ├── useTimer.ts      # Game timer
│   └── useProgress.ts   # Achievements tracking
├── utils/               # Utility functions
│   ├── address.ts       # Address parsing/formatting
│   ├── format.ts        # Text formatting
│   └── sanitize.ts      # Input sanitization
├── data/                # Static data
│   ├── levels.ts        # Level configurations
│   ├── symbols.ts       # Kernel symbols
│   └── cves.ts          # CVE references
├── types/               # TypeScript types
│   └── index.ts
├── App.tsx              # Main application
└── main.tsx             # Entry point
```

## Code Snippets

### Kernel Simulator

```typescript
// src/simulation/kernel.ts

import type { KernelConfig, KernelSymbol } from '../types';

const DEFAULT_KERNEL_CONFIG: KernelConfig = {
  kaslrBits: 9,                    // 512 possible KASLR slots
  textBase: 0xffffffff81000000n,   // Default kernel text base
  moduleBase: 0xffffffffa0000000n, // Module area base
  physmapBase: 0xffff880000000000n // Physical memory map
};

export class KernelSimulator {
  private kaslrOffset: bigint;
  private symbols: KernelSymbol[];

  constructor(config: Partial<KernelConfig> = {}) {
    this.config = { ...DEFAULT_KERNEL_CONFIG, ...config };
    this.randomize();
  }

  // Generate random KASLR offset (2MB aligned)
  randomize(): void {
    const slots = 2 ** this.config.kaslrBits; // 512 slots
    const slot = Math.floor(Math.random() * slots);
    this.kaslrOffset = BigInt(slot) * 0x200000n; // 2MB alignment
  }

  // Get actual kernel base address
  getBase(): bigint {
    return this.config.textBase + this.kaslrOffset;
  }

  // Resolve symbol to address
  getSymbolAddress(name: string): bigint | null {
    const sym = this.symbols.find(s => s.name === name);
    return sym ? this.getBase() + sym.offset : null;
  }

  // Simulate prefetch timing side-channel
  simulatePrefetchTiming(addr: bigint): number {
    const base = this.getBase();
    const kernelEnd = base + 0x2000000n;

    if (addr >= base && addr < kernelEnd) {
      // Kernel page: fast (40-60 cycles)
      return 40 + Math.floor(Math.random() * 20);
    }
    // Unmapped: slow (180-280 cycles)
    return 180 + Math.floor(Math.random() * 100);
  }

  // Validate user's guess
  validateBase(guess: bigint): boolean {
    return guess === this.getBase();
  }
}
```

### eBPF Verifier Simulation

```typescript
// src/simulation/ebpf.ts

interface RegisterBounds {
  min: bigint;
  max: bigint;
  known: boolean;
  is32bit: boolean;
}

export class EbpfVerifier {
  private registers: RegisterBounds[];
  private hasVulnerableBug = true; // ALU32 bounds tracking bug

  // Verify ALU32 operation (contains intentional bug)
  private verifyAlu32(inst: BpfInstruction): boolean {
    const dst = this.registers[inst.dst];

    switch (inst.aluOp) {
      case 'ADD':
        if (this.hasVulnerableBug) {
          // BUG: Verifier truncates to 32-bit but loses upper bound tracking
          dst.max = (dst.max + BigInt(inst.imm)) & 0xffffffffn;
          dst.min = 0n;
          dst.is32bit = true; // Marked as 32-bit, but...
        }
        break;

      case 'LSH':
        if (this.hasVulnerableBug && inst.imm === 0) {
          // BUG: ALU32 with shift 0 makes verifier "forget" upper 32 bits
          dst.is32bit = true;
          // Later 64-bit shift will create huge value verifier doesn't track
        }
        break;
    }
    return true;
  }

  // Verify memory access
  private verifyMemAccess(inst: BpfInstruction, index: number): boolean {
    const bounds = this.registers[inst.src];

    // If verifier thinks bounds are small (due to bug) but they're actually large
    if (bounds.is32bit && this.hasVulnerableBug) {
      // Verifier allows it! But runtime value could be huge = OOB read
      return true;
    }

    // Normal bounds check would reject
    if (bounds.max > 0x10000n) {
      this.errors.push(`OOB access at instruction ${index}`);
      return false;
    }
    return true;
  }
}
```

### Spectre Cache Simulator

```typescript
// src/simulation/cache.ts

export class CacheSimulator {
  private cache: CacheLine[];        // 256 cache lines
  private branchTrained = false;

  // Train branch predictor (mispredict setup)
  trainBranch(rounds: number = 5): void {
    this.branchTrained = rounds >= 5;
  }

  // Speculative read of kernel byte
  speculativeRead(targetAddr: bigint): { success: boolean; leakedByte: number | null } {
    if (!this.branchTrained) {
      return { success: false, leakedByte: null };
    }

    // Extract secret byte from kernel address
    const base = this.kernel.getBase();
    const offset = targetAddr - base;
    const secretByte = Number((base >> (offset * 8n)) & 0xffn);

    // 85% success rate (realistic)
    if (Math.random() < 0.85) {
      // Secret byte touches corresponding cache line
      this.cache[secretByte].accessed = true;
      this.cache[secretByte].timing = 30; // Cache hit
      return { success: true, leakedByte: secretByte };
    }

    return { success: false, leakedByte: null };
  }

  // Probe cache for leaked data
  probeCache(): { leakedByte: number | null; timings: number[] } {
    const timings: number[] = [];
    let leakedByte: number | null = null;

    for (let i = 0; i < 256; i++) {
      const timing = this.cache[i].accessed ? 30 : 200;
      timings.push(timing);

      if (timing < 100) {
        leakedByte = i; // Fast access = cache hit = leaked byte
      }
    }

    return { leakedByte, timings };
  }

  // Full Spectre attack cycle
  spectreAttack(targetAddr: bigint) {
    this.flushCache();           // 1. Flush
    this.trainBranch();          // 2. Train
    this.speculativeRead(addr);  // 3. Speculate
    return this.probeCache();    // 4. Probe
  }
}
```

### Input Sanitization

```typescript
// src/utils/sanitize.ts

// Whitelist-based command sanitization
export const sanitizeCommand = (input: string): string => {
  if (typeof input !== 'string') return '';

  // Only allow safe characters
  return input
    .replace(/[^a-zA-Z0-9\s/.\-_|]/g, '')
    .trim();
};

// Hex address sanitization
export const sanitizeHex = (input: string): string => {
  return input
    .replace(/^0x/i, '')
    .replace(/[^0-9a-fA-F]/g, '')
    .toLowerCase();
};

// HTML escape for XSS prevention
export const escapeHtml = (input: string): string => {
  const entities: Record<string, string> = {
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;',
    '`': '&#96;',
  };
  return input.replace(/[&<>"'`]/g, char => entities[char]);
};

// BigInt validation with bounds check
export const validateBigIntInput = (input: string): bigint | null => {
  const cleaned = sanitizeHex(input);
  if (!cleaned) return null;

  try {
    const value = BigInt('0x' + cleaned);
    if (value < 0n || value > 0xffffffffffffffffn) {
      return null;
    }
    return value;
  } catch {
    return null;
  }
};

// Rate limiter for DoS protection
export class RateLimiter {
  private timestamps: number[] = [];

  constructor(
    private maxRequests: number = 10,
    private windowMs: number = 1000
  ) {}

  canProceed(): boolean {
    const now = Date.now();
    this.timestamps = this.timestamps.filter(t => now - t < this.windowMs);

    if (this.timestamps.length < this.maxRequests) {
      this.timestamps.push(now);
      return true;
    }
    return false;
  }
}
```

### Terminal Component

```tsx
// src/components/common/Terminal.tsx

import { sanitizeCommand, escapeHtml } from '../../utils/sanitize';

export const Terminal: React.FC<TerminalProps> = ({
  lines,
  onCommand,
  prompt = 'root@target:~#',
}) => {
  const [input, setInput] = useState('');
  const [history, setHistory] = useState<string[]>([]);

  const handleSubmit = useCallback((e: React.FormEvent) => {
    e.preventDefault();

    // Sanitize input before processing
    const sanitized = sanitizeCommand(input.trim());
    if (sanitized) {
      onCommand(sanitized);
      setHistory(prev => [...prev.slice(-50), sanitized]);
      setInput('');
    }
  }, [input, onCommand]);

  return (
    <div className="terminal">
      {/* Render lines with HTML escaping */}
      {lines.map(line => (
        <div key={line.id} className={`line-${line.type}`}>
          {line.type === 'input' && <span>{prompt}</span>}
          <span
            dangerouslySetInnerHTML={{
              __html: escapeHtml(line.content)
                .replace(/(0x[0-9a-fA-F]+)/g,
                  '<span class="highlight">$1</span>')
            }}
          />
        </div>
      ))}

      {/* Input form */}
      <form onSubmit={handleSubmit}>
        <span>{prompt}</span>
        <input
          value={input}
          onChange={e => setInput(e.target.value)}
          autoComplete="off"
        />
      </form>
    </div>
  );
};
```

### Address Utilities

```typescript
// src/utils/address.ts

// Parse hex string to BigInt
export const parseAddress = (input: string): bigint | null => {
  const cleaned = input.trim().toLowerCase().replace(/^0x/, '');

  if (!/^[0-9a-f]+$/.test(cleaned)) {
    return null;
  }

  try {
    return BigInt('0x' + cleaned);
  } catch {
    return null;
  }
};

// Format BigInt as hex address
export const formatAddress = (addr: bigint, pad = 16): string => {
  return '0x' + addr.toString(16).padStart(pad, '0');
};

// Check if address is in kernel range
export const isKernelAddressRange = (addr: bigint): boolean => {
  return addr >= 0xffffffff80000000n && addr < 0xffffffffffffffffn;
};

// Calculate kernel base from leaked pointer
export const calculateKernelBase = (
  leakedAddr: bigint,
  knownOffset: bigint
): bigint => {
  const potential = leakedAddr - knownOffset;
  // Align to 2MB boundary (KASLR slot size)
  return potential & ~0x1fffffn;
};

// Generate address range for scanning
export const generateAddressRange = (
  start: bigint,
  step: bigint,
  count: number
): bigint[] => {
  return Array.from(
    { length: count },
    (_, i) => start + step * BigInt(i)
  );
};
```

### Custom Hooks

```typescript
// src/hooks/useKernel.ts

export const useKernel = () => {
  const [state, setState] = useState(() => {
    const kernel = new KernelSimulator();
    return {
      kernel,
      procfs: new ProcFsSimulator(kernel),
      debugfs: new DebugFsSimulator(kernel),
      timing: new TimingSimulator(kernel),
      cache: new CacheSimulator(kernel),
    };
  });

  const reset = useCallback(() => {
    const kernel = new KernelSimulator();
    setState({
      kernel,
      procfs: new ProcFsSimulator(kernel),
      debugfs: new DebugFsSimulator(kernel),
      timing: new TimingSimulator(kernel),
      cache: new CacheSimulator(kernel),
    });
  }, []);

  const configureForLevel = useCallback((level: LevelId) => {
    switch (level) {
      case 1: // kallsyms exposed
        state.procfs.setKptrRestrict(0);
        break;
      case 2: // kallsyms hidden, dmesg leaks
        state.procfs.setKptrRestrict(1);
        break;
      case 3: // Everything hidden, timing attack
        state.procfs.setKptrRestrict(2);
        break;
      // ...
    }
  }, [state]);

  return { ...state, reset, configureForLevel };
};
```

```typescript
// src/hooks/useLevel.ts

const STORAGE_KEY = 'kernel-hunter-progress';

export const useLevel = () => {
  const [state, setState] = useState<LevelState>(() => {
    // Load from localStorage
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
      const data = JSON.parse(saved);
      return {
        currentLevel: 1,
        completed: new Set(data.completed),
        times: new Map(Object.entries(data.times)),
        hintsUsed: new Map(Object.entries(data.hintsUsed)),
      };
    }
    return initialState;
  });

  // Auto-save on state change
  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({
      completed: Array.from(state.completed),
      times: Object.fromEntries(state.times),
      hintsUsed: Object.fromEntries(state.hintsUsed),
    }));
  }, [state]);

  const completeLevel = useCallback((level: LevelId, time: number) => {
    setState(prev => ({
      ...prev,
      completed: new Set([...prev.completed, level]),
      times: new Map([...prev.times, [level, time]]),
    }));
  }, []);

  const isLevelUnlocked = useCallback((level: LevelId): boolean => {
    if (level === 1) return true;
    return state.completed.has((level - 1) as LevelId);
  }, [state.completed]);

  return { ...state, completeLevel, isLevelUnlocked };
};
```

## What This Simulator Does NOT Do

- Does not access real kernel memory, `/proc/kallsyms`, `dmesg`, or `debugfs`.
- Does not execute real eBPF bytecode, speculative execution attacks, or CPU timing side-channels.
- Models kernel protections conceptually for defensive and educational training only.

## Security Notes

This is an **educational simulator** - no real kernel exploits are executed:

- All simulations run client-side in JavaScript
- BigInt used for safe 64-bit address handling
- All user inputs are sanitized (whitelist approach)
- HTML is escaped before rendering (XSS prevention)
- Rate limiting prevents command spam
- No actual kernel memory is accessed

## License

Educational use only. Built for security education and defensive research.

## Contributing

1. Fork the repository
2. Create feature branch (`git checkout -b feature/new-level`)
3. Run tests (`npm run lint && npm run build`)
4. Submit pull request

---

*"Find the kernel. Break the protection. Learn security."*
