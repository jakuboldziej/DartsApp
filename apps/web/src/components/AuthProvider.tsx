import type { User } from '@dartsapp/shared';
import { useEffect, useState, type ReactNode } from 'react';
import { chooseLocale } from '@/i18n/savedLocale';
import { AuthContext, fetchUser, sendAuth, type Auth } from '@/lib/auth';

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const locale = user?.locale;

  useEffect(() => {
    if (locale) chooseLocale(locale);
  }, [locale]);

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

  const send: Auth['send'] = async (action, body) => {
    const failure = await sendAuth(action, body);
    if (failure && failure !== 'no-session') return failure;
    try {
      setUser(await fetchUser());
      return failure;
    } catch {
      return 'unavailable';
    }
  };

  return <AuthContext value={{ user, isLoading, send }}>{children}</AuthContext>;
};
