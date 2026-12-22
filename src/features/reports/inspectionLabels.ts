import type { InspectionItem, InspectionResult } from '../../api/enums';

/** Nome de cada item do laudo; um item novo no contrato não compila sem entrada. */
export const ITEM_LABELS: Record<InspectionItem, string> = {
  ENGINE: 'Motor',
  BODYWORK_PAINT: 'Lataria e pintura',
  SUSPENSION_BRAKES: 'Suspensão e freios',
  DOCUMENTS: 'Documentos',
};

/** Nome de cada resultado; um resultado novo no contrato não compila sem entrada. */
export const RESULT_LABELS: Record<InspectionResult, string> = {
  OK: 'OK',
  ATTENTION: 'Atenção',
  PROBLEM: 'Problema',
};
