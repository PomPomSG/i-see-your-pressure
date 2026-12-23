import React, { useRef, useState } from 'react';
import {
  deriveShortName,
  MAX_PROFILES,
  PRESET_AVATARS,
  resolveAvatarSrc,
  type Profile,
} from '../types';
import { compressImageToDataUrl, readFileAsDataUrl } from '../utils/ocr';

interface ProfileManagerModalProps {
  profiles: Profile[];
  onClose: () => void;
  onSaveProfiles: (next: Profile[]) => void;
}

export const ProfileManagerModal: React.FC<ProfileManagerModalProps> = ({
  profiles,
  onClose,
  onSaveProfiles,
}) => {
  const [draft, setDraft] = useState<Profile[]>(() => profiles.map((p) => ({ ...p })));
  const [editingId, setEditingId] = useState<string | null>(null);
  const [newName, setNewName] = useState('');
  const [newAvatar, setNewAvatar] = useState('mascot');
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const uploadTargetIdRef = useRef<string | null>(null);

  const isFull = draft.length >= MAX_PROFILES;

  const handleRename = (id: string, name: string) => {
    setDraft((prev) =>
      prev.map((p) =>
        p.id === id ? { ...p, name, shortName: deriveShortName(name) } : p
      )
    );
  };

  const handleAvatarChange = (id: string, avatarId: string) => {
    setDraft((prev) =>
      prev.map((p) => (p.id === id ? { ...p, avatarId } : p))
    );
  };

  const handleDelete = (id: string) => {
    if (draft.length <= 1) return;
    setDraft((prev) => prev.filter((p) => p.id !== id));
    if (editingId === id) setEditingId(null);
  };

  const handleAdd = () => {
    if (isFull) return;
    const trimmed = newName.trim();
    if (!trimmed) return;
    const added: Profile = {
      id: `p-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      name: trimmed,
      shortName: deriveShortName(trimmed),
      avatarId: newAvatar,
      createdAt: new Date().toISOString(),
    };
    setDraft((prev) => [...prev, added]);
    setNewName('');
    setNewAvatar('mascot');
  };

  const triggerPhotoUpload = (targetId: string) => {
    uploadTargetIdRef.current = targetId;
    fileInputRef.current?.click();
  };

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    const targetId = uploadTargetIdRef.current;
    if (!file || !targetId) return;
    try {
      const rawUrl = await readFileAsDataUrl(file);
      const img = await new Promise<HTMLImageElement>((resolve, reject) => {
        const el = new Image();
        el.onload = () => resolve(el);
        el.onerror = reject;
        el.src = rawUrl;
      });
      const thumb = await compressImageToDataUrl(img, 256, 0.85);
      if (targetId === '__new__') {
        setNewAvatar(thumb);
      } else {
        handleAvatarChange(targetId, thumb);
      }
    } finally {
      e.target.value = '';
    }
  };

  const handleDone = () => {
    const cleaned = draft
      .map((p) => ({
        ...p,
        name: p.name.trim() || 'Family Member',
        shortName: deriveShortName(p.name.trim() || 'Family'),
      }))
      .slice(0, MAX_PROFILES);
    onSaveProfiles(cleaned);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-40 bg-light-inverse-surface/45 backdrop-blur-[2px] flex items-end sm:items-center justify-center p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Manage family profiles"
    >
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={handlePhotoUpload}
      />

      <div className="w-full max-w-md bg-light-surface border border-light-outline-variant rounded-t-xl sm:rounded-xl max-h-[90vh] flex flex-col overflow-hidden animate-surface-enter shadow-warm-lg">
        <header className="px-page-margin pt-gutter-md pb-gutter-sm border-b border-light-outline-variant flex items-center justify-between gap-gutter-sm bg-light-surface-container-lowest">
          <div className="flex items-center gap-gutter-sm">
            <h2 className="font-headline text-headline-md text-light-on-surface">
              Family Profiles
            </h2>
            <span
              className={`font-label text-label-sm px-2.5 py-0.5 rounded-full tabular-nums ${
                isFull
                  ? 'bg-light-tertiary-container text-light-on-tertiary-container'
                  : 'bg-light-secondary-container text-light-on-secondary-container'
              }`}
            >
              {draft.length}/{MAX_PROFILES}
            </span>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close profile manager"
            className="w-9 h-9 rounded-full bg-light-surface-container-low text-light-on-surface flex items-center justify-center hover:bg-light-surface-container"
          >
            <span className="material-symbols-outlined text-title-md" aria-hidden="true">
              close
            </span>
          </button>
        </header>

        <div className="p-page-margin overflow-y-auto flex flex-col gap-gutter-md">
          <p className="font-body text-body-md text-light-on-surface-variant">
            Keep up to {MAX_PROFILES} family profiles on this device. Tap any name or avatar to customize it.
          </p>

          <div className="flex flex-col gap-gutter-sm">
            {draft.map((profile) => {
              const isExpanded = editingId === profile.id;
              return (
                <div
                  key={profile.id}
                  className="bg-light-surface-container-lowest border border-light-outline-variant rounded-lg p-3 flex flex-col gap-gutter-sm"
                >
                  <div className="flex items-center gap-gutter-sm">
                    <button
                      type="button"
                      onClick={() => triggerPhotoUpload(profile.id)}
                      aria-label={`Upload photo for ${profile.name}`}
                      className="relative w-12 h-12 rounded-full shrink-0 border border-light-outline-variant bg-light-surface-container-low"
                    >
                      <img
                        src={resolveAvatarSrc(profile.avatarId)}
                        alt={profile.name}
                        className="w-full h-full object-cover rounded-full"
                      />
                      <span className="absolute -bottom-1 -right-1 w-5 h-5 rounded-full bg-light-primary text-light-on-primary flex items-center justify-center">
                        <span className="material-symbols-outlined text-[12px]" aria-hidden="true">
                          edit
                        </span>
                      </span>
                    </button>

                    <input
                      type="text"
                      value={profile.name}
                      onChange={(e) => handleRename(profile.id, e.target.value)}
                      maxLength={24}
                      aria-label="Profile display name"
                      className="flex-1 min-w-0 px-3 py-2 rounded-md bg-light-surface-container-low border border-light-outline-variant font-label text-label-lg text-light-on-surface focus:border-light-primary focus:ring-light-primary"
                    />

                    <button
                      type="button"
                      onClick={() => setEditingId(isExpanded ? null : profile.id)}
                      aria-label="Choose preset avatar"
                      className="w-9 h-9 rounded-full bg-light-surface-container-low text-light-on-surface-variant flex items-center justify-center hover:text-light-primary shrink-0"
                    >
                      <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                        face
                      </span>
                    </button>

                    {draft.length > 1 && (
                      <button
                        type="button"
                        onClick={() => handleDelete(profile.id)}
                        aria-label={`Remove ${profile.name}`}
                        className="w-9 h-9 rounded-full bg-light-error-container/60 text-light-error flex items-center justify-center hover:bg-light-error-container shrink-0"
                      >
                        <span className="material-symbols-outlined text-body-md" aria-hidden="true">
                          delete
                        </span>
                      </button>
                    )}
                  </div>

                  {isExpanded && (
                    <div className="flex items-center gap-2 pt-2 border-t border-light-outline-variant overflow-x-auto no-scrollbar">
                      {PRESET_AVATARS.map((av) => (
                        <button
                          key={av.id}
                          type="button"
                          onClick={() => handleAvatarChange(profile.id, av.id)}
                          aria-label={av.label}
                          className={`w-10 h-10 rounded-full overflow-hidden shrink-0 border-2 transition-transform active:scale-95 ${
                            profile.avatarId === av.id
                              ? 'border-light-primary'
                              : 'border-light-outline-variant'
                          }`}
                        >
                          <img src={av.src} alt={av.label} className="w-full h-full object-cover" />
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {/* Add Profile Section */}
          {!isFull ? (
            <div className="bg-light-surface-container-low border border-dashed border-light-outline-variant rounded-lg p-3.5 flex flex-col gap-gutter-sm">
              <span className="font-label text-label-sm text-light-on-surface">
                Add a Family Member ({draft.length}/{MAX_PROFILES})
              </span>
              <div className="flex items-center gap-gutter-sm">
                <button
                  type="button"
                  onClick={() => triggerPhotoUpload('__new__')}
                  className="w-11 h-11 rounded-full overflow-hidden border border-light-outline-variant shrink-0"
                  aria-label="Choose photo for new member"
                >
                  <img
                    src={resolveAvatarSrc(newAvatar)}
                    alt="New profile avatar"
                    className="w-full h-full object-cover"
                  />
                </button>
                <input
                  type="text"
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  maxLength={24}
                  placeholder="e.g. Grandma, Sam (6)"
                  className="flex-1 min-w-0 px-3 py-2 rounded-md bg-light-surface-container-lowest border border-light-outline-variant font-body text-body-md text-light-on-surface focus:border-light-primary focus:ring-light-primary"
                />
                <button
                  type="button"
                  onClick={handleAdd}
                  disabled={!newName.trim()}
                  className="px-4 py-2 rounded-full bg-light-primary text-light-on-primary font-label text-label-sm disabled:opacity-45 shrink-0"
                >
                  Add
                </button>
              </div>
              <div className="flex items-center gap-2 overflow-x-auto no-scrollbar">
                {PRESET_AVATARS.map((av) => (
                  <button
                    key={av.id}
                    type="button"
                    onClick={() => setNewAvatar(av.id)}
                    className={`w-8 h-8 rounded-full overflow-hidden shrink-0 border-2 ${
                      newAvatar === av.id ? 'border-light-primary' : 'border-transparent'
                    }`}
                  >
                    <img src={av.src} alt={av.label} className="w-full h-full object-cover" />
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <div className="bg-light-tertiary-container/60 border border-light-outline-variant rounded-lg px-3.5 py-2.5 flex items-center gap-gutter-sm">
              <span className="material-symbols-outlined text-title-md text-light-tertiary" aria-hidden="true">
                group
              </span>
              <span className="font-body text-body-md text-light-on-tertiary-container">
                You&rsquo;re at the <strong>4/4</strong> family profile limit. Remove a profile to add someone new.
              </span>
            </div>
          )}
        </div>

        <footer className="px-page-margin py-gutter-md border-t border-light-outline-variant bg-light-surface-container-lowest flex items-center gap-gutter-sm">
          <button
            type="button"
            onClick={onClose}
            className="flex-1 py-3 rounded-full bg-light-surface-container-low text-light-on-surface font-label text-label-lg hover:bg-light-surface-container"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleDone}
            className="flex-1 py-3 rounded-full bg-light-primary text-light-on-primary font-label text-label-lg shadow-warm hover:bg-light-primary-container active:scale-95 transition-transform duration-state-change ease-state-change"
          >
            Save Family
          </button>
        </footer>
      </div>
    </div>
  );
};
