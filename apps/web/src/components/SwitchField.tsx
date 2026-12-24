import { useId } from 'react';
import { Field, FieldContent, FieldDescription, FieldLabel } from '@/components/ui/field';
import { Switch } from '@/components/ui/switch';

type SwitchFieldProps = {
  label: string;
  hint: string;
  checked: boolean;
  disabled?: boolean;
  onChange: (checked: boolean) => void;
};

export const SwitchField = ({
  label,
  hint,
  checked,
  disabled = false,
  onChange,
}: SwitchFieldProps) => {
  const id = useId();
  const hintId = `${id}-hint`;

  return (
    <Field
      orientation='horizontal'
      data-disabled={disabled}
      className='min-h-14 items-center! gap-4'
    >
      <FieldContent>
        <FieldLabel htmlFor={id} className='text-base'>
          {label}
        </FieldLabel>
        <FieldDescription id={hintId} className='text-xs'>
          {hint}
        </FieldDescription>
      </FieldContent>
      <Switch
        id={id}
        aria-describedby={hintId}
        checked={checked}
        disabled={disabled}
        onCheckedChange={onChange}
      />
    </Field>
  );
};
