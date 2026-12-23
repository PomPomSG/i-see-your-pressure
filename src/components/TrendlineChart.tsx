import React, { useState } from 'react';
import type { TrendBucket } from '../utils/bp';

interface TrendlineChartProps {
  buckets: TrendBucket[];
}

export const TrendlineChart: React.FC<TrendlineChartProps> = ({ buckets }) => {
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);

  if (buckets.length === 0) {
    return (
      <div className="py-8 text-center font-body text-body-md text-light-on-surface-variant">
        Snap a reading to see your calm trendline grow here!
      </div>
    );
  }

  const width = 320;
  const height = 130;
  const padLeft = 36;
  const padRight = 14;
  const padTop = 20;
  const padBottom = 22;
  const usableH = height - padTop - padBottom;
  const usableW = width - padLeft - padRight;

  const allValues = buckets.flatMap((b) => [b.sys, b.dia]);
  const rawMin = Math.min(...allValues);
  const rawMax = Math.max(...allValues);
  const minVal = Math.floor((rawMin - 10) / 10) * 10;
  const maxVal = Math.ceil((rawMax + 10) / 10) * 10;
  const span = Math.max(20, maxVal - minVal);

  const getX = (i: number) => {
    if (buckets.length === 1) return padLeft + usableW / 2;
    return padLeft + (i / (buckets.length - 1)) * usableW;
  };

  const getY = (val: number) => {
    return padTop + ((maxVal - val) / span) * usableH;
  };

  const sysPoints = buckets.map((b, i) => `${getX(i).toFixed(1)},${getY(b.sys).toFixed(1)}`).join(' ');
  const diaPoints = buckets.map((b, i) => `${getX(i).toFixed(1)},${getY(b.dia).toFixed(1)}`).join(' ');

  const activeBucket =
    selectedIndex !== null && buckets[selectedIndex] ? buckets[selectedIndex] : null;

  return (
    <div className="w-full pt-1">
      {activeBucket && (
        <div className="mb-1.5 inline-flex items-center gap-2 px-2.5 py-1 rounded-full bg-light-surface-container-low border border-light-outline-variant text-light-on-surface font-mono text-mono-sm tabular-nums animate-gentle-pop">
          <span className="font-label text-label-sm text-light-on-surface-variant">
            {activeBucket.label}:
          </span>
          <span className="text-light-primary font-bold">{activeBucket.sys}</span>
          <span>/</span>
          <span className="text-light-secondary font-bold">{activeBucket.dia}</span>
          <span>mmHg</span>
          {activeBucket.pulse !== undefined && (
            <span className="text-light-tertiary">• {activeBucket.pulse} bpm</span>
          )}
        </div>
      )}

      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="w-full h-36 overflow-visible"
        role="img"
        aria-label="Systolic and diastolic blood pressure trendline"
      >
        {/* Subtle horizontal guide lines */}
        <g className="text-light-outline-variant">
          <line x1="28" y1="22" x2="310" y2="22" stroke="currentColor" strokeWidth="1" strokeDasharray="4 4" />
          <line x1="28" y1="62" x2="310" y2="62" stroke="currentColor" strokeWidth="1" strokeDasharray="4 4" />
          <line x1="28" y1="102" x2="310" y2="102" stroke="currentColor" strokeWidth="1" strokeDasharray="4 4" />
        </g>

        {/* Subtle Y-axis reference labels */}
        <g
          className="fill-light-outline"
          textAnchor="end"
          style={{ fontSize: '9px', fontFamily: 'Cousine, monospace' }}
        >
          <text x="24" y="25">{maxVal}</text>
          <text x="24" y="65">{Math.round((maxVal + minVal) / 2)}</text>
          <text x="24" y="105">{minVal}</text>
        </g>

        {/* Systolic Line (Coral-Berry) */}
        <g className="text-light-primary">
          {buckets.length > 1 && (
            <polyline
              fill="none"
              stroke="currentColor"
              strokeWidth="3"
              strokeLinecap="round"
              strokeLinejoin="round"
              points={sysPoints}
            />
          )}
          {buckets.map((b, i) => {
            const isLast = i === buckets.length - 1;
            const isSelected = selectedIndex === i;
            return (
              <circle
                key={`sys-${b.label}-${i}`}
                cx={getX(i)}
                cy={getY(b.sys)}
                r={isSelected ? 6 : isLast ? 4.5 : 4}
                fill="currentColor"
                className="cursor-pointer transition-all"
                onClick={() => setSelectedIndex(isSelected ? null : i)}
                onMouseEnter={() => setSelectedIndex(i)}
              />
            );
          })}
        </g>

        {/* Diastolic Line (Mint-Teal) */}
        <g className="text-light-secondary">
          {buckets.length > 1 && (
            <polyline
              fill="none"
              stroke="currentColor"
              strokeWidth="3"
              strokeLinecap="round"
              strokeLinejoin="round"
              points={diaPoints}
            />
          )}
          {buckets.map((b, i) => {
            const isLast = i === buckets.length - 1;
            const isSelected = selectedIndex === i;
            return (
              <circle
                key={`dia-${b.label}-${i}`}
                cx={getX(i)}
                cy={getY(b.dia)}
                r={isSelected ? 6 : isLast ? 4.5 : 4}
                fill="currentColor"
                className="cursor-pointer transition-all"
                onClick={() => setSelectedIndex(isSelected ? null : i)}
                onMouseEnter={() => setSelectedIndex(i)}
              />
            );
          })}
        </g>
      </svg>

      {/* X-Axis Labels */}
      <div className="flex items-center justify-between pl-9 pr-3 pt-1 font-mono text-mono-sm text-light-on-surface-variant tabular-nums">
        {buckets.map((b, i) => (
          <button
            key={`lbl-${b.label}-${i}`}
            type="button"
            onClick={() => setSelectedIndex(selectedIndex === i ? null : i)}
            className={
              selectedIndex === i
                ? 'text-light-primary font-bold'
                : 'hover:text-light-on-surface transition-colors'
            }
          >
            {b.label}
          </button>
        ))}
      </div>
    </div>
  );
};
