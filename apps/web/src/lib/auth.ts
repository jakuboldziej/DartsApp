import {
  authErrorSchema,
  userSchema,
  type AuthError,
  type Credentials,
  type Registration,
  type User,
} from '@dartsapp/shared';
import { createContext, useContext } from 'react';

export type AuthFailure = AuthError | 'unavailable';
type AuthResult = { user: User } | { error: AuthFailure };

export type Auth = {
  user: User | null;
  isLoading: boolean;
  logIn: (credentials: Credentials) => Promise<AuthResult>;
  register: (registration: Registration) => Promise<AuthResult>;
  logOut: () => Promise<boolean>;
};

export const AuthContext = createContext<Auth | null>(null);

export const useAuth = () => {
  const auth = useContext(AuthContext);
  if (!auth) throw new Error('AuthProvider is missing');
  return auth;
};

const post = (path: string, body?: object) =>
  fetch(`/api/auth/${path}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: body ? JSON.stringify(body) : null,
  });

const readUser = async (response: Response) => {
  if (!response.ok) return null;
  const { user } = (await response.json()) as { user: unknown };
  return userSchema.nullable().parse(user);
};

export const fetchUser = async (): Promise<User | null> => {
  const response = await fetch('/api/auth/me');
  return readUser(response.status === 401 ? await post('refresh') : response);
};

export const submitAuth = async (path: 'login' | 'register', body: object): Promise<AuthResult> => {
  try {
    const response = await post(path, body);
    const user = await readUser(response);
    if (user) return { user };
    const { error } = (await response.json()) as { error: unknown };
    return { error: authErrorSchema.parse(error) };
  } catch {
    return { error: 'unavailable' };
  }
};

export const endSession = async () => {
  try {
    return (await post('logout')).ok;
  } catch {
    return false;
  }
};
