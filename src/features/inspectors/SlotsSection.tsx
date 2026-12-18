import type { UseQueryResult } from '@tanstack/react-query';
import type { components } from '../../api/schema';
import { Button } from '../../components/Button';
import { ChipButton } from '../../components/ChipButton';
import { LoadingState } from '../../components/LoadingState';
import { firstName } from './inspectorName';
import { slotsErrorMessage } from './orderErrorMessage';
import type { DayGroup } from './slotFormat';

type SlotsResponse = components['schemas']['AvailableSlotsResponseDto'];

/** Passo 2: os dias e horários livres do avaliador escolhido. */
export function SlotsSection({
  inspectorName,
  query,
  groups,
  dayKey,
  startsAt,
  vanished,
  onDay,
  onTime,
}: {
  inspectorName: string;
  query: UseQueryResult<SlotsResponse>;
  /**
   * Os horários agrupados por dia: undefined enquanto não chegaram, null se o
   * fuso da resposta não deu para formatar, a lista de dias se deu certo.
   */
  groups: DayGroup[] | null | undefined;
  dayKey: string | null;
  startsAt: string | null;
  /** O horário escolhido sumiu de uma busca nova. */
  vanished: boolean;
  onDay: (key: string) => void;
  onTime: (startsAt: string) => void;
}) {
  const failure = query.isError ? slotsErrorMessage(query.error) : null;
  const day = groups?.find((group) => group.key === dayKey);
  return (
    <section aria-labelledby="slots-title" className="flex flex-col gap-3">
      <h2 id="slots-title" className="text-title-2 text-ink">
        <span aria-hidden="true">2. </span>
        {`Horários livres de ${firstName(inspectorName)}`}
      </h2>
      <p className="text-caption text-ink-muted">
        Os dias e horários mudam conforme o avaliador escolhido.
      </p>

      {query.isPending && <LoadingState />}

      {failure && (
        <div className="flex flex-col items-start gap-3">
          <p role="alert" className="text-body text-danger">
            {failure.message}
          </p>
          {failure.retry && (
            <Button
              onClick={() => void query.refetch()}
              disabled={query.isFetching}
            >
              Tentar de novo
            </Button>
          )}
        </div>
      )}

      {query.data && groups === null && (
        <p role="alert" className="text-body text-danger">
          Não foi possível mostrar os horários deste avaliador.
        </p>
      )}

      {groups && groups.length === 0 && (
        <p className="text-body text-ink-muted">
          Este avaliador não tem horários livres nos próximos 14 dias.
        </p>
      )}

      {vanished && (
        <p role="status" className="text-body text-danger">
          O horário escolhido não está mais livre. Escolha outro.
        </p>
      )}

      {groups && groups.length > 0 && (
        <>
          <div role="group" aria-label="Dia" className="flex flex-wrap gap-2">
            {groups.map((group) => (
              <ChipButton
                key={group.key}
                selected={group.key === dayKey}
                onClick={() => onDay(group.key)}
              >
                {group.label}
              </ChipButton>
            ))}
          </div>
          {day && (
            <div
              role="group"
              aria-label="Horário"
              className="flex flex-wrap gap-2"
            >
              {day.slots.map((slot) => (
                <ChipButton
                  key={slot.startsAt}
                  selected={slot.startsAt === startsAt}
                  onClick={() => onTime(slot.startsAt)}
                >
                  {slot.label}
                </ChipButton>
              ))}
            </div>
          )}
        </>
      )}
    </section>
  );
}
