import { Link } from 'react-router';
import type { components } from '../../api/schema';
import { formatPrice, listingDetails } from './format';
import { ListingCardFrame } from './ListingCardFrame';
import { listingPath } from './listingsParams';

type Listing = components['schemas']['ListingResponseDto'];

/**
 * Cartão de um anúncio, clicável por inteiro: o link fica no título e o
 * ::after dele cobre o cartão (o nome do link é só o título, sem o preço e os
 * detalhes). O foco do teclado aparece no cartão todo.
 */
export function ListingCard({ listing }: { listing: Listing }) {
  return (
    <ListingCardFrame
      coverUrl={listing.photos[0]?.cardUrl}
      heading={
        <h2 className="text-title-3 text-ink [overflow-wrap:anywhere]">
          <Link
            to={listingPath(listing.id)}
            className="after:absolute after:inset-0 focus-visible:outline-none"
          >
            {listing.title}
          </Link>
        </h2>
      }
      details={listingDetails(listing)}
      price={formatPrice(listing.priceCents)}
    />
  );
}
