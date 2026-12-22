const KEY = 'dartsapp.device';
const SECRET_BYTES = 32;

const createSecret = () =>
  Array.from(crypto.getRandomValues(new Uint8Array(SECRET_BYTES)), (byte) =>
    byte.toString(16).padStart(2, '0'),
  ).join('');

let current: string | null = null;

export const deviceSecret = () => {
  if (current) return current;
  current = createSecret();
  try {
    current = localStorage.getItem(KEY) ?? current;
    localStorage.setItem(KEY, current);
  } catch {
    return current;
  }
  return current;
};
