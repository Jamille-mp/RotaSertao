import { ArrowUpRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import { ResourcePage } from '../components/ResourcePage.jsx';
import { StatusBadge } from '../components/StatusBadge.jsx';
import { useResource } from '../hooks/useOperationsApi.js';
import { routeName } from '../lib/operations-format.js';

export function DashboardPage() {
  const resource = useResource('/dashboard');
  return (
    <ResourcePage
      title="Visão geral"
      subtitle="Acompanhamento da operação por rota."
      resource={resource}
    >
      {({ routes, departures, inTransit, blocked }) => (
        <>
          <dl className="grid gap-4 sm:grid-cols-3">
            {[
              ['Partidas hoje', departures],
              ['Viagens em andamento', inTransit],
              ['Motoristas com pendência documental', blocked],
            ].map(([label, total]) => (
              <div className="panel p-5" key={label}>
                <dt className="text-sm text-muted">{label}</dt>
                <dd className="mt-2 text-3xl font-semibold">{total}</dd>
              </div>
            ))}
          </dl>
          <section className="panel" aria-labelledby="overview-routes">
            <div className="flex flex-wrap items-center justify-between gap-3 p-5">
              <h2 id="overview-routes" className="text-lg font-bold">
                Rotas ativas
              </h2>
              <Link className="btn-secondary btn-small" to="/escala">
                Escalas <ArrowUpRight size={16} />
              </Link>
            </div>
            {routes.length === 0 && (
              <p className="border-t p-5 text-sm text-muted">Nenhuma rota ativa.</p>
            )}
            {routes.map((route) => (
              <div className="grid gap-3 border-t px-5 py-4 sm:grid-cols-3" key={route.id}>
                <div>
                  <strong>{routeName(route)}</strong>
                  <p className="mt-1 text-sm text-muted">
                    {route.fiscal ?? 'Sem fiscal para hoje'}
                  </p>
                </div>
                <div>
                  <StatusBadge tone={route.scaleStatus === 'PUBLISHED' ? 'green' : 'gray'}>
                    {route.scaleStatus === 'PUBLISHED'
                      ? 'Publicada'
                      : route.scaleStatus === 'DRAFT'
                        ? 'Em preparação'
                        : 'Sem escala'}
                  </StatusBadge>
                </div>
                <p className="text-sm text-muted">
                  {route.departures} partidas hoje · {route.inTransit} em andamento
                </p>
              </div>
            ))}
          </section>
        </>
      )}
    </ResourcePage>
  );
}
