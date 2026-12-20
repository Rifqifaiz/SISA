export interface StandaloneReminderInput {
  drugName: string;
  /** Format HH:MM, mis. "07:00" */
  firstDoseTime: string;
  freqPerDay: 1 | 2 | 3;
  days: number;
}

const pad2 = (n: number) => String(n).padStart(2, '0');

function formatIcsLocal(d: Date): string {
  return `${d.getFullYear()}${pad2(d.getMonth() + 1)}${pad2(d.getDate())}T${pad2(d.getHours())}${pad2(d.getMinutes())}00`;
}

function escapeIcsText(text: string): string {
  return text.replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\n/g, '\\n');
}

/**
 * Membuat & mengunduh berkas kalender (.ics) pengingat minum obat mandiri di sisi klien.
 * Tidak membutuhkan login atau penyimpanan data pribadi.
 */
export function downloadStandaloneReminderIcs(input: StandaloneReminderInput): void {
  const cleanName = input.drugName.trim() || 'Obat Anda';
  const [hStr, mStr] = input.firstDoseTime.split(':');
  const baseHour = Math.min(23, Math.max(0, Number(hStr) || 7));
  const baseMin = Math.min(59, Math.max(0, Number(mStr) || 0));
  const days = Math.min(30, Math.max(1, Math.round(input.days) || 5));
  const stepHours = input.freqPerDay === 3 ? 8 : input.freqPerDay === 2 ? 12 : 24;

  const now = new Date();
  const stamp = `${formatIcsLocal(now)}Z`;
  const startBase = new Date(now.getFullYear(), now.getMonth(), now.getDate(), baseHour, baseMin, 0);
  const events: string[] = [];
  const totalDoses = days * input.freqPerDay;

  for (let d = 0; d < days; d++) {
    for (let s = 0; s < input.freqPerDay; s++) {
      const dtStart = new Date(startBase.getTime() + (d * 24 + s * stepHours) * 3600 * 1000);
      const dtEnd = new Date(dtStart.getTime() + 15 * 60 * 1000);
      const doseNum = d * input.freqPerDay + s + 1;
      const summary = escapeIcsText(`Pengingat Minum Obat: ${cleanName}`);
      const description = escapeIcsText(
        `Dosis ${doseNum}/${totalDoses} (Hari ${d + 1} dari ${days}). Habiskan antibiotik sesuai anjuran dokter/apoteker. Jika masih ada obat sisa atau kedaluwarsa, setor ke dropbox SISA terdekat.`,
      );

      events.push(
        [
          'BEGIN:VEVENT',
          `UID:sisa-reminder-${Date.now()}-d${d + 1}-s${s + 1}@sisa.id`,
          `DTSTAMP:${stamp}`,
          `DTSTART:${formatIcsLocal(dtStart)}`,
          `DTEND:${formatIcsLocal(dtEnd)}`,
          `SUMMARY:${summary}`,
          `DESCRIPTION:${description}`,
          'BEGIN:VALARM',
          'TRIGGER:PT0M',
          'ACTION:DISPLAY',
          `DESCRIPTION:${summary}`,
          'END:VALARM',
          'END:VEVENT',
        ].join('\r\n'),
      );
    }
  }

  const ics = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//SISA//Pengingat Mandiri Warga//ID',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    ...events,
    'END:VCALENDAR',
  ].join('\r\n');

  const safeSlug = cleanName.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'obat';
  const blob = new Blob([ics], { type: 'text/calendar;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `pengingat-sisa-${safeSlug}.ics`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}
