const BASE =
  'rounded-xl bg-card px-3.5 py-[13px] text-base/5.5 text-ink placeholder:text-ink-subtle focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary';

const DEFAULT_BORDER = 'border border-line-field';
const ERROR_BORDER = 'border-[1.5px] border-danger';

/** Classes de um campo de formulário, com ou sem erro. */
export function fieldClassName(hasError: boolean): string {
  return `${BASE} ${hasError ? ERROR_BORDER : DEFAULT_BORDER}`;
}
