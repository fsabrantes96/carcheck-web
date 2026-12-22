import { useId, useRef, useState, type FormEvent } from 'react';
import {
  INSPECTION_ITEMS,
  INSPECTION_RESULTS,
  type InspectionItem,
  type InspectionResult,
} from '../../api/enums';
import { Button } from '../../components/Button';
import { ChipButton } from '../../components/ChipButton';
import { TextAreaField } from '../../components/TextAreaField';
import { focusOnMount } from '../appointments/focusOnMount';
import { SCHEDULE_TIME_ZONE } from '../appointments/scheduleTimeZone';
import { formatSlotWhenWithMonth } from '../inspectors/slotFormat';
import type { InspectorAppointment } from './reportAccess';
import { ITEM_LABELS, RESULT_LABELS } from './inspectionLabels';
import {
  EMPTY_REPORT_VALUES,
  firstReportError,
  toReportBody,
  validateReport,
  type ReportFocusTarget,
  type ReportFormErrors,
  type ReportFormValues,
  type ReportItemErrors,
} from './reportForm';
import { useSendReport } from './useSendReport';

const QUESTION =
  'Quer mesmo enviar o laudo? Depois de enviado, ele não pode ser alterado.';
const WARNING = 'Depois de enviado, o laudo não pode ser alterado.';
const CONCLUSION_HELP =
  'Resumo da avaliação, de 20 a 2000 caracteres. O comprador e o vendedor também leem.';

/** Uma linha do cartão "Avaliação". */
function SummaryLine({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex flex-col gap-0.5">
      <dt className="text-caption text-ink-muted">{label}</dt>
      <dd className="text-body text-ink [overflow-wrap:anywhere]">{value}</dd>
    </div>
  );
}

/** Tira do item os erros dos campos dados. */
function withoutErrors(
  errors: ReportFormErrors,
  item: InspectionItem,
  fields: (keyof ReportItemErrors)[],
): ReportFormErrors {
  const found = errors.items[item];
  if (found === undefined) return errors;
  const kept: ReportItemErrors = {};
  if (found.result !== undefined && !fields.includes('result')) {
    kept.result = found.result;
  }
  if (found.note !== undefined && !fields.includes('note')) {
    kept.note = found.note;
  }
  const items = { ...errors.items };
  if (kept.result === undefined && kept.note === undefined) delete items[item];
  else items[item] = kept;
  return { ...errors, items };
}

interface ReportFormLayoutProps {
  appointment: InspectorAppointment;
  /** Id do título da tela, que dá nome ao formulário. */
  labelledBy: string;
  /** Roda com o laudo aceito, e só com a tela montada. */
  onSent: () => void;
}

/**
 * O formulário do laudo, com o cartão da avaliação e o envio ao lado. Os
 * campos são do formulário e nunca são relidos do agendamento: uma busca nova
 * não apaga o que foi digitado.
 */
export function ReportFormLayout({
  appointment,
  labelledBy,
  onSent,
}: ReportFormLayoutProps) {
  const [values, setValues] = useState<ReportFormValues>(EMPTY_REPORT_VALUES);
  const [errors, setErrors] = useState<ReportFormErrors>({ items: {} });
  const formRef = useRef<HTMLFormElement>(null);
  const questionId = useId();
  const report = useSendReport(appointment.id);
  // Na confirmação e no envio, os campos ficam visíveis e desabilitados.
  const locked = report.phase !== 'editing';
  const sending = report.phase === 'sending';

  function setResult(item: InspectionItem, result: InspectionResult) {
    setValues((current) => ({
      ...current,
      items: { ...current.items, [item]: { ...current.items[item], result } },
    }));
    setErrors((current) => withoutErrors(current, item, ['result', 'note']));
  }

  function setNote(item: InspectionItem, note: string) {
    setValues((current) => ({
      ...current,
      items: { ...current.items, [item]: { ...current.items[item], note } },
    }));
    setErrors((current) => withoutErrors(current, item, ['note']));
  }

  function setConclusion(conclusion: string) {
    setValues((current) => ({ ...current, conclusion }));
    setErrors((current) => ({ ...current, conclusion: undefined }));
  }

  function focusOn(target: ReportFocusTarget) {
    const form = formRef.current;
    if (form === null) return;
    if (target.field === 'result') {
      form
        .querySelector<HTMLElement>(`#report-item-${target.item} button`)
        ?.focus();
      return;
    }
    const name = target.field === 'note' ? `note-${target.item}` : 'conclusion';
    const field = form.elements.namedItem(name);
    if (field instanceof HTMLElement) field.focus();
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (locked) return;
    const found = validateReport(values);
    setErrors(found);
    const target = firstReportError(found);
    if (target !== null) {
      focusOn(target);
      return;
    }
    report.ask();
  }

  return (
    <form
      ref={formRef}
      noValidate
      aria-labelledby={labelledBy}
      onSubmit={handleSubmit}
      className="flex flex-col gap-6 lg:grid lg:grid-cols-[minmax(0,1fr)_20rem] lg:items-start"
    >
      {/* Só os campos ficam no fieldset desabilitado: os botões da confirmação
          ficam de fora, senão não clicariam. min-w-0: o fieldset não encolhe
          abaixo do conteúdo sem isso. */}
      <fieldset
        disabled={locked}
        className="flex min-w-0 flex-col gap-5 rounded-2xl border border-line bg-card p-5"
      >
        {INSPECTION_ITEMS.map((item) => {
          const current = values.items[item];
          const found = errors.items[item];
          const resultErrorId = `report-${item}-result-error`;
          const mustExplain =
            current.result === 'ATTENTION' || current.result === 'PROBLEM';
          return (
            <fieldset
              key={item}
              id={`report-item-${item}`}
              aria-describedby={
                found?.result === undefined ? undefined : resultErrorId
              }
              className="min-w-0"
            >
              <legend className="mb-1.5 text-title-3 text-ink">
                {ITEM_LABELS[item]}
              </legend>
              <div className="flex flex-wrap gap-2">
                {INSPECTION_RESULTS.map((result) => (
                  <ChipButton
                    key={result}
                    selected={current.result === result}
                    onClick={() => setResult(item, result)}
                  >
                    {RESULT_LABELS[result]}
                  </ChipButton>
                ))}
              </div>
              {found?.result !== undefined && (
                <p
                  id={resultErrorId}
                  className="mt-1.5 text-caption text-danger"
                >
                  {found.result}
                </p>
              )}
              <div className="mt-3">
                <TextAreaField
                  id={`report-${item}-note`}
                  name={`note-${item}`}
                  label="Observação"
                  rows={2}
                  value={current.note}
                  help={
                    mustExplain
                      ? 'Obrigatória: conte o que você viu.'
                      : 'Opcional.'
                  }
                  error={found?.note}
                  onChange={(event) => setNote(item, event.target.value)}
                />
              </div>
            </fieldset>
          );
        })}
        <TextAreaField
          id="report-conclusion"
          name="conclusion"
          label="Parecer geral"
          rows={5}
          value={values.conclusion}
          help={CONCLUSION_HELP}
          error={errors.conclusion}
          onChange={(event) => setConclusion(event.target.value)}
        />
      </fieldset>

      <aside className="flex min-w-0 flex-col gap-5 lg:sticky lg:top-6">
        <section
          aria-labelledby="report-summary-title"
          className="flex flex-col gap-3 rounded-2xl border border-line bg-card p-6"
        >
          <h2 id="report-summary-title" className="text-title-2 text-ink">
            Avaliação
          </h2>
          <dl className="flex flex-col gap-3">
            <SummaryLine label="Carro" value={appointment.listing.title} />
            <SummaryLine label="Comprador" value={appointment.buyer.name} />
            <SummaryLine label="Vendedor" value={appointment.seller.name} />
            <SummaryLine
              label="Quando"
              value={formatSlotWhenWithMonth(
                appointment.startsAt,
                SCHEDULE_TIME_ZONE,
              )}
            />
          </dl>
        </section>
        <p className="rounded-xl bg-warning-soft p-3 text-caption text-ink">
          {WARNING}
        </p>
        {report.errorMessage !== null && (
          <p
            role="alert"
            tabIndex={-1}
            ref={focusOnMount}
            className="text-body text-danger focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
          >
            {report.errorMessage}
          </p>
        )}
        {report.phase === 'editing' ? (
          <div>
            <Button type="submit" autoFocus={report.kept}>
              Enviar laudo
            </Button>
          </div>
        ) : (
          <div className="flex flex-col gap-3">
            <p id={questionId} className="text-body text-ink">
              {QUESTION}
            </p>
            <div className="flex flex-wrap gap-2">
              <Button
                variant="secondary"
                autoFocus
                aria-describedby={questionId}
                disabled={sending}
                onClick={report.keep}
              >
                Não, revisar
              </Button>
              <Button
                aria-describedby={questionId}
                disabled={sending}
                onClick={() => report.send(toReportBody(values), onSent)}
              >
                {sending ? 'Enviando…' : 'Sim, enviar'}
              </Button>
            </div>
          </div>
        )}
      </aside>
    </form>
  );
}
