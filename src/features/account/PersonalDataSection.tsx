import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useRef, useState, type FormEvent } from 'react';
import { api, unwrap } from '../../api/client';
import { hasCode } from '../../api/errors';
import type { components } from '../../api/schema';
import { sessionMarker } from '../../api/sessionMarker';
import { Button } from '../../components/Button';
import { LoadingState } from '../../components/LoadingState';
import { TextField } from '../../components/TextField';
import {
  AccountCard,
  AccountLoadError,
  AccountNotice,
  type AccountNoticeContent,
} from './accountParts';
import { personalDataQuery, writeAccountData } from './accountQueries';
import { accountSendErrorMessage } from './accountSendErrorMessage';
import {
  formatCpf,
  formatIsoDate,
  parseBirthDate,
  parseCpf,
} from './personalDataForm';
import { useFocusWhenReady } from './useFocusWhenReady';

type SaveBody = components['schemas']['SavePersonalDataDto'];

const TITLE_ID = 'personal-data-title';
const CPF_ID = 'personal-data-cpf';
const BIRTH_DATE_ID = 'personal-data-birth-date';
const FIX_ID = 'personal-data-fix';

const LOAD_ERROR = 'Não foi possível carregar seus dados. Tente de novo.';
const INVALID_CPF = 'Informe um CPF válido.';
const INVALID_DATE = 'Informe uma data válida (ex.: 20/05/1990).';
const CPF_TAKEN = 'Este CPF já está em uso em outra conta.';
const UNDERAGE = 'É preciso ter 18 anos ou mais.';
const CHECK_DATA = 'Confira o CPF e a data de nascimento.';
const GENERIC = 'Não foi possível salvar os dados. Tente de novo.';

interface Values {
  cpf: string;
  birthDate: string;
}

type Errors = Partial<Values>;

const EMPTY: Values = { cpf: '', birthDate: '' };

/**
 * O CPF e a data de nascimento: salvos uma vez, depois de uma conferência,
 * porque o site não deixa mudar.
 */
export function PersonalDataSection({
  onRefused,
}: {
  /** O último envio foi recusado por e-mail não confirmado? */
  onRefused: (refused: boolean) => void;
}) {
  const queryClient = useQueryClient();
  const query = useQuery(personalDataQuery);
  const [values, setValues] = useState<Values>(EMPTY);
  const [errors, setErrors] = useState<Errors>({});
  // O corpo que a pessoa está conferindo; null no formulário.
  const [reviewing, setReviewing] = useState<SaveBody | null>(null);
  const [notice, setNotice] = useState<AccountNoticeContent | null>(null);
  // O isPending só muda no próximo render: sem esta trava, dois submits
  // seguidos fariam dois POST.
  const sending = useRef(false);
  const focusWhenReady = useFocusWhenReady();

  function backToForm(invalid: Errors, fieldId: string) {
    setReviewing(null);
    setErrors(invalid);
    focusWhenReady(fieldId);
  }

  const save = useMutation({
    retry: false,
    // As variables têm o CPF: a mutation sai do cache com a tela.
    gcTime: 0,
    // No modo padrão, offline o envio sairia sozinho quando a rede voltasse.
    networkMode: 'always',
    mutationFn: (body: SaveBody) =>
      unwrap(api.POST('/auth/personal-data', { body })),
    // A sessão de quem enviou: a resposta pode chegar depois de outro login.
    onMutate: () => sessionMarker.get(),
    onSuccess: async (data, _body, sentBy) => {
      // A chave da consulta não diz de quem é o dado: a resposta de outra
      // sessão escreveria no cache da atual.
      if (sessionMarker.get() !== sentBy) return;
      onRefused(false);
      await writeAccountData(queryClient, personalDataQuery.queryKey, data);
      setValues(EMPTY);
      setReviewing(null);
      setNotice({ type: 'success', message: 'Dados salvos.' });
    },
    onError: (error) => {
      onRefused(hasCode(error, 'EMAIL_NOT_VERIFIED'));
      if (hasCode(error, 'CPF_ALREADY_REGISTERED')) {
        backToForm({ cpf: CPF_TAKEN }, CPF_ID);
      } else if (hasCode(error, 'UNDERAGE')) {
        backToForm({ birthDate: UNDERAGE }, BIRTH_DATE_ID);
      } else if (hasCode(error, 'VALIDATION_FAILED')) {
        setReviewing(null);
        setNotice({ type: 'error', message: CHECK_DATA });
      } else if (hasCode(error, 'PERSONAL_DATA_ALREADY_SAVED')) {
        setValues(EMPTY);
        setReviewing(null);
        setNotice({
          type: 'success',
          message: 'Seus dados já estavam salvos.',
        });
        // reset, e não invalidate: o "sem dados" guardado não vale mais, e uma
        // busca que falha mostra o erro de carregar.
        return queryClient.resetQueries({
          queryKey: personalDataQuery.queryKey,
        });
      }
    },
    onSettled: () => {
      sending.current = false;
    },
  });

  function change(field: keyof Values, value: string) {
    setValues((current) => ({ ...current, [field]: value }));
    setErrors((current) => ({ ...current, [field]: undefined }));
  }

  function handleContinue(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setNotice(null);
    save.reset();
    const cpf = parseCpf(values.cpf);
    const birthDate = parseBirthDate(values.birthDate);
    if (cpf === null || birthDate === null) {
      setErrors({
        cpf: cpf === null ? INVALID_CPF : undefined,
        birthDate: birthDate === null ? INVALID_DATE : undefined,
      });
      focusWhenReady(cpf === null ? CPF_ID : BIRTH_DATE_ID);
      return;
    }
    setErrors({});
    setReviewing({ cpf, birthDate });
    focusWhenReady(FIX_ID);
  }

  function handleSave(event: FormEvent<HTMLFormElement>, body: SaveBody) {
    event.preventDefault();
    if (sending.current) return;
    sending.current = true;
    setNotice(null);
    save.mutate(body);
  }

  function fix() {
    save.reset();
    setReviewing(null);
    focusWhenReady(CPF_ID);
  }

  const data = query.data;
  const saved = data !== undefined && data.cpfMasked !== null;

  function content() {
    // Com o dado em mãos, a parte fica: uma busca nova que falha não apaga o
    // que foi digitado.
    if (data === undefined) {
      return query.isPending ? (
        <LoadingState />
      ) : (
        <AccountLoadError
          message={LOAD_ERROR}
          retrying={query.isFetching}
          onRetry={() => void query.refetch()}
        />
      );
    }
    if (saved) {
      return (
        <>
          <p className="text-body text-ink">CPF: {data.cpfMasked}</p>
          {data.birthDate !== null && (
            <p className="text-body text-ink">
              Nascimento: {formatIsoDate(data.birthDate)}
            </p>
          )}
          <p className="text-caption text-ink-muted">
            Estes dados não podem ser mudados pelo site.
          </p>
        </>
      );
    }
    if (reviewing) {
      return (
        <form
          method="post"
          noValidate
          aria-labelledby={TITLE_ID}
          onSubmit={(event) => handleSave(event, reviewing)}
          className="flex flex-col gap-3"
        >
          <p className="text-body text-ink">
            Confira antes de salvar. Depois, não dá para mudar pelo site.
          </p>
          <p className="text-body-strong text-ink">
            CPF: {formatCpf(reviewing.cpf)}
          </p>
          <p className="text-body-strong text-ink">
            Nascimento: {formatIsoDate(reviewing.birthDate)}
          </p>
          {save.isError && (
            <p role="alert" className="text-body text-danger">
              {accountSendErrorMessage(save.error, GENERIC)}
            </p>
          )}
          <div className="flex flex-wrap gap-3">
            <Button
              id={FIX_ID}
              variant="secondary"
              onClick={fix}
              disabled={save.isPending}
            >
              Corrigir
            </Button>
            <Button type="submit" disabled={save.isPending}>
              {save.isPending ? 'Salvando…' : 'Salvar'}
            </Button>
          </div>
        </form>
      );
    }
    return (
      <form
        method="post"
        noValidate
        aria-labelledby={TITLE_ID}
        onSubmit={handleContinue}
        className="flex flex-col gap-4"
      >
        <TextField
          id={CPF_ID}
          label="CPF"
          help="Só os números ou 000.000.000-00"
          name="cpf"
          inputMode="numeric"
          autoComplete="off"
          required
          disabled={save.isPending}
          error={errors.cpf}
          value={values.cpf}
          onChange={(event) => change('cpf', event.target.value)}
        />
        <TextField
          id={BIRTH_DATE_ID}
          label="Data de nascimento"
          help="Só os números ou dd/mm/aaaa"
          name="birthDate"
          inputMode="numeric"
          autoComplete="off"
          required
          disabled={save.isPending}
          error={errors.birthDate}
          value={values.birthDate}
          onChange={(event) => change('birthDate', event.target.value)}
        />
        <Button type="submit" disabled={save.isPending}>
          Continuar
        </Button>
      </form>
    );
  }

  return (
    <AccountCard titleId={TITLE_ID} title="CPF e nascimento">
      {notice && (notice.type === 'error' || saved) && (
        <AccountNotice key={notice.message} {...notice} />
      )}
      {content()}
    </AccountCard>
  );
}
