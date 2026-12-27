import type { ReactNode } from 'react';
import type { components } from '../../api/schema';
import { ResendVerificationLink } from './ResendVerificationLink';

type CurrentUser = components['schemas']['CurrentUserResponseDto'];

const TITLE_ID = 'verify-email-title';

/**
 * Aviso de e-mail não confirmado, com o pedido de outro link. Não busca o
 * usuário: a tela passa o que já leu. `refused` é o último envio recusado com
 * EMAIL_NOT_VERIFIED, que vale mais que o usuário em cache.
 */
export function UnverifiedEmailNotice({
  user,
  refused = false,
  refreshOnAlreadyVerified = false,
  children,
}: {
  user: CurrentUser | undefined;
  refused?: boolean;
  /** Fora das telas com formulário: uma busca que falha o desmontaria. */
  refreshOnAlreadyVerified?: boolean;
  /** O que a falta de confirmação impede nesta tela. */
  children: ReactNode;
}) {
  if (!user || (user.emailVerified !== false && !refused)) return null;

  return (
    <section
      aria-labelledby={TITLE_ID}
      className="flex flex-col gap-2 rounded-xl bg-warning-soft p-4"
    >
      <h2 id={TITLE_ID} className="text-body-strong text-ink">
        Confirme o seu e-mail
      </h2>
      <p className="text-body wrap-break-word text-ink">
        Enviamos um link para {user.email}. Abra o e-mail e confirme.
      </p>
      <p className="text-body text-ink">{children}</p>
      <ResendVerificationLink
        refreshOnAlreadyVerified={refreshOnAlreadyVerified}
      />
    </section>
  );
}
