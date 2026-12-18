// Versão provisória: devolve valor errado até a implementação.

/** Mensagem do erro do POST /appointments, perto do botão de enviar. */
export function orderErrorMessage(error: unknown): string {
  void error;
  return '';
}

/** Mensagem do erro dos horários livres, e se "Tentar de novo" adianta. */
export function slotsErrorMessage(error: unknown): {
  message: string;
  retry: boolean;
} {
  void error;
  return { message: '', retry: true };
}
