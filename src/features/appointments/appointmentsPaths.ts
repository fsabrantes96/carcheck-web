/** Caminho da tela "Meus agendamentos". */
export const MY_APPOINTMENTS_PATH = '/agendamentos';

/** O papel cujos pedidos a tela mostra. */
export type AppointmentsView = 'BUYER' | 'SELLER' | 'INSPECTOR';

const VIEW_PARAMS: Record<AppointmentsView, string> = {
  BUYER: 'comprador',
  SELLER: 'vendedor',
  INSPECTOR: 'avaliador',
};

/**
 * A aba da URL; sem `visao` ou com valor desconhecido, a do comprador. A do
 * avaliador só vale para quem tem o papel.
 */
export function appointmentsView(
  searchParams: URLSearchParams,
  isInspector: boolean,
): AppointmentsView {
  const visao = searchParams.get('visao');
  if (visao === VIEW_PARAMS.SELLER) return 'SELLER';
  if (visao === VIEW_PARAMS.INSPECTOR && isInspector) return 'INSPECTOR';
  return 'BUYER';
}

/** Caminho de uma aba da tela. */
export function appointmentsViewPath(view: AppointmentsView): string {
  return `${MY_APPOINTMENTS_PATH}?visao=${VIEW_PARAMS[view]}`;
}
