import { useRef, useState, type FormEvent } from 'react';
import { FUEL_TYPES, TRANSMISSIONS } from '../../api/enums';
import { Button } from '../../components/Button';
import { ChipButton } from '../../components/ChipButton';
import { SelectField } from '../../components/SelectField';
import { TextAreaField } from '../../components/TextAreaField';
import { TextField } from '../../components/TextField';
import { CITIES } from './cities';
import {
  autoTitle,
  validateListing,
  type ListingFormErrors,
  type ListingFormValues,
} from './listingForm';
import { ListingPreview } from './ListingPreview';
import { fuelLabel, transmissionLabel } from './vehicleLabels';

const TIPS_ID = 'listing-form-tips';

// Na ordem da tela: o foco vai para o primeiro com erro.
const FIELD_ORDER = [
  'brand',
  'model',
  'title',
  'year',
  'mileage',
  'transmission',
  'fuel',
  'price',
  'city',
  'description',
] as const;

function Tips() {
  return (
    <section
      aria-labelledby={TIPS_ID}
      className="flex flex-col gap-2 rounded-2xl border border-line bg-card p-5"
    >
      <h2 id={TIPS_ID} className="text-title-3 text-ink">
        Dicas para vender mais rápido
      </h2>
      <ul className="flex list-disc flex-col gap-1 pl-5 text-body text-ink-muted">
        <li>Conte revisões, troca de peças e detalhes de lataria.</li>
        <li>
          Carro com avaliação inspira confiança: aprove os pedidos de avaliação
          dos compradores.
        </li>
      </ul>
    </section>
  );
}

interface ListingFormLayoutProps {
  /** Id do título da tela, que dá nome ao formulário. */
  labelledBy: string;
  /** Lido só na montagem: mudar depois não altera o que está nos campos. */
  initialValues: ListingFormValues;
  /** Preencher o título com "marca modelo" até a pessoa mexer nele. */
  autoFillTitle: boolean;
  /** Cidade fora das fixas, que ganha um chip a mais. */
  extraCity?: string;
  /** Capa atual do anúncio, para a prévia. Um anúncio novo não tem. */
  coverUrl?: string;
  submitting: boolean;
  submitLabel: string;
  submittingLabel: string;
  /** Mensagem do último envio, ou null. */
  errorMessage: string | null;
  /** Só é chamada com valores que passaram pela validação. */
  onSubmit: (values: ListingFormValues) => void;
  onInvalid: () => void;
  onCancel: () => void;
}

/** O formulário de anúncio, com a prévia e as dicas ao lado. */
export function ListingFormLayout({
  labelledBy,
  initialValues,
  autoFillTitle,
  extraCity,
  coverUrl,
  submitting,
  submitLabel,
  submittingLabel,
  errorMessage,
  onSubmit,
  onInvalid,
  onCancel,
}: ListingFormLayoutProps) {
  const [values, setValues] = useState(initialValues);
  const [errors, setErrors] = useState<ListingFormErrors>({});
  // Depois que a pessoa mexe no título, ele não é mais preenchido sozinho.
  const [titleEdited, setTitleEdited] = useState(false);
  const cityRef = useRef<HTMLFieldSetElement>(null);
  const cityNames = CITIES.map((city) => city.name);
  if (extraCity !== undefined) cityNames.push(extraCity);

  function handleChange(field: keyof ListingFormValues, value: string) {
    const fillsTitle =
      autoFillTitle && !titleEdited && (field === 'brand' || field === 'model');
    if (field === 'title') setTitleEdited(true);
    setValues((current) => {
      const next = { ...current, [field]: value };
      if (fillsTitle) next.title = autoTitle(next.brand, next.model);
      return next;
    });
    setErrors((current) => ({
      ...current,
      [field]: undefined,
      ...(fillsTitle && { title: undefined }),
    }));
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting) return;

    const found = validateListing(values, new Date().getFullYear());
    setErrors(found);
    const firstInvalid = FIELD_ORDER.find((field) => found[field]);
    if (firstInvalid) {
      onInvalid();
      if (firstInvalid === 'city') {
        cityRef.current?.querySelector('button')?.focus();
      } else {
        const field = event.currentTarget.elements.namedItem(firstInvalid);
        if (field instanceof HTMLElement) field.focus();
      }
      return;
    }

    onSubmit(values);
  }

  /** As props comuns de um campo. */
  function bind(field: keyof ListingFormValues) {
    return {
      id: `listing-${field}`,
      name: field,
      value: values[field],
      error: errors[field],
      onChange: (event: { target: { value: string } }) =>
        handleChange(field, event.target.value),
    };
  }

  return (
    <div className="flex flex-col gap-6 lg:grid lg:grid-cols-[minmax(0,1fr)_20rem] lg:items-start">
      <form
        noValidate
        aria-labelledby={labelledBy}
        onSubmit={handleSubmit}
        className="min-w-0 rounded-2xl border border-line bg-card p-5"
      >
        {/* min-w-0: o fieldset não encolhe abaixo do conteúdo sem isso. */}
        <fieldset disabled={submitting} className="flex min-w-0 flex-col gap-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <TextField label="Marca" {...bind('brand')} />
            <TextField label="Modelo" {...bind('model')} />
          </div>
          <TextField label="Título do anúncio" {...bind('title')} />
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <TextField label="Ano" inputMode="numeric" {...bind('year')} />
            <TextField
              label="Quilometragem"
              inputMode="numeric"
              {...bind('mileage')}
            />
            <SelectField label="Câmbio" {...bind('transmission')}>
              <option value="">Selecione</option>
              {TRANSMISSIONS.map((value) => (
                <option key={value} value={value}>
                  {transmissionLabel(value)}
                </option>
              ))}
            </SelectField>
            <SelectField label="Combustível" {...bind('fuel')}>
              <option value="">Selecione</option>
              {FUEL_TYPES.map((value) => (
                <option key={value} value={value}>
                  {fuelLabel(value)}
                </option>
              ))}
            </SelectField>
          </div>
          <TextField label="Preço" inputMode="decimal" {...bind('price')} />
          <fieldset
            ref={cityRef}
            aria-describedby={
              errors.city ? 'listing-city-error' : 'listing-city-help'
            }
            className="min-w-0"
          >
            <legend className="mb-1.5 text-caption-strong text-ink">
              Cidade
            </legend>
            <div className="flex flex-wrap gap-2">
              {cityNames.map((name) => (
                <ChipButton
                  key={name}
                  selected={values.city === name}
                  onClick={() => handleChange('city', name)}
                >
                  {name}
                </ChipButton>
              ))}
            </div>
            {errors.city ? (
              <p
                id="listing-city-error"
                className="mt-1.5 text-caption text-danger"
              >
                {errors.city}
              </p>
            ) : (
              <p
                id="listing-city-help"
                className="mt-1.5 text-caption text-ink-muted"
              >
                Por enquanto, Boituva e cidades vizinhas.
              </p>
            )}
          </fieldset>
          <TextAreaField
            label="Descrição"
            rows={6}
            help="Seja honesto: o avaliador vai conferir o carro."
            {...bind('description')}
          />
          {errorMessage !== null && (
            <p role="alert" className="text-body text-danger">
              {errorMessage}
            </p>
          )}
          <div className="flex flex-wrap gap-3">
            <Button type="submit">
              {submitting ? submittingLabel : submitLabel}
            </Button>
            <Button variant="secondary" onClick={onCancel}>
              Cancelar
            </Button>
          </div>
        </fieldset>
      </form>
      <aside className="flex min-w-0 flex-col gap-5">
        <ListingPreview values={values} coverUrl={coverUrl} />
        <Tips />
      </aside>
    </div>
  );
}
