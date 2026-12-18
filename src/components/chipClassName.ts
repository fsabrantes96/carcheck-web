const BASE =
  'inline-flex items-center rounded-full border px-3.5 py-2 text-caption-strong focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary';

const SELECTED = 'border-primary bg-primary text-ink-inverse';
const OTHER = 'border-line bg-card text-ink';

/** Classes de um chip, marcado ou não. */
export function chipClassName(selected: boolean): string {
  return `${BASE} ${selected ? SELECTED : OTHER}`;
}
