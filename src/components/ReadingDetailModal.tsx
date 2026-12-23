import React from 'react';
import type { BloodPressureReading, Profile } from '../types';
import { formatFullTimestamp, getStatusMeta } from '../utils/bp';

interface ReadingDetailModalProps {
  profile: Profile;
  reading: BloodPressureReading;
  onClose: () => void;
  onDelete: (id: string) => void;
}

export const ReadingDetailModal: React.FC<ReadingDetailModalProps> = ({
  profile,
  reading,
  onClose,
  onDelete,
}) => {
  const meta = getStatusMeta(reading.status);

  return (
    <div
      className="fixed inset-0 z-40 bg-light-inverse-surface/45 backdrop-blur-[2px] flex items-end sm:items-center justify-center p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Reading details"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md bg-light-surface-container-lowest border border-light-outline-variant rounded-t-xl sm:rounded-xl p-page-margin flex flex-col gap-gutter-md animate-surface-enter shadow-warm-lg"
        onClick={(e) => e.stopPropagation()}
      >
        <header className="flex items-center justify-between gap-gutter-sm">
          <div className="flex flex-col">
            <h2 className="font-headline text-headline-md text-light-on-surface">
              {profile.shortName}&rsquo;s Reading
            </h2>
            <span className="font-mono text-mono-sm text-light-on-surface-variant tabular-nums">
              {formatFullTimestamp(reading.capturedAt)}
            </span>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close reading details"
            className="w-9 h-9 rounded-full bg-light-surface-container-low text-light-on-surface flex items-center justify-center hover:bg-light-surface-container"
          >
            <span className="material-symbols-outlined text-title-md" aria-hidden="true">
              close
            </span>
          </button>
        </header>

        {reading.photoUri && (
          <div className="rounded-lg overflow-hidden border border-light-outline-variant bg-light-surface-container-low">
            <img
              src={reading.photoUri}
              alt="Saved blood pressure monitor snapshot"
              className="w-full h-52 object-cover"
            />
          </div>
        )}

        <div className="grid grid-cols-3 gap-gutter-sm bg-light-surface-container-low rounded-md p-3 text-center">
          <div className="flex flex-col">
            <span className="font-label text-label-sm text-light-on-surface-variant">Systolic</span>
            <span className="font-mono text-mono-lg text-light-primary tabular-nums">
              {reading.systolic}
            </span>
          </div>
          <div className="flex flex-col">
            <span className="font-label text-label-sm text-light-on-surface-variant">Diastolic</span>
            <span className="font-mono text-mono-lg text-light-secondary tabular-nums">
              {reading.diastolic}
            </span>
          </div>
          <div className="flex flex-col">
            <span className="font-label text-label-sm text-light-on-surface-variant">Pulse</span>
            <span className="font-mono text-mono-lg text-light-tertiary tabular-nums">
              {reading.pulse ?? '—'}
            </span>
          </div>
        </div>

        <div className={`rounded-lg px-3.5 py-2.5 flex items-center gap-gutter-sm ${meta.pillClass}`}>
          <span className="material-symbols-outlined icon-filled text-title-md shrink-0" aria-hidden="true">
            {meta.icon}
          </span>
          <span className="font-body text-body-md">{meta.message}</span>
        </div>

        <footer className="flex items-center gap-gutter-sm">
          <button
            type="button"
            onClick={() => onDelete(reading.id)}
            className="inline-flex items-center justify-center gap-1 px-4 py-3 rounded-full bg-light-error-container text-light-on-error-container font-label text-label-sm hover:brightness-95"
          >
            <span className="material-symbols-outlined text-body-md" aria-hidden="true">
              delete
            </span>
            <span>Delete</span>
          </button>
          <button
            type="button"
            onClick={onClose}
            className="flex-1 py-3 rounded-full bg-light-primary text-light-on-primary font-label text-label-lg shadow-warm hover:bg-light-primary-container"
          >
            Done
          </button>
        </footer>
      </div>
    </div>
  );
};
