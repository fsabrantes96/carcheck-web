import type { QueryClient } from '@tanstack/react-query';
import type { createBrowserRouter } from 'react-router';
import { setOnUnauthorized } from '../../api/client';
import { sessionMarker } from '../../api/sessionMarker';
import { isLoginPath, loginPathFrom } from './safeRedirect';

type AppRouter = Pick<
  ReturnType<typeof createBrowserRouter>,
  'state' | 'navigate'
>;

/**
 * Liga as mudanças de sessão ao router e ao cache: a queda (401 numa
 * requisição que saiu com sessão) e o login ou a saída feitos em outra aba.
 * Recebe o router por parâmetro para o client.ts não importar as rotas (sem
 * import circular). Devolve a função que desfaz o registro.
 */
export function registerSessionHandlers(
  router: AppRouter,
  queryClient: QueryClient,
): () => void {
  setOnUnauthorized(() => {
    // A marca já foi apagada pelo cliente. Nada do usuário anterior pode
    // ficar no cache.
    queryClient.clear();
    const { pathname, search, hash } = router.state.location;
    const current = `${pathname}${search}${hash}`;
    // Já no login (sessão vencida ao abrir /login, ou /auth/me logo depois do
    // login): fica no mesmo caminho, sem aninhar outro from. Navega para ele
    // mesmo só para a tela renderizar de novo: nem o clear() (que não avisa
    // os observers da query removida) nem a marca apagada fazem isso, e a
    // tela ficaria presa em "Carregando…".
    void router.navigate(
      isLoginPath(pathname) ? current : loginPathFrom(current),
      {
        replace: true,
      },
    );
  });
  const unsubscribe = sessionMarker.subscribe(() => {
    // Outra aba entrou ou saiu: o cache pode ser de outro usuário. Navega
    // para o mesmo lugar só para a tela renderizar de novo e decidir pela
    // marca atual (o RequireAuth, o login e o cabeçalho).
    queryClient.clear();
    const { location } = router.state;
    const { pathname, search, hash } = location;
    void router.navigate(`${pathname}${search}${hash}`, {
      replace: true,
      state: location.state as unknown,
      preventScrollReset: true,
    });
  });
  return () => {
    setOnUnauthorized(null);
    unsubscribe();
  };
}
