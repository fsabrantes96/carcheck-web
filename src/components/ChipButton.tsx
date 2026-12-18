import type { ReactNode } from 'react';
import { chipClassName } from './chipClassName';

/**
 * Chip de escolha na própria tela (estado, não navegação): um botão marcado
 * com aria-pressed quando é o escolhido. Para filtro por link, use o Chip.
 */
export function ChipButton({
  selected,
  onClick,
  children,
}: {
  selected: boolean;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      onClick={onClick}
      className={chipClassName(selected)}
    >
      {children}
    </button>
  );
}
