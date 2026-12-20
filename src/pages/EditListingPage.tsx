import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useRef } from 'react';
import { useNavigate, useParams } from 'react-router';
import { api, unwrap } from '../api/client';
import type { components } from '../api/schema';
import { Button } from '../components/Button';
import { LoadingState } from '../components/LoadingState';
import { SiteHeader } from '../components/SiteHeader';
import { TextLink } from '../components/TextLink';
import { appointmentsErrorMessage } from '../features/appointments/appointmentsErrorMessage';
import { CITIES } from '../features/listings/cities';
import { isListingNotFound } from '../features/listings/listingDetailError';
import {
  listingToFormValues,
  toUpdateListingBody,
  type ListingFormValues,
} from '../features/listings/listingForm';
import { ListingFormLayout } from '../features/listings/ListingFormLayout';
import { ListingTrail } from '../features/listings/ListingTrail';
import {
  MY_LISTINGS_PATH,
  UPDATED_STATE,
} from '../features/listings/myListingsPaths';
import {
  myListingQuery,
  myListingsQuery,
} from '../features/listings/myListingsQuery';
import {
  LISTING_NOT_FOUND_MESSAGE,
  updateListingErrorMessage,
} from '../features/listings/updateListingErrorMessage';

type MyListing = components['schemas']['MyListingResponseDto'];
type UpdateListingDto = components['schemas']['UpdateListingDto'];

const TITLE_ID = 'edit-listing-title';
const LOAD_ERROR = 'Não foi possível carregar o anúncio. Tente de novo.';

/**
 * O formulário preenchido com o anúncio que chegou. Os campos são lidos uma
 * vez, na montagem: uma busca nova não sobrescreve o que a pessoa digitou.
 */
function EditListingForm({ listing }: { listing: MyListing }) {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  // O isPending só muda no próximo render: sem esta trava, dois submits
  // seguidos salvariam duas vezes.
  const sending = useRef(false);

  const update = useMutation({
    retry: false,
    gcTime: 0,
    // No modo padrão, offline o envio ficaria pausado e sairia sozinho depois.
    networkMode: 'always',
    mutationFn: (body: UpdateListingDto) =>
      unwrap(
        api.PATCH('/listings/{id}', {
          params: { path: { id: listing.id } },
          body,
        }),
      ),
    // Aqui, e não no mutate: vale mesmo para quem saiu da tela. A chave da
    // lista é o prefixo da do anúncio, então as duas são invalidadas.
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: myListingsQuery().queryKey }),
    onError: () => {
      sending.current = false;
    },
  });

  function handleSubmit(values: ListingFormValues) {
    if (sending.current) return;
    sending.current = true;
    update.mutate(toUpdateListingBody(values, listing), {
      // Aqui, e não no useMutation: este só roda com a tela montada, então
      // quem saiu dela durante o envio não é levado para a lista.
      onSuccess: () => {
        void navigate(MY_LISTINGS_PATH, {
          replace: true,
          state: UPDATED_STATE,
        });
      },
    });
  }

  const fixedCity = CITIES.some((city) => city.name === listing.city);

  return (
    <ListingFormLayout
      labelledBy={TITLE_ID}
      initialValues={listingToFormValues(listing)}
      autoFillTitle={false}
      extraCity={fixedCity || listing.city === '' ? undefined : listing.city}
      submitting={update.isPending || update.isSuccess}
      submitLabel="Salvar alterações"
      submittingLabel="Salvando…"
      errorMessage={
        update.isError ? updateListingErrorMessage(update.error) : null
      }
      onSubmit={handleSubmit}
      // O erro do envio anterior não vale para o que foi corrigido.
      onInvalid={() => update.reset()}
      onCancel={() => void navigate(MY_LISTINGS_PATH)}
    />
  );
}

/** Edição de um anúncio do próprio usuário (exige login). */
export function EditListingPage() {
  const { id = '' } = useParams();
  const { data, error, isPending, isFetching, refetch } = useQuery(
    myListingQuery(id),
  );

  // Com o anúncio em mãos, o formulário fica: uma busca nova que falha não
  // apaga o que foi digitado.
  function content() {
    if (data) return <EditListingForm key={data.id} listing={data} />;
    if (isPending) return <LoadingState />;
    if (isListingNotFound(error)) {
      return (
        <div className="flex flex-col items-start gap-3">
          <p className="text-body text-ink-muted">
            {LISTING_NOT_FOUND_MESSAGE}
          </p>
          <TextLink to={MY_LISTINGS_PATH}>Voltar para Meus anúncios</TextLink>
        </div>
      );
    }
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
        <ListingTrail current="Editar anúncio" />
        <h1 id={TITLE_ID} className="text-title-1 text-ink">
          Editar anúncio
        </h1>
        {content()}
      </main>
    </>
  );
}
