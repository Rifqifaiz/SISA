import type { ButtonHTMLAttributes, ReactNode } from 'react';
import { cx } from '../lib/format';

type Variant = 'primary' | 'gradient' | 'secondary' | 'text' | 'dark';

interface Props extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  icon?: ReactNode;
  block?: boolean;
  size?: 'md' | 'sm';
}

const VARIANTS: Record<Variant, string> = {
  primary: 'bg-mid text-white active:bg-mid-dark',
  gradient: 'bg-sisa-grad text-white active:brightness-95',
  secondary: 'border-[1.5px] border-mid bg-card text-mid active:bg-tint',
  text: 'text-mid active:bg-tint',
  dark: 'bg-deep text-white active:bg-mid-dark',
};

export function Button({ variant = 'primary', icon, block, size = 'md', className, children, type = 'button', ...rest }: Props) {
  return (
    <button
      type={type}
      className={cx(
        'inline-flex select-none items-center justify-center gap-2 rounded-btn font-semibold transition duration-200 disabled:cursor-not-allowed disabled:opacity-40',
        size === 'md' ? 'h-[52px] px-5 text-[15px]' : 'h-11 px-4 text-[14px]',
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
