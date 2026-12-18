import { useEffect, useRef } from 'react';
import { knownOr, APPOINTMENT_STATUSES } from '../../api/enums';
import type { components } from '../../api/schema';
import { ButtonLink } from '../../components/ButtonLink';
import { CheckIcon } from '../../components/icons/CheckIcon';
import { MY_APPOINTMENTS_PATH } from '../appointments/appointmentsPaths';
import { formatPrice } from '../listings/format';
import { LISTINGS_PATH } from '../listings/listingsParams';
import { CarMini } from './CarMini';
import { PAYMENT_NOTICE } from './orderTexts';
import { formatDeadline, formatSlotWhen } from './slotFormat';
import { SummaryRow } from './SummaryRow';

type Appointment = components['schemas']['BuyerAppointmentResponseDto'];
type Listing = components['schemas']['ListingResponseDto'];

/**
 * Pedido enviado: o título do carro, o avaliador, o horário e o valor vêm da
 * resposta do POST; o preço e a cidade do carro vêm do anúncio já carregado.
 * A resposta não traz o fuso da grade, então o dia e a hora usam o da consulta
 * de horários (timeZone). O foco vai para o título ao chegar.
 */
export function OrderSent({
  appointment,
  listing,
  timeZone,
}: {
  appointment: Appointment;
  /** O anúncio já carregado: dele vêm o preço e a cidade do carro. */
  listing: Listing;
  timeZone: string;
}) {
  const titleRef = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    titleRef.current?.focus();
  }, []);

  // O prazo é do vendedor só enquanto o pedido espera por ele.
  const sellerDeadline =
    knownOr(appointment.status, APPOINTMENT_STATUSES) === 'AWAITING_SELLER' &&
    appointment.expiresAt !== null
      ? formatDeadline(appointment.expiresAt, timeZone)
      : '';

  return (
    <div className="mx-auto flex w-full max-w-lg flex-col items-center gap-5 text-center">
      <div className="flex size-16 items-center justify-center rounded-full bg-verified-soft lg:size-18">
        <CheckIcon className="size-8 text-verified-dark lg:size-9" />
      </div>
      <h1
        ref={titleRef}
        tabIndex={-1}
        className="text-title-1 text-ink focus:outline-none"
      >
        Pedido enviado
      </h1>
      <p className="text-body text-ink-muted">
        O vendedor confirma o pedido primeiro, e depois o avaliador. Você recebe
        a resposta pelo CarCheck.
      </p>
      {sellerDeadline !== '' && (
        <p className="text-body text-ink">
          {`O vendedor tem até ${sellerDeadline} para responder.`}
        </p>
      )}
      <section
        aria-label="Resumo do pedido"
        className="flex w-full flex-col gap-4 rounded-2xl border border-line bg-card p-6 text-left"
      >
        <h2 className="text-title-2 text-ink">Resumo do pedido</h2>
        <CarMini
          title={appointment.listing.title}
          priceCents={listing.priceCents}
          city={listing.city}
        />
        <dl className="flex flex-col gap-2">
          <SummaryRow label="Avaliador">
            {appointment.inspector.name}
          </SummaryRow>
          <SummaryRow label="Quando">
            {formatSlotWhen(appointment.startsAt, timeZone)}
          </SummaryRow>
          <SummaryRow label="Valor">
            {`${formatPrice(appointment.priceCents)}, pago ao avaliador`}
          </SummaryRow>
        </dl>
        <p className="rounded-xl bg-warning-soft p-3 text-caption text-ink">
          {PAYMENT_NOTICE}
        </p>
      </section>
      <div className="flex flex-col items-stretch gap-3">
        <ButtonLink to={MY_APPOINTMENTS_PATH}>Ver meus agendamentos</ButtonLink>
        <ButtonLink to={LISTINGS_PATH} variant="secondary">
          Voltar para os anúncios
        </ButtonLink>
      </div>
    </div>
  );
}
