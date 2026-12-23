import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { AppHeader } from './components/AppHeader';
import { BottomNav } from './components/BottomNav';
import { CuffGuideView } from './components/CuffGuideView';
import { HomeView } from './components/HomeView';
import { LogbookView } from './components/LogbookView';
import { ProfileManagerModal } from './components/ProfileManagerModal';
import { ProfileSwitcher } from './components/ProfileSwitcher';
import { QuickSnapView } from './components/QuickSnapView';
import { ReadingDetailModal } from './components/ReadingDetailModal';
import { RemindersModal } from './components/RemindersModal';
import {
  clearAllReadings,
  loadAppState,
  saveActiveProfileId,
  saveProfiles,
  saveReadings,
  saveReminderSettings,
} from './data/storage';
import type {
  AppRoute,
  BloodPressureReading,
  Profile,
  ReminderSettings,
} from './types';

export const App: React.FC = () => {
  const [ready, setReady] = useState(false);
  const [route, setRoute] = useState<AppRoute>('home');

  const [profiles, setProfiles] = useState<Profile[]>([]);
  const [readings, setReadings] = useState<BloodPressureReading[]>([]);
  const [activeProfileId, setActiveProfileId] = useState<string>('');
  const [reminderSettings, setReminderSettings] = useState<ReminderSettings>({
    enabled: false,
    time: '18:00',
  });

  const [showProfileManager, setShowProfileManager] = useState(false);
  const [showReminders, setShowReminders] = useState(false);
  const [selectedReading, setSelectedReading] = useState<BloodPressureReading | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    let mounted = true;
    loadAppState().then((state) => {
      if (!mounted) return;
      setProfiles(state.profiles);
      setReadings(state.readings);
      setActiveProfileId(state.activeProfileId);
      setReminderSettings(state.reminderSettings);
      setReady(true);
    });
    return () => {
      mounted = false;
    };
  }, []);

  const showToast = (message: string) => {
    setToast(message);
    window.clearTimeout((window as unknown as { __isypToast?: number }).__isypToast);
    (window as unknown as { __isypToast?: number }).__isypToast = window.setTimeout(() => {
      setToast(null);
    }, 2800);
  };

  const activeProfile = useMemo(
    () => profiles.find((p) => p.id === activeProfileId) ?? profiles[0] ?? null,
    [profiles, activeProfileId]
  );

  const activeProfileReadings = useMemo(
    () =>
      activeProfile
        ? readings.filter((r) => r.profileId === activeProfile.id)
        : [],
    [readings, activeProfile]
  );

  const handleSelectProfile = (id: string) => {
    setActiveProfileId(id);
    saveActiveProfileId(id);
  };

  const handleSaveProfiles = (nextProfiles: Profile[]) => {
    setProfiles(nextProfiles);
    saveProfiles(nextProfiles);
    if (!nextProfiles.some((p) => p.id === activeProfileId) && nextProfiles[0]) {
      setActiveProfileId(nextProfiles[0].id);
      saveActiveProfileId(nextProfiles[0].id);
    }
    showToast('Family profiles updated!');
  };

  // Sync Android hardware / navbar Back button with in-app navigation & modals
  const navigateTo = useCallback((nextRoute: AppRoute) => {
    setRoute((current) => {
      if (current === nextRoute) return current;
      if (nextRoute === 'home') {
        window.history.replaceState({ route: 'home' }, '');
      } else {
        window.history.pushState({ route: nextRoute }, '');
      }
      return nextRoute;
    });
  }, []);

  const openModal = useCallback((type: 'profiles' | 'reminders' | 'reading', reading?: BloodPressureReading) => {
    window.history.pushState({ route, modal: type }, '');
    if (type === 'profiles') setShowProfileManager(true);
    if (type === 'reminders') setShowReminders(true);
    if (type === 'reading' && reading) setSelectedReading(reading);
  }, [route]);

  const closeTopOverlayOrGoHome = useCallback(() => {
    if (showProfileManager) {
      setShowProfileManager(false);
      return;
    }
    if (showReminders) {
      setShowReminders(false);
      return;
    }
    if (selectedReading) {
      setSelectedReading(null);
      return;
    }
    if (route !== 'home') {
      setRoute('home');
    }
  }, [showProfileManager, showReminders, selectedReading, route]);

  useEffect(() => {
    const onPopState = () => {
      closeTopOverlayOrGoHome();
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, [closeTopOverlayOrGoHome]);

  const handleSaveReading = (reading: BloodPressureReading) => {
    const next = [reading, ...readings];
    setReadings(next);
    saveReadings(next);
    navigateTo('home');
    const name = activeProfile?.shortName ?? 'your';
    showToast(`Saved ${reading.systolic}/${reading.diastolic} to ${name}'s log!`);
  };

  const handleDeleteReading = (id: string) => {
    const next = readings.filter((r) => r.id !== id);
    setReadings(next);
    saveReadings(next);
    setSelectedReading(null);
    showToast('Reading removed.');
  };

  const handleUpdateReminders = (next: ReminderSettings) => {
    setReminderSettings(next);
    saveReminderSettings(next);
  };

  const handleClearAllReadings = async () => {
    await clearAllReadings();
    setReadings([]);
    setShowReminders(false);
    setRoute('home');
    showToast('All readings cleared.');
  };

  if (!ready || !activeProfile) {
    return (
      <div className="min-h-screen max-w-md mx-auto bg-light-surface flex flex-col items-center justify-center gap-3 p-6">
        <img
          src="/images/mascot_heart.jpg"
          alt="I See Your Pressure mascot"
          className="w-16 h-16 rounded-lg object-cover border border-light-outline-variant animate-pulse"
        />
        <span className="font-headline text-title-md text-light-on-surface">
          I See Your Pressure
        </span>
      </div>
    );
  }

  return (
    <>
      {route === 'snap' ? (
        <QuickSnapView
          activeProfile={activeProfile}
          onBack={() => navigateTo('home')}
          onSaveReading={handleSaveReading}
        />
      ) : route === 'guide' ? (
        <CuffGuideView
          onBack={() => navigateTo('home')}
          onSnapClick={() => navigateTo('snap')}
        />
      ) : (
        <div className="min-h-screen max-w-md mx-auto bg-light-surface flex flex-col justify-between pb-24">
          <div>
            <AppHeader
              onOpenReminders={() => openModal('reminders')}
              reminderEnabled={reminderSettings.enabled}
            />

            <ProfileSwitcher
              profiles={profiles}
              activeProfileId={activeProfile.id}
              onSelectProfile={handleSelectProfile}
              onOpenManage={() => openModal('profiles')}
            />

            {route === 'home' ? (
              <HomeView
                activeProfile={activeProfile}
                readings={activeProfileReadings}
                onSnapClick={() => navigateTo('snap')}
                onGuideClick={() => navigateTo('guide')}
                onSeeAllClick={() => navigateTo('logbook')}
                onSelectReading={(r) => openModal('reading', r)}
              />
            ) : (
              <LogbookView
                activeProfile={activeProfile}
                readings={activeProfileReadings}
                onSelectReading={(r) => openModal('reading', r)}
                onNotify={showToast}
              />
            )}
          </div>

          <BottomNav activeRoute={route} onNavigate={navigateTo} />
        </div>
      )}

      {showProfileManager && (
        <ProfileManagerModal
          profiles={profiles}
          onClose={() => setShowProfileManager(false)}
          onSaveProfiles={handleSaveProfiles}
        />
      )}

      {selectedReading && (
        <ReadingDetailModal
          profile={activeProfile}
          reading={selectedReading}
          onClose={() => setSelectedReading(null)}
          onDelete={handleDeleteReading}
        />
      )}

      {showReminders && (
        <RemindersModal
          settings={reminderSettings}
          onUpdate={handleUpdateReminders}
          onClearAllReadings={handleClearAllReadings}
          onClose={() => setShowReminders(false)}
        />
      )}

      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-20 left-1/2 -translate-x-1/2 z-50 max-w-[90vw] px-4 py-2.5 rounded-full bg-light-inverse-surface text-light-inverse-on-surface font-label text-label-sm shadow-warm-lg animate-gentle-pop whitespace-nowrap"
        >
          {toast}
        </div>
      )}
    </>
  );
};

export default App;
