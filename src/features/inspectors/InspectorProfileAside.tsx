import { parseProfilePriceCents } from './inspectorProfileForm';
import { InspectorCardContent } from './InspectorCardContent';

export const VERIFICATION_SENTENCE =
  'Você só aparece na busca e recebe pedidos depois que a equipe do CarCheck verificar seu perfil.';

const PREVIEW_TITLE_ID = 'profile-preview-title';
const VERIFICATION_TITLE_ID = 'profile-verification-title';

/** O cartão que os compradores veem, sem ser botão. */
export function ProfilePreview({
  name,
  neighborhood,
  verified,
  price,
}: {
  name: string;
  /** Já validado, ou null. */
  neighborhood: string | null;
  verified: boolean;
  /** O texto do campo: o preço só aparece quando vale. */
  price: string;
}) {
  return (
    <section aria-labelledby={PREVIEW_TITLE_ID} className="flex flex-col gap-3">
      <h2 id={PREVIEW_TITLE_ID} className="text-title-3 text-ink">
        Como você aparece
      </h2>
      <div className="flex w-full items-center gap-3 rounded-[14px] border border-line bg-card p-4">
        <InspectorCardContent
          name={name}
          neighborhood={neighborhood}
          verified={verified}
          priceCents={parseProfilePriceCents(price)}
        />
      </div>
    </section>
  );
}

/** O selo de verificação do perfil salvo. */
export function VerificationCard({ verified }: { verified: boolean }) {
  return (
    <section
      aria-labelledby={VERIFICATION_TITLE_ID}
      className="flex flex-col items-start gap-2 rounded-2xl border border-line bg-card p-5"
    >
      <h2 id={VERIFICATION_TITLE_ID} className="text-title-3 text-ink">
        Verificação
      </h2>
      {verified ? (
        <p className="rounded-full bg-verified-soft px-2.5 py-0.5 text-caption-strong text-verified-dark">
          Avaliador verificado
        </p>
      ) : (
        <>
          <p className="rounded-full bg-warning-soft px-2.5 py-0.5 text-caption-strong text-warning">
            Aguardando verificação
          </p>
          <p className="text-body text-ink-muted">{VERIFICATION_SENTENCE}</p>
        </>
      )}
    </section>
  );
}
