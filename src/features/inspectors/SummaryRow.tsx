import type { ReactNode } from 'react';

const DEFAULT_VALUE = 'text-right text-body-strong text-ink';

/**
 * Linha do resumo do pedido (dt e dd dentro de um dl). `className` troca a
 * visibilidade por tamanho de tela; `hideLabel` esconde o rótulo só no
 * celular, mantendo-o para leitor de tela; `valueClassName` troca o estilo do
 * valor.
 */
export function SummaryRow({
  label,
  hideLabel = false,
  className = 'flex',
  valueClassName = DEFAULT_VALUE,
  children,
}: {
  label: string;
  hideLabel?: boolean;
  className?: string;
  valueClassName?: string;
  children: ReactNode;
}) {
  return (
    <div className={`${className} items-baseline justify-between gap-3`}>
      <dt
        className={`text-caption text-ink-muted ${hideLabel ? 'sr-only lg:not-sr-only' : ''}`}
      >
        {label}
      </dt>
      <dd className={`${valueClassName} [overflow-wrap:anywhere]`}>
        {children}
      </dd>
    </div>
  );
}
