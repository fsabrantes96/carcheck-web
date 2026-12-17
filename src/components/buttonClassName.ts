export type ButtonVariant = 'primary' | 'secondary';
export type ButtonSize = 'md' | 'sm';

// Base de botão e de link com cara de botão. O inline-flex centraliza o texto
// também num <a>, que não tem a centralização de um <button>.
const BASE =
  'inline-flex items-center justify-center rounded-xl px-5 text-center text-button disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary';

const VARIANTS: Record<ButtonVariant, string> = {
  // not-disabled: no lugar de enabled:, que não vale para um <a>.
  primary: 'bg-primary text-ink-inverse not-disabled:hover:bg-primary-dark',
  secondary: 'border-[1.5px] border-line bg-card text-primary',
};

// O sm (44 px) é o do cabeçalho, com largura mínima de 120 px (min-w-30).
const SIZES: Record<ButtonSize, string> = {
  md: 'h-12',
  sm: 'h-11 min-w-30',
};

/** Classes de um botão ou de um link com cara de botão. */
export function buttonClassName(
  variant: ButtonVariant = 'primary',
  size: ButtonSize = 'md',
): string {
  return `${BASE} ${SIZES[size]} ${VARIANTS[variant]}`;
}
