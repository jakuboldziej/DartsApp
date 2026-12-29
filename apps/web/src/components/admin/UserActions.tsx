import { setEmailSchema, type AdminUser } from '@dartsapp/shared';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { z } from 'zod';
import { AuthForm } from '@/components/AuthForm';
import { ConfirmDialog } from '@/components/ConfirmDialog';
import { SendLink } from '@/components/SendLink';
import { Alert, AlertTitle } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';
import { createPasswordLink, removeUser, setUserBlocked, setUserEmail } from '@/lib/admin';

const nothingSchema = z.object({});

const PasswordLink = ({ userId }: { userId: string }) => {
  const { t } = useTranslation();
  const [link, setLink] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [hasFailed, setHasFailed] = useState(false);

  const create = async () => {
    setIsLoading(true);
    setHasFailed(false);
    try {
      setLink(await createPasswordLink(userId));
    } catch {
      setHasFailed(true);
    }
    setIsLoading(false);
  };

  return (
    <div className='flex flex-col gap-3'>
      <p className='text-sm text-muted-foreground'>{t('admin.passwordLinkHint')}</p>
      {link ? (
        <SendLink link={link} label={t('admin.passwordLink')} />
      ) : (
        <Button variant='secondary' disabled={isLoading} onClick={() => void create()}>
          {t('admin.createPasswordLink')}
        </Button>
      )}
      {hasFailed && (
        <Alert variant='destructive'>
          <AlertTitle>{t('auth.errors.unavailable')}</AlertTitle>
        </Alert>
      )}
    </div>
  );
};

type UserActionsProps = {
  user: AdminUser;
  onChange: (user: AdminUser) => void;
  onRemove: () => void;
};

export const UserActions = ({ user, onChange, onRemove }: UserActionsProps) => {
  const { t } = useTranslation();
  const { id, email, nick, isBlocked } = user;

  const changeEmail = async (values: object) => {
    const input = setEmailSchema.parse(values);
    const failure = await setUserEmail(id, input.email);
    if (!failure && input.email !== email) {
      onChange({ ...user, email: input.email, isEmailVerified: false });
    }
    return failure;
  };

  const toggleBlocked = async () => {
    const failure = await setUserBlocked(id, !isBlocked);
    if (!failure) onChange({ ...user, isBlocked: !isBlocked });
    return failure;
  };

  const remove = async () => {
    const failure = await removeUser(id);
    if (!failure) onRemove();
    return failure;
  };

  return (
    <div className='flex flex-col gap-5'>
      <p className='break-words text-muted-foreground'>{email}</p>
      <AuthForm
        fields={['email']}
        schema={setEmailSchema}
        variant='secondary'
        submitLabel={t('admin.changeEmail')}
        doneText={t('admin.emailChanged')}
        onSend={changeEmail}
      />
      <Separator />
      <PasswordLink key={email} userId={id} />
      <Separator />
      <div className='flex flex-col gap-3'>
        <p className='text-sm text-muted-foreground'>{t('admin.blockHint')}</p>
        <AuthForm
          fields={[]}
          schema={nothingSchema}
          variant='secondary'
          submitLabel={t(isBlocked ? 'admin.unblock' : 'admin.block')}
          onSend={toggleBlocked}
        />
      </div>
      <ConfirmDialog
        trigger={<Button variant='destructive'>{t('auth.deleteAccount')}</Button>}
        title={t('admin.deleteTitle', { nick })}
        description={t('admin.deleteHint')}
      >
        <AuthForm
          fields={[]}
          schema={nothingSchema}
          variant='destructive'
          submitLabel={t('auth.deleteForever')}
          onSend={remove}
        />
      </ConfirmDialog>
    </div>
  );
};
