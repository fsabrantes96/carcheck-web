import { useState } from 'react';
import type { components } from '../../api/schema';
import { PhotoImage } from '../../components/PhotoImage';

type Photo = components['schemas']['ListingPhotoResponseDto'];

/**
 * As fotos do detalhe de um anúncio: a escolhida, grande e inteira, e, com duas
 * ou mais, as miniaturas abaixo. Começa na capa. Quem usa passa a `key` do
 * anúncio, para a escolha não passar de um para outro.
 */
export function ListingGallery({
  photos,
  title,
}: {
  photos: Photo[];
  title: string;
}) {
  // O id, e não a posição: uma busca nova pode mudar a ordem.
  const [chosenId, setChosenId] = useState<string | null>(null);
  // Derivada no render: sem a escolhida na lista, volta para a capa.
  const chosen = photos.find((photo) => photo.id === chosenId) ?? photos[0];
  const total = photos.length;
  const alt = chosen
    ? `Foto ${photos.indexOf(chosen) + 1} de ${total} de ${title}`
    : '';

  return (
    <div className="flex flex-col gap-2 lg:col-start-1 lg:row-start-1">
      {/* A key: cada foto é uma imagem nova, sem a anterior na tela, e a que
          falhou é tentada de novo. */}
      <PhotoImage
        key={chosen?.id}
        src={chosen?.fullUrl}
        alt={alt}
        fit="contain"
        loading="eager"
        className="h-70 rounded-2xl lg:h-115"
      />
      {total > 1 && (
        <div
          role="group"
          aria-label="Fotos do anúncio"
          className="grid grid-cols-5 gap-2 sm:grid-cols-10"
        >
          {photos.map((photo, index) => (
            <button
              key={photo.id}
              type="button"
              aria-label={`Ver foto ${index + 1} de ${total}`}
              aria-pressed={photo === chosen}
              onClick={() => setChosenId(photo.id)}
              // Sem overflow-hidden aqui: o contorno de foco fica por fora.
              // flex: a imagem estica até os 44 px quando a 4/3 fica menor. No
              // alto contraste, a borda transparente apareceria em todas.
              className={`flex min-h-11 w-full rounded-lg border-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary ${
                photo === chosen
                  ? 'border-primary forced-colors:border-[Highlight]'
                  : 'border-transparent forced-colors:border-[Canvas]'
              }`}
            >
              <PhotoImage
                src={photo.cardUrl}
                alt=""
                className="aspect-[4/3] w-full rounded-md"
              />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
