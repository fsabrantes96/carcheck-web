import { useState } from 'react';
import { SiteHeader } from '../components/SiteHeader';
import { PhoneSection } from '../features/account/PhoneSection';
import { PersonalDataSection } from '../features/account/PersonalDataSection';
import { useCurrentUser } from '../features/auth/currentUser';
import { UnverifiedEmailNotice } from '../features/auth/UnverifiedEmailNotice';

/** O CPF, a data de nascimento e o celular da conta (exige login). */
export function AccountDataPage() {
  // O RequireAuth só renderiza a página com o usuário já carregado.
  const { data: currentUser } = useCurrentUser();
  // O último envio de cada parte foi recusado por e-mail não confirmado?
  const [personalDataRefused, setPersonalDataRefused] = useState(false);
  const [phoneRefused, setPhoneRefused] = useState(false);

  return (
    <>
      <SiteHeader />
      <main className="mx-auto flex max-w-xl flex-col gap-5 px-6 py-6">
        <div className="flex flex-col gap-1">
          <h1 className="text-title-1 text-ink">Meus dados</h1>
          <p className="text-body text-ink-muted">
            Nenhum outro usuário do site vê estes dados.
          </p>
        </div>
        <UnverifiedEmailNotice
          user={currentUser}
          refused={personalDataRefused || phoneRefused}
        >
          Só dá para salvar estes dados depois da confirmação. Se você já
          confirmou, pode continuar.
        </UnverifiedEmailNotice>
        <PersonalDataSection onRefused={setPersonalDataRefused} />
        <PhoneSection onRefused={setPhoneRefused} />
      </main>
    </>
  );
}
