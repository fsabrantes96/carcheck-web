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

export function selectPhotos(
  files: readonly File[],
  slots: number,
): { send: PickedPhoto[]; failures: PhotoFailure[] } {
  void files;
  void slots;
  return { send: [], failures: [] };
}
