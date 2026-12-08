import { useMemo, useState } from 'react';
import { useLocation, useNavigate, useParams } from 'react-router-dom';
import { CheckCircle2, FileText, Gift, Lock, Printer, Sparkles, TriangleAlert } from 'lucide-react';
import { AppHeader, Screen } from '../../components/Screen';
import { Button } from '../../components/Button';
import { OWN_PHARMACY } from '../../data/pharmacies';
import { cx } from '../../lib/format';
import { printMesoDraft } from '../../lib/printReport';
import { useSisa } from '../../store/SisaContext';
import type { PilahEntry } from '../../types';

const SYMPTOM_PRESETS = [
  'Mual / nyeri ulu hati',
  'Ruam / gatal kulit',
  'Diare / gangguan cerna',
  'Pusing / mengantuk',
  'Jantung berdebar',
  'Bengkak bibir/kelopak mata',
];

const AGE_GROUPS = ['Anak (<12 th)', 'Remaja (12–17 th)', 'Dewasa (18–59 th)', 'Lansia (≥60 th)'];
const GENDERS = ['Perempuan', 'Laki-laki', 'Tidak dicatat'];
const ONSETS = ['Hari ke-1 pemakaian', 'Hari ke-2 s.d. ke-3', 'Setelah >3 hari'];
const OUTCOMES = ['Membaik setelah obat dihentikan', 'Masih berlangsung', 'Dirujuk ke dokter / faskes'];

function MesoDraftScreen() {
  const nav = useNavigate();
  const { search } = useLocation();
  const { entries, showToast } = useSisa();

  const entryId = new URLSearchParams(search).get('entry');
  const sourceEntry = useMemo(() => {
    const pilahList = entries.filter((e): e is PilahEntry => e.pillar === 'PILAH');
    if (entryId) {
      const exact = pilahList.find((e) => e.id === entryId);
      if (exact) return exact;
    }
    return pilahList.find((e) => e.reason === 'Efek samping') ?? pilahList[0] ?? null;
  }, [entries, entryId]);

  const [ageGroup, setAgeGroup] = useState(AGE_GROUPS[2]);
  const [gender, setGender] = useState(GENDERS[0]);
  const [selectedSymptoms, setSelectedSymptoms] = useState<string[]>(['Mual / nyeri ulu hati']);
  const [customSymptom, setCustomSymptom] = useState('');
  const [onset, setOnset] = useState(ONSETS[1]);
  const [outcome, setOutcome] = useState(OUTCOMES[0]);
  const [serious, setSerious] = useState(false);
  const [notes, setNotes] = useState('');
  const [savedDraft, setSavedDraft] = useState(false);

  const toggleSymptom = (s: string) => {
    setSelectedSymptoms((prev) => (prev.includes(s) ? prev.filter((x) => x !== s) : [...prev, s]));
  };

  const combinedSymptoms = [...selectedSymptoms, customSymptom.trim()].filter(Boolean).join('; ');

  const drugName = sourceEntry?.name ?? 'Amoxa 500';
  const active = sourceEntry?.active ?? 'Amoksisilin';
  const strength = sourceEntry?.strength ?? '500 mg';
  const form = sourceEntry?.form ?? 'Kapsul';
  const atc = sourceEntry?.atc ?? 'J01CA04';
  const batch = sourceEntry?.batch ?? '—';
  const expiry = sourceEntry?.expiry ?? '—';
  const qtyReceived = sourceEntry?.qtyReceived != null ? String(sourceEntry.qtyReceived) : '—';
  const qtyLeft = sourceEntry ? String(sourceEntry.qtyLeft) : '—';

  const handlePrint = () => {
    printMesoDraft({
      drugName,
      active,
      strength,
      form,
      atc,
      batch,
      expiry,
      qtyReceived,
      qtyLeft,
      ageGroup,
      gender,
      symptoms: combinedSymptoms,
      onset,
      outcome,
      seriousness: serious ? 'Serius (perlu rujukan medis)' : 'Non-serius (rawat jalan)',
      notes,
    });
  };

  return (
    <Screen
      header={<AppHeader title="Draf Laporan MESO" subtitle="Farmakovigilans Apoteker" back="/apoteker" />}
      footer={
        <div className="grid grid-cols-2 gap-2">
          <Button variant="secondary" icon={<Printer size={17} />} onClick={handlePrint}>
            Cetak / PDF
          </Button>
          <Button
            variant="gradient"
            icon={<CheckCircle2 size={17} />}
            disabled={!combinedSymptoms}
            onClick={() => {
              setSavedDraft(true);
              showToast('Draf MESO siap disalin ke e-MESO BPOM');
            }}
          >
            Simpan Draf
          </Button>
        </div>
      }
    >
      <div className="space-y-4 px-5 pb-6 pt-4">
        <div className="flex items-start gap-2.5 rounded-card bg-warn-bg p-3.5 text-small text-ink ring-1 ring-inset ring-warn/50">
          <TriangleAlert size={18} className="mt-0.5 shrink-0 text-warn" />
          <span>
            <b>Alasan pengembalian: Efek samping.</b> Data kemasan terisi otomatis dari PILAH untuk mempercepat penyiapan draf{' '}
            <b>Monitoring Efek Samping Obat (MESO)</b> oleh apoteker.
          </span>
        </div>

        {savedDraft && (
          <div className="flex items-center justify-between gap-3 rounded-card bg-tint p-3.5 text-small text-deep">
            <span className="flex items-center gap-2 font-medium">
              <CheckCircle2 size={18} className="shrink-0 text-ok" />
              Draf terverifikasi oleh {OWN_PHARMACY.pharmacistShort}
            </span>
            <button type="button" onClick={() => nav('/apoteker')} className="font-semibold text-mid underline">
              Ke Beranda
            </button>
          </div>
        )}

        <section className="card divide-y divide-line">
          <div className="px-4 py-3">
            <p className="text-label text-ink-2">Obat yang dicurigai (otomatis dari PILAH)</p>
            <p className="mt-0.5 text-h2 text-deep">
              {drugName} <span className="text-small font-normal text-ink-2">({active})</span>
            </p>
          </div>
          {[
            ['Kekuatan & sediaan', `${strength} · ${form} (${atc})`],
            ['No. bets / EXP', `${batch} · ${expiry}`],
            ['Diterima / sisa kembali', `${qtyReceived} / ${qtyLeft}`],
            ['Pelapor', `${OWN_PHARMACY.pharmacist}`],
          ].map(([k, v]) => (
            <div key={k} className="flex justify-between gap-3 px-4 py-2.5 text-small">
              <span className="text-ink-2">{k}</span>
              <span className="text-right font-medium text-ink">{v}</span>
            </div>
          ))}
        </section>

        <section className="card space-y-3 p-4">
          <p className="text-h2 text-deep">Data klinis ringkas (anonim)</p>
          <div>
            <label htmlFor="meso-age" className="mb-1 block text-label text-ink-2">
              Kelompok usia
            </label>
            <select id="meso-age" value={ageGroup} onChange={(e) => setAgeGroup(e.target.value)} className="input">
              {AGE_GROUPS.map((g) => (
                <option key={g}>{g}</option>
              ))}
            </select>
          </div>

          <div>
            <p className="mb-1.5 text-label text-ink-2">Jenis kelamin</p>
            <div className="grid grid-cols-3 gap-1.5">
              {GENDERS.map((g) => (
                <button
                  key={g}
                  type="button"
                  aria-pressed={gender === g}
                  onClick={() => setGender(g)}
                  className={cx(
                    'h-10 rounded-btn border text-[12px] font-medium transition',
                    gender === g ? 'border-mid bg-mid text-white' : 'border-line bg-card text-ink',
                  )}
                >
                  {g}
                </button>
              ))}
            </div>
          </div>
        </section>

        <section className="card space-y-3 p-4">
          <p className="text-h2 text-deep">Keluhan efek samping</p>
          <div className="flex flex-wrap gap-1.5">
            {SYMPTOM_PRESETS.map((s) => {
              const on = selectedSymptoms.includes(s);
              return (
                <button
                  key={s}
                  type="button"
                  aria-pressed={on}
                  onClick={() => toggleSymptom(s)}
                  className={cx('chip', on ? 'chip-on' : 'chip-off')}
                >
                  {s}
                </button>
              );
            })}
          </div>
          <div>
            <label htmlFor="meso-custom" className="mb-1 block text-label text-ink-2">
              Keluhan lain (opsional)
            </label>
            <input
              id="meso-custom"
              value={customSymptom}
              onChange={(e) => setCustomSymptom(e.target.value)}
              placeholder="Mis. keringat dingin setelah dosis ke-2"
              className="input"
            />
          </div>

          <div>
            <label htmlFor="meso-onset" className="mb-1 block text-label text-ink-2">
              Waktu muncul keluhan
            </label>
            <select id="meso-onset" value={onset} onChange={(e) => setOnset(e.target.value)} className="input">
              {ONSETS.map((o) => (
                <option key={o}>{o}</option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="meso-outcome" className="mb-1 block text-label text-ink-2">
              Kondisi setelah obat dihentikan
            </label>
            <select id="meso-outcome" value={outcome} onChange={(e) => setOutcome(e.target.value)} className="input">
              {OUTCOMES.map((o) => (
                <option key={o}>{o}</option>
              ))}
            </select>
          </div>

          <label className="flex cursor-pointer items-center gap-2.5 rounded-input bg-surface p-3 text-small text-ink">
            <input
              type="checkbox"
              checked={serious}
              onChange={(e) => setSerious(e.target.checked)}
              className="h-4 w-4 accent-[#16697A]"
            />
            <span>Kejadian serius (pasien disarankan rujuk ke dokter/faskes)</span>
          </label>

          <div>
            <label htmlFor="meso-notes" className="mb-1 block text-label text-ink-2">
              Catatan apoteker (obat penyerta / tindak lanjut)
            </label>
            <input
              id="meso-notes"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Mis. pasien diarahkan konsultasi ulang ke dokter penulis resep"
              className="input"
            />
          </div>
        </section>

        <div className="flex gap-3 rounded-card bg-tint p-4">
          <Lock size={18} className="mt-0.5 shrink-0 text-mid" />
          <p className="text-small text-ink-2">
            Tetap menjaga privasi: draf ini <b>tidak menyimpan nama maupun nomor telepon warga</b>. Pelaporan resmi dilakukan
            apoteker melalui kanal e-MESO BPOM.
          </p>
        </div>
      </div>
    </Screen>
  );
}

export default function ComingSoon() {
  const { fitur = '' } = useParams();
  const nav = useNavigate();

  if (fitur === 'efek-samping') {
    return <MesoDraftScreen />;
  }

  const isPoin = fitur === 'poin-sisa';
  const Icon = isPoin ? Gift : FileText;
  const title = isPoin ? 'Poin SISA' : 'Fitur pengembangan';
  const desc = isPoin
    ? 'Usulan pengembangan: apresiasi non-tunai bagi warga yang mengembalikan sisa obat atau menyetor blister kosong ke apotek mitra/bank sampah (ditukar edukasi/konsultasi farmasi, tanpa mendorong pembelian obat berlebih).'
    : 'Fitur ini direncanakan untuk tahap pengembangan berikutnya.';
  const back = isPoin ? '/warga' : '/peran';

  return (
    <Screen header={<AppHeader title="Usulan Pengembangan" back={back} />}>
      <div className="flex flex-col items-center px-6 pb-10 pt-10 text-center">
        <span className="grid h-20 w-20 place-items-center rounded-full bg-tint-2 text-mid">
          {isPoin ? <Icon size={40} strokeWidth={2} /> : <Sparkles size={40} strokeWidth={2} />}
        </span>
        <span className="mt-5 inline-flex h-6 items-center rounded-full bg-tint px-3 text-label text-mid">
          Konsep Tahap Lanjut
        </span>
        <h2 className="mt-3 text-h1 text-deep">{title}</h2>
        <p className="mt-2 text-body text-ink-2">{desc}</p>

        {isPoin && (
          <div className="card mt-6 w-full divide-y divide-line text-left">
            {[
              ['Setor blister kosong ke bank sampah/apotek', '+10 poin'],
              ['Kembalikan obat sisa ke drop box resmi', '+15 poin'],
              ['Tuntaskan jadwal pengingat antibiotik', '+20 poin'],
            ].map(([label, pts]) => (
              <div key={label} className="flex items-center justify-between gap-3 px-4 py-3 text-small">
                <span className="text-ink">{label}</span>
                <span className="shrink-0 rounded-full bg-tint px-2.5 py-0.5 font-semibold text-mid">{pts}</span>
              </div>
            ))}
          </div>
        )}

        <Button variant="secondary" className="mt-8" onClick={() => nav(back)}>
          Kembali
        </Button>
      </div>
    </Screen>
  );
}
