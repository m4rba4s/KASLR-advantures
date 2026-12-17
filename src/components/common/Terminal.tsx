import React, { useState, useRef, useEffect, useCallback, memo, useMemo } from 'react';
import type { TerminalLine } from '../../types';
import { generateId } from '../../utils/format';
import { sanitizeCommand } from '../../utils/sanitize';

interface TerminalProps {
  lines: TerminalLine[];
  onCommand: (command: string) => void;
  prompt?: string;
  disabled?: boolean;
  className?: string;
  maxLines?: number;
}

const lineTypeStyles: Record<TerminalLine['type'], string> = {
  input: 'text-accent-user',
  output: 'text-text-primary',
  error: 'text-accent-danger',
  success: 'text-accent-success',
  info: 'text-accent-timing',
};

// Memoized line component with pure React JSX hex-address highlighting (no raw HTML injection)
const HEX_TOKEN_RE = /^(0x[0-9a-fA-F]+|ffffffff[0-9a-fA-F]{8})$/;

const TerminalLineComponent = memo(({ line, prompt }: { line: TerminalLine; prompt: string }) => {
  const parts = useMemo(
    () => line.content.split(/(0x[0-9a-fA-F]+|ffffffff[0-9a-fA-F]{8})/g),
    [line.content]
  );

  return (
    <div className={`whitespace-pre-wrap break-all ${lineTypeStyles[line.type]}`}>
      {line.type === 'input' && (
        <span className="text-accent-kernel mr-2">{prompt}</span>
      )}
      <span>
        {parts.map((part, idx) =>
          HEX_TOKEN_RE.test(part) ? (
            <span key={idx} className="text-accent-leak hex-address">
              {part}
            </span>
          ) : (
            part
          )
        )}
      </span>
    </div>
  );
});

export const Terminal: React.FC<TerminalProps> = ({
  lines,
  onCommand,
  prompt = 'root@target:~#',
  disabled = false,
  className = '',
  maxLines = 100,
}) => {
  const [input, setInput] = useState('');
  const [history, setHistory] = useState<string[]>([]);
  const [historyIndex, setHistoryIndex] = useState(-1);
  const inputRef = useRef<HTMLInputElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  // Auto-scroll to bottom
  useEffect(() => {
    if (containerRef.current) {
      containerRef.current.scrollTop = containerRef.current.scrollHeight;
    }
  }, [lines]);

  // Focus input on click
  const handleContainerClick = useCallback(() => {
    if (!disabled) {
      inputRef.current?.focus();
    }
  }, [disabled]);

  const handleSubmit = useCallback(
    (e: React.FormEvent) => {
      e.preventDefault();
      const sanitized = sanitizeCommand(input.trim());
      if (sanitized && !disabled) {
        onCommand(sanitized);
        setHistory((prev) => [...prev.slice(-50), sanitized]); // Keep last 50 commands
        setHistoryIndex(-1);
        setInput('');
      }
    },
    [input, onCommand, disabled]
  );

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent) => {
      if (e.key === 'ArrowUp') {
        e.preventDefault();
        if (history.length > 0) {
          const newIndex = historyIndex < history.length - 1 ? historyIndex + 1 : historyIndex;
          setHistoryIndex(newIndex);
          setInput(history[history.length - 1 - newIndex] || '');
        }
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        if (historyIndex > 0) {
          const newIndex = historyIndex - 1;
          setHistoryIndex(newIndex);
          setInput(history[history.length - 1 - newIndex] || '');
        } else if (historyIndex === 0) {
          setHistoryIndex(-1);
          setInput('');
        }
      } else if (e.key === 'Tab') {
        e.preventDefault();
        // Simple tab completion could be added here
      }
    },
    [history, historyIndex]
  );

  // Limit displayed lines
  const displayedLines = lines.slice(-maxLines);

  return (
    <div
      ref={containerRef}
      onClick={handleContainerClick}
      className={`
        bg-bg-void rounded-lg border border-border overflow-auto
        font-mono text-sm leading-relaxed cursor-text
        scanline
        ${className}
      `}
    >
      <div className="p-4 min-h-[200px]">
        {/* Terminal header */}
        <div className="flex items-center gap-2 mb-4 pb-2 border-b border-border">
          <div className="w-3 h-3 rounded-full bg-accent-danger" />
          <div className="w-3 h-3 rounded-full bg-accent-leak" />
          <div className="w-3 h-3 rounded-full bg-accent-success" />
          <span className="ml-2 text-text-dim text-xs">terminal</span>
        </div>

        {/* Lines - no animation for performance */}
        {displayedLines.map((line) => (
          <TerminalLineComponent key={line.id} line={line} prompt={prompt} />
        ))}

        {/* Input line */}
        {!disabled && (
          <form onSubmit={handleSubmit} className="flex items-center mt-1">
            <span className="text-accent-kernel mr-2">{prompt}</span>
            <input
              ref={inputRef}
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              className="flex-1 bg-transparent outline-none text-accent-user caret-accent-user"
              autoComplete="off"
              autoCorrect="off"
              autoCapitalize="off"
              spellCheck={false}
            />
            <span className="terminal-cursor text-accent-user">_</span>
          </form>
        )}
      </div>
    </div>
  );
};

// Helper to create terminal line - exported for use in level components
// eslint-disable-next-line react-refresh/only-export-components
export const createTerminalLine = (
  content: string,
  type: TerminalLine['type'] = 'output'
): TerminalLine => ({
  id: generateId(),
  content,
  type,
  timestamp: Date.now(),
});
