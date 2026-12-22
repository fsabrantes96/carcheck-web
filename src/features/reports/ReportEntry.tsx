import { useId } from 'react';
import { Button } from '../../components/Button';
import { ButtonLink } from '../../components/ButtonLink';
import { formatDeadline } from '../inspectors/slotFormat';
import type { InspectorAppointment } from '../appointments/inspectorTexts';
import { SCHEDULE_TIME_ZONE } from '../appointments/scheduleTimeZone';
import { reportAccess } from './reportAccess';
import { sendReportPath } from './reportPaths';

/**
 * A entrada "Enviar laudo" de um cartão do avaliador: um link para a tela do
 * laudo quando o horário já chegou, ou um botão desabilitado com o horário
 * escrito. Quem decide é o `reportAccess`, o mesmo da tela. `now` é quando os
 * dados chegaram. Sem a ação COMPLETE_WITH_REPORT não mostra nada.
 */
export function ReportEntry({
  appointment,
  now,
}: {
  appointment: InspectorAppointment;
  now: number;
}) {
  // Descreve o botão desabilitado com a hora a partir da qual ele libera.
  const hintId = useId();
  const access = reportAccess(appointment, now);

  if (access.kind === 'form') {
    return (
      <ButtonLink to={sendReportPath(appointment.id)} size="sm">
        Enviar laudo
      </ButtonLink>
    );
  }
  if (access.kind === 'too-early') {
    const when = formatDeadline(access.startsAt, SCHEDULE_TIME_ZONE);
    // Sem contêiner: o botão fica na linha dos outros botões do cartão, e o
    // texto ocupa uma linha só dele (basis-full, num pai que quebra linha).
    return (
      <>
        <Button
          size="sm"
          disabled
          aria-describedby={when === '' ? undefined : hintId}
        >
          Enviar laudo
        </Button>
        {when !== '' && (
          <p
            id={hintId}
            className="basis-full text-right text-caption text-ink-muted"
          >
            {`O laudo pode ser enviado a partir de ${when}.`}
          </p>
        )}
      </>
    );
  }
  return null;
}
