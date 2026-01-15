import React from 'react';
import { motion } from 'framer-motion';
import type { TimingResult } from '../../types';
import { formatAddress } from '../../utils/address';

interface TimingGraphProps {
  results: TimingResult[];
  threshold?: number;
  maxCycles?: number;
  className?: string;
  showLabels?: boolean;
}

export const TimingGraph: React.FC<TimingGraphProps> = ({
  results,
  threshold = 100,
  maxCycles = 300,
  className = '',
  showLabels = true,
}) => {
  if (results.length === 0) {
    return (
      <div className={`text-center text-text-dim py-8 ${className}`}>
        No timing data. Run a scan to see results.
      </div>
    );
  }

  return (
    <div className={`space-y-4 ${className}`}>
      {/* Graph */}
      <div className="relative h-48 bg-bg-void rounded border border-border p-4">
        {/* Y-axis labels */}
        <div className="absolute left-0 top-0 bottom-8 w-12 flex flex-col justify-between text-xs text-text-dim">
          <span>{maxCycles}</span>
          <span>{Math.floor(maxCycles / 2)}</span>
          <span>0</span>
        </div>

        {/* Threshold line */}
        <div
          className="absolute left-12 right-4 border-t border-dashed border-accent-leak/50"
          style={{
            bottom: `${(threshold / maxCycles) * 100}%`,
          }}
        >
          <span className="absolute -top-3 right-0 text-xs text-accent-leak">
            threshold
          </span>
        </div>

        {/* Bars */}
        <div className="ml-12 h-full flex items-end gap-1">
          {results.map((result, index) => {
            const height = Math.min((result.cycles / maxCycles) * 100, 100);
            const isCached = result.cycles < threshold;

            return (
              <motion.div
                key={index}
                initial={{ height: 0 }}
                animate={{ height: `${height}%` }}
                transition={{ delay: index * 0.02, duration: 0.2 }}
                className={`
                  flex-1 min-w-1 rounded-t cursor-pointer
                  transition-colors duration-200
                  ${isCached ? 'bg-accent-success hover:bg-accent-success/80' : 'bg-accent-kernel hover:bg-accent-kernel/80'}
                `}
                title={`${formatAddress(result.address)}: ${result.cycles} cycles`}
              />
            );
          })}
        </div>

        {/* X-axis label */}
        {showLabels && results.length > 0 && (
          <div className="absolute bottom-0 left-12 right-4 flex justify-between text-xs text-text-dim mt-2">
            <span>{formatAddress(results[0].address)}</span>
            <span>{formatAddress(results[results.length - 1].address)}</span>
          </div>
        )}
      </div>

      {/* Legend */}
      <div className="flex justify-center gap-6 text-sm">
        <div className="flex items-center gap-2">
          <div className="w-4 h-4 rounded bg-accent-success" />
          <span className="text-text-secondary">Cached (kernel present)</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-4 h-4 rounded bg-accent-kernel" />
          <span className="text-text-secondary">Uncached (unmapped)</span>
        </div>
      </div>

      {/* Statistics */}
      {results.length > 0 && (
        <div className="grid grid-cols-4 gap-4 text-center text-sm">
          <div>
            <div className="text-text-dim">Samples</div>
            <div className="text-text-primary font-mono">{results.length}</div>
          </div>
          <div>
            <div className="text-text-dim">Cached</div>
            <div className="text-accent-success font-mono">
              {results.filter((r) => r.isCached).length}
            </div>
          </div>
          <div>
            <div className="text-text-dim">Uncached</div>
            <div className="text-accent-kernel font-mono">
              {results.filter((r) => !r.isCached).length}
            </div>
          </div>
          <div>
            <div className="text-text-dim">Avg Cycles</div>
            <div className="text-text-primary font-mono">
              {Math.round(results.reduce((a, b) => a + b.cycles, 0) / results.length)}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

// Mini timing indicator for single measurements
interface TimingIndicatorProps {
  cycles: number;
  threshold?: number;
  className?: string;
}

export const TimingIndicator: React.FC<TimingIndicatorProps> = ({
  cycles,
  threshold = 100,
  className = '',
}) => {
  const isCached = cycles < threshold;

  return (
    <div className={`inline-flex items-center gap-2 ${className}`}>
      <motion.div
        initial={{ scale: 0 }}
        animate={{ scale: 1 }}
        className={`
          w-3 h-3 rounded-full
          ${isCached ? 'bg-accent-success' : 'bg-accent-kernel'}
        `}
      />
      <span className="font-mono text-sm">
        {cycles} cycles
        <span className={`ml-2 text-xs ${isCached ? 'text-accent-success' : 'text-accent-kernel'}`}>
          ({isCached ? 'CACHED' : 'MISS'})
        </span>
      </span>
    </div>
  );
};
