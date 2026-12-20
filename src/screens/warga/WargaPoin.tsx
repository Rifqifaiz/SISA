import { useState, type FormEvent } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  LogIn,
  Ticket,
} from 'lucide-react';
import { Screen } from '../../components/Screen';
import { Button } from '../../components/Button';
import { ModalDialog } from '../../components/ModalDialog';
import { VOUCHER_CATALOG } from '../../data/vouchers';
import { cx, fmtDateShort } from '../../lib/format';
import { useSisa } from '../../store/SisaContext';
import type { RedeemedVoucher, VoucherCatalogItem } from '../../types';
import { WargaHeader } from './WargaLayout';

export default function WargaPoin() {
  const {
    wargaAccount,
    claims,
    redeemedVouchers,
    wargaPointsBalance,
    loginWarga,
    getWeeklyClaimsForEmail,
    redeemPartnerVoucher,
    showToast,
  } = useSisa();

  const [tab, setTab] = useState<'voucher' | 'riwayat'>('voucher');
  const [loginName, setLoginName] = useState('Rani Maharani');
  const [loginEmail, setLoginEmail] = useState('rani.ui@contoh.id');
  const [activeTicket, setActiveTicket] = useState<RedeemedVoucher | null>(null);
  const [detailVoucher, setDetailVoucher] = useState<VoucherCatalogItem | null>(null);

  const myClaims = wargaAccount
    ? claims.filter((c) => c.accountEmail.toLowerCase() === wargaAccount.email.toLowerCase())
    : [];
  const myVouchers = wargaAccount
    ? redeemedVouchers.filter((v) => v.accountEmail.toLowerCase() === wargaAccount.email.toLowerCase())
    : [];
  const weeklyUsed = wargaAccount ? getWeeklyClaimsForEmail(wargaAccount.email).length : 0;

  const handleQuickLogin = (e: FormEvent) => {
    e.preventDefault();
    loginWarga(loginName, loginEmail);
    showToast(`Masuk sebagai ${loginName.trim() || 'Rani Maharani'}`);
  };

  return (
    <Screen nav="warga" header={<WargaHeader subtitle="Poin & Voucher Mitra" />}>
      <div className="space-y-4 px-4 pb-6 pt-4">
        {!wargaAccount ? (
          <form onSubmit={handleQuickLogin} className="card space-y-3.5 p-4">
            <div>
              <h2 className="font-heading text-[16px] font-semibold text-deep">Masuk untuk Poin SISA</h2>
              <p className="text-[12.5px] text-ink-2">Lihat saldo poin dan tukar voucher mitra.</p>
            </div>
            <div>
              <label htmlFor="poin-name" className="mb-1 block text-[13px] font-medium text-deep">
                Nama
              </label>
              <input
                id="poin-name"
                type="text"
                required
                value={loginName}
                onChange={(e) => setLoginName(e.target.value)}
                className="input"
              />
            </div>
            <div>
              <label htmlFor="poin-email" className="mb-1 block text-[13px] font-medium text-deep">
                Email (dummy)
              </label>
              <input
                id="poin-email"
                type="email"
                required
                value={loginEmail}
                onChange={(e) => setLoginEmail(e.target.value)}
                className="input"
              />
            </div>
            <Button type="submit" variant="gradient" block icon={<LogIn size={16} />}>
              Masuk
            </Button>
          </form>
        ) : (
          <section className="rounded-card bg-sisa-grad p-4 text-white shadow-card">
            <div className="flex items-center justify-between gap-2">
              <div>
                <p className="text-[12px] text-white/80">Saldo Poin SISA</p>
                <div className="mt-0.5 flex items-baseline gap-1.5">
                  <span className="font-heading text-[32px] font-bold leading-9">{wargaPointsBalance}</span>
                  <span className="text-small text-white/90">poin</span>
                </div>
              </div>
              <span className="glass rounded-full px-3 py-1 text-[11.5px] font-semibold">
                Minggu ini: {weeklyUsed}/1
              </span>
            </div>
          </section>
        )}

        {/* Sub-tab rapi: Voucher vs Riwayat */}
        <div role="tablist" aria-label="Menu Poin" className="grid grid-cols-2 gap-1.5 rounded-btn bg-tint p-1">
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'voucher'}
            onClick={() => setTab('voucher')}
            className={cx(
              'min-h-[44px] rounded-input text-[13px] font-semibold transition',
              tab === 'voucher' ? 'bg-card text-deep shadow-card' : 'text-ink-2',
            )}
          >
            Voucher Mitra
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
            Riwayat ({myClaims.length + myVouchers.length})
          </button>
        </div>

        {tab === 'voucher' ? (
          <section className="space-y-2.5">
            {VOUCHER_CATALOG.map((item) => {
              const canRedeem = Boolean(wargaAccount) && wargaPointsBalance >= item.cost;
              return (
                <article key={item.id} className="card flex items-center gap-3 p-3.5">
                  <button
                    type="button"
                    onClick={() => setDetailVoucher(item)}
                    className="min-w-0 flex-1 text-left"
                  >
                    <h3 className="truncate font-heading text-[14px] font-semibold text-deep">{item.title}</h3>
                    <p className="truncate text-[12px] text-ink-2">
                      {item.partner} · <b className="text-mid">{item.cost} poin</b>
                    </p>
                  </button>
                  <Button
                    size="sm"
                    variant={canRedeem ? 'primary' : 'secondary'}
                    disabled={!canRedeem}
                    icon={<Ticket size={14} />}
                    onClick={() => {
                      const res = redeemPartnerVoucher(item);
                      if (res.ok && res.voucher) {
                        setActiveTicket(res.voucher);
                        showToast(res.message);
                      } else {
                        showToast(res.message, 'warn');
                      }
                    }}
                  >
                    Tukar
                  </Button>
                </article>
              );
            })}
            <p className="text-center text-[12px] text-ink-2">Voucher dibiayai mitra.</p>
          </section>
        ) : (
          <div className="space-y-3">
            {myVouchers.length > 0 && (
              <section className="space-y-2">
                <h2 className="px-0.5 font-heading text-[14px] font-semibold text-deep">Voucher Saya</h2>
                {myVouchers.map((v) => (
                  <button
                    key={v.id}
                    type="button"
                    onClick={() => setActiveTicket(v)}
                    className="card flex w-full items-center justify-between gap-3 p-3.5 text-left hover:border-mid"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-[14px] font-semibold text-deep">{v.title}</p>
                      <p className="font-mono text-[12px] font-semibold text-mid">{v.code}</p>
                    </div>
                    <span className="shrink-0 rounded-btn bg-tint px-3 py-1.5 text-[12px] font-semibold text-mid">
                      Buka QR
                    </span>
                  </button>
                ))}
              </section>
            )}

            <section className="space-y-2">
              <h2 className="px-0.5 font-heading text-[14px] font-semibold text-deep">Riwayat Klaim</h2>
              {myClaims.length === 0 ? (
                <p className="card p-4 text-center text-small text-ink-2">
                  Belum ada riwayat klaim poin.
                </p>
              ) : (
                myClaims.map((c) => (
                  <article key={c.id} className="card flex items-center gap-3 p-3.5">
                    <img
                      src={c.photoUrl}
                      alt={c.photoLabel}
                      className="h-11 w-11 shrink-0 rounded-input border border-line bg-white object-contain p-0.5"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[13.5px] font-semibold text-deep">{c.aiDetectedDrug}</p>
                      <p className="text-[12px] text-ink-2">
                        Komp. {c.compartment} · {fmtDateShort(c.submittedAt)}
                      </p>
                    </div>
                    <span
                      className={cx(
                        'inline-flex shrink-0 items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-semibold',
                        c.status === 'disetujui'
                          ? 'bg-compC-bg text-ok'
                          : c.status === 'ditolak'
                            ? 'bg-compA-bg text-compA'
                            : 'bg-warn-bg text-warn',
                      )}
                    >
                      {c.status === 'disetujui' && <CheckCircle2 size={12} aria-hidden="true" />}
                      {c.status === 'menunggu' && <Clock size={12} aria-hidden="true" />}
                      {c.status === 'ditolak' && <AlertTriangle size={12} aria-hidden="true" />}
                      {c.status === 'disetujui' ? '+20 poin' : c.status === 'ditolak' ? 'Ditolak' : 'Menunggu'}
                    </span>
                  </article>
                ))
              )}
            </section>
          </div>
        )}
      </div>

      {/* Modal Detail Voucher saat diketuk */}
      <ModalDialog
        open={Boolean(detailVoucher)}
        title={detailVoucher?.title ?? ''}
        subtitle={detailVoucher ? `${detailVoucher.partner} · ${detailVoucher.category}` : undefined}
        onClose={() => setDetailVoucher(null)}
      >
        {detailVoucher && (
          <div className="space-y-3 text-[13px] text-ink-2">
            <p className="text-deep">{detailVoucher.description}</p>
            <p className="text-[12px] italic">{detailVoucher.note}</p>
            <Button variant="secondary" size="sm" block onClick={() => setDetailVoucher(null)}>
              Tutup
            </Button>
          </div>
        )}
      </ModalDialog>

      {/* Modal QR Voucher Aktif */}
      <ModalDialog
        open={Boolean(activeTicket)}
        title="Voucher Mitra SISA"
        subtitle="Tunjukkan QR di kasir mitra."
        onClose={() => setActiveTicket(null)}
      >
        {activeTicket && (
          <div className="flex flex-col items-center text-center">
            <p className="font-heading text-[16px] font-semibold text-deep">{activeTicket.title}</p>
            <p className="text-small text-ink-2">{activeTicket.partner}</p>
            <div className="mt-4 rounded-card border border-line bg-white p-3.5">
              <QRCodeSVG
                value={`SISA-VOUCHER:${activeTicket.code}|${activeTicket.title}`}
                size={168}
                fgColor="#0B2B3C"
                bgColor="#FFFFFF"
              />
            </div>
            <p className="mt-3 font-mono text-[20px] font-bold tracking-[2px] text-deep">{activeTicket.code}</p>
            <p className="mt-1 text-[12px] text-ink-2">Voucher dibiayai mitra.</p>
            <Button variant="secondary" size="sm" block className="mt-4" onClick={() => setActiveTicket(null)}>
              Tutup
            </Button>
          </div>
        )}
      </ModalDialog>
    </Screen>
  );
}
