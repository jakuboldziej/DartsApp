import { useId, type ComponentProps } from 'react';

type FieldProps = ComponentProps<'input'> & { label: string; error?: string | undefined };

export const Field = ({ label, error, ...props }: FieldProps) => {
  const id = useId();
  const errorId = `${id}-error`;

  return (
    <div className='flex flex-1 flex-col gap-1.5'>
      <label htmlFor={id} className='text-sm font-medium text-muted'>
        {label}
      </label>
      <input
        id={id}
        aria-invalid={error !== undefined}
        aria-describedby={error && errorId}
        className='h-12 w-full rounded-xl border border-line bg-ground px-3.5 text-base placeholder:text-muted aria-invalid:border-danger'
        {...props}
      />
      {error && (
        <p id={errorId} role='alert' className='text-sm text-danger'>
          {error}
        </p>
      )}
    </div>
  );
};
