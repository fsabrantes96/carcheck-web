/**
 * Três opções das queries das páginas públicas de anúncios (lista e detalhe):
 * - networkMode 'always': offline, o fetch sai e falha na hora, em vez de
 *   ficar pausado em "Carregando…" (risco 16 do audit);
 * - refetchOnReconnect true: com 'always' o padrão é false, e a
 *   tela tem que carregar sozinha quando a rede volta;
 * - retry false: o erro aparece na hora, com "Tentar de novo" na tela.
 */
export const PUBLIC_QUERY_OPTIONS = {
  networkMode: 'always',
  refetchOnReconnect: true,
  retry: false,
} as const;
