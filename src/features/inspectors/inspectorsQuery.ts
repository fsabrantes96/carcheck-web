import { queryOptions } from '@tanstack/react-query';
import { api, unwrap } from '../../api/client';
import type { InspectorSort } from '../../api/enums';
import type { components } from '../../api/schema';

type BrazilianState = components['schemas']['BrazilianState'];

/** O back aceita de 1 a 50 por página; a tela mostra só a primeira. */
export const INSPECTORS_LIMIT = 50;

const SORT: InspectorSort = 'PRICE_ASC';

/**
 * Avaliadores de uma cidade, do menor preço (GET /inspectors). As opções
 * estão por extenso: networkMode 'always' (offline falha na hora, risco 16 do
 * audit), refetchOnReconnect true (com 'always' o padrão é false) e retry
 * false (o erro aparece com "Tentar de novo").
 */
export function inspectorsQuery(city: string, state: BrazilianState) {
  return queryOptions({
    queryKey: ['inspectors', state, city],
    queryFn: () =>
      unwrap(
        api.GET('/inspectors', {
          params: {
            query: {
              city,
              state,
              sort: SORT,
              limit: INSPECTORS_LIMIT,
            },
          },
        }),
      ),
    networkMode: 'always',
    refetchOnReconnect: true,
    retry: false,
  });
}
