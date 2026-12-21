import { formatPrice } from '../listings/format';
import { initials } from './inspectorName';

/**
 * O miolo do cartão de um avaliador: iniciais, nome, bairro, selo e preço. Quem
 * usa dá a moldura (o botão da lista). Sem bairro ou sem preço, a parte não
 * aparece.
 */
export function InspectorCardContent({
  name,
  neighborhood,
  verified,
  priceCents,
}: {
  name: string;
  neighborhood: string | null;
  verified: boolean;
  priceCents: number | null;
}) {
  return (
    <>
      <span
        aria-hidden="true"
        className="flex size-12 shrink-0 items-center justify-center rounded-full bg-verified-soft text-body-strong text-verified-dark"
      >
        {initials(name)}
      </span>
      <span className="flex min-w-0 flex-1 flex-col gap-0.5">
        <span className="text-body-strong text-ink [overflow-wrap:anywhere]">
          {name}
        </span>
        {neighborhood && (
          <span className="text-caption text-ink-muted [overflow-wrap:anywhere]">
            {neighborhood}
          </span>
        )}
        {verified && (
          <span className="mt-1 inline-flex w-fit rounded-full bg-verified-soft px-2.5 py-0.5 text-caption-strong text-verified-dark">
            Avaliador verificado
          </span>
        )}
      </span>
      {priceCents !== null && (
        <span className="shrink-0 text-body-strong text-ink">
          {formatPrice(priceCents)}
        </span>
      )}
    </>
  );
}
