import { queryOptions } from '@tanstack/react-query';
import { api, unwrap } from '../../api/client';
import { LISTINGS_STATE, type City } from './cities';
import { PAGE_SIZE } from './listingsParams';
import { PUBLIC_QUERY_OPTIONS } from './publicQueryOptions';

/** Uma página da lista pública (GET /listings). */
export function listingsQuery(city: City, page: number) {
  const query = {
    city: city.name,
    state: LISTINGS_STATE,
    page,
    limit: PAGE_SIZE,
  };
  return queryOptions({
    queryKey: ['listings', query],
    queryFn: () => unwrap(api.GET('/listings', { params: { query } })),
    ...PUBLIC_QUERY_OPTIONS,
  });
}
