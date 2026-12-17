import type { ComponentPropsWithoutRef } from 'react';
import {
  buttonClassName,
  type ButtonSize,
  type ButtonVariant,
} from './buttonClassName';

type ButtonProps = Omit<ComponentPropsWithoutRef<'button'>, 'className'> & {
  variant?: ButtonVariant;
  size?: ButtonSize;
};

/** Botão da interface. O type padrão é button: só o submit é declarado. */
export function Button({
  variant = 'primary',
  size = 'md',
  type = 'button',
  ...props
}: ButtonProps) {
  const className = buttonClassName(variant, size);
  return <button {...props} type={type} className={className} />;
}
