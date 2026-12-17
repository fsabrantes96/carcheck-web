import {
  FUEL_TYPES,
  knownOr,
  TRANSMISSIONS,
  UNKNOWN,
  type FuelType,
  type Transmission,
} from '../../api/enums';

const NOT_INFORMED = 'Não informado';

// Record sobre o tipo do contrato: um valor novo sem rótulo falha o typecheck.
const FUEL_LABELS: Record<FuelType, string> = {
  GASOLINE: 'Gasolina',
  ETHANOL: 'Etanol',
  FLEX: 'Flex',
  DIESEL: 'Diesel',
  ELECTRIC: 'Elétrico',
  HYBRID: 'Híbrido',
};

const TRANSMISSION_LABELS: Record<Transmission, string> = {
  MANUAL: 'Manual',
  AUTOMATIC: 'Automático',
  CVT: 'CVT',
  AUTOMATED: 'Automatizado',
};

/** Rótulo do combustível, ou "Não informado" para um valor que o front não conhece. */
export function fuelLabel(value: unknown): string {
  const fuel = knownOr(value, FUEL_TYPES);
  return fuel === UNKNOWN ? NOT_INFORMED : FUEL_LABELS[fuel];
}

/** Rótulo do câmbio, ou "Não informado" para um valor que o front não conhece. */
export function transmissionLabel(value: unknown): string {
  const transmission = knownOr(value, TRANSMISSIONS);
  return transmission === UNKNOWN
    ? NOT_INFORMED
    : TRANSMISSION_LABELS[transmission];
}
