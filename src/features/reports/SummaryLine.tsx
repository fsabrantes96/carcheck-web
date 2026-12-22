/** Uma linha do cartão "Avaliação". */
export function SummaryLine({
  label,
  value,
}: {
  label: string;
  value: string;
}) {
  return (
    <div className="flex flex-col gap-0.5">
      <dt className="text-caption text-ink-muted">{label}</dt>
      <dd className="text-body text-ink [overflow-wrap:anywhere]">{value}</dd>
    </div>
  );
}
