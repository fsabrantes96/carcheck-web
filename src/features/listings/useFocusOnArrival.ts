import { useEffect, useRef } from 'react';
import { NavigationType, useNavigationType } from 'react-router';

/**
 * Leva o foco ao título (h1) do detalhe quando a pessoa chega por um clique
 * dentro do site (PUSH): sem isso o foco ficaria no body, e o leitor de tela
 * não anuncia a página nova. Abrir o endereço direto e voltar pelo botão do
 * navegador não mexem no foco. Acontece uma vez por id, quando o título
 * aparece: uma atualização do anúncio, ou a tela passar do erro ao anúncio,
 * não puxa o foco de volta. Devolve o ref do h1 (com tabIndex -1).
 */
export function useFocusOnArrival(id: string, titleShown: boolean) {
  const titleRef = useRef<HTMLHeadingElement>(null);
  const navigationType = useNavigationType();
  const focusedId = useRef<string | null>(null);

  useEffect(() => {
    if (!titleShown || navigationType !== NavigationType.Push) return;
    if (focusedId.current === id) return;
    focusedId.current = id;
    titleRef.current?.focus({ preventScroll: true });
  }, [id, titleShown, navigationType]);

  return titleRef;
}
