import { MAX_REPORT_LENGTH } from '@dartsapp/shared';
import { useId, useState, type SubmitEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { Alert, AlertTitle } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Field, FieldLabel } from '@/components/ui/field';
import { Textarea } from '@/components/ui/textarea';
import { sendReport } from '@/lib/admin';
import type { AuthFailure } from '@/lib/auth';

export const ReportForm = () => {
  const { t } = useTranslation();
  const id = useId();
  const [text, setText] = useState('');
  const [status, setStatus] = useState<'idle' | 'sending' | 'done'>('idle');
  const [failure, setFailure] = useState<AuthFailure | null>(null);

  const send = async () => {
    setStatus('sending');
    const result = await sendReport(text.trim());
    setFailure(result);
    setStatus(result ? 'idle' : 'done');
    if (!result) setText('');
  };

  return (
    <form
      className='flex flex-col gap-4'
      onSubmit={(event: SubmitEvent) => {
        event.preventDefault();
        void send();
      }}
    >
      <Field className='gap-1.5'>
        <FieldLabel htmlFor={id} className='leading-5 text-muted-foreground'>
          {t('report.text')}
        </FieldLabel>
        <Textarea
          id={id}
          value={text}
          maxLength={MAX_REPORT_LENGTH}
          onChange={(event) => {
            setText(event.target.value);
            setStatus('idle');
          }}
        />
      </Field>
      {failure && (
        <Alert variant='destructive'>
          <AlertTitle>{t(`auth.errors.${failure}`)}</AlertTitle>
        </Alert>
      )}
      {status === 'done' && (
        <p role='status' className='text-sm font-semibold text-primary'>
          {t('report.sent')}
        </p>
      )}
      <Button type='submit' variant='secondary' disabled={status === 'sending' || !text.trim()}>
        {t('report.send')}
      </Button>
    </form>
  );
};
