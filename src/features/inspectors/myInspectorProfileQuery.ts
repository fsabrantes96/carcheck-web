import { queryOptions } from '@tanstack/react-query';
import { api, unwrap } from '../../api/client';
import { hasCode } from '../../api/errors';

/**
 * O próprio perfil de avaliador (GET /inspectors/me), ou null se ele não
 * existe. O null é um dado, e não um erro: assim uma busca nova não troca o
 * formulário de criação pelo carregamento e apaga o que foi digitado.
 *
 * A chave fica fora do prefixo ['inspectors'], o das listas públicas. A
 * resposta é no-store e traz o endereço: nada fica guardado (staleTime 0,
 * gcTime 0, refetchOnMount 'always'). networkMode 'always' faz falhar na hora
 * sem conexão (risco 16 do audit), refetchOnReconnect true repõe o padrão que o
 * 'always' desliga, e retry false deixa o erro aparecer.
 */
export function myInspectorProfileQuery() {
  return queryOptions({
    queryKey: ['inspector-profile'] as const,
    queryFn: async () => {
      try {
        return await unwrap(api.GET('/inspectors/me'));
      } catch (error) {
        if (hasCode(error, 'INSPECTOR_PROFILE_NOT_FOUND')) return null;
        throw error;
      }
    },
    staleTime: 0,
    gcTime: 0,
    refetchOnMount: 'always',
    networkMode: 'always',
    refetchOnReconnect: true,
    retry: false,
  });
}
