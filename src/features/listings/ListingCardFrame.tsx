import type { ReactNode } from 'react';
import { CarIcon } from '../../components/icons/CarIcon';

/**
 * Moldura do cartão de um anúncio: o lugar da foto, o título, o resumo e o
 * preço. Quem usa passa o título já no elemento certo, com ou sem link.
 */
export function ListingCardFrame({
  heading,
  details,
  price,
}: {
  heading: ReactNode;
  details: string;
  price: string;
}) {
  return (
    <article className="relative h-full overflow-hidden rounded-2xl border border-line bg-card has-[a:focus-visible]:outline-2 has-[a:focus-visible]:outline-offset-2 has-[a:focus-visible]:outline-primary">
      <div className="flex h-45 items-center justify-center bg-subtle">
        <CarIcon className="size-12 text-ink-subtle" />
      </div>
      <div className="flex flex-col gap-1.5 px-4 pt-3.5 pb-4">
        {heading}
        <p className="text-caption text-ink-muted">{details}</p>
        <p className="text-price text-ink">{price}</p>
      </div>
    </article>
  );
}
