import { useQuery } from '@tanstack/react-query';
import { useEffect, useRef } from 'react';
import { useSearchParams } from 'react-router';
import { Button } from '../components/Button';
import { Chip } from '../components/Chip';
import { LoadingState } from '../components/LoadingState';
import { Pagination } from '../components/Pagination';
import { SiteHeader } from '../components/SiteHeader';
import { TextLink } from '../components/TextLink';
import { CITIES } from '../features/listings/cities';
import { ListingCard } from '../features/listings/ListingCard';
import { listingsErrorMessage } from '../features/listings/listingsErrorMessage';
import {
  listingsPath,
  MAX_PAGE,
  parseListingsParams,
} from '../features/listings/listingsParams';
import { listingsQuery } from '../features/listings/listingsQuery';

/**
 * Lista pública de anúncios de uma cidade, em páginas. A cidade e a página
 * ficam na URL.
 */
export function ListingsPage() {
  const [searchParams] = useSearchParams();
  const { city, page } = parseListingsParams(searchParams);
  const { data, error, isError, isPending, isFetching, refetch } = useQuery(
    listingsQuery(city, page),
  );

  // Ao mudar de página na mesma cidade, o foco vai para o título: sem isso o
  // foco ficaria no "Próxima" que acabou de sair da tela. Na primeira
  // montagem e ao trocar de cidade (o foco fica no chip) ele não se mexe.
  const titleRef = useRef<HTMLHeadingElement>(null);
  const previous = useRef({ slug: city.slug, page });
  useEffect(() => {
    const before = previous.current;
    previous.current = { slug: city.slug, page };
    if (before.slug === city.slug && before.page !== page) {
      titleRef.current?.focus();
    }
  }, [city.slug, page]);

  const totalPages = data
    ? Math.min(MAX_PAGE, Math.ceil(data.total / Math.max(data.limit, 1)))
    : 0;

  return (
    <>
      <SiteHeader />
      <main className="mx-auto flex max-w-312 flex-col gap-4 px-6 py-6">
        {/* Só no celular, como no Figma: a partir do breakpoint md some. */}
        <p className="text-body text-ink-muted md:hidden">
          Antes de comprar, peça a avaliação de um avaliador verificado.
        </p>
        <h1 ref={titleRef} tabIndex={-1} className="text-title-1 text-ink">
          Carros em {city.name}
        </h1>
        <nav aria-label="Cidade">
          <ul className="flex flex-wrap gap-2">
            {CITIES.map((option) => (
              <li key={option.slug}>
                <Chip
                  to={listingsPath(option)}
                  selected={option.slug === city.slug}
                >
                  {option.name}
                </Chip>
              </li>
            ))}
          </ul>
        </nav>

        {isError && (
          <div className="flex flex-col items-start gap-3">
            <p role="alert" className="text-body text-danger">
              {listingsErrorMessage(error)}
            </p>
            <Button onClick={() => void refetch()} disabled={isFetching}>
              Tentar de novo
            </Button>
          </div>
        )}

        {isPending && <LoadingState />}

        {data && data.total === 0 && (
          <p className="text-body text-ink-muted">
            Nenhum anúncio em {city.name} por enquanto.
          </p>
        )}

        {data && data.total > 0 && data.items.length === 0 && (
          <div className="flex flex-col items-start gap-3">
            <p className="text-body text-ink-muted">
              Esta página não existe mais.
            </p>
            <TextLink to={listingsPath(city)}>
              Voltar à primeira página
            </TextLink>
          </div>
        )}

        {data && data.items.length > 0 && (
          <>
            <p className="text-body text-ink-muted">
              {data.total === 1 ? '1 anúncio' : `${data.total} anúncios`}
            </p>
            <ul className="grid grid-cols-1 gap-4 md:grid-cols-2 md:gap-6 lg:grid-cols-3">
              {data.items.map((item) => (
                <li key={item.id}>
                  <ListingCard listing={item} />
                </li>
              ))}
            </ul>
            {totalPages > 1 && (
              <Pagination
                page={page}
                totalPages={totalPages}
                pathFor={(target) => listingsPath(city, target)}
              />
            )}
          </>
        )}
      </main>
    </>
  );
}
