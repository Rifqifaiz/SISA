import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { CheckCircle2, PenTool, Recycle, Scale, Truck } from 'lucide-react';
import { Screen } from '../../components/Screen';
import { Button } from '../../components/Button';
import { ModalDialog } from '../../components/ModalDialog';
import { SignaturePad } from '../../components/SignaturePad';
import { COMPARTMENTS, type SealedBag } from '../../types';
import { cx, fmtDateShort, fmtKg } from '../../lib/format';
import { useSisa } from '../../store/SisaContext';
import { LokasiHeader } from './LokasiLayout';

export default function LokasiSerah() {
  const { activeLocationCode, sealedBags, confirmBagHandover, showToast } = useSisa();
  const nav = useNavigate();

  const [signingBag, setSigningBag] = useState<SealedBag | null>(null);
  const [signatureData, setSignatureData] = useState<string | null>(null);

  const readyBags = sealedBags.filter((b) => b.pointCode === activeLocationCode && b.stage === 'siap_jemput');
  const completedBags = sealedBags
    .filter((b) => b.pointCode === activeLocationCode && b.stage !== 'siap_jemput')
    .slice(0, 6);

  const handleConfirmSignature = () => {
    if (!signingBag) return;
    if (!signatureData) {
      showToast('Mohon bubuhkan tanda tangan digital pada kotak canvas terlebih dahulu', 'warn');
      return;
    }
    confirmBagHandover(signingBag.id, signatureData);
    showToast(`Serah terima ${signingBag.sealNumber} disahkan! Tersinkron ke Konsol & Portal PBF.`);
    setSigningBag(null);
    setSignatureData(null);
  };

  return (
    <Screen nav="lokasi" header={<LokasiHeader />}>
      <div className="space-y-4 px-4 pb-6 pt-3.5">
        {/* Daftar Kantong Siap Jemput */}
        <section className="space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-heading text-[16px] font-semibold text-deep">Kantong Siap Jemput</h2>
            <span className="rounded-full bg-tint px-2.5 py-0.5 text-[11px] font-semibold text-mid">
              {readyBags.length} kantong
            </span>
          </div>

          {readyBags.length === 0 ? (
            <div className="card space-y-2.5 p-4 text-center">
              <p className="text-small text-ink-2">
                Belum ada kantong baru berstatus siap jemput di titik <b>{activeLocationCode}</b>.
              </p>
              <Button size="sm" variant="secondary" icon={<Scale size={15} />} onClick={() => nav('/lokasi/segel')}>
                Segel &amp; timbang kantong dulu
              </Button>
            </div>
          ) : (
            readyBags.map((bag) => {
              const comp = COMPARTMENTS[bag.compartment];
              const isPaper = bag.compartment === 'C';
              return (
                <article key={bag.id} className="card space-y-2.5 p-3.5">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <span
                        className="grid h-9 w-9 shrink-0 place-items-center rounded-input font-heading text-[14px] font-bold text-white"
                        style={{ backgroundColor: comp.color }}
                      >
                        {bag.compartment}
                      </span>
                      <div>
                        <p className="font-mono text-[14px] font-bold text-deep">{bag.sealNumber}</p>
                        <p className="text-[11px] text-ink-2">
                          Berat lokasi: <b className="text-deep">{fmtKg(bag.locationWeightKg, 1)}</b> ·{' '}
                          {bag.durationSeconds} dtk
                        </p>
                      </div>
                    </div>
                    <span className="rounded-full bg-warn-bg px-2 py-0.5 text-[10px] font-semibold text-warn">
                      Siap jemput
                    </span>
                  </div>

                  <div
                    className={cx(
                      'flex items-center gap-2 rounded-input px-3 py-2 text-[11px] font-medium',
                      isPaper ? 'bg-compC-bg text-ok' : 'bg-tint text-deep',
                    )}
                  >
                    {isPaper ? (
                      <Recycle size={14} className="shrink-0" aria-hidden="true" />
                    ) : (
                      <Truck size={14} className="shrink-0 text-mid" aria-hidden="true" />
                    )}
                    <span>
                      Tujuan: <b>{isPaper ? 'Pendaur ulang kertas mitra' : 'Pengelola limbah B3 berizin'}</b> (
                      {bag.handlerName})
                    </span>
                  </div>

                  <Button
                    variant="gradient"
                    size="sm"
                    block
                    icon={<PenTool size={15} />}
                    onClick={() => {
                      setSigningBag(bag);
                      setSignatureData(null);
                    }}
                  >
                    Tanda tangan digital serah terima
                  </Button>
                </article>
              );
            })
          )}
        </section>

        {/* Riwayat Serah Terima di Lokasi Ini */}
        <section className="space-y-2">
          <h2 className="font-heading text-[15px] font-semibold text-deep">Riwayat Serah Terima Titik Ini</h2>
          <div className="space-y-2">
            {completedBags.map((bag) => {
              const comp = COMPARTMENTS[bag.compartment];
              return (
                <article key={bag.id} className="card flex items-center justify-between gap-3 p-3">
                  <div className="flex min-w-0 items-center gap-2.5">
                    <span
                      className="grid h-8 w-8 shrink-0 place-items-center rounded-input font-heading text-[12px] font-bold text-white"
                      style={{ backgroundColor: comp.color }}
                    >
                      {bag.compartment}
                    </span>
                    <div className="min-w-0">
                      <p className="truncate font-mono text-[13px] font-bold text-deep">{bag.sealNumber}</p>
                      <p className="truncate text-[11px] text-ink-2">
                        {fmtKg(bag.locationWeightKg, 1)} · {fmtDateShort(bag.handoverAt ?? bag.sealedAt)}
                      </p>
                    </div>
                  </div>
                  <div className="flex shrink-0 flex-col items-end gap-1">
                    <span className="inline-flex items-center gap-1 rounded-full bg-compC-bg px-2 py-0.5 text-[10px] font-semibold text-ok">
                      <CheckCircle2 size={11} aria-hidden="true" />
                      {bag.stage === 'selesai' ? 'Terekonsiliasi' : 'Dijemput'}
                    </span>
                    {bag.signatureDataUrl && (
                      <img
                        src={bag.signatureDataUrl}
                        alt={`Tanda tangan ${bag.sealNumber}`}
                        className="h-6 w-16 rounded border border-line bg-white object-contain"
                      />
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        </section>
      </div>

      {/* Modal Tanda Tangan Digital */}
      <ModalDialog
        open={Boolean(signingBag)}
        title="Tanda Tangan Digital Serah Terima"
        subtitle={
          signingBag
            ? `Segel ${signingBag.sealNumber} · ${fmtKg(signingBag.locationWeightKg, 1)} ke ${signingBag.handlerName}`
            : undefined
        }
        onClose={() => {
          setSigningBag(null);
          setSignatureData(null);
        }}
      >
        {signingBag && (
          <div className="space-y-3.5">
            <div className="rounded-input bg-surface p-3 text-[12px] text-ink-2">
              <p>
                <b>Jalur sah:</b>{' '}
                {signingBag.compartment === 'C'
                  ? 'Kantong C (dus & brosur) dijemput oleh pendaur ulang kertas mitra.'
                  : 'Kantong A/B dijemput langsung oleh pengelola limbah B3 berizin (SISA tidak memegang/mengangkut limbah B3).'}
              </p>
            </div>

            <SignaturePad onChange={setSignatureData} />

            <div className="grid grid-cols-2 gap-2.5 pt-1">
              <Button
                variant="secondary"
                size="sm"
                onClick={() => {
                  setSigningBag(null);
                  setSignatureData(null);
                }}
              >
                Batal
              </Button>
              <Button
                variant="gradient"
                size="sm"
                icon={<CheckCircle2 size={16} />}
                onClick={handleConfirmSignature}
              >
                Sahkan Serah Terima
              </Button>
            </div>
          </div>
        )}
      </ModalDialog>
    </Screen>
  );
}
