import { useNavigate, useParams } from 'react-router-dom';
import { FileText, Gift, Sparkles, type LucideIcon } from 'lucide-react';
import { AppHeader, Screen } from '../../components/Screen';
import { Button } from '../../components/Button';

const FEATURES: Record<string, { title: string; desc: string; Icon: LucideIcon; back: string }> = {
  'efek-samping': {
    title: 'Draf laporan efek samping',
    desc: 'Usulan pengembangan: bila warga menyebut alasan “Efek samping”, SISA menyiapkan draf laporan farmakovigilans yang diperiksa dan dilengkapi apoteker sebelum dikirim melalui kanal resmi.',
    Icon: FileText,
    back: '/apoteker',
  },
  'poin-sisa': {
    title: 'Poin SISA',
    desc: 'Usulan pengembangan: poin dapat ditukar konsultasi atau diintegrasikan dengan bank sampah.',
    Icon: Gift,
    back: '/warga',
  },
};

export default function ComingSoon() {
  const { fitur = '' } = useParams();
  const nav = useNavigate();
  const f = FEATURES[fitur] ?? {
    title: 'Fitur pengembangan',
    desc: 'Fitur ini direncanakan untuk tahap pengembangan berikutnya.',
    Icon: Sparkles,
    back: '/peran',
  };
  return (
    <Screen header={<AppHeader title="Segera hadir" back={f.back} />}>
      <div className="flex flex-col items-center px-6 pb-10 pt-12 text-center">
        <span className="grid h-24 w-24 place-items-center rounded-full bg-tint-2 text-mid">
          <f.Icon size={44} strokeWidth={2} />
        </span>
        <span className="mt-6 inline-flex h-6 items-center rounded-full bg-tint px-3 text-label text-mid">
          Segera hadir · Usulan pengembangan
        </span>
        <h2 className="mt-3 text-h1 text-deep">{f.title}</h2>
        <p className="mt-2 text-body text-ink-2">{f.desc}</p>
        <Button variant="secondary" className="mt-8" onClick={() => nav(f.back)}>
          Kembali
        </Button>
      </div>
    </Screen>
  );
}
