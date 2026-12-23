import React from 'react';

interface AppHeaderProps {
  onOpenReminders: () => void;
  reminderEnabled: boolean;
}

export const AppHeader: React.FC<AppHeaderProps> = ({
  onOpenReminders,
  reminderEnabled,
}) => {
  return (
    <header className="px-page-margin pt-gutter-lg pb-gutter-sm flex items-center justify-between gap-gutter-sm">
      <div className="flex items-center gap-gutter-sm">
        <div className="w-10 h-10 rounded-full bg-light-primary-container text-light-on-primary-container flex items-center justify-center shadow-sm shrink-0">
          <span className="material-symbols-outlined icon-filled text-title-md" aria-hidden="true">
            visibility
          </span>
        </div>
        <div className="flex flex-col">
          <span className="font-headline text-title-md text-light-on-surface leading-tight">
            I See Your Pressure
          </span>
          <span className="font-label text-label-sm text-light-on-surface-variant">
            Family BP Companion <span className="font-mono text-[11px] opacity-75">• v{__APP_VERSION__}</span>
          </span>
        </div>
      </div>

      <button
        type="button"
        onClick={onOpenReminders}
        aria-label="Family reminders and settings"
        className="relative inline-flex items-center justify-center w-10 h-10 rounded-full bg-light-surface-container-lowest border border-light-outline-variant text-light-on-surface hover:bg-light-surface-container-low active:scale-95 transition-transform duration-state-change ease-state-change shrink-0"
      >
        <span className="material-symbols-outlined text-title-md" aria-hidden="true">
          notifications
        </span>
        {reminderEnabled && (
          <span
            className="absolute top-2 right-2 w-2 h-2 rounded-full bg-light-secondary ring-2 ring-light-surface-container-lowest"
            aria-hidden="true"
          />
        )}
      </button>
    </header>
  );
};
