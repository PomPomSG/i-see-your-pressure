import React from 'react';
import type { BloodPressureReading, Profile } from '../types';
import {
  formatFriendlyTimestamp,
  getStatusMeta,
  isEveningReading,
} from '../utils/bp';

interface HomeViewProps {
  activeProfile: Profile;
  readings: BloodPressureReading[];
  onSnapClick: () => void;
  onGuideClick: () => void;
  onSeeAllClick: () => void;
  onSelectReading: (reading: BloodPressureReading) => void;
}

export const HomeView: React.FC<HomeViewProps> = ({
  activeProfile,
  readings,
  onSnapClick,
  onGuideClick,
  onSeeAllClick,
  onSelectReading,
}) => {
  const sorted = [...readings].sort(
    (a, b) => new Date(b.capturedAt).getTime() - new Date(a.capturedAt).getTime()
  );
  const latest = sorted[0] ?? null;
  const recent = sorted.slice(1, 4);
  const latestMeta = latest ? getStatusMeta(latest.status) : null;

  return (
    <main className="px-page-margin pt-gutter-sm flex flex-col gap-gutter-md animate-surface-enter">
      {/* Hero Mascot & Quick Snap Card */}
      <section className="bg-light-surface-container-low border border-light-outline-variant rounded-xl p-gutter-md flex flex-col gap-gutter-md">
        <div className="flex items-center gap-gutter-md">
          <img
            src="/images/mascot_heart.jpg"
            alt="Friendly heart mascot with glasses"
            className="w-20 h-20 rounded-lg object-cover shrink-0 border border-light-outline-variant bg-light-surface-container-lowest"
          />
          <div className="flex flex-col gap-gutter-xs">
            <h1 className="font-display text-display-lg-mobile text-light-on-surface text-balance">
              Hi {activeProfile.shortName}!
            </h1>
            <p className="font-body text-body-md text-light-on-surface-variant text-pretty">
              Snap your monitor screen and I will log the numbers with your phone clock.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onSnapClick}
          className="w-full inline-flex items-center justify-center gap-gutter-sm px-gutter-lg py-3.5 rounded-full bg-light-primary text-light-on-primary font-label text-label-lg shadow-warm-lg hover:bg-light-primary-container active:scale-95 transition-transform duration-state-change ease-state-change"
        >
          <span className="material-symbols-outlined text-title-md" aria-hidden="true">
            photo_camera
          </span>
          <span>Snap Monitor Now</span>
        </button>

        <button
          type="button"
          onClick={onGuideClick}
          className="w-full inline-flex items-center justify-center gap-1.5 py-1.5 rounded-full text-light-primary font-label text-label-sm hover:bg-light-surface-container transition-colors duration-state-change ease-state-change"
        >
          <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
            help
          </span>
          <span>How to strap cuff properly</span>
        </button>
      </section>

      {/* Latest Reading Card */}
      <article className="bg-light-surface-container-lowest border border-light-outline-variant rounded-lg p-gutter-md shadow-warm flex flex-col gap-gutter-sm">
        <header className="flex items-center justify-between gap-gutter-sm">
          <h2 className="font-title text-title-md text-light-on-surface">
            Latest Reading
          </h2>
          {latestMeta && (
            <span
              className={`inline-flex items-center gap-1 font-label text-label-sm px-3 py-1 rounded-full ${latestMeta.pillClass}`}
            >
              <span
                className="material-symbols-outlined icon-filled text-body-md"
                aria-hidden="true"
              >
                {latestMeta.icon}
              </span>
              <span>{latestMeta.label}</span>
            </span>
          )}
        </header>

        {latest ? (
          <>
            <button
              type="button"
              onClick={() => onSelectReading(latest)}
              className="text-left flex flex-col gap-gutter-sm w-full group"
            >
              <div className="flex items-baseline justify-between gap-gutter-sm pt-1">
                <div className="flex items-baseline gap-gutter-xs">
                  <span className="font-mono text-mono-lg text-light-on-surface tabular-nums group-hover:text-light-primary transition-colors">
                    {latest.systolic} / {latest.diastolic}
                  </span>
                  <span className="font-body text-body-md text-light-on-surface-variant">
                    mmHg
                  </span>
                </div>
                {latest.pulse !== undefined && (
                  <div className="flex items-center gap-1 px-2.5 py-1 rounded-md bg-light-tertiary-container text-light-on-tertiary-container">
                    <span className="material-symbols-outlined text-body-md" aria-hidden="true">
                      monitor_heart
                    </span>
                    <span className="font-label text-label-sm tabular-nums">
                      {latest.pulse} bpm
                    </span>
                  </div>
                )}
              </div>

              <div className="flex items-center justify-between gap-gutter-sm pt-2 border-t border-light-outline-variant">
                <span className="font-mono text-mono-sm text-light-on-surface-variant tabular-nums">
                  {formatFriendlyTimestamp(latest.capturedAt, 'Phone Clock')}
                </span>
                {latest.photoUri ? (
                  <span className="inline-flex items-center gap-1 font-label text-label-sm text-light-primary">
                    <span className="material-symbols-outlined text-body-md" aria-hidden="true">
                      photo_library
                    </span>
                    <span>Photo saved</span>
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 font-label text-label-sm text-light-on-surface-variant">
                    <span className="material-symbols-outlined text-body-md" aria-hidden="true">
                      chevron_right
                    </span>
                  </span>
                )}
              </div>
            </button>
          </>
        ) : (
          <div className="py-4 text-center flex flex-col items-center gap-2">
            <p className="font-body text-body-md text-light-on-surface-variant">
              No readings saved for {activeProfile.shortName} yet. Tap &ldquo;Snap Monitor Now&rdquo; to log the first one!
            </p>
          </div>
        )}
      </article>

      {/* Recent Logs */}
      <section className="flex flex-col gap-gutter-sm">
        <div className="flex items-center justify-between">
          <h2 className="font-headline text-title-md text-light-on-surface">
            Recent Check-ins
          </h2>
          <button
            type="button"
            onClick={onSeeAllClick}
            className="font-label text-label-sm text-light-primary hover:underline"
          >
            See all
          </button>
        </div>

        {recent.length > 0 ? (
          <div className="flex flex-col gap-gutter-sm">
            {recent.map((item) => {
              const evening = isEveningReading(item.capturedAt);
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onSelectReading(item)}
                  className="bg-light-surface-container-lowest border border-light-outline-variant rounded-lg p-3.5 flex items-center justify-between gap-gutter-sm hover:bg-light-surface-container-low active:scale-[0.99] transition-all duration-state-change ease-state-change text-left w-full"
                >
                  <div className="flex items-center gap-gutter-sm">
                    {item.photoUri ? (
                      <img
                        src={item.photoUri}
                        alt="Monitor snapshot"
                        className="w-10 h-10 rounded-md object-cover border border-light-outline-variant shrink-0"
                      />
                    ) : (
                      <div
                        className={`w-10 h-10 rounded-md flex items-center justify-center shrink-0 ${
                          evening
                            ? 'bg-light-tertiary-container text-light-on-tertiary-container'
                            : 'bg-light-secondary-container text-light-on-secondary-container'
                        }`}
                      >
                        <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                          {evening ? 'bedtime' : 'wb_sunny'}
                        </span>
                      </div>
                    )}
                    <div className="flex flex-col">
                      <span className="font-title text-title-md text-light-on-surface tabular-nums">
                        {item.systolic} / {item.diastolic} mmHg
                      </span>
                      <span className="font-mono text-mono-sm text-light-on-surface-variant tabular-nums">
                        {formatFriendlyTimestamp(item.capturedAt)}
                      </span>
                    </div>
                  </div>
                  <span className="material-symbols-outlined text-light-on-surface-variant" aria-hidden="true">
                    chevron_right
                  </span>
                </button>
              );
            })}
          </div>
        ) : (
          <div className="bg-light-surface-container-lowest border border-dashed border-light-outline-variant rounded-lg p-5 text-center font-body text-body-md text-light-on-surface-variant">
            More check-ins will appear here after your next snap.
          </div>
        )}
      </section>
    </main>
  );
};
