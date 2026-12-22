import { buttonClassName } from '../../components/buttonClassName';
import { PHOTO_TYPES } from './photoFiles';

/**
 * A escolha de fotos: um label com cara de botão sobre o input de arquivo, que
 * continua recebendo o foco do teclado.
 */
export function ListingPhotoPicker({
  disabled,
  onPick,
}: {
  disabled: boolean;
  onPick: (files: File[]) => void;
}) {
  const state = disabled ? 'pointer-events-none opacity-60' : 'cursor-pointer';

  return (
    <label
      className={`relative self-start has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-primary ${buttonClassName()} ${state}`}
    >
      Adicionar fotos
      <input
        type="file"
        multiple
        accept={PHOTO_TYPES.join(',')}
        disabled={disabled}
        className="sr-only"
        onChange={(event) => {
          // Copia antes de limpar: a lista do input é viva.
          const files = Array.from(event.target.files ?? []);
          // Sem limpar, escolher a mesma foto de novo não avisaria.
          event.target.value = '';
          onPick(files);
        }}
      />
    </label>
  );
}
