import type { User } from '@dartsapp/shared';
import { useEffect, useState, type ReactNode } from 'react';
import { AuthContext, endSession, fetchUser, submitAuth, type Auth } from '@/lib/auth';

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let isCurrent = true;
    void fetchUser()
      .catch(() => null)
      .then((loaded) => {
        if (!isCurrent) return;
        setUser(loaded);
        setIsLoading(false);
      });
    return () => {
      isCurrent = false;
    };
  }, []);

  const submit = async (path: 'login' | 'register', body: object) => {
    const result = await submitAuth(path, body);
    if ('user' in result) setUser(result.user);
    return result;
  };

  const auth: Auth = {
    user,
    isLoading,
    logIn: (credentials) => submit('login', credentials),
    register: (registration) => submit('register', registration),
    logOut: async () => {
      const hasEnded = await endSession();
      if (hasEnded) setUser(null);
      return hasEnded;
    },
  };

  return <AuthContext value={auth}>{children}</AuthContext>;
};
