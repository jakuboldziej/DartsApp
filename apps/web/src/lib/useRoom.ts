import type { RoomAction } from '@dartsapp/shared';
import { useEffect, useRef, useState } from 'react';
import { connectToRoom, initialRoomView } from '@/lib/roomClient';

export const useRoom = (code: string) => {
  const [view, setView] = useState(initialRoomView);
  const connection = useRef<ReturnType<typeof connectToRoom>>(null);

  useEffect(() => {
    const opened = connectToRoom(code, setView);
    connection.current = opened;
    return () => {
      opened.close();
    };
  }, [code]);

  const act = (action: RoomAction) => {
    connection.current?.act(action);
  };

  return { ...view, act };
};
