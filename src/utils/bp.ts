import type { BloodPressureReading, BPStatus, TimeRange } from '../types';

export type MetricRange = 'good' | 'elevated' | 'high' | 'low';

export interface MetricRangeMeta {
  range: MetricRange;
  label: string;
  badgeClass: string;
  borderClass: string;
}

export function classifySystolic(val: number): MetricRangeMeta {
  if (val < 90) {
    return {
      range: 'low',
      label: 'Low',
      badgeClass: 'bg-light-surface-container text-light-primary',
      borderClass: 'border-light-primary',
    };
  }
  if (val < 120) {
    return {
      range: 'good',
      label: 'Good',
      badgeClass: 'bg-light-secondary-container text-light-on-secondary-container',
      borderClass: 'border-light-secondary',
    };
  }
  if (val < 130) {
    return {
      range: 'elevated',
      label: 'Elevated',
      badgeClass: 'bg-light-tertiary-container text-light-on-tertiary-container',
      borderClass: 'border-light-tertiary',
    };
  }
  return {
    range: 'high',
    label: 'High',
    badgeClass: 'bg-light-error-container text-light-on-error-container',
    borderClass: 'border-light-error',
  };
}

export function classifyDiastolic(val: number): MetricRangeMeta {
  if (val < 60) {
    return {
      range: 'low',
      label: 'Low',
      badgeClass: 'bg-light-surface-container text-light-primary',
      borderClass: 'border-light-primary',
    };
  }
  if (val < 80) {
    return {
      range: 'good',
      label: 'Good',
      badgeClass: 'bg-light-secondary-container text-light-on-secondary-container',
      borderClass: 'border-light-secondary',
    };
  }
  if (val < 90) {
    return {
      range: 'elevated',
      label: 'Elevated',
      badgeClass: 'bg-light-tertiary-container text-light-on-tertiary-container',
      borderClass: 'border-light-tertiary',
    };
  }
  return {
    range: 'high',
    label: 'High',
    badgeClass: 'bg-light-error-container text-light-on-error-container',
    borderClass: 'border-light-error',
  };
}

export function classifyPulse(val: number): MetricRangeMeta {
  if (val < 55) {
    return {
      range: 'low',
      label: 'Low',
      badgeClass: 'bg-light-surface-container text-light-primary',
      borderClass: 'border-light-primary',
    };
  }
  if (val <= 100) {
    return {
      range: 'good',
      label: 'Good',
      badgeClass: 'bg-light-secondary-container text-light-on-secondary-container',
      borderClass: 'border-light-secondary',
    };
  }
  return {
    range: 'high',
    label: 'High',
    badgeClass: 'bg-light-error-container text-light-on-error-container',
    borderClass: 'border-light-error',
  };
}

export function classifyBP(systolic: number, diastolic: number): BPStatus {
  if (systolic < 88 || diastolic < 55) return 'low';
  if (systolic >= 130 || diastolic >= 85) return 'elevated';
  return 'steady';
}

export function getStatusMeta(status: BPStatus): {
  label: string;
  shortLabel: string;
  icon: string;
  pillClass: string;
  message: string;
} {
  switch (status) {
    case 'elevated':
      return {
        label: 'A Bit High',
        shortLabel: 'A Bit High',
        icon: 'wb_twilight',
        pillClass: 'bg-light-tertiary-container text-light-on-tertiary-container',
        message: 'A little higher than usual — rest a moment and check again whenever ready.',
      };
    case 'low':
      return {
        label: 'A Little Low',
        shortLabel: 'Gentle Low',
        icon: 'water_drop',
        pillClass: 'bg-light-surface-container text-light-primary',
        message: 'On the gentle lower side today — stay hydrated and cozy!',
      };
    case 'steady':
    default:
      return {
        label: 'Nice & Steady',
        shortLabel: 'Steady',
        icon: 'favorite',
        pillClass: 'bg-light-secondary-container text-light-on-secondary-container',
        message: 'Nice and steady! Keep up the calm family check-ins.',
      };
  }
}

export function isSameLocalDay(a: Date, b: Date): boolean {
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  );
}

export function formatTimeOnly(date: Date): string {
  return date.toLocaleTimeString('en-US', {
    hour: 'numeric',
    minute: '2-digit',
  });
}

export function formatFullTimestamp(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  const datePart = date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
  return `${datePart} • ${formatTimeOnly(date)}`;
}

export function formatFriendlyTimestamp(iso: string, suffix?: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  const now = new Date();
  const yesterday = new Date(now);
  yesterday.setDate(now.getDate() - 1);

  let prefix: string;
  if (isSameLocalDay(date, now)) {
    prefix = 'Today';
  } else if (isSameLocalDay(date, yesterday)) {
    prefix = 'Yesterday';
  } else if (date.getFullYear() === now.getFullYear()) {
    prefix = date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  } else {
    prefix = date.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  }
  const base = `${prefix}, ${formatTimeOnly(date)}`;
  return suffix ? `${base} • ${suffix}` : base;
}

export function formatCsvDate(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}

export function formatCsvTime(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  const hh = String(d.getHours()).padStart(2, '0');
  const min = String(d.getMinutes()).padStart(2, '0');
  return `${hh}:${min}`;
}

export function filterReadingsByRange(
  readings: BloodPressureReading[],
  range: TimeRange,
  now: Date = new Date()
): BloodPressureReading[] {
  const sorted = [...readings].sort(
    (a, b) => new Date(b.capturedAt).getTime() - new Date(a.capturedAt).getTime()
  );

  if (range === 'day') {
    return sorted.filter((r) => isSameLocalDay(new Date(r.capturedAt), now));
  }

  const cutoff = new Date(now);
  if (range === 'week') {
    cutoff.setDate(now.getDate() - 6);
    cutoff.setHours(0, 0, 0, 0);
  } else if (range === 'month') {
    cutoff.setDate(now.getDate() - 29);
    cutoff.setHours(0, 0, 0, 0);
  } else {
    cutoff.setFullYear(now.getFullYear() - 1);
    cutoff.setHours(0, 0, 0, 0);
  }

  return sorted.filter((r) => new Date(r.capturedAt).getTime() >= cutoff.getTime());
}

export interface PeriodStats {
  avgSys: number;
  avgDia: number;
  avgPulse?: number;
  dominantStatus: BPStatus;
  count: number;
}

export function computePeriodStats(readings: BloodPressureReading[]): PeriodStats | null {
  if (readings.length === 0) return null;
  const avgSys = Math.round(readings.reduce((s, r) => s + r.systolic, 0) / readings.length);
  const avgDia = Math.round(readings.reduce((s, r) => s + r.diastolic, 0) / readings.length);
  const pulseItems = readings.filter((r) => typeof r.pulse === 'number');
  const avgPulse =
    pulseItems.length > 0
      ? Math.round(pulseItems.reduce((s, r) => s + (r.pulse ?? 0), 0) / pulseItems.length)
      : undefined;

  return {
    avgSys,
    avgDia,
    avgPulse,
    dominantStatus: classifyBP(avgSys, avgDia),
    count: readings.length,
  };
}

export interface TrendBucket {
  label: string;
  sys: number;
  dia: number;
  pulse?: number;
  count: number;
}

export function buildTrendBuckets(
  readings: BloodPressureReading[],
  range: Exclude<TimeRange, 'day'>,
  now: Date = new Date()
): TrendBucket[] {
  if (readings.length === 0) return [];

  const avg = (items: BloodPressureReading[]) => {
    const sys = Math.round(items.reduce((s, r) => s + r.systolic, 0) / items.length);
    const dia = Math.round(items.reduce((s, r) => s + r.diastolic, 0) / items.length);
    const pItems = items.filter((r) => typeof r.pulse === 'number');
    const pulse =
      pItems.length > 0
        ? Math.round(pItems.reduce((s, r) => s + (r.pulse ?? 0), 0) / pItems.length)
        : undefined;
    return { sys, dia, pulse, count: items.length };
  };

  if (range === 'week') {
    const buckets: TrendBucket[] = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date(now);
      d.setDate(now.getDate() - i);
      const dayItems = readings.filter((r) => isSameLocalDay(new Date(r.capturedAt), d));
      if (dayItems.length > 0) {
        buckets.push({
          label: d.toLocaleDateString('en-US', { weekday: 'short' }),
          ...avg(dayItems),
        });
      }
    }
    if (buckets.length === 1 && readings.length > 1) {
      return [...readings]
        .sort((a, b) => new Date(a.capturedAt).getTime() - new Date(b.capturedAt).getTime())
        .map((r) => ({
          label: formatTimeOnly(new Date(r.capturedAt)),
          sys: r.systolic,
          dia: r.diastolic,
          pulse: r.pulse,
          count: 1,
        }));
    }
    return buckets;
  }

  if (range === 'month') {
    const labels = ['Wk 1', 'Wk 2', 'Wk 3', 'Wk 4', 'Now'];
    const buckets: TrendBucket[] = [];
    for (let w = 0; w < 5; w++) {
      const endDaysAgo = (4 - w) * 6;
      const startDaysAgo = endDaysAgo + 6;
      const items = readings.filter((r) => {
        const diffDays = (now.getTime() - new Date(r.capturedAt).getTime()) / (1000 * 60 * 60 * 24);
        return diffDays >= endDaysAgo && diffDays < startDaysAgo;
      });
      if (items.length > 0) {
        buckets.push({ label: labels[w], ...avg(items) });
      }
    }
    return buckets;
  }

  // year: group by calendar month (up to last 12 months)
  const buckets: TrendBucket[] = [];
  for (let i = 11; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const items = readings.filter((r) => {
      const rd = new Date(r.capturedAt);
      return rd.getFullYear() === d.getFullYear() && rd.getMonth() === d.getMonth();
    });
    if (items.length > 0) {
      buckets.push({
        label: d.toLocaleDateString('en-US', { month: 'short' }),
        ...avg(items),
      });
    }
  }
  return buckets;
}

export function getRangeTitle(range: TimeRange): {
  trendTitle: string;
  listTitle: string;
} {
  switch (range) {
    case 'day':
      return { trendTitle: "Today's Readings", listTitle: "Today's Logs" };
    case 'week':
      return { trendTitle: '7-Day Trendline', listTitle: "This Week's Logs" };
    case 'month':
      return { trendTitle: '30-Day Trendline', listTitle: "This Month's Logs" };
    case 'year':
      return { trendTitle: '12-Month Trendline', listTitle: "This Year's Logs" };
  }
}

export function isEveningReading(iso: string): boolean {
  const hour = new Date(iso).getHours();
  return hour >= 17 || hour < 5;
}
