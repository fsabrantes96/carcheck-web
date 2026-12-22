import type { InspectionItem, InspectionResult } from '../../api/enums';
import type { components } from '../../api/schema';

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

/** Os erros do formulário (provisório). */
export function validateReport(values: ReportFormValues): ReportFormErrors {
  void values;
  return { items: {} };
}

/** O primeiro erro na ordem da tela (provisório). */
export function firstReportError(
  errors: ReportFormErrors,
): ReportFocusTarget | null {
  void errors;
  return null;
}

/** O corpo do POST (provisório). */
export function toReportBody(values: ReportFormValues): SubmitReportBody {
  void values;
  return { items: [], conclusion: '' };
}
