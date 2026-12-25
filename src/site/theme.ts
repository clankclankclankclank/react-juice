import { useSyncExternalStore } from 'react';

interface Theme { theme: 'light' | 'dark'; radius: number }

// There is no document while pages are rendered ahead of time. They start dark, like index.html.
const root = typeof document === 'undefined' ? undefined : document.documentElement;
const DARK: Theme = { theme: 'dark', radius: 12 };
let current: Theme = !root ? DARK : {
  theme: root.dataset.theme === 'light' ? 'light' : 'dark',
  radius: parseFloat(root.style.getPropertyValue('--radius')) || (root.style.getPropertyValue('--radius') === '0px' ? 0 : 12)
};
const listeners = new Set<() => void>();

export function setTheme(change: Partial<Theme>) {
  current = { ...current, ...change };
  root!.dataset.theme = current.theme;
  root!.style.setProperty('--radius', `${current.radius}px`);
  try {
    localStorage.setItem('react-juice', JSON.stringify(current));
  } catch {
    // Private windows can refuse storage. The theme still applies to this visit.
  }
  listeners.forEach(notify => notify());
}

export const useTheme = () =>
  useSyncExternalStore(notify => {
    listeners.add(notify);
    return () => listeners.delete(notify);
  }, () => current, () => DARK);
