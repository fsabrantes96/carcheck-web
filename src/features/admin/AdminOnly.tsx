import { TextLink } from '../../components/TextLink';

/** Para quem não tem a role ADMIN, ou a perdeu (403 do back). */
export function AdminOnly() {
  return (
    <>
      <p className="text-body text-ink-muted">
        Esta página é para administradores.
      </p>
      <TextLink to="/">Página inicial</TextLink>
    </>
  );
}
