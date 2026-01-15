// Address parsing and formatting utilities

// Parse hex address string to bigint
export const parseAddress = (input: string): bigint | null => {
  // Remove common prefixes and whitespace
  const cleaned = input.trim().toLowerCase().replace(/^0x/, '');

  // Validate hex characters
  if (!/^[0-9a-f]+$/.test(cleaned)) {
    return null;
  }

  try {
    return BigInt('0x' + cleaned);
  } catch {
    return null;
  }
};

// Format bigint as hex address
export const formatAddress = (addr: bigint, pad: number = 16): string => {
  return '0x' + addr.toString(16).padStart(pad, '0');
};

// Format address with highlighting for kernel addresses
export const formatKernelAddress = (addr: bigint): string => {
  const hex = addr.toString(16).padStart(16, '0');
  // Split into prefix and rest for visual distinction
  if (addr >= 0xffffffff80000000n) {
    return '0x' + hex;
  }
  return '0x' + hex;
};

// Check if address looks like a kernel address
export const isKernelAddressRange = (addr: bigint): boolean => {
  return addr >= 0xffffffff80000000n && addr < 0xffffffffffffffffn;
};

// Check if address is page-aligned (4KB)
export const isPageAligned = (addr: bigint): boolean => {
  return (addr & 0xfffn) === 0n;
};

// Check if address is 2MB aligned (huge page / KASLR slot)
export const is2MBAligned = (addr: bigint): boolean => {
  return (addr & 0x1fffffn) === 0n;
};

// Calculate potential kernel base from leaked pointer
export const calculateKernelBase = (leakedAddr: bigint, knownOffset: bigint): bigint => {
  const potential = leakedAddr - knownOffset;
  // Align to 2MB boundary (KASLR slot size)
  return potential & ~0x1fffffn;
};

// Get address components for display
export const getAddressComponents = (
  addr: bigint
): {
  full: string;
  prefix: string;
  base: string;
  offset: string;
} => {
  const hex = addr.toString(16).padStart(16, '0');
  return {
    full: '0x' + hex,
    prefix: hex.slice(0, 8),
    base: hex.slice(8, 12),
    offset: hex.slice(12, 16),
  };
};

// Validate that a guess matches the expected kernel base
export const validateKernelBase = (guess: bigint, actual: bigint): {
  correct: boolean;
  diff: bigint;
  hint: string;
} => {
  const diff = guess > actual ? guess - actual : actual - guess;

  if (diff === 0n) {
    return { correct: true, diff: 0n, hint: 'Exact match!' };
  }

  if (diff < 0x200000n) {
    return { correct: false, diff, hint: 'Very close! Within one KASLR slot.' };
  }

  if (diff < 0x1000000n) {
    return { correct: false, diff, hint: 'Close! Within a few slots.' };
  }

  if (diff < 0x10000000n) {
    return { correct: false, diff, hint: 'In the right region.' };
  }

  return { correct: false, diff, hint: 'Far from target.' };
};

// Generate array of addresses for scanning
export const generateAddressRange = (
  start: bigint,
  step: bigint,
  count: number
): bigint[] => {
  return Array.from({ length: count }, (_, i) => start + step * BigInt(i));
};
