import React from 'react';
import { motion } from 'framer-motion';

interface RegisterDisplayProps {
  registers: bigint[];
  highlightRegisters?: number[];
  showBinary?: boolean;
  className?: string;
}

export const RegisterDisplay: React.FC<RegisterDisplayProps> = ({
  registers,
  highlightRegisters = [],
  showBinary = false,
  className = '',
}) => {
  const isKernelAddress = (val: bigint): boolean => {
    return val >= 0xffffffff80000000n && val < 0xffffffffffffffffn;
  };

  return (
    <div className={`space-y-1 font-mono text-sm ${className}`}>
      <div className="text-xs text-text-dim mb-2">eBPF Registers</div>

      <div className="bg-bg-void rounded border border-border p-3 space-y-1">
        {registers.map((value, index) => {
          const isHighlighted = highlightRegisters.includes(index);
          const isKernel = isKernelAddress(value);
          const hex = value.toString(16).padStart(16, '0');

          return (
            <motion.div
              key={index}
              initial={isHighlighted ? { backgroundColor: 'rgba(255, 204, 0, 0.3)' } : {}}
              animate={{ backgroundColor: 'transparent' }}
              transition={{ duration: 0.5 }}
              className={`
                flex items-center gap-4 px-2 py-1 rounded
                ${isHighlighted ? 'bg-accent-leak/10' : 'hover:bg-bg-elevated'}
              `}
            >
              {/* Register name */}
              <span
                className={`
                  w-8
                  ${isHighlighted ? 'text-accent-leak' : 'text-text-secondary'}
                `}
              >
                R{index}
              </span>

              {/* Hex value */}
              <span
                className={`
                  flex-1
                  ${isKernel ? 'text-accent-kernel' : 'text-text-primary'}
                `}
              >
                0x{hex}
              </span>

              {/* Decimal value (if small) */}
              {value < 0x10000n && (
                <span className="text-text-dim text-xs w-16 text-right">
                  ({value.toString()})
                </span>
              )}

              {/* Kernel indicator */}
              {isKernel && (
                <span className="text-xs text-accent-kernel bg-accent-kernel/20 px-1 rounded">
                  kernel
                </span>
              )}
            </motion.div>
          );
        })}
      </div>

      {/* Binary view toggle */}
      {showBinary && registers.length > 0 && (
        <div className="mt-4 p-3 bg-bg-elevated rounded border border-border">
          <div className="text-xs text-text-dim mb-2">Binary View (R0)</div>
          <div className="text-xs font-mono break-all">
            {registers[0].toString(2).padStart(64, '0').replace(/(.{8})/g, '$1 ')}
          </div>
        </div>
      )}
    </div>
  );
};

// Verifier bounds display
interface VerifierBoundsProps {
  bounds: Map<number, { min: bigint; max: bigint }>;
  className?: string;
}

export const VerifierBounds: React.FC<VerifierBoundsProps> = ({
  bounds,
  className = '',
}) => {
  return (
    <div className={`space-y-1 font-mono text-sm ${className}`}>
      <div className="text-xs text-text-dim mb-2">Verifier Tracked Bounds</div>

      <div className="bg-bg-void rounded border border-border p-3 space-y-1">
        {Array.from(bounds.entries()).map(([reg, { min, max }]) => {
          const rangeSize = max - min;
          const isNarrow = rangeSize < 0x10000n;
          const isWide = rangeSize > 0xffffffffn;

          return (
            <div
              key={reg}
              className="flex items-center gap-4 px-2 py-1 rounded hover:bg-bg-elevated"
            >
              <span className="w-8 text-text-secondary">R{reg}</span>
              <span className="text-accent-timing">
                [0x{min.toString(16)}, 0x{max.toString(16)}]
              </span>
              <span
                className={`text-xs ${
                  isNarrow
                    ? 'text-accent-success'
                    : isWide
                    ? 'text-accent-danger'
                    : 'text-text-dim'
                }`}
              >
                {isNarrow ? 'narrow' : isWide ? 'wide' : 'bounded'}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
};
