import { ChartColumn, CircleUser, House, ShieldUser, Target } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { NavLink, Outlet } from 'react-router';
import { ConnectionStatus } from '@/components/ConnectionStatus';
import { LanguageSwitch } from '@/components/LanguageSwitch';
import { ActiveGame } from '@/components/room/ActiveGame';
import { useAuth } from '@/lib/auth';
import { useConnection } from '@/lib/useConnection';

const links = [
  { to: '/', label: 'nav.home', Icon: House },
  { to: '/play', label: 'nav.play', Icon: Target },
  { to: '/stats', label: 'nav.stats', Icon: ChartColumn },
  { to: '/account', label: 'nav.account', Icon: CircleUser },
] as const;

const adminLink = { to: '/admin', label: 'nav.admin', Icon: ShieldUser } as const;

const Logo = () => (
  <span className='flex items-center gap-2.5 font-display text-xl font-bold'>
    <img src='/favicon.svg' alt='' className='size-7' />
    DartsApp
  </span>
);

export const Layout = () => {
  const { t } = useTranslation();
  const isConnected = useConnection();
  const isAdmin = useAuth().user?.role === 'admin';

  return (
    <div className='flex min-h-dvh flex-col lg:flex-row'>
      <header className='flex items-center justify-between px-5 pt-4 lg:hidden'>
        <div>
          <Logo />
          <ConnectionStatus isConnected={isConnected} />
        </div>
        <LanguageSwitch />
      </header>

      <aside className='fixed inset-x-0 bottom-0 z-10 border-t border-border bg-background pb-[env(safe-area-inset-bottom)] lg:sticky lg:top-0 lg:flex lg:h-dvh lg:w-60 lg:shrink-0 lg:flex-col lg:gap-7 lg:border-t-0 lg:border-r lg:px-3.5 lg:py-6'>
        <div className='hidden px-2.5 lg:block'>
          <Logo />
        </div>
        <nav
          aria-label={t('nav.label')}
          className='flex h-18 short:h-12 lg:h-auto lg:flex-col lg:gap-1'
        >
          {[...links, ...(isAdmin ? [adminLink] : [])].map(({ to, label, Icon }) => (
            <NavLink
              key={to}
              to={to}
              className='flex flex-1 flex-col items-center justify-center gap-1 text-xs short:flex-row short:gap-2 font-medium text-muted-foreground hover:text-foreground aria-[current=page]:font-semibold aria-[current=page]:text-primary lg:min-h-11 lg:flex-none lg:flex-row lg:justify-start lg:gap-3 lg:rounded-xl lg:px-3 lg:text-sm lg:aria-[current=page]:bg-card'
            >
              <Icon aria-hidden className='size-5.5 lg:size-4.5' />
              {t(label)}
            </NavLink>
          ))}
        </nav>
        <div className='mt-auto hidden lg:block'>
          <div className='px-3'>
            <ConnectionStatus isConnected={isConnected} />
          </div>
          <LanguageSwitch />
        </div>
      </aside>

      <main className='mx-auto w-full max-w-7xl min-w-0 flex-1 px-5 pt-6 pb-28 short:pt-4 short:pb-20 lg:px-10 lg:py-8'>
        <ActiveGame />
        <Outlet />
      </main>
    </div>
  );
};
