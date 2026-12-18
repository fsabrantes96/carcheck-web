function words(name: string): string[] {
  return name.split(/\s+/).filter((word) => word !== '');
}

function firstLetter(word: string): string {
  return (Array.from(word)[0] ?? '').toLocaleUpperCase('pt-BR');
}

/** Iniciais do avatar: a primeira letra do primeiro e do último nome. */
export function initials(name: string): string {
  const all = words(name);
  const first = all[0];
  if (first === undefined) return '?';
  const last = all.length > 1 ? all[all.length - 1] : undefined;
  return `${firstLetter(first)}${last === undefined ? '' : firstLetter(last)}`;
}

/** Primeiro nome, para "Horários livres de Maria". */
export function firstName(name: string): string {
  return words(name)[0] ?? '';
}
