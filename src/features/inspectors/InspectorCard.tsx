import type { components } from '../../api/schema';
import { formatPrice } from '../listings/format';
import { initials } from './inspectorName';

type Inspector = components['schemas']['InspectorResponseDto'];

const BASE =
  'flex w-full items-center gap-3 rounded-[14px] border bg-card p-4 text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary';
// A borda de 2 px do selecionado é a de 1 px mais um anel de 1 px, para o
// cartão não mudar de tamanho ao ser escolhido.
const SELECTED = 'border-primary shadow-[0_0_0_1px_var(--color-primary)]';
const OTHER = 'border-line';

/**
 * Cartão de um avaliador, que é um botão de seleção: o estado escolhido vai
 * em aria-pressed.
 */
export function InspectorCard({
  inspector,
  selected,
  onSelect,
}: {
  inspector: Inspector;
  selected: boolean;
  onSelect: () => void;
}) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      onClick={onSelect}
      className={`${BASE} ${selected ? SELECTED : OTHER}`}
    >
      <span
        aria-hidden="true"
        className="flex size-12 shrink-0 items-center justify-center rounded-full bg-verified-soft text-body-strong text-verified-dark"
      >
        {initials(inspector.name)}
      </span>
      <span className="flex min-w-0 flex-1 flex-col gap-0.5">
        <span className="text-body-strong text-ink [overflow-wrap:anywhere]">
          {inspector.name}
        </span>
        {inspector.neighborhood && (
          <span className="text-caption text-ink-muted [overflow-wrap:anywhere]">
            {inspector.neighborhood}
          </span>
        )}
        {inspector.verified && (
          <span className="mt-1 inline-flex w-fit rounded-full bg-verified-soft px-2.5 py-0.5 text-caption-strong text-verified-dark">
            Avaliador verificado
          </span>
        )}
      </span>
      <span className="shrink-0 text-body-strong text-ink">
        {formatPrice(inspector.basePriceCents)}
      </span>
    </button>
  );
}
