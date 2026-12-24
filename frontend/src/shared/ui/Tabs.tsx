interface TabsProps<T extends string> {
  label: string;
  options: readonly { value: T; label: string }[];
  value: T;
  onChange: (value: T) => void;
}

/** Cambia entre vistas de la misma pantalla. */
export function Tabs<T extends string>({ label, options, value, onChange }: TabsProps<T>) {
  return (
    <div role="group" aria-label={label} className="flex rounded-2xl bg-card p-1">
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          aria-pressed={option.value === value}
          onClick={() => onChange(option.value)}
          className="min-h-12 flex-1 rounded-xl font-semibold text-muted aria-pressed:bg-cream aria-pressed:text-ink"
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}
