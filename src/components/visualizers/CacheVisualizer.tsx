import React from 'react';
import { motion } from 'framer-motion';
import type { CacheLine } from '../../types';

interface CacheVisualizerProps {
  cacheLines: CacheLine[];
  highlightedLine?: number | null;
  className?: string;
  compact?: boolean;
}

export const CacheVisualizer: React.FC<CacheVisualizerProps> = ({
  cacheLines,
  highlightedLine,
  className = '',
  compact = false,
}) => {
  // Group into rows of 16 for display
  const rowSize = compact ? 32 : 16;
  const rows: CacheLine[][] = [];

  for (let i = 0; i < cacheLines.length; i += rowSize) {
    rows.push(cacheLines.slice(i, i + rowSize));
  }

  return (
    <div className={`space-y-2 ${className}`}>
      <div className="text-xs text-text-dim mb-2">
        Cache State (256 lines - one per byte value)
      </div>

      <div className="bg-bg-void rounded border border-border p-3 overflow-auto">
        {rows.map((row, rowIndex) => (
          <div key={rowIndex} className="flex gap-0.5 mb-0.5">
            {/* Row label */}
            <span className="w-8 text-xs text-text-dim font-mono flex-shrink-0">
              {(rowIndex * rowSize).toString(16).padStart(2, '0')}:
            </span>

            {/* Cache lines */}
            {row.map((line) => {
              const isHighlighted = highlightedLine === line.index;
              const size = compact ? 'w-2 h-2' : 'w-3 h-3';

              return (
                <motion.div
                  key={line.index}
                  initial={line.accessed ? { scale: 1.5 } : {}}
                  animate={{ scale: 1 }}
                  className={`
                    ${size} rounded-sm cursor-pointer transition-colors duration-200
                    ${
                      line.accessed
                        ? 'bg-accent-success'
                        : isHighlighted
                        ? 'bg-accent-leak'
                        : 'bg-bg-elevated'
                    }
                    ${isHighlighted ? 'ring-2 ring-accent-leak' : ''}
                    hover:brightness-110
                  `}
                  title={`Line ${line.index} (0x${line.index.toString(16)}): ${
                    line.accessed ? 'HIT' : 'MISS'
                  } - ${line.timing} cycles`}
                />
              );
            })}
          </div>
        ))}
      </div>

      {/* Legend and stats */}
      <div className="flex justify-between items-center text-xs">
        <div className="flex gap-4">
          <div className="flex items-center gap-1">
            <div className="w-3 h-3 rounded-sm bg-accent-success" />
            <span className="text-text-secondary">Cache Hit</span>
          </div>
          <div className="flex items-center gap-1">
            <div className="w-3 h-3 rounded-sm bg-bg-elevated" />
            <span className="text-text-secondary">Cache Miss</span>
          </div>
          {highlightedLine !== undefined && highlightedLine !== null && (
            <div className="flex items-center gap-1">
              <div className="w-3 h-3 rounded-sm bg-accent-leak" />
              <span className="text-text-secondary">Leaked Byte</span>
            </div>
          )}
        </div>

        <div className="text-text-dim">
          Hits: {cacheLines.filter((l) => l.accessed).length} / {cacheLines.length}
        </div>
      </div>

      {/* Highlighted byte info */}
      {highlightedLine !== undefined && highlightedLine !== null && (
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-accent-leak/10 border border-accent-leak/30 rounded p-3 text-center"
        >
          <div className="text-accent-leak text-sm font-medium">
            Leaked Byte Detected!
          </div>
          <div className="font-mono text-lg text-text-primary">
            0x{highlightedLine.toString(16).padStart(2, '0')} = {highlightedLine}
            {highlightedLine >= 32 && highlightedLine <= 126 && (
              <span className="ml-2 text-text-secondary">
                ('{String.fromCharCode(highlightedLine)}')
              </span>
            )}
          </div>
        </motion.div>
      )}
    </div>
  );
};

// Byte-by-byte leak progress
interface LeakProgressProps {
  leakedBytes: number[];
  totalBytes?: number;
  className?: string;
}

export const LeakProgress: React.FC<LeakProgressProps> = ({
  leakedBytes,
  totalBytes = 8,
  className = '',
}) => {
  return (
    <div className={`space-y-2 ${className}`}>
      <div className="text-xs text-text-dim">Address Reconstruction</div>

      <div className="flex gap-1">
        {Array.from({ length: totalBytes }, (_, i) => {
          const byte = leakedBytes[i];
          const hasValue = byte !== undefined;

          return (
            <motion.div
              key={i}
              initial={hasValue ? { scale: 1.2 } : {}}
              animate={{ scale: 1 }}
              className={`
                flex-1 h-10 rounded border flex items-center justify-center
                font-mono text-sm
                ${
                  hasValue
                    ? 'bg-accent-success/20 border-accent-success text-accent-success'
                    : 'bg-bg-elevated border-border text-text-dim'
                }
              `}
            >
              {hasValue ? byte.toString(16).padStart(2, '0') : '??'}
            </motion.div>
          );
        })}
      </div>

      {/* Reconstructed address */}
      {leakedBytes.length > 0 && (
        <div className="text-center font-mono">
          <span className="text-text-dim">0x</span>
          <span className="text-accent-leak">
            {leakedBytes
              .slice()
              .reverse()
              .map((b) => b.toString(16).padStart(2, '0'))
              .join('')
              .padEnd(16, '?')}
          </span>
        </div>
      )}
    </div>
  );
};
