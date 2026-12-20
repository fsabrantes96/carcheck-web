import { Link } from 'react-router';
import { MY_LISTINGS_PATH } from './myListingsPaths';

/** Trilha das telas do formulário de anúncio; `current` é a tela aberta. */
export function ListingTrail({ current }: { current: string }) {
  return (
    <nav aria-label="Trilha" className="text-caption text-ink-muted">
      <ol className="flex flex-wrap items-baseline gap-x-2">
        <li>
          <Link
            to={MY_LISTINGS_PATH}
            className="underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
          >
            Meus anúncios
          </Link>
        </li>
        <li aria-hidden="true">›</li>
        <li aria-current="page">{current}</li>
      </ol>
    </nav>
  );
}
