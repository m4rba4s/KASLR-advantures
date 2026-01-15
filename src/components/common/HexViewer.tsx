import React from 'react';
import { motion } from 'framer-motion';

interface HexViewerProps {
  data: number[];
  startAddress?: bigint;
  bytesPerLine?: number;
  highlightIndices?: number[];
  className?: string;
}

export const HexViewer: React.FC<HexViewerProps> = ({
  data,
  startAddress = 0n,
  bytesPerLine = 16,
  highlightIndices = [],
  className = '',
}) => {
  const lines: { address: bigint; bytes: number[]; ascii: string }[] = [];

  for (let i = 0; i < data.length; i += bytesPerLine) {
    const bytes = data.slice(i, i + bytesPerLine);
    const ascii = bytes
      .map((b) => (b >= 0x20 && b <= 0x7e ? String.fromCharCode(b) : '.'))
      .join('');

    lines.push({
      address: startAddress + BigInt(i),
      bytes,
      ascii,
    });
  }

  const isHighlighted = (globalIndex: number): boolean => {
    return highlightIndices.includes(globalIndex);
  };

  return (
    <div
      className={`
        font-mono text-sm bg-bg-void rounded border border-border overflow-auto
        ${className}
      `}
    >
      <div className="p-3">
        {/* Header */}
        <div className="flex text-text-dim text-xs mb-2 border-b border-border pb-2">
          <span className="w-24">Address</span>
          <span className="flex-1">
            {Array.from({ length: bytesPerLine }, (_, i) =>
              i.toString(16).toUpperCase().padStart(2, '0')
            ).join(' ')}
          </span>
          <span className="w-20 text-right">ASCII</span>
        </div>

        {/* Data lines */}
        {lines.map((line, lineIndex) => (
          <motion.div
            key={lineIndex}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: lineIndex * 0.02 }}
            className="flex hover:bg-bg-elevated"
          >
            {/* Address */}
            <span className="w-24 text-accent-timing">
              {line.address.toString(16).padStart(8, '0')}
            </span>

            {/* Hex bytes */}
            <span className="flex-1 flex flex-wrap gap-x-1">
              {line.bytes.map((byte, byteIndex) => {
                const globalIndex = lineIndex * bytesPerLine + byteIndex;
                const highlighted = isHighlighted(globalIndex);

                return (
                  <span
                    key={byteIndex}
                    className={`
                      ${highlighted ? 'text-accent-leak bg-accent-leak/20 rounded' : 'text-text-primary'}
                      ${byte === 0 ? 'text-text-dim' : ''}
                    `}
                  >
                    {byte.toString(16).padStart(2, '0')}
                  </span>
                );
              })}
              {/* Padding for incomplete lines */}
              {line.bytes.length < bytesPerLine &&
                Array.from({ length: bytesPerLine - line.bytes.length }, (_, i) => (
                  <span key={`pad-${i}`} className="text-text-dim">
                    {'  '}
                  </span>
                ))}
            </span>

            {/* ASCII */}
            <span className="w-20 text-right text-text-secondary">
              {line.ascii}
            </span>
          </motion.div>
        ))}
      </div>
    </div>
  );
};

// Compact hex display for single values
interface HexValueProps {
  value: bigint | number;
  className?: string;
  prefix?: boolean;
  padLength?: number;
}

export const HexValue: React.FC<HexValueProps> = ({
  value,
  className = '',
  prefix = true,
  padLength = 16,
}) => {
  const bigValue = typeof value === 'number' ? BigInt(value) : value;
  const hex = bigValue.toString(16).padStart(padLength, '0');

  return (
    <span className={`font-mono hex-address ${className}`}>
      {prefix && <span className="text-text-dim">0x</span>}
      <span className="text-accent-leak">{hex}</span>
    </span>
  );
};
