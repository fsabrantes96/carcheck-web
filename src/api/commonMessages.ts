/**
 * Mensagens em pt-BR que as telas repetem para o mesmo tipo de falha: rede
 * caindo (o erro não é um ApiError) e erro do servidor (5xx).
 */
export const NETWORK_MESSAGE =
  'Sem conexão com o servidor. Verifique sua internet e tente de novo.';

export const SERVER_MESSAGE =
  'O servidor está com problemas. Tente de novo em instantes.';

/** Limite de requisições (429) de uma ação da pessoa: login, cadastro, pedido. */
export const TOO_MANY_ATTEMPTS_MESSAGE =
  'Muitas tentativas. Aguarde um minuto e tente de novo.';
