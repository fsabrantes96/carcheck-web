import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useRef, useState } from 'react';
import { useNavigate } from 'react-router';
import { api, unwrap } from '../api/client';
import { hasCode } from '../api/errors';
import type { components } from '../api/schema';
import { SiteHeader } from '../components/SiteHeader';
import { useCurrentUser } from '../features/auth/currentUser';
import { UnverifiedEmailNotice } from '../features/auth/UnverifiedEmailNotice';
import { createListingErrorMessage } from '../features/listings/createListingErrorMessage';
import {
  toCreateListingBody,
  type ListingFormValues,
} from '../features/listings/listingForm';
import { ListingFormLayout } from '../features/listings/ListingFormLayout';
import { ListingTrail } from '../features/listings/ListingTrail';
import {
  listingPhotosPath,
  MY_LISTINGS_PATH,
  PUBLISHED_STATE,
} from '../features/listings/myListingsPaths';
import { myListingsQuery } from '../features/listings/myListingsQuery';

type CreateListingDto = components['schemas']['CreateListingDto'];

const TITLE_ID = 'new-listing-title';

const EMPTY: ListingFormValues = {
  brand: '',
  model: '',
  title: '',
  year: '',
  mileage: '',
  transmission: '',
  fuel: '',
  price: '',
  city: '',
  description: '',
};

/** Formulário de anúncio novo (exige login). Sem rascunho. */
export function NewListingPage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  // O isPending só muda no próximo render: sem esta trava, dois submits
  // seguidos publicariam o anúncio duas vezes.
  const sending = useRef(false);
  const { data: currentUser } = useCurrentUser();
  // Fora da mutation, que é zerada quando o formulário é corrigido.
  const [refused, setRefused] = useState(false);

  const create = useMutation({
    retry: false,
    gcTime: 0,
    // No modo padrão, offline o envio ficaria pausado e sairia sozinho depois.
    networkMode: 'always',
    mutationFn: (body: CreateListingDto) =>
      unwrap(api.POST('/listings', { body })),
    // Aqui, e não no mutate: vale mesmo para quem saiu da tela.
    onSuccess: () => {
      setRefused(false);
      return queryClient.invalidateQueries({
        queryKey: myListingsQuery().queryKey,
      });
    },
    onError: (error) => {
      sending.current = false;
      setRefused(hasCode(error, 'EMAIL_NOT_VERIFIED'));
    },
  });

  function handleSubmit(values: ListingFormValues) {
    if (sending.current) return;
    sending.current = true;
    create.mutate(toCreateListingBody(values), {
      // Aqui, e não no useMutation: este só roda com a tela montada, então
      // quem saiu dela durante o envio não é levado para as fotos.
      onSuccess: (listing) => {
        void navigate(listingPhotosPath(listing.id), {
          replace: true,
          state: PUBLISHED_STATE,
        });
      },
    });
  }

  return (
    <>
      <SiteHeader />
      <main className="mx-auto flex max-w-312 flex-col gap-5 px-6 py-6">
        <ListingTrail current="Novo anúncio" />
        <h1 id={TITLE_ID} className="text-title-1 text-ink">
          Novo anúncio
        </h1>
        <UnverifiedEmailNotice user={currentUser} refused={refused}>
          Só dá para publicar depois da confirmação. Se você já confirmou, pode
          continuar.
        </UnverifiedEmailNotice>
        <ListingFormLayout
          labelledBy={TITLE_ID}
          initialValues={EMPTY}
          autoFillTitle
          submitting={create.isPending || create.isSuccess}
          submitLabel="Publicar anúncio"
          submittingLabel="Publicando…"
          errorMessage={
            create.isError ? createListingErrorMessage(create.error) : null
          }
          onSubmit={handleSubmit}
          // O erro do envio anterior não vale para o que foi corrigido.
          onInvalid={() => create.reset()}
          onCancel={() => void navigate(MY_LISTINGS_PATH)}
        />
      </main>
    </>
  );
}
