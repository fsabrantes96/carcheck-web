import {
  INSPECTION_ITEMS,
  type InspectionItem,
  type InspectionResult,
} from '../../api/enums';
import type { components } from '../../api/schema';
import { lengthInCodePoints } from '../forms/codePoints';

export type SubmitReportBody =
  components['schemas']['SubmitInspectionReportDto'];

export const RESULT_REQUIRED = 'Escolha OK, Atenção ou Problema.';
export const NOTE_REQUIRED = 'Conte o que você viu neste item.';
export const NOTE_TOO_LONG = 'A observação pode ter até 500 caracteres.';
export const CONCLUSION_SIZE = 'O parecer precisa ter de 20 a 2000 caracteres.';

export interface ReportItemValues {
  /** null enquanto a pessoa não escolheu. */
  result: InspectionResult | null;
  note: string;
}

export interface ReportFormValues {
  items: Record<InspectionItem, ReportItemValues>;
  conclusion: string;
}

export interface ReportItemErrors {
  result?: string;
  note?: string;
}

export interface ReportFormErrors {
  items: Partial<Record<InspectionItem, ReportItemErrors>>;
  conclusion?: string;
}

/** Onde o foco vai: o primeiro erro, na ordem da tela. */
export type ReportFocusTarget =
  { field: 'result' | 'note'; item: InspectionItem } | { field: 'conclusion' };

const EMPTY_ITEM: ReportItemValues = { result: null, note: '' };

/** O formulário vazio. */
export const EMPTY_REPORT_VALUES: ReportFormValues = {
  items: {
    ENGINE: EMPTY_ITEM,
    BODYWORK_PAINT: EMPTY_ITEM,
    SUSPENSION_BRAKES: EMPTY_ITEM,
    DOCUMENTS: EMPTY_ITEM,
  },
  conclusion: '',
};

const NOTE_MAX = 500;
const CONCLUSION_MIN = 20;
const CONCLUSION_MAX = 2000;

/** Os limites do back: texto sem as pontas, contado em code points. */
function sizeOf(text: string): number {
  return lengthInCodePoints(text.trim());
}

/** Atenção e Problema pedem a observação. */
function needsNote(result: InspectionResult | null): boolean {
  return result === 'ATTENTION' || result === 'PROBLEM';
}

function validateItem({ result, note }: ReportItemValues): ReportItemErrors {
  const errors: ReportItemErrors = {};
  if (result === null) errors.result = RESULT_REQUIRED;
  const size = sizeOf(note);
  if (needsNote(result) && size === 0) errors.note = NOTE_REQUIRED;
  else if (size > NOTE_MAX) errors.note = NOTE_TOO_LONG;
  return errors;
}

/** Os erros do formulário; um formulário válido volta com `items` vazio. */
export function validateReport(values: ReportFormValues): ReportFormErrors {
  const errors: ReportFormErrors = { items: {} };
  for (const item of INSPECTION_ITEMS) {
    const found = validateItem(values.items[item]);
    if (found.result !== undefined || found.note !== undefined) {
      errors.items[item] = found;
    }
  }
  const size = sizeOf(values.conclusion);
  if (size < CONCLUSION_MIN || size > CONCLUSION_MAX) {
    errors.conclusion = CONCLUSION_SIZE;
  }
  return errors;
}

/** O primeiro erro na ordem da tela, ou null sem erro. */
export function firstReportError(
  errors: ReportFormErrors,
): ReportFocusTarget | null {
  for (const item of INSPECTION_ITEMS) {
    const found = errors.items[item];
    if (found?.result !== undefined) return { field: 'result', item };
    if (found?.note !== undefined) return { field: 'note', item };
  }
  return errors.conclusion === undefined ? null : { field: 'conclusion' };
}

/**
 * O corpo do POST, com os textos sem as pontas e na ordem do contrato. A
 * observação vazia é omitida (nunca vai null). Só vale para um formulário
 * que passou pela validação.
 */
export function toReportBody(values: ReportFormValues): SubmitReportBody {
  return {
    items: INSPECTION_ITEMS.map((item) => {
      const { result, note } = values.items[item];
      if (result === null) throw new Error(`Item ${item} sem resultado`);
      const text = note.trim();
      return text === '' ? { item, result } : { item, result, note: text };
    }),
    conclusion: values.conclusion.trim(),
  };
}
