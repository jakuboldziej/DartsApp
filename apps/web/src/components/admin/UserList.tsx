import type { AdminUser } from '@dartsapp/shared';
import { useCallback, useState, type SubmitEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { PagedList } from '@/components/admin/PagedList';
import { UserActions } from '@/components/admin/UserActions';
import { MatchDialog } from '@/components/MatchDialog';
import { TextField } from '@/components/TextField';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { fetchUsers } from '@/lib/admin';
import { usePages } from '@/lib/usePages';

type UserCardProps = {
  user: AdminUser;
  onChange: (user: AdminUser) => void;
  onRemove: () => void;
};

const UserCard = ({ user, onChange, onRemove }: UserCardProps) => {
  const { t, i18n } = useTranslation();
  const [isOpen, setIsOpen] = useState(false);
  const { nick, email, role, createdAt, isBlocked, isEmailVerified } = user;
  const date = new Intl.DateTimeFormat(i18n.language, { dateStyle: 'medium' });

  return (
    <Card>
      <CardContent className='flex items-center gap-3'>
        <div className='min-w-0 flex-1'>
          <p className='truncate font-semibold' title={nick}>
            {nick}
          </p>
          <p className='truncate text-sm text-muted-foreground' title={email}>
            {email}
          </p>
          <p className='text-sm text-muted-foreground'>
            {t('admin.since', { date: date.format(new Date(createdAt)) })}
          </p>
          <div className='mt-1.5 flex flex-wrap gap-1.5 empty:hidden'>
            {role === 'admin' && <Badge>{t('admin.role')}</Badge>}
            {isBlocked && <Badge variant='destructive'>{t('admin.blocked')}</Badge>}
            {!isEmailVerified && <Badge variant='secondary'>{t('admin.unverified')}</Badge>}
          </div>
        </div>
        {role !== 'admin' && (
          <MatchDialog
            title={nick}
            className='sm:max-w-md xl:max-w-md'
            isOpen={isOpen}
            onOpenChange={setIsOpen}
            trigger={
              <Button variant='secondary' aria-label={t('admin.manageUser', { nick })}>
                {t('admin.manage')}
              </Button>
            }
          >
            <UserActions user={user} onChange={onChange} onRemove={onRemove} />
          </MatchDialog>
        )}
      </CardContent>
    </Card>
  );
};

const FoundUsers = ({ search }: { search: string }) => {
  const { t } = useTranslation();
  const load = useCallback((offset: number) => fetchUsers(search, offset), [search]);
  const pages = usePages(load);
  const { page, setPage } = pages;

  return (
    <>
      {page && (
        <p role='status' className='text-sm text-muted-foreground'>
          {t('admin.found', { users: page.total })}
        </p>
      )}
      <PagedList pages={pages} empty={t('admin.noUsers')}>
        {(users) => (
          <ul className='grid grid-cols-1 gap-3 xl:grid-cols-2'>
            {users.map((user) => (
              <li key={user.id}>
                <UserCard
                  user={user}
                  onChange={(changed) => {
                    setPage(
                      (current) =>
                        current && {
                          ...current,
                          items: current.items.map((other) =>
                            other.id === changed.id ? changed : other,
                          ),
                        },
                    );
                  }}
                  onRemove={() => {
                    setPage(
                      (current) =>
                        current && {
                          items: current.items.filter(({ id }) => id !== user.id),
                          total: current.total - 1,
                        },
                    );
                  }}
                />
              </li>
            ))}
          </ul>
        )}
      </PagedList>
    </>
  );
};

export const UserList = () => {
  const { t } = useTranslation();
  const [entered, setEntered] = useState('');
  const [search, setSearch] = useState('');

  return (
    <div className='flex flex-col gap-4'>
      <form
        role='search'
        className='flex items-end gap-2'
        onSubmit={(event: SubmitEvent) => {
          event.preventDefault();
          setSearch(entered.trim());
        }}
      >
        <TextField
          type='search'
          label={t('admin.searchLabel')}
          value={entered}
          autoComplete='off'
          onChange={(event) => {
            setEntered(event.target.value);
          }}
        />
        <Button type='submit' variant='secondary'>
          {t('admin.search')}
        </Button>
      </form>
      <FoundUsers key={search} search={search} />
    </div>
  );
};
