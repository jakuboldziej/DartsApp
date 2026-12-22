type SwitchProps = {
  label: string;
  hint?: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
};

export const Switch = ({ label, hint, checked, onChange }: SwitchProps) => (
  <label className='flex min-h-14 items-center justify-between gap-4'>
    <span className='flex flex-col gap-0.5'>
      <span className='font-medium'>{label}</span>
      {hint && <span className='text-xs text-muted'>{hint}</span>}
    </span>
    <input
      type='checkbox'
      role='switch'
      checked={checked}
      onChange={(event) => {
        onChange(event.target.checked);
      }}
      className='h-7 w-12 shrink-0 appearance-none rounded-full border border-muted bg-raised p-0.5 before:block before:size-5.5 before:rounded-full before:bg-muted before:transition-transform checked:border-accent checked:bg-accent checked:before:translate-x-5 checked:before:bg-ground motion-reduce:before:transition-none'
    />
  </label>
);
