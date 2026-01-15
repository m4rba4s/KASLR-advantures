// Text and number formatting utilities

// Format time in MM:SS format
export const formatTime = (seconds: number): string => {
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  return `${mins}:${secs.toString().padStart(2, '0')}`;
};

// Format time in detailed format
export const formatTimeDetailed = (seconds: number): string => {
  if (seconds < 60) {
    return `${Math.floor(seconds)}s`;
  }
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  return `${mins}m ${secs}s`;
};

// Format number with commas
export const formatNumber = (num: number): string => {
  return num.toLocaleString();
};

// Format bytes to human readable
export const formatBytes = (bytes: number): string => {
  if (bytes === 0) return '0 B';

  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB', 'TB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));

  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
};

// Format cycles with unit
export const formatCycles = (cycles: number): string => {
  return `${cycles} cycles`;
};

// Truncate string with ellipsis
export const truncate = (str: string, maxLength: number): string => {
  if (str.length <= maxLength) return str;
  return str.slice(0, maxLength - 3) + '...';
};

// Format percentage
export const formatPercent = (value: number, decimals: number = 0): string => {
  return `${(value * 100).toFixed(decimals)}%`;
};

// Format as binary
export const formatBinary = (value: bigint, bits: number = 64): string => {
  return value.toString(2).padStart(bits, '0');
};

// Format bigint for display (shorter version)
export const formatBigIntShort = (value: bigint): string => {
  const hex = value.toString(16);
  if (hex.length <= 8) return '0x' + hex;
  return '0x' + hex.slice(0, 4) + '...' + hex.slice(-4);
};

// Generate unique ID
export const generateId = (): string => {
  return Math.random().toString(36).substring(2, 11);
};

// Pad string for terminal alignment
export const padRight = (str: string, length: number): string => {
  return str.padEnd(length);
};

export const padLeft = (str: string, length: number): string => {
  return str.padStart(length);
};
