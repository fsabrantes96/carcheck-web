import {
  INSPECTION_ITEMS,
  INSPECTION_RESULTS,
  knownOr,
  type InspectionResult,
  type Unknown,
} from '../../api/enums';
import type { components } from '../../api/schema';
import { ITEM_LABELS, RESULT_LABELS } from './inspectionLabels';

type Report = components['schemas']['InspectionReportResponseDto'];

/** Tom do selo de cada resultado; o texto aparece sempre, junto da cor. */
const RESULT_STYLES: Record<InspectionResult | Unknown, string> = {
  OK: 'bg-verified-soft text-verified-dark',
  ATTENTION: 'bg-warning-soft text-warning',
  PROBLEM: 'border border-danger text-danger',
  UNKNOWN: 'bg-subtle text-ink-muted',
};

/** Texto escrito pelo avaliador: quebras de linha e palavras longas. */
const FREE_TEXT =
  'text-body text-ink whitespace-pre-line [overflow-wrap:anywhere]';

const SECTION =
  'flex flex-col gap-3 rounded-2xl border border-line bg-card p-5';

/** Os itens avaliados e o parecer geral, na ordem da resposta. */
export function ReportDetails({ report }: { report: Report }) {
  return (
    <div className="flex min-w-0 flex-col gap-5">
      <section aria-labelledby="report-items-title" className={SECTION}>
        <h2 id="report-items-title" className="text-title-2 text-ink">
          Itens avaliados
        </h2>
        <ul className="flex flex-col gap-4">
          {report.items.map((entry, index) => {
            const item = knownOr(entry.item, INSPECTION_ITEMS);
            const result = knownOr(entry.result, INSPECTION_RESULTS);
            return (
              // Pela posição: dois itens desconhecidos têm o mesmo nome, e a
              // lista não muda de ordem.
              <li key={index} className="flex flex-col items-start gap-1.5">
                <h3 className="text-title-3 text-ink">{ITEM_LABELS[item]}</h3>
                <span
                  className={`rounded-full px-2.5 py-1 text-caption-strong ${RESULT_STYLES[result]}`}
                >
                  {RESULT_LABELS[result]}
                </span>
                {entry.note !== null && entry.note !== '' && (
                  <p className={FREE_TEXT}>{entry.note}</p>
                )}
              </li>
            );
          })}
        </ul>
      </section>
      <section aria-labelledby="report-conclusion-title" className={SECTION}>
        <h2 id="report-conclusion-title" className="text-title-2 text-ink">
          Parecer geral
        </h2>
        <p className={FREE_TEXT}>{report.conclusion}</p>
      </section>
    </div>
  );
}
