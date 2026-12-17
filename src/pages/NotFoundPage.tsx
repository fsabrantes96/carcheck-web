import { Link } from 'react-router';

export function NotFoundPage() {
  return (
    <main className="mx-auto flex min-h-screen max-w-3xl flex-col justify-center gap-4 p-6">
      <h1 className="text-title-1 text-ink">Página não encontrada</h1>
      <p className="text-body text-ink-muted">
        O endereço acessado não existe.
      </p>
      <Link
        to="/"
        className="text-body-strong self-start text-primary underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
      >
        Voltar ao início
      </Link>
    </main>
  );
}
