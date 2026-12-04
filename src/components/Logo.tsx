import { useId } from 'react';

/**
 * Logo SISA: pita kapsul berbentuk "S" saling bertaut dengan gradasi navy–teal–mint.
 * Ditampilkan di dalam ubin putih membulat agar kontrasnya tajam di header maupun splash.
 */
export function Logo({ size = 40, variant = 'dark' }: { size?: number; variant?: 'dark' | 'glass' }) {
  const raw = useId();
  const id = `lg${raw.replace(/[^a-zA-Z0-9]/g, '')}`;
  const gLower = `${id}a`;
  const gMainS = `${id}b`;
  const gTopRight = `${id}c`;
  const gInnerMint = `${id}d`;

  return (
    <svg width={size} height={size} viewBox="0 0 64 64" role="img" aria-label="Logo SISA" className="shrink-0">
      <defs>
        <linearGradient id={gLower} x1="0.2" y1="0" x2="0.8" y2="1">
          <stop offset="0" stopColor="#0D3C50" />
          <stop offset="0.65" stopColor="#0B2B3C" />
          <stop offset="1" stopColor="#12475B" />
        </linearGradient>
        <linearGradient id={gMainS} x1="0.15" y1="0" x2="0.85" y2="1">
          <stop offset="0" stopColor="#0D4356" />
          <stop offset="0.45" stopColor="#267E8B" />
          <stop offset="0.85" stopColor="#1B697B" />
          <stop offset="1" stopColor="#0D364A" />
        </linearGradient>
        <linearGradient id={gTopRight} x1="0" y1="0" x2="0.9" y2="1">
          <stop offset="0" stopColor="#0F4659" />
          <stop offset="0.35" stopColor="#3DAFA0" />
          <stop offset="1" stopColor="#65D9C2" />
        </linearGradient>
        <linearGradient id={gInnerMint} x1="0.2" y1="0" x2="0.8" y2="1">
          <stop offset="0" stopColor="#5FD3BC" />
          <stop offset="0.55" stopColor="#2D9097" />
          <stop offset="1" stopColor="#176174" />
        </linearGradient>
      </defs>

      <rect
        x="1"
        y="1"
        width="62"
        height="62"
        rx="17"
        fill="#FFFFFF"
        stroke={variant === 'glass' ? 'rgba(255,255,255,0.65)' : '#DCEBEC'}
        strokeWidth="1.5"
      />

      {/* Lengkung U kiri-bawah (navy gelap) */}
      <path
        d="M19.5 29.2 L24.2 34.4 L24.2 43.2 C24.2 48.0 27.6 51.4 32.0 51.4 C35.5 51.4 38.4 49.4 39.6 46.2 L41.5 51.5 C39.3 54.4 35.8 56.0 32.0 56.0 C24.8 56.0 19.5 50.6 19.5 43.2 Z"
        fill={`url(#${gLower})`}
      />

      {/* Pita S utama (kiri-atas menyilang ke kanan-bawah) */}
      <path
        d="M32.0 8.0 C24.8 8.0 19.5 13.4 19.5 20.8 L19.5 23.6 C19.5 29.4 26.2 32.8 31.8 36.0 C37.2 39.2 39.8 42.2 39.8 45.8 C39.8 50.0 36.5 53.6 31.4 55.4 C32.2 55.8 33.2 56.0 34.2 55.8 C40.5 54.5 44.5 49.5 44.5 43.2 C44.5 37.6 39.4 33.8 33.8 30.6 C28.2 27.4 24.2 24.8 24.2 20.8 C24.2 16.0 27.5 12.6 32.0 12.6 C34.2 12.6 36.1 13.4 37.5 14.7 C36.2 10.6 34.4 8.0 32.0 8.0 Z"
        fill={`url(#${gMainS})`}
      />

      {/* Pita dalam kanan (gradasi mint menyatu ke lengkung bawah) */}
      <path
        d="M28.2 11.0 C32.5 10.4 36.5 13.6 37.8 18.4 C39.0 22.8 39.6 28.5 41.2 33.8 C42.8 38.8 43.6 43.6 41.4 48.2 C39.6 52.0 36.2 54.4 32.2 55.2 C36.8 55.6 41.6 52.5 43.4 47.6 C45.2 42.6 44.0 36.6 41.4 31.2 C38.8 25.8 38.0 20.6 36.2 16.4 C34.5 12.4 31.4 10.5 28.2 11.0 Z"
        fill={`url(#${gInnerMint})`}
      />

      {/* Pita kanan-atas (mint ke teal) */}
      <path
        d="M27.6 11.2 C29.8 9.0 32.4 8.0 35.0 8.3 C40.8 9.2 44.5 14.2 44.5 20.8 L44.5 31.8 L39.8 26.8 L39.8 20.8 C39.8 15.8 36.4 12.4 32.0 12.4 C30.4 12.4 28.9 12.9 27.6 13.8 Z"
        fill={`url(#${gTopRight})`}
      />

      {/* Aksen tipis mint pada tepi luar lengkung bawah */}
      <path
        d="M32.4 55.4 C37.8 54.8 42.6 50.8 43.8 45.2"
        fill="none"
        stroke="#68DCC4"
        strokeWidth="1.2"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function Wordmark({ className = '' }: { className?: string }) {
  return <span className={`font-bold tracking-[1px] ${className}`}>SISA</span>;
}
