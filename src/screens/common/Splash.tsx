import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Logo } from '../../components/Logo';

export default function Splash() {
  const nav = useNavigate();
  useEffect(() => {
    const t = window.setTimeout(() => nav('/peran', { replace: true }), 1500);
    return () => window.clearTimeout(t);
  }, [nav]);

  return (
    <button
      type="button"
      onClick={() => nav('/peran', { replace: true })}
      aria-label="SISA. Ketuk untuk melanjutkan"
      className="relative flex min-h-0 w-full flex-1 animate-fade flex-col items-center justify-center overflow-hidden bg-sisa-grad text-white"
    >
      <span aria-hidden className="absolute -left-24 -top-24 h-72 w-72 rounded-full border border-white/[0.18]" />
      <span aria-hidden className="absolute -right-28 bottom-24 h-80 w-80 rounded-full border border-white/[0.18]" />
      <span className="animate-pop">
        <Logo size={104} variant="glass" />
      </span>
      <span className="mt-6 text-display tracking-[1px]">SISA</span>
      <span className="mt-1 text-small text-white/80">Sistem Inteligensi Sampah Adaptif</span>
      <span className="glass mt-6 rounded-full px-4 py-1.5 text-label">Cegah – Pilah – Olah</span>
      <span className="absolute bottom-10 rounded-full bg-deep/40 px-3 py-1 text-label text-white">
        Prototipe · Data simulasi
      </span>
    </button>
  );
}
