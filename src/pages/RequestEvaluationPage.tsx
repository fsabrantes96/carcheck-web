import { useQuery } from '@tanstack/react-query';
import { useParams } from 'react-router';
import { Button } from '../components/Button';
import { LoadingState } from '../components/LoadingState';
import { SiteHeader } from '../components/SiteHeader';
import { TextLink } from '../components/TextLink';
import { OrderForm } from '../features/inspectors/OrderForm';
import {
  isListingNotFound,
  listingDetailErrorMessage,
} from '../features/listings/listingDetailError';
import { listingQuery } from '../features/listings/listingQuery';
import { LISTINGS_PATH } from '../features/listings/listingsParams';

/**
 * Pedir avaliação de um anúncio (exige login). O anúncio vem da mesma
 * consulta do detalhe, com o cache dele. "Não encontrado" vale mesmo com o
 * anúncio em cache: ele pode ter sido vendido.
 */
export function RequestEvaluationPage() {
  const { id = '' } = useParams();
  const { data, error, isError, isPending, isFetching, refetch } = useQuery(
    listingQuery(id),
  );
  const notFound = isError && isListingNotFound(error);

  return (
    <>
      <SiteHeader />
      <main className="mx-auto flex max-w-312 flex-col gap-5 px-6 py-6">
        {notFound && (
          <div className="flex flex-col items-start gap-3">
            <h1 className="text-title-1 text-ink">Anúncio não encontrado</h1>
            <p className="text-body text-ink-muted">
              Este anúncio não existe ou não está mais disponível.
            </p>
            <TextLink to={LISTINGS_PATH}>Ver anúncios</TextLink>
          </div>
        )}

        {isError && !notFound && (
          <div className="flex flex-col items-start gap-3">
            <p role="alert" className="text-body text-danger">
              {listingDetailErrorMessage(error)}
            </p>
            <Button onClick={() => void refetch()} disabled={isFetching}>
              Tentar de novo
            </Button>
          </div>
        )}

        {isPending && <LoadingState />}

        {!notFound && data && <OrderForm key={data.id} listing={data} />}
      </main>
    </>
  );
}
