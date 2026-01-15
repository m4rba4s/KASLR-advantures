// Input sanitization utilities for security

// Sanitize text input - remove potentially dangerous characters
export const sanitizeText = (input: string): string => {
  if (typeof input !== 'string') return '';

  // Remove null bytes and control characters except newline/tab
  return input
    .replace(/\0/g, '')
    // eslint-disable-next-line no-control-regex
    .replace(/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/g, '')
    .trim();
};

// Sanitize command input - only allow safe characters
export const sanitizeCommand = (input: string): string => {
  if (typeof input !== 'string') return '';

  // Only allow alphanumeric, spaces, slashes, dots, dashes, underscores, pipes
  return input
    .replace(/[^a-zA-Z0-9\s/.\-_|]/g, '')
    .trim();
};

// Sanitize hex input
export const sanitizeHex = (input: string): string => {
  if (typeof input !== 'string') return '';

  // Remove 0x prefix if present and only allow hex characters
  return input
    .replace(/^0x/i, '')
    .replace(/[^0-9a-fA-F]/g, '')
    .toLowerCase();
};

// Validate hex address string
export const isValidHexAddress = (input: string): boolean => {
  const cleaned = sanitizeHex(input);
  return cleaned.length > 0 && cleaned.length <= 16;
};

// Sanitize filename/path - prevent directory traversal
export const sanitizePath = (input: string): string => {
  if (typeof input !== 'string') return '';

  return input
    .replace(/\.\./g, '') // Remove directory traversal
    .replace(/[<>:"|?*]/g, '') // Remove invalid path characters
    .replace(/^\/+/, '/') // Normalize leading slashes
    .trim();
};

// Escape HTML entities to prevent XSS
export const escapeHtml = (input: string): string => {
  if (typeof input !== 'string') return '';

  const htmlEntities: Record<string, string> = {
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;',
    '`': '&#96;',
  };

  return input.replace(/[&<>"'`]/g, (char) => htmlEntities[char] || char);
};

// Validate and sanitize bigint input
export const validateBigIntInput = (input: string): bigint | null => {
  const cleaned = sanitizeHex(input);
  if (!cleaned) return null;

  try {
    const value = BigInt('0x' + cleaned);
    // Ensure it's within reasonable bounds
    if (value < 0n || value > 0xffffffffffffffffn) {
      return null;
    }
    return value;
  } catch {
    return null;
  }
};

// Sanitize terminal output
export const sanitizeTerminalOutput = (output: string): string => {
  if (typeof output !== 'string') return '';

  // Allow more characters for terminal display but still escape HTML
  return escapeHtml(output)
    .replace(/\0/g, '') // Remove null bytes
    .slice(0, 10000); // Limit length
};

// Rate limiting helper
export class RateLimiter {
  private timestamps: number[] = [];
  private readonly maxRequests: number;
  private readonly windowMs: number;

  constructor(maxRequests: number = 10, windowMs: number = 1000) {
    this.maxRequests = maxRequests;
    this.windowMs = windowMs;
  }

  canProceed(): boolean {
    const now = Date.now();
    this.timestamps = this.timestamps.filter((t) => now - t < this.windowMs);

    if (this.timestamps.length < this.maxRequests) {
      this.timestamps.push(now);
      return true;
    }

    return false;
  }

  reset(): void {
    this.timestamps = [];
  }
}
