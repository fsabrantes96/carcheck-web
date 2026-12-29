import {
  queryOptions,
  type QueryClient,
  type QueryKey,
} from '@tanstack/react-query';
import { api, unwrap } from '../../api/client';

// Dado privado e no-store: nada fica guardado (staleTime 0, gcTime 0,
// refetchOnMount 'always'). networkMode 'always' faz falhar na hora sem
// conexão, refetchOnReconnect true repõe o padrão que o 'always' desliga, e
// retry false deixa o erro aparecer.
const PRIVATE_DATA_OPTIONS = {
  staleTime: 0,
  gcTime: 0,
  refetchOnMount: 'always',
  networkMode: 'always',
  refetchOnReconnect: true,
  retry: false,
} as const;

/** O CPF (mascarado) e a data de nascimento salvos. */
export const personalDataQuery = queryOptions({
  queryKey: ['account', 'personal-data'] as const,
  queryFn: () => unwrap(api.GET('/auth/personal-data')),
  ...PRIVATE_DATA_OPTIONS,
});

/** O celular confirmado (mascarado). */
export const phoneQuery = queryOptions({
  queryKey: ['account', 'phone'] as const,
  queryFn: () => unwrap(api.GET('/auth/phone')),
  ...PRIVATE_DATA_OPTIONS,
});

/**
 * Põe na consulta a resposta de um envio. Cancela antes a busca em andamento,
 * que traria o valor antigo, e não recria um dado que já saiu do cache.
 */
export async function writeAccountData<Data>(
  queryClient: QueryClient,
  queryKey: QueryKey,
  data: Data,
): Promise<void> {
  await queryClient.cancelQueries({ queryKey, exact: true });
  queryClient.setQueryData<Data>(queryKey, (current) =>
    current === undefined ? current : data,
  );
}
