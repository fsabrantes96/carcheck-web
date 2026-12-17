import { Outlet, ScrollRestoration } from 'react-router';

/**
 * Layout-raiz, sem caminho: todas as rotas são filhas dele. O
 * ScrollRestoration leva a rolagem ao topo a cada navegação para uma página
 * nova e restaura a posição ao voltar. Ele guarda só números de rolagem, em
 * react-router-scroll-positions no sessionStorage.
 */
export function RootLayout() {
  return (
    <>
      <Outlet />
      <ScrollRestoration />
    </>
  );
}
