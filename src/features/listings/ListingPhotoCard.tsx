import { useId } from 'react';
import type { components } from '../../api/schema';
import { Button } from '../../components/Button';
import { PhotoImage } from '../../components/PhotoImage';

type Photo = components['schemas']['ListingPhotoResponseDto'];

/** Uma foto da grade, com as ações dela. A primeira é a capa. */
export function ListingPhotoCard({
  photo,
  position,
  alt,
  confirming,
  kept,
  sending,
  busy,
  onCover,
  onAsk,
  onKeep,
  onRemove,
}: {
  photo: Photo;
  /** Começa em 1; aparece no nome dos botões. */
  position: number;
  alt: string;
  confirming: boolean;
  /** A confirmação desta foto acabou de ser desfeita. */
  kept: boolean;
  /** O envio em andamento desta foto. */
  sending: 'cover' | 'delete' | null;
  /** Há um envio em andamento, desta foto ou de outra coisa. */
  busy: boolean;
  onCover: () => void;
  onAsk: () => void;
  onKeep: () => void;
  onRemove: () => void;
}) {
  const questionId = useId();

  return (
    <div className="flex h-full flex-col overflow-hidden rounded-2xl border border-line bg-card">
      <PhotoImage
        src={photo.cardUrl}
        alt={alt}
        className="aspect-[4/3] w-full"
      />
      <div className="flex flex-col gap-2 p-2">
        {position === 1 && (
          <span className="self-start rounded-full bg-verified-soft px-2.5 py-1 text-caption-strong text-verified-dark">
            Capa
          </span>
        )}
        {confirming ? (
          <>
            <p id={questionId} className="text-body text-ink">
              Quer mesmo apagar esta foto?
            </p>
            {/* A key própria, aqui e no "Apagar", cria um elemento novo a cada
                troca. Sem ela o React reaproveita o botão, e o autoFocus, que só
                vale na montagem, não move o foco quando o clique não o deu. */}
            <Button
              key="keep"
              variant="secondary"
              size="compact"
              autoFocus
              aria-describedby={questionId}
              onClick={onKeep}
            >
              Não, manter
            </Button>
            <Button
              size="compact"
              aria-describedby={questionId}
              onClick={onRemove}
            >
              Sim, apagar
            </Button>
          </>
        ) : (
          <>
            {position > 1 && (
              <Button
                variant="secondary"
                size="compact"
                disabled={busy}
                aria-label={
                  sending === 'cover'
                    ? `Trocando… (foto ${position})`
                    : `Usar como capa (foto ${position})`
                }
                onClick={onCover}
              >
                {sending === 'cover' ? 'Trocando…' : 'Usar como capa'}
              </Button>
            )}
            <Button
              key="ask"
              variant="secondary"
              size="compact"
              autoFocus={kept}
              disabled={busy}
              aria-label={
                sending === 'delete'
                  ? `Apagando… (foto ${position})`
                  : `Apagar foto ${position}`
              }
              onClick={onAsk}
            >
              {sending === 'delete' ? 'Apagando…' : 'Apagar'}
            </Button>
          </>
        )}
      </div>
    </div>
  );
}
