import type { ReactNode } from 'react';
import { Link } from 'react-router';
import { chipClassName } from './chipClassName';

/** Chip: um link de filtro, marcado com aria-current quando é o escolhido. */
export function Chip({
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
      className={chipClassName(selected)}
    >
      {children}
    </Link>
  );
}
