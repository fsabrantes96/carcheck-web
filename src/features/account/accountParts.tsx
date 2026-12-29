import type { ReactNode } from 'react';
import { Button } from '../../components/Button';
import { focusOnMount } from '../appointments/focusOnMount';

export interface AccountNoticeContent {
  type: 'success' | 'error';
  message: string;
}

/** Uma parte da tela Meus dados, com o seu título. */
export function AccountCard({
  titleId,
  title,
  children,
}: {
  titleId: string;
  title: string;
  children: ReactNode;
}) {
  return (
    <section
      aria-labelledby={titleId}
      className="flex flex-col gap-3 rounded-2xl border border-line bg-card p-4 wrap-break-word"
    >
      <h2 id={titleId} className="text-title-2 text-ink">
        {title}
      </h2>
      {children}
    </section>
  );
}

/** O aviso de uma parte, com o foco quando aparece. */
export function AccountNotice({ type, message }: AccountNoticeContent) {
  return (
    <p
      role={type === 'success' ? 'status' : 'alert'}
      tabIndex={-1}
      ref={focusOnMount}
      className={`rounded-xl p-4 text-body text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary ${
        type === 'success' ? 'bg-verified-soft' : 'bg-warning-soft'
      }`}
    >
      {message}
    </p>
  );
}

/** A consulta de uma parte falhou e não há dado na tela. */
export function AccountLoadError({
  message,
  retrying,
  onRetry,
}: {
  message: string;
  retrying: boolean;
  onRetry: () => void;
}) {
  return (
    <div className="flex flex-col items-start gap-3">
      <p role="alert" className="text-body text-danger">
        {message}
      </p>
      <Button onClick={onRetry} disabled={retrying}>
        Tentar de novo
      </Button>
    </div>
  );
}
