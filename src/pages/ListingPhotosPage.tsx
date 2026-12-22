import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { useLocation, useParams } from 'react-router';
import type { components } from '../api/schema';
import { Button } from '../components/Button';
import { ButtonLink } from '../components/ButtonLink';
import { LoadingState } from '../components/LoadingState';
import { SiteHeader } from '../components/SiteHeader';
import { TextLink } from '../components/TextLink';
import { appointmentsErrorMessage } from '../features/appointments/appointmentsErrorMessage';
import { focusOnMount } from '../features/appointments/focusOnMount';
import { isUuid } from '../features/forms/uuid';
import { isListingNotFound } from '../features/listings/listingDetailError';
import { ListingPhotoCard } from '../features/listings/ListingPhotoCard';
import { ListingPhotoPicker } from '../features/listings/ListingPhotoPicker';
import { ListingTrail } from '../features/listings/ListingTrail';
import {
  isPublishedState,
  MY_LISTINGS_PATH,
} from '../features/listings/myListingsPaths';
import { myListingQuery } from '../features/listings/myListingsQuery';
import { MAX_PHOTOS } from '../features/listings/photoFiles';
import { LISTING_NOT_FOUND_MESSAGE } from '../features/listings/updateListingErrorMessage';
import { useListingPhotos } from '../features/listings/useListingPhotos';

type MyListing = components['schemas']['MyListingResponseDto'];

const LOAD_ERROR = 'Não foi possível carregar o anúncio. Tente de novo.';
const FOCUS =
  'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary';
const SUCCESS_CLASS = `rounded-xl bg-verified-soft p-4 text-body text-ink ${FOCUS}`;

const addedMessage = (added: number) =>
  added === 1 ? '1 foto adicionada.' : `${added} fotos adicionadas.`;

/** `fromAction`: a tela estava aberta, então o aviso leva o foco. */
function ListingNotFound({ fromAction = false }: { fromAction?: boolean }) {
  return (
    <div className="flex flex-col items-start gap-3">
      <p
        role={fromAction ? 'alert' : undefined}
        tabIndex={fromAction ? -1 : undefined}
        ref={fromAction ? focusOnMount : undefined}
        className={`text-body text-ink-muted ${FOCUS}`}
      >
        {LISTING_NOT_FOUND_MESSAGE}
      </p>
      <TextLink to={MY_LISTINGS_PATH}>Voltar para Meus anúncios</TextLink>
    </div>
  );
}

function ListingPhotos({
  listing,
  onAction,
}: {
  listing: MyListing;
  onAction: () => void;
}) {
  const photos = useListingPhotos(listing, onAction);
  const { sending, notice } = photos;
  const total = listing.photos.length;
  const full = total >= MAX_PHOTOS;

  if (photos.gone) return <ListingNotFound fromAction />;

  // O que a região de status diz. Os avisos que recebem foco ficam fora dela,
  // para não serem lidos duas vezes.
  let live = { text: '', className: '' };
  if (sending?.type === 'upload') {
    live = {
      text: `Enviando ${sending.current} de ${sending.total}…`,
      className: 'mt-4 text-body-strong text-ink',
    };
  } else if (sending) {
    // Só para o leitor de tela: o botão já mostra.
    live = {
      text: sending.type === 'cover' ? 'Trocando a capa…' : 'Apagando a foto…',
      className: 'sr-only',
    };
  } else if (
    notice?.type === 'upload' &&
    notice.added > 0 &&
    notice.failures.length > 0
  ) {
    live = {
      text: addedMessage(notice.added),
      className: `mt-4 ${SUCCESS_CLASS}`,
    };
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-1">
        <p className="text-title-3 text-ink [overflow-wrap:anywhere]">
          {listing.title}
        </p>
        <p className="text-body-strong text-ink">
          {`${total} de ${MAX_PHOTOS} fotos`}
        </p>
        <p className="text-caption text-ink-muted">
          Até 10 fotos em JPEG, PNG ou WebP, de até 10 MB cada. A primeira é a
          capa.
        </p>
        <p className="text-caption text-ink-muted">
          Mostre frente, traseira, laterais, painel, bancos, motor e os
          defeitos. Se quiser, cubra a placa antes de fotografar.
        </p>
      </div>

      {/* Sem gap aqui: a região fica sempre montada, e vazia não pode ocupar
          espaço. */}
      <div className="flex flex-col">
        <ListingPhotoPicker
          disabled={photos.busy || full}
          onPick={(files) => void photos.upload(files)}
        />
        {full && (
          <p className="mt-4 text-caption text-ink-muted">
            Você já tem o máximo de 10 fotos.
          </p>
        )}
        {/* Já montada antes da operação, para o leitor anunciar o que entra. */}
        <p role="status" className={live.className}>
          {live.text}
        </p>
        {sending?.type === 'upload' && (
          <p className="mt-1 text-caption text-ink-muted">
            Fique nesta tela até terminar.
          </p>
        )}
      </div>

      {notice?.type === 'success' && (
        <p
          role="status"
          tabIndex={-1}
          ref={focusOnMount}
          className={SUCCESS_CLASS}
        >
          {notice.message}
        </p>
      )}
      {notice?.type === 'error' && (
        <p
          role="alert"
          tabIndex={-1}
          ref={focusOnMount}
          className={`text-body text-danger ${FOCUS}`}
        >
          {notice.message}
        </p>
      )}
      {/* Com falhas, o foco é do alerta, e a contagem vai na região. */}
      {notice?.type === 'upload' &&
        notice.added > 0 &&
        notice.failures.length === 0 && (
          <p
            role="status"
            tabIndex={-1}
            ref={focusOnMount}
            className={SUCCESS_CLASS}
          >
            {addedMessage(notice.added)}
          </p>
        )}
      {notice?.type === 'upload' && notice.failures.length > 0 && (
        <div
          key={notice.round}
          role="alert"
          tabIndex={-1}
          ref={focusOnMount}
          className={`text-body text-danger ${FOCUS}`}
        >
          <ul className="flex flex-col gap-1">
            {notice.failures.map((failure) => (
              <li key={failure.index} className="[overflow-wrap:anywhere]">
                {`${failure.name}: ${failure.reason}`}
              </li>
            ))}
          </ul>
        </div>
      )}

      {total === 0 ? (
        <p className="text-body text-ink-muted">
          Este anúncio ainda não tem fotos.
        </p>
      ) : (
        <ul className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-4">
          {listing.photos.map((photo, index) => (
            <li key={photo.id} className="min-w-0">
              <ListingPhotoCard
                photo={photo}
                position={index + 1}
                alt={`Foto ${index + 1} de ${total} de ${listing.title}`}
                confirming={photos.confirming === photo.id}
                kept={photos.kept === photo.id}
                sending={
                  sending !== null &&
                  sending.type !== 'upload' &&
                  sending.photoId === photo.id
                    ? sending.type
                    : null
                }
                busy={photos.busy}
                onCover={() => void photos.makeCover(photo.id)}
                onAsk={() => photos.ask(photo.id)}
                onKeep={photos.keep}
                onRemove={() => void photos.remove(photo.id)}
              />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

/** As fotos de um anúncio do próprio usuário (exige login). */
export function ListingPhotosPage() {
  const { id = '' } = useParams();
  const location = useLocation();
  const validId = isUuid(id);
  const { data, error, isPending, isFetching, refetch } = useQuery({
    ...myListingQuery(id),
    enabled: validId,
  });
  // O aviso de quem acabou de publicar some na primeira ação. Fica aqui, e não
  // junto das fotos, para aparecer mesmo se a busca do anúncio falhar.
  const [touched, setTouched] = useState(false);
  const published = !touched && isPublishedState(location.state);

  // Com o anúncio em mãos, a tela fica: uma busca nova que falha não a tira.
  function content() {
    if (!validId) return <ListingNotFound />;
    if (data) {
      return (
        <ListingPhotos
          key={data.id}
          listing={data}
          onAction={() => setTouched(true)}
        />
      );
    }
    if (isPending) return <LoadingState />;
    if (isListingNotFound(error)) return <ListingNotFound />;
    return (
      <div className="flex flex-col items-start gap-3">
        <p role="alert" className="text-body text-danger">
          {appointmentsErrorMessage(error, LOAD_ERROR)}
        </p>
        <Button onClick={() => void refetch()} disabled={isFetching}>
          Tentar de novo
        </Button>
      </div>
    );
  }

  return (
    <>
      <SiteHeader />
      <main className="mx-auto flex max-w-312 flex-col gap-5 px-6 py-6">
        <ListingTrail current="Fotos do anúncio" />
        <h1 className="text-title-1 text-ink">Fotos do anúncio</h1>
        {published && (
          <p
            role="status"
            tabIndex={-1}
            ref={focusOnMount}
            className={SUCCESS_CLASS}
          >
            Anúncio publicado. Agora adicione as fotos.
          </p>
        )}
        {content()}
        <div>
          <ButtonLink to={MY_LISTINGS_PATH} variant="secondary" size="sm">
            Ir para Meus anúncios
          </ButtonLink>
        </div>
      </main>
    </>
  );
}
