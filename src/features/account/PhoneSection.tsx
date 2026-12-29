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
import { phoneQuery, writeAccountData } from './accountQueries';
import {
  confirmPhoneErrorMessage,
  requestCodeErrorMessage,
} from './phoneErrorMessages';
import { formatPhone, maskPhone, parsePhone } from './phoneForm';
import { useFocusWhenReady } from './useFocusWhenReady';

type Phone = components['schemas']['PhoneResponseDto'];

const TITLE_ID = 'phone-title';
const PHONE_ID = 'phone-number';
const CODE_ID = 'phone-code';
const SWAP_ID = 'phone-swap';

const LOAD_ERROR = 'Não foi possível carregar seu celular. Tente de novo.';
const INVALID_PHONE = 'Informe um celular com DDD (ex.: (15) 99999-1234).';
const INVALID_CODE = 'Digite os 6 números do código.';
const WRONG_CODE = 'Código errado. Confira e tente de novo.';
const EXPIRED_CODE = 'Este código não vale mais. Peça outro.';
const PHONE_TAKEN = 'Este celular já está em uso em outra conta.';
const SMS_CODE = /^\d{6}$/;

/** O número que espera o código, e o que estava confirmado antes dele. */
interface Pending {
  digits: string;
  previousMask: string | null;
}

/** Foco num campo já habilitado, sem esperar outro render. */
function focusNow(id: string) {
  document.getElementById(id)?.focus();
}

/** O celular da conta: pede o código por SMS, confirma e troca. */
export function PhoneSection({
  onRefused,
}: {
  /** O último envio foi recusado por e-mail não confirmado? */
  onRefused: (refused: boolean) => void;
}) {
  const queryClient = useQueryClient();
  const query = useQuery(phoneQuery);
  const [typed, setTyped] = useState('');
  const [swapping, setSwapping] = useState(false);
  const [pending, setPending] = useState<Pending | null>(null);
  const [code, setCode] = useState('');
  const [phoneError, setPhoneError] = useState<string>();
  const [codeError, setCodeError] = useState<string>();
  const [notice, setNotice] = useState<AccountNoticeContent | null>(null);
  // Uma trava para os três envios da parte: o isPending só muda no próximo
  // render.
  const sending = useRef(false);
  const focusWhenReady = useFocusWhenReady();

  async function showConfirmed(phone: Phone) {
    await writeAccountData(queryClient, phoneQuery.queryKey, phone);
    setPending(null);
    setSwapping(false);
    setTyped('');
    setCode('');
    setNotice({ type: 'success', message: 'Celular confirmado.' });
  }

  /** O celular buscado de novo, ou null se a busca falhou. */
  async function fetchPhone(): Promise<Phone | null> {
    const result = await query.refetch();
    return result.isError ? null : (result.data ?? null);
  }

  const request = useMutation({
    retry: false,
    // As variables têm o celular: a mutation sai do cache com a tela.
    gcTime: 0,
    // No modo padrão, offline o envio sairia sozinho quando a rede voltasse.
    networkMode: 'always',
    mutationFn: ({ digits }: { digits: string; resend: boolean }) =>
      unwrap(api.POST('/auth/phone/request', { body: { phone: digits } })),
    onSuccess: (_, { digits, resend }) => {
      onRefused(false);
      setCode('');
      if (resend) {
        setNotice({
          type: 'success',
          message: 'Enviamos outro código. O anterior não vale mais.',
        });
        return;
      }
      setPending({ digits, previousMask: query.data?.phoneMasked ?? null });
      focusWhenReady(CODE_ID);
    },
    onError: async (error, { resend }) => {
      onRefused(hasCode(error, 'EMAIL_NOT_VERIFIED'));
      if (hasCode(error, 'PHONE_ALREADY_CONFIRMED')) {
        const phone = await fetchPhone();
        setPending(null);
        setCode('');
        if (phone !== null && phone.phoneMasked !== null) {
          setSwapping(false);
          setTyped('');
        }
        setNotice({
          type: 'success',
          message: 'Este celular já está confirmado na sua conta.',
        });
      } else if (!resend && hasCode(error, 'VALIDATION_FAILED')) {
        setPhoneError(INVALID_PHONE);
        focusWhenReady(PHONE_ID);
      }
    },
    onSettled: () => {
      sending.current = false;
    },
  });

  const confirm = useMutation({
    retry: false,
    gcTime: 0,
    networkMode: 'always',
    mutationFn: (variables: Pending & { code: string }) =>
      unwrap(
        api.POST('/auth/phone/confirm', { body: { code: variables.code } }),
      ),
    onMutate: () => sessionMarker.get(),
    onSuccess: async (phone, _variables, sentBy) => {
      // A resposta de outra sessão não entra no cache da atual.
      if (sessionMarker.get() !== sentBy) return;
      onRefused(false);
      await showConfirmed(phone);
    },
    onError: async (error, { digits, previousMask }) => {
      onRefused(hasCode(error, 'EMAIL_NOT_VERIFIED'));
      if (hasCode(error, 'PHONE_CODE_INVALID')) {
        setCodeError(WRONG_CODE);
        focusWhenReady(CODE_ID);
      } else if (hasCode(error, 'PHONE_CODE_EXPIRED')) {
        // A confirmação anterior pode ter valido sem a resposta chegar: o
        // número pendente agora é o confirmado, e antes não era.
        const phone = await fetchPhone();
        const mask = maskPhone(digits);
        if (phone?.phoneMasked === mask && previousMask !== mask) {
          confirm.reset();
          await showConfirmed(phone);
          return;
        }
        setCodeError(EXPIRED_CODE);
        focusWhenReady(CODE_ID);
      } else if (hasCode(error, 'PHONE_ALREADY_REGISTERED')) {
        setPending(null);
        setCode('');
        setPhoneError(PHONE_TAKEN);
        focusWhenReady(PHONE_ID);
      }
    },
    onSettled: () => {
      sending.current = false;
    },
  });

  const busy = request.isPending || confirm.isPending;

  /** Tira o aviso e os erros do que veio antes. */
  function clearFeedback() {
    setNotice(null);
    setPhoneError(undefined);
    setCodeError(undefined);
    request.reset();
    confirm.reset();
  }

  function requestCode(digits: string, resend: boolean) {
    if (sending.current) return;
    sending.current = true;
    clearFeedback();
    request.mutate({ digits, resend });
  }

  function handleSend(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const digits = parsePhone(typed);
    if (digits === null) {
      clearFeedback();
      setPhoneError(INVALID_PHONE);
      focusNow(PHONE_ID);
      return;
    }
    requestCode(digits, false);
  }

  function handleConfirm(event: FormEvent<HTMLFormElement>, waiting: Pending) {
    event.preventDefault();
    if (sending.current) return;
    const smsCode = code.trim();
    if (!SMS_CODE.test(smsCode)) {
      clearFeedback();
      setCodeError(INVALID_CODE);
      focusNow(CODE_ID);
      return;
    }
    sending.current = true;
    clearFeedback();
    confirm.mutate({ ...waiting, code: smsCode });
  }

  function changeNumber() {
    clearFeedback();
    setPending(null);
    setCode('');
    focusWhenReady(PHONE_ID);
  }

  function swap() {
    clearFeedback();
    setSwapping(true);
    setTyped('');
    focusWhenReady(PHONE_ID);
  }

  function cancel() {
    clearFeedback();
    setSwapping(false);
    setTyped('');
    focusWhenReady(SWAP_ID);
  }

  // O erro do pedido que já virou erro de campo ou aviso não se repete.
  const requestFailed =
    request.isError &&
    !hasCode(request.error, 'PHONE_ALREADY_CONFIRMED') &&
    !(!request.variables.resend && hasCode(request.error, 'VALIDATION_FAILED'));
  const confirmFailed =
    confirm.isError &&
    !hasCode(confirm.error, 'PHONE_CODE_INVALID') &&
    !hasCode(confirm.error, 'PHONE_CODE_EXPIRED') &&
    !hasCode(confirm.error, 'PHONE_ALREADY_REGISTERED');

  function failureMessage() {
    let message: string | null = null;
    if (confirmFailed) message = confirmPhoneErrorMessage(confirm.error);
    else if (requestFailed) message = requestCodeErrorMessage(request.error);
    return (
      message !== null && (
        <p role="alert" className="text-body text-danger">
          {message}
        </p>
      )
    );
  }

  function codeForm(waiting: Pending) {
    return (
      <form
        method="post"
        noValidate
        aria-labelledby={TITLE_ID}
        onSubmit={(event) => handleConfirm(event, waiting)}
        className="flex flex-col gap-4"
      >
        <p className="text-body text-ink">
          Enviamos um código por SMS para {formatPhone(waiting.digits)}. Ele
          vale por 10 minutos.
        </p>
        <TextField
          id={CODE_ID}
          label="Código de 6 números"
          name="code"
          inputMode="numeric"
          autoComplete="one-time-code"
          required
          disabled={busy}
          error={codeError}
          value={code}
          onChange={(event) => {
            setCode(event.target.value);
            setCodeError(undefined);
          }}
        />
        {failureMessage()}
        <Button type="submit" disabled={busy}>
          {confirm.isPending ? 'Confirmando…' : 'Confirmar'}
        </Button>
        <div className="flex flex-wrap gap-3">
          <Button
            variant="secondary"
            onClick={() => requestCode(waiting.digits, true)}
            disabled={busy}
          >
            {request.isPending ? 'Enviando…' : 'Enviar outro código'}
          </Button>
          <Button variant="secondary" onClick={changeNumber} disabled={busy}>
            Mudar o número
          </Button>
        </div>
      </form>
    );
  }

  function numberForm(hasPhone: boolean) {
    return (
      <form
        method="post"
        noValidate
        aria-labelledby={TITLE_ID}
        onSubmit={handleSend}
        className="flex flex-col gap-4"
      >
        {hasPhone && (
          <p className="text-body text-ink-muted">
            O número atual continua valendo até você confirmar o novo.
          </p>
        )}
        <TextField
          id={PHONE_ID}
          label="Celular com DDD"
          help="Ex.: (15) 99999-1234"
          name="phone"
          type="tel"
          autoComplete="tel-national"
          required
          disabled={busy}
          error={phoneError}
          value={typed}
          onChange={(event) => {
            setTyped(event.target.value);
            // O que foi digitado segura o formulário, mesmo apagado depois:
            // uma busca nova que traz um celular não o tira da tela.
            setSwapping(true);
            setPhoneError(undefined);
          }}
        />
        {failureMessage()}
        <Button type="submit" disabled={busy}>
          {request.isPending ? 'Enviando…' : 'Enviar código'}
        </Button>
        {hasPhone && (
          <Button variant="secondary" onClick={cancel} disabled={busy}>
            Cancelar
          </Button>
        )}
      </form>
    );
  }

  const data = query.data;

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
    if (pending) return codeForm(pending);
    if (swapping || data.phoneMasked === null) {
      return numberForm(data.phoneMasked !== null);
    }
    return (
      <div className="flex flex-col items-start gap-3">
        <p className="text-body-strong text-ink">{data.phoneMasked}</p>
        <span className="inline-flex rounded-full bg-verified-soft px-2.5 py-0.5 text-caption-strong text-verified-dark">
          Confirmado
        </span>
        <Button id={SWAP_ID} variant="secondary" onClick={swap}>
          Trocar celular
        </Button>
      </div>
    );
  }

  return (
    <AccountCard titleId={TITLE_ID} title="Celular">
      {notice && <AccountNotice key={notice.message} {...notice} />}
      {content()}
    </AccountCard>
  );
}
