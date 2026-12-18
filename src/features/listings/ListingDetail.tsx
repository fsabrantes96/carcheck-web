import type { Ref } from 'react';
import { Link } from 'react-router';
import type { components } from '../../api/schema';
import { ButtonLink } from '../../components/ButtonLink';
import { CarIcon } from '../../components/icons/CarIcon';
import { ShieldIcon } from '../../components/icons/ShieldIcon';
import { cityByName } from './cities';
import { formatMileage, formatPrice, listingDetails } from './format';
import {
  LISTINGS_PATH,
  listingsPath,
  requestEvaluationPath,
} from './listingsParams';
import { fuelLabel, transmissionLabel } from './vehicleLabels';

type Listing = components['schemas']['ListingResponseDto'];

const FOCUS =
  'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary';
const CARD = 'rounded-2xl border border-line bg-card';

/** Trilha: a lista da cidade do anúncio (ou a lista geral) e o título. */
function Breadcrumb({ listing }: { listing: Listing }) {
  const city = cityByName(listing.city);
  return (
    <nav aria-label="Trilha" className="text-caption text-ink-muted">
      <ol className="flex flex-wrap items-baseline gap-x-2">
        <li>
          {/* <Link> e não TextLink: a trilha é caption e ink-muted, e o
              TextLink é body-strong e primary. */}
          <Link
            to={city ? listingsPath(city) : LISTINGS_PATH}
            className={`underline ${FOCUS}`}
          >
            {city ? `Carros em ${city.name}` : 'Anúncios'}
          </Link>
        </li>
        <li aria-hidden="true">›</li>
        <li aria-current="page" className="[overflow-wrap:anywhere]">
          {listing.title}
        </li>
      </ol>
    </nav>
  );
}

/** Foto: ainda não há fotos no back, então o ícone de carro no lugar. */
function Photo() {
  return (
    <div className="flex h-70 items-center justify-center rounded-2xl bg-subtle lg:col-start-1 lg:row-start-1 lg:h-115">
      <CarIcon className="size-16 text-ink-subtle lg:size-18" />
    </div>
  );
}

function Summary({
  listing,
  titleRef,
}: {
  listing: Listing;
  titleRef: Ref<HTMLHeadingElement>;
}) {
  return (
    <div className="flex flex-col gap-1.5 lg:rounded-2xl lg:border lg:border-line lg:bg-card lg:p-6">
      <h1
        ref={titleRef}
        tabIndex={-1}
        className="text-title-1 text-ink [overflow-wrap:anywhere]"
      >
        {listing.title}
      </h1>
      <p className="text-caption text-ink-muted">{listingDetails(listing)}</p>
      <p className="text-price text-ink">{formatPrice(listing.priceCents)}</p>
    </div>
  );
}

function InspectionBox({ listingId }: { listingId: string }) {
  return (
    <section className="flex flex-col gap-2 rounded-2xl bg-verified-soft p-4 lg:p-5">
      <h2 className="flex items-center gap-2 text-title-3 text-ink">
        <ShieldIcon className="size-6 shrink-0 text-verified-dark" />
        Avalie antes de comprar
      </h2>
      <p className="text-body text-ink-muted">
        Um avaliador verificado confere motor, lataria, suspensão e documentos.
        O vendedor leva o carro até ele, e você recebe o laudo aqui no site.
      </p>
      <ButtonLink to={requestEvaluationPath(listingId)}>
        Pedir avaliação
      </ButtonLink>
    </section>
  );
}

function Seller({ listing }: { listing: Listing }) {
  return (
    <div className={`flex flex-col gap-1 p-5 ${CARD}`}>
      <p className="text-body-strong text-ink [overflow-wrap:anywhere]">
        {`Anunciado por ${listing.sellerName}`}
      </p>
      <p className="text-caption text-ink-muted">{`${listing.city}, ${listing.state}`}</p>
    </div>
  );
}

function FichaItem({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl border border-line bg-card p-3">
      <dt className="text-caption text-ink-muted">{label}</dt>
      <dd className="text-body-strong text-ink">{value}</dd>
    </div>
  );
}

function Ficha({ vehicle }: { vehicle: NonNullable<Listing['vehicle']> }) {
  return (
    <section className="flex flex-col gap-3 lg:col-start-1">
      <h2 className="text-title-3 text-ink lg:text-title-2">Ficha do carro</h2>
      <dl className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <FichaItem label="Ano" value={String(vehicle.year)} />
        <FichaItem
          label="Quilometragem"
          value={formatMileage(vehicle.mileageKm)}
        />
        <FichaItem
          label="Câmbio"
          value={transmissionLabel(vehicle.transmission)}
        />
        <FichaItem label="Combustível" value={fuelLabel(vehicle.fuel)} />
      </dl>
    </section>
  );
}

function Description({ text }: { text: string }) {
  return (
    <section className="flex flex-col gap-3 lg:col-start-1">
      <h2 className="text-title-3 text-ink lg:text-title-2">
        Descrição do vendedor
      </h2>
      <p className="text-body whitespace-pre-line text-ink-muted [overflow-wrap:anywhere]">
        {text}
      </p>
    </section>
  );
}

/**
 * Detalhe de um anúncio. No celular, uma coluna na ordem do HTML. No
 * computador (lg), a coluna principal (foto, ficha, descrição) e a lateral de
 * 400 px (a seção do resumo, com resumo, caixa e vendedor, nas três linhas).
 * A ficha e a
 * descrição vão para a coluna 1 pela ordem do HTML, então sem veículo a
 * descrição sobe e não sobra espaço no lugar da ficha.
 */
export function ListingDetail({
  listing,
  titleRef,
}: {
  listing: Listing;
  titleRef: Ref<HTMLHeadingElement>;
}) {
  return (
    <div className="flex flex-col gap-5">
      <Breadcrumb listing={listing} />
      <div className="flex flex-col gap-5 lg:grid lg:grid-cols-[minmax(0,1fr)_25rem] lg:grid-rows-[auto_auto_1fr] lg:gap-x-10">
        <Photo />
        <section
          aria-label="Resumo do anúncio"
          className="flex flex-col gap-5 lg:col-start-2 lg:row-span-3 lg:row-start-1 lg:self-start"
        >
          <Summary listing={listing} titleRef={titleRef} />
          <InspectionBox listingId={listing.id} />
          <Seller listing={listing} />
        </section>
        {listing.vehicle && <Ficha vehicle={listing.vehicle} />}
        <Description text={listing.description} />
      </div>
    </div>
  );
}
