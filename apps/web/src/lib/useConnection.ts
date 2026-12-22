import { useEffect, useState } from 'react';
import { openSocket } from '@/lib/roomClient';

export const useConnection = () => {
  const [isConnected, setIsConnected] = useState<boolean | null>(null);

  useEffect(() => {
    const socket = openSocket();
    const markOffline = () => {
      setIsConnected(false);
    };
    socket.on('connect', () => {
      setIsConnected(true);
    });
    socket.on('disconnect', markOffline);
    socket.on('connect_error', markOffline);
    return () => {
      socket.removeAllListeners();
      socket.disconnect();
    };
  }, []);

  return isConnected;
};
