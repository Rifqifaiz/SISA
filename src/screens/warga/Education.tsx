import { useRef, useState, type ReactNode } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import { CheckCircle2, ChevronLeft, ChevronRight, Droplets, Gift, Pill, Recycle, ScanLine, ShieldAlert, Trash2, type LucideIcon } from 'lucide-react';
import { Screen } from '../../components/Screen';
import { Button } from '../../components/Button';
import { cx } from '../../lib/format';
import { useSisa } from '../../store/SisaContext';
import { WargaHeader } from './shared';

interface Card {
  Icon: LucideIcon;
  title: string;
  body: ReactNode;
}

const CARDS: Card[] = [
  {
    Icon: Droplets,
    title: 'Jangan buang obat ke toilet atau tempat sampah',
    body: (
      <>
        <p>Obat yang dibuang sembarangan dapat ikut terbawa ke lingkungan dan perairan.</p>
        <ul className="mt-3 space-y-2">
          <li className="flex gap-2"><Trash2 size={16} className="mt-0.5 shrink-0 text-mid" /> Jangan dibuang ke tempat sampah rumah.</li>
          <li className="flex gap-2"><Droplets size={16} className="mt-0.5 shrink-0 text-mid" /> Jangan dibuang ke toilet atau wastafel.</li>
          <li className="flex gap-2"><Recycle size={16} className="mt-0.5 shrink-0 text-mid" /> Bawa ke drop box apotek mitra.</li>
        </ul>
      </>
    ),
  },
  {
    Icon: ShieldAlert,
    title: 'Jangan simpan antibiotik',
    body: (
      <>
        <p>Sisa antibiotik bukan cadangan obat. Memakainya lagi tanpa resep atau memberikannya ke orang lain dapat memicu resistansi antimikroba (AMR).</p>
        <ul className="mt-3 space-y-2">
          <li className="flex gap-2"><Pill size={16} className="mt-0.5 shrink-0 text-mid" /> Minum sesuai jadwal sampai habis.</li>
          <li className="flex gap-2"><Recycle size={16} className="mt-0.5 shrink-0 text-mid" /> Bila tersisa, kembalikan ke apotek.</li>
        </ul>
      </>
    ),
  },
  {
    Icon: ScanLine,
    title: 'Apa yang terjadi dengan obat yang dikembalikan?',
    body: (
      <ol className="space-y-2.5">
        <li><b className="text-deep">CEGAH</b> · Saat menyerahkan antibiotik, apoteker memberi konseling dan QR pengingat.</li>
        <li><b className="text-deep">PILAH</b> · Obat sisa dipilah menurut risiko lalu dimusnahkan sebagai limbah B3 oleh pihak berizin. Dus dan brosur didaur ulang.</li>
        <li><b className="text-deep">OLAH</b> · Blister kosong diolah mitra berizin. Foil aluminiumnya sedang dikembangkan menjadi tawas penjernih air (skala lab).</li>
        <li>Data tanpa identitas menjadi sinyal dini bagi apotek dan dinas kesehatan.</li>
      </ol>
    ),
  },
];

export default function Education() {
  const [idx, setIdx] = useState(0);
  const row = useRef<HTMLDivElement>(null);
  const { kode = 'SISA-CONTOH' } = useParams();
  const { search } = useLocation();
  const { isCodeClaimed, claimPointToken, showToast, pointsBalance } = useSisa();
  const eduClaimed = isCodeClaimed('EDU-LITERASI');

  const go = (i: number) => {
    const el = row.current;
    if (!el) return;
    const n = Math.max(0, Math.min(CARDS.length - 1, i));
    el.scrollTo({ left: n * el.clientWidth, behavior: 'smooth' });
  };

  return (
    <Screen nav="warga" header={<WargaHeader subtitle="Edukasi singkat · geser untuk kartu berikutnya" />}>
      <div className="pb-6 pt-4">
        <h1 className="px-5 text-h1 text-deep">Edukasi</h1>
        <div
          ref={row}
          onScroll={(e) => {
            const el = e.currentTarget;
            setIdx(Math.round(el.scrollLeft / el.clientWidth));
          }}
          className="snap-row mt-3 flex snap-x snap-mandatory overflow-x-auto"
        >
          {CARDS.map(({ Icon, title, body }, i) => (
            <article key={title} className="w-full shrink-0 snap-center px-5" aria-roledescription="kartu" aria-label={`${i + 1} dari ${CARDS.length}`}>
              <div className="card flex min-h-[420px] flex-col p-5">
                <span className="grid h-16 w-16 place-items-center rounded-card bg-sisa-grad text-white">
                  <Icon size={30} />
                </span>
                <p className="mt-4 text-label text-ink-2">
                  KARTU {i + 1} DARI {CARDS.length}
                </p>
                <h2 className="mt-1 text-h1 text-deep">{title}</h2>
                <div className="mt-3 text-body text-ink">{body}</div>
              </div>
            </article>
          ))}
        </div>
        <div className="mt-4 flex items-center justify-between px-5">
          <button
            type="button"
            aria-label="Kartu sebelumnya"
            disabled={idx === 0}
            onClick={() => go(idx - 1)}
            className="grid h-11 w-11 place-items-center rounded-full border-[1.5px] border-line bg-card text-mid disabled:opacity-40"
          >
            <ChevronLeft size={20} />
          </button>
          <div className="flex gap-2" aria-hidden>
            {CARDS.map((c, i) => (
              <span key={c.title} className={cx('h-2 rounded-full transition-all duration-200', i === idx ? 'w-6 bg-mid' : 'w-2 bg-line')} />
            ))}
          </div>
          <button
            type="button"
            aria-label="Kartu berikutnya"
            disabled={idx === CARDS.length - 1}
            onClick={() => go(idx + 1)}
            className="grid h-11 w-11 place-items-center rounded-full border-[1.5px] border-line bg-card text-mid disabled:opacity-40"
          >
            <ChevronRight size={20} />
          </button>
        </div>

        <div className="mt-4 px-5">
          {eduClaimed ? (
            <Link
              to={`/warga/${kode}/poin${search}`}
              className="card flex items-center justify-between gap-3 p-3.5 text-small active:shadow-lift"
            >
              <span className="flex items-center gap-2 font-medium text-deep">
                <CheckCircle2 size={18} className="shrink-0 text-ok" />
                Poin literasi sudah diklaim · Saldo {pointsBalance} poin
              </span>
              <span className="font-semibold text-mid">Buka Poin →</span>
            </Link>
          ) : (
            <div className="card flex items-center justify-between gap-3 p-3.5">
              <div className="min-w-0">
                <p className="text-small font-semibold text-deep">Bonus Literasi Edukasi (+5 poin)</p>
                <p className="text-[11px] text-ink-2">
                  {idx === CARDS.length - 1 ? 'Seluruh kartu selesai dibaca!' : `Geser sampai kartu ke-${CARDS.length} untuk klaim`}
                </p>
              </div>
              <Button
                size="sm"
                disabled={idx < CARDS.length - 1}
                icon={<Gift size={15} />}
                onClick={() => {
                  claimPointToken({
                    code: 'EDU-LITERASI',
                    points: 5,
                    label: 'Menyelesaikan 3 kartu edukasi limbah obat & AMR',
                    pillar: 'EDUKASI',
                    date: new Date().toISOString(),
                  });
                  showToast('+5 Poin SISA literasi edukasi diklaim!');
                }}
              >
                +5 Poin
              </Button>
            </div>
          )}
        </div>
      </div>
    </Screen>
  );
}
