/**
 * Fuso dos horários dos agendamentos. O GET /appointments não devolve o fuso,
 * e a grade do back é fixa em Brasília (risco 89 do carcheck-api; risco 21 do
 * docs/audit.md). Nunca o fuso do navegador.
 */
export const SCHEDULE_TIME_ZONE = 'America/Sao_Paulo';
