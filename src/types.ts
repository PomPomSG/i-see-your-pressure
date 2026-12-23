export const MAX_PROFILES = 4;

export type BPStatus = 'steady' | 'elevated' | 'low';

export type TimeRange = 'day' | 'week' | 'month' | 'year';

export type AppRoute = 'home' | 'snap' | 'guide' | 'logbook';

export interface Profile {
  id: string; // max 4 profiles enforced
  name: string; // user-customizable, e.g. "Maya (Mom)", "David (Dad)", "Lily (8)", "Leo (5)"
  shortName: string; // friendly greeting name, e.g. "Maya"
  avatarId: string; // preset key or data URL for custom photo
  createdAt: string;
}

export interface BloodPressureReading {
  id: string;
  profileId: string;
  systolic: number;
  diastolic: number;
  pulse?: number;
  capturedAt: string; // ISO timestamp from phone local clock
  photoUri?: string; // saved monitor photo thumbnail (data URL)
  status: BPStatus;
  note?: string;
}

export interface ReminderSettings {
  enabled: boolean;
  time: string; // HH:mm
}

export interface PresetAvatar {
  id: string;
  label: string;
  src: string;
}

export const PRESET_AVATARS: PresetAvatar[] = [
  { id: 'maya', label: 'Mom', src: '/images/avatar_maya.jpg' },
  { id: 'dad', label: 'Dad', src: '/images/avatar_dad.jpg' },
  { id: 'lily', label: 'Lily', src: '/images/avatar_lily.jpg' },
  { id: 'leo', label: 'Leo', src: '/images/avatar_leo.jpg' },
  { id: 'mascot', label: 'Heart Buddy', src: '/images/mascot_heart.jpg' },
];

export function resolveAvatarSrc(avatarId: string): string {
  if (avatarId.startsWith('data:') || avatarId.startsWith('/') || avatarId.startsWith('http')) {
    return avatarId;
  }
  const preset = PRESET_AVATARS.find((a) => a.id === avatarId);
  return preset ? preset.src : '/images/mascot_heart.jpg';
}

export function deriveShortName(fullName: string): string {
  const trimmed = fullName.trim();
  if (!trimmed) return 'Friend';
  return trimmed.split(/\s*\(/)[0].trim().split(/\s+/)[0] || trimmed;
}
