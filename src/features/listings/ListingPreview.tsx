import { formatMileage, formatPrice } from './format';
import { ListingCardFrame } from './ListingCardFrame';
import {
  parseMileageKm,
  parsePriceCents,
  type ListingFormValues,
} from './listingForm';

const TITLE_ID = 'listing-preview-title';

// Sem teto de ano: o "ano atual" só é calculado no envio.
function previewYear(text: string): string | null {
  const year = text.trim();
  return /^\d{4}$/.test(year) && Number(year) >= 1950 ? year : null;
}

/** Só as partes já válidas: "2019 · 54.000 km · Tatuí", ou null. */
function previewDetails(values: ListingFormValues): string | null {
  const mileage = parseMileageKm(values.mileage);
  const parts = [
    previewYear(values.year),
    mileage === null ? null : formatMileage(mileage),
    values.city || null,
  ].filter((part) => part !== null);
  return parts.length > 0 ? parts.join(' · ') : null;
}

/** O cartão da busca, sem link, com a capa atual e o que já foi digitado. */
export function ListingPreview({
  values,
  coverUrl,
}: {
  values: ListingFormValues;
  coverUrl: string | undefined;
}) {
  const price = parsePriceCents(values.price);
  return (
    <section aria-labelledby={TITLE_ID} className="flex flex-col gap-3">
      <h2 id={TITLE_ID} className="text-title-3 text-ink">
        Como vai aparecer na busca
      </h2>
      <ListingCardFrame
        coverUrl={coverUrl}
        heading={
          <h3 className="text-title-3 text-ink [overflow-wrap:anywhere]">
            {values.title.trim() || 'Título do anúncio'}
          </h3>
        }
        details={previewDetails(values)}
        price={price === null ? null : formatPrice(price)}
      />
    </section>
  );
}
