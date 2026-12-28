import { TextLink } from '../../components/TextLink';
import { focusOnMount } from '../appointments/focusOnMount';

/** Para quem não tem a role ADMIN, ou a perdeu (403 do back). */
export function AdminOnly({ announce = false }: { announce?: boolean }) {
  return (
    <>
      <p
        // Depois de uma ação, o botão que tinha o foco saiu da tela.
        {...(announce && {
          role: 'alert',
          tabIndex: -1,
          ref: focusOnMount,
        })}
        className="text-body text-ink-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
      >
        Esta página é para administradores.
      </p>
      <TextLink to="/">Página inicial</TextLink>
    </>
  );
}
