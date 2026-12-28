import type { components } from './schema';

type Schemas = components['schemas'];

export type AppointmentStatus = Schemas['AppointmentStatus'];
export type AppointmentAction = Schemas['AppointmentAction'];
export type AppointmentActor = Schemas['AppointmentActor'];
export type Role = Schemas['Role'];
export type FuelType = Schemas['FuelType'];
export type Transmission = Schemas['Transmission'];
export type InspectorSort = Schemas['InspectorSort'];
export type AppointmentSort = Schemas['AppointmentSort'];
export type ListingStatus = Schemas['ListingStatus'];
export type Specialty = Schemas['Specialty'];
export type InspectionItem = Schemas['InspectionItem'];
export type InspectionResult = Schemas['InspectionResult'];
export type AdminInspectorStatus = Schemas['AdminInspectorStatus'];

/**
 * Valor que o front usa no lugar de um enum ou code que ele não conhece.
 * Os enums de resposta e o ErrorCode são abertos no contrato ("a lista pode
 * crescer"): valor novo nunca pode quebrar a tela.
 */
export const UNKNOWN = 'UNKNOWN';
export type Unknown = typeof UNKNOWN;

/**
 * Lista em runtime de todos os valores de um enum do contrato (os tipos
 * gerados são só `.d.ts`). Se o contrato ganhar um valor que a lista não
 * tem, o typecheck falha apontando o que falta.
 */
function allValues<T extends string>() {
  return <const L extends readonly T[]>(
    values: L &
      ([T] extends [L[number]]
        ? unknown
        : { faltamValoresDoContrato: Exclude<T, L[number]> }),
  ): L => values;
}

export const APPOINTMENT_STATUSES = allValues<AppointmentStatus>()([
  'AWAITING_SELLER',
  'REQUESTED',
  'ACCEPTED',
  'AWAITING_PAYMENT',
  'PAID',
  'REPORT_SUBMITTED',
  'DISPUTED',
  'COMPLETED',
  'DECLINED',
  'CANCELLED',
  'EXPIRED',
]);

export const APPOINTMENT_ACTIONS = allValues<AppointmentAction>()([
  'ACCEPT',
  'DECLINE',
  'CONFIRM',
  'CANCEL',
  'SELLER_ACCEPT',
  'SELLER_DECLINE',
  'COMPLETE_WITH_REPORT',
]);

export const APPOINTMENT_ACTORS = allValues<AppointmentActor>()([
  'BUYER',
  'SELLER',
  'INSPECTOR',
  'SYSTEM',
]);

export const ROLES = allValues<Role>()(['USER', 'INSPECTOR', 'ADMIN']);

export const FUEL_TYPES = allValues<FuelType>()([
  'GASOLINE',
  'ETHANOL',
  'FLEX',
  'DIESEL',
  'ELECTRIC',
  'HYBRID',
]);

export const TRANSMISSIONS = allValues<Transmission>()([
  'MANUAL',
  'AUTOMATIC',
  'CVT',
  'AUTOMATED',
]);

export const LISTING_STATUSES = allValues<ListingStatus>()([
  'ACTIVE',
  'SOLD',
  'PAUSED',
  'ARCHIVED',
]);

export const SPECIALTIES = allValues<Specialty>()([
  'ENGINE',
  'TRANSMISSION',
  'SUSPENSION',
  'BRAKES',
  'ELECTRICAL',
  'BODYWORK',
  'AIR_CONDITIONING',
]);

/**
 * Itens do laudo, na ordem do contrato. O formulário do laudo só os envia;
 * uma tela que os leia passa por `knownOr`.
 */
export const INSPECTION_ITEMS = allValues<InspectionItem>()([
  'ENGINE',
  'BODYWORK_PAINT',
  'SUSPENSION_BRAKES',
  'DOCUMENTS',
]);

/** Resultados de um item do laudo, na ordem do contrato. */
export const INSPECTION_RESULTS = allValues<InspectionResult>()([
  'OK',
  'ATTENTION',
  'PROBLEM',
]);

/**
 * Ordenação aceita por `GET /inspectors` (parâmetro `sort`). É um enum de
 * parâmetro de pedido: o front só o envia, a API nunca o devolve, então não
 * passa por `knownOr` e não tem `UNKNOWN`.
 */
export const INSPECTOR_SORTS = allValues<InspectorSort>()([
  'RECENT',
  'PRICE_ASC',
]);

/**
 * Ordenação aceita por `GET /appointments` (parâmetro `sort`). É um enum de
 * parâmetro de pedido: só vai do front para a API, que nunca o devolve, então
 * não passa por `knownOr` e não tem `UNKNOWN`.
 */
export const APPOINTMENT_SORTS = allValues<AppointmentSort>()([
  'RECENT',
  'STARTS_AT_ASC',
]);

/**
 * Situação aceita por `GET /admin/inspectors` (parâmetro `status`). É um enum
 * de parâmetro de pedido: só vai do front para a API, que nunca o devolve,
 * então não passa por `knownOr` e não tem `UNKNOWN`.
 */
export const ADMIN_INSPECTOR_STATUSES = allValues<AdminInspectorStatus>()([
  'PENDING',
  'VERIFIED',
]);

/**
 * Devolve o valor se ele for conhecido, ou UNKNOWN se não for. Use ao
 * exibir ou decidir por um enum aberto vindo da API.
 */
export function knownOr<T extends string>(
  value: unknown,
  knownValues: readonly T[],
): T | Unknown {
  return typeof value === 'string' &&
    (knownValues as readonly string[]).includes(value)
    ? (value as T)
    : UNKNOWN;
}
