import { Download } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { MatchDialog } from '@/components/MatchDialog';
import { Button } from '@/components/ui/button';
import { install, isIphoneBrowser, useInstallEvent } from '@/lib/pwa';

export const InstallApp = () => {
  const { t } = useTranslation();
  const installEvent = useInstallEvent();
  const [isOpen, setIsOpen] = useState(false);
  const label = (
    <>
      <Download aria-hidden className='size-5' />
      {t('install.button')}
    </>
  );

  if (installEvent) {
    return (
      <Button variant='outline' onClick={() => void install(installEvent)}>
        {label}
      </Button>
    );
  }
  if (!isIphoneBrowser()) return null;

  return (
    <MatchDialog
      title={t('install.button')}
      isOpen={isOpen}
      onOpenChange={setIsOpen}
      className='sm:max-w-md xl:max-w-md'
      trigger={<Button variant='outline'>{label}</Button>}
    >
      <ol className='flex list-decimal flex-col gap-2 pl-5 text-base'>
        <li>{t('install.share')}</li>
        <li>{t('install.addToHome')}</li>
        <li>{t('install.logIn')}</li>
      </ol>
    </MatchDialog>
  );
};
