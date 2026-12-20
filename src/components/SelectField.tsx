import type { ComponentPropsWithoutRef } from 'react';
import { fieldClassName } from './fieldClassName';

type SelectFieldProps = Omit<
  ComponentPropsWithoutRef<'select'>,
  'id' | 'className' | 'aria-invalid' | 'aria-describedby'
> & {
  id: string;
  label: string;
  error?: string;
};

/** Lista de escolha com rótulo e mensagem de erro, como o TextField. */
export function SelectField({
  id,
  label,
  error,
  children,
  ...props
}: SelectFieldProps) {
  const hasError = error !== undefined;
  const errorId = `${id}-error`;

  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-caption-strong text-ink">
        {label}
      </label>
      <select
        {...props}
        id={id}
        aria-invalid={hasError}
        aria-describedby={hasError ? errorId : undefined}
        className={fieldClassName(hasError)}
      >
        {children}
      </select>
      {hasError && (
        <p id={errorId} className="text-caption text-danger">
          {error}
        </p>
      )}
    </div>
  );
}
