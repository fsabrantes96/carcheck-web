import type { ComponentPropsWithoutRef } from 'react';

type TextFieldProps = Omit<
  ComponentPropsWithoutRef<'input'>,
  'id' | 'className' | 'aria-invalid' | 'aria-describedby'
> & {
  id: string;
  label: string;
  help?: string;
  error?: string;
};

export function TextField({
  id,
  label,
  help,
  error,
  ...props
}: TextFieldProps) {
  return (
    <div>
      <label htmlFor={id}>{label}</label>
      <input id={id} {...props} />
      {help && <p id={`${id}-help`}>{help}</p>}
      {error && <p id={`${id}-error`}>{error}</p>}
    </div>
  );
}
