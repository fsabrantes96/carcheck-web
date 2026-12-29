// DDD e 9 dígitos começados por 9. Se o DDD existe, quem decide é o back.
const MOBILE = /^\d{2}9\d{8}$/;

/** Os 11 dígitos do celular digitado, ou null se ele não vale. */
export function parsePhone(text: string): string | null {
  const digits = text.replace(/[\s()-]/g, '').replace(/^\+55/, '');
  return MOBILE.test(digits) ? digits : null;
}

/** (15) 99999-1234, a partir dos 11 dígitos. */
export function formatPhone(digits: string): string {
  return `(${digits.slice(0, 2)}) ${digits.slice(2, 7)}-${digits.slice(7)}`;
}

/** (15) *****-1234, como o back devolve o celular confirmado. */
export function maskPhone(digits: string): string {
  return `(${digits.slice(0, 2)}) *****-${digits.slice(-4)}`;
}
