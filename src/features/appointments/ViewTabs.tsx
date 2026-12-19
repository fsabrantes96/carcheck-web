import { Link } from 'react-router';
import {
  appointmentsViewPath,
  type AppointmentsView,
} from './appointmentsPaths';

const TABS: { view: AppointmentsView; label: string }[] = [
  { view: 'BUYER', label: 'Meus pedidos' },
  { view: 'SELLER', label: 'Pedidos nos meus anúncios' },
  { view: 'INSPECTOR', label: 'Pedidos para avaliar' },
];

/**
 * Abas de /agendamentos. São <Link>, e não TextLink, que é sublinhado; o
 * NavLink não serve, porque não compara o query param.
 */
export function ViewTabs({
  view,
  isInspector,
}: {
  view: AppointmentsView;
  isInspector: boolean;
}) {
  // A aba do avaliador só existe para quem tem o papel.
  const tabs = TABS.filter((tab) => tab.view !== 'INSPECTOR' || isInspector);
  return (
    <nav
      aria-label="Visão dos agendamentos"
      className="flex flex-wrap gap-x-5 border-b border-line"
    >
      {tabs.map((tab) => (
        <Link
          key={tab.view}
          to={appointmentsViewPath(tab.view)}
          aria-current={tab.view === view ? 'page' : undefined}
          className={`border-b-2 py-2 text-body-strong focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary ${
            tab.view === view
              ? 'border-primary text-primary'
              : 'border-transparent text-ink-muted'
          }`}
        >
          {tab.label}
        </Link>
      ))}
    </nav>
  );
}
