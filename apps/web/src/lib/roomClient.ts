import {
  applyRoomAction,
  type BusyPlayer,
  type ClientToServerEvents,
  type Room,
  type RoomAccess,
  type RoomAction,
  type RoomReply,
  type ServerToClientEvents,
} from '@dartsapp/shared';
import { io, type Socket } from 'socket.io-client';
import { fetchWithSession } from '@/lib/auth';
import { deviceSecret } from '@/lib/device';

const REPLY_TIMEOUT_MS = 5000;
const RETRY_DELAY_MS = 2000;

export type RoomSocket = Socket<ServerToClientEvents, ClientToServerEvents>;

export type RoomView = {
  room: Room | null;
  isMissing: boolean;
  isConnected: boolean;
  wasRejected: boolean;
  busy: BusyPlayer | null;
  access: RoomAccess;
  wasDenied: boolean;
};

const noAccess: RoomAccess = { role: null, isWaiting: false, requests: [] };

export const initialRoomView: RoomView = {
  room: null,
  isMissing: false,
  isConnected: true,
  wasRejected: false,
  busy: null,
  access: noAccess,
  wasDenied: false,
};

export const openSocket = (): RoomSocket =>
  io({ transports: ['websocket'], forceNew: true, auth: { device: deviceSecret() } });

export const connectToRoom = (
  code: string,
  onChange: (view: RoomView) => void,
  socket = openSocket(),
) => {
  let confirmed: Room | null = null;
  let pending: RoomAction[] = [];
  let isSending = false;
  let view = initialRoomView;
  let retry: ReturnType<typeof setTimeout> | undefined;

  const withPending = () => confirmed && pending.reduce(applyRoomAction, confirmed);

  const update = (changes: Partial<RoomView> = {}) => {
    view = { ...view, ...changes, room: withPending() };
    onChange(view);
  };

  const accept = (room: Room) => {
    if (!confirmed || room.version > confirmed.version) confirmed = room;
  };

  const setAccess = (access: RoomAccess) => {
    const isStillOut = !access.role && !access.isWaiting;
    update({ access, wasDenied: isStillOut && (view.access.isWaiting || view.wasDenied) });
  };

  const watch = async () => {
    clearTimeout(retry);
    try {
      const reply = (await socket
        .timeout(REPLY_TIMEOUT_MS)
        .emitWithAck('room:watch', code)) as RoomReply;
      if (reply.ok) {
        accept(reply.room);
        update({ isConnected: true, isMissing: false });
        setAccess(reply.access ?? noAccess);
        return;
      }
      if (reply.error === 'not-found') {
        update({ isConnected: true, isMissing: true });
        return;
      }
    } catch {
      if (!socket.active) return;
    }
    retry = setTimeout(() => void watch(), RETRY_DELAY_MS);
  };

  const reject = (busy: BusyPlayer | null = null) => {
    pending = [];
    update({ wasRejected: !busy, busy });
  };

  const send = async () => {
    const action = pending[0];
    if (isSending || !action || !confirmed) return;

    isSending = true;
    try {
      const { version } = confirmed;
      const reply = (await socket
        .timeout(REPLY_TIMEOUT_MS)
        .emitWithAck('room:act', { code, version, action })) as RoomReply;
      if (reply.room) accept(reply.room);
      if (!reply.ok) {
        reject(reply.busy);
        if (reply.error === 'forbidden') void watch();
      } else if (pending[0] === action) {
        pending = pending.slice(1);
        update();
      } else {
        update();
      }
    } catch {
      reject();
      if (socket.connected) void watch();
    } finally {
      isSending = false;
    }
    void send();
  };

  socket.on('connect', () => void watch());
  socket.on('disconnect', () => {
    pending = [];
    update({ isConnected: false });
  });
  socket.on('connect_error', () => {
    update({ isConnected: false });
  });
  socket.on('room:closed', () => {
    update({ isMissing: true });
  });
  socket.on('room:access', setAccess);
  socket.on('room:state', (room) => {
    if (confirmed && room.version <= confirmed.version) return;
    const hadPending = pending.length > 0;
    pending = [];
    accept(room);
    update({ wasRejected: hadPending });
  });

  return {
    act: (action: RoomAction) => {
      const room = withPending();
      if (!room || !socket.connected) return;
      try {
        applyRoomAction(room, action);
      } catch {
        return;
      }
      pending = [...pending, action];
      update({ wasRejected: false, busy: null });
      void send();
    },
    ask: (name: string) => {
      socket.emit('control:ask', { code, name }, () => void watch());
    },
    answer: (id: string, isAccepted: boolean) => {
      socket.emit('control:answer', { code, id, isAccepted }, () => void watch());
    },
    closeRoom: async () => {
      try {
        return (await socket.timeout(REPLY_TIMEOUT_MS).emitWithAck('room:close', code)) as boolean;
      } catch {
        return false;
      }
    },
    refresh: () => void watch(),
    close: () => {
      clearTimeout(retry);
      socket.removeAllListeners();
      socket.disconnect();
    },
  };
};

const sendFromDevice = (path: string) =>
  fetchWithSession(path, { method: 'POST', headers: { 'X-Device': deviceSecret() } });

export const fetchPlayingCode = async (): Promise<string | null> => {
  try {
    const response = await fetchWithSession('/api/rooms/playing');
    return response.ok ? ((await response.json()) as { code: string | null }).code : null;
  } catch {
    return null;
  }
};

export const requestPlayerAccess = async (code: string): Promise<boolean> => {
  try {
    return (await sendFromDevice(`/api/rooms/${code}/access`)).ok;
  } catch {
    return false;
  }
};

export const claimRoom = async (code: string): Promise<BusyPlayer | null> => {
  const response = await sendFromDevice(`/api/rooms/${code}/claim`);
  if (response.status === 409) return ((await response.json()) as { busy: BusyPlayer }).busy;
  if (!response.ok) throw new Error(`Room was not claimed: ${response.status}`);
  return null;
};

export const createOnlineRoom = async (
  input: object,
): Promise<{ code: string } | { busy: BusyPlayer }> => {
  const response = await fetch('/api/rooms', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'X-Device': deviceSecret() },
    body: JSON.stringify(input),
  });
  if (response.status === 409) return (await response.json()) as { busy: BusyPlayer };
  if (!response.ok) throw new Error(`Room was not created: ${response.status}`);
  return (await response.json()) as { code: string };
};
