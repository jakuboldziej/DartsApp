import { useEffect } from 'react';

export const useWakeLock = (isNeeded = true) => {
  useEffect(() => {
    if (!isNeeded || !('wakeLock' in navigator)) return;
    let lock: WakeLockSentinel | undefined;
    let isCurrent = true;

    const keepOn = async () => {
      if (document.visibilityState !== 'visible') return;
      try {
        const received = await navigator.wakeLock.request('screen');
        if (isCurrent) lock = received;
        else await received.release();
      } catch {
        return;
      }
    };
    const onVisible = () => void keepOn();

    onVisible();
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      isCurrent = false;
      document.removeEventListener('visibilitychange', onVisible);
      void lock?.release();
    };
  }, [isNeeded]);
};
