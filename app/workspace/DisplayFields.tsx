'use client';

type DisplayFieldsProps = {
  options: readonly { value: string; label: string }[];
  value: readonly string[];
  onChange: (values: string[]) => void;
};

export function DisplayFields({ options, value, onChange }: DisplayFieldsProps) {
  return (
    <details className="suite-display-fields">
      <summary>Display fields</summary>
      <fieldset>
        <legend>Optional display fields</legend>
        {options.map((option) => (
          <label key={option.value}>
            <input
              type="checkbox"
              checked={value.includes(option.value)}
              onChange={(event) => {
                const selected = new Set(value);
                if (event.currentTarget.checked) selected.add(option.value);
                else selected.delete(option.value);
                onChange(options.filter((item) => selected.has(item.value)).map((item) => item.value));
              }}
            />
            {option.label}
          </label>
        ))}
      </fieldset>
      <button type="button" onClick={() => onChange(options.map((option) => option.value))}>
        Reset display
      </button>
      <p>Name and actions stay visible. CSV includes all export fields.</p>
    </details>
  );
}

export default DisplayFields;
