import type { AdminInspectorStatus } from '../../api/enums';
import { parsePage } from '../listings/listingsParams';

/** A tela em que o administrador verifica avaliadores (exige a role ADMIN). */
export const ADMIN_INSPECTORS_PATH = '/admin/avaliadores';

const VERIFIED_PARAM = 'verificados';

/**
 * Aba e página da URL. Sem `status` ou com valor desconhecido, a dos que
 * aguardam; a `pagina` segue a regra da lista de anúncios.
 */
export function parseAdminInspectorsParams(searchParams: URLSearchParams): {
  status: AdminInspectorStatus;
  page: number;
} {
  return {
    status:
      searchParams.get('status') === VERIFIED_PARAM ? 'VERIFIED' : 'PENDING',
    page: parsePage(searchParams),
  };
}

/** Caminho de uma aba; a dos que aguardam e a página 1 não levam parâmetro. */
export function adminInspectorsPath(
  status: AdminInspectorStatus,
  page = 1,
): string {
  const params = new URLSearchParams();
  if (status === 'VERIFIED') params.set('status', VERIFIED_PARAM);
  if (page > 1) params.set('pagina', String(page));
  const query = params.toString();
  return query === ''
    ? ADMIN_INSPECTORS_PATH
    : `${ADMIN_INSPECTORS_PATH}?${query}`;
}
