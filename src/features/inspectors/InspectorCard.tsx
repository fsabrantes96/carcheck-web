import type { components } from '../../api/schema';
import { InspectorCardContent } from './InspectorCardContent';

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
      <InspectorCardContent
        name={inspector.name}
        neighborhood={inspector.neighborhood}
        verified={inspector.verified}
        priceCents={inspector.basePriceCents}
      />
    </button>
  );
}
