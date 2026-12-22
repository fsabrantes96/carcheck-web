import { SiteHeader } from '../components/SiteHeader';

/** A tela em que o avaliador envia o laudo (provisório). */
export function SendReportPage() {
  return (
    <>
      <SiteHeader />
      <main className="mx-auto flex max-w-312 flex-col gap-5 px-6 py-6">
        <h1 className="text-title-1 text-ink">Laudo da avaliação</h1>
      </main>
    </>
  );
}
