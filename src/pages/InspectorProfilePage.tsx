import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useRef, useState } from 'react';
import { api, unwrap } from '../api/client';
import { hasCode } from '../api/errors';
import type { components } from '../api/schema';
import { Button } from '../components/Button';
import { LoadingState } from '../components/LoadingState';
import { SiteHeader } from '../components/SiteHeader';
import { appointmentsErrorMessage } from '../features/appointments/appointmentsErrorMessage';
import { focusOnMount } from '../features/appointments/focusOnMount';
import { CURRENT_USER_KEY, useCurrentUser } from '../features/auth/currentUser';
import { UnverifiedEmailNotice } from '../features/auth/UnverifiedEmailNotice';
import {
  inspectorProfileErrorMessage,
  PROFILE_EXISTS_MESSAGE,
  PROFILE_NOT_FOUND_MESSAGE,
} from '../features/inspectors/inspectorProfileErrorMessage';
import {
  EMPTY_PROFILE_VALUES,
  profileToFormValues,
  toCreateProfileBody,
  toUpdateProfileBody,
} from '../features/inspectors/inspectorProfileForm';
import { InspectorProfileLayout } from '../features/inspectors/InspectorProfileLayout';
import { myInspectorProfileQuery } from '../features/inspectors/myInspectorProfileQuery';
import { CITIES } from '../features/listings/cities';

type Profile = components['schemas']['MyInspectorProfileResponseDto'];
type CreateBody = components['schemas']['CreateInspectorProfileDto'];
type UpdateBody = components['schemas']['UpdateInspectorProfileDto'];

type Notice = { type: 'success' | 'error'; message: string };

const TITLE_ID = 'inspector-profile-title';
const LOAD_ERROR = 'Não foi possível carregar o perfil. Tente de novo.';
// O prefixo das listas públicas de avaliadores (inspectorsQuery).
const PUBLIC_LISTS_KEY = ['inspectors'] as const;

/** O erro que vira aviso no topo, porque troca o que a tela mostra. */
function topMessage(error: unknown): string | null {
  if (hasCode(error, 'INSPECTOR_PROFILE_EXISTS')) return PROFILE_EXISTS_MESSAGE;
  if (
    hasCode(error, 'INSPECTOR_PROFILE_NOT_FOUND') ||
    hasCode(error, 'FORBIDDEN')
  ) {
    return PROFILE_NOT_FOUND_MESSAGE;
  }
  return null;
}

/** As duas mensagens de um envio que falhou: a do preço e a do formulário. */
function formErrors(error: Error | null) {
  if (error === null || topMessage(error) !== null) {
    return { priceError: null, errorMessage: null };
  }
  const message = inspectorProfileErrorMessage(error);
  return hasCode(error, 'PRICE_BELOW_MINIMUM')
    ? { priceError: message, errorMessage: null }
    : { priceError: null, errorMessage: message };
}

/**
 * O formulário preenchido com o perfil que chegou. Os campos, a cidade e a UF
 * são os do momento em que ele abriu: uma busca nova não sobrescreve o que a
 * pessoa digitou. O nome e o selo seguem a resposta mais nova.
 */
function EditProfileForm({
  profile,
  submitting,
  error,
  onSubmit,
  onReset,
}: {
  profile: Profile;
  submitting: boolean;
  error: Error | null;
  onSubmit: (body: UpdateBody) => void;
  onReset: () => void;
}) {
  const [original] = useState(profile);
  const fixedCity = CITIES.some((city) => city.name === original.city);
  const blankCity = original.city.trim() === '';

  return (
    <InspectorProfileLayout
      labelledBy={TITLE_ID}
      initialValues={profileToFormValues(original)}
      extraCity={fixedCity || blankCity ? undefined : original.city}
      name={profile.name}
      saved={{ verified: profile.verified }}
      submitting={submitting}
      submitLabel="Salvar alterações"
      submittingLabel="Salvando…"
      {...formErrors(error)}
      onSubmit={(values) => onSubmit(toUpdateProfileBody(values, original))}
      onInvalid={onReset}
      onPriceChange={onReset}
    />
  );
}

/** Cria o perfil de avaliador, ou edita o que já existe (exige login). */
export function InspectorProfilePage() {
  const { data: currentUser } = useCurrentUser();
  const queryClient = useQueryClient();
  // Depois do 201 ou do 409, a tela é de edição mesmo que o /auth/me ainda não
  // traga a role.
  const [hasProfile, setHasProfile] = useState(false);
  const [notice, setNotice] = useState<Notice | null>(null);
  // O isPending só muda no próximo render: sem esta trava, dois submits
  // seguidos enviariam duas vezes.
  const sending = useRef(false);
  // Só da criação. Fora da mutation, que é zerada quando o formulário muda.
  const [refused, setRefused] = useState(false);

  const editing =
    hasProfile || (currentUser?.roles.includes('INSPECTOR') ?? false);
  const profileKey = myInspectorProfileQuery().queryKey;
  const profile = useQuery({ ...myInspectorProfileQuery(), enabled: editing });

  function refreshUser() {
    return queryClient.invalidateQueries({ queryKey: CURRENT_USER_KEY });
  }

  /** O perfil já existe: busca o usuário (a role) e o perfil do zero. */
  function openProfile() {
    setHasProfile(true);
    // Sem esperar: a tela não depende da resposta, e a trava de envio ficaria
    // presa até ela chegar.
    void refreshUser();
    // reset, e não invalidate: um "não existe" guardado não vale mais.
    return queryClient.resetQueries({ queryKey: profileKey });
  }

  function handleError(error: Error) {
    const message = topMessage(error);
    if (message === null) return;
    setNotice({ type: 'error', message });
    if (hasCode(error, 'INSPECTOR_PROFILE_EXISTS')) return openProfile();
    setHasProfile(false);
    void refreshUser();
    return queryClient.invalidateQueries({ queryKey: profileKey });
  }

  const create = useMutation({
    retry: false,
    gcTime: 0,
    // No modo padrão, offline o envio ficaria pausado e sairia sozinho depois.
    networkMode: 'always',
    mutationFn: (body: CreateBody) =>
      unwrap(api.POST('/inspectors/me', { body })),
    onSuccess: () => {
      setRefused(false);
      setNotice({ type: 'success', message: 'Perfil criado.' });
      return openProfile();
    },
    onError: (error) => {
      setRefused(hasCode(error, 'EMAIL_NOT_VERIFIED'));
      return handleError(error);
    },
    onSettled: () => {
      sending.current = false;
    },
  });

  const update = useMutation({
    retry: false,
    gcTime: 0,
    networkMode: 'always',
    mutationFn: (body: UpdateBody) =>
      unwrap(api.PATCH('/inspectors/me', { body })),
    onSuccess: () => {
      setNotice({ type: 'success', message: 'Perfil atualizado.' });
      return Promise.all([
        queryClient.invalidateQueries({ queryKey: profileKey }),
        queryClient.invalidateQueries({ queryKey: PUBLIC_LISTS_KEY }),
      ]);
    },
    onError: handleError,
    onSettled: () => {
      sending.current = false;
    },
  });

  /** Trava o envio e tira o aviso do envio anterior. */
  function send(submit: () => void) {
    if (sending.current) return;
    sending.current = true;
    setNotice(null);
    submit();
  }

  /** O erro do envio anterior não vale para o que foi corrigido. */
  function reset(mutation: { isPending: boolean; reset: () => void }) {
    if (mutation.isPending) return;
    mutation.reset();
    setNotice(null);
  }

  const creating = !editing || profile.data === null;
  const title = creating ? 'Quero ser avaliador' : 'Meu perfil de avaliador';
  // Nunca o e-mail: a prévia mostra o que os compradores veem.
  const name = currentUser?.name.trim() || 'Seu nome';

  function content() {
    if (creating) {
      return (
        <InspectorProfileLayout
          key="create"
          labelledBy={TITLE_ID}
          initialValues={EMPTY_PROFILE_VALUES}
          name={name}
          saved={null}
          submitting={create.isPending}
          submitLabel="Criar perfil"
          submittingLabel="Criando…"
          {...formErrors(create.error)}
          onSubmit={(values) =>
            send(() => create.mutate(toCreateProfileBody(values)))
          }
          onInvalid={() => reset(create)}
          onPriceChange={() => {
            if (create.isError) reset(create);
          }}
        />
      );
    }
    // Com o perfil em mãos, o formulário fica: uma busca nova que falha não
    // apaga o que foi digitado.
    if (profile.data) {
      return (
        <EditProfileForm
          key={profile.data.id}
          profile={profile.data}
          submitting={update.isPending}
          error={update.error}
          onSubmit={(body) => send(() => update.mutate(body))}
          onReset={() => {
            if (update.isError) reset(update);
          }}
        />
      );
    }
    if (profile.isPending) return <LoadingState />;
    return (
      <div className="flex flex-col items-start gap-3">
        <p role="alert" className="text-body text-danger">
          {appointmentsErrorMessage(profile.error, LOAD_ERROR)}
        </p>
        <Button
          onClick={() => void profile.refetch()}
          disabled={profile.isFetching}
        >
          Tentar de novo
        </Button>
      </div>
    );
  }

  return (
    <>
      <SiteHeader />
      <main className="mx-auto flex max-w-312 flex-col gap-5 px-6 py-6">
        <div className="flex flex-col gap-1">
          <h1 id={TITLE_ID} className="text-title-1 text-ink">
            {title}
          </h1>
          <p className="text-body text-ink-muted">
            Defina seu preço, sua cidade e o endereço onde você faz as
            avaliações.
          </p>
        </div>
        {creating && (
          <UnverifiedEmailNotice user={currentUser} refused={refused}>
            Só dá para criar o perfil depois da confirmação. Se você já
            confirmou, pode continuar.
          </UnverifiedEmailNotice>
        )}
        {notice && (
          <p
            key={notice.message}
            role={notice.type === 'success' ? 'status' : 'alert'}
            tabIndex={-1}
            ref={focusOnMount}
            className={`rounded-xl p-4 text-body text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary ${
              notice.type === 'success' ? 'bg-verified-soft' : 'bg-warning-soft'
            }`}
          >
            {notice.message}
          </p>
        )}
        {content()}
      </main>
    </>
  );
}
