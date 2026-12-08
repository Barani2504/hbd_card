import type { HTMLAttributes, ReactNode } from 'react';

interface PillProps extends HTMLAttributes<HTMLSpanElement> {
  multiline?: boolean;
  children: ReactNode;
}

export function Pill({ multiline = false, className = '', children, ...rest }: PillProps) {
  const shape = multiline ? 'glass-heading rounded-3xl' : 'glass-pill';
  return (
    <span className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold ${shape} ${className}`} {...rest}>
      {children}
    </span>
  );
}
