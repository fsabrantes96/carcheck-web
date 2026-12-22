import { useState } from 'react';
import { CarIcon } from './icons/CarIcon';

/**
 * Uma foto de anúncio, com o ícone de carro no mesmo espaço quando não há foto
 * ou ela não carrega. O tamanho vem do `className` de quem usa, para a tela não
 * pular. Com `alt` vazio, a imagem e a reserva são só decoração.
 */
export function PhotoImage({
  src,
  alt,
  className,
}: {
  src: string | undefined;
  alt: string;
  className: string;
}) {
  // A URL que falhou, e não um booleano: com outra URL, tenta de novo.
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const icon = <CarIcon className="size-12 text-ink-subtle" />;

  return (
    <div
      className={`flex shrink-0 items-center justify-center overflow-hidden bg-subtle ${className}`}
    >
      {src !== undefined && src !== failedSrc ? (
        <img
          src={src}
          alt={alt}
          loading="lazy"
          className="size-full object-cover"
          onError={() => setFailedSrc(src)}
        />
      ) : alt === '' ? (
        icon
      ) : (
        <span role="img" aria-label={alt}>
          {icon}
        </span>
      )}
    </div>
  );
}
