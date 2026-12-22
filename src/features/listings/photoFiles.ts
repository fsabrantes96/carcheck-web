// Limites copiados do back, sem conferência automática: o contrato só os cita em
// texto (risco 29 do audit).
export const MAX_PHOTOS = 10;
export const MAX_PHOTO_BYTES = 10 * 1024 * 1024;
export const PHOTO_TYPES: readonly string[] = [
  'image/jpeg',
  'image/png',
  'image/webp',
];

/** Um arquivo da escolha, com a posição dele nela. */
export interface PickedPhoto {
  index: number;
  file: File;
}

/** Um arquivo que não foi enviado, com o motivo. */
export interface PhotoFailure {
  index: number;
  name: string;
  reason: string;
}

const TOO_BIG_REASON = 'A foto passa de 10 MB.';

/** Por que um arquivo aceito ficou de fora: diz quantos cabiam. */
function noRoom(slots: number): string {
  if (slots <= 0) return 'O anúncio já tem 10 fotos.';
  return slots === 1
    ? 'Não enviada: só cabia mais 1 foto.'
    : `Não enviada: só cabiam mais ${slots} fotos.`;
}

/** Por que o arquivo não pode ser enviado, ou null se pode. */
function refusal(file: File): string | null {
  // Tipo vazio passa: o navegador não soube dizer, e o back decide pelo
  // conteúdo.
  if (file.type !== '' && !PHOTO_TYPES.includes(file.type)) {
    return 'Use uma foto JPEG, PNG ou WebP.';
  }
  if (file.size === 0) return 'O arquivo está vazio.';
  if (file.size > MAX_PHOTO_BYTES) return TOO_BIG_REASON;
  return null;
}

/**
 * Separa a escolha no que segue para o envio, até `slots` arquivos e na ordem
 * dela, e no que fica de fora. O recusado não ocupa vaga.
 */
export function selectPhotos(
  files: readonly File[],
  slots: number,
): { send: PickedPhoto[]; failures: PhotoFailure[] } {
  const send: PickedPhoto[] = [];
  const failures: PhotoFailure[] = [];
  files.forEach((file, index) => {
    const reason =
      refusal(file) ?? (send.length < slots ? null : noRoom(slots));
    if (reason === null) send.push({ index, file });
    else failures.push({ index, name: file.name, reason });
  });
  return { send, failures };
}
