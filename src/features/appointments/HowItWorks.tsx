const STEPS = [
  'O vendedor confirma o pedido em até 24 horas.',
  'Depois, o avaliador tem até 24 horas para aceitar.',
  'Com o pedido confirmado, você vê o endereço do avaliador. Você e o vendedor levam o carro até lá no dia marcado.',
  'Você paga direto ao avaliador, no dia da avaliação.',
];

/**
 * O caminho de um pedido, do envio até a avaliação. O padrão são os passos do
 * comprador.
 */
export function HowItWorks({ steps = STEPS }: { steps?: string[] }) {
  return (
    <section
      aria-labelledby="how-it-works-title"
      className="flex flex-col gap-3 rounded-2xl border border-line bg-card p-6"
    >
      <h2 id="how-it-works-title" className="text-title-2 text-ink">
        Como funciona
      </h2>
      <ol className="flex list-decimal flex-col gap-2 pl-5 text-body text-ink-muted">
        {steps.map((step) => (
          <li key={step}>{step}</li>
        ))}
      </ol>
    </section>
  );
}
