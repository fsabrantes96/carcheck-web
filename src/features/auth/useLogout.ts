import {
  useMutation,
  useQueryClient,
  type QueryClient,
} from '@tanstack/react-query';
import { useRef } from 'react';
import { useNavigate } from 'react-router';
import { api, unwrap } from '../../api/client';
import { sessionMarker } from '../../api/sessionMarker';
import { LOGIN_PATH } from './safeRedirect';

const TIMEOUT_MS = 10_000;

export const LOGOUT_FAILED_MESSAGE =
  'Não foi possível sair. Verifique sua conexão e tente de novo.';

function postLogout() {
  return unwrap(
    api.POST('/auth/logout', { signal: AbortSignal.timeout(TIMEOUT_MS) }),
  );
}

/**
 * Encerra o login deste navegador depois da troca de senha, para o de outra
 * conta não continuar aberto. Ao contrário do "Sair", apaga a marca e limpa o
 * cache mesmo se o POST falhar; nesse caso o cookie pode continuar no
 * navegador. Uma marca gravada por outro login durante o POST fica.
 */
export async function endSessionInThisBrowser(
  queryClient: QueryClient,
): Promise<void> {
  const marker = sessionMarker.get();
  try {
    await postLogout();
  } catch {
    // Segue: a marca e o cache saem de qualquer forma.
  } finally {
    if (sessionMarker.get() === marker) sessionMarker.clear();
    queryClient.clear();
  }
}

/**
 * Sair: o back apaga o cookie de sessão (sem revogar o JWT). Só com o 204 o
 * front se desfaz da sessão: numa falha o cookie pode continuar valendo, e a
 * pessoa continua logada. `destination` é o caminho depois de sair.
 */
export function useLogout(destination: string = LOGIN_PATH) {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  // O isPending só muda no próximo render: sem esta trava, dois cliques
  // seguidos fariam dois POST.
  const sending = useRef(false);

  const logout = useMutation({
    retry: false,
    gcTime: 0,
    // No modo padrão, offline a mutation ficaria pausada e sairia sozinha
    // quando a rede voltasse.
    networkMode: 'always',
    mutationFn: postLogout,
    // Aqui, e não no mutate: roda mesmo que a pessoa tenha mudado de tela
    // durante o envio, porque o cookie já foi apagado.
    onSuccess: async () => {
      sessionMarker.clear();
      // Navega antes de limpar o cache: a página protegida desmonta primeiro
      // e nenhum observer recria a busca do usuário que acabou de sair.
      try {
        await navigate(destination, { replace: true });
      } catch {
        // A navegação falhou: a marca já foi apagada, e a rota protegida
        // manda para o login no próximo render. O cache é limpo mesmo assim.
      } finally {
        queryClient.clear();
      }
    },
    onError: () => {
      sending.current = false;
    },
  });

  return {
    logout: () => {
      if (sending.current) return;
      sending.current = true;
      logout.mutate();
    },
    pending: logout.isPending || logout.isSuccess,
    failed: logout.isError,
  };
}
