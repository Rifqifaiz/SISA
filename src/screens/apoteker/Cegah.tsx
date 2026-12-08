import { useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { QRCodeSVG } from 'qrcode.react';
import { Check, CheckCircle2, ExternalLink, Maximize2, Printer, Search, Share2, TriangleAlert, X } from 'lucide-react';
import { AppHeader, PillarChip, Screen } from '../../components/Screen';
import { Stepper } from '../../components/Stepper';
import { Button } from '../../components/Button';
import { NumberField } from '../../components/NumberField';
import { PackIllustration } from '../../components/PackIllustration';
import { RiskBadge } from '../../components/RiskBadge';
import { PRODUCTS_ANTIBIOTIC_FIRST, productById, type Product } from '../../data/products';
import { classifyAtc } from '../../data/rules';
import { OWN_PHARMACY } from '../../data/pharmacies';
import { makeCode } from '../../data/seed';
import { wargaPath, wargaUrl } from '../../lib/qr';
import { printCegahReceipt } from '../../lib/printReport';
import { cx } from '../../lib/format';
import { useSisa } from '../../store/SisaContext';
import type { CegahEntry } from '../../types';

const STEPS = ['Pilih obat', 'Jumlah & aturan pakai', 'Konseling'];
const COUNSELING = [
  'Diminum sampai habis meski sudah membaik',
  'Jangan disimpan untuk dipakai lagi atau diberikan ke orang lain',
  'Kembalikan sisa ke apotek, jangan dibuang ke tempat sampah/toilet',
];

function ProductItem({ p, onPick, selected }: { p: Product; onPick: () => void; selected: boolean }) {
  return (
    <button
      type="button"
      onClick={onPick}
      className={cx(
        'flex w-full items-center gap-3 px-4 py-2.5 text-left transition duration-200 active:bg-tint',
        selected && 'bg-tint',
      )}
    >
      <PackIllustration product={p} className="h-11 w-12 shrink-0 border border-line" />
      <span className="min-w-0 flex-1">
        <span className="block text-body font-medium text-ink">{p.name}</span>
        <span className="block truncate text-small text-ink-2">
          {p.active} · {p.strength} · {p.form}
        </span>
      </span>
      <RiskBadge risk={classifyAtc(p.atc).risk} prefix={false} />
      {selected && <Check size={18} className="text-mid" strokeWidth={2.4} />}
    </button>
  );
}

export default function Cegah() {
  const nav = useNavigate();
  const { addEntry, showToast } = useSisa();
  const [step, setStep] = useState(0);
  const [query, setQuery] = useState('');
  const [product, setProduct] = useState<Product | null>(null);
  const [freq, setFreq] = useState(3);
  const [days, setDays] = useState('5');
  const [qty, setQty] = useState('15');
  const [qtyTouched, setQtyTouched] = useState(false);
  const [checks, setChecks] = useState([false, false, false]);
  const [entry, setEntry] = useState<CegahEntry | null>(null);
  const [patientView, setPatientView] = useState(false);
  const qrBoxRef = useRef<HTMLDivElement | null>(null);

  const daysN = Number(days) || 0;
  const needed = freq * daysN;
  const qtyValue = qtyTouched ? qty : String(needed);
  const qtyN = Number(qtyValue) || 0;
  const mismatch = qtyN > 0 && needed > 0 && qtyN !== needed;

  const list = useMemo(() => {
    const q = query.trim().toLowerCase();
    return PRODUCTS_ANTIBIOTIC_FIRST.filter(
      (p) => !q || p.name.toLowerCase().includes(q) || p.active.toLowerCase().includes(q),
    );
  }, [query]);

  const pick = (p: Product) => {
    setProduct(p);
    setFreq(p.defaultFreq);
    setDays(String(p.defaultDays));
    setQtyTouched(false);
    window.setTimeout(() => setStep(1), 150);
  };

  const issue = () => {
    if (!product) return;
    const e: CegahEntry = {
      id: `u-${Date.now()}`,
      pillar: 'CEGAH',
      date: new Date().toISOString(),
      region: OWN_PHARMACY.region,
      kecamatan: OWN_PHARMACY.kecamatan,
      pharmacyId: OWN_PHARMACY.id,
      pharmacyName: OWN_PHARMACY.name,
      productId: product.id,
      qtyGiven: qtyN,
      freq,
      days: daysN,
      code: makeCode(),
    };
    addEntry(e);
    setEntry(e);
    setStep(3);
    showToast(`QR ${e.code} diterbitkan`);
  };

  const back = () => {
    if (step === 1 || step === 2) setStep(step - 1);
    else nav('/apoteker');
  };

  const header = (
    <AppHeader title="Serahkan Antibiotik" chip={<PillarChip pillar="CEGAH" />} onBack={back} />
  );

  // ——— Hasil: QR ———
  if (step === 3 && entry) {
    const prod = productById(entry.productId)!;
    const url = wargaUrl(entry);
    return (
      <Screen
        header={header}
        footer={
          <Button block onClick={() => nav('/apoteker')}>
            Selesai
          </Button>
        }
        overlay={
          patientView && (
            <div className="absolute inset-0 z-50 flex animate-fade flex-col bg-card" role="dialog" aria-label="QR untuk pasien">
              <div className="flex justify-end p-3">
                <button
                  type="button"
                  aria-label="Tutup"
                  onClick={() => setPatientView(false)}
                  className="grid h-11 w-11 place-items-center rounded-full text-ink-2 active:bg-tint"
                >
                  <X size={24} />
                </button>
              </div>
              <div className="flex flex-1 flex-col items-center px-6 text-center">
                <p className="text-h2 text-deep">Pindai dengan kamera HP</p>
                <p className="mt-1 text-small text-ink-2">Pengingat minum obat & lokasi pengembalian sisa</p>
                <div className="mt-6 rounded-card border border-line p-4">
                  <QRCodeSVG value={url} size={260} fgColor="#0B2B3C" bgColor="#FFFFFF" level="M" />
                </div>
                <p className="mt-4 font-mono text-[26px] font-bold tracking-[2px] text-deep">{entry.code}</p>
                <p className="mt-2 text-body text-ink">
                  {prod.name} · {entry.freq}×1 sehari · {entry.days} hari
                </p>
                <p className="mt-6 rounded-input bg-tint px-4 py-3 text-small text-ink-2">
                  Tanpa login, tanpa nama. Habiskan obat meski sudah merasa baik.
                </p>
              </div>
            </div>
          )
        }
      >
        <div className="space-y-4 px-5 py-5">
          <div className="flex items-center gap-3 rounded-card bg-tint p-4">
            <CheckCircle2 size={28} className="shrink-0 text-mid" />
            <div>
              <p className="text-h2 text-deep">QR siap diberikan</p>
              <p className="text-small text-ink-2">Entri CEGAH tersimpan dan masuk ke dasbor.</p>
            </div>
          </div>

          <div className="card flex flex-col items-center p-5">
            <div ref={qrBoxRef} className="rounded-input border border-line p-3">
              <QRCodeSVG value={url} size={188} fgColor="#0B2B3C" bgColor="#FFFFFF" level="M" />
            </div>
            <p className="mt-3 font-mono text-[22px] font-bold tracking-[2px] text-deep">{entry.code}</p>
            <p className="mt-1 text-center text-small text-ink-2">Berisi tautan halaman warga: pengingat + lokasi pengembalian</p>
          </div>

          <div className="card divide-y divide-line">
            {[
              ['Obat', `${prod.name} (${prod.active} ${prod.strength})`],
              ['Diserahkan', `${entry.qtyGiven} ${prod.unit}`],
              ['Aturan pakai', `${entry.freq}×1 sehari`],
              ['Lama terapi', `${entry.days} hari`],
              ['Konseling', '3/3 poin disampaikan'],
            ].map(([k, v]) => (
              <div key={k} className="flex justify-between gap-4 px-4 py-3 text-small">
                <span className="text-ink-2">{k}</span>
                <span className="text-right font-medium text-ink">{v}</span>
              </div>
            ))}
          </div>

          <div className="space-y-2.5">
            <Button variant="gradient" block icon={<Maximize2 size={18} />} onClick={() => setPatientView(true)}>
              Tampilkan ke pasien
            </Button>
            <div className="grid grid-cols-2 gap-2">
              <Button
                variant="secondary"
                size="sm"
                block
                icon={<Printer size={17} />}
                onClick={() => {
                  const svgHtml = qrBoxRef.current?.innerHTML ?? '';
                  printCegahReceipt(entry, prod, svgHtml, url);
                }}
              >
                Cetak struk QR
              </Button>
              <Button
                variant="secondary"
                size="sm"
                block
                icon={<Share2 size={17} />}
                onClick={async () => {
                  if (navigator.share) {
                    try {
                      await navigator.share({
                        title: `Pengingat Obat SISA (${entry.code})`,
                        text: `Jadwal minum ${prod.name} (${entry.freq}x1 sehari, ${entry.days} hari)`,
                        url,
                      });
                      return;
                    } catch {
                      // user dibatalkan atau lanjut salin clipboard
                    }
                  }
                  if (navigator.clipboard?.writeText) {
                    await navigator.clipboard.writeText(url);
                    showToast('Tautan pengingat warga disalin');
                  }
                }}
              >
                Bagikan link
              </Button>
            </div>
            <button
              type="button"
              onClick={() => nav(wargaPath(entry))}
              className="inline-flex h-10 w-full items-center justify-center gap-1.5 rounded-btn border border-line bg-surface px-3 text-small font-medium text-deep transition active:bg-tint"
            >
              <ExternalLink size={15} className="text-mid" />
              Buka halaman pengingat warga ({entry.code})
            </button>
          </div>
        </div>
      </Screen>
    );
  }

  // ——— Langkah 1: pilih obat ———
  if (step === 0) {
    const ab = list.filter((p) => p.antibiotic);
    const other = list.filter((p) => !p.antibiotic);
    return (
      <Screen header={header} mainClassName="pb-6">
        <Stepper steps={STEPS} current={0} />
        <div className="px-5 pt-4">
          <label htmlFor="cari" className="sr-only">
            Cari obat
          </label>
          <div className="relative">
            <Search size={18} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-ink-3" />
            <input
              id="cari"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Cari nama dagang atau zat aktif"
              className="input pl-10"
            />
          </div>
        </div>
        {ab.length > 0 && (
          <>
            <p className="px-5 pb-2 pt-4 text-label text-ink-2">ANTIBIOTIK</p>
            <div className="card mx-5 divide-y divide-line overflow-hidden">
              {ab.map((p) => (
                <ProductItem key={p.id} p={p} onPick={() => pick(p)} selected={product?.id === p.id} />
              ))}
            </div>
          </>
        )}
        {other.length > 0 && (
          <>
            <p className="px-5 pb-2 pt-5 text-label text-ink-2">OBAT LAIN</p>
            <div className="card mx-5 divide-y divide-line overflow-hidden">
              {other.map((p) => (
                <ProductItem key={p.id} p={p} onPick={() => pick(p)} selected={product?.id === p.id} />
              ))}
            </div>
          </>
        )}
        {list.length === 0 && <p className="px-5 pt-8 text-center text-small text-ink-2">Obat tidak ditemukan.</p>}
      </Screen>
    );
  }

  // ——— Langkah 2: jumlah & aturan pakai ———
  if (step === 1 && product) {
    return (
      <Screen
        header={header}
        footer={
          <Button block disabled={qtyN <= 0 || daysN <= 0} onClick={() => setStep(2)}>
            Lanjut ke konseling
          </Button>
        }
      >
        <Stepper steps={STEPS} current={1} />
        <div className="space-y-5 px-5 py-5">
          <div className="card flex items-center gap-3 p-4">
            <div className="min-w-0 flex-1">
              <p className="text-h2 text-deep">{product.name}</p>
              <p className="text-small text-ink-2">
                {product.active} · {product.strength} · {product.form}
              </p>
            </div>
            <button type="button" onClick={() => setStep(0)} className="h-11 px-2 text-small font-semibold text-mid">
              Ganti
            </button>
          </div>

          <div>
            <p className="mb-1.5 text-label text-ink-2">Aturan pakai (sehari)</p>
            <div className="grid grid-cols-4 gap-2">
              {[1, 2, 3, 4].map((f) => (
                <button
                  key={f}
                  type="button"
                  aria-pressed={freq === f}
                  onClick={() => setFreq(f)}
                  className={cx(
                    'h-12 rounded-btn border-[1.5px] text-[15px] font-semibold transition duration-200',
                    freq === f ? 'border-mid bg-mid text-white' : 'border-line bg-card text-ink-2 active:bg-tint',
                  )}
                >
                  {f}×1
                </button>
              ))}
            </div>
          </div>

          <NumberField label="Lama terapi" value={days} onChange={setDays} unit="hari" min={1} max={90} />
          <NumberField
            label="Jumlah diserahkan"
            value={qtyValue}
            onChange={(v) => {
              setQtyTouched(true);
              setQty(v);
            }}
            unit={product.unit}
            min={0}
          />

          <div className="card p-4">
            <p className="text-label text-ink-2">Jumlah seharusnya (dihitung otomatis)</p>
            <p className="mt-1 text-body text-ink">
              frekuensi × hari = {freq} × {daysN} ={' '}
              <b className="text-deep">
                {needed} {product.unit}
              </b>
            </p>
            {mismatch ? (
              <div className="mt-3 flex items-start gap-2 rounded-input bg-warn-bg p-3 text-small text-ink">
                <TriangleAlert size={18} className="mt-0.5 shrink-0 text-warn" />
                Jumlah berbeda dari kebutuhan terapi. Pastikan sesuai resep.
              </div>
            ) : (
              <div className="mt-3 flex items-center gap-2 rounded-input bg-tint p-3 text-small text-ink">
                <CheckCircle2 size={18} className="shrink-0 text-ok" />
                Sesuai kebutuhan terapi.
              </div>
            )}
          </div>
        </div>
      </Screen>
    );
  }

  // ——— Langkah 3: konseling ———
  const allChecked = checks.every(Boolean);
  return (
    <Screen
      header={header}
      footer={
        <Button block variant="gradient" disabled={!allChecked} onClick={issue}>
          Terbitkan QR
        </Button>
      }
    >
      <Stepper steps={STEPS} current={2} />
      <div className="space-y-4 px-5 py-5">
        <div>
          <h2 className="text-h2 text-deep">Checklist konseling</h2>
          <p className="text-small text-ink-2">Sampaikan ke pasien, lalu centang. Wajib semua.</p>
        </div>
        <div className="space-y-3">
          {COUNSELING.map((c, i) => (
            <button
              key={c}
              type="button"
              role="checkbox"
              aria-checked={checks[i]}
              onClick={() => setChecks((cs) => cs.map((v, j) => (j === i ? !v : v)))}
              className={cx(
                'flex w-full items-start gap-3 rounded-card border-[1.5px] bg-card p-4 text-left transition duration-200',
                checks[i] ? 'border-mid bg-tint' : 'border-line',
              )}
            >
              <span
                className={cx(
                  'mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-md border-2 transition duration-200',
                  checks[i] ? 'border-mid bg-mid text-white' : 'border-ink-3 bg-card',
                )}
              >
                {checks[i] && <Check size={16} strokeWidth={3} />}
              </span>
              <span className="text-body text-ink">“{c}”</span>
            </button>
          ))}
        </div>
        <p className="text-center text-small text-ink-2">{checks.filter(Boolean).length} dari 3 poin disampaikan</p>
      </div>
    </Screen>
  );
}
