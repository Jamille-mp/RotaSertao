import { Clock3, History, Search } from 'lucide-react';
import { useState } from 'react';
import { Link, useOutletContext } from 'react-router-dom';
import { Dialog } from '../components/Dialog.jsx';
import { ResourcePage } from '../components/ResourcePage.jsx';
import { StatusBadge } from '../components/StatusBadge.jsx';
import { useAction, useResource } from '../hooks/useOperationsApi.js';
import { date, dutyDayName, routeName } from '../lib/operations-format.js';

const statuses = {
  WAITING: ['Aguardando', 'gray', 'Iniciar embarque', 'BOARDING'],
  BOARDING: ['Em embarque', 'amber', 'Registrar saída', 'IN_TRANSIT'],
  IN_TRANSIT: ['Em trânsito', 'blue', 'Registrar retorno', 'COMPLETED'],
  COMPLETED: ['Retorno registrado', 'green', 'Voltar à fila'],
};
const formatTime = new Intl.DateTimeFormat('pt-BR', {
  timeStyle: 'short',
  timeZone: 'America/Recife',
});
const time = (value) => (value ? formatTime.format(new Date(value)) : '—');
const keyOf = (text) =>
  text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();
const blocked = (entry) => entry.associationHold || entry.issues.length > 0;

function HistoryDialog({ entry, onClose }) {
  const resource = useResource('/patio/' + entry.id + '/trips');
  return (
    <Dialog title="Histórico de viagens" icon={History} onClose={onClose}>
      {resource.error && <p role="alert">{resource.error}</p>}
      {!resource.error && !resource.data && <p role="status">Carregando…</p>}
      {resource.data?.length === 0 && <p>Nenhuma viagem registrada.</p>}
      <ul className="divide-y">
        {resource.data?.map((trip) => (
          <li className="py-3 text-sm" key={trip.id}>
            <strong>Viagem {trip.sequence}</strong>
            <p className="text-muted">
              Saída {time(trip.departedAt)} · Retorno {time(trip.returnedAt)}
            </p>
          </li>
        ))}
      </ul>
    </Dialog>
  );
}

export function PatioPage() {
  const { duty } = useOutletContext();
  const resource = useResource('/patio');
  const action = useAction(resource.reload);
  const [search, setSearch] = useState('');
  const [dialog, setDialog] = useState(null);
  if (resource.errorCode === 'NOT_ON_DUTY')
    return (
      <section className="space-y-5">
        <h1 className="page-title">Pátio</h1>
        <div className="panel space-y-3 p-5">
          <h2 className="text-lg font-bold">
            {duty?.weekday ? 'Hoje não é seu dia de rodízio' : 'Sem dia atribuído no rodízio'}
          </h2>
          {duty?.route && (
            <p className="text-muted">
              {routeName(duty.route)} · {dutyDayName(duty.weekday)}
            </p>
          )}
          <p className="text-sm text-muted">
            A fila só fica disponível no dia atribuído à sua conta.
          </p>
          <Link className="btn-secondary btn-small" to="/perfil">
            Ver meu perfil
          </Link>
        </div>
      </section>
    );
  return (
    <ResourcePage
      title="Pátio"
      subtitle="Fila e viagens da rota sob sua responsabilidade."
      resource={resource}
      feedback={dialog ? null : action.feedback}
    >
      {(scales) => (
        <>
          {scales.length === 0 ? (
            <p className="panel p-5 text-muted">
              Nenhuma fila publicada ou viagem em andamento nesta rota.
            </p>
          ) : (
            <label className="search-field">
              <Search size={18} />
              <input
                className="field"
                type="search"
                aria-label="Buscar por nome ou placa"
                placeholder="Buscar por nome ou placa"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
              />
            </label>
          )}
          {scales.map((scale) => {
            const front = scale.entries.find(
              (entry) =>
                entry.patioStatus === 'BOARDING' ||
                (entry.patioStatus === 'WAITING' && !blocked(entry)),
            );
            const rows = scale.entries.filter(({ vehicle }) =>
              [vehicle.driver.name, vehicle.plate].some((value) =>
                keyOf(value).includes(keyOf(search)),
              ),
            );
            return (
              <section className="panel" aria-label={routeName(scale.route)} key={scale.id}>
                <header className="px-5 py-4">
                  <h2 className="text-lg font-bold">{routeName(scale.route)}</h2>
                  <p className="mt-1 text-sm text-muted">
                    {date.format(new Date(scale.operationDate))} · Fiscal: {scale.dutyFiscal.name}
                  </p>
                </header>
                {!rows.length && (
                  <p className="border-t p-5 text-sm text-muted">Nenhum veículo encontrado.</p>
                )}
                <ul className="divide-y border-t">
                  {rows.map((entry) => {
                    const [label, tone, command, next] = statuses[entry.patioStatus] ?? [
                      'Bloqueado',
                      'red',
                    ];
                    const open = (kind) => {
                      action.clearFeedback();
                      setDialog({ entry, kind, command, next });
                    };
                    return (
                      <li
                        className="flex flex-wrap items-center justify-between gap-3 px-5 py-4"
                        key={entry.id}
                      >
                        <div className="min-w-0">
                          <strong className="break-words">
                            {entry.queuePosition}. {entry.vehicle.driver.name}
                          </strong>
                          <p className="mt-1 text-sm text-muted">
                            {entry.vehicle.plate} · {entry.vehicle.model}
                            {entry.plannedTime && ' · Prevista: ' + entry.plannedTime}
                          </p>
                        </div>
                        <div className="flex flex-wrap items-center gap-2">
                          <StatusBadge tone={blocked(entry) ? 'red' : tone}>
                            {entry.associationHold
                              ? 'Contribuição em atraso'
                              : entry.issues.length
                                ? 'Documentação irregular'
                                : label}
                          </StatusBadge>
                          {!blocked(entry) && (next || entry.canRequeue) && (
                            <button
                              className="btn-secondary btn-small"
                              disabled={entry.patioStatus === 'WAITING' && front?.id !== entry.id}
                              onClick={() => open('advance')}
                            >
                              {command}
                            </button>
                          )}
                          {!blocked(entry) &&
                            ['WAITING', 'BOARDING'].includes(entry.patioStatus) && (
                              <button
                                className="btn-secondary btn-small"
                                aria-label={'Horário previsto de ' + entry.vehicle.driver.name}
                                title="Horário previsto"
                                onClick={() => open('time')}
                              >
                                <Clock3 size={16} />
                              </button>
                            )}
                          {entry.lastTrip && (
                            <button
                              className="btn-secondary btn-small"
                              aria-label={'Histórico de ' + entry.vehicle.driver.name}
                              title="Histórico"
                              onClick={() => open('history')}
                            >
                              <History size={16} />
                            </button>
                          )}
                        </div>
                      </li>
                    );
                  })}
                </ul>
              </section>
            );
          })}
          {dialog?.kind === 'history' ? (
            <HistoryDialog entry={dialog.entry} onClose={() => setDialog(null)} />
          ) : (
            dialog && (
              <Dialog
                title={dialog.kind === 'time' ? 'Horário previsto' : dialog.command}
                onClose={() => setDialog(null)}
                pending={action.pending}
              >
                <form
                  onSubmit={async (event) => {
                    event.preventDefault();
                    const { entry, kind, next } = dialog;
                    const suffix = kind === 'time' ? 'planned-time' : next ? 'advance' : 'requeue';
                    const payload = { queuePosition: entry.queuePosition };
                    if (kind === 'time')
                      payload.plannedTime = new FormData(event.currentTarget).get('time') || null;
                    else if (next) payload.status = next;
                    if (
                      await action.submit(
                        '/patio/' + entry.id + '/' + suffix,
                        payload,
                        'Fila atualizada.',
                        kind === 'time' ? 'patch' : 'post',
                      )
                    )
                      setDialog(null);
                  }}
                >
                  <p className="mb-4 font-semibold">
                    {dialog.entry.vehicle.driver.name} · {dialog.entry.vehicle.plate}
                  </p>
                  {dialog.kind === 'time' && (
                    <label>
                      <span className="label">Horário</span>
                      <input
                        className="field"
                        name="time"
                        type="time"
                        defaultValue={dialog.entry.plannedTime ?? ''}
                      />
                    </label>
                  )}
                  {action.feedback?.failed && (
                    <p className="notice notice-red mt-4" role="alert">
                      {action.feedback.text}
                    </p>
                  )}
                  <div className="dialog-actions">
                    <button
                      type="button"
                      className="btn-secondary"
                      disabled={action.pending}
                      onClick={() => setDialog(null)}
                    >
                      Cancelar
                    </button>
                    <button className="btn-primary" disabled={action.pending}>
                      Confirmar
                    </button>
                  </div>
                </form>
              </Dialog>
            )
          )}
        </>
      )}
    </ResourcePage>
  );
}
