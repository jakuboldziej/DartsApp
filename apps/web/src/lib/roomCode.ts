const KEY = 'dartsapp.room';

export const saveRoomCode = (code: string) => {
  localStorage.setItem(KEY, code);
};

export const loadRoomCode = () => {
  try {
    return localStorage.getItem(KEY) ?? '';
  } catch {
    return '';
  }
};
