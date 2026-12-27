import { useSyncExternalStore } from 'react';

const root = document.documentElement;
const listeners = new Set<() => void>();

export function toggleTheme(): void {
  root.dataset.theme = root.dataset.theme === 'dark' ? 'light' : 'dark';
  try {
    localStorage.setItem('theme', root.dataset.theme);
  } catch {
    // Storage can be blocked. The theme then lasts until the page is reloaded.
  }
  listeners.forEach((notify) => notify());
}

export const useTheme = () =>
  useSyncExternalStore(
    (notify) => {
      listeners.add(notify);
      return () => listeners.delete(notify);
    },
    () => root.dataset.theme,
  );
