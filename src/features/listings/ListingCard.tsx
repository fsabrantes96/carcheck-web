import type { components } from '../../api/schema';
import { CarIcon } from '../../components/icons/CarIcon';
import { formatPrice, listingDetails } from './format';

type Listing = components['schemas']['ListingResponseDto'];

/** Cartão de um anúncio. Não é clicável: a tela de detalhe não existe. */
export function ListingCard({ listing }: { listing: Listing }) {
  return (
    <article className="h-full overflow-hidden rounded-2xl border border-line bg-card">
      <div className="flex h-45 items-center justify-center bg-subtle">
        <CarIcon className="size-12 text-ink-subtle" />
      </div>
      <div className="flex flex-col gap-1.5 px-4 pt-3.5 pb-4">
        <h2 className="text-title-3 text-ink [overflow-wrap:anywhere]">
          {listing.title}
        </h2>
        <p className="text-caption text-ink-muted">{listingDetails(listing)}</p>
        <p className="text-price text-ink">{formatPrice(listing.priceCents)}</p>
      </div>
    </article>
  );
}
