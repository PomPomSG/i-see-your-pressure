import React from 'react';
import type { AppRoute } from '../types';

interface BottomNavProps {
  activeRoute: AppRoute;
  onNavigate: (route: AppRoute) => void;
}

export const BottomNav: React.FC<BottomNavProps> = ({ activeRoute, onNavigate }) => {
  const items: Array<{ id: AppRoute; label: string; icon: string }> = [
    { id: 'home', label: 'Home', icon: 'home' },
    { id: 'snap', label: 'Snap', icon: 'photo_camera' },
    { id: 'guide', label: 'Guide', icon: 'menu_book' },
    { id: 'logbook', label: 'Logbook', icon: 'calendar_month' },
  ];

  return (
    <nav
      aria-label="Primary navigation"
      className="fixed bottom-0 inset-x-0 max-w-md mx-auto bg-light-surface-container-lowest/95 backdrop-blur-sm border-t border-light-outline-variant px-gutter-lg py-2.5 flex items-center justify-around z-20"
      style={{ paddingBottom: 'max(0.625rem, env(safe-area-inset-bottom))' }}
    >
      {items.map((item) => {
        const active = item.id === activeRoute;
        return (
          <button
            key={item.id}
            type="button"
            onClick={() => onNavigate(item.id)}
            aria-current={active ? 'page' : undefined}
            className={
              active
                ? 'flex flex-col items-center gap-0.5 text-light-primary px-4 py-1 rounded-full transition-colors duration-state-change ease-state-change'
                : 'flex flex-col items-center gap-0.5 text-light-on-surface-variant hover:text-light-primary px-4 py-1 rounded-full transition-colors duration-state-change ease-state-change'
            }
          >
            <span
              className={`material-symbols-outlined text-title-md ${active ? 'icon-filled' : ''}`}
              aria-hidden="true"
            >
              {item.icon}
            </span>
            <span className="font-label text-label-sm">{item.label}</span>
          </button>
        );
      })}
    </nav>
  );
};
