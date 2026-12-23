import { useTranslation } from 'react-i18next';
import type { RoomView } from '@/lib/roomClient';

export const RoomStatus = ({
  isConnected,
  wasRejected,
  className = '',
}: Pick<RoomView, 'isConnected' | 'wasRejected'> & { className?: string }) => {
  const { t } = useTranslation();
  if (isConnected && !wasRejected) return null;

  return (
    <p
      role='alert'
      className={`sticky top-0 z-20 bg-destructive px-4 py-2 text-center text-sm font-semibold text-primary-foreground ${className}`}
    >
      {t(isConnected ? 'room.rejected' : 'room.offline')}
    </p>
  );
};
