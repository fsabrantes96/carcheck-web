import type { ComponentPropsWithoutRef } from 'react';
import { fieldClassName } from './fieldClassName';

type TextFieldProps = Omit<
  ComponentPropsWithoutRef<'input'>,
  'id' | 'className' | 'aria-invalid' | 'aria-describedby'
> & {
  id: string;
  label: string;
  help?: string;
  error?: string;
};

/**
 * Campo de texto com rótulo. A mensagem de erro ocupa o lugar da ajuda (as
 * duas nunca aparecem juntas) e o componente liga o aria-invalid e o
 * aria-describedby; quem usa não passa nenhum dos dois.
 */
export function TextField({
  id,
  label,
  help,
  error,
  ...props
}: TextFieldProps) {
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
      <input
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
