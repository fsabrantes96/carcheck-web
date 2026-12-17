import type { ReactNode } from 'react';
import { Link } from 'react-router';
import {
  buttonClassName,
  type ButtonSize,
  type ButtonVariant,
} from './buttonClassName';

/** Link com a cara de um botão, para navegar sem recarregar a página. */
export function ButtonLink({
  to,
  children,
  variant = 'primary',
  size = 'md',
}: {
  to: string;
  children: ReactNode;
  variant?: ButtonVariant;
  size?: ButtonSize;
}) {
  return (
    <Link to={to} className={buttonClassName(variant, size)}>
      {children}
    </Link>
  );
}
