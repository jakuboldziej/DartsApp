import { useId } from 'react';

type SegmentedControlProps<T extends string> = {
  label: string;
  options: readonly { value: T; label: string }[];
  value: T;
  onChange: (value: T) => void;
};

export const SegmentedControl = <T extends string>({
  label,
  options,
  value,
  onChange,
}: SegmentedControlProps<T>) => {
  const name = useId();

  return (
    <div
      role='radiogroup'
      aria-label={label}
      className='flex rounded-xl border border-line bg-surface p-1'
    >
      {options.map((option) => (
        <label
          key={option.value}
          className='flex min-h-11 min-w-11 flex-1 items-center justify-center rounded-lg px-3 text-sm font-semibold text-muted has-checked:bg-raised has-checked:text-ink has-focus-visible:outline-2 has-focus-visible:outline-accent'
        >
          <input
            type='radio'
            name={name}
            checked={option.value === value}
            onChange={() => {
              onChange(option.value);
            }}
            className='sr-only'
          />
          {option.label}
        </label>
      ))}
    </div>
  );
};
