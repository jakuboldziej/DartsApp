import { useTranslation } from 'react-i18next';

const looks = {
  connecting: 'bg-muted-foreground',
  online: 'bg-primary',
  offline: 'bg-destructive',
};

const statusOf = (isConnected: boolean | null) => {
  if (isConnected === null) return 'connecting';
  return isConnected ? 'online' : 'offline';
};

export const ConnectionStatus = ({ isConnected }: { isConnected: boolean | null }) => {
  const { t } = useTranslation();
  const status = statusOf(isConnected);

  return (
    <span
      role='status'
      className='inline-flex items-center gap-1.5 text-xs whitespace-nowrap text-muted-foreground'
    >
      <span aria-hidden className={`size-2 rounded-full ${looks[status]}`} />
      {t(`connection.${status}`)}
    </span>
  );
};
