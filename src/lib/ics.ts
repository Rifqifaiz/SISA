import type { WargaPlan } from '../screens/warga/shared';

const pad2 = (n: number) => String(n).padStart(2, '0');

function formatIcsLocal(d: Date): string {
  return `${d.getFullYear()}${pad2(d.getMonth() + 1)}${pad2(d.getDate())}T${pad2(d.getHours())}${pad2(d.getMinutes())}00`;
}

function parseClock(label: string): { hour: number; minute: number } {
  const [hRaw, mRaw] = label.split('.');
  const h = Number(hRaw);
  const m = Number(mRaw || '0');
  if (h >= 24) return { hour: 23, minute: 50 };
  return { hour: Number.isFinite(h) ? h : 8, minute: Number.isFinite(m) ? m : 0 };
}

/**
 * Menghasilkan dan mengunduh berkas jadwal kalender (.ics) lengkap dengan alarm (VALARM)
 * untuk seluruh dosis terapi obat warga tanpa akun/login.
 */
export function downloadDoseCalendarIcs(plan: WargaPlan, times: string[]): void {
  const stamp = formatIcsLocal(new Date()) + 'Z';
  const baseDate = new Date(plan.start.getFullYear(), plan.start.getMonth(), plan.start.getDate());
  const events: string[] = [];

  for (let d = 0; d < plan.days; d++) {
    times.forEach((timeLabel, s) => {
      const { hour, minute } = parseClock(timeLabel);
      const startDt = new Date(baseDate.getFullYear(), baseDate.getMonth(), baseDate.getDate() + d, hour, minute, 0);
      const endDt = new Date(startDt.getTime() + 15 * 60 * 1000);
      const doseNum = d * plan.freq + s + 1;
      const summary = `Minum Obat: ${plan.product.name} (${plan.product.active} ${plan.product.strength})`;
      const desc = `Dosis ${doseNum}/${plan.total} (Hari ke-${d + 1} dari ${plan.days}) · Kode ${plan.code}. Habiskan sesuai jadwal meski sudah membaik. Bila ada sisa obat, kembalikan ke drop box apotek mitra SISA.`;

      events.push(
        [
          'BEGIN:VEVENT',
          `UID:${plan.code}-d${d + 1}-s${s + 1}@sisa.ecofest`,
          `DTSTAMP:${stamp}`,
          `DTSTART:${formatIcsLocal(startDt)}`,
          `DTEND:${formatIcsLocal(endDt)}`,
          `SUMMARY:${summary}`,
          `DESCRIPTION:${desc}`,
          'BEGIN:VALARM',
          'TRIGGER:PT0M',
          'ACTION:DISPLAY',
          `DESCRIPTION:${summary}`,
          'END:VALARM',
          'END:VEVENT',
        ].join('\r\n'),
      );
    });
  }

  const ics = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//SISA//Pengingat Obat Warga//ID',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    ...events,
    'END:VCALENDAR',
  ].join('\r\n');

  const blob = new Blob([ics], { type: 'text/calendar;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `pengingat-obat-${plan.code.toLowerCase()}.ics`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}
