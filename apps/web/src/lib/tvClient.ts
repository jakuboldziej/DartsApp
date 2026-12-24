import { openSocket } from '@/lib/roomClient';

const REPLY_TIMEOUT_MS = 5000;
const RETRY_DELAY_MS = 2000;
const NEW_TOKEN_MS = 5 * 60 * 1000;

export const waitForPhone = (
  onToken: (token: string | null) => void,
  onOpen: (code: string) => void,
) => {
  const socket = openSocket();
  let timer: ReturnType<typeof setTimeout> | undefined;

  const askForToken = async () => {
    clearTimeout(timer);
    let delay = NEW_TOKEN_MS;
    try {
      onToken((await socket.timeout(REPLY_TIMEOUT_MS).emitWithAck('tv:wait')) as string);
    } catch {
      if (!socket.connected) return;
      delay = RETRY_DELAY_MS;
    }
    timer = setTimeout(() => void askForToken(), delay);
  };

  socket.on('connect', () => void askForToken());
  socket.on('disconnect', () => {
    clearTimeout(timer);
    onToken(null);
  });
  socket.on('tv:open', onOpen);

  return () => {
    clearTimeout(timer);
    socket.removeAllListeners();
    socket.disconnect();
  };
};

export const tvTokenOf = (text: string) => /\/tv\/connect\/([\w-]+)$/.exec(text)?.[1] ?? null;

export const openOnTv = async (
  token: string,
  code: string,
): Promise<'opened' | 'no-room' | 'expired' | 'failed'> => {
  try {
    const response = await fetch(`/api/tv/${token}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ code }),
    });
    if (response.ok) return 'opened';
    if (response.status === 404) return 'no-room';
    return response.status === 410 ? 'expired' : 'failed';
  } catch {
    return 'failed';
  }
};
