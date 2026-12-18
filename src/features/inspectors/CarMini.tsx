import { CarIcon } from '../../components/icons/CarIcon';
import { formatPrice } from '../listings/format';

/**
 * O carro em poucas linhas: miniatura de 56 px, o título e "preço · cidade".
 * `className` troca a exibição por tamanho de tela (o padrão é flex).
 */
export function CarMini({
  title,
  priceCents,
  city,
  className = 'flex',
}: {
  title: string;
  priceCents: number;
  city: string;
  className?: string;
}) {
  return (
    <div className={`${className} items-center gap-3`}>
      <div className="flex size-14 min-h-14 min-w-14 shrink-0 grow-0 items-center justify-center rounded-[10px] bg-subtle">
        <CarIcon className="size-8 text-ink-subtle" />
      </div>
      <div className="flex min-w-0 flex-col">
        <p className="text-body-strong text-ink [overflow-wrap:anywhere]">
          {title}
        </p>
        <p className="text-caption text-ink-muted">
          {`${formatPrice(priceCents)} · ${city}`}
        </p>
      </div>
    </div>
  );
}
