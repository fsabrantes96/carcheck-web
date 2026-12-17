import type { ComponentPropsWithoutRef } from 'react';

type ButtonProps = Omit<ComponentPropsWithoutRef<'button'>, 'className'> & {
  variant?: 'primary' | 'secondary';
};

export function Button({ variant, ...props }: ButtonProps) {
  void variant;
  return <button {...props} />;
}
