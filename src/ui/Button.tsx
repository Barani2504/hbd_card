import type { ButtonHTMLAttributes, ReactNode } from 'react';

export type ButtonVariant = 'primary' | 'glass' | 'ghost';

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  iconOnly?: boolean;
  children: ReactNode;
}

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  primary:
    'btn-primary text-white shadow-lg hover:scale-[1.03] active:scale-[0.96]',
  glass:
    'glass-pill text-[var(--fg)] hover:scale-[1.03] active:scale-[0.96]',
  ghost:
    'rounded-full text-[var(--muted)] hover:text-[var(--fg)] hover:bg-[var(--surface-subtle)] active:scale-[0.96]',
};

export function Button({
  variant = 'glass',
  iconOnly = false,
  className = '',
  type = 'button',
  children,
  ...rest
}: ButtonProps) {
  const padding = iconOnly ? 'p-2.5' : 'px-5 py-2.5';
  return (
    <button
      type={type}
      className={`touch-target inline-flex items-center justify-center gap-2 text-sm font-semibold transition duration-150 disabled:cursor-not-allowed disabled:opacity-50 ${VARIANT_CLASSES[variant]} ${padding} ${className}`}
      {...rest}
    >
      {children}
    </button>
  );
}
