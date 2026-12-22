import { MAX_PASSWORD_LENGTH, MIN_PASSWORD_LENGTH } from '@dartsapp/shared';
import { useState, type SubmitEvent } from 'react';
import { useTranslation } from 'react-i18next';
import type { ZodType } from 'zod';
import { Alert, AlertTitle } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { TextField } from '@/components/TextField';
import type { AuthFailure } from '@/lib/auth';

const inputs = {
  email: { type: 'email', autoComplete: 'email' },
  nick: { type: 'text', autoComplete: 'nickname', maxLength: 30 },
  password: { type: 'password', autoComplete: 'new-password', maxLength: MAX_PASSWORD_LENGTH },
  currentPassword: {
    type: 'password',
    autoComplete: 'current-password',
    maxLength: MAX_PASSWORD_LENGTH,
  },
};

type FieldName = keyof typeof inputs;

type AuthFormProps = {
  fields: FieldName[];
  schema: ZodType<object>;
  submitLabel: string;
  passwordLabel?: string;
  doneText?: string;
  isOneTime?: boolean;
  variant?: 'default' | 'secondary' | 'destructive';
  onSend: (values: object) => Promise<AuthFailure | null>;
};

const fieldOf = (failure: AuthFailure | null): FieldName | null => {
  if (failure === 'email-taken') return 'email';
  return failure === 'nick-taken' ? 'nick' : null;
};

export const AuthForm = ({
  fields,
  schema,
  submitLabel,
  passwordLabel,
  doneText,
  isOneTime = false,
  variant = 'default',
  onSend,
}: AuthFormProps) => {
  const { t } = useTranslation();
  const [values, setValues] = useState<Partial<Record<FieldName, string>>>({});
  const [invalid, setInvalid] = useState<PropertyKey[]>([]);
  const [failure, setFailure] = useState<AuthFailure | null>(null);
  const [status, setStatus] = useState<'idle' | 'sending' | 'done'>('idle');

  const send = async () => {
    const entered = Object.fromEntries(fields.map((name) => [name, values[name] ?? '']));
    const input = schema.safeParse(entered);
    setInvalid(input.success ? [] : input.error.issues.map(({ path }) => path[0] ?? ''));
    setFailure(null);
    setStatus('idle');
    if (!input.success) return;

    setStatus('sending');
    const result = await onSend(input.data);
    setFailure(result);
    setStatus(result ? 'idle' : 'done');
    if (!result) setValues({});
  };

  const labelOf = (name: FieldName) =>
    (name === 'password' && passwordLabel) ||
    t(`auth.fields.${name}`, { min: MIN_PASSWORD_LENGTH });

  const errorOf = (name: FieldName) => {
    if (failure && fieldOf(failure) === name) return t(`auth.errors.${failure}`);
    if (!invalid.includes(name)) return undefined;
    return t(`auth.invalid.${name}`, { min: MIN_PASSWORD_LENGTH });
  };

  const done = status === 'done' && doneText && (
    <p role='status' className='text-sm font-semibold text-primary'>
      {doneText}
    </p>
  );
  if (done && isOneTime) return <div className='text-center'>{done}</div>;

  return (
    <form
      noValidate
      className='flex flex-col gap-4'
      onSubmit={(event: SubmitEvent) => {
        event.preventDefault();
        void send();
      }}
    >
      {fields.map((name) => (
        <TextField
          key={name}
          {...inputs[name]}
          label={labelOf(name)}
          value={values[name] ?? ''}
          error={errorOf(name)}
          onChange={(event) => {
            setValues({ ...values, [name]: event.target.value });
          }}
        />
      ))}
      {failure && !fieldOf(failure) && (
        <Alert variant='destructive'>
          <AlertTitle>{t(`auth.errors.${failure}`)}</AlertTitle>
        </Alert>
      )}
      {done}
      <Button type='submit' variant={variant} disabled={status === 'sending'}>
        {submitLabel}
      </Button>
    </form>
  );
};
