import type { RoomAction } from '@dartsapp/shared';
import { useCallback, useEffect, useRef, useState } from 'react';
import { connectToRoom, initialRoomView, requestPlayerAccess } from '@/lib/roomClient';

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

  const ask = (name: string) => {
    connection.current?.ask(name);
  };

  const answer = (id: string, isAccepted: boolean) => {
    connection.current?.answer(id, isAccepted);
  };

  const closeRoom = async () => (await connection.current?.closeRoom()) ?? false;

  const enterAsPlayer = useCallback(() => {
    void requestPlayerAccess(code).then((isPlayer) => {
      if (isPlayer) connection.current?.refresh();
    });
  }, [code]);

  return { ...view, act, ask, answer, closeRoom, enterAsPlayer };
};
