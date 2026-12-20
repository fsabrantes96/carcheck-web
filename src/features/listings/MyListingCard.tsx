import type { components } from '../../api/schema';
import { ButtonLink } from '../../components/ButtonLink';
import { SCHEDULE_TIME_ZONE } from '../appointments/scheduleTimeZone';
import { formatPrice, listingDetails } from './format';
import { listingPath } from './listingsParams';
import { listingStatusLabel } from './listingStatusLabels';
import { editListingPath } from './myListingsPaths';

type MyListing = components['schemas']['MyListingResponseDto'];

const DATE = new Intl.DateTimeFormat('pt-BR', {
  day: '2-digit',
  month: '2-digit',
  year: 'numeric',
  timeZone: SCHEDULE_TIME_ZONE,
});

// O arquivado não se edita, nem um status que o front não conhece.
const EDITABLE: readonly MyListing['status'][] = ['ACTIVE', 'PAUSED', 'SOLD'];

/** Um anúncio do próprio usuário. Só o ativo tem página pública. */
export function MyListingCard({ listing }: { listing: MyListing }) {
  const active = listing.status === 'ACTIVE';
  const tone = active
    ? 'bg-verified-soft text-verified-dark'
    : 'bg-subtle text-ink-muted';

  return (
    <article className="flex h-full flex-col items-start gap-1.5 rounded-2xl border border-line bg-card p-4">
      <span className={`rounded-full px-2.5 py-1 text-caption-strong ${tone}`}>
        {listingStatusLabel(listing.status)}
      </span>
      <h2 className="text-title-3 text-ink [overflow-wrap:anywhere]">
        {listing.title}
      </h2>
      <p className="text-price text-ink">{formatPrice(listing.priceCents)}</p>
      <p className="text-caption text-ink-muted [overflow-wrap:anywhere]">
        {listingDetails(listing)}
      </p>
      <p className="text-caption text-ink-muted">
        {`Publicado em ${DATE.format(new Date(listing.createdAt))}`}
      </p>
      {EDITABLE.includes(listing.status) && (
        <div className="flex flex-wrap gap-2">
          {active && (
            <ButtonLink
              to={listingPath(listing.id)}
              variant="secondary"
              size="sm"
            >
              Ver anúncio
            </ButtonLink>
          )}
          <ButtonLink
            to={editListingPath(listing.id)}
            variant="secondary"
            size="sm"
          >
            Editar
          </ButtonLink>
        </div>
      )}
    </article>
  );
}
