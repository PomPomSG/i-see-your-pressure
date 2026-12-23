import type { BloodPressureReading, Profile } from '../types';

export const SEED_READING_ID_PATTERN = /^(m|d|l|o)-\d+$/;

export function createSeedProfiles(): Profile[] {
  const now = new Date().toISOString();
  return [
    { id: 'maya', name: 'Maya (Mom)', shortName: 'Maya', avatarId: 'maya', createdAt: now },
    { id: 'dad', name: 'David (Dad)', shortName: 'David', avatarId: 'dad', createdAt: now },
    { id: 'lily', name: 'Lily (8)', shortName: 'Lily', avatarId: 'lily', createdAt: now },
    { id: 'leo', name: 'Leo (5)', shortName: 'Leo', avatarId: 'leo', createdAt: now },
  ];
}

export function createSeedReadings(): BloodPressureReading[] {
  return [];
}
