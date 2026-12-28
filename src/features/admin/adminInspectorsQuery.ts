import { queryOptions } from '@tanstack/react-query';
import { api, unwrap } from '../../api/client';
import type { AdminInspectorStatus } from '../../api/enums';

/** Perfis por página. */
export const ADMIN_PAGE_SIZE = 20;

/**
 * Perfis de avaliador para o administrador (GET /admin/inspectors). Traz
 * e-mail e endereço: nada fica guardado (staleTime 0, gcTime 0, refetchOnMount
 * 'always'). networkMode 'always' faz falhar na hora sem conexão (risco 16 do
 * audit), refetchOnReconnect true repõe o padrão que o 'always' desliga, e
 * retry false deixa o erro aparecer.
 */
export function adminInspectorsQuery(
  status: AdminInspectorStatus,
  page: number,
) {
  return queryOptions({
    queryKey: ['admin', 'inspectors', status, page] as const,
    queryFn: () =>
      unwrap(
        api.GET('/admin/inspectors', {
          params: { query: { status, page, limit: ADMIN_PAGE_SIZE } },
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
