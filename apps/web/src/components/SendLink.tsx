import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

export const SendLink = ({ link, label }: { link: string; label: string }) => {
  const { t } = useTranslation();
  const [isCopied, setIsCopied] = useState(false);
  const canShare = 'share' in navigator;

  const send = async () => {
    try {
      if (canShare) {
        await navigator.share({ url: link });
      } else {
        await navigator.clipboard.writeText(link);
        setIsCopied(true);
      }
    } catch {
      setIsCopied(false);
    }
  };

  return (
    <>
      <Input
        readOnly
        aria-label={label}
        value={link}
        onFocus={(event) => {
          event.target.select();
        }}
      />
      <Button onClick={() => void send()}>
        {t(canShare ? 'link.send' : isCopied ? 'link.copied' : 'link.copy')}
      </Button>
    </>
  );
};
