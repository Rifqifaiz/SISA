/**
 * Logo resmi SISA (ikon kapsul S) di dalam ubin putih membulat agar tajam di semua latar.
 */
export function Logo({ size = 40, variant = 'dark' }: { size?: number; variant?: 'dark' | 'glass' }) {
  const radius = Math.max(8, Math.round(size * 0.27));
  const pad = Math.max(3, Math.round(size * 0.08));
  return (
    <span
      className="inline-grid shrink-0 place-items-center overflow-hidden bg-white"
      style={{
        width: size,
        height: size,
        borderRadius: radius,
        padding: pad,
        border: variant === 'glass' ? '1.5px solid rgba(255,255,255,0.7)' : '1.5px solid #DCEBEC',
      }}
    >
      <img
        src="./icon-192.png"
        alt="Logo SISA"
        width={size - pad * 2}
        height={size - pad * 2}
        className="h-full w-full object-contain"
      />
    </span>
  );
}

export function Wordmark({ className = '' }: { className?: string }) {
  return <span className={`font-bold tracking-[1px] ${className}`}>SISA</span>;
}
