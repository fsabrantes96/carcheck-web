/** Estado de carregando de uma tela, anunciado por leitores de tela. */
export function LoadingState() {
  return (
    <p role="status" className="p-6 text-body text-ink-muted">
      Carregando…
    </p>
  );
}
