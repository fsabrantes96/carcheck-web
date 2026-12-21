import type { Specialty } from '../../api/enums';

/**
 * Rótulo de cada especialidade. Um valor do contrato sem rótulo falha o
 * typecheck.
 */
export const SPECIALTY_LABELS: Record<Specialty, string> = {
  ENGINE: 'Motor',
  TRANSMISSION: 'Câmbio',
  SUSPENSION: 'Suspensão',
  BRAKES: 'Freios',
  ELECTRICAL: 'Parte elétrica',
  BODYWORK: 'Lataria e pintura',
  AIR_CONDITIONING: 'Ar-condicionado',
};
