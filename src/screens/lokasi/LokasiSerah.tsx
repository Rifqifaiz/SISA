import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { CheckCircle2, PenTool, Scale } from 'lucide-react';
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

  const [tab, setTab] = useState<'siap' | 'riwayat'>('siap');
  const [signingBag, setSigningBag] = useState<SealedBag | null>(null);
  const [signatureData, setSignatureData] = useState<string | null>(null);

  const readyBags = sealedBags.filter((b) => b.pointCode === activeLocationCode && b.stage === 'siap_jemput');
  const completedBags = sealedBags
    .filter((b) => b.pointCode === activeLocationCode && b.stage !== 'siap_jemput')
    .slice(0, 8);

  const handleConfirmSignature = () => {
    if (!signingBag) return;
    if (!signatureData) {
      showToast('Bubuhkan tanda tangan digital terlebih dahulu', 'warn');
      return;
    }
    confirmBagHandover(signingBag.id, signatureData);
    showToast(`Serah terima ${signingBag.sealNumber} disahkan!`);
    setSigningBag(null);
    setSignatureData(null);
  };

  return (
    <Screen nav="lokasi" header={<LokasiHeader />}>
      <div className="space-y-4 px-4 pb-6 pt-4">
        <div role="tablist" aria-label="Status kantong" className="grid grid-cols-2 gap-1.5 rounded-btn bg-tint p-1">
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'siap'}
            onClick={() => setTab('siap')}
            className={cx(
              'min-h-[44px] rounded-input text-[13px] font-semibold transition',
              tab === 'siap' ? 'bg-card text-deep shadow-card' : 'text-ink-2',
            )}
          >
            Siap Jemput ({readyBags.length})
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'riwayat'}
            onClick={() => setTab('riwayat')}
            className={cx(
              'min-h-[44px] rounded-input text-[13px] font-semibold transition',
              tab === 'riwayat' ? 'bg-card text-deep shadow-card' : 'text-ink-2',
            )}
          >
            Riwayat ({completedBags.length})
          </button>
        </div>

        {tab === 'siap' ? (
          readyBags.length === 0 ? (
            <div className="card space-y-3 p-5 text-center">
              <p className="text-small text-ink-2">Belum ada kantong siap jemput di titik ini.</p>
              <Button size="sm" variant="secondary" icon={<Scale size={15} />} onClick={() => nav('/lokasi/segel')}>
                Segel &amp; timbang dulu
              </Button>
            </div>
          ) : (
            <div className="space-y-3">
              {readyBags.map((bag) => {
                const comp = COMPARTMENTS[bag.compartment];
                return (
                  <article key={bag.id} className="card space-y-3 p-4">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-3">
                        <span
                          className="grid h-9 w-9 shrink-0 place-items-center rounded-input font-heading text-[14px] font-bold text-white"
                          style={{ backgroundColor: comp.color }}
                        >
                          {bag.compartment}
                        </span>
                        <div>
                          <p className="font-mono text-[14px] font-bold text-deep">{bag.sealNumber}</p>
                          <p className="text-[12.5px] text-ink-2">
                            <b className="text-deep">{fmtKg(bag.locationWeightKg, 1)}</b> ·{' '}
                            {bag.compartment === 'C' ? 'Pendaur ulang kertas' : 'Pengelola B3 berizin'}
                          </p>
                        </div>
                      </div>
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
                      Tanda Tangan Digital
                    </Button>
                  </article>
                );
              })}
            </div>
          )
        ) : (
          <div className="space-y-2.5">
            {completedBags.map((bag) => {
              const comp = COMPARTMENTS[bag.compartment];
              return (
                <article key={bag.id} className="card flex items-center justify-between gap-3 p-3.5">
                  <div className="flex min-w-0 items-center gap-3">
                    <span
                      className="grid h-8 w-8 shrink-0 place-items-center rounded-input font-heading text-[12px] font-bold text-white"
                      style={{ backgroundColor: comp.color }}
                    >
                      {bag.compartment}
                    </span>
                    <div className="min-w-0">
                      <p className="truncate font-mono text-[13.5px] font-bold text-deep">{bag.sealNumber}</p>
                      <p className="text-[12px] text-ink-2">
                        {fmtKg(bag.locationWeightKg, 1)} · {fmtDateShort(bag.handoverAt ?? bag.sealedAt)}
                      </p>
                    </div>
                  </div>
                  <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-compC-bg px-2.5 py-0.5 text-[11px] font-semibold text-ok">
                    <CheckCircle2 size={12} aria-hidden="true" />
                    {bag.stage === 'selesai' ? 'Cocok' : 'Dijemput'}
                  </span>
                </article>
              );
            })}
          </div>
        )}
      </div>

      {/* Modal Tanda Tangan Digital */}
      <ModalDialog
        open={Boolean(signingBag)}
        title="Tanda Tangan Serah Terima"
        subtitle={
          signingBag ? `${signingBag.sealNumber} · ${fmtKg(signingBag.locationWeightKg, 1)} · ${signingBag.handlerName}` : undefined
        }
        onClose={() => {
          setSigningBag(null);
          setSignatureData(null);
        }}
      >
        {signingBag && (
          <div className="space-y-3.5">
            <SignaturePad onChange={setSignatureData} />
            <div className="grid grid-cols-2 gap-2.5">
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
              <Button variant="gradient" size="sm" icon={<CheckCircle2 size={16} />} onClick={handleConfirmSignature}>
                Sahkan
              </Button>
            </div>
          </div>
        )}
      </ModalDialog>
    </Screen>
  );
}
