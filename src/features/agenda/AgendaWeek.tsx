import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { useSearchParams } from 'react-router';
import { Button } from '../../components/Button';
import { ButtonLink } from '../../components/ButtonLink';
import { LoadingState } from '../../components/LoadingState';
import { TextLink } from '../../components/TextLink';
import { appointmentsErrorMessage } from '../appointments/appointmentsErrorMessage';
import { appointmentsViewPath } from '../appointments/appointmentsPaths';
import {
  APPOINTMENTS_LIMIT,
  inspectorAgendaQuery,
} from '../appointments/appointmentsQuery';
import { SCHEDULE_TIME_ZONE } from '../appointments/scheduleTimeZone';
import { AgendaItem } from './AgendaItem';
import { agendaPath } from './agendaPaths';
import {
  addDays,
  dayKeyOf,
  groupByDay,
  nextStart,
  previousStart,
  shortDate,
  startDayKey,
  startOfDay,
  weekDays,
} from './week';

const ERROR_MESSAGE = 'Não foi possível carregar sua agenda. Tente de novo.';

/**
 * A semana do avaliador a partir do `?inicio`. "Hoje" é o instante em que a
 * tela abriu; o "agora" de cada avaliação é quando os dados chegaram.
 */
export function AgendaWeek() {
  const [openedAt] = useState(() => Date.now());
  const [searchParams] = useSearchParams();
  const today = dayKeyOf(new Date(openedAt).toISOString(), SCHEDULE_TIME_ZONE);
  const start = startDayKey(searchParams.get('inicio'), today);
  const {
    data,
    dataUpdatedAt,
    error,
    isError,
    isPending,
    isFetching,
    refetch,
  } = useQuery(
    inspectorAgendaQuery(
      startOfDay(start, SCHEDULE_TIME_ZONE).toISOString(),
      startOfDay(addDays(start, 7), SCHEDULE_TIME_ZONE).toISOString(),
    ),
  );
  const previous = previousStart(start, today);
  const next = nextStart(start);
  // A resposta é a união dos três papéis; com as=INSPECTOR só vêm os do
  // avaliador.
  const mine = data?.items.filter((item) => item.myRole === 'INSPECTOR') ?? [];

  return (
    <div className="flex flex-col gap-6 lg:grid lg:grid-cols-[minmax(0,1fr)_20rem] lg:items-start">
      {/* Antes dos dias na tela estreita; à direita a partir de lg. */}
      <div className="flex flex-col gap-3 rounded-2xl border border-line bg-card p-6 lg:order-last">
        <p className="text-body text-ink-muted">
          Pedidos que você ainda não aceitou não ocupam horário.{' '}
          <TextLink to={appointmentsViewPath('INSPECTOR')}>
            Pedidos para avaliar
          </TextLink>
        </p>
      </div>
      <div className="flex flex-col gap-5">
        <p className="text-body text-ink-muted">
          {`${shortDate(start)} a ${shortDate(addDays(start, 6))}`}
        </p>
        <div className="flex flex-wrap justify-between gap-2">
          {previous !== null && (
            <ButtonLink to={agendaPath(previous)} variant="secondary" size="sm">
              Semana anterior
            </ButtonLink>
          )}
          {next !== null && (
            // ml-auto: fica à direita também quando está sozinho.
            <div className="ml-auto flex">
              <ButtonLink to={agendaPath(next)} variant="secondary" size="sm">
                Próxima semana
              </ButtonLink>
            </div>
          )}
        </div>

        {isError && (
          <div className="flex flex-col items-start gap-3">
            <p role="alert" className="text-body text-danger">
              {appointmentsErrorMessage(error, ERROR_MESSAGE)}
            </p>
            <Button onClick={() => void refetch()} disabled={isFetching}>
              Tentar de novo
            </Button>
          </div>
        )}

        {isPending && <LoadingState />}

        {data && data.total > data.items.length && (
          <p role="status" className="text-body text-ink-muted">
            {`Mostrando as ${APPOINTMENTS_LIMIT} primeiras avaliações desta semana.`}
          </p>
        )}

        {data &&
          groupByDay(mine, weekDays(start), SCHEDULE_TIME_ZONE).map((day) => (
            <section
              key={day.key}
              aria-labelledby={`day-${day.key}`}
              className="flex flex-col gap-3"
            >
              <h2 id={`day-${day.key}`} className="text-title-2 text-ink">
                {day.label}
              </h2>
              {day.items.length === 0 ? (
                <p className="text-body text-ink-muted">Nenhuma avaliação</p>
              ) : (
                day.items.map((appointment) => (
                  <AgendaItem
                    key={appointment.id}
                    appointment={appointment}
                    now={dataUpdatedAt}
                  />
                ))
              )}
            </section>
          ))}
      </div>
    </div>
  );
}
