import { ButtonLink } from '../../components/ButtonLink';
import { reportPath } from './reportPaths';

/** O link "Ver laudo" para a tela de leitura do laudo de um agendamento. */
export function ViewReportLink({ id }: { id: string }) {
  return (
    <ButtonLink to={reportPath(id)} size="sm" variant="secondary">
      Ver laudo
    </ButtonLink>
  );
}
