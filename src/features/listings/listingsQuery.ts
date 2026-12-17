import { queryOptions } from '@tanstack/react-query';
import { api, unwrap } from '../../api/client';
import { LISTINGS_STATE, type City } from './cities';
import { PAGE_SIZE } from './listingsParams';

/**
 * Uma página da lista pública (GET /listings). Três opções só desta query:
 * - networkMode 'always': offline, o fetch sai e falha na hora, em vez de
 *   ficar pausado em "Carregando…" (risco 16 do audit);
 * - refetchOnReconnect true: com 'always' o padrão é false, e a
 *   lista tem que carregar sozinha quando a rede volta;
 * - retry false: o erro aparece na hora, com "Tentar de novo" na tela.
 */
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
    networkMode: 'always',
    refetchOnReconnect: true,
    retry: false,
  });
}
