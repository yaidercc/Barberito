import type { ComponentProps } from 'react';
import { Field } from './Field';

interface TextFieldProps extends ComponentProps<'input'> {
  label: string;
  error?: string;
}

/** Campo de texto de una línea, también para fechas, horas y números. */
export function TextField({ label, error, ...props }: TextFieldProps) {
  return (
    <Field label={label} error={error}>
      {(control) => (
        <input
          {...control}
          className="min-h-12 w-full rounded-xl border border-faint bg-card px-4 text-base text-cream aria-invalid:border-bad"
          {...props}
        />
      )}
    </Field>
  );
}
