import type { CancelFailure } from './cancelErrorMessage';
import type { InspectorAppointment } from './inspectorTexts';

export type InspectorAction = 'accept' | 'decline' | 'cancel';

// Versão provisória, para os testes falharem por asserção.
export function inspectorActionFailure(
  error: unknown,
  action: InspectorAction,
): CancelFailure {
  void error;
  void action;
  return { refresh: false, message: '' };
}

export function refreshedInspectorMessage(
  appointment: InspectorAppointment | undefined,
  action: InspectorAction,
): string {
  void appointment;
  void action;
  return '';
}

export function inspectorSuccessMessage(action: InspectorAction): string {
  void action;
  return '';
}
