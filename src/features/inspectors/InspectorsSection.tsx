import type { UseQueryResult } from '@tanstack/react-query';
import type { components } from '../../api/schema';
import { Button } from '../../components/Button';
import { ChipButton } from '../../components/ChipButton';
import { LoadingState } from '../../components/LoadingState';
import { listingsErrorMessage } from '../listings/listingsErrorMessage';
import { InspectorCard } from './InspectorCard';
import { inspectorsCountText } from './inspectorsText';

type InspectorsPage = components['schemas']['PaginatedInspectorsResponseDto'];

const LOAD_ERROR = 'Não foi possível carregar os avaliadores. Tente de novo.';

/** Passo 1: a cidade e a lista de avaliadores, do menor preço. */
export function InspectorsSection({
  city,
  cities,
  onCity,
  query,
  selectedId,
  onSelect,
}: {
  city: string;
  cities: readonly string[];
  onCity: (city: string) => void;
  query: UseQueryResult<InspectorsPage>;
  selectedId: string | null;
  onSelect: (id: string) => void;
}) {
  const { data } = query;
  return (
    <section aria-labelledby="inspectors-title" className="flex flex-col gap-3">
      <h2 id="inspectors-title" className="text-title-2 text-ink">
        <span aria-hidden="true">1. </span>Escolha o avaliador
      </h2>
      <p className="text-caption text-ink-muted">Do menor para o maior preço</p>
      <div role="group" aria-label="Cidade" className="flex flex-wrap gap-2">
        {cities.map((name) => (
          <ChipButton
            key={name}
            selected={name === city}
            onClick={() => onCity(name)}
          >
            {name}
          </ChipButton>
        ))}
      </div>

      {query.isPending && <LoadingState />}

      {query.isError && (
        <div className="flex flex-col items-start gap-3">
          <p role="alert" className="text-body text-danger">
            {listingsErrorMessage(query.error, LOAD_ERROR)}
          </p>
          <Button
            onClick={() => void query.refetch()}
            disabled={query.isFetching}
          >
            Tentar de novo
          </Button>
        </div>
      )}

      {data && data.items.length === 0 && (
        <p className="text-body text-ink-muted">
          {`Ainda não há avaliadores verificados em ${city}. Tente outra cidade.`}
        </p>
      )}

      {data && data.items.length > 0 && (
        <>
          <p className="hidden text-body text-ink-muted md:block">
            {inspectorsCountText({
              total: data.total,
              shown: data.items.length,
              city,
            })}
          </p>
          <div
            role="group"
            aria-label="Avaliadores"
            className="flex flex-col gap-3"
          >
            {data.items.map((inspector) => (
              <InspectorCard
                key={inspector.id}
                inspector={inspector}
                selected={inspector.id === selectedId}
                onSelect={() => onSelect(inspector.id)}
              />
            ))}
          </div>
        </>
      )}
    </section>
  );
}
