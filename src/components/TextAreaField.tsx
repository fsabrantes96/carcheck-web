import type { ComponentPropsWithoutRef } from 'react';
import { fieldClassName } from './fieldClassName';

type TextAreaFieldProps = Omit<
  ComponentPropsWithoutRef<'textarea'>,
  'id' | 'className' | 'aria-invalid' | 'aria-describedby'
> & {
  id: string;
  label: string;
  help?: string;
  error?: string;
};

/**
 * Texto de várias linhas com rótulo. Como no TextField, a mensagem de erro
 * ocupa o lugar da ajuda.
 */
export function TextAreaField({
  id,
  label,
  help,
  error,
  ...props
}: TextAreaFieldProps) {
  const hasError = error !== undefined;
  const helpId = `${id}-help`;
  const errorId = `${id}-error`;
  let describedBy: string | undefined;
  if (hasError) describedBy = errorId;
  else if (help !== undefined) describedBy = helpId;

  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-caption-strong text-ink">
        {label}
      </label>
      <textarea
        {...props}
        id={id}
        aria-invalid={hasError}
        aria-describedby={describedBy}
        className={fieldClassName(hasError)}
      />
      {hasError ? (
        <p id={errorId} className="text-caption text-danger">
          {error}
        </p>
      ) : (
        help !== undefined && (
          <p id={helpId} className="text-caption text-ink-muted">
            {help}
          </p>
        )
      )}
    </div>
  );
}
