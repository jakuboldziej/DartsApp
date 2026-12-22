import { ROOM_CODE_LENGTH, roomCodeSchema } from '@dartsapp/shared';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router';
import { Button } from '@/components/ui/button';
import { TextField } from '@/components/TextField';
import { loadRoomCode } from '@/lib/roomCode';

export const JoinForm = ({ onJoin }: { onJoin?: (code: string) => void }) => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [code, setCode] = useState(loadRoomCode);

  const isValid = roomCodeSchema.safeParse(code).success;

  return (
    <form
      className='flex flex-wrap items-start gap-2'
      onSubmit={(event) => {
        event.preventDefault();
        if (onJoin) onJoin(code);
        else void navigate(`/room/${code}`);
      }}
    >
      <div className='min-w-0 flex-1'>
        <TextField
          label={t('room.enterCode')}
          value={code}
          maxLength={ROOM_CODE_LENGTH}
          autoComplete='off'
          autoCapitalize='characters'
          spellCheck={false}
          onChange={(event) => {
            setCode(event.target.value.toUpperCase());
          }}
        />
      </div>
      <Button type='submit' variant='secondary' className='mt-6.5' disabled={!isValid}>
        {t('room.join')}
      </Button>
      {!onJoin && (
        <Button
          type='button'
          variant='ghost'
          className='w-full text-sm text-muted-foreground'
          disabled={!isValid}
          onClick={() => void navigate(`/watch/${code}`)}
        >
          {t('watch.only')}
        </Button>
      )}
    </form>
  );
};
