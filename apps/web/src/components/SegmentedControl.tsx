import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';

type SegmentedControlProps<T extends string | number> = {
  label: string;
  options: readonly { value: T; label: string }[];
  value: T;
  onChange: (value: T) => void;
  disabled?: boolean;
};

export const SegmentedControl = <T extends string | number>({
  label,
  options,
  value,
  onChange,
  disabled = false,
}: SegmentedControlProps<T>) => (
  <ToggleGroup
    type='single'
    role='radiogroup'
    aria-label={label}
    spacing={0}
    disabled={disabled}
    value={String(value)}
    onValueChange={(chosen) => {
      const option = options.find((candidate) => String(candidate.value) === chosen);
      if (option) onChange(option.value);
    }}
    className='w-full rounded-xl border bg-card p-1'
  >
    {options.map((option) => (
      <ToggleGroupItem
        key={option.value}
        value={String(option.value)}
        className='h-11 flex-1 rounded-lg! font-semibold text-muted-foreground data-[state=on]:text-foreground'
      >
        {option.label}
      </ToggleGroupItem>
    ))}
  </ToggleGroup>
);
