import {
  ArrowLeft,
  Check,
  ChevronRight,
  Info,
  ListOrdered,
  Plus,
  ShieldAlert,
  Shuffle,
} from 'lucide-react';
import { useState } from 'react';
import { Link, useOutletContext } from 'react-router-dom';
import { Dialog } from '../components/Dialog.jsx';
import { ResourcePage } from '../components/ResourcePage.jsx';
import { StatusBadge } from '../components/StatusBadge.jsx';
import { useResource, useAction } from '../hooks/useOperationsApi.js';
import { dutyDayName, routeName } from '../lib/operations-format.js';

const prepareColumns =
  'md:grid-cols-[26px_minmax(0,2fr)_minmax(0,1.2fr)_minmax(0,1.1fr)_minmax(0,.8fr)]';
const orderColumns = 'md:grid-cols-[80px_minmax(0,2fr)_minmax(0,1.2fr)_minmax(0,1fr)]';

const oneVehiclePerDriver = (vehicles) => [
  ...new Map(vehicles.map((vehicle) => [vehicle.driverId, vehicle])).values(),
];

function OutsideQueue({ missing, action, scale, admin }) {
  const available = missing.map(({ eligible }) => eligible).filter(Boolean);
  const add = (vehicles) =>
    action.submit(
      '/scales/' + scale.id + '/entries',
      { vehicleIds: vehicles.map(({ id }) => id) },
      'Motoristas incluídos no fim da fila.',
    );
  if (!missing.length) return null;
  return (
    <section className="panel" aria-labelledby="outside-queue">
      <header className="flex flex-wrap items-center justify-between gap-3 px-5 py-4">
        <h2 className="text-lg font-bold" id="outside-queue">
          Fora da fila ({missing.length})
        </h2>
        {available.length > 1 && available.length + scale.entries.length <= 30 && (
          <button
            type="button"
            className="btn-secondary btn-small"
            disabled={action.pending}
            onClick={() => void add(available)}
          >
            <Plus size={16} /> Incluir todos aptos
          </button>
        )}
      </header>
      <ul className="divide-y border-t">
        {missing.map(({ driver, eligible, issue }) => (
          <li
            key={driver.id}
            className="flex flex-wrap items-center justify-between gap-3 px-5 py-3"
          >
            <div className="min-w-0">
              <strong className="break-words">{driver.name}</strong>
              <p className="mt-1 text-sm text-muted">{eligible?.plate ?? issue}</p>
            </div>
            {eligible ? (
              <button
                type="button"
                className="btn-secondary btn-small"
                title={'Incluir ' + driver.name}
                aria-label={'Incluir ' + driver.name}
                disabled={action.pending || scale.entries.length >= 30}
                onClick={() => void add([eligible])}
              >
                <Plus size={16} /> Incluir na fila
              </button>
            ) : admin ? (
              <Link className="btn-secondary btn-small" to="/cadastros">
                Resolver cadastro
              </Link>
            ) : (
              <StatusBadge tone="red">Revisão da administração</StatusBadge>
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}

export function ScalePage() {
  const { role, duty } = useOutletContext();
  const admin = role === 'ADMIN';
  const backPath = admin ? '/dashboard' : '/patio';
  const backLabel = admin ? 'Voltar à visão geral' : 'Voltar ao pátio';
  const resource = useResource('/scales');
  const action = useAction(resource.reload);
  const [route, setRoute] = useState('');
  const [selected, setSelected] = useState([]);
  const [method, setMethod] = useState('MANUAL');
  const [blocked, setBlocked] = useState(null);
  const active = resource.data?.scales.find(
    (item) => item.routeId === (route || resource.data.routes[0]?.id),
  );
  const phase = active ? (active.status === 'DRAFT' ? 2 : 3) : 1;
  if (resource.errorCode === 'NOT_ON_DUTY')
    return (
      <section className="space-y-5">
        <h1 className="page-title">Escala do dia</h1>
        <div className="panel space-y-3 p-5">
          <h2 className="text-lg font-bold">
            {duty?.weekday ? 'Hoje não é seu dia de rodízio' : 'Sem dia atribuído no rodízio'}
          </h2>
          {duty?.route && (
            <p className="text-muted">
              {routeName(duty.route)} · {dutyDayName(duty.weekday)}
            </p>
          )}
          <Link className="btn-secondary btn-small" to="/perfil">
            Ver meu perfil
          </Link>
        </div>
      </section>
    );
  return (
    <ResourcePage
      title="Escala do dia"
      subtitle={
        phase === 1
          ? 'Selecione quem está presente para organizar a primeira fila do turno.'
          : phase === 2
            ? 'Confira a ordem antes de publicar.'
            : 'Acompanhe a ordem publicada no pátio.'
      }
      resource={resource}
      feedback={action.feedback}
    >
      {({ routes, scales, vehicles, drivers }) => {
        const routeId = routes.some(({ id }) => id === route) ? route : routes[0]?.id || '';
        const scale = scales.find((item) => item.routeId === routeId);
        const roster = vehicles.filter((vehicle) => vehicle.routeId === routeId);
        const routeDrivers = drivers.filter((driver) => driver.routeId === routeId);
        const eligible = roster.filter((vehicle) => !vehicle.issues.length);
        const selection = oneVehiclePerDriver(eligible);
        const ineligible = roster.filter((vehicle) => vehicle.issues.length);
        const selectedIds = selected.filter((id) => eligible.some((vehicle) => vehicle.id === id));
        const allSelected = selection.length > 0 && selectedIds.length === selection.length;
        const included = new Set(scale?.entries.map(({ vehicle }) => vehicle.driverId) ?? []);
        const missing = routeDrivers
          .filter(({ id }) => !included.has(id))
          .map((driver) => {
            const vehiclesForDriver = roster.filter(({ driverId }) => driverId === driver.id);
            return {
              driver,
              eligible: vehiclesForDriver.find(({ issues }) => !issues.length),
              issue: vehiclesForDriver[0]?.issues[0] ?? 'Sem veículo cadastrado',
            };
          });
        return (
          <>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <ol
                aria-label="Etapas da escala"
                className="flex flex-wrap items-center gap-3 text-xs sm:text-sm"
              >
                {['Selecionar presentes', 'Conferir ordem', 'Publicar fila'].map((label, index) => (
                  <li
                    key={label}
                    className={
                      'flex items-center gap-2 ' +
                      (phase === index + 1 ? 'font-bold' : 'text-muted')
                    }
                    aria-current={phase === index + 1 ? 'step' : undefined}
                  >
                    <span
                      className={
                        'grid size-7 place-items-center rounded-full text-xs font-semibold ' +
                        (phase === index + 1 ? 'bg-solid text-on-solid' : 'bg-subtle')
                      }
                    >
                      {index + 1}
                    </span>
                    {label}
                    {index < 2 && <ChevronRight size={14} />}
                  </li>
                ))}
              </ol>
              <label className="flex min-w-0 items-center gap-2 text-sm">
                <span className="font-semibold">Rota</span>
                <select
                  className="btn-secondary btn-small"
                  value={routeId}
                  onChange={(event) => {
                    setRoute(event.target.value);
                    setSelected([]);
                  }}
                >
                  {!routes.length && <option value="">Nenhuma rota ativa</option>}
                  {routes.map((item) => (
                    <option key={item.id} value={item.id}>
                      {routeName(item)}
                    </option>
                  ))}
                </select>
              </label>
            </div>
            {scale ? (
              <>
                <section className="panel data-table">
                  <header className="panel-header">
                    <div>
                      <h2 className="text-lg font-bold">Ordem de embarque</h2>
                      <p className="mt-1 text-sm text-muted">
                        {scale.entries.length} de {routeDrivers.length} motoristas na fila
                      </p>
                    </div>
                    <StatusBadge tone={phase === 2 ? 'amber' : 'green'}>
                      {phase === 2 ? 'Aguardando confirmação' : 'Fila publicada'}
                    </StatusBadge>
                  </header>
                  <div aria-hidden="true" className={'table-head ' + orderColumns}>
                    <span>Ordem</span>
                    <span>Motorista</span>
                    <span>Veículo / placa</span>
                    <span>Situação</span>
                  </div>
                  <ol>
                    {[...scale.entries]
                      .sort((a, b) => a.queuePosition - b.queuePosition)
                      .map(({ id, queuePosition, vehicle, patioStatus }, index) => (
                        <li
                          key={id}
                          className={
                            'data-row ' + orderColumns + (index === 0 ? ' bg-workspace' : '')
                          }
                        >
                          <span
                            className={
                              'grid size-10 place-items-center rounded-lg text-lg font-bold ' +
                              (index === 0 ? 'bg-solid text-on-solid' : 'bg-subtle')
                            }
                          >
                            {queuePosition}
                          </span>
                          <div>
                            <strong>{vehicle.driver.name}</strong>
                            {index === 0 && phase === 2 && (
                              <p className="mt-1 text-xs text-accent">
                                Primeiro a embarcar após a publicação
                              </p>
                            )}
                          </div>
                          <div>
                            <strong>{vehicle.plate}</strong>
                            <p className="mt-1 text-xs text-muted">{vehicle.model}</p>
                          </div>
                          <div>
                            <StatusBadge>
                              {
                                {
                                  WAITING: 'Aguardando',
                                  BOARDING: 'Em embarque',
                                  IN_TRANSIT: 'Em trânsito',
                                  COMPLETED: 'Concluído',
                                }[patioStatus]
                              }
                            </StatusBadge>
                          </div>
                        </li>
                      ))}
                  </ol>
                </section>
                <OutsideQueue missing={missing} action={action} scale={scale} admin={admin} />
                {phase === 2 && (
                  <div className="panel flex items-center gap-4 p-5 text-sm">
                    <Info size={19} className="shrink-0 text-muted" />
                    <div>
                      <strong>A fila ainda não está em operação</strong>
                      <p className="mt-1 text-muted">
                        Ao confirmar, esta ordem será publicada no pátio.
                      </p>
                    </div>
                  </div>
                )}
                <div className="flex flex-wrap justify-between gap-3">
                  <Link className="btn-secondary" to={backPath}>
                    <ArrowLeft size={16} />
                    {backLabel}
                  </Link>
                  {phase === 2 && (
                    <button
                      className="btn-primary"
                      disabled={action.pending}
                      onClick={() =>
                        action.submit('/scales/' + scale.id + '/publish', {}, 'Fila publicada.')
                      }
                    >
                      <Check size={17} />
                      Confirmar fila
                    </button>
                  )}
                </div>
              </>
            ) : (
              <>
                <section className="panel data-table">
                  <header className="panel-header">
                    <div>
                      <h2 className="text-lg font-bold">Veículos presentes</h2>
                      <p className="mt-1 text-sm text-muted">
                        {routeDrivers.length} motoristas cadastrados na rota.
                      </p>
                    </div>
                    <StatusBadge>{selectedIds.length} selecionados</StatusBadge>
                  </header>
                  <fieldset className="flex flex-wrap gap-x-5 gap-y-2 border-t px-5 py-4">
                    <legend className="px-1 text-sm font-semibold">Ordenação inicial</legend>
                    <label className="flex items-center gap-2 text-sm">
                      <input
                        type="radio"
                        name="queue-method"
                        value="MANUAL"
                        checked={method === 'MANUAL'}
                        onChange={() => setMethod('MANUAL')}
                      />{' '}
                      Ordem selecionada
                    </label>
                    <label className="flex items-center gap-2 text-sm">
                      <input
                        type="radio"
                        name="queue-method"
                        value="DRAW"
                        checked={method === 'DRAW'}
                        onChange={() => setMethod('DRAW')}
                      />{' '}
                      Sorteio
                    </label>
                  </fieldset>
                  <div className={'table-head ' + prepareColumns}>
                    <input
                      type="checkbox"
                      aria-label="Selecionar todos os elegíveis"
                      checked={allSelected}
                      disabled={!selection.length || action.pending || selection.length > 30}
                      onChange={() => setSelected(allSelected ? [] : selection.map(({ id }) => id))}
                    />
                    <span>Motorista</span>
                    <span>Veículo / placa</span>
                    <span>Documentação</span>
                    <span>Situação</span>
                  </div>
                  {!eligible.length && (
                    <p className="border-t p-5 text-sm text-muted">
                      Nenhum veículo elegível cadastrado.
                    </p>
                  )}
                  {eligible.map((vehicle) => (
                    <label key={vehicle.id} className={'data-row cursor-pointer ' + prepareColumns}>
                      <input
                        type="checkbox"
                        aria-label={vehicle.driver + ' · ' + vehicle.plate}
                        checked={selectedIds.includes(vehicle.id)}
                        disabled={
                          action.pending ||
                          (!selectedIds.includes(vehicle.id) && selectedIds.length >= 30)
                        }
                        onChange={(event) =>
                          setSelected(
                            event.target.checked
                              ? [
                                  ...selectedIds.filter(
                                    (id) =>
                                      eligible.find((item) => item.id === id)?.driverId !==
                                      vehicle.driverId,
                                  ),
                                  vehicle.id,
                                ]
                              : selectedIds.filter((id) => id !== vehicle.id),
                          )
                        }
                      />
                      <strong>
                        {vehicle.driver}
                        {method === 'MANUAL' && selectedIds.includes(vehicle.id) && (
                          <span className="ml-2 text-xs text-accent">
                            {selectedIds.indexOf(vehicle.id) + 1}º na fila
                          </span>
                        )}
                      </strong>
                      <div>
                        <strong>{vehicle.plate}</strong>
                        <p className="mt-1 text-xs text-muted">{vehicle.model}</p>
                      </div>
                      <div className="text-xs leading-5 text-success">
                        CNH em dia
                        <br />
                        Vistoria em dia
                      </div>
                      <div className="hidden md:block">
                        <StatusBadge>Aguardando</StatusBadge>
                      </div>
                    </label>
                  ))}
                </section>
                {ineligible.length > 0 && (
                  <section>
                    <h2 className="mb-3 text-sm font-bold">Não pode participar</h2>
                    <div className="panel divide-y">
                      {ineligible.map((vehicle) => (
                        <article key={vehicle.id} className="flex flex-wrap items-center gap-4 p-5">
                          <input
                            type="checkbox"
                            disabled
                            aria-label={vehicle.driver + ' · documentação irregular'}
                          />
                          <div className="min-w-0 flex-1">
                            <strong>{vehicle.driver}</strong>
                            <p className="mt-1 text-xs text-muted">
                              {vehicle.plate} · {vehicle.model}
                            </p>
                          </div>
                          <StatusBadge tone="red">{vehicle.issues[0]}</StatusBadge>
                          <button
                            className="btn-secondary btn-small"
                            onClick={() => setBlocked(vehicle)}
                          >
                            Ver motivo
                          </button>
                        </article>
                      ))}
                    </div>
                  </section>
                )}
                <div className="flex flex-wrap justify-between gap-3">
                  <Link className="btn-secondary" to={backPath}>
                    <ArrowLeft size={16} />
                    {backLabel}
                  </Link>
                  <button
                    className="btn-primary"
                    disabled={
                      !routeId || !selectedIds.length || selectedIds.length > 30 || action.pending
                    }
                    onClick={() =>
                      action.submit(
                        method === 'DRAW' ? '/scales/draw' : '/scales/queue',
                        { routeId, vehicleIds: selectedIds },
                        method === 'DRAW' ? 'Sorteio registrado.' : 'Ordem registrada.',
                      )
                    }
                  >
                    {method === 'DRAW' ? <Shuffle size={17} /> : <ListOrdered size={17} />}
                    {method === 'DRAW' ? 'Sortear' : 'Preparar fila'}
                    {selectedIds.length > 0 ? ' · ' + selectedIds.length : ''}
                  </button>
                </div>
              </>
            )}
            {blocked && (
              <Dialog
                title="Motorista não pode participar"
                icon={ShieldAlert}
                tone="notice-red"
                onClose={() => setBlocked(null)}
              >
                <strong className="text-lg">{blocked.driver}</strong>
                <p className="mt-1 text-muted">
                  {blocked.plate} · {blocked.model}
                </p>
                <div className="notice notice-red mt-6">
                  <ul className="list-inside list-disc space-y-2">
                    {blocked.issues.map((issue) => (
                      <li key={issue}>{issue}</li>
                    ))}
                  </ul>
                  <p className="mt-3">A documentação precisa estar válida para entrar na fila.</p>
                </div>
                <p className="mt-6 text-muted">
                  Peça ao motorista que procure o administrador do receptivo para atualizar a
                  documentação.
                </p>
                <div className="dialog-actions border-t pt-5">
                  <button className="btn-primary" onClick={() => setBlocked(null)}>
                    Entendido, voltar à seleção
                  </button>
                </div>
              </Dialog>
            )}
          </>
        );
      }}
    </ResourcePage>
  );
}
