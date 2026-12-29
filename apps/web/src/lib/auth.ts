import { authErrorSchema, userSchema, type AuthError, type User } from '@dartsapp/shared';
import i18n from 'i18next';
import { createContext, useContext } from 'react';

export type AuthFailure = AuthError | 'unavailable';

type AuthAction =
  | 'login'
  | 'register'
  | 'logout'
  | 'verify-email'
  | 'resend-verification'
  | 'forgot-password'
  | 'reset-password'
  | 'change-password'
  | 'change-email'
  | 'change-locale'
  | 'delete-account';

export type Auth = {
  user: User | null;
  isLoading: boolean;
  send: (action: AuthAction, body?: object) => Promise<AuthFailure | null>;
};

export const AuthContext = createContext<Auth | null>(null);

export const useAuth = () => {
  const auth = useContext(AuthContext);
  if (!auth) throw new Error('AuthProvider is missing');
  return auth;
};

const post = (path: string, body: object = {}) =>
  fetch(`/api/auth/${path}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'Accept-Language': i18n.language },
    body: JSON.stringify(body),
  });

export const readFailure = async (response: Response): Promise<AuthFailure | null> => {
  if (response.ok) return null;
  const { error } = (await response.json()) as { error: unknown };
  return authErrorSchema.parse(error);
};

export const fetchWithSession = async (path: string, init?: RequestInit): Promise<Response> => {
  const response = await fetch(path, init);
  if (response.status !== 401 || !(await post('refresh')).ok) return response;
  return fetch(path, init);
};

export const fetchUser = async (): Promise<User | null> => {
  const response = await fetch('/api/auth/me');
  const current = response.status === 401 ? await post('refresh') : response;
  if (current.status === 401) return null;
  if (!current.ok) throw new Error(`Account was not loaded: ${current.status}`);
  const { user } = (await current.json()) as { user: unknown };
  return userSchema.nullable().parse(user);
};

export const sendAuth = async (action: AuthAction, body?: object): Promise<AuthFailure | null> => {
  try {
    const failure = await readFailure(await post(action, body));
    if (failure !== 'no-session' || !(await post('refresh')).ok) return failure;
    return await readFailure(await post(action, body));
  } catch {
    return 'unavailable';
  }
};
