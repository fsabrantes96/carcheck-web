import { Link, NavLink, useLocation } from 'react-router';
import { sessionMarker } from '../api/sessionMarker';
import { MY_APPOINTMENTS_PATH } from '../features/appointments/appointmentsPaths';
import { loginPathFrom } from '../features/auth/safeRedirect';
import { MY_LISTINGS_PATH } from '../features/listings/myListingsPaths';
import { ButtonLink } from './ButtonLink';
import { LogoIcon } from './icons/LogoIcon';

const FOCUS =
  'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary';

/**
 * Cabeçalho das páginas, públicas e protegidas. Decide só pela marca de
 * sessão: não chama o /auth/me, porque uma sessão vencida derrubaria o
 * visitante para o login numa página que não exige sessão.
 */
export function SiteHeader() {
  const location = useLocation();
  const hasSession = sessionMarker.get() !== null;
  const from = `${location.pathname}${location.search}${location.hash}`;

  return (
    <header className="border-b border-line bg-card py-4">
      <div className="mx-auto flex max-w-312 items-center justify-between gap-4 px-6">
        {/* O logo e os links de navegação são <Link> (ou <NavLink>, que marca
            a página atual) e não TextLink: o TextLink é sublinhado, e estes
            não são. */}
        <Link
          to="/anuncios"
          className={`flex items-center gap-2 text-title-2 text-primary ${FOCUS}`}
        >
          <LogoIcon className="size-6.5 text-verified" />
          <span className="max-sm:sr-only">CarCheck</span>
        </Link>
        {/* Abaixo de sm o "CarCheck", o "Meus" e o "Minha" somem da tela, para
            o cabeçalho caber; o nome dos links continua inteiro para o leitor
            de tela. */}
        <div className="flex items-center gap-3 sm:gap-4">
          {/* Sem sessão, o RequireAuth leva ao login e volta. */}
          <NavLink
            to={MY_LISTINGS_PATH}
            end
            className={`text-body-strong whitespace-nowrap text-ink ${FOCUS}`}
          >
            Anunciar
          </NavLink>
          {hasSession ? (
            <>
              <NavLink
                to={MY_APPOINTMENTS_PATH}
                className={`text-body-strong whitespace-nowrap text-ink ${FOCUS}`}
              >
                <span className="max-sm:sr-only">Meus</span>{' '}
                <span className="inline-block max-sm:first-letter:uppercase">
                  agendamentos
                </span>
              </NavLink>
              <Link
                to="/"
                className={`text-body-strong whitespace-nowrap text-ink ${FOCUS}`}
              >
                <span className="max-sm:sr-only">Minha</span>{' '}
                <span className="inline-block max-sm:first-letter:uppercase">
                  conta
                </span>
              </Link>
            </>
          ) : (
            <ButtonLink to={loginPathFrom(from)} size="sm">
              Entrar
            </ButtonLink>
          )}
        </div>
      </div>
    </header>
  );
}
