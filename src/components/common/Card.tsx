import React from 'react';
import { motion } from 'framer-motion';

interface CardProps {
  children: React.ReactNode;
  title?: string;
  className?: string;
  variant?: 'default' | 'kernel' | 'user' | 'leak' | 'timing';
  animate?: boolean;
}

const variantStyles: Record<string, string> = {
  default: 'border-border',
  kernel: 'border-accent-kernel/50 border-glow-kernel',
  user: 'border-accent-user/50 glow-user',
  leak: 'border-accent-leak/50 glow-leak',
  timing: 'border-accent-timing/50 glow-timing',
};

export const Card: React.FC<CardProps> = ({
  children,
  title,
  className = '',
  variant = 'default',
  animate = false,
}) => {
  const Component = animate ? motion.div : 'div';
  const animationProps = animate
    ? {
        initial: { opacity: 0, y: 20 },
        animate: { opacity: 1, y: 0 },
        transition: { duration: 0.3 },
      }
    : {};

  return (
    <Component
      {...animationProps}
      className={`
        bg-bg-card rounded-lg border p-4
        ${variantStyles[variant]}
        ${className}
      `}
    >
      {title && (
        <h3 className="text-sm font-bold text-text-secondary uppercase tracking-wider mb-3 pb-2 border-b border-border">
          {title}
        </h3>
      )}
      {children}
    </Component>
  );
};

interface CardHeaderProps {
  children: React.ReactNode;
  className?: string;
}

export const CardHeader: React.FC<CardHeaderProps> = ({ children, className = '' }) => {
  return (
    <div className={`pb-3 border-b border-border mb-3 ${className}`}>
      {children}
    </div>
  );
};

interface CardContentProps {
  children: React.ReactNode;
  className?: string;
}

export const CardContent: React.FC<CardContentProps> = ({ children, className = '' }) => {
  return <div className={className}>{children}</div>;
};
