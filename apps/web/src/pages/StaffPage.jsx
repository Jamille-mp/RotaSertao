import { Pencil, Plus, UsersRound } from 'lucide-react';
import { useState } from 'react';
import { ResourcePage } from '../components/ResourcePage.jsx';
import { Dialog } from '../components/Dialog.jsx';
import { PasswordField } from '../components/PasswordField.jsx';
import { StatusBadge } from '../components/StatusBadge.jsx';
import { useAction, useResource } from '../hooks/useOperationsApi.js';

const week = ['Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado'];

function EditFiscal({ driver, reload, onClose }) {
  const fiscal = driver.fiscal;
  const action = useAction(reload);
  return (
    <Dialog
      title={fiscal ? 'Editar fiscal' : 'Criar acesso de fiscal'}
      icon={UsersRound}
      pending={action.pending}
      onClose={onClose}
    >
      <p className="mb-4 font-semibold">
        {driver.name} · {driver.route.destination}
      </p>
      <form
        className="space-y-4"
        onSubmit={async (event) => {
          event.preventDefault();
          const fields = Object.fromEntries(new FormData(event.currentTarget));
          fields.dutyWeekday = fields.dutyWeekday ? Number(fields.dutyWeekday) : null;
          fields.swapDuty = fields.swapDuty === 'on';
          if (!fiscal) fields.driverId = driver.id;
          if (
            await action.submit(
              fiscal ? '/staff/fiscals/' + fiscal.id : '/staff/fiscals',
              fields,
              'Cadastro de fiscal salvo.',
              fiscal ? 'patch' : 'post',
            )
          )
            onClose();
        }}
      >
        <label className="block">
          <span className="label">Nome da conta</span>
          <input
            className="field"
            name="name"
            defaultValue={fiscal?.name ?? driver.name}
            maxLength={100}
            required
          />
        </label>
        <label className="block">
          <span className="label">E-mail</span>
          <input
            className="field"
            type="email"
            name="email"
            defaultValue={fiscal?.email ?? ''}
            maxLength={254}
            required
          />
        </label>
        <label className="block">
          <span className="label">Matrícula</span>
          <input
            className="field"
            name={fiscal ? undefined : 'registration'}
            readOnly={Boolean(fiscal)}
            defaultValue={fiscal?.registration ?? ''}
            maxLength={30}
            required
          />
        </label>
        <label className="block">
          <span className="label">Dia do rodízio</span>
          <select name="dutyWeekday" className="field" defaultValue={driver.dutyWeekday ?? ''}>
            <option value="">Sem dia fixo</option>
            {week.map((day, index) => (
              <option value={index + 1} key={day}>
                {day}
              </option>
            ))}
          </select>
        </label>
        {fiscal && (
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" name="swapDuty" /> Trocar de dia com o fiscal atual, se ocupado
          </label>
        )}
        {!fiscal && (
          <PasswordField
            label="Senha inicial"
            name="password"
            autoComplete="new-password"
            minLength={12}
            maxLength={72}
            required
          />
        )}
        {action.feedback?.failed && (
          <p role="alert" className="notice notice-red">
            {action.feedback.text}
          </p>
        )}
        <div className="dialog-actions">
          <button
            type="button"
            className="btn-secondary"
            onClick={onClose}
            disabled={action.pending}
          >
            Cancelar
          </button>
          <button className="btn-primary" disabled={action.pending}>
            Salvar
          </button>
        </div>
      </form>
    </Dialog>
  );
}

export function StaffPage() {
  const resource = useResource('/staff');
  const [editing, setEditing] = useState(null);
  return (
    <ResourcePage title="Equipe e fiscais" subtitle="Rodízio semanal por rota." resource={resource}>
      {({ drivers, weekday }) => (
        <>
          {!drivers.length && (
            <p className="panel p-5 text-muted">Nenhum motorista cadastrado em rota ativa.</p>
          )}
          {[...new Set(drivers.map(({ route }) => route.destination))].map((destination) => (
            <section className="panel" aria-label={'Rodízio de ' + destination} key={destination}>
              <h2 className="px-5 py-4 text-lg font-bold">{destination}</h2>
              <ul className="divide-y border-t">
                {drivers
                  .filter(({ route }) => route.destination === destination)
                  .sort((a, b) => (a.dutyWeekday ?? 8) - (b.dutyWeekday ?? 8))
                  .map((driver) => (
                    <li
                      key={driver.id}
                      className="flex flex-wrap items-center justify-between gap-3 px-5 py-3"
                    >
                      <div className="min-w-0">
                        <strong className="break-words">{driver.name}</strong>
                        <p className="mt-1 text-sm text-muted">
                          {week[driver.dutyWeekday - 1] ?? 'Sem dia fixo'}
                          {driver.fiscal ? ' · ' + driver.fiscal.registration : ' · Sem conta'}
                        </p>
                      </div>
                      <div className="flex flex-wrap items-center gap-2">
                        {driver.dutyWeekday === weekday && driver.fiscal?.status === 'ACTIVE' && (
                          <StatusBadge tone="green">Fiscal de hoje</StatusBadge>
                        )}
                        {!driver.fiscal || driver.fiscal.status === 'ACTIVE' ? (
                          <button
                            type="button"
                            title={driver.fiscal ? 'Editar fiscal' : 'Criar acesso'}
                            aria-label={
                              (driver.fiscal ? 'Editar ' : 'Criar acesso de ') + driver.name
                            }
                            className="btn-secondary btn-small"
                            onClick={() => setEditing(driver)}
                          >
                            {driver.fiscal ? <Pencil size={16} /> : <Plus size={16} />}
                          </button>
                        ) : (
                          <StatusBadge>Conta inativa</StatusBadge>
                        )}
                      </div>
                    </li>
                  ))}
              </ul>
            </section>
          ))}
          {editing && (
            <EditFiscal
              driver={editing}
              reload={resource.reload}
              onClose={() => setEditing(null)}
            />
          )}
        </>
      )}
    </ResourcePage>
  );
}
