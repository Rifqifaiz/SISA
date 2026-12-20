import type { ButtonHTMLAttributes, ReactNode } from 'react';
import { cx } from '../lib/format';

type Variant = 'primary' | 'gradient' | 'secondary' | 'danger' | 'text' | 'dark' | 'white' | 'glass';

interface Props extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  icon?: ReactNode;
  block?: boolean;
  size?: 'md' | 'sm';
}

const VARIANTS: Record<Variant, string> = {
  primary: 'bg-mid text-white hover:bg-mid-dark active:bg-mid-dark',
  gradient: 'bg-sisa-grad text-white hover:brightness-105 active:brightness-95',
  secondary: 'border-[1.5px] border-mid bg-card text-mid hover:bg-tint/70 active:bg-tint',
  danger: 'bg-compA text-white hover:brightness-95 active:brightness-90',
  text: 'text-mid hover:bg-tint/60 active:bg-tint',
  dark: 'bg-deep text-white hover:bg-mid-dark active:bg-mid-dark',
  white: 'bg-card text-deep shadow-card hover:bg-tint active:bg-tint-2',
  glass: 'border border-white/40 bg-white/15 text-white hover:bg-white/25 active:bg-white/30',
};

/** Tombol aksesibel dengan tinggi minimal 44 px di semua ukuran. */
export function Button({
  variant = 'primary',
  icon,
  block,
  size = 'md',
  className,
  children,
  type = 'button',
  ...rest
}: Props) {
  return (
    <button
      type={type}
      className={cx(
        'inline-flex select-none items-center justify-center gap-2 rounded-btn font-semibold transition duration-200 disabled:cursor-not-allowed disabled:opacity-45',
        size === 'md' ? 'min-h-[48px] px-4 text-[14px]' : 'min-h-[44px] px-3.5 text-[13px]',
        VARIANTS[variant],
        block && 'w-full',
        className,
      )}
      {...rest}
    >
      {icon}
      {children}
    </button>
  );
}
