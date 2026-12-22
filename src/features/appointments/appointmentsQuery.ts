import { queryOptions } from '@tanstack/react-query';
import { api, unwrap } from '../../api/client';

/** O máximo que o back aceita: a tela pede uma página só. */
export const APPOINTMENTS_LIMIT = 50;

/**
 * Opções das consultas do GET /appointments. A resposta é no-store e tem dado
 * privado, então nada fica guardado: staleTime 0, gcTime 0 e refetchOnMount
 * 'always'. networkMode 'always' faz falhar na hora sem conexão (risco 16 do
 * audit), refetchOnReconnect true repõe o padrão que o 'always' desliga, e
 * retry false deixa o erro aparecer.
 */
const APPOINTMENTS_OPTIONS = {
  staleTime: 0,
  gcTime: 0,
  refetchOnMount: 'always',
  networkMode: 'always',
  refetchOnReconnect: true,
  retry: false,
} as const;

/** Pedidos em que o usuário tem o papel `as`. */
function participantQuery<Role extends 'BUYER' | 'SELLER' | 'INSPECTOR'>(
  as: Role,
) {
  return queryOptions({
    queryKey: ['appointments', as] as const,
    queryFn: () =>
      unwrap(
        api.GET('/appointments', {
          params: { query: { as, page: 1, limit: APPOINTMENTS_LIMIT } },
        }),
      ),
    ...APPOINTMENTS_OPTIONS,
  });
}

/**
 * As avaliações confirmadas do avaliador que começam entre `startsFrom`
 * (inclusive) e `startsBefore` (exclusive), da mais cedo à mais tarde.
 */
export function inspectorAgendaQuery(startsFrom: string, startsBefore: string) {
  return queryOptions({
    queryKey: ['appointments', 'INSPECTOR', 'agenda', startsFrom] as const,
    queryFn: () =>
      unwrap(
        api.GET('/appointments', {
          params: {
            query: {
              as: 'INSPECTOR',
              status: 'ACCEPTED',
              sort: 'STARTS_AT_ASC',
              startsFrom,
              startsBefore,
              page: 1,
              limit: APPOINTMENTS_LIMIT,
            },
          },
        }),
      ),
    ...APPOINTMENTS_OPTIONS,
  });
}

/**
 * Um agendamento pelo id (GET /appointments/{id}), no formato do papel de quem
 * chama. A chave fica fora de ['appointments', 'INSPECTOR'], para o envio do
 * laudo invalidar as listas sem buscar este de novo.
 */
export function appointmentDetailQuery(id: string) {
  return queryOptions({
    queryKey: ['appointments', 'detail', id] as const,
    queryFn: () =>
      unwrap(api.GET('/appointments/{id}', { params: { path: { id } } })),
    ...APPOINTMENTS_OPTIONS,
  });
}

/** O laudo de um agendamento (GET /appointments/{id}/report), para os três. */
export function appointmentReportQuery(id: string) {
  return queryOptions({
    queryKey: ['appointments', 'report', id] as const,
    queryFn: () =>
      unwrap(
        api.GET('/appointments/{id}/report', { params: { path: { id } } }),
      ),
    ...APPOINTMENTS_OPTIONS,
  });
}

/** Os pedidos do comprador (GET /appointments?as=BUYER). */
export function appointmentsQuery() {
  return participantQuery('BUYER');
}

/** Os pedidos nos anúncios do vendedor (GET /appointments?as=SELLER). */
export function sellerAppointmentsQuery() {
  return participantQuery('SELLER');
}

/** Os pedidos em que o usuário é o avaliador (?as=INSPECTOR). */
export function inspectorAppointmentsQuery() {
  return participantQuery('INSPECTOR');
}
