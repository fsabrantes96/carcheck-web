import type { ComponentPropsWithoutRef } from 'react';

type ButtonProps = Omit<ComponentPropsWithoutRef<'button'>, 'className'> & {
  variant?: 'primary' | 'secondary';
};

const BASE =
  'h-12 rounded-xl px-5 text-center text-button disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary';

const VARIANTS = {
  primary: 'bg-primary text-ink-inverse enabled:hover:bg-primary-dark',
  secondary: 'border-[1.5px] border-line bg-card text-primary',
} as const;

/** Botão da interface. O type padrão é button: só o submit é declarado. */
export function Button({
  variant = 'primary',
  type = 'button',
  ...props
}: ButtonProps) {
  const className = `${BASE} ${VARIANTS[variant]}`;
  return <button {...props} type={type} className={className} />;
}
