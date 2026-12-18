import { queryOptions } from '@tanstack/react-query';
import { api, unwrap } from '../../api/client';

/** Dias consultados; o back aceita de 1 a 14. */
export const SLOTS_DAYS = 14;

/** Chave da consulta de horários de um avaliador. */
export function slotsKey(inspectorId: string) {
  return ['inspector-slots', inspectorId] as const;
}

/**
 * Horários livres de um avaliador (GET /inspectors/{id}/available-slots).
 * A resposta é no-store, então a consulta nunca fica velha: staleTime 0 e
 * gcTime 0 (voltar a um avaliador já visto busca de novo, sem mostrar a grade
 * antiga) e refetchOnMount 'always'. As outras opções estão por extenso:
 * networkMode 'always' (offline falha na hora, risco 16 do audit),
 * refetchOnReconnect true (com 'always' o padrão é false) e retry false (o
 * erro aparece na seção).
 */
export function slotsQuery(inspectorId: string) {
  return queryOptions({
    queryKey: slotsKey(inspectorId),
    queryFn: () =>
      unwrap(
        api.GET('/inspectors/{id}/available-slots', {
          params: { path: { id: inspectorId }, query: { days: SLOTS_DAYS } },
        }),
      ),
    staleTime: 0,
    gcTime: 0,
    refetchOnMount: 'always',
    networkMode: 'always',
    refetchOnReconnect: true,
    retry: false,
  });
}
