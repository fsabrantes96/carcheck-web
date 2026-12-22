// O id da URL só vira requisição se tiver o formato de uuid (o back o devolve
// em minúsculas, mas a rota aceita as duas caixas).
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** O texto tem o formato de um uuid? */
export function isUuid(value: string): boolean {
  return UUID.test(value);
}
