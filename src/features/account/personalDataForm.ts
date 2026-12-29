// 11 dígitos, sem pontuação ou com ela inteira.
const CPF_PATTERN = /^(\d{11}|\d{3}\.\d{3}\.\d{3}-\d{2})$/;
const REPEATED_DIGITS = /^(\d)\1{10}$/;
// ddmmaaaa ou dd/mm/aaaa: o teclado numérico do celular não tem a barra.
const DATE_PATTERN = /^(\d{2})(\/?)(\d{2})\2(\d{4})$/;
const MIN_YEAR = 1900;

/** O dígito verificador dos `length` primeiros dígitos. */
function checkDigit(digits: string, length: number): number {
  let sum = 0;
  for (let index = 0; index < length; index += 1) {
    sum += Number(digits[index]) * (length + 1 - index);
  }
  return ((sum * 10) % 11) % 10;
}

/** Os 11 dígitos do CPF digitado, ou null se ele não vale. */
export function parseCpf(text: string): string | null {
  const typed = text.trim();
  if (!CPF_PATTERN.test(typed)) return null;
  const digits = typed.replace(/\D/g, '');
  if (REPEATED_DIGITS.test(digits)) return null;
  const valid = [9, 10].every(
    (length) => checkDigit(digits, length) === Number(digits[length]),
  );
  return valid ? digits : null;
}

/**
 * A data digitada em aaaa-mm-dd, ou null se ela não existe ou é de antes de
 * 1900. A idade mínima e a data futura quem decide é o back.
 */
export function parseBirthDate(text: string): string | null {
  const match = DATE_PATTERN.exec(text.trim());
  if (!match) return null;
  const [, day = '', , month = '', year = ''] = match;
  const date = new Date(Date.UTC(Number(year), Number(month) - 1, Number(day)));
  const exists =
    date.getUTCMonth() === Number(month) - 1 &&
    date.getUTCDate() === Number(day);
  if (!exists || Number(year) < MIN_YEAR) return null;
  return `${year}-${month}-${day}`;
}

/** 000.000.000-00, a partir dos 11 dígitos. */
export function formatCpf(digits: string): string {
  return digits.replace(/^(\d{3})(\d{3})(\d{3})(\d{2})$/, '$1.$2.$3-$4');
}

/** dd/mm/aaaa, a partir de aaaa-mm-dd. */
export function formatIsoDate(date: string): string {
  return date.split('-').reverse().join('/');
}
