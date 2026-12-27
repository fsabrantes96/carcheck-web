import { useEffect, useRef } from 'react';
import { useLocation, useNavigate } from 'react-router';

/** As duas telas que recebem um código por link, cada uma com o seu. */
export type LinkScreen = 'confirm-email' | 'new-password';

const LINK_CODE_HASH = /^#codigo=([A-Za-z0-9_-]{1,128})$/;

// Só na memória da aba: o código nunca vai para o storage, o state da
// navegação, a query, o console ou uma mensagem. Recarregar a página o perde.
const codes = new Map<LinkScreen, string>();

/** O código que veio no hash do link (#codigo=...); null se não há um. */
export function parseLinkCode(hash: string): string | null {
  return LINK_CODE_HASH.exec(hash)?.[1] ?? null;
}

/** Esquece o código já usado ou recusado, a não ser que outro tenha chegado. */
export function forgetLinkCode(screen: LinkScreen, code: string): void {
  if (codes.get(screen) === code) codes.delete(screen);
}

/** Esquece os códigos guardados. */
export function forgetLinkCodes(): void {
  codes.clear();
}

/**
 * Esquece o código quando a tela sai: na senha nova, quem voltar a ela na
 * mesma aba não pode agir sobre a conta do link.
 */
export function useForgetLinkCodeOnLeave(screen: LinkScreen): void {
  const mounted = useRef(false);

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
      // O StrictMode desmonta e monta de novo na abertura: só esquece se a
      // tela não voltou.
      queueMicrotask(() => {
        if (!mounted.current) codes.delete(screen);
      });
    };
  }, [screen]);
}

/**
 * O código do link desta tela. Assim que a tela abre, o hash sai do endereço
 * (replace): com ele lá, a volta ao login o levaria no "from", que é uma
 * query. `onNewLink` é chamado quando chega um link com código, para a tela
 * largar o resultado do anterior.
 */
export function useLinkCode(
  screen: LinkScreen,
  onNewLink: () => void,
): string | null {
  const location = useLocation();
  const navigate = useNavigate();
  const fromHash = parseLinkCode(location.hash);
  // Um link novo estragado também é um link sem código: o anterior não vale,
  // senão a tela agiria sobre a conta do link de antes.
  const broken = fromHash === null && location.hash.startsWith('#codigo=');
  const notify = useRef(onNewLink);

  useEffect(() => {
    notify.current = onNewLink;
  });

  useEffect(() => {
    if (location.hash === '') return;
    if (fromHash !== null) codes.set(screen, fromHash);
    else if (broken) codes.delete(screen);
    if (fromHash !== null || broken) notify.current();
    void navigate(
      { pathname: location.pathname, search: location.search },
      {
        replace: true,
        state: location.state as unknown,
        preventScrollReset: true,
      },
    );
  }, [screen, fromHash, broken, location, navigate]);

  // No primeiro desenho o código ainda está no endereço: sem isto, a tela
  // piscaria o estado de "link sem código".
  if (broken) return null;
  return fromHash ?? codes.get(screen) ?? null;
}
