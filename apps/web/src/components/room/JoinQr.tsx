import { QRCodeSVG } from 'qrcode.react';

type JoinQrProps = { path: string; title: string; className?: string };

export const JoinQr = ({ path, title, className = 'size-44' }: JoinQrProps) => (
  <QRCodeSVG
    value={`${window.location.origin}${path}`}
    title={title}
    marginSize={2}
    bgColor='#f2f3f5'
    fgColor='#0b0c0e'
    className={`rounded-xl ${className}`}
  />
);
