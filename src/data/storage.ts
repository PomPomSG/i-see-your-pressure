import type { BloodPressureReading, Profile, ReminderSettings } from '../types';
import {
  createSeedProfiles,
  createSeedReadings,
  SEED_READING_ID_PATTERN,
} from './seed';

const DB_NAME = 'i_see_your_pressure_db';
const DB_VERSION = 1;
const STORE_KV = 'kv';

const KEY_PROFILES = 'profiles';
const KEY_READINGS = 'readings';
const KEY_ACTIVE_PROFILE = 'activeProfileId';
const KEY_REMINDER = 'reminderSettings';
const KEY_PURGED_SAMPLES = 'purgedSampleReadings_v1';

const LS_PREFIX = 'isyp_v1_';

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB unavailable'));
      return;
    }
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_KV)) {
        db.createObjectStore(STORE_KV);
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function kvGet<T>(key: string): Promise<T | null> {
  try {
    const db = await openDb();
    return await new Promise<T | null>((resolve, reject) => {
      const tx = db.transaction(STORE_KV, 'readonly');
      const store = tx.objectStore(STORE_KV);
      const req = store.get(key);
      req.onsuccess = () => resolve((req.result as T) ?? null);
      req.onerror = () => reject(req.error);
    });
  } catch {
    try {
      const raw = localStorage.getItem(LS_PREFIX + key);
      return raw ? (JSON.parse(raw) as T) : null;
    } catch {
      return null;
    }
  }
}

async function kvSet<T>(key: string, value: T): Promise<void> {
  try {
    const db = await openDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_KV, 'readwrite');
      const store = tx.objectStore(STORE_KV);
      const req = store.put(value, key);
      req.onsuccess = () => resolve();
      req.onerror = () => reject(req.error);
    });
  } catch {
    try {
      localStorage.setItem(LS_PREFIX + key, JSON.stringify(value));
    } catch {
      // Ignore quota errors on restricted environments
    }
  }
}

export interface PersistedState {
  profiles: Profile[];
  readings: BloodPressureReading[];
  activeProfileId: string;
  reminderSettings: ReminderSettings;
}

export async function loadAppState(): Promise<PersistedState> {
  const [profiles, readings, activeProfileId, reminderSettings, purgedSamples] = await Promise.all([
    kvGet<Profile[]>(KEY_PROFILES),
    kvGet<BloodPressureReading[]>(KEY_READINGS),
    kvGet<string>(KEY_ACTIVE_PROFILE),
    kvGet<ReminderSettings>(KEY_REMINDER),
    kvGet<boolean>(KEY_PURGED_SAMPLES),
  ]);

  const resolvedProfiles =
    profiles && profiles.length > 0 ? profiles.slice(0, 4) : createSeedProfiles();

  let resolvedReadings = readings ?? createSeedReadings();
  if (!purgedSamples) {
    // One-time cleanup: remove old demo/sample readings while keeping every real user-captured reading
    resolvedReadings = resolvedReadings.filter((r) => !SEED_READING_ID_PATTERN.test(r.id));
    await kvSet(KEY_READINGS, resolvedReadings);
    await kvSet(KEY_PURGED_SAMPLES, true);
  }

  const resolvedActive =
    activeProfileId && resolvedProfiles.some((p) => p.id === activeProfileId)
      ? activeProfileId
      : resolvedProfiles[0].id;
  const resolvedReminder: ReminderSettings = reminderSettings ?? {
    enabled: false,
    time: '18:00',
  };

  if (!profiles) await kvSet(KEY_PROFILES, resolvedProfiles);
  if (!readings) await kvSet(KEY_READINGS, resolvedReadings);
  if (!activeProfileId) await kvSet(KEY_ACTIVE_PROFILE, resolvedActive);

  return {
    profiles: resolvedProfiles,
    readings: resolvedReadings,
    activeProfileId: resolvedActive,
    reminderSettings: resolvedReminder,
  };
}

export async function saveProfiles(profiles: Profile[]): Promise<void> {
  await kvSet(KEY_PROFILES, profiles.slice(0, 4));
}

export async function saveReadings(readings: BloodPressureReading[]): Promise<void> {
  await kvSet(KEY_READINGS, readings);
}

export async function saveActiveProfileId(id: string): Promise<void> {
  await kvSet(KEY_ACTIVE_PROFILE, id);
}

export async function saveReminderSettings(settings: ReminderSettings): Promise<void> {
  await kvSet(KEY_REMINDER, settings);
}

export async function clearAllReadings(): Promise<void> {
  await kvSet(KEY_READINGS, []);
  await kvSet(KEY_PURGED_SAMPLES, true);
}
