import { useEffect, useState, type MouseEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight, Pause, Pill, Play, Recycle, ScanLine, Sparkles } from 'lucide-react';
import { Logo } from '../../components/Logo';
import { cx } from '../../lib/format';

interface PillarIntro {
  id: 'CEGAH' | 'PILAH' | 'OLAH';
  label: string;
  desc: string;
  Icon: typeof Pill;
  angleDeg: number;
}

const PILLARS: PillarIntro[] = [
  {
    id: 'CEGAH',
    label: 'Cegah',
    desc: 'Konseling antibiotik & QR pengingat minum obat untuk warga tanpa login.',
    Icon: Pill,
    angleDeg: -90,
  },
  {
    id: 'PILAH',
    label: 'Pilah',
    desc: 'Pindai kemasan dengan AI & pilah obat sisa menurut risiko golongan ATC.',
    Icon: ScanLine,
    angleDeg: 30,
  },
  {
    id: 'OLAH',
    label: 'Olah',
    desc: 'Salurkan blister kosong ke mitra pengolah: foil aluminium & PVC terpilah.',
    Icon: Recycle,
    angleDeg: 150,
  },
];

const LETTERS = ['S', 'I', 'S', 'A'];

export default function Splash() {
  const nav = useNavigate();
  const [activeIdx, setActiveIdx] = useState(0);
  const [paused, setPaused] = useState(false);
  const [exiting, setExiting] = useState(false);
  const [boopKey, setBoopKey] = useState(0);
  const [tilt, setTilt] = useState({ x: 0, y: 0 });

  useEffect(() => {
    if (paused || exiting) return;
    const id = window.setInterval(() => {
      setActiveIdx((i) => (i + 1) % PILLARS.length);
    }, 3000);
    return () => window.clearInterval(id);
  }, [paused, exiting]);

  const enterApp = () => {
    if (exiting) return;
    setExiting(true);
    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    window.setTimeout(() => nav('/peran', { replace: true }), reduced ? 0 : 240);
  };

  const handleLogoTap = () => {
    setBoopKey((k) => k + 1);
    setActiveIdx((i) => (i + 1) % PILLARS.length);
  };

  const handlePointerMove = (e: MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = (e.clientX - rect.left) / rect.width - 0.5;
    const ny = (e.clientY - rect.top) / rect.height - 0.5;
    setTilt({ x: nx * 10, y: ny * 10 });
  };

  const handlePointerLeave = () => {
    setTilt({ x: 0, y: 0 });
  };

  const active = PILLARS[activeIdx];
  const ActiveIcon = active.Icon;

  return (
    <div
      onMouseMove={handlePointerMove}
      onMouseLeave={handlePointerLeave}
      className={cx(
        'relative flex min-h-0 w-full flex-1 flex-col items-center justify-between overflow-hidden bg-sisa-grad px-5 pb-6 pt-5 text-white transition-[opacity,transform] duration-300 ease-out',
        exiting && 'scale-[1.04] opacity-0',
      )}
    >
      {/* Latar orb ambient lembut dengan respons paralaks pointer */}
      <span
        aria-hidden
        className="pointer-events-none absolute -left-24 -top-24 h-72 w-72 rounded-full border border-white/[0.16] transition-transform duration-300 ease-out"
        style={{ transform: `translate3d(${tilt.x * -1.2}px, ${tilt.y * -1.2}px, 0)` }}
      />
      <span
        aria-hidden
        className="pointer-events-none absolute -right-28 bottom-20 h-80 w-80 rounded-full border border-white/[0.14] transition-transform duration-300 ease-out"
        style={{ transform: `translate3d(${tilt.x * 1.4}px, ${tilt.y * 1.4}px, 0)` }}
      />
      <span
        aria-hidden
        className="pointer-events-none absolute left-1/2 top-[28%] h-64 w-64 -translate-x-1/2 -translate-y-1/2 rounded-full bg-light/20 blur-3xl transition-transform duration-300 ease-out"
        style={{ transform: `translate3d(calc(-50% + ${tilt.x}px), calc(-50% + ${tilt.y}px), 0)` }}
      />

      {/* Baris atas: kontrol jeda animasi + pintasan lewati */}
      <div className="relative z-10 flex w-full items-center justify-between">
        <button
          type="button"
          onClick={() => setPaused((p) => !p)}
          aria-label={paused ? 'Putar animasi siklus' : 'Jeda animasi siklus'}
          className="glass inline-flex h-8 items-center gap-1.5 rounded-full px-3 text-[11px] font-medium text-white/90 transition active:scale-95"
        >
          {paused ? <Play size={12} /> : <Pause size={12} />}
          {paused ? 'Putar' : 'Jeda'}
        </button>

        <button
          type="button"
          onClick={enterApp}
          className="glass inline-flex h-8 items-center gap-1 rounded-full px-3 text-[11px] font-medium text-white/90 transition active:scale-95"
        >
          Lewati
          <ArrowRight size={12} />
        </button>
      </div>

      {/* Bagian tengah: Logo orbital interaktif + Wordmark berurutan */}
      <div className="relative z-10 flex w-full flex-col items-center text-center">
        <div className="relative grid h-44 w-44 place-items-center">
          {/* Cincin luar berputar lembut */}
          <svg
            viewBox="0 0 200 200"
            aria-hidden
            className={cx('pointer-events-none absolute inset-0 h-full w-full sisa-orbit-cw', paused && 'sisa-orbit-paused')}
          >
            <circle cx="100" cy="100" r="88" fill="none" stroke="rgba(255,255,255,0.22)" strokeWidth="1.25" strokeDasharray="5 7" />
            <circle cx="100" cy="12" r="4" fill="#A8E8DB" />
            <circle cx="176" cy="144" r="3.5" fill="#5FD3BC" />
            <circle cx="24" cy="144" r="3.5" fill="#C9F3EA" />
          </svg>

          {/* Cincin dalam berputar berlawanan arah */}
          <svg
            viewBox="0 0 200 200"
            aria-hidden
            className={cx('pointer-events-none absolute inset-4 h-[calc(100%-32px)] w-[calc(100%-32px)] sisa-orbit-ccw', paused && 'sisa-orbit-paused')}
          >
            <circle cx="100" cy="100" r="84" fill="none" stroke="rgba(168,232,219,0.28)" strokeWidth="1.2" strokeDasharray="18 14" />
          </svg>

          {/* Penanda busur aktif yang bergeser mengikuti pilar Cegah / Pilah / Olah */}
          <svg viewBox="0 0 200 200" aria-hidden className="pointer-events-none absolute inset-0 h-full w-full">
            <g
              className="transition-transform duration-500 ease-out"
              style={{ transform: `rotate(${active.angleDeg + 90}deg)`, transformOrigin: '100px 100px' }}
            >
              <path
                d="M 74 16 A 88 88 0 0 1 126 16"
                fill="none"
                stroke="#5FD3BC"
                strokeWidth="3.2"
                strokeLinecap="round"
              />
              <circle cx="100" cy="12" r="5" fill="#FFFFFF" stroke="#5FD3BC" strokeWidth="2.5" />
            </g>
          </svg>

          {/* Riak cahaya setiap kali logo dibuka / diketuk */}
          <span
            key={`ripple-${boopKey}`}
            aria-hidden
            className="sisa-ripple pointer-events-none absolute h-28 w-28 rounded-[30px] border-2 border-light/70"
          />

          {/* Tombol logo interaktif */}
          <button
            type="button"
            onClick={handleLogoTap}
            aria-label="Logo SISA, ketuk untuk melihat pilar berikutnya"
            className={cx(
              'sisa-logo-enter group relative rounded-[28px] p-1 shadow-[0_14px_34px_rgba(11,43,60,0.36)] transition-transform duration-150 active:scale-95',
            )}
          >
            <span
              key={`boop-${boopKey}`}
              className={cx('block', boopKey === 0 ? 'sisa-logo-float' : 'sisa-logo-boop', paused && 'sisa-orbit-paused')}
            >
              <Logo size={104} variant="glass" />
            </span>
          </button>
        </div>

        {/* Judul SISA dengan animasi muncul huruf berurutan */}
        <h1 className="mt-2 flex items-center justify-center gap-1.5 text-[36px] font-bold leading-10 tracking-[2px]" aria-label="SISA">
          {LETTERS.map((ch, i) => (
            <span
              key={ch + i}
              aria-hidden
              className="sisa-letter inline-block"
              style={{ animationDelay: `${260 + i * 75}ms` }}
            >
              {ch}
            </span>
          ))}
        </h1>

        <p className="sisa-rise mt-1 text-small text-white/85" style={{ animationDelay: '520ms' }}>
          Sistem Inteligensi Sampah Adaptif
        </p>

        {/* Eksplorasi interaktif 3 pilar: Cegah – Pilah – Olah */}
        <div className="sisa-rise mt-5 w-full max-w-[330px]" style={{ animationDelay: '640ms' }}>
          <div className="grid grid-cols-3 gap-1.5 rounded-full border border-white/20 bg-deep/35 p-1 backdrop-blur-sm" role="tablist" aria-label="Pilar SISA">
            {PILLARS.map((p, idx) => {
              const isOn = idx === activeIdx;
              const Icon = p.Icon;
              return (
                <button
                  key={p.id}
                  type="button"
                  role="tab"
                  aria-selected={isOn}
                  onClick={() => {
                    setActiveIdx(idx);
                    setPaused(true);
                  }}
                  className={cx(
                    'flex h-9 items-center justify-center gap-1.5 rounded-full text-[12px] font-semibold transition-all duration-200',
                    isOn ? 'bg-card text-deep shadow-card' : 'text-white/80 hover:text-white active:bg-white/10',
                  )}
                >
                  <Icon size={14} strokeWidth={2.2} />
                  {p.label}
                </button>
              );
            })}
          </div>

          <div
            key={active.id}
            role="tabpanel"
            className="glass sisa-rise mt-2.5 flex min-h-[72px] items-center gap-3 rounded-card px-3.5 py-3 text-left backdrop-blur-sm"
          >
            <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-light/20 text-light">
              <ActiveIcon size={18} />
            </span>
            <div className="min-w-0 flex-1">
              <p className="flex items-center gap-1 text-[11px] font-semibold tracking-[0.4px] text-light">
                <Sparkles size={11} />
                PILAR {active.id}
              </p>
              <p className="mt-0.5 text-[12px] leading-[17px] text-white/90">{active.desc}</p>
            </div>
          </div>
        </div>
      </div>

      {/* Bagian bawah: Tombol Mulai interaktif + label prototipe wajib */}
      <div className="sisa-rise relative z-10 flex w-full max-w-[330px] flex-col items-center gap-3" style={{ animationDelay: '780ms' }}>
        <button
          type="button"
          onClick={enterApp}
          className="relative flex h-[52px] w-full items-center justify-center gap-2 overflow-hidden rounded-btn bg-card text-[15px] font-semibold text-deep shadow-lift transition-transform duration-150 active:scale-[0.98]"
        >
          <span
            aria-hidden
            className={cx(
              'sisa-sheen pointer-events-none absolute inset-y-0 left-0 w-16 bg-gradient-to-r from-transparent via-tint-2/70 to-transparent',
              paused && 'sisa-orbit-paused',
            )}
          />
          <span className="relative">Mulai Sekarang</span>
          <ArrowRight size={18} className="relative text-mid" />
        </button>

        <p className="text-[11px] text-white/70">Ketuk logo atau tab pilar di atas untuk melihat siklus SISA</p>

        <span className="rounded-full bg-deep/45 px-3 py-1 text-label text-white">
          Prototipe · Data simulasi
        </span>
      </div>
    </div>
  );
}
