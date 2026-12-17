import type { ReactNode } from 'react';
import { Link } from 'react-router';

const BASE =
  'inline-flex items-center rounded-full border px-3.5 py-2 text-caption-strong focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary';

const SELECTED = 'border-primary bg-primary text-ink-inverse';
const OTHER = 'border-line bg-card text-ink';

/** Chip de cidade: um link, marcado com aria-current quando é o escolhido. */
export function CityChip({
  to,
  selected,
  children,
}: {
  to: string;
  selected: boolean;
  children: ReactNode;
}) {
  return (
    <Link
      to={to}
      aria-current={selected ? 'true' : undefined}
      className={`${BASE} ${selected ? SELECTED : OTHER}`}
    >
      {children}
    </Link>
  );
}
