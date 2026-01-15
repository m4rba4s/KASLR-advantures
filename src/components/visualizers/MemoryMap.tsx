import React from 'react';
import { motion } from 'framer-motion';
import type { MemoryRegion } from '../../types';
import { formatAddress } from '../../utils/address';

interface MemoryMapProps {
  regions: MemoryRegion[];
  highlightAddress?: bigint;
  showDetails?: boolean;
  className?: string;
}

const regionColors: Record<MemoryRegion['color'], string> = {
  kernel: 'bg-accent-kernel',
  user: 'bg-accent-user',
  module: 'bg-purple-500',
  physmap: 'bg-accent-timing',
};

const regionBgColors: Record<MemoryRegion['color'], string> = {
  kernel: 'bg-accent-kernel/20 border-accent-kernel/50',
  user: 'bg-accent-user/20 border-accent-user/50',
  module: 'bg-purple-500/20 border-purple-500/50',
  physmap: 'bg-accent-timing/20 border-accent-timing/50',
};

export const MemoryMap: React.FC<MemoryMapProps> = ({
  regions,
  highlightAddress,
  showDetails = true,
  className = '',
}) => {
  // Find if highlight address falls within any region
  const highlightedRegion = highlightAddress
    ? regions.find(
        (r) => highlightAddress >= r.start && highlightAddress < r.end
      )
    : null;

  return (
    <div className={`space-y-4 ${className}`}>
      {/* Visual representation */}
      <div className="relative">
        {/* Address labels */}
        <div className="absolute left-0 top-0 bottom-0 w-32 flex flex-col justify-between text-xs text-text-dim font-mono">
          <span>0xffffffffffffffff</span>
          <span>0x0000000000000000</span>
        </div>

        {/* Memory bars */}
        <div className="ml-36 space-y-2">
          {regions
            .sort((a, b) => (b.start > a.start ? 1 : -1))
            .map((region, index) => (
              <motion.div
                key={region.name}
                initial={{ scaleX: 0, opacity: 0 }}
                animate={{ scaleX: 1, opacity: 1 }}
                transition={{ delay: index * 0.1, duration: 0.3 }}
                className={`
                  relative rounded border p-3 origin-left
                  ${regionBgColors[region.color]}
                  ${highlightedRegion?.name === region.name ? 'ring-2 ring-accent-leak' : ''}
                `}
              >
                <div className="flex justify-between items-center">
                  <div>
                    <span className={`inline-block w-3 h-3 rounded-full mr-2 ${regionColors[region.color]}`} />
                    <span className="font-medium text-text-primary">
                      {region.name}
                    </span>
                    <span className="ml-2 text-xs text-text-dim">
                      [{region.permissions}]
                    </span>
                  </div>

                  {showDetails && (
                    <div className="text-xs font-mono text-text-secondary">
                      {formatAddress(region.start)} - {formatAddress(region.end)}
                    </div>
                  )}
                </div>

                {/* Highlight marker */}
                {highlightAddress &&
                  highlightAddress >= region.start &&
                  highlightAddress < region.end && (
                    <motion.div
                      initial={{ scale: 0 }}
                      animate={{ scale: 1 }}
                      className="absolute right-2 top-1/2 -translate-y-1/2"
                    >
                      <div className="flex items-center gap-2">
                        <span className="text-xs text-accent-leak">
                          {formatAddress(highlightAddress)}
                        </span>
                        <div className="w-2 h-2 rounded-full bg-accent-leak animate-pulse" />
                      </div>
                    </motion.div>
                  )}
              </motion.div>
            ))}
        </div>
      </div>

      {/* Legend */}
      <div className="flex flex-wrap gap-4 text-xs">
        {Object.entries(regionColors).map(([name, color]) => (
          <div key={name} className="flex items-center gap-1">
            <div className={`w-3 h-3 rounded-full ${color}`} />
            <span className="text-text-secondary capitalize">{name}</span>
          </div>
        ))}
      </div>
    </div>
  );
};

// Simple ring diagram showing Ring 0 / Ring 3
interface RingDiagramProps {
  highlightRing?: 0 | 3;
  className?: string;
}

export const RingDiagram: React.FC<RingDiagramProps> = ({
  highlightRing,
  className = '',
}) => {
  return (
    <div className={`relative w-40 h-40 mx-auto ${className}`}>
      {/* Ring 3 (outer) */}
      <motion.div
        initial={{ scale: 0 }}
        animate={{ scale: 1 }}
        className={`
          absolute inset-0 rounded-full border-4
          flex items-center justify-center
          ${highlightRing === 3 ? 'border-accent-user bg-accent-user/10' : 'border-border bg-bg-elevated'}
        `}
      >
        <span className="absolute top-2 text-xs text-text-dim">Ring 3</span>
      </motion.div>

      {/* Ring 0 (inner) */}
      <motion.div
        initial={{ scale: 0 }}
        animate={{ scale: 1 }}
        transition={{ delay: 0.2 }}
        className={`
          absolute inset-8 rounded-full border-4
          flex items-center justify-center
          ${highlightRing === 0 ? 'border-accent-kernel bg-accent-kernel/10' : 'border-border bg-bg-card'}
        `}
      >
        <span className="text-xs text-text-secondary">Ring 0</span>
      </motion.div>

      {/* Labels */}
      <div className="absolute -bottom-6 left-0 right-0 text-center">
        <span className="text-xs text-text-dim">
          {highlightRing === 0 ? 'Kernel Space' : highlightRing === 3 ? 'User Space' : 'Protection Rings'}
        </span>
      </div>
    </div>
  );
};
