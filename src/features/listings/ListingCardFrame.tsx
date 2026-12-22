import type { ReactNode } from 'react';
import { PhotoImage } from '../../components/PhotoImage';

/**
 * Moldura do cartão de um anúncio: a capa, o título, o resumo e o preço. Quem
 * usa passa o título já no elemento certo, com ou sem link. Sem capa, fica o
 * ícone de carro; sem resumo ou sem preço, a linha não aparece.
 */
export function ListingCardFrame({
  coverUrl,
  heading,
  details,
  price,
}: {
  coverUrl: string | undefined;
  heading: ReactNode;
  details: string | null;
  price: string | null;
}) {
  return (
    <article className="relative h-full overflow-hidden rounded-2xl border border-line bg-card has-[a:focus-visible]:outline-2 has-[a:focus-visible]:outline-offset-2 has-[a:focus-visible]:outline-primary">
      {/* Decorativa: o título vem logo abaixo. */}
      <PhotoImage src={coverUrl} alt="" className="h-45" />
      <div className="flex flex-col gap-1.5 px-4 pt-3.5 pb-4">
        {heading}
        {details !== null && (
          <p className="text-caption text-ink-muted">{details}</p>
        )}
        {price !== null && <p className="text-price text-ink">{price}</p>}
      </div>
    </article>
  );
}
