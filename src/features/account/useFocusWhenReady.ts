import { useCallback, useEffect, useRef } from 'react';

/**
 * Leva o foco ao elemento com o id pedido assim que ele estiver na tela e
 * habilitado: depois de um envio, o campo só é liberado num render seguinte.
 * O pedido precisa vir junto de uma mudança de estado.
 */
export function useFocusWhenReady(): (id: string) => void {
  const wanted = useRef<string | null>(null);

  useEffect(() => {
    if (wanted.current === null) return;
    const element = document.getElementById(wanted.current);
    if (element === null || element.matches(':disabled')) return;
    wanted.current = null;
    element.focus();
  });

  return useCallback((id: string) => {
    wanted.current = id;
  }, []);
}
