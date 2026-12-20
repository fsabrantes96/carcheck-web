import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useRef, useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router';
import { api, unwrap } from '../api/client';
import { FUEL_TYPES, TRANSMISSIONS } from '../api/enums';
import type { components } from '../api/schema';
import { Button } from '../components/Button';
import { ChipButton } from '../components/ChipButton';
import { SelectField } from '../components/SelectField';
import { SiteHeader } from '../components/SiteHeader';
import { TextAreaField } from '../components/TextAreaField';
import { TextField } from '../components/TextField';
import { CITIES } from '../features/listings/cities';
import { createListingErrorMessage } from '../features/listings/createListingErrorMessage';
import {
  autoTitle,
  toCreateListingBody,
  validateListing,
  type ListingFormErrors,
  type ListingFormValues,
} from '../features/listings/listingForm';
import { ListingPreview } from '../features/listings/ListingPreview';
import {
  MY_LISTINGS_PATH,
  PUBLISHED_STATE,
} from '../features/listings/myListingsPaths';
import { myListingsQuery } from '../features/listings/myListingsQuery';
import {
  fuelLabel,
  transmissionLabel,
} from '../features/listings/vehicleLabels';

type CreateListingDto = components['schemas']['CreateListingDto'];

const TITLE_ID = 'new-listing-title';
const TIPS_ID = 'new-listing-tips';

const EMPTY: ListingFormValues = {
  brand: '',
  model: '',
  title: '',
  year: '',
  mileage: '',
  transmission: '',
  fuel: '',
  price: '',
  city: '',
  description: '',
};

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

function Trail() {
  return (
    <nav aria-label="Trilha" className="text-caption text-ink-muted">
      <ol className="flex flex-wrap items-baseline gap-x-2">
        <li>
          <Link
            to={MY_LISTINGS_PATH}
            className="underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
          >
            Meus anúncios
          </Link>
        </li>
        <li aria-hidden="true">›</li>
        <li aria-current="page">Novo anúncio</li>
      </ol>
    </nav>
  );
}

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

/** Formulário de anúncio novo (exige login). Sem rascunho. */
export function NewListingPage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [values, setValues] = useState(EMPTY);
  const [errors, setErrors] = useState<ListingFormErrors>({});
  // Depois que a pessoa mexe no título, ele não é mais preenchido sozinho.
  const [titleEdited, setTitleEdited] = useState(false);
  const cityRef = useRef<HTMLFieldSetElement>(null);
  // O isPending só muda no próximo render: sem esta trava, dois submits
  // seguidos publicariam o anúncio duas vezes.
  const sending = useRef(false);

  const create = useMutation({
    retry: false,
    gcTime: 0,
    // No modo padrão, offline o envio ficaria pausado e sairia sozinho depois.
    networkMode: 'always',
    mutationFn: (body: CreateListingDto) =>
      unwrap(api.POST('/listings', { body })),
    // Aqui, e não no mutate: vale mesmo para quem saiu da tela.
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: myListingsQuery().queryKey }),
    onError: () => {
      sending.current = false;
    },
  });

  const submitting = create.isPending || create.isSuccess;

  function handleChange(field: keyof ListingFormValues, value: string) {
    const fillsTitle = !titleEdited && (field === 'brand' || field === 'model');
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
    if (submitting || sending.current) return;

    const found = validateListing(values, new Date().getFullYear());
    setErrors(found);
    const firstInvalid = FIELD_ORDER.find((field) => found[field]);
    if (firstInvalid) {
      // O erro do envio anterior não vale para o que foi corrigido.
      create.reset();
      if (firstInvalid === 'city') {
        cityRef.current?.querySelector('button')?.focus();
      } else {
        const field = event.currentTarget.elements.namedItem(firstInvalid);
        if (field instanceof HTMLElement) field.focus();
      }
      return;
    }

    sending.current = true;
    create.mutate(toCreateListingBody(values), {
      // Aqui, e não no useMutation: este só roda com a tela montada, então
      // quem saiu dela durante o envio não é levado para a lista.
      onSuccess: () => {
        void navigate(MY_LISTINGS_PATH, {
          replace: true,
          state: PUBLISHED_STATE,
        });
      },
    });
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
    <>
      <SiteHeader />
      <main className="mx-auto flex max-w-312 flex-col gap-5 px-6 py-6">
        <Trail />
        <h1 id={TITLE_ID} className="text-title-1 text-ink">
          Novo anúncio
        </h1>
        <div className="flex flex-col gap-6 lg:grid lg:grid-cols-[minmax(0,1fr)_20rem] lg:items-start">
          <form
            noValidate
            aria-labelledby={TITLE_ID}
            onSubmit={handleSubmit}
            className="min-w-0 rounded-2xl border border-line bg-card p-5"
          >
            {/* min-w-0: o fieldset não encolhe abaixo do conteúdo sem isso. */}
            <fieldset
              disabled={submitting}
              className="flex min-w-0 flex-col gap-4"
            >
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
                  {CITIES.map((city) => (
                    <ChipButton
                      key={city.slug}
                      selected={values.city === city.name}
                      onClick={() => handleChange('city', city.name)}
                    >
                      {city.name}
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
              {create.isError && (
                <p role="alert" className="text-body text-danger">
                  {createListingErrorMessage(create.error)}
                </p>
              )}
              <div className="flex flex-wrap gap-3">
                <Button type="submit">
                  {submitting ? 'Publicando…' : 'Publicar anúncio'}
                </Button>
                <Button
                  variant="secondary"
                  onClick={() => void navigate(MY_LISTINGS_PATH)}
                >
                  Cancelar
                </Button>
              </div>
            </fieldset>
          </form>
          <aside className="flex min-w-0 flex-col gap-5">
            <ListingPreview values={values} />
            <Tips />
          </aside>
        </div>
      </main>
    </>
  );
}
