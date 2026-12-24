import { useSyncExternalStore } from 'react';

type InstallEvent = Event & { prompt: () => Promise<unknown> };

const listeners = new Set<() => void>();
let installEvent: InstallEvent | null = null;

const setInstallEvent = (event: InstallEvent | null) => {
  installEvent = event;
  listeners.forEach((listener) => {
    listener();
  });
};

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};

export const startPwa = () => {
  window.addEventListener('beforeinstallprompt', (event) => {
    event.preventDefault();
    setInstallEvent(event as InstallEvent);
  });
  window.addEventListener('appinstalled', () => {
    setInstallEvent(null);
  });
  if (import.meta.env.PROD && 'serviceWorker' in navigator) {
    navigator.serviceWorker.register('/sw.js').catch(() => undefined);
  }
};

export const useInstallEvent = () =>
  useSyncExternalStore(
    subscribe,
    () => installEvent,
    () => null,
  );

export const isIphoneBrowser = () => 'standalone' in navigator && !navigator.standalone;

export const install = async (event: InstallEvent) => {
  setInstallEvent(null);
  await event.prompt();
};
