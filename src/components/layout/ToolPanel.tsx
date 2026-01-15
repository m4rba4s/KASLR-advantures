import React from 'react';
import { motion } from 'framer-motion';

interface Tool {
  id: string;
  name: string;
  icon: string;
  available: boolean;
}

interface ToolPanelProps {
  tools: Tool[];
  activeTool: string | null;
  onToolSelect: (toolId: string) => void;
  className?: string;
}

export const ToolPanel: React.FC<ToolPanelProps> = ({
  tools,
  activeTool,
  onToolSelect,
  className = '',
}) => {
  return (
    <div className={`space-y-2 ${className}`}>
      <div className="text-xs text-text-dim uppercase tracking-wider px-2">
        Available Tools
      </div>

      <div className="grid grid-cols-3 gap-2">
        {tools.map((tool) => (
          <motion.button
            key={tool.id}
            onClick={() => tool.available && onToolSelect(tool.id)}
            disabled={!tool.available}
            whileHover={tool.available ? { scale: 1.02 } : {}}
            whileTap={tool.available ? { scale: 0.98 } : {}}
            className={`
              p-3 rounded border text-center transition-all duration-200
              ${
                activeTool === tool.id
                  ? 'bg-accent-kernel/20 border-accent-kernel text-accent-kernel'
                  : tool.available
                  ? 'bg-bg-elevated border-border text-text-primary hover:border-text-dim'
                  : 'bg-bg-card border-border text-text-dim opacity-50 cursor-not-allowed'
              }
            `}
          >
            <div className="text-lg mb-1">{tool.icon}</div>
            <div className="text-xs truncate">{tool.name}</div>
          </motion.button>
        ))}
      </div>
    </div>
  );
};

// Default tools for different levels
// eslint-disable-next-line react-refresh/only-export-components
export const LEVEL_TOOLS: Record<number, Tool[]> = {
  1: [
    { id: 'terminal', name: 'Terminal', icon: '>', available: true },
    { id: 'procfs', name: '/proc', icon: 'P', available: true },
    { id: 'calculator', name: 'Calc', icon: '#', available: true },
  ],
  2: [
    { id: 'terminal', name: 'Terminal', icon: '>', available: true },
    { id: 'dmesg', name: 'dmesg', icon: 'D', available: true },
    { id: 'calculator', name: 'Calc', icon: '#', available: true },
    { id: 'procfs', name: '/proc', icon: 'P', available: true },
  ],
  3: [
    { id: 'terminal', name: 'Terminal', icon: '>', available: true },
    { id: 'timing', name: 'Timing', icon: 'T', available: true },
    { id: 'scanner', name: 'Scanner', icon: 'S', available: true },
  ],
  4: [
    { id: 'terminal', name: 'Terminal', icon: '>', available: true },
    { id: 'debugfs', name: 'debugfs', icon: 'D', available: true },
    { id: 'browser', name: 'Browser', icon: 'B', available: true },
  ],
  5: [
    { id: 'terminal', name: 'Terminal', icon: '>', available: true },
    { id: 'cache', name: 'Cache', icon: 'C', available: true },
    { id: 'spectre', name: 'Spectre', icon: 'S', available: true },
  ],
  6: [
    { id: 'terminal', name: 'Terminal', icon: '>', available: true },
    { id: 'ebpf', name: 'eBPF', icon: 'E', available: true },
    { id: 'verifier', name: 'Verify', icon: 'V', available: true },
    { id: 'registers', name: 'Regs', icon: 'R', available: true },
  ],
};
