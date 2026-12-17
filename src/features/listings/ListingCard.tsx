import { Link } from 'react-router';
import type { components } from '../../api/schema';
import { CarIcon } from '../../components/icons/CarIcon';
import { formatPrice, listingDetails } from './format';
import { listingPath } from './listingsParams';

type Listing = components['schemas']['ListingResponseDto'];

/**
 * Cartão de um anúncio, clicável por inteiro: o link fica no título e o
 * ::after dele cobre o cartão (o nome do link é só o título, sem o preço e os
 * detalhes). O foco do teclado aparece no cartão todo.
 */
export function ListingCard({ listing }: { listing: Listing }) {
  return (
    <article className="relative h-full overflow-hidden rounded-2xl border border-line bg-card has-[a:focus-visible]:outline-2 has-[a:focus-visible]:outline-offset-2 has-[a:focus-visible]:outline-primary">
      <div className="flex h-45 items-center justify-center bg-subtle">
        <CarIcon className="size-12 text-ink-subtle" />
      </div>
      <div className="flex flex-col gap-1.5 px-4 pt-3.5 pb-4">
        <h2 className="text-title-3 text-ink [overflow-wrap:anywhere]">
          <Link
            to={listingPath(listing.id)}
            className="after:absolute after:inset-0 focus-visible:outline-none"
          >
            {listing.title}
          </Link>
        </h2>
        <p className="text-caption text-ink-muted">{listingDetails(listing)}</p>
        <p className="text-price text-ink">{formatPrice(listing.priceCents)}</p>
      </div>
    </article>
  );
}
