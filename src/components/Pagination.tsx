import { ButtonLink } from './ButtonLink';

/**
 * Navegação de páginas: "Anterior", "Página 2 de 3" e "Próxima", sem a parte
 * que não se aplica. Quem usa não a mostra quando só há uma página.
 */
export function Pagination({
  page,
  totalPages,
  pathFor,
}: {
  page: number;
  totalPages: number;
  pathFor: (page: number) => string;
}) {
  return (
    <nav
      aria-label="Páginas"
      className="flex flex-wrap items-center justify-center gap-4"
    >
      {page > 1 && (
        <ButtonLink to={pathFor(page - 1)} variant="secondary">
          Anterior
        </ButtonLink>
      )}
      <p className="text-body text-ink-muted">
        Página {page} de {totalPages}
      </p>
      {page < totalPages && (
        <ButtonLink to={pathFor(page + 1)} variant="secondary">
          Próxima
        </ButtonLink>
      )}
    </nav>
  );
}
