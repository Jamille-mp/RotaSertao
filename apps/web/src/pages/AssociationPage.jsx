import { Banknote, Plus, Wallet } from 'lucide-react';
import { useState } from 'react';
import { Dialog } from '../components/Dialog.jsx';
import { ResourcePage } from '../components/ResourcePage.jsx';
import { StatusBadge } from '../components/StatusBadge.jsx';
import { useAction, useResource } from '../hooks/useOperationsApi.js';
import { currency, date } from '../lib/operations-format.js';

const categories = {
  FARDAMENTO: 'Fardamento',
  MANUTENCAO: 'Manutenção',
  OUTROS: 'Outras despesas',
};
const amount = (cents) => currency.format(cents / 100);

function ExpenseForm({ action, month, onClose }) {
  return (
    <form
      className="space-y-4"
      onSubmit={async (event) => {
        event.preventDefault();
        const fields = Object.fromEntries(new FormData(event.currentTarget));
        const amountCents = Math.round(Number(fields.amount.replace(',', '.')) * 100);
        const saved = await action.submit(
          '/association/expenses',
          { month, category: fields.category, description: fields.description, amountCents },
          'Despesa registrada.',
        );
        if (saved) onClose();
      }}
    >
      <label className="block">
        <span className="label">Categoria</span>
        <select name="category" className="field" required>
          {Object.entries(categories).map(([key, label]) => (
            <option key={key} value={key}>
              {label}
            </option>
          ))}
        </select>
      </label>
      <label className="block">
        <span className="label">Descrição</span>
        <input name="description" className="field" minLength={3} maxLength={160} required />
      </label>
      <label className="block">
        <span className="label">Valor em reais</span>
        <input
          name="amount"
          className="field"
          inputMode="decimal"
          pattern="[0-9]{1,6}([,.][0-9]{1,2})?"
          placeholder="0,00"
          required
        />
      </label>
      <div className="dialog-actions">
        <button className="btn-primary" disabled={action.pending}>
          Registrar despesa
        </button>
      </div>
    </form>
  );
}

export function AssociationPage() {
  const [month, setMonth] = useState('');
  const [dialog, setDialog] = useState(null);
  const resource = useResource(
    '/association' + (month ? '?month=' + encodeURIComponent(month) : ''),
  );
  const action = useAction(resource.reload);
  const onClose = () => setDialog(null);
  return (
    <ResourcePage
      title="Caixa da associação"
      subtitle="Contribuições mensais e despesas da equipe."
      resource={resource}
      feedback={dialog ? null : action.feedback}
    >
      {(data) => {
        const received = data.drivers.reduce(
          (total, driver) => total + (driver.payment?.amountCents ?? 0),
          0,
        );
        const expenses = data.expenses.reduce((total, item) => total + item.amountCents, 0);
        const due = data.drivers.filter(({ expected, payment }) => expected && !payment).length;
        const activeMonth =
          data.startMonth && data.month >= data.startMonth && data.month <= data.currentMonth;
        return (
          <>
            <div className="flex flex-wrap items-end justify-between gap-3">
              <label>
                <span className="label">Competência</span>
                <input
                  type="month"
                  className="field"
                  value={data.month}
                  max={data.currentMonth}
                  onChange={(event) => setMonth(event.target.value)}
                />
              </label>
              {activeMonth && (
                <button
                  type="button"
                  className="btn-primary"
                  onClick={() => {
                    action.clearFeedback();
                    setDialog('expense');
                  }}
                >
                  <Plus size={17} /> Registrar despesa
                </button>
              )}
            </div>
            {!data.startMonth && (
              <section className="panel flex flex-wrap items-center justify-between gap-3 p-5">
                <strong>Contribuição mensal ainda não configurada</strong>
                <button
                  className="btn-secondary"
                  type="button"
                  onClick={() => {
                    action.clearFeedback();
                    setDialog('policy');
                  }}
                >
                  Configurar contribuição
                </button>
              </section>
            )}
            <dl className="grid gap-3 sm:grid-cols-3">
              {[
                ['Contribuições recebidas', amount(received)],
                ['Despesas registradas', amount(expenses)],
                ['Saldo da competência', amount(received - expenses)],
              ].map(([label, value]) => (
                <div className="panel p-5" key={label}>
                  <dt className="text-sm text-muted">{label}</dt>
                  <dd className="mt-2 text-2xl font-bold">{value}</dd>
                </div>
              ))}
            </dl>
            <section className="panel" aria-labelledby="contributions">
              <div className="flex flex-wrap items-center justify-between gap-2 px-5 py-4">
                <div>
                  <h2 className="text-lg font-bold" id="contributions">
                    Contribuições
                  </h2>
                  <p className="text-sm text-muted">
                    {amount(data.contribution)} por motorista · Vencimento dia {data.dueDay}
                  </p>
                </div>
                {activeMonth && (
                  <StatusBadge tone={due ? 'amber' : 'green'}>{due} a receber</StatusBadge>
                )}
              </div>
              {data.drivers.length === 0 && (
                <p className="border-t p-5 text-sm text-muted">
                  Nenhum motorista cadastrado em rota ativa.
                </p>
              )}
              <ul className="divide-y">
                {data.drivers.map((driver) => (
                  <li
                    className="flex flex-wrap items-center justify-between gap-3 border-t px-5 py-3"
                    key={driver.id}
                  >
                    <div>
                      <strong>{driver.name}</strong>
                      <p className="text-sm text-muted">{driver.route ?? 'Sem rota'}</p>
                    </div>
                    {driver.payment ? (
                      <StatusBadge tone="green">
                        Recebido · {date.format(new Date(driver.payment.receivedAt))}
                      </StatusBadge>
                    ) : driver.expected ? (
                      <button
                        className="btn-secondary btn-small"
                        type="button"
                        onClick={() => {
                          action.clearFeedback();
                          setDialog(driver);
                        }}
                      >
                        <Banknote size={16} /> Registrar recebimento
                      </button>
                    ) : (
                      <span className="text-sm text-muted">Não aplicável</span>
                    )}
                  </li>
                ))}
              </ul>
            </section>
            <section className="panel" aria-labelledby="expenses">
              <h2 id="expenses" className="px-5 py-4 text-lg font-bold">
                Despesas
              </h2>
              {!data.expenses.length ? (
                <p className="border-t p-5 text-sm text-muted">
                  Nenhuma despesa registrada nesta competência.
                </p>
              ) : (
                <ul className="divide-y border-t">
                  {data.expenses.map((item) => (
                    <li key={item.id} className="flex flex-wrap justify-between gap-2 px-5 py-3">
                      <div className="min-w-0 break-words">
                        <strong>{item.description}</strong>
                        <p className="text-sm text-muted">{categories[item.category]}</p>
                      </div>
                      <strong>{amount(item.amountCents)}</strong>
                    </li>
                  ))}
                </ul>
              )}
            </section>
            {dialog && (
              <Dialog
                title={
                  dialog === 'expense'
                    ? 'Registrar despesa'
                    : dialog === 'policy'
                      ? 'Configurar contribuição'
                      : 'Confirmar recebimento'
                }
                icon={Wallet}
                onClose={onClose}
                pending={action.pending}
              >
                {dialog === 'expense' ? (
                  <ExpenseForm action={action} month={data.month} onClose={onClose} />
                ) : dialog === 'policy' ? (
                  <form
                    onSubmit={async (event) => {
                      event.preventDefault();
                      const start = new FormData(event.currentTarget).get('month');
                      if (
                        await action.submit(
                          '/association/policy',
                          { month: start },
                          'Contribuição configurada.',
                        )
                      )
                        onClose();
                    }}
                  >
                    <p className="mb-4 text-sm text-muted">
                      Contribuição mensal de {amount(data.contribution)}. Após o dia {data.dueDay},
                      atrasos a partir da competência inicial impedem novos embarques.
                    </p>
                    <label>
                      <span className="label">Primeira competência</span>
                      <input
                        className="field"
                        type="month"
                        name="month"
                        min={data.currentMonth}
                        defaultValue={data.currentMonth}
                        required
                      />
                    </label>
                    <div className="dialog-actions">
                      <button className="btn-primary" disabled={action.pending}>
                        Ativar regra
                      </button>
                    </div>
                  </form>
                ) : (
                  <>
                    <p>
                      Confirmar {amount(data.contribution)} recebidos de{' '}
                      <strong>{dialog.name}</strong>?
                    </p>
                    <div className="dialog-actions">
                      <button
                        className="btn-primary"
                        disabled={action.pending}
                        onClick={async () => {
                          if (
                            await action.submit(
                              '/association/contributions',
                              { driverId: dialog.id, month: data.month },
                              'Contribuição registrada.',
                            )
                          )
                            onClose();
                        }}
                      >
                        Confirmar recebimento
                      </button>
                    </div>
                  </>
                )}
                {action.feedback?.failed && (
                  <p role="alert" className="mt-4 notice notice-red">
                    {action.feedback.text}
                  </p>
                )}
              </Dialog>
            )}
          </>
        );
      }}
    </ResourcePage>
  );
}
