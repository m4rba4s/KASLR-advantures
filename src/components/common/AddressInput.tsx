import React, { useState, useCallback } from 'react';
import { motion } from 'framer-motion';
import { parseAddress, formatAddress } from '../../utils/address';
import { sanitizeHex } from '../../utils/sanitize';
import { Button } from './Button';

interface AddressInputProps {
  onSubmit: (address: bigint) => void;
  placeholder?: string;
  label?: string;
  className?: string;
  disabled?: boolean;
  showFormat?: boolean;
}

export const AddressInput: React.FC<AddressInputProps> = ({
  onSubmit,
  placeholder = 'Enter kernel base address (e.g., 0xffffffff81000000)',
  label = 'Kernel Base Address',
  className = '',
  disabled = false,
  showFormat = true,
}) => {
  const [input, setInput] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [isValid, setIsValid] = useState(false);

  const handleInputChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    setInput(value);
    setError(null);

    // Validate as user types
    const sanitized = sanitizeHex(value);
    if (sanitized.length > 0) {
      const parsed = parseAddress(value);
      if (parsed !== null) {
        setIsValid(true);
        // Check if it looks like a kernel address
        if (parsed < 0xffffffff80000000n || parsed > 0xffffffffffffffffn) {
          setError('Warning: This doesn\'t look like a kernel address');
        }
      } else {
        setIsValid(false);
      }
    } else {
      setIsValid(false);
    }
  }, []);

  const handleSubmit = useCallback(
    (e: React.FormEvent) => {
      e.preventDefault();
      const parsed = parseAddress(input);

      if (parsed === null) {
        setError('Invalid hex address format');
        return;
      }

      onSubmit(parsed);
    },
    [input, onSubmit]
  );

  const handlePaste = useCallback(() => {
    // Allow the default paste behavior but clean up the result
    setTimeout(() => {
      setInput((current) => {
        const cleaned = current.replace(/\s+/g, '');
        return cleaned;
      });
    }, 0);
  }, []);

  return (
    <form onSubmit={handleSubmit} className={`space-y-2 ${className}`}>
      <label className="block text-sm font-medium text-text-secondary">
        {label}
      </label>

      <div className="flex gap-2">
        <div className="flex-1 relative">
          <input
            type="text"
            value={input}
            onChange={handleInputChange}
            onPaste={handlePaste}
            placeholder={placeholder}
            disabled={disabled}
            className={`
              w-full px-4 py-2 bg-bg-elevated border rounded font-mono
              text-text-primary placeholder-text-dim
              focus:outline-none focus:ring-2
              ${
                error
                  ? 'border-accent-danger focus:ring-accent-danger/50'
                  : isValid
                  ? 'border-accent-success focus:ring-accent-success/50'
                  : 'border-border focus:ring-accent-kernel/50'
              }
              ${disabled ? 'opacity-50 cursor-not-allowed' : ''}
            `}
          />

          {showFormat && isValid && !error && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-text-dim"
            >
              {formatAddress(parseAddress(input) ?? 0n)}
            </motion.div>
          )}
        </div>

        <Button
          type="submit"
          disabled={disabled || !isValid}
          variant="primary"
        >
          Submit
        </Button>
      </div>

      {error && (
        <motion.p
          initial={{ opacity: 0, y: -5 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-sm text-accent-danger"
        >
          {error}
        </motion.p>
      )}

      <p className="text-xs text-text-dim">
        Format: 0xffffffff8XXXXXXX (16 hex digits)
      </p>
    </form>
  );
};
