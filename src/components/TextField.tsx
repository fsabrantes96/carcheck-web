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

const FIELD =
  'rounded-xl bg-card px-3.5 py-[13px] text-base/5.5 text-ink placeholder:text-ink-subtle focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary';
const DEFAULT_BORDER = 'border border-line-field';
const ERROR_BORDER = 'border-[1.5px] border-danger';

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
        className={`${FIELD} ${hasError ? ERROR_BORDER : DEFAULT_BORDER}`}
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
