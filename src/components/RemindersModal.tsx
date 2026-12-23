import React, { useState } from 'react';
import type { ReminderSettings } from '../types';

interface RemindersModalProps {
  settings: ReminderSettings;
  onUpdate: (next: ReminderSettings) => void;
  onClearAllReadings: () => void;
  onClose: () => void;
}

export const RemindersModal: React.FC<RemindersModalProps> = ({
  settings,
  onUpdate,
  onClearAllReadings,
  onClose,
}) => {
  const [confirmClear, setConfirmClear] = useState(false);
  return (
    <div
      className="fixed inset-0 z-40 bg-light-inverse-surface/45 backdrop-blur-[2px] flex items-end sm:items-center justify-center p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Family reminders and settings"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md bg-light-surface-container-lowest border border-light-outline-variant rounded-t-xl sm:rounded-xl p-page-margin flex flex-col gap-gutter-md animate-surface-enter shadow-warm-lg"
        onClick={(e) => e.stopPropagation()}
      >
        <header className="flex items-center justify-between gap-gutter-sm">
          <h2 className="font-headline text-headline-md text-light-on-surface">
            Reminders &amp; Data
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close reminders"
            className="w-9 h-9 rounded-full bg-light-surface-container-low text-light-on-surface flex items-center justify-center hover:bg-light-surface-container"
          >
            <span className="material-symbols-outlined text-title-md" aria-hidden="true">
              close
            </span>
          </button>
        </header>

        <div className="bg-light-surface-container-low border border-light-outline-variant rounded-lg p-3.5 flex items-center justify-between gap-gutter-sm">
          <div className="flex flex-col">
            <span className="font-label text-label-lg text-light-on-surface">
              Daily Family Check-in
            </span>
            <span className="font-body text-body-md text-light-on-surface-variant">
              Gentle reminder label on the home bell
            </span>
          </div>
          <input
            type="checkbox"
            checked={settings.enabled}
            onChange={(e) => onUpdate({ ...settings, enabled: e.target.checked })}
            className="w-5 h-5 rounded text-light-primary focus:ring-light-primary border-light-outline"
            aria-label="Enable daily family check-in reminder"
          />
        </div>

        {settings.enabled && (
          <label className="flex items-center justify-between gap-gutter-sm bg-light-surface-container-lowest border border-light-outline-variant rounded-lg px-3.5 py-2.5">
            <span className="font-label text-label-sm text-light-on-surface">
              Preferred time
            </span>
            <input
              type="time"
              value={settings.time}
              onChange={(e) => onUpdate({ ...settings, time: e.target.value })}
              className="px-2.5 py-1 rounded-md border border-light-outline-variant font-mono text-mono-sm text-light-on-surface"
            />
          </label>
        )}

        <div className="pt-2 border-t border-light-outline-variant flex items-center justify-between gap-gutter-sm">
          <div className="flex flex-col">
            <span className="font-body text-body-md text-light-on-surface-variant">
              Stored offline on this device (IndexedDB).
            </span>
            <span className="font-mono text-[12px] text-light-outline tabular-nums">
              Version v{__APP_VERSION__}
            </span>
          </div>
          {confirmClear ? (
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setConfirmClear(false)}
                className="font-label text-label-sm text-light-on-surface-variant"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  setConfirmClear(false);
                  onClearAllReadings();
                }}
                className="px-2.5 py-1 rounded-full bg-light-error text-light-on-error font-label text-label-sm"
              >
                Confirm clear
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setConfirmClear(true)}
              className="font-label text-label-sm text-light-error hover:underline shrink-0"
            >
              Clear all readings
            </button>
          )}
        </div>

        <button
          type="button"
          onClick={onClose}
          className="w-full py-3 rounded-full bg-light-primary text-light-on-primary font-label text-label-lg shadow-warm hover:bg-light-primary-container"
        >
          Done
        </button>
      </div>
    </div>
  );
};
