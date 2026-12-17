import { TextLink } from '../components/TextLink';

export function NotFoundPage() {
  return (
    <main className="mx-auto flex min-h-screen max-w-3xl flex-col justify-center gap-4 p-6">
      <h1 className="text-title-1 text-ink">Página não encontrada</h1>
      <p className="text-body text-ink-muted">
        O endereço acessado não existe.
      </p>
      <TextLink to="/">Voltar ao início</TextLink>
    </main>
  );
}
