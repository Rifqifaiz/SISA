import { useRef, useState } from 'react';
import { useLocation, useNavigate, useParams } from 'react-router-dom';
import { QRCodeSVG } from 'qrcode.react';
import { ExternalLink, FileText, Gift, Lock, Package, Printer, Recycle, TriangleAlert } from 'lucide-react';
import { AppHeader, PillarChip, Screen } from '../../components/Screen';
import { Button } from '../../components/Button';
import { RiskBadge } from '../../components/RiskBadge';
import { Sheet } from '../../components/Sheet';
import { OlahFlow } from '../../components/OlahFlow';
import { PackIllustration } from '../../components/PackIllustration';
import { entryRisk, entryTitle } from '../../components/EntryRow';
import { productById } from '../../data/products';
import { CONTAINERS, RULES_NOTE, classifyAtc } from '../../data/rules';
import { fmtDateLong, fmtKg, fmtTime } from '../../lib/format';
import { isAntibioticEntry } from '../../lib/stats';
import { wargaPath, wargaUrl } from '../../lib/qr';
import { printCegahReceipt } from '../../lib/printReport';
import { tokenForEntry, useSisa } from '../../store/SisaContext';
import { buildPointQrPayload } from '../warga/PoinSisa';

function Rows({ rows }: { rows: [string, string][] }) {
  return (
    <div className="card divide-y divide-line">
      {rows.map(([k, v]) => (
        <div key={k} className="flex justify-between gap-4 px-4 py-3 text-small">
          <span className="shrink-0 text-ink-2">{k}</span>
          <span className="text-right font-medium text-ink">{v}</span>
        </div>
      ))}
    </div>
  );
}

export default function EntryDetail() {
  const { id } = useParams();
  const { search } = useLocation();
  const nav = useNavigate();
  const { entries } = useSisa();
  const qrBoxRef = useRef<HTMLDivElement | null>(null);
  const [showPointQr, setShowPointQr] = useState(() => new URLSearchParams(search).get('qrpoin') === '1');
  const e = entries.find((x) => x.id === id);
  const header = <AppHeader title="Detail entri" back="/apoteker/riwayat" />;

  if (!e) {
    return (
      <Screen header={header}>
        <p className="px-5 pt-10 text-center text-body text-ink-2">Entri tidak ditemukan (mungkin data demo sudah di-reset).</p>
      </Screen>
    );
  }

  const risk = entryRisk(e);
  const when = `${fmtDateLong(new Date(e.date))}, ${fmtTime(e.date)}`;
  const pointToken = tokenForEntry(e);

  return (
    <Screen
      header={header}
      overlay={
        showPointQr &&
        pointToken && (
          <Sheet title="QR Klaim Poin SISA Warga" onClose={() => setShowPointQr(false)}>
            <div className="flex flex-col items-center text-center">
              <span className="rounded-full bg-tint px-3 py-1 text-label font-semibold text-mid">
                +{pointToken.points} Poin · Pilar {pointToken.pillar}
              </span>
              <div className="mt-4 rounded-card border border-line bg-card p-3.5">
                <QRCodeSVG
                  value={buildPointQrPayload(pointToken.code, pointToken.points, pointToken.pillar)}
                  size={184}
                  fgColor="#0B2B3C"
                  bgColor="#FFFFFF"
                  level="M"
                />
              </div>
              <p className="mt-3 font-mono text-[22px] font-bold tracking-[2px] text-deep">{pointToken.code}</p>
              <p className="mt-1 text-small text-ink-2">
                Warga dapat memindai QR ini atau mengetik kode di menu <b>Warga → Poin</b> untuk mengklaim{' '}
                <b>+{pointToken.points} poin</b> tanpa nama/nomor telepon.
              </p>
              <div className="mt-4 grid w-full grid-cols-2 gap-2">
                <Button variant="secondary" size="sm" onClick={() => nav('/warga/SISA-CONTOH/poin')}>
                  Buka Poin Warga
                </Button>
                <Button size="sm" onClick={() => setShowPointQr(false)}>
                  Selesai
                </Button>
              </div>
            </div>
          </Sheet>
        )
      }
    >
      <div className="space-y-4 px-5 py-5">
        <section className="card p-4">
          <div className="flex items-center gap-2">
            <PillarChip pillar={e.pillar} />
            {e.isUser && <span className="rounded-full bg-tint-2 px-2 py-0.5 text-label text-mid">Dicatat di demo</span>}
          </div>
          <div className="mt-2.5 flex items-center gap-3">
            {e.pillar !== 'OLAH' && (
              <PackIllustration
                product={
                  e.pillar === 'PILAH'
                    ? productById(e.productId) ?? {
                        id: e.productId,
                        name: e.name,
                        active: e.active,
                        strength: e.strength,
                        form: e.form,
                        unit: 'tablet',
                        atc: e.atc,
                        antibiotic: e.atc.startsWith('J01'),
                        group: '',
                        defaultFreq: 3,
                        defaultDays: 5,
                      }
                    : productById(e.productId) ?? {
                        id: e.productId,
                        name: entryTitle(e),
                        active: '',
                        strength: '',
                        form: 'Kapsul',
                        unit: 'kapsul',
                        atc: 'J01',
                        antibiotic: true,
                        group: '',
                        defaultFreq: 3,
                        defaultDays: 5,
                      }
                }
                customTradeName={e.pillar === 'PILAH' ? e.name : undefined}
                className="h-14 w-16 shrink-0 border border-line"
              />
            )}
            <div className="min-w-0 flex-1">
              <div className="flex items-start justify-between gap-2">
                <h2 className="text-h1 text-deep">{entryTitle(e)}</h2>
                {risk && <RiskBadge risk={risk} size="md" />}
              </div>
              <p className="mt-0.5 text-small text-ink-2">{when}</p>
            </div>
          </div>
        </section>

        {e.pillar === 'PILAH' && (
          <>
            <Rows
              rows={[
                ...(e.packagingType ? ([['Jenis kemasan', e.packagingType]] as [string, string][]) : []),
                ['Zat aktif', e.active],
                ['Kekuatan / bentuk', `${e.strength} · ${e.form}`],
                ['Golongan ATC', `${e.atc} · ${classifyAtc(e.atc).atcLabel}`],
                ['Nomor bets', e.batch],
                ['Kedaluwarsa', `${e.expiry} · ${e.expired ? 'sudah lewat' : 'belum lewat'}`],
                ['Diterima / sisa', `${e.qtyReceived ?? '—'} / ${e.qtyLeft}`],
                ['Alasan', e.reason],
                ['Kecamatan', `${e.kecamatan}, ${e.region}`],
                ['QR SISA', e.qrCode ?? '—'],
              ]}
            />
            <section className="card space-y-2 p-4">
              <p className="text-label text-ink-2">Jalur</p>
              <div className={`flex items-center gap-3 rounded-input p-3 text-white ${e.risk === 'Tinggi' ? 'bg-deep' : 'bg-mid'}`}>
                <Package size={20} />
                <p className="text-small font-semibold">{CONTAINERS[e.container].full}</p>
              </div>
              <div className="flex items-center gap-3 rounded-input bg-tint p-3">
                <Recycle size={20} className="text-mid" />
                <p className="text-small font-medium text-ink">Dus & brosur → Wadah Daur Ulang</p>
              </div>
              {isAntibioticEntry(e) && e.qtyReceived && e.qtyLeft / e.qtyReceived >= 0.5 && (
                <div className="flex gap-2 rounded-input bg-warn-bg p-3 text-small text-ink">
                  <TriangleAlert size={16} className="mt-0.5 shrink-0 text-warn" />
                  Sisa besar: indikasi terapi tidak dituntaskan.
                </div>
              )}
              <p className="text-small font-medium text-ink">Interpretasi sisa adalah indikasi, bukan diagnosis.</p>
              <p className="text-small text-ink-2">{RULES_NOTE}</p>
            </section>
            {pointToken && (
              <Button variant="secondary" block icon={<Gift size={18} />} onClick={() => setShowPointQr(true)}>
                Tampilkan QR +{pointToken.points} Poin SISA untuk Warga
              </Button>
            )}
            {e.reason === 'Efek samping' && (
              <Button
                variant="secondary"
                block
                icon={<FileText size={18} />}
                onClick={() => nav(`/segera/efek-samping?entry=${e.id}`)}
              >
                Buka Draf Laporan Efek Samping (MESO)
              </Button>
            )}
            <div className="flex gap-3 rounded-card bg-tint p-4">
              <Lock size={18} className="mt-0.5 shrink-0 text-mid" />
              <p className="text-small text-ink-2">Tanpa nama dan nomor telepon. Foto tidak disimpan.</p>
            </div>
          </>
        )}

        {e.pillar === 'CEGAH' && (() => {
          const p = productById(e.productId);
          const needed = e.freq * e.days;
          const url = wargaUrl(e);
          return (
            <>
              <section className="card flex flex-col items-center p-5">
                <div ref={qrBoxRef} className="rounded-input border border-line p-2.5">
                  <QRCodeSVG value={url} size={168} fgColor="#0B2B3C" bgColor="#FFFFFF" level="M" />
                </div>
                <p className="mt-3 font-mono text-[20px] font-bold tracking-[2px] text-deep">{e.code}</p>
              </section>
              <Rows
                rows={[
                  ['Obat', p ? `${p.name} (${p.active} ${p.strength})` : '—'],
                  ['Golongan', p ? `${p.atc} · ${p.group}` : '—'],
                  ['Diserahkan', `${e.qtyGiven} ${p?.unit ?? ''}`],
                  ['Aturan pakai', `${e.freq}×1 sehari`],
                  ['Lama terapi', `${e.days} hari (kebutuhan ${needed})`],
                  ['Konseling', '3/3 poin'],
                ]}
              />
              {p && (
                <div className="grid grid-cols-2 gap-2">
                  <Button
                    variant="secondary"
                    size="sm"
                    block
                    icon={<Printer size={16} />}
                    onClick={() => printCegahReceipt(e, p, qrBoxRef.current?.innerHTML ?? '', url)}
                  >
                    Cetak ulang QR
                  </Button>
                  <Button
                    variant="secondary"
                    size="sm"
                    block
                    icon={<ExternalLink size={16} />}
                    onClick={() => nav(wargaPath(e))}
                  >
                    Halaman warga
                  </Button>
                </div>
              )}
              {e.qtyGiven !== needed && (
                <div className="flex gap-2 rounded-input bg-warn-bg p-3 text-small text-ink">
                  <TriangleAlert size={16} className="mt-0.5 shrink-0 text-warn" />
                  Jumlah berbeda dari kebutuhan terapi. Pastikan sesuai resep.
                </div>
              )}
              {p && (
                <p className="text-small text-ink-2">Risiko {classifyAtc(p.atc).risk} menurut tabel aturan ATC.</p>
              )}
            </>
          );
        })()}

        {e.pillar === 'OLAH' && (
          <>
            <Rows
              rows={[
                ['Berat', fmtKg(e.weightKg, 3)],
                ['Jumlah lembar', e.sheets ? String(e.sheets) : '—'],
                ['Sumber', e.source],
              ]}
            />
            {pointToken && (
              <Button variant="secondary" block icon={<Gift size={18} />} onClick={() => setShowPointQr(true)}>
                Tampilkan QR +{pointToken.points} Poin SISA untuk Warga
              </Button>
            )}
            <OlahFlow />
          </>
        )}
      </div>
    </Screen>
  );
}
