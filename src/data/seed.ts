import type { BloodPressureReading, Profile } from '../types';
import { classifyBP } from '../utils/bp';

function isoDaysAgo(daysAgo: number, hour: number, minute: number): string {
  const d = new Date();
  d.setDate(d.getDate() - daysAgo);
  d.setHours(hour, minute, 0, 0);
  return d.toISOString();
}

function makeReading(
  id: string,
  profileId: string,
  systolic: number,
  diastolic: number,
  pulse: number,
  daysAgo: number,
  hour: number,
  minute: number,
  photoUri?: string
): BloodPressureReading {
  return {
    id,
    profileId,
    systolic,
    diastolic,
    pulse,
    capturedAt: isoDaysAgo(daysAgo, hour, minute),
    photoUri,
    status: classifyBP(systolic, diastolic),
  };
}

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
  return [
    // Maya (Mom) — Day, Week, Month, Year
    makeReading('m-1', 'maya', 118, 76, 72, 0, 18, 1, '/images/bp_monitor_photo.jpg'),
    makeReading('m-2', 'maya', 115, 74, 69, 0, 8, 22),
    makeReading('m-3', 'maya', 116, 74, 70, 1, 8, 15),
    makeReading('m-4', 'maya', 120, 78, 74, 2, 21, 10),
    makeReading('m-5', 'maya', 114, 73, 68, 3, 7, 50),
    makeReading('m-6', 'maya', 119, 77, 73, 4, 19, 20),
    makeReading('m-7', 'maya', 117, 75, 71, 5, 8, 40),
    makeReading('m-8', 'maya', 121, 79, 75, 6, 18, 5),
    makeReading('m-9', 'maya', 116, 74, 71, 11, 8, 30),
    makeReading('m-10', 'maya', 119, 76, 72, 16, 19, 45),
    makeReading('m-11', 'maya', 115, 73, 69, 22, 8, 10),
    makeReading('m-12', 'maya', 122, 78, 74, 48, 18, 30),
    makeReading('m-13', 'maya', 118, 75, 71, 95, 9, 0),
    makeReading('m-14', 'maya', 116, 74, 70, 150, 19, 15),
    makeReading('m-15', 'maya', 120, 77, 73, 210, 8, 45),
    makeReading('m-16', 'maya', 117, 75, 72, 280, 18, 20),

    // David (Dad)
    makeReading('d-1', 'dad', 122, 78, 68, 0, 17, 45),
    makeReading('d-2', 'dad', 125, 80, 70, 1, 8, 5),
    makeReading('d-3', 'dad', 120, 76, 66, 3, 20, 30),
    makeReading('d-4', 'dad', 128, 82, 72, 5, 19, 10),
    makeReading('d-5', 'dad', 121, 78, 67, 12, 8, 20),
    makeReading('d-6', 'dad', 124, 79, 69, 20, 18, 40),
    makeReading('d-7', 'dad', 126, 81, 71, 65, 8, 15),
    makeReading('d-8', 'dad', 123, 78, 68, 140, 19, 5),
    makeReading('d-9', 'dad', 122, 77, 67, 230, 8, 30),

    // Lily (8)
    makeReading('l-1', 'lily', 98, 64, 84, 0, 16, 30),
    makeReading('l-2', 'lily', 96, 62, 82, 2, 16, 45),
    makeReading('l-3', 'lily', 100, 65, 86, 4, 17, 15),
    makeReading('l-4', 'lily', 97, 63, 83, 14, 16, 20),
    makeReading('l-5', 'lily', 99, 64, 85, 70, 17, 0),
    makeReading('l-6', 'lily', 96, 62, 84, 180, 16, 50),

    // Leo (5)
    makeReading('o-1', 'leo', 94, 60, 90, 1, 19, 15),
    makeReading('o-2', 'leo', 95, 61, 92, 3, 18, 50),
    makeReading('o-3', 'leo', 92, 59, 88, 6, 17, 40),
    makeReading('o-4', 'leo', 96, 62, 91, 18, 18, 30),
    makeReading('o-5', 'leo', 94, 60, 89, 110, 17, 20),
  ];
}
