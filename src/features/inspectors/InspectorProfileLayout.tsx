import { useEffect, useRef, useState, type FormEvent } from 'react';
import { SPECIALTIES, type Specialty } from '../../api/enums';
import { Button } from '../../components/Button';
import { ChipButton } from '../../components/ChipButton';
import { TextAreaField } from '../../components/TextAreaField';
import { TextField } from '../../components/TextField';
import { CITIES } from '../listings/cities';
import {
  validateInspectorProfile,
  validNeighborhood,
  type InspectorProfileFormErrors,
  type InspectorProfileFormValues,
} from './inspectorProfileForm';
import {
  ProfilePreview,
  VERIFICATION_SENTENCE,
  VerificationCard,
} from './InspectorProfileAside';
import { SPECIALTY_LABELS } from './specialtyLabels';

type TextFieldName = Exclude<
  keyof InspectorProfileFormValues,
  'city' | 'specialties'
>;

// Na ordem da tela: o foco vai para o primeiro com erro.
const FIELD_ORDER = [
  'price',
  'city',
  'specialties',
  'bio',
  'street',
  'number',
  'complement',
  'neighborhood',
  'zipCode',
] as const;

interface InspectorProfileLayoutProps {
  /** Id do título da tela, que dá nome ao formulário. */
  labelledBy: string;
  /** Lido só na montagem: mudar depois não altera o que está nos campos. */
  initialValues: InspectorProfileFormValues;
  /** Cidade fora das fixas, que ganha um chip a mais. */
  extraCity?: string;
  /** Nome do cartão da prévia. */
  name: string;
  /** O perfil salvo; null na criação, que ainda não tem selo. */
  saved: { verified: boolean } | null;
  submitting: boolean;
  submitLabel: string;
  submittingLabel: string;
  /** Mensagem do último envio, ou null. */
  errorMessage: string | null;
  /** Mensagem do preço recusado pelo servidor, ou null. */
  priceError: string | null;
  /** Só é chamada com valores que passaram pela validação. */
  onSubmit: (values: InspectorProfileFormValues) => void;
  onInvalid: () => void;
  onPriceChange: () => void;
}

/** O formulário do perfil, com a prévia e o selo ao lado. */
export function InspectorProfileLayout({
  labelledBy,
  initialValues,
  extraCity,
  name,
  saved,
  submitting,
  submitLabel,
  submittingLabel,
  errorMessage,
  priceError,
  onSubmit,
  onInvalid,
  onPriceChange,
}: InspectorProfileLayoutProps) {
  const [values, setValues] = useState(initialValues);
  const [errors, setErrors] = useState<InspectorProfileFormErrors>({});
  const formRef = useRef<HTMLFormElement>(null);
  const cityRef = useRef<HTMLFieldSetElement>(null);
  const specialtiesRef = useRef<HTMLFieldSetElement>(null);
  const cityNames = CITIES.map((city) => city.name);
  if (extraCity !== undefined) cityNames.push(extraCity);

  // O erro do servidor chega depois do envio: leva o foco ao campo, como a
  // validação faz.
  useEffect(() => {
    if (priceError === null) return;
    const field = formRef.current?.elements.namedItem('price');
    if (field instanceof HTMLElement) field.focus();
  }, [priceError]);

  function change<K extends keyof InspectorProfileFormValues>(
    field: K,
    value: InspectorProfileFormValues[K],
  ) {
    setValues((current) => ({ ...current, [field]: value }));
    setErrors((current) => ({ ...current, [field]: undefined }));
    if (field === 'price') onPriceChange();
  }

  function toggle(specialty: Specialty) {
    change(
      'specialties',
      values.specialties.includes(specialty)
        ? values.specialties.filter((item) => item !== specialty)
        : [...values.specialties, specialty],
    );
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting) return;

    const found = validateInspectorProfile(values);
    setErrors(found);
    const firstInvalid = FIELD_ORDER.find((field) => found[field]);
    if (firstInvalid) {
      onInvalid();
      if (firstInvalid === 'city') {
        cityRef.current?.querySelector('button')?.focus();
      } else if (firstInvalid === 'specialties') {
        specialtiesRef.current?.querySelector('button')?.focus();
      } else {
        const field = event.currentTarget.elements.namedItem(firstInvalid);
        if (field instanceof HTMLElement) field.focus();
      }
      return;
    }

    onSubmit(values);
  }

  /** As props comuns de um campo de texto. */
  function bind(field: TextFieldName) {
    return {
      id: `profile-${field}`,
      name: field,
      value: values[field],
      error: errors[field],
      onChange: (event: { target: { value: string } }) =>
        change(field, event.target.value),
    };
  }

  return (
    <div className="flex flex-col gap-6 lg:grid lg:grid-cols-[minmax(0,1fr)_20rem] lg:items-start">
      <form
        ref={formRef}
        noValidate
        aria-labelledby={labelledBy}
        onSubmit={handleSubmit}
        className="min-w-0 rounded-2xl border border-line bg-card p-5"
      >
        {/* min-w-0: o fieldset não encolhe abaixo do conteúdo sem isso. */}
        <fieldset disabled={submitting} className="flex min-w-0 flex-col gap-4">
          <TextField
            label="Preço da avaliação"
            inputMode="decimal"
            help="Você recebe o valor inteiro, direto do comprador."
            {...bind('price')}
            error={errors.price ?? priceError ?? undefined}
          />
          <fieldset
            ref={cityRef}
            aria-describedby={errors.city ? 'profile-city-error' : undefined}
            className="min-w-0"
          >
            <legend className="mb-1.5 text-caption-strong text-ink">
              Cidade que você atende
            </legend>
            <div className="flex flex-wrap gap-2">
              {cityNames.map((city) => (
                <ChipButton
                  key={city}
                  selected={values.city === city}
                  onClick={() => change('city', city)}
                >
                  {city}
                </ChipButton>
              ))}
            </div>
            {errors.city && (
              <p
                id="profile-city-error"
                className="mt-1.5 text-caption text-danger"
              >
                {errors.city}
              </p>
            )}
          </fieldset>
          <fieldset
            ref={specialtiesRef}
            aria-describedby={
              errors.specialties ? 'profile-specialties-error' : undefined
            }
            className="min-w-0"
          >
            <legend className="mb-1.5 text-caption-strong text-ink">
              Especialidades
            </legend>
            <div className="flex flex-wrap gap-2">
              {SPECIALTIES.map((specialty) => (
                <ChipButton
                  key={specialty}
                  selected={values.specialties.includes(specialty)}
                  onClick={() => toggle(specialty)}
                >
                  {SPECIALTY_LABELS[specialty]}
                </ChipButton>
              ))}
            </div>
            {errors.specialties && (
              <p
                id="profile-specialties-error"
                className="mt-1.5 text-caption text-danger"
              >
                {errors.specialties}
              </p>
            )}
          </fieldset>
          <TextAreaField
            label="Sobre você"
            rows={5}
            help="Aparece no seu perfil para os compradores."
            {...bind('bio')}
          />
          <fieldset aria-describedby="profile-address-help" className="min-w-0">
            <legend className="mb-1.5 text-title-3 text-ink">
              Endereço da avaliação
            </legend>
            <p
              id="profile-address-help"
              className="mb-3 text-caption text-ink-muted"
            >
              Só o bairro é público. O endereço completo aparece para o
              comprador e o vendedor depois que a avaliação é confirmada.
            </p>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <TextField label="Rua" {...bind('street')} />
              <TextField label="Número" {...bind('number')} />
              <TextField
                label="Complemento (opcional)"
                {...bind('complement')}
              />
              <TextField label="Bairro" {...bind('neighborhood')} />
              <TextField label="CEP" inputMode="numeric" {...bind('zipCode')} />
            </div>
          </fieldset>
          {errorMessage !== null && (
            <p role="alert" className="text-body text-danger">
              {errorMessage}
            </p>
          )}
          {saved === null && (
            <p className="rounded-xl bg-warning-soft p-3 text-caption text-ink">
              {VERIFICATION_SENTENCE}
            </p>
          )}
          <div>
            <Button type="submit">
              {submitting ? submittingLabel : submitLabel}
            </Button>
          </div>
        </fieldset>
      </form>
      <aside className="flex min-w-0 flex-col gap-5">
        <ProfilePreview
          name={name}
          neighborhood={validNeighborhood(values.neighborhood)}
          verified={saved?.verified ?? false}
          price={values.price}
        />
        {saved !== null && <VerificationCard verified={saved.verified} />}
      </aside>
    </div>
  );
}
