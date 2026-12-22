import { QRCodeSVG } from 'qrcode.react';
import { useTranslation } from 'react-i18next';

type JoinQrProps = { code: string; className?: string };

export const JoinQr = ({ code, className = 'size-44' }: JoinQrProps) => {
  const { t } = useTranslation();

  return (
    <QRCodeSVG
      value={`${window.location.origin}/room/${code}`}
      title={t('room.qr')}
      marginSize={2}
      bgColor='#f2f3f5'
      fgColor='#0b0c0e'
      className={`rounded-xl ${className}`}
    />
  );
};
