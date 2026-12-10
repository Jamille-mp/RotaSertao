import { ArrowUpRight, Info, Plus, Search, Users } from 'lucide-react';
import { useState } from 'react';
import { Dialog } from '../components/Dialog.jsx';
import { ResourcePage } from '../components/ResourcePage.jsx';
import { useResource, useAction } from '../hooks/useOperationsApi.js';
import { date, routeName } from '../lib/operations-format.js';

const sections = [
  [
    'Dados do motorista',
    'Informe os dados conforme os documentos apresentados.',
    [
      ['name', 'Nome completo', 'Informe o nome do motorista'],
      ['cpf', 'CPF', '000.000.000-00'],
      ['cnh', 'Número da CNH', 'Informe o número'],
      ['cnhExpiresAt', 'Validade da CNH', '', 'date'],
    ],
  ],
  [
    'Dados do veículo',
    'Vincule o veículo ao motorista e registre a validade da vistoria.',
    [
      ['plate', 'Placa', 'Informe a placa'],
      ['model', 'Modelo', 'Informe o modelo'],
      ['inspectionNumber', 'Número da vistoria', 'Informe o documento'],
      ['inspectionExpiresAt', 'Validade da vistoria', '', 'date'],
    ],
  ],
];
const columns =
  'md:grid-cols-[minmax(130px,2fr)_minmax(80px,.75fr)_minmax(80px,.8fr)_minmax(110px,1.1fr)_auto]';
const searchable = (value) =>
  value
    .normalize('NFD')
    .replace(/[\u0300-\u036f\s-]/g, '')
    .toLowerCase();

export function RegistryPage() {
  const resource = useResource('/registry');
  const action = useAction(resource.reload);
  const [creating, setCreating] = useState(false);
  const [editing, setEditing] = useState(null);
  const [selected, setSelected] = useState(null);
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState('all');
  const today = new Intl.DateTimeFormat('sv-SE', { timeZone: 'America/Recife' }).format(new Date());

  return (
    <ResourcePage
      title={editing ? 'Editar cadastro' : creating ? 'Novo cadastro' : 'Motoristas e veículos'}
      subtitle={
        creating || editing
          ? 'Cadastre o motorista e o veículo. Campos com * são obrigatórios.'
          : 'Mantenha os cadastros e a documentação prontos para a operação.'
      }
      resource={resource}
      feedback={action.feedback}
      toolbar={
        !creating &&
        !editing && (
          <button type="button" className="btn-primary" onClick={() => setCreating(true)}>
            <Plus size={17} /> Novo cadastro
          </button>
        )
      }
    >
      {({ drivers, routes }) => {
        const rows = drivers.flatMap((driver) =>
          (driver.vehicles.length ? driver.vehicles : [null]).map((vehicle) => ({
            driver,
            vehicle,
            valid:
              driver.status === 'ACTIVE' &&
              driver.cnhExpiresAt.slice(0, 10) >= today &&
              Boolean(
                vehicle?.status === 'ACTIVE' && vehicle.inspectionExpiresAt.slice(0, 10) >= today,
              ),
          })),
        );
        const matched = rows.filter(
          ({ driver, vehicle, valid }) =>
            (filter === 'all' || (filter === 'valid') === valid) &&
            [driver.name, vehicle?.plate, driver.route?.destination, driver.route?.origin].some(
              (value) => searchable(value ?? '').includes(searchable(search)),
            ),
        );
        const validCount = rows.filter((row) => row.valid).length;

        if (creating || editing)
          return (
            <form
              className="panel p-5 sm:p-7"
              onSubmit={async (event) => {
                event.preventDefault();
                const fields = Object.fromEntries(new FormData(event.currentTarget));
                fields.cpf = fields.cpf.replace(/\D/g, '');
                fields.cnh = fields.cnh.replace(/\D/g, '');
                const path = editing
                  ? '/registry/' + editing.driver.id + '/vehicles/' + editing.vehicle.id
                  : '/registry';
                if (
                  await action.submit(path, fields, 'Cadastro salvo.', editing ? 'put' : 'post')
                ) {
                  setCreating(false);
                  setEditing(null);
                }
              }}
            >
              {sections.map(([heading, description, fields], index) => (
                <section
                  className={`grid gap-5 pb-6 lg:grid-cols-[1fr_3fr] ${index ? 'border-t pt-6' : ''}`}
                  key={heading}
                >
                  <div>
                    <h2 className="text-xl font-bold">{heading}</h2>
                    <p className="mt-1 text-sm text-muted">{description}</p>
                  </div>
                  <div className="grid gap-5 sm:grid-cols-2">
                    {index === 0 && (
                      <label className="min-w-0">
                        <span className="label">Rota *</span>
                        <select
                          name="routeId"
                          className="field"
                          defaultValue={
                            routes.some(({ id }) => id === editing?.driver.routeId)
                              ? editing.driver.routeId
                              : ''
                          }
                          required
                        >
                          <option value="">Selecione a rota</option>
                          {routes.map((route) => (
                            <option key={route.id} value={route.id}>
                              {routeName(route)}
                            </option>
                          ))}
                        </select>
                      </label>
                    )}
                    {fields.map(([name, label, placeholder, type = 'text']) => (
                      <label className="min-w-0" key={name}>
                        <span className="label">{label} *</span>
                        <input
                          className="field"
                          name={name}
                          type={type}
                          placeholder={placeholder}
                          defaultValue={
                            type === 'date'
                              ? (editing?.driver[name] ?? editing?.vehicle[name] ?? '').slice(0, 10)
                              : (editing?.driver[name] ?? editing?.vehicle[name] ?? '')
                          }
                          inputMode={name === 'cpf' || name === 'cnh' ? 'numeric' : undefined}
                          required
                        />
                      </label>
                    ))}
                  </div>
                </section>
              ))}
              <div className="panel flex gap-3 p-4">
                <Info className="mt-0.5 shrink-0 text-muted" size={19} />
                <div>
                  <strong>A documentação precisa estar válida</strong>
                  <p className="mt-1 text-sm text-muted">
                    CNH ou vistoria vencida impede a participação na escala.
                  </p>
                </div>
              </div>
              <div className="dialog-actions">
                <button
                  type="button"
                  className="btn-secondary"
                  disabled={action.pending}
                  onClick={() => {
                    setCreating(false);
                    setEditing(null);
                  }}
                >
                  Cancelar
                </button>
                <button className="btn-primary" disabled={action.pending}>
                  Salvar cadastro
                </button>
              </div>
            </form>
          );

        return (
          <>
            <section className="panel data-table" aria-label="Lista de motoristas e veículos">
              <div className="table-tools">
                <label className="search-field">
                  <Search size={18} />
                  <input
                    className="field"
                    type="search"
                    aria-label="Buscar por nome, placa ou cidade"
                    placeholder="Buscar por nome, placa ou cidade"
                    value={search}
                    onChange={(event) => setSearch(event.target.value)}
                  />
                </label>
                <div className="flex flex-wrap items-center gap-3">
                  <span className="text-sm text-muted">
                    {validCount} em dia · {rows.length - validCount} pendente(s)
                  </span>
                  <select
                    className="btn-secondary btn-small"
                    aria-label="Filtrar documentação"
                    value={filter}
                    onChange={(event) => setFilter(event.target.value)}
                  >
                    <option value="all">Toda a documentação</option>
                    <option value="valid">Em dia</option>
                    <option value="pending">Pendente</option>
                  </select>
                </div>
              </div>
              <div className={`table-head ${columns}`}>
                {['Motorista', 'Placa', 'Modelo', 'Documentação', 'Cadastro'].map((label) => (
                  <span key={label}>{label}</span>
                ))}
              </div>
              {matched.map((row) => (
                <div className={`data-row ${columns}`} key={row.vehicle?.id ?? row.driver.id}>
                  <div className="min-w-0 break-words">
                    <strong>{row.driver.name}</strong>
                    <p className="mt-1 text-xs text-muted">
                      {row.driver.route ? row.driver.route.destination : 'Rota não definida'}
                    </p>
                  </div>
                  <span>{row.vehicle?.plate ?? 'Sem veículo'}</span>
                  <span className="break-words">{row.vehicle?.model ?? '—'}</span>
                  <div>
                    <span className={`state-badge ${row.valid ? 'state-green' : 'state-red'}`}>
                      {row.valid ? 'Em dia' : 'Pendente'}
                    </span>
                  </div>
                  <div>
                    <button
                      type="button"
                      className="btn-secondary btn-small"
                      onClick={() => setSelected(row)}
                    >
                      <ArrowUpRight size={16} /> Ver cadastro
                    </button>
                  </div>
                </div>
              ))}
              {!matched.length && (
                <p className="p-5 text-sm text-muted">Nenhum cadastro encontrado.</p>
              )}
              <div className="table-foot">
                Mostrando {matched.length} de {rows.length} registros
              </div>
            </section>
            <div className="panel flex gap-3 p-4">
              <Info className="mt-0.5 shrink-0 text-muted" size={19} />
              <div>
                <strong>Validades controlam a participação na escala</strong>
                <p className="mt-1 text-sm text-muted">
                  CNH ou vistoria vencida bloqueia a seleção do motorista.
                </p>
              </div>
            </div>
            {selected && (
              <Dialog title="Cadastro" icon={Users} onClose={() => setSelected(null)}>
                <h3 className="text-xl font-bold">{selected.driver.name}</h3>
                <dl className="mt-4 grid gap-4 sm:grid-cols-2">
                  {[
                    ['CPF', selected.driver.cpf],
                    [
                      'Rota',
                      selected.driver.route
                        ? routeName(selected.driver.route)
                        : 'Rota não definida',
                    ],
                    ['CNH', selected.driver.cnh],
                    ['Validade da CNH', date.format(new Date(selected.driver.cnhExpiresAt))],
                    [
                      'Veículo',
                      selected.vehicle
                        ? `${selected.vehicle.plate} · ${selected.vehicle.model}`
                        : 'Não vinculado',
                    ],
                    ['Número da vistoria', selected.vehicle?.inspectionNumber ?? 'Não informado'],
                    [
                      'Validade da vistoria',
                      selected.vehicle
                        ? date.format(new Date(selected.vehicle.inspectionExpiresAt))
                        : '—',
                    ],
                  ].map(([label, value]) => (
                    <div key={label}>
                      <dt className="text-sm text-muted">{label}</dt>
                      <dd className="break-words font-semibold">{value}</dd>
                    </div>
                  ))}
                </dl>
                {selected.vehicle && (
                  <div className="dialog-actions">
                    <button
                      type="button"
                      className="btn-primary"
                      onClick={() => {
                        setEditing(selected);
                        setSelected(null);
                      }}
                    >
                      Editar cadastro
                    </button>
                  </div>
                )}
              </Dialog>
            )}
          </>
        );
      }}
    </ResourcePage>
  );
}
