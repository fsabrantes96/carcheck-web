import type { ReactNode } from 'react';
import { Link } from 'react-router';

/** Link de texto da interface, para navegar sem recarregar a página. */
export function TextLink({
  to,
  children,
}: {
  to: string;
  children: ReactNode;
}) {
  return (
    <Link
      to={to}
      className="text-body-strong self-start text-primary underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
    >
      {children}
    </Link>
  );
}
