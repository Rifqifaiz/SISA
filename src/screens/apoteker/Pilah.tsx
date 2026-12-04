import { useEffect, useMemo, useRef, useState, type ChangeEvent, type ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Camera,
  CheckCircle2,
  FileText,
  Lock,
  Package,
  QrCode,
  Recycle,
  ScanBarcode,
  Sparkles,
  Trash2,
  TriangleAlert,
  X,
} from 'lucide-react';
import { AppHeader, PillarChip, Screen } from '../../components/Screen';
import { Stepper } from '../../components/Stepper';
import { Button } from '../../components/Button';
import { NumberField } from '../../components/NumberField';
import { RiskBadge } from '../../components/RiskBadge';
import { Sheet } from '../../components/Sheet';
import { ConfidenceField, type Confidence } from '../../components/ConfidenceField';
import { PackIllustration } from '../../components/PackIllustration';
import {
  AI_FIELD_LABELS,
  PRODUCTS,
  SAMPLE_PHOTOS,
  productByActive,
  productById,
  type AiFieldKey,
  type Product,
  type SamplePhoto,
} from '../../data/products';
import { CONTAINERS, RULES_NOTE, classifyAtc } from '../../data/rules';
import { KECAMATAN, OWN_PHARMACY } from '../../data/pharmacies';
import { SECONDARY_KG, estimatePrimaryKg, expiryIsPast } from '../../data/seed';
import { cx, fmtDateShort } from '../../lib/format';
import { useSisa } from '../../store/SisaContext';
import { REASONS, type CegahEntry, type PilahEntry, type Reason } from '../../types';

type Phase = 'camera' | 'reading' | 'form' | 'questions' | 'result';
type Source = 'contoh' | 'barcode' | 'kamera';

const STEPS = ['Foto kemasan', 'Periksa hasil AI', 'Tanya warga', 'Klasifikasi'];
const PHASE_STEP: Record<Phase, number> = { camera: 0, reading: 0, form: 1, questions: 2, result: 3 };
const FIELD_ORDER: AiFieldKey[] = ['name', 'active', 'strength', 'form', 'batch', 'expiry'];
const SOURCE_LABEL: Record<Source, string> = {
  contoh: 'Dari foto contoh',
  barcode: 'Dari barcode 2D',
  kamera: 'Dari kamera',
};

interface Reading {
  product: Product;
  glossy: boolean;
  source: Source;
  values: Record<AiFieldKey, string>;
  confidence: Record<AiFieldKey, Confidence>;
  hints: Partial<Record<AiFieldKey, string>>;
}

function readingFromSample(s: SamplePhoto, source: Source): Reading {
  const product = productById(s.productId)!;
  const values: Record<AiFieldKey, string> = {
    name: product.name,
    active: product.active,
    strength: product.strength,
    form: product.form,
    batch: s.batch,
    expiry: s.expiry,
  };
  const confidence = Object.fromEntries(
    FIELD_ORDER.map((k) => [k, s.uncertain[k] ? 'periksa' : 'yakin']),
  ) as Record<AiFieldKey, Confidence>;
  return { product, glossy: Boolean(s.glossy), source, values, confidence, hints: s.uncertain };
}

function readingFromBarcode(): Reading {
  const product = PRODUCTS[Math.floor(Math.random() * PRODUCTS.length)];
  const now = new Date();
  const exp = new Date(now.getFullYear(), now.getMonth() + Math.floor(Math.random() * 30) - 6, 1);
  const pad = (n: number) => String(n).padStart(2, '0');
  const values: Record<AiFieldKey, string> = {
    name: product.name,
    active: product.active,
    strength: product.strength,
    form: product.form,
    batch: `${product.name.slice(0, 3).toUpperCase()}${pad(exp.getFullYear() % 100)}${pad(exp.getMonth() + 1)}X`,
    expiry: `${pad(exp.getMonth() + 1)}/${exp.getFullYear()}`,
  };
  const confidence = Object.fromEntries(FIELD_ORDER.map((k) => [k, 'yakin'])) as Record<AiFieldKey, Confidence>;
  return { product, glossy: false, source: 'barcode', values, confidence, hints: {} };
}

function Viewfinder({ children, scanning = true, caption }: { children?: ReactNode; scanning?: boolean; caption?: string }) {
  const corner = 'absolute h-8 w-8 border-light';
  return (
    <div className="relative aspect-[16/11] w-full overflow-hidden rounded-card bg-deep">
      {children}
      <span className={cx(corner, 'left-4 top-4 rounded-tl-lg border-l-[3px] border-t-[3px]')} />
      <span className={cx(corner, 'right-4 top-4 rounded-tr-lg border-r-[3px] border-t-[3px]')} />
      <span className={cx(corner, 'bottom-4 left-4 rounded-bl-lg border-b-[3px] border-l-[3px]')} />
      <span className={cx(corner, 'bottom-4 right-4 rounded-br-lg border-b-[3px] border-r-[3px]')} />
      {scanning && (
        <span
          aria-hidden
          className="absolute left-6 right-6 h-0.5 animate-scan rounded-full bg-light shadow-[0_0_12px_2px_rgba(95,211,188,0.7)]"
        />
      )}
      {caption && (
        <span className="absolute bottom-4 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full border border-white/[0.18] bg-deep/80 px-3 py-1 text-label text-white">
          {caption}
        </span>
      )}
    </div>
  );
}

export default function Pilah() {
  const nav = useNavigate();
  const { entries, addEntry, showToast } = useSisa();
  const [phase, setPhase] = useState<Phase>('camera');
  const [reading, setReading] = useState<Reading | null>(null);
  const [photoUrl, setPhotoUrl] = useState<string | null>(null);
  const [touched, setTouched] = useState<Partial<Record<AiFieldKey, boolean>>>({});
  const [qtyReceived, setQtyReceived] = useState('');
  const [qtyLeft, setQtyLeft] = useState('');
  const [reason, setReason] = useState<Reason | null>(null);
  const [qrCode, setQrCode] = useState<string | null>(null);
  const [kecamatan, setKecamatan] = useState(OWN_PHARMACY.kecamatan);
  const [qrSheet, setQrSheet] = useState(false);
  const timer = useRef<number | undefined>(undefined);
  const photoRef = useRef<string | null>(null);

  useEffect(
    () => () => {
      window.clearTimeout(timer.current);
      if (photoRef.current) URL.revokeObjectURL(photoRef.current);
    },
    [],
  );

  const start = (r: Reading, url: string | null = null) => {
    setReading(r);
    setTouched({});
    setPhotoUrl(url);
    photoRef.current = url;
    setPhase('reading');
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => {
      // Privasi: foto dihapus setelah dibaca.
      if (photoRef.current) URL.revokeObjectURL(photoRef.current);
      photoRef.current = null;
      setPhotoUrl(null);
      setPhase('form');
    }, 1700);
  };

  const onCamera = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const sample = SAMPLE_PHOTOS[Math.floor(Math.random() * SAMPLE_PHOTOS.length)];
    start(readingFromSample(sample, 'kamera'), URL.createObjectURL(file));
  };

  const setField = (k: AiFieldKey, v: string) => {
    if (!reading) return;
    setReading({ ...reading, values: { ...reading.values, [k]: v } });
    setTouched((t) => ({ ...t, [k]: true }));
  };

  // Klasifikasi deterministik dari tabel ATC (bukan AI).
  const matched = reading ? productByActive(reading.values.active) ?? reading.product : null;
  const cls = matched ? classifyAtc(matched.atc) : null;
  const received = qtyReceived === '' ? null : Number(qtyReceived);
  const left = qtyLeft === '' ? NaN : Number(qtyLeft);
  const leftTooBig = received !== null && Number.isFinite(left) && left > received;
  const pct = received && Number.isFinite(left) ? Math.round((left / received) * 100) : null;
  const largeLeftover = Boolean(matched?.antibiotic && pct !== null && pct >= 50);
  const expired = reading ? expiryIsPast(reading.values.expiry, new Date()) : false;
  const needCheck = reading ? FIELD_ORDER.filter((k) => reading.confidence[k] === 'periksa' && !touched[k]).length : 0;

  const cegahList = useMemo(
    () => entries.filter((e): e is CegahEntry => e.pillar === 'CEGAH').slice(0, 6),
    [entries],
  );

  const save = (next = '/apoteker') => {
    if (!reading || !matched || !cls || !reason || !Number.isFinite(left)) return;
    const e: PilahEntry = {
      id: `u-${Date.now()}`,
      pillar: 'PILAH',
      date: new Date().toISOString(),
      region: OWN_PHARMACY.region,
      kecamatan,
      pharmacyId: OWN_PHARMACY.id,
      pharmacyName: OWN_PHARMACY.name,
      productId: matched.id,
      name: reading.values.name,
      active: reading.values.active,
      strength: reading.values.strength,
      form: reading.values.form,
      batch: reading.values.batch,
      expiry: reading.values.expiry,
      expired,
      atc: matched.atc,
      risk: cls.risk,
      container: cls.container,
      qtyReceived: received,
      qtyLeft: left,
      reason,
      primaryKg: estimatePrimaryKg(matched, left),
      secondaryKg: SECONDARY_KG,
      qrCode: qrCode ?? undefined,
      checkedFields: Object.keys(touched).length,
    };
    addEntry(e);
    showToast('Tersimpan · ±30 detik');
    nav(next);
  };

  const back = () => {
    if (phase === 'form' || phase === 'reading') setPhase('camera');
    else if (phase === 'questions') setPhase('form');
    else if (phase === 'result') setPhase('questions');
    else nav('/apoteker');
  };

  const header = <AppHeader title="Catat Obat Sisa" chip={<PillarChip pillar="PILAH" />} onBack={back} />;
  const stepper = <Stepper steps={STEPS} current={PHASE_STEP[phase]} />;

  // ——— 1. Kamera simulasi ———
  if (phase === 'camera') {
    return (
      <Screen header={header}>
        {stepper}
        <div className="px-5 pb-6 pt-4">
          <Viewfinder caption="Arahkan ke kemasan atau barcode 2D">
            <div className="absolute inset-0 grid place-items-center">
              <Camera size={44} className="text-white/40" strokeWidth={1.5} />
            </div>
          </Viewfinder>

          <div className="mt-3 grid grid-cols-1 gap-2">
            <label className="inline-flex h-11 cursor-pointer items-center justify-center gap-2 rounded-btn border-[1.5px] border-mid bg-card px-3 text-[14px] font-semibold text-mid transition active:bg-tint">
              <Camera size={18} strokeWidth={2} />
              Gunakan kamera
              <input type="file" accept="image/*" capture="environment" className="sr-only" onChange={onCamera} />
            </label>
            <Button variant="secondary" size="sm" block icon={<ScanBarcode size={18} />} onClick={() => start(readingFromBarcode())}>
              Pindai barcode 2D
            </Button>
          </div>

          <h2 className="mt-6 text-h2 text-deep">Foto contoh</h2>
          <p className="text-small text-ink-2">Ketuk salah satu untuk mensimulasikan foto kemasan.</p>
          <div className="mt-3 grid grid-cols-4 gap-2">
            {SAMPLE_PHOTOS.map((s) => {
              const p = productById(s.productId)!;
              return (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => start(readingFromSample(s, 'contoh'))}
                  className="card flex flex-col items-center px-1 pb-2 pt-1 transition duration-200 active:shadow-lift"
                >
                  <PackIllustration product={p} glossy={s.glossy} className="h-14 w-full" />
                  <span className="mt-1 w-full truncate text-center text-[11px] font-medium leading-4 text-ink">{p.name}</span>
                </button>
              );
            })}
          </div>
        </div>
      </Screen>
    );
  }

  // ——— 2. AI membaca… ———
  if (phase === 'reading' && reading) {
    return (
      <Screen header={header}>
        {stepper}
        <div className="px-5 pb-6 pt-4">
          <Viewfinder caption="AI membaca…">
            {photoUrl ? (
              <img src={photoUrl} alt="Foto kemasan" className="absolute inset-0 h-full w-full object-cover" />
            ) : (
              <div className="absolute inset-0 grid place-items-center bg-tint">
                <PackIllustration product={reading.product} glossy={reading.glossy} className="h-[78%] w-[78%]" />
              </div>
            )}
          </Viewfinder>
          <div className="mt-5 flex items-center gap-2 text-body font-medium text-deep" role="status">
            <Sparkles size={18} className="text-mid" /> AI membaca kemasan…
          </div>
          <div className="mt-4 space-y-4" aria-hidden>
            {FIELD_ORDER.map((k) => (
              <div key={k}>
                <div className="skeleton h-3 w-24" />
                <div className="skeleton mt-2 h-12 w-full" />
              </div>
            ))}
          </div>
        </div>
      </Screen>
    );
  }

  if (!reading || !matched || !cls) return null;

  // ——— 3. Formulir hasil AI ———
  if (phase === 'form') {
    return (
      <Screen
        header={header}
        footer={
          <Button block icon={<CheckCircle2 size={18} />} onClick={() => setPhase('questions')}>
            Saya sudah memeriksa
          </Button>
        }
      >
        {stepper}
        <div className="space-y-4 px-5 pb-6 pt-4">
          <div className="card flex items-center gap-3 p-3">
            <div className="grid h-16 w-20 shrink-0 place-items-center rounded-input bg-tint">
              <PackIllustration product={reading.product} glossy={reading.glossy} className="h-14 w-[72px]" />
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-h2 text-deep">Hasil bacaan AI</p>
              <div className="mt-1 flex flex-wrap gap-1.5">
                <span className="rounded-full bg-tint px-2 py-0.5 text-[11px] font-medium text-mid">{SOURCE_LABEL[reading.source]}</span>
                {reading.source !== 'barcode' && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-tint px-2 py-0.5 text-[11px] font-medium text-ink-2">
                    <Trash2 size={11} /> Foto sudah dihapus
                  </span>
                )}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 rounded-card bg-deep p-4 text-white">
            <Sparkles size={20} className="shrink-0 text-light" />
            <p className="text-body font-medium">AI membantu membaca, apoteker yang memutuskan.</p>
          </div>

          <div className="flex items-center justify-between gap-3 text-small">
            <span className="text-ink-2">Ketuk kolom untuk mengoreksi.</span>
            {needCheck > 0 ? (
              <span className="shrink-0 rounded-full bg-warn-bg px-2 py-0.5 text-label text-ink ring-1 ring-inset ring-warn">
                {needCheck} perlu diperiksa
              </span>
            ) : (
              <span className="shrink-0 rounded-full bg-tint px-2 py-0.5 text-label text-mid">Semua siap</span>
            )}
          </div>

          <div className="card space-y-4 p-4">
            {FIELD_ORDER.map((k) => (
              <ConfidenceField
                key={k}
                label={AI_FIELD_LABELS[k]}
                value={reading.values[k]}
                confidence={reading.confidence[k]}
                touched={Boolean(touched[k])}
                hint={reading.hints[k]}
                onChange={(v) => setField(k, v)}
              />
            ))}
          </div>

          <div className="flex gap-3 rounded-card bg-tint p-4">
            <Lock size={18} className="mt-0.5 shrink-0 text-mid" />
            <p className="text-small text-ink-2">
              <b className="font-semibold text-ink">Tanpa nama dan nomor telepon. Foto dihapus setelah dibaca.</b> Yang disimpan: zat
              aktif, golongan, kekuatan, sisa/jumlah diterima, status kedaluwarsa, alasan, kecamatan, tanggal.
            </p>
          </div>
        </div>
      </Screen>
    );
  }

  // ——— 4. Pertanyaan ke warga ———
  if (phase === 'questions') {
    return (
      <Screen
        header={header}
        footer={
          <Button block disabled={!Number.isFinite(left) || !reason} onClick={() => setPhase('result')}>
            Lihat klasifikasi
          </Button>
        }
        overlay={
          qrSheet && (
            <Sheet title="Pilih QR SISA pasien" onClose={() => setQrSheet(false)}>
              <p className="-mt-2 mb-3 text-small text-ink-2">
                Simulasi pindai: pilih kode dari struk QR yang dibawa warga. Jumlah diterima terisi otomatis dari entri CEGAH.
              </p>
              <div className="divide-y divide-line overflow-hidden rounded-card border border-line">
                {cegahList.map((c) => {
                  const p = productById(c.productId);
                  return (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => {
                        setQtyReceived(String(c.qtyGiven));
                        setQrCode(c.code);
                        setQrSheet(false);
                      }}
                      className="flex w-full items-center gap-3 px-4 py-3 text-left active:bg-tint"
                    >
                      <QrCode size={22} className="shrink-0 text-mid" />
                      <span className="min-w-0 flex-1">
                        <span className="block font-mono text-[14px] font-semibold text-deep">{c.code}</span>
                        <span className="block truncate text-small text-ink-2">
                          {p?.name} · {c.qtyGiven} {p?.unit} · {fmtDateShort(c.date)}
                        </span>
                      </span>
                    </button>
                  );
                })}
              </div>
            </Sheet>
          )
        }
      >
        {stepper}
        <div className="space-y-4 px-5 pb-6 pt-4">
          <div className="flex items-center gap-3">
            <PackIllustration product={reading.product} className="h-10 w-12 shrink-0" />
            <p className="min-w-0 flex-1 truncate text-small text-ink-2">
              <b className="text-ink">{reading.values.name}</b> · {reading.values.active} {reading.values.strength}
            </p>
          </div>

          <section className="card space-y-3 p-4">
            <NumberField
              label="Berapa jumlah yang dulu diterima?"
              value={qtyReceived}
              onChange={(v) => {
                setQtyReceived(v);
                setQrCode(null);
              }}
              unit={matched.unit}
              placeholder="—"
            />
            {qrCode ? (
              <div className="flex items-center gap-2 rounded-input bg-tint px-3 py-2 text-small text-ink">
                <QrCode size={16} className="text-mid" />
                Terisi dari QR <b className="font-mono">{qrCode}</b>
                <button
                  type="button"
                  aria-label="Lepas QR"
                  onClick={() => setQrCode(null)}
                  className="ml-auto grid h-8 w-8 place-items-center rounded-full text-ink-2 active:bg-tint-2"
                >
                  <X size={16} />
                </button>
              </div>
            ) : (
              <Button variant="secondary" size="sm" block icon={<QrCode size={18} />} onClick={() => setQrSheet(true)}>
                Ada QR SISA
              </Button>
            )}
          </section>

          <section className="card p-4">
            <NumberField label="Berapa sisa sekarang?" value={qtyLeft} onChange={setQtyLeft} unit={matched.unit} placeholder="—" />
            {leftTooBig && (
              <p className="mt-2 flex items-center gap-1.5 text-small text-ink">
                <TriangleAlert size={14} className="text-warn" /> Sisa lebih besar dari jumlah diterima. Periksa kembali.
              </p>
            )}
          </section>

          <section className="card p-4">
            <p className="mb-2 text-label text-ink-2">Kenapa tidak dihabiskan?</p>
            <div className="grid grid-cols-2 gap-2">
              {REASONS.map((r) => (
                <button
                  key={r}
                  type="button"
                  aria-pressed={reason === r}
                  onClick={() => setReason(r)}
                  className={cx(
                    'min-h-[52px] rounded-btn border-[1.5px] px-3 text-[14px] font-medium transition duration-200',
                    reason === r ? 'border-mid bg-mid text-white' : 'border-line bg-card text-ink active:bg-tint',
                  )}
                >
                  {r}
                </button>
              ))}
            </div>
          </section>

          <section className="card p-4">
            <label htmlFor="kec" className="mb-1.5 block text-label text-ink-2">
              Kecamatan tempat tinggal (tanpa alamat)
            </label>
            <select id="kec" value={kecamatan} onChange={(e) => setKecamatan(e.target.value)} className="input">
              {KECAMATAN.Depok.map((k) => (
                <option key={k}>{k}</option>
              ))}
            </select>
          </section>
        </div>
      </Screen>
    );
  }

  // ——— 5. Kartu klasifikasi ———
  const container = CONTAINERS[cls.container];
  return (
    <Screen
      header={header}
      footer={
        <Button block variant="gradient" onClick={() => save()}>
          Simpan
        </Button>
      }
    >
      {stepper}
      <div className="space-y-4 px-5 pb-6 pt-4">
        <section className="card overflow-hidden">
          <div className="space-y-3 p-4">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="text-label text-ink-2">Kartu klasifikasi</p>
                <p className="text-h2 text-deep">{reading.values.name}</p>
                <p className="text-small text-ink-2">
                  {reading.values.active} · {reading.values.strength}
                </p>
              </div>
              <RiskBadge risk={cls.risk} size="md" />
            </div>
            <div className="rounded-input bg-surface p-3 text-small">
              <p className="text-ink-2">Golongan ATC</p>
              <p className="font-medium text-ink">
                <span className="font-mono">{matched.atc}</span> · {cls.atcLabel} ({matched.group})
              </p>
              <p className="mt-1 text-ink-2">
                Aturan: prefiks <span className="font-mono font-semibold text-ink">{cls.matchedPrefix ?? '—'}</span> →{' '}
                {cls.category} → Risiko {cls.risk}
              </p>
            </div>
          </div>

          <div className="border-t border-line p-4">
            <p className="mb-2 text-label text-ink-2">Instruksi wadah</p>
            <div className={cx('flex items-center gap-3 rounded-input p-3', cls.risk === 'Tinggi' ? 'bg-deep text-white' : 'bg-mid text-white')}>
              <span className="glass grid h-11 w-11 shrink-0 place-items-center rounded-full">
                <Package size={22} />
              </span>
              <p className="text-body font-semibold">{container.full}</p>
            </div>
          </div>

          <div className="space-y-2 border-t border-line p-4">
            <p className="text-label text-ink-2">Instruksi kemasan</p>
            <div className="flex items-center gap-3 rounded-input bg-tint p-3">
              <Recycle size={20} className="shrink-0 text-mid" />
              <p className="text-small font-medium text-ink">Pisahkan dus & brosur → Wadah Daur Ulang</p>
            </div>
            <div className="flex items-center gap-3 rounded-input bg-tint p-3">
              <Package size={20} className="shrink-0 text-mid" />
              <p className="text-small font-medium text-ink">Blister/botol tetap ikut wadah B3</p>
            </div>
          </div>

          <div className="space-y-2 border-t border-line p-4">
            {largeLeftover && (
              <div className="flex gap-2 rounded-input bg-warn-bg p-3 text-small text-ink">
                <TriangleAlert size={18} className="mt-0.5 shrink-0 text-warn" />
                <span>
                  <b className="font-semibold">Sisa besar ({pct}%): indikasi terapi tidak dituntaskan.</b>
                </span>
              </div>
            )}
            <p className="text-small font-medium text-ink">Interpretasi sisa adalah indikasi, bukan diagnosis.</p>
            <p className="text-small text-ink-2">{RULES_NOTE}</p>
          </div>
        </section>

        <section className="card divide-y divide-line">
          {[
            ['Sisa / diterima', `${left} / ${received ?? '—'} ${matched.unit}${pct !== null ? ` (${pct}%)` : ''}`],
            ['Alasan', reason ?? '—'],
            ['Kedaluwarsa', `${reading.values.expiry} · ${expired ? 'sudah lewat' : 'belum lewat'}`],
            ['Kecamatan', kecamatan],
            ['QR SISA', qrCode ?? 'Tidak ada'],
          ].map(([k, v]) => (
            <div key={k} className="flex justify-between gap-4 px-4 py-2.5 text-small">
              <span className="text-ink-2">{k}</span>
              <span className="text-right font-medium text-ink">{v}</span>
            </div>
          ))}
        </section>

        {reason === 'Efek samping' && (
          <Button variant="secondary" block icon={<FileText size={18} />} onClick={() => save('/segera/efek-samping')}>
            Simpan & buat draf laporan efek samping (pengembangan)
          </Button>
        )}
      </div>
    </Screen>
  );
}
