import contract from '../../api/openapi.json';
import {
  ADMIN_INSPECTOR_STATUSES,
  APPOINTMENT_ACTIONS,
  APPOINTMENT_ACTORS,
  APPOINTMENT_SORTS,
  APPOINTMENT_STATUSES,
  FUEL_TYPES,
  INSPECTION_ITEMS,
  INSPECTION_RESULTS,
  INSPECTOR_SORTS,
  knownOr,
  LISTING_STATUSES,
  ROLES,
  SPECIALTIES,
  TRANSMISSIONS,
} from './enums';

describe('knownOr', () => {
  it('devolve o valor quando ele é conhecido', () => {
    expect(knownOr('ACCEPTED', APPOINTMENT_STATUSES)).toBe('ACCEPTED');
  });

  it('devolve UNKNOWN quando o valor é desconhecido', () => {
    expect(knownOr('STATUS_NOVO_QUALQUER', APPOINTMENT_STATUSES)).toBe(
      'UNKNOWN',
    );
  });

  it('diferencia maiúsculas de minúsculas', () => {
    expect(knownOr('accepted', APPOINTMENT_STATUSES)).toBe('UNKNOWN');
  });

  it.each([null, undefined, 42, {}])('devolve UNKNOWN para %s', (value) => {
    expect(knownOr(value, ROLES)).toBe('UNKNOWN');
  });

  it('reconhece o estado de espera pela aprovação do vendedor', () => {
    expect(knownOr('AWAITING_SELLER', APPOINTMENT_STATUSES)).toBe(
      'AWAITING_SELLER',
    );
  });

  it.each(['SELLER_ACCEPT', 'SELLER_DECLINE'])(
    'reconhece a ação %s do vendedor',
    (action) => {
      expect(knownOr(action, APPOINTMENT_ACTIONS)).toBe(action);
    },
  );

  it('reconhece a ação COMPLETE_WITH_REPORT de concluir com o laudo', () => {
    expect(knownOr('COMPLETE_WITH_REPORT', APPOINTMENT_ACTIONS)).toBe(
      'COMPLETE_WITH_REPORT',
    );
  });
});

describe('listas de valores conhecidos', () => {
  const schemas = contract.components.schemas;

  it.each([
    ['AppointmentStatus', APPOINTMENT_STATUSES, schemas.AppointmentStatus.enum],
    ['AppointmentAction', APPOINTMENT_ACTIONS, schemas.AppointmentAction.enum],
    ['AppointmentActor', APPOINTMENT_ACTORS, schemas.AppointmentActor.enum],
    ['Role', ROLES, schemas.Role.enum],
    ['FuelType', FUEL_TYPES, schemas.FuelType.enum],
    ['Transmission', TRANSMISSIONS, schemas.Transmission.enum],
    ['InspectorSort', INSPECTOR_SORTS, schemas.InspectorSort.enum],
    ['AppointmentSort', APPOINTMENT_SORTS, schemas.AppointmentSort.enum],
    ['ListingStatus', LISTING_STATUSES, schemas.ListingStatus.enum],
    ['Specialty', SPECIALTIES, schemas.Specialty.enum],
    ['InspectionItem', INSPECTION_ITEMS, schemas.InspectionItem.enum],
    ['InspectionResult', INSPECTION_RESULTS, schemas.InspectionResult.enum],
    [
      'AdminInspectorStatus',
      ADMIN_INSPECTOR_STATUSES,
      schemas.AdminInspectorStatus.enum,
    ],
  ])(
    '%s tem exatamente os valores do contrato',
    (_name, known, contractValues) => {
      // A ordem não faz parte do contrato: compara os conjuntos.
      expect([...known].sort()).toEqual([...contractValues].sort());
    },
  );

  it('InspectorSort tem exatamente os valores do contrato', () => {
    const inspectorSort = (
      schemas as Record<string, { enum?: readonly string[] } | undefined>
    ).InspectorSort;

    expect([...(inspectorSort?.enum ?? [])].sort()).toEqual([
      'PRICE_ASC',
      'RECENT',
    ]);
  });

  it('AppointmentSort tem exatamente os valores do contrato', () => {
    const appointmentSort = (
      schemas as Record<string, { enum?: readonly string[] } | undefined>
    ).AppointmentSort;

    expect([...(appointmentSort?.enum ?? [])].sort()).toEqual([
      'RECENT',
      'STARTS_AT_ASC',
    ]);
  });

  it('AdminInspectorStatus tem exatamente os valores do contrato', () => {
    const adminInspectorStatus = (
      schemas as Record<string, { enum?: readonly string[] } | undefined>
    ).AdminInspectorStatus;

    expect([...(adminInspectorStatus?.enum ?? [])].sort()).toEqual([
      'PENDING',
      'VERIFIED',
    ]);
  });
});
