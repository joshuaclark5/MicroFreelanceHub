type FilterSelectProps<T extends string> = {
  label: string;
  value: T;
  options: readonly { value: T; label: string }[];
  onChange: (next: T) => void;
  disabled?: boolean;
};

export function FilterSelect<T extends string>({
  label, value, options, onChange, disabled,
}: FilterSelectProps<T>) {
  return (
    <label>
      {label}
      <select
        value={value}
        disabled={disabled}
        onChange={event => {
          const next = event.currentTarget.value;
          const match = options.find(option => option.value === next);
          if (!disabled && match) onChange(match.value);
        }}
      >
        {options.map(option => (
          <option key={option.value} value={option.value}>{option.label}</option>
        ))}
      </select>
    </label>
  );
}
