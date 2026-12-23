import React, { useMemo, useState } from 'react';
import type { BloodPressureReading, Profile, TimeRange } from '../types';
import {
  buildTrendBuckets,
  computePeriodStats,
  filterReadingsByRange,
  formatFriendlyTimestamp,
  getRangeTitle,
  getStatusMeta,
  isEveningReading,
} from '../utils/bp';
import { exportReadingsCsv } from '../utils/csv';
import { TrendlineChart } from './TrendlineChart';

interface LogbookViewProps {
  activeProfile: Profile;
  readings: BloodPressureReading[];
  onSelectReading: (reading: BloodPressureReading) => void;
  onNotify: (message: string) => void;
}

const RANGES: Array<{ id: TimeRange; label: string }> = [
  { id: 'day', label: 'Day' },
  { id: 'week', label: 'Week' },
  { id: 'month', label: 'Month' },
  { id: 'year', label: 'Year' },
];

export const LogbookView: React.FC<LogbookViewProps> = ({
  activeProfile,
  readings,
  onSelectReading,
  onNotify,
}) => {
  const [range, setRange] = useState<TimeRange>('week');
  const [exportMenuOpen, setExportMenuOpen] = useState(false);

  const filteredReadings = useMemo(
    () => filterReadingsByRange(readings, range),
    [readings, range]
  );

  const stats = useMemo(
    () => computePeriodStats(filteredReadings),
    [filteredReadings]
  );

  const trendBuckets = useMemo(() => {
    if (range === 'day') return [];
    return buildTrendBuckets(filteredReadings, range);
  }, [filteredReadings, range]);

  const { trendTitle, listTitle } = getRangeTitle(range);
  const periodMeta = stats ? getStatusMeta(stats.dominantStatus) : null;

  const handleExport = async (scope: 'range' | 'all') => {
    setExportMenuOpen(false);
    const targetReadings = scope === 'all' ? readings : filteredReadings;
    if (targetReadings.length === 0) {
      onNotify(`No readings to export for ${activeProfile.shortName} in this range.`);
      return;
    }
    const mode = await exportReadingsCsv(
      activeProfile,
      targetReadings,
      scope === 'all' ? 'all' : range
    );
    onNotify(
      mode === 'shared'
        ? `Ready to share ${activeProfile.shortName}'s CSV (${targetReadings.length} rows).`
        : `Downloaded ${activeProfile.shortName}'s CSV (${targetReadings.length} rows).`
    );
  };

  return (
    <main className="px-page-margin pt-gutter-sm flex flex-col gap-gutter-md animate-surface-enter">
      {/* Page Title & Segmented Timeframe Control */}
      <section className="flex flex-col gap-gutter-sm">
        <div className="flex items-center justify-between gap-gutter-sm">
          <h1 className="font-headline text-headline-md text-light-on-surface">
            {activeProfile.shortName}&rsquo;s Logbook
          </h1>
          {periodMeta && (
            <span
              className={`font-label text-label-sm px-3 py-1 rounded-full shrink-0 ${periodMeta.pillClass}`}
            >
              {periodMeta.label}
            </span>
          )}
        </div>

        <div
          role="tablist"
          aria-label="Log timeframe"
          className="grid grid-cols-4 gap-1 p-1 rounded-full bg-light-surface-container-low border border-light-outline-variant"
        >
          {RANGES.map((tab) => {
            const active = tab.id === range;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setRange(tab.id)}
                className={
                  active
                    ? 'py-2 rounded-full font-label text-label-sm bg-light-primary text-light-on-primary shadow-sm transition-colors duration-state-change ease-state-change'
                    : 'py-2 rounded-full font-label text-label-sm text-light-on-surface-variant hover:text-light-on-surface transition-colors duration-state-change ease-state-change'
                }
              >
                {tab.label}
              </button>
            );
          })}
        </div>
      </section>

      {/* Trendline Card (Visible in Week, Month, Year; hidden in Day) */}
      {range !== 'day' && (
        <article className="bg-light-surface-container-lowest border border-light-outline-variant rounded-lg p-gutter-md shadow-warm flex flex-col gap-gutter-sm animate-gentle-pop">
          <header className="flex items-center justify-between gap-gutter-sm">
            <div className="flex flex-col">
              <h2 className="font-title text-title-md text-light-on-surface">
                {trendTitle}
              </h2>
              <span className="font-mono text-mono-sm text-light-on-surface-variant tabular-nums">
                {stats
                  ? `Avg ${stats.avgSys} / ${stats.avgDia} mmHg${
                      stats.avgPulse !== undefined ? ` • ${stats.avgPulse} bpm` : ''
                    }`
                  : 'No readings in this timeframe'}
              </span>
            </div>
            <div className="flex items-center gap-gutter-sm shrink-0">
              <span className="inline-flex items-center gap-1 font-label text-label-sm text-light-primary">
                <span className="w-2.5 h-2.5 rounded-full bg-light-primary inline-block" />
                <span>Sys</span>
              </span>
              <span className="inline-flex items-center gap-1 font-label text-label-sm text-light-secondary">
                <span className="w-2.5 h-2.5 rounded-full bg-light-secondary inline-block" />
                <span>Dia</span>
              </span>
            </div>
          </header>

          <TrendlineChart buckets={trendBuckets} />
        </article>
      )}

      {/* Saved Readings List */}
      <section aria-label="Recorded readings" className="flex flex-col gap-gutter-sm">
        <div className="flex items-center justify-between gap-gutter-sm relative">
          <div className="flex items-baseline gap-gutter-xs">
            <h2 className="font-headline text-title-md text-light-on-surface">
              {listTitle}
            </h2>
            <span className="font-label text-label-sm text-light-on-surface-variant tabular-nums">
              ({filteredReadings.length})
            </span>
          </div>

          <div className="relative">
            <button
              type="button"
              onClick={() => setExportMenuOpen((v) => !v)}
              aria-expanded={exportMenuOpen}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-light-surface-container-lowest border border-light-outline-variant text-light-primary font-label text-label-sm shrink-0 hover:bg-light-surface-container-low active:scale-95 transition-transform duration-state-change ease-state-change"
            >
              <span className="material-symbols-outlined text-body-md" aria-hidden="true">
                ios_share
              </span>
              <span>Export CSV</span>
            </button>

            {exportMenuOpen && (
              <>
                <div
                  className="fixed inset-0 z-20"
                  onClick={() => setExportMenuOpen(false)}
                  aria-hidden="true"
                />
                <div className="absolute right-0 mt-1.5 w-52 bg-white border border-light-outline-variant rounded-lg shadow-warm-lg p-1.5 z-30">
                  <button
                    type="button"
                    onClick={() => handleExport('range')}
                    className="w-full text-left px-3 py-2 rounded-md hover:bg-light-surface-container-low font-label text-label-sm text-light-on-surface flex items-center justify-between gap-2"
                  >
                    <span>Current {range} view</span>
                    <span className="font-mono text-mono-sm text-light-on-surface-variant tabular-nums">
                      {filteredReadings.length}
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleExport('all')}
                    className="w-full text-left px-3 py-2 rounded-md hover:bg-light-surface-container-low font-label text-label-sm text-light-on-surface flex items-center justify-between gap-2"
                  >
                    <span>All {activeProfile.shortName}&rsquo;s logs</span>
                    <span className="font-mono text-mono-sm text-light-on-surface-variant tabular-nums">
                      {readings.length}
                    </span>
                  </button>
                </div>
              </>
            )}
          </div>
        </div>

        {filteredReadings.length > 0 ? (
          <div className="flex flex-col gap-gutter-sm">
            {filteredReadings.map((item) => {
              const meta = getStatusMeta(item.status);
              const evening = isEveningReading(item.capturedAt);
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onSelectReading(item)}
                  className="bg-light-surface-container-lowest border border-light-outline-variant rounded-lg p-3.5 flex items-center justify-between gap-gutter-sm hover:bg-light-surface-container-low active:scale-[0.99] transition-all duration-state-change ease-state-change text-left w-full"
                >
                  <div className="flex items-center gap-gutter-sm min-w-0">
                    {item.photoUri ? (
                      <img
                        src={item.photoUri}
                        alt="Monitor snapshot"
                        className="w-11 h-11 rounded-md object-cover border border-light-outline-variant shrink-0"
                      />
                    ) : (
                      <div
                        className={`w-11 h-11 rounded-md flex items-center justify-center shrink-0 ${
                          evening
                            ? 'bg-light-surface-container text-light-primary'
                            : 'bg-light-tertiary-container text-light-on-tertiary-container'
                        }`}
                      >
                        <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                          {evening ? 'bedtime' : 'wb_sunny'}
                        </span>
                      </div>
                    )}
                    <div className="flex flex-col min-w-0">
                      <span className="font-title text-title-md text-light-on-surface tabular-nums">
                        {item.systolic} / {item.diastolic} mmHg
                      </span>
                      <span className="font-mono text-mono-sm text-light-on-surface-variant tabular-nums truncate">
                        {formatFriendlyTimestamp(
                          item.capturedAt,
                          item.pulse !== undefined ? `${item.pulse} bpm` : undefined
                        )}
                      </span>
                    </div>
                  </div>
                  <span
                    className={`font-label text-label-sm px-2.5 py-1 rounded-full shrink-0 ${meta.pillClass}`}
                  >
                    {meta.shortLabel}
                  </span>
                </button>
              );
            })}
          </div>
        ) : (
          <div className="bg-light-surface-container-lowest border border-dashed border-light-outline-variant rounded-lg p-6 text-center flex flex-col items-center gap-2">
            <span className="material-symbols-outlined text-[32px] text-light-outline" aria-hidden="true">
              calendar_today
            </span>
            <p className="font-body text-body-md text-light-on-surface-variant">
              No check-ins recorded for {activeProfile.shortName} in this {range}.
            </p>
          </div>
        )}
      </section>
    </main>
  );
};
