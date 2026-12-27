import { useMutation, useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { Link } from 'react-router';
import { api, unwrap } from '../../api/client';
import { hasCode } from '../../api/errors';
import type { components } from '../../api/schema';
import { useCurrentUser } from '../auth/currentUser';
import { UnverifiedEmailNotice } from '../auth/UnverifiedEmailNotice';
import { LISTINGS_STATE } from '../listings/cities';
import { listingPath } from '../listings/listingsParams';
import { CarMini } from './CarMini';
import { cityChoices } from './inspectorsText';
import { InspectorsSection } from './InspectorsSection';
import { inspectorsQuery } from './inspectorsQuery';
import { orderErrorMessage } from './orderErrorMessage';
import { OrderSent } from './OrderSent';
import { OrderSummary } from './OrderSummary';
import { PAYMENT_NOTICE } from './orderTexts';
import { formatSlotWhen, groupSlotsByDay } from './slotFormat';
import { SlotsSection } from './SlotsSection';
import { slotsQuery } from './slotsQuery';

type Listing = components['schemas']['ListingResponseDto'];
type Appointment = components['schemas']['BuyerAppointmentResponseDto'];
type CreateAppointmentBody = components['schemas']['CreateAppointmentDto'];

const FOCUS =
  'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary';

/** Trilha do computador: o anúncio e a página atual. */
function Breadcrumb({ listing }: { listing: Listing }) {
  return (
    <nav
      aria-label="Trilha"
      className="hidden text-caption text-ink-muted lg:block"
    >
      <ol className="flex flex-wrap items-baseline gap-x-2">
        <li>
          <Link
            to={listingPath(listing.id)}
            className={`underline [overflow-wrap:anywhere] ${FOCUS}`}
          >
            {listing.title}
          </Link>
        </li>
        <li aria-hidden="true">›</li>
        <li aria-current="page">Pedir avaliação</li>
      </ol>
    </nav>
  );
}

/**
 * Resumo do carro do topo, só no celular: no computador o carro já está no
 * resumo do pedido.
 */
function CarSummary({ listing }: { listing: Listing }) {
  return (
    <section
      aria-label="Carro"
      className="rounded-2xl border border-line bg-card p-3 lg:hidden"
    >
      <CarMini
        title={listing.title}
        priceCents={listing.priceCents}
        city={listing.city}
      />
    </section>
  );
}

/**
 * A tela de pedir avaliação de um anúncio já carregado: cidade, avaliador,
 * dia e horário ficam no estado do componente. Depois do 201, a mesma tela
 * passa a mostrar o "Pedido enviado".
 */
export function OrderForm({ listing }: { listing: Listing }) {
  const cities = cityChoices(listing.city);
  const [city, setCity] = useState(cities[0] ?? listing.city);
  const [inspectorId, setInspectorId] = useState<string | null>(null);
  const [dayKey, setDayKey] = useState<string | null>(null);
  const [startsAt, setStartsAt] = useState<string | null>(null);
  const [sent, setSent] = useState<{
    appointment: Appointment;
    timeZone: string;
  } | null>(null);
  const { data: currentUser } = useCurrentUser();
  // Fora da mutation, que é zerada a cada nova escolha.
  const [refused, setRefused] = useState(false);

  // Cada cidade leva a sua UF: a do anúncio, a dele; as fixas, a de cities.ts.
  const state = city === cities[0] ? listing.state : LISTINGS_STATE;
  const inspectors = useQuery(inspectorsQuery(city, state));
  // Um avaliador que saiu da lista numa busca nova deixa de estar escolhido.
  const inspector = inspectors.data?.items.find(
    (item) => item.id === inspectorId,
  );
  const slots = useQuery({
    ...slotsQuery(inspector?.id ?? ''),
    enabled: inspector !== undefined,
  });
  const timeZone = slots.data?.timeZone ?? '';
  const groups = slots.data
    ? groupSlotsByDay(slots.data.slots, slots.data.timeZone)
    : undefined;
  const choice = groups
    ?.find((group) => group.key === dayKey)
    ?.slots.find((slot) => slot.startsAt === startsAt);
  // Escolhido e não mais na lista: uma busca nova trouxe os horários sem ele.
  // O startsAt escolhido continua no estado: se uma busca seguinte trouxer o
  // horário de volta, ele volta a ficar escolhido.
  const vanished =
    startsAt !== null && slots.isSuccess && !!groups && choice === undefined;

  const order = useMutation({
    // Offline, o modo padrão deixaria o pedido pausado e o enviaria sozinho
    // quando a rede voltasse (risco 15 do audit).
    networkMode: 'always',
    retry: false,
    mutationFn: (body: CreateAppointmentBody) =>
      unwrap(api.POST('/appointments', { body })),
    onSuccess: (appointment) => setSent({ appointment, timeZone }),
    onError: (error) => {
      setRefused(hasCode(error, 'EMAIL_NOT_VERIFIED'));
      if (hasCode(error, 'SLOT_UNAVAILABLE')) {
        setStartsAt(null);
        void slots.refetch();
      } else if (hasCode(error, 'INVALID_SCHEDULE')) {
        void slots.refetch();
      }
    },
  });

  // Com o envio em andamento as escolhas são ignoradas: o reset() soltaria o
  // isPending, e o botão deixaria enviar um segundo pedido com o primeiro
  // ainda no ar.
  function selectCity(name: string) {
    if (order.isPending || name === city) return;
    setCity(name);
    setInspectorId(null);
    setDayKey(null);
    setStartsAt(null);
    order.reset();
  }

  function selectInspector(id: string) {
    if (order.isPending || id === inspectorId) return;
    setInspectorId(id);
    setDayKey(null);
    setStartsAt(null);
    order.reset();
  }

  function selectDay(key: string) {
    if (order.isPending || key === dayKey) return;
    setDayKey(key);
    setStartsAt(null);
    order.reset();
  }

  function selectTime(value: string) {
    if (order.isPending) return;
    setStartsAt(value);
    order.reset();
  }

  function send() {
    if (!inspector || !choice || order.isPending) return;
    order.mutate({
      listingId: listing.id,
      inspectorProfileId: inspector.id,
      startsAt: choice.startsAt,
    });
  }

  if (sent) {
    return (
      <OrderSent
        appointment={sent.appointment}
        listing={listing}
        timeZone={sent.timeZone}
      />
    );
  }

  return (
    // O padding de baixo, só no celular, é o espaço da barra fixa do resumo
    // (80 px, mais o alerta de erro, que fica acima da linha).
    <div className="flex flex-col gap-5 pb-40 lg:pb-0">
      <Breadcrumb listing={listing} />
      <div className="flex items-center gap-3">
        <Link
          to={listingPath(listing.id)}
          aria-label="Voltar para o anúncio"
          className={`flex size-10 shrink-0 items-center justify-center rounded-full text-title-1 text-ink lg:hidden ${FOCUS}`}
        >
          <span aria-hidden="true">‹</span>
        </Link>
        <h1 className="text-title-1 text-ink">Pedir avaliação</h1>
      </div>
      <UnverifiedEmailNotice user={currentUser} refused={refused}>
        Só dá para enviar o pedido depois da confirmação. Se você já confirmou,
        pode continuar.
      </UnverifiedEmailNotice>
      <CarSummary listing={listing} />
      <p className="rounded-xl bg-warning-soft p-3 text-caption text-ink lg:hidden">
        {PAYMENT_NOTICE}
      </p>

      <div className="flex flex-col gap-5 lg:grid lg:grid-cols-[minmax(0,748px)_420px] lg:items-start lg:gap-x-8">
        <div className="flex flex-col gap-6">
          <InspectorsSection
            city={city}
            cities={cities}
            onCity={selectCity}
            query={inspectors}
            selectedId={inspector?.id ?? null}
            onSelect={selectInspector}
          />
          {inspector && (
            <SlotsSection
              inspectorName={inspector.name}
              query={slots}
              groups={groups}
              dayKey={dayKey}
              startsAt={startsAt}
              vanished={vanished}
              onDay={selectDay}
              onTime={selectTime}
            />
          )}
        </div>
        <OrderSummary
          listing={listing}
          inspectorName={inspector?.name ?? null}
          when={choice ? formatSlotWhen(choice.startsAt, timeZone) : null}
          priceCents={inspector?.basePriceCents ?? null}
          errorMessage={order.isError ? orderErrorMessage(order.error) : null}
          pending={order.isPending}
          canSend={inspector !== undefined && choice !== undefined}
          onSend={send}
        />
      </div>
    </div>
  );
}
