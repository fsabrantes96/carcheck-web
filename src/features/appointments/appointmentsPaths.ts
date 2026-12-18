/** Caminho da tela "Meus agendamentos". */
export const MY_APPOINTMENTS_PATH = '/agendamentos';

/** O papel cujos pedidos a tela mostra. */
export type AppointmentsView = 'BUYER' | 'SELLER';

/** A aba da URL; sem `visao` ou com valor desconhecido, a do comprador. */
export function appointmentsView(
  searchParams: URLSearchParams,
): AppointmentsView {
  return searchParams.get('visao') === 'vendedor' ? 'SELLER' : 'BUYER';
}

/** Caminho de uma aba da tela. */
export function appointmentsViewPath(view: AppointmentsView): string {
  const visao = view === 'SELLER' ? 'vendedor' : 'comprador';
  return `${MY_APPOINTMENTS_PATH}?visao=${visao}`;
}
