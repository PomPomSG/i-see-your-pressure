import React from 'react';

interface CuffGuideViewProps {
  onBack: () => void;
  onSnapClick: () => void;
}

const STEPS = [
  {
    step: 'Step 1',
    title: 'Wrap on bare upper arm',
    body: 'Roll up your sleeve and place the cuff 1–2 cm above the elbow crease—snug enough to fit two fingers under.',
    image: '/images/cuff_step1_arm.jpg',
    alt: 'Cuff wrapped on bare upper arm 2 cm above the elbow',
    badgeClass: 'bg-light-surface-container-low text-light-primary',
  },
  {
    step: 'Step 2',
    title: 'Tube inside & down',
    body: 'Keep the air tube on the inside of your arm, pointing down toward your hand and the floor—never up toward your head.',
    image: '/images/cuff_step2_tube.jpg',
    alt: 'Air tube centered on the inside of the arm pointing down toward the hand',
    badgeClass: 'bg-light-secondary-container text-light-on-secondary-container',
  },
  {
    step: 'Step 3',
    title: 'Rest arm at heart level',
    body: 'Sit with both feet flat on the floor and rest your forearm on a table so the cuff stays level with your heart.',
    image: '/images/cuff_step3_heart_level.jpg',
    alt: 'Seated calmly with cuffed forearm resting on a table at heart level',
    badgeClass: 'bg-light-tertiary-container text-light-on-tertiary-container',
  },
  {
    step: 'Step 4',
    title: 'Stay still, then snap!',
    body: 'Relax quietly while the cuff inflates, then tap Snap Monitor to log your numbers with your phone clock.',
    image: '/images/cuff_step4_snap.jpg',
    alt: 'Smartphone taking a photo of a digital blood pressure monitor',
    badgeClass: 'bg-light-surface-container-low text-light-primary',
  },
];

export const CuffGuideView: React.FC<CuffGuideViewProps> = ({
  onBack,
  onSnapClick,
}) => {
  return (
    <div className="min-h-screen max-w-md mx-auto bg-light-surface flex flex-col justify-between pb-gutter-lg animate-surface-enter">
      <div>
        {/* Contextual Task Header */}
        <header className="px-page-margin pt-gutter-lg pb-gutter-sm flex items-center justify-between gap-gutter-sm">
          <button
            type="button"
            onClick={onBack}
            aria-label="Back"
            className="inline-flex items-center justify-center w-10 h-10 rounded-full bg-light-surface-container-lowest border border-light-outline-variant text-light-on-surface hover:bg-light-surface-container-low active:scale-95 transition-transform duration-state-change ease-state-change shrink-0"
          >
            <span className="material-symbols-outlined text-title-md" aria-hidden="true">
              arrow_back
            </span>
          </button>

          <h1 className="font-headline text-headline-md text-light-on-surface text-center">
            How to Strap Cuff
          </h1>

          <span className="font-label text-label-sm px-2.5 py-1 rounded-full bg-light-tertiary-container text-light-on-tertiary-container shrink-0">
            4 Steps
          </span>
        </header>

        {/* Intro Note */}
        <div className="px-page-margin pb-gutter-md">
          <p className="font-body text-body-md text-light-on-surface-variant text-pretty">
            Follow these four quick tips before you press start so every family reading is accurate.
          </p>
        </div>

        {/* 4 Illustrated Cuff Steps */}
        <main className="px-page-margin flex flex-col gap-gutter-md">
          {STEPS.map((item) => (
            <article
              key={item.step}
              className="bg-light-surface-container-lowest border border-light-outline-variant rounded-lg overflow-hidden shadow-warm flex flex-col"
            >
              <img
                src={item.image}
                alt={item.alt}
                className="w-full h-44 object-cover border-b border-light-outline-variant"
              />
              <div className="p-gutter-md flex flex-col gap-gutter-xs">
                <div className="flex items-center justify-between gap-gutter-sm">
                  <h2 className="font-title text-title-md text-light-on-surface">
                    {item.title}
                  </h2>
                  <span
                    className={`font-label text-label-sm px-2.5 py-0.5 rounded-full shrink-0 ${item.badgeClass}`}
                  >
                    {item.step}
                  </span>
                </div>
                <p className="font-body text-body-md text-light-on-surface-variant text-pretty">
                  {item.body}
                </p>
              </div>
            </article>
          ))}

          {/* Primary Action */}
          <div className="pt-gutter-xs">
            <button
              type="button"
              onClick={onSnapClick}
              className="w-full inline-flex items-center justify-center gap-gutter-sm px-gutter-lg py-3.5 rounded-full bg-light-primary text-light-on-primary font-label text-label-lg shadow-warm-lg hover:bg-light-primary-container active:scale-95 transition-transform duration-state-change ease-state-change"
            >
              <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                photo_camera
              </span>
              <span>Got It, Snap Monitor!</span>
            </button>
          </div>
        </main>
      </div>
    </div>
  );
};
