import { useId } from 'react';
import { knownOr, SPECIALTIES, UNKNOWN } from '../../api/enums';
import type { components } from '../../api/schema';
import { Button } from '../../components/Button';
import { focusOnMount } from '../appointments/focusOnMount';
import { SCHEDULE_TIME_ZONE } from '../appointments/scheduleTimeZone';
import { SPECIALTY_LABELS } from '../inspectors/specialtyLabels';
import { formatPrice } from '../listings/format';
import type { AdminAction } from './adminActionMessage';

export type AdminInspector = components['schemas']['AdminInspectorResponseDto'];

const DATE = new Intl.DateTimeFormat('pt-BR', {
  day: '2-digit',
  month: '2-digit',
  year: 'numeric',
  timeZone: SCHEDULE_TIME_ZONE,
});

function formatDate(iso: string): string {
  return DATE.format(new Date(iso));
}

function addressLine(address: NonNullable<AdminInspector['address']>): string {
  const { street, number, complement, neighborhood, zipCode } = address;
  const cep = zipCode.replace(/^(\d{5})(\d{3})$/, '$1-$2');
  return [street, number, complement, neighborhood, `CEP ${cep}`]
    .filter(Boolean)
    .join(', ');
}

function verificationLine(inspector: AdminInspector): string | null {
  const { lastChange, verified } = inspector;
  if (!lastChange) {
    return verified ? 'Verificado sem registro de quem fez.' : null;
  }
  const what = lastChange.verified
    ? 'Verificado por'
    : 'Verificação tirada por';
  return `${what} ${lastChange.adminName} em ${formatDate(lastChange.at)}`;
}

/** O que o cartão mostra das ações deste perfil. */
export interface AdminCardActions {
  confirming: boolean;
  /** O envio em andamento é deste perfil. */
  sending: boolean;
  /** Há um envio em andamento, deste perfil ou de outro. */
  busy: boolean;
  /** A confirmação acabou de ser desfeita neste cartão. */
  kept: boolean;
  errorMessage: string | null;
  onAsk: (action: AdminAction) => void;
  onKeep: () => void;
  onRun: (action: AdminAction) => void;
}

function upcomingWarning(count: number): string {
  if (count === 0) return 'Ele não tem avaliação confirmada.';
  const marked =
    count === 1
      ? 'A avaliação confirmada continua marcada.'
      : `As ${count} avaliações confirmadas continuam marcadas.`;
  return `${marked} Combine com as pessoas o que fazer.`;
}

/** Os textos de cada ação e da confirmação dela. */
function actionTexts(action: AdminAction, upcoming: number) {
  switch (action) {
    case 'verify':
      return {
        label: 'Verificar',
        question:
          'Quer mesmo verificar este avaliador? Ele recebe um aviso por e-mail e, com o perfil completo, aparece na busca.',
        warning:
          'Antes, confira fora do site quem é a pessoa e a experiência dela.',
        no: 'Não, voltar',
        yes: 'Sim, verificar',
        sending: 'Verificando…',
      };
    case 'unverify':
      return {
        label: 'Tirar verificação',
        question:
          'Quer mesmo tirar a verificação? O avaliador sai da busca e não consegue aceitar pedidos.',
        warning: upcomingWarning(upcoming),
        no: 'Não, manter',
        yes: 'Sim, tirar',
        sending: 'Tirando…',
      };
  }
}

/** Um perfil de avaliador, como o administrador o vê. */
export function AdminInspectorCard({
  inspector,
  actions,
}: {
  inspector: AdminInspector;
  actions: AdminCardActions;
}) {
  const specialties = inspector.specialties.flatMap((value) => {
    const known = knownOr(value, SPECIALTIES);
    return known === UNKNOWN ? [] : [SPECIALTY_LABELS[known]];
  });
  const changed = verificationLine(inspector);
  const upcoming = inspector.upcomingAppointments;
  const action: AdminAction = inspector.verified ? 'unverify' : 'verify';
  const texts = actionTexts(action, upcoming);
  // Descrevem os botões (a pergunta e o aviso, nessa ordem): o foco vai
  // direto para um deles.
  const questionId = useId();
  const warningId = useId();
  const describedBy = `${questionId} ${warningId}`;

  return (
    <article className="flex h-full flex-col rounded-2xl border border-line bg-card p-5">
      <div className="flex min-w-0 flex-col items-start gap-1.5 [overflow-wrap:anywhere]">
        <h2 className="text-title-3 text-ink [overflow-wrap:anywhere]">
          {inspector.name}
        </h2>
        <span
          className={`rounded-full px-2.5 py-0.5 text-caption-strong ${
            inspector.verified
              ? 'bg-verified-soft text-verified-dark'
              : 'bg-warning-soft text-warning'
          }`}
        >
          {inspector.verified
            ? 'Avaliador verificado'
            : 'Aguardando verificação'}
        </span>
        <a
          // Codificado para o e-mail não acrescentar campos ao mailto.
          href={`mailto:${encodeURIComponent(inspector.email).replace('%40', '@')}`}
          className="text-body-strong text-primary underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
        >
          {inspector.email}
        </a>
        {inspector.emailVerified === false && (
          <p className="text-caption text-warning">E-mail não confirmado</p>
        )}
        <p className="text-body text-ink">
          {`Cidade: ${inspector.city} - ${inspector.state}`}
        </p>
        <p className="text-body text-ink-muted">
          {inspector.address
            ? addressLine(inspector.address)
            : 'Sem endereço cadastrado: não aparece na busca.'}
        </p>
        <p className="text-price text-ink">
          {formatPrice(inspector.basePriceCents)}
        </p>
        {specialties.length > 0 && (
          <p className="text-caption text-ink-muted">
            {specialties.join(', ')}
          </p>
        )}
        <p className="text-body whitespace-pre-line text-ink">
          {inspector.bio}
        </p>
        <p className="text-caption text-ink-muted">
          {`Perfil criado em ${formatDate(inspector.createdAt)}`}
        </p>
        {changed !== null && (
          <p className="text-caption text-ink-muted">{changed}</p>
        )}
        {upcoming > 0 && (
          <p className="text-caption-strong text-ink">
            {upcoming === 1
              ? '1 avaliação confirmada'
              : `${upcoming} avaliações confirmadas`}
          </p>
        )}
        {!actions.confirming && (
          <Button
            variant="secondary"
            size="sm"
            autoFocus={actions.kept}
            disabled={actions.busy}
            onClick={() => actions.onAsk(action)}
          >
            {texts.label}
          </Button>
        )}
        {actions.confirming && (
          <div className="flex w-full flex-col gap-3 border-t border-line pt-3">
            <p id={questionId} className="text-body text-ink">
              {texts.question}
            </p>
            <p id={warningId} className="text-caption text-ink-muted">
              {texts.warning}
            </p>
            <div className="flex flex-wrap gap-2">
              <Button
                variant="secondary"
                size="sm"
                autoFocus
                aria-describedby={describedBy}
                disabled={actions.busy}
                onClick={actions.onKeep}
              >
                {texts.no}
              </Button>
              <Button
                size="sm"
                aria-describedby={describedBy}
                disabled={actions.busy}
                onClick={() => actions.onRun(action)}
              >
                {actions.sending ? texts.sending : texts.yes}
              </Button>
            </div>
          </div>
        )}
        {actions.errorMessage !== null && (
          <p
            role="alert"
            tabIndex={-1}
            ref={focusOnMount}
            className="text-body text-danger focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
          >
            {actions.errorMessage}
          </p>
        )}
      </div>
    </article>
  );
}
