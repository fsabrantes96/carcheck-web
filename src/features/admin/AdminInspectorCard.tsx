import { knownOr, SPECIALTIES, UNKNOWN } from '../../api/enums';
import type { components } from '../../api/schema';
import { SCHEDULE_TIME_ZONE } from '../appointments/scheduleTimeZone';
import { SPECIALTY_LABELS } from '../inspectors/specialtyLabels';
import { formatPrice } from '../listings/format';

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

/** Um perfil de avaliador, como o administrador o vê. */
export function AdminInspectorCard({
  inspector,
}: {
  inspector: AdminInspector;
}) {
  const specialties = inspector.specialties.flatMap((value) => {
    const known = knownOr(value, SPECIALTIES);
    return known === UNKNOWN ? [] : [SPECIALTY_LABELS[known]];
  });
  const changed = verificationLine(inspector);
  const upcoming = inspector.upcomingAppointments;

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
      </div>
    </article>
  );
}
