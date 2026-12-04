import { useId } from 'react';

/**
 * Logo SISA: kotak membulat berisi tiga lengkung + titik yang membentuk siklus
 * Cegah–Pilah–Olah. Gradasi #5FD3BC → #C9F3EA di atas latar gelap.
 */
export function Logo({ size = 40, variant = 'dark' }: { size?: number; variant?: 'dark' | 'glass' }) {
  const raw = useId();
  const id = `lg${raw.replace(/[^a-zA-Z0-9]/g, '')}`;
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" role="img" aria-label="Logo SISA" className="shrink-0">
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#5FD3BC" />
          <stop offset="1" stopColor="#C9F3EA" />
        </linearGradient>
      </defs>
      <rect
        x="0.75"
        y="0.75"
        width="46.5"
        height="46.5"
        rx="13"
        fill={variant === 'glass' ? 'rgba(255,255,255,0.12)' : '#0B2B3C'}
        stroke={variant === 'glass' ? 'rgba(255,255,255,0.18)' : 'none'}
        strokeWidth="1.5"
      />
      <g fill="none" stroke={`url(#${id})`} strokeWidth="3.6" strokeLinecap="round">
        <path d="M25.91 13.17A11 11 0 0 1 34.83 25.91" />
        <path d="M32.43 31.07A11 11 0 0 1 16.93 32.43" />
        <path d="M13.66 27.76A11 11 0 0 1 20.24 13.66" />
      </g>
      <g fill={`url(#${id})`}>
        <circle cx="34.83" cy="25.91" r="2.7" />
        <circle cx="16.93" cy="32.43" r="2.7" />
        <circle cx="20.24" cy="13.66" r="2.7" />
      </g>
    </svg>
  );
}

export function Wordmark({ className = '' }: { className?: string }) {
  return <span className={`font-bold tracking-[1px] ${className}`}>SISA</span>;
}
