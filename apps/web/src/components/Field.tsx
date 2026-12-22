import { useId, type ComponentProps } from 'react';

export const Field = ({ label, ...props }: ComponentProps<'input'> & { label: string }) => {
  const id = useId();

  return (
    <div className='flex flex-col gap-1.5'>
      <label htmlFor={id} className='text-sm font-medium text-muted'>
        {label}
      </label>
      <input
        id={id}
        className='h-12 w-full rounded-xl border border-line bg-ground px-3.5 text-base placeholder:text-muted'
        {...props}
      />
    </div>
  );
};
