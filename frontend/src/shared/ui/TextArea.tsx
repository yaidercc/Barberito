import type { ComponentProps } from 'react';
import { Field } from './Field';

interface TextAreaProps extends ComponentProps<'textarea'> {
  label: string;
  error?: string;
}

/** Campo de texto de varias líneas. */
export function TextArea({ label, error, ...props }: TextAreaProps) {
  return (
    <Field label={label} error={error}>
      {(control) => (
        <textarea
          {...control}
          rows={3}
          className="block w-full rounded-xl border border-faint bg-card px-4 py-3 text-base text-cream aria-invalid:border-bad"
          {...props}
        />
      )}
    </Field>
  );
}
