import { useId, type ComponentProps } from 'react';
import { Field, FieldError, FieldLabel } from '@/components/ui/field';
import { Input } from '@/components/ui/input';

type TextFieldProps = ComponentProps<'input'> & { label: string; error?: string | undefined };

export const TextField = ({ label, error, ...props }: TextFieldProps) => {
  const id = useId();
  const errorId = `${id}-error`;
  const isInvalid = error !== undefined;

  return (
    <Field data-invalid={isInvalid} className='gap-1.5'>
      <FieldLabel htmlFor={id} className='leading-5 text-muted-foreground'>
        {label}
      </FieldLabel>
      <Input id={id} aria-invalid={isInvalid} aria-describedby={error && errorId} {...props} />
      <FieldError id={errorId}>{error}</FieldError>
    </Field>
  );
};
