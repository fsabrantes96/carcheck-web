import type { components } from '../../api/schema';
import { Button } from '../../components/Button';
import { formatPrice } from '../listings/format';
import { CarMini } from './CarMini';
import { PAYMENT_NOTICE } from './orderTexts';
import { SummaryRow } from './SummaryRow';

type Listing = components['schemas']['ListingResponseDto'];

// No celular, "quando" é a linha pequena de cima da barra, e o valor, a de baixo.
const WHEN_VALUE =
  'text-left text-caption text-ink-muted lg:text-right lg:text-body-strong lg:text-ink';
const PRICE_VALUE = 'text-left text-body-strong text-ink lg:text-right';

/**
 * Resumo do pedido com o botão de enviar. No computador (lg) é a coluna da
 * direita, com o carro, o avaliador, o aviso e o valor; no celular é a barra
 * fixa embaixo, numa linha: quando e valor à esquerda, o botão à direita, e o
 * alerta de erro acima. É uma região só, com um botão só: o CSS troca o que
 * aparece e onde.
 */
export function OrderSummary({
  listing,
  inspectorName,
  when,
  priceCents,
  errorMessage,
  pending,
  canSend,
  onSend,
}: {
  listing: Listing;
  inspectorName: string | null;
  when: string | null;
  priceCents: number | null;
  errorMessage: string | null;
  pending: boolean;
  canSend: boolean;
  onSend: () => void;
}) {
  const price = priceCents === null ? null : formatPrice(priceCents);
  return (
    <section
      aria-label="Resumo do pedido"
      className="fixed inset-x-0 bottom-0 z-10 grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 gap-y-2 border-t border-line bg-card p-4 lg:static lg:flex lg:flex-col lg:items-stretch lg:gap-4 lg:rounded-2xl lg:border lg:p-6"
    >
      <h2 className="hidden text-title-2 text-ink lg:block">
        Resumo do pedido
      </h2>
      <CarMini
        className="hidden lg:flex"
        title={listing.title}
        priceCents={listing.priceCents}
        city={listing.city}
      />
      <dl className="flex min-w-0 flex-col gap-0.5 lg:gap-2">
        <SummaryRow label="Avaliador" className="hidden lg:flex">
          {inspectorName ?? '—'}
        </SummaryRow>
        <SummaryRow label="Quando" hideLabel valueClassName={WHEN_VALUE}>
          {when ?? 'Escolha um horário'}
        </SummaryRow>
        <SummaryRow label="Valor" hideLabel valueClassName={PRICE_VALUE}>
          {price === null ? (
            '—'
          ) : (
            <>
              <span className="lg:hidden">{`${price} ao avaliador`}</span>
              <span className="hidden lg:inline">{`${price}, pago ao avaliador`}</span>
            </>
          )}
        </SummaryRow>
      </dl>
      <p className="hidden rounded-xl bg-warning-soft p-3 text-caption text-ink lg:block">
        {PAYMENT_NOTICE}
      </p>
      {errorMessage && (
        <p
          role="alert"
          className="col-span-2 row-start-1 text-caption text-danger lg:col-auto lg:row-auto"
        >
          {errorMessage}
        </p>
      )}
      <div className="lg:[&>button]:w-full">
        <Button onClick={onSend} disabled={!canSend || pending}>
          {pending ? 'Enviando…' : 'Enviar pedido'}
        </Button>
      </div>
    </section>
  );
}
