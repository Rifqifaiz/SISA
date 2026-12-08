import { ArrowDown, Droplets, Factory, Layers, Package, Recycle, TriangleAlert } from 'lucide-react';

/** Kartu alur OLAH: Blister kosong → Mitra pengolah berizin → Foil aluminium → Tawas · PVC → daur ulang. */
export function OlahFlow() {
  const Step = ({ Icon, title, sub }: { Icon: typeof Package; title: string; sub?: string }) => (
    <div className="flex items-center gap-3">
      <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-tint-2 text-mid">
        <Icon size={20} strokeWidth={2} />
      </span>
      <div>
        <p className="text-body font-medium text-ink">{title}</p>
        {sub && <p className="text-small text-ink-2">{sub}</p>}
      </div>
    </div>
  );
  const Arrow = () => (
    <div className="flex w-10 justify-center py-1 text-ink-3" aria-hidden>
      <ArrowDown size={16} />
    </div>
  );
  return (
    <div className="card p-4">
      <p className="mb-3 text-h2 text-deep">Alur OLAH</p>
      <Step Icon={Package} title="Blister kosong" sub="dari rumah tangga, lewat apotek / bank sampah" />
      <Arrow />
      <Step Icon={Factory} title="Mitra pengolah berizin" />
      <Arrow />
      <Step Icon={Layers} title="Pemisahan foil aluminium & PVC" />
      <Arrow />
      <div className="grid grid-cols-2 gap-2">
        <div className="rounded-input bg-deep p-3 text-white">
          <Droplets size={20} className="text-light" />
          <p className="mt-1.5 text-small font-semibold">Foil aluminium → Tawas</p>
          <p className="text-[12px] leading-4 text-white/80">koagulan penjernih air</p>
        </div>
        <div className="rounded-input bg-mid p-3 text-white">
          <Recycle size={20} className="text-tint-2" />
          <p className="mt-1.5 text-small font-semibold">PVC → daur ulang</p>
          <p className="text-[12px] leading-4 text-white/80">ke pendaur ulang</p>
        </div>
      </div>
      <div className="mt-3 space-y-2 rounded-input border border-line bg-surface p-3 text-small">
        <div className="flex items-center justify-between gap-2">
          <span className="font-semibold text-deep">Mutu vs SNI 0032:2011</span>
          <span className="text-[11px] text-ink-2">Sari dkk., 2025</span>
        </div>
        <div className="flex flex-wrap gap-1.5 text-[11px]">
          {['pH ✓', 'Tak larut ✓', 'Fe ✓', 'Pb ✓', 'As ✓'].map((param) => (
            <span key={param} className="rounded-full bg-tint px-2 py-0.5 font-medium text-deep">
              {param}
            </span>
          ))}
        </div>
        <div className="space-y-1">
          <div className="flex items-center justify-between text-[11px]">
            <span className="font-medium text-ink">Kadar Al₂O₃: 15,65%</span>
            <span className="text-ink-2">Syarat SNI ≥ 17%</span>
          </div>
          <div className="h-2 overflow-hidden rounded-full bg-tint">
            <div className="h-full w-[92%] rounded-full bg-mid" />
          </div>
        </div>
      </div>

      <div className="mt-3 flex gap-2 rounded-input bg-warn-bg p-3 text-small text-ink">
        <TriangleAlert size={16} className="mt-0.5 shrink-0 text-warn" />
        <span>Skala lab; mutu tawas belum memenuhi seluruh SNI, masih dioptimasi (±10–12% Al dalam blister utuh, Agarwal dkk., 2020).</span>
      </div>
    </div>
  );
}
