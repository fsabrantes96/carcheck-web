/**
 * Ref que leva o foco para um aviso quando ele aparece: o botão que estava com
 * o foco saiu da tela. O elemento precisa de tabIndex -1.
 */
export function focusOnMount(element: HTMLElement | null): void {
  element?.focus();
}
