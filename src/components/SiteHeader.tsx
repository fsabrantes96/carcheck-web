import { Link, useLocation } from 'react-router';
import { tokenStore } from '../api/tokenStore';
import { loginPathFrom } from '../features/auth/safeRedirect';
import { ButtonLink } from './ButtonLink';
import { LogoIcon } from './icons/LogoIcon';

const FOCUS =
  'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary';

/**
 * Cabeçalho das páginas públicas. Decide só por existir token: não chama o
 * /auth/me, porque um token vencido derrubaria o visitante para o login
 * numa página que não exige sessão.
 */
export function SiteHeader() {
  const location = useLocation();
  const hasToken = tokenStore.get() !== null;
  const from = `${location.pathname}${location.search}${location.hash}`;

  return (
    <header className="border-b border-line bg-card py-4">
      <div className="mx-auto flex max-w-312 items-center justify-between px-6">
        {/* O logo e "Minha conta" são <Link> e não TextLink: o TextLink é
            sublinhado, e estes dois não são. */}
        <Link
          to="/anuncios"
          className={`flex items-center gap-2 text-title-2 text-primary ${FOCUS}`}
        >
          <LogoIcon className="size-6.5 text-verified" />
          CarCheck
        </Link>
        {hasToken ? (
          <Link to="/" className={`text-body-strong text-ink ${FOCUS}`}>
            Minha conta
          </Link>
        ) : (
          <ButtonLink to={loginPathFrom(from)} size="sm">
            Entrar
          </ButtonLink>
        )}
      </div>
    </header>
  );
}
