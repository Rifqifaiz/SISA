import { useState, type FormEvent } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import {
  AlertTriangle,
  Award,
  CheckCircle2,
  Clock,
  Gift,
  LogIn,
  Ticket,
} from 'lucide-react';
import { Screen } from '../../components/Screen';
import { Button } from '../../components/Button';
import { ModalDialog } from '../../components/ModalDialog';
import { VOUCHER_CATALOG } from '../../data/vouchers';
import { cx, fmtDateShort } from '../../lib/format';
import { useSisa } from '../../store/SisaContext';
import type { RedeemedVoucher } from '../../types';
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

  const [loginName, setLoginName] = useState('Rani Maharani');
  const [loginEmail, setLoginEmail] = useState('rani.ui@contoh.id');
  const [activeTicket, setActiveTicket] = useState<RedeemedVoucher | null>(null);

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
    showToast(`Masuk sebagai ${loginName.trim() || 'Rani Maharani'} (simulasi)`);
  };

  return (
    <Screen nav="warga" header={<WargaHeader subtitle="Saldo Poin SISA, riwayat, & katalog voucher mitra" />}>
      <div className="space-y-4 px-4 pb-6 pt-3.5">
        {!wargaAccount ? (
          <section className="card space-y-3 p-4">
            <div className="flex items-center gap-2.5">
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-input bg-tint-2 text-mid">
                <Gift size={20} aria-hidden="true" />
              </span>
              <div>
                <h2 className="font-heading text-[15px] font-semibold text-deep">Login Opsional untuk Poin SISA</h2>
                <p className="text-[12px] text-ink-2">Gunakan akun dummy untuk melihat saldo &amp; menukar voucher.</p>
              </div>
            </div>
            <form onSubmit={handleQuickLogin} className="space-y-2.5">
              <div>
                <label htmlFor="poin-name" className="mb-1 block text-[12px] font-medium text-deep">
                  Nama (simulasi)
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
                <label htmlFor="poin-email" className="mb-1 block text-[12px] font-medium text-deep">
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
                Masuk &amp; Lihat Saldo Poin
              </Button>
            </form>
          </section>
        ) : (
          /* Kartu Saldo */
          <section className="rounded-card bg-sisa-grad p-4 text-white shadow-card">
            <div className="flex items-start justify-between gap-2">
              <div>
                <p className="text-[11px] text-white/80">Saldo Poin SISA · {wargaAccount.name}</p>
                <div className="mt-1 flex items-baseline gap-1.5">
                  <span className="font-heading text-[34px] font-bold leading-9">{wargaPointsBalance}</span>
                  <span className="text-small text-white/90">poin</span>
                </div>
              </div>
              <span className="glass inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-semibold">
                <Award size={13} className="text-light" aria-hidden="true" />
                Klaim minggu ini: {weeklyUsed}/1
              </span>
            </div>
            <p className="mt-2.5 text-[11px] text-white/85">
              +20 poin per transaksi terverifikasi tim farmasi (maks. 1×/minggu). Voucher dibiayai mitra.
            </p>
          </section>
        )}

        {/* Katalog Voucher Mitra */}
        <section className="space-y-2.5">
          <div className="flex items-baseline justify-between gap-2">
            <h2 className="font-heading text-[16px] font-semibold text-deep">Katalog Voucher Mitra</h2>
            <span className="text-[11px] font-medium text-mid">Voucher dibiayai mitra.</span>
          </div>

          {VOUCHER_CATALOG.map((item) => {
            const canRedeem = Boolean(wargaAccount) && wargaPointsBalance >= item.cost;
            return (
              <article key={item.id} className="card p-3.5">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="inline-block rounded-full bg-tint px-2 py-0.5 text-[10px] font-semibold text-mid">
                      {item.category}
                    </span>
                    <h3 className="mt-1 font-heading text-[14px] font-semibold text-deep">{item.title}</h3>
                    <p className="text-[11px] font-medium text-ink-2">{item.partner}</p>
                  </div>
                  <span className="shrink-0 rounded-full bg-deep px-2.5 py-1 text-[11px] font-bold text-light">
                    {item.cost} poin
                  </span>
                </div>
                <p className="mt-1.5 text-[12px] text-ink-2">{item.description}</p>
                <div className="mt-2.5 flex items-center justify-between gap-2">
                  <span className="text-[11px] italic text-ink-2">{item.note}</span>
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
                </div>
              </article>
            );
          })}
        </section>

        {/* Tiket Voucher Saya */}
        {myVouchers.length > 0 && (
          <section className="space-y-2">
            <h2 className="font-heading text-[15px] font-semibold text-deep">Voucher Aktif Saya</h2>
            {myVouchers.map((v) => (
              <button
                key={v.id}
                type="button"
                onClick={() => setActiveTicket(v)}
                className="card flex w-full items-center justify-between gap-3 p-3 text-left transition hover:border-mid"
              >
                <div className="min-w-0">
                  <p className="font-mono text-[12px] font-bold text-mid">{v.code}</p>
                  <p className="truncate text-[13px] font-semibold text-deep">{v.title}</p>
                  <p className="text-[11px] text-ink-2">Ditukar {fmtDateShort(v.redeemedAt)} · Voucher dibiayai mitra.</p>
                </div>
                <span className="shrink-0 rounded-btn bg-tint px-2.5 py-1.5 text-[11px] font-semibold text-mid">
                  Buka QR
                </span>
              </button>
            ))}
          </section>
        )}

        {/* Riwayat Klaim Verifikasi */}
        {wargaAccount && (
          <section className="space-y-2">
            <h2 className="font-heading text-[15px] font-semibold text-deep">Riwayat Klaim &amp; Verifikasi</h2>
            {myClaims.length === 0 ? (
              <p className="card p-3.5 text-small text-ink-2">
                Belum ada riwayat klaim. Kirim foto kemasan di depan dropbox melalui tab <b>Buang → Mode Berpoin</b>.
              </p>
            ) : (
              <div className="space-y-2">
                {myClaims.map((c) => (
                  <article key={c.id} className="card flex items-start gap-3 p-3">
                    <img
                      src={c.photoUrl}
                      alt={c.photoLabel}
                      className="h-12 w-12 shrink-0 rounded-input border border-line bg-white object-contain p-0.5"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center justify-between gap-1">
                        <p className="text-[13px] font-semibold text-deep">{c.aiDetectedDrug}</p>
                        <span
                          className={cx(
                            'inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold',
                            c.status === 'disetujui'
                              ? 'bg-compC-bg text-ok'
                              : c.status === 'ditolak'
                                ? 'bg-compA-bg text-compA'
                                : 'bg-warn-bg text-warn',
                          )}
                        >
                          {c.status === 'disetujui' && <CheckCircle2 size={11} aria-hidden="true" />}
                          {c.status === 'menunggu' && <Clock size={11} aria-hidden="true" />}
                          {c.status === 'ditolak' && <AlertTriangle size={11} aria-hidden="true" />}
                          {c.status === 'disetujui'
                            ? 'Terverifikasi, +20 poin'
                            : c.status === 'ditolak'
                              ? 'Ditolak'
                              : 'Menunggu verifikasi (maks. 1x24 jam)'}
                        </span>
                      </div>
                      <p className="mt-0.5 text-[11px] text-ink-2">
                        Titik {c.pointCode} · Komp. {c.compartment} · {fmtDateShort(c.submittedAt)}
                      </p>
                      {c.rejectionReason && (
                        <p className="mt-0.5 text-[11px] text-compA">Alasan: {c.rejectionReason}</p>
                      )}
                    </div>
                  </article>
                ))}
              </div>
            )}
          </section>
        )}
      </div>

      <ModalDialog
        open={Boolean(activeTicket)}
        title="Voucher Mitra SISA"
        subtitle="Tunjukkan QR ini di kasir kantin, koperasi, atau apotek mitra."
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
            <p className="mt-1 text-[11px] text-ink-2">
              Voucher dibiayai mitra · Khusus produk non-obat keras (data simulasi).
            </p>
            <Button variant="secondary" size="sm" block className="mt-4" onClick={() => setActiveTicket(null)}>
              Tutup
            </Button>
          </div>
        )}
      </ModalDialog>
    </Screen>
  );
}
