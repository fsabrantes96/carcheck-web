import { useId } from 'react';
import type { components } from '../../api/schema';
import { Button } from '../../components/Button';
import { ButtonLink } from '../../components/ButtonLink';
import { PhotoImage } from '../../components/PhotoImage';
import { focusOnMount } from '../appointments/focusOnMount';
import { SCHEDULE_TIME_ZONE } from '../appointments/scheduleTimeZone';
import { formatPrice, listingDetails } from './format';
import { listingButtons, type ListingAction } from './listingActions';
import { listingPath } from './listingsParams';
import { listingStatusLabel } from './listingStatusLabels';
import { editListingPath, listingPhotosPath } from './myListingsPaths';
import type { ListingConfirmation } from './useListingActions';

type MyListing = components['schemas']['MyListingResponseDto'];

/** O que o cartão mostra das ações de status deste anúncio. */
export interface ListingCardActions {
  confirming: ListingConfirmation | null;
  /** O envio em andamento deste anúncio. */
  sending: ListingAction | null;
  /** Há um envio em andamento, deste anúncio ou de outro. */
  busy: boolean;
  /** A confirmação desta ação acabou de ser desfeita neste cartão. */
  kept: ListingConfirmation | null;
  errorMessage: string | null;
  onAsk: (action: ListingConfirmation) => void;
  onKeep: () => void;
  /** Envia a ação: "Reativar" direto, ou o "Sim, …" da confirmação. */
  onRun: (action: ListingAction) => void;
}

const DATE = new Intl.DateTimeFormat('pt-BR', {
  day: '2-digit',
  month: '2-digit',
  year: 'numeric',
  timeZone: SCHEDULE_TIME_ZONE,
});

/** O aviso fixo das três confirmações. */
const WARNING =
  'Os pedidos de avaliação em aberto deste anúncio, se houver, serão cancelados.';

const CONFIRMATIONS: Record<
  ListingConfirmation,
  { question: string; no: string; yes: string; sending: string }
> = {
  pause: {
    question:
      'Quer mesmo pausar este anúncio? Ele sai da busca até você reativar.',
    no: 'Não, manter',
    yes: 'Sim, pausar',
    sending: 'Pausando…',
  },
  markSold: {
    question:
      'Quer mesmo marcar este anúncio como vendido? Ele sai da busca e não volta a ficar ativo.',
    no: 'Não, voltar',
    yes: 'Sim, marcar como vendido',
    sending: 'Marcando…',
  },
  archive: {
    question:
      'Quer mesmo excluir este anúncio? Ele sai da sua lista e da busca. Não dá para desfazer.',
    no: 'Não, manter',
    yes: 'Sim, excluir',
    sending: 'Excluindo…',
  },
};

const LABELS: Record<ListingConfirmation, string> = {
  pause: 'Pausar',
  markSold: 'Marcar como vendido',
  archive: 'Excluir',
};

/** Um anúncio do próprio usuário. Só o ativo tem página pública. */
export function MyListingCard({
  listing,
  actions,
}: {
  listing: MyListing;
  actions: ListingCardActions;
}) {
  const active = listing.status === 'ACTIVE';
  const tone = active
    ? 'bg-verified-soft text-verified-dark'
    : 'bg-subtle text-ink-muted';
  const buttons = listingButtons(listing.status);
  // Durante o envio a confirmação fica, mesmo que a lista nova já tenha vindo.
  const confirming =
    actions.confirming !== null &&
    (buttons.includes(actions.confirming) ||
      actions.sending === actions.confirming)
      ? actions.confirming
      : null;
  const confirmation = confirming === null ? null : CONFIRMATIONS[confirming];
  // Descrevem os botões (a pergunta e o aviso, nessa ordem): o foco vai
  // direto para um deles.
  const questionId = useId();
  const warningId = useId();
  const describedBy = `${questionId} ${warningId}`;

  return (
    <article className="flex h-full flex-col overflow-hidden rounded-2xl border border-line bg-card">
      {/* alt vazio: o título está ao lado. */}
      <PhotoImage src={listing.photos[0]?.cardUrl} alt="" className="h-45" />
      <div className="flex flex-col items-start gap-1.5 p-4">
        <span
          className={`rounded-full px-2.5 py-1 text-caption-strong ${tone}`}
        >
          {listingStatusLabel(listing.status)}
        </span>
        <h2 className="text-title-3 text-ink [overflow-wrap:anywhere]">
          {listing.title}
        </h2>
        <p className="text-price text-ink">{formatPrice(listing.priceCents)}</p>
        <p className="text-caption text-ink-muted [overflow-wrap:anywhere]">
          {listingDetails(listing)}
        </p>
        <p className="text-caption text-ink-muted">
          {`Publicado em ${DATE.format(new Date(listing.createdAt))}`}
        </p>
        {confirming === null && buttons.length > 0 && (
          <div className="flex flex-wrap gap-2">
            {buttons.map((name) => {
              switch (name) {
                case 'view':
                  return (
                    <ButtonLink
                      key={name}
                      to={listingPath(listing.id)}
                      variant="secondary"
                      size="sm"
                    >
                      Ver anúncio
                    </ButtonLink>
                  );
                case 'edit':
                  return (
                    <ButtonLink
                      key={name}
                      to={editListingPath(listing.id)}
                      variant="secondary"
                      size="sm"
                    >
                      Editar
                    </ButtonLink>
                  );
                case 'photos':
                  return (
                    <ButtonLink
                      key={name}
                      to={listingPhotosPath(listing.id)}
                      variant="secondary"
                      size="sm"
                    >
                      Fotos
                    </ButtonLink>
                  );
                case 'activate':
                  return (
                    <Button
                      key={name}
                      variant="secondary"
                      size="sm"
                      disabled={actions.busy}
                      onClick={() => actions.onRun('activate')}
                    >
                      {actions.sending === 'activate'
                        ? 'Reativando…'
                        : 'Reativar'}
                    </Button>
                  );
                case 'pause':
                case 'markSold':
                case 'archive':
                  return (
                    <Button
                      key={name}
                      variant="secondary"
                      size="sm"
                      autoFocus={actions.kept === name}
                      disabled={actions.busy}
                      onClick={() => actions.onAsk(name)}
                    >
                      {LABELS[name]}
                    </Button>
                  );
              }
            })}
          </div>
        )}
        {confirming !== null && confirmation !== null && (
          <div className="flex flex-col gap-3 border-t border-line pt-3">
            <p id={questionId} className="text-body text-ink">
              {confirmation.question}
            </p>
            <p id={warningId} className="text-caption text-ink-muted">
              {WARNING}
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
                {confirmation.no}
              </Button>
              <Button
                size="sm"
                aria-describedby={describedBy}
                disabled={actions.busy}
                onClick={() => actions.onRun(confirming)}
              >
                {actions.sending === confirming
                  ? confirmation.sending
                  : confirmation.yes}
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
