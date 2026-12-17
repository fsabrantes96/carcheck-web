import { queryOptions } from '@tanstack/react-query';
import { api, unwrap } from '../../api/client';
import { PUBLIC_QUERY_OPTIONS } from './publicQueryOptions';

/**
 * Um anúncio (GET /listings/{id}). A chave começa por 'listing', no
 * singular, e não se mistura com a da lista ('listings').
 */
export function listingQuery(id: string) {
  return queryOptions({
    queryKey: ['listing', id],
    queryFn: () =>
      unwrap(api.GET('/listings/{id}', { params: { path: { id } } })),
    ...PUBLIC_QUERY_OPTIONS,
  });
}
