import React from 'react';
import { MAX_PROFILES, resolveAvatarSrc, type Profile } from '../types';

interface ProfileSwitcherProps {
  profiles: Profile[];
  activeProfileId: string;
  onSelectProfile: (id: string) => void;
  onOpenManage: () => void;
}

export const ProfileSwitcher: React.FC<ProfileSwitcherProps> = ({
  profiles,
  activeProfileId,
  onSelectProfile,
  onOpenManage,
}) => {
  return (
    <section aria-label="Family profiles" className="px-page-margin py-gutter-sm">
      <div className="flex items-center gap-gutter-sm overflow-x-auto no-scrollbar pb-1">
        {profiles.map((profile) => {
          const active = profile.id === activeProfileId;
          return (
            <button
              key={profile.id}
              type="button"
              onClick={() => onSelectProfile(profile.id)}
              aria-pressed={active}
              className={
                active
                  ? 'inline-flex items-center gap-gutter-xs pl-1.5 pr-3.5 py-1.5 rounded-full bg-light-primary text-light-on-primary font-label text-label-sm shadow-warm shrink-0 transition-colors duration-state-change ease-state-change active:scale-95'
                  : 'inline-flex items-center gap-gutter-xs pl-1.5 pr-3.5 py-1.5 rounded-full bg-light-surface-container-lowest border border-light-outline-variant text-light-on-surface font-label text-label-sm shrink-0 hover:bg-light-surface-container-low transition-colors duration-state-change ease-state-change active:scale-95'
              }
            >
              <img
                src={resolveAvatarSrc(profile.avatarId)}
                alt={profile.shortName}
                className={
                  active
                    ? 'w-7 h-7 rounded-full object-cover border border-light-on-primary'
                    : 'w-7 h-7 rounded-full object-cover'
                }
              />
              <span>{profile.name}</span>
            </button>
          );
        })}

        <button
          type="button"
          onClick={onOpenManage}
          aria-label={`Customize family profiles (${profiles.length} of ${MAX_PROFILES})`}
          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-light-surface-container-low border border-light-outline-variant text-light-on-surface-variant font-label text-label-sm shrink-0 hover:bg-light-surface-container transition-colors duration-state-change ease-state-change active:scale-95"
        >
          <span className="material-symbols-outlined text-body-md" aria-hidden="true">
            {profiles.length < MAX_PROFILES ? 'person_add' : 'edit'}
          </span>
          <span className="tabular-nums">
            Edit ({profiles.length}/{MAX_PROFILES})
          </span>
        </button>
      </div>
    </section>
  );
};
