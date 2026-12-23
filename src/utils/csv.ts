import type { BloodPressureReading, Profile, TimeRange } from '../types';
import { formatCsvDate, formatCsvTime } from './bp';

function escapeCsvCell(value: string | number | undefined): string {
  const str = value === undefined || value === null ? '' : String(value);
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function buildReadingsCsv(
  profile: Profile,
  readings: BloodPressureReading[]
): string {
  const header = 'profile_name,date,time,systolic_mmhg,diastolic_mmhg,pulse_bpm,status';
  const sorted = [...readings].sort(
    (a, b) => new Date(b.capturedAt).getTime() - new Date(a.capturedAt).getTime()
  );

  const rows = sorted.map((r) =>
    [
      escapeCsvCell(profile.name),
      escapeCsvCell(formatCsvDate(r.capturedAt)),
      escapeCsvCell(formatCsvTime(r.capturedAt)),
      escapeCsvCell(r.systolic),
      escapeCsvCell(r.diastolic),
      escapeCsvCell(r.pulse ?? ''),
      escapeCsvCell(r.status),
    ].join(',')
  );

  return [header, ...rows].join('\n');
}

export async function exportReadingsCsv(
  profile: Profile,
  readings: BloodPressureReading[],
  rangeLabel: TimeRange | 'all'
): Promise<'shared' | 'downloaded'> {
  const csv = buildReadingsCsv(profile, readings);
  const safeName = profile.shortName
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '') || 'family';
  const dateStamp = formatCsvDate(new Date().toISOString());
  const filename = `bp-log-${safeName}-${rangeLabel}-${dateStamp}.csv`;

  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const file =
    typeof File !== 'undefined'
      ? new File([blob], filename, { type: 'text/csv' })
      : null;

  // Prefer native mobile share sheet when supported
  if (
    file &&
    typeof navigator !== 'undefined' &&
    typeof navigator.share === 'function' &&
    typeof navigator.canShare === 'function' &&
    navigator.canShare({ files: [file] })
  ) {
    try {
      await navigator.share({
        title: `${profile.shortName}'s Blood Pressure Log`,
        text: `Blood pressure CSV export (${rangeLabel})`,
        files: [file],
      });
      return 'shared';
    } catch (err) {
      // User cancelled share sheet or platform refused; fall through to download only on non-abort errors
      if (err instanceof DOMException && err.name === 'AbortError') {
        return 'shared';
      }
    }
  }

  // Fallback: file download dialog
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.style.display = 'none';
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  return 'downloaded';
}
