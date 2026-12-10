import { Info, LockKeyhole, Pencil, UserRound } from 'lucide-react';
import { useState } from 'react';
import { Link, useNavigate, useOutletContext } from 'react-router-dom';
import { ThemeToggle } from '../components/ThemeToggle.jsx';
import { PasswordField } from '../components/PasswordField.jsx';
import { ResourcePage } from '../components/ResourcePage.jsx';
import { useResource, useAction } from '../hooks/useOperationsApi.js';
import { dutyDayName, routeName } from '../lib/operations-format.js';

const editable = { Nome: 'name', 'E-mail': 'email' };

function ProfileField({ label, value, active, profile, onEdit, onCancel }) {
  const field = editable[label];
  return (
    <div className="min-w-0">
      <dt className="flex items-center gap-2 text-sm text-muted">
        {label}
        {onEdit && !active && (
          <button
            type="button"
            className="btn-secondary btn-small"
            onClick={onEdit}
            title={'Editar ' + label}
            aria-label={'Editar ' + label}
          >
            <Pencil size={14} />
          </button>
        )}
      </dt>
      <dd className="mt-1 break-words font-semibold">
        {!active ? (
          value
        ) : (
          <form
            className="space-y-3"
            onSubmit={async (event) => {
              event.preventDefault();
              if (
                await profile.submit(
                  '/me',
                  Object.fromEntries(new FormData(event.currentTarget)),
                  'Dado atualizado.',
                  'patch',
                )
              )
                onCancel();
            }}
          >
            <label>
              <span className="sr-only">{'Novo valor: ' + label}</span>
              <input
                className="field"
                name={field}
                type={field === 'email' ? 'email' : 'text'}
                defaultValue={value}
                maxLength={{ name: 100, email: 254, registration: 30 }[field]}
                required
              />
            </label>
            <PasswordField
              label="Senha atual"
              name="currentPassword"
              autoComplete="current-password"
              required
            />
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                className="btn-secondary btn-small"
                disabled={profile.pending}
                onClick={onCancel}
              >
                Cancelar
              </button>
              <button className="btn-primary btn-small" disabled={profile.pending}>
                Salvar
              </button>
            </div>
          </form>
        )}
      </dd>
    </div>
  );
}

export function ProfilePage() {
  const resource = useResource('/me');
  const action = useAction(resource.reload);
  const { refreshProfile } = useOutletContext();
  const profile = useAction(() => Promise.all([resource.reload(), refreshProfile()]));
  const [editing, setEditing] = useState('');
  const navigate = useNavigate();
  return (
    <ResourcePage
      title="Meu perfil e configurações"
      subtitle="Confira sua identificação e mantenha sua conta segura."
      resource={resource}
      feedback={profile.feedback ?? action.feedback}
    >
      {(user) => (
        <>
          <section
            className="panel flex flex-wrap items-center justify-between gap-3 p-5"
            aria-label="Preferências e privacidade"
          >
            <div className="flex items-center gap-3">
              <ThemeToggle />
              <span className="font-semibold">Modo noturno</span>
            </div>
            <Link className="btn-secondary btn-small" to="/privacidade">
              Termos e privacidade
            </Link>
          </section>
          <section className="panel p-5 sm:p-6">
            <h2 className="mb-5 flex items-center gap-3 text-xl font-bold">
              <UserRound className="text-muted" size={20} /> Meu perfil
            </h2>
            <dl>
              {[
                [
                  ['Nome', user.name],
                  ['Matrícula', user.registration],
                  ['Função', user.role === 'ADMIN' ? 'Administrador' : 'Fiscal da rota'],
                ],
                [
                  ['E-mail', user.email],
                  ...(user.role === 'FISCAL'
                    ? [
                        ['Rota', user.duty?.route ? routeName(user.duty.route) : 'Não vinculada'],
                        ['Dia do rodízio', dutyDayName(user.duty?.weekday)],
                      ]
                    : [['Terminal', 'Receptivo de Lotações']]),
                ],
              ].map((group, index) => (
                <div
                  className={`grid gap-4 sm:grid-cols-3 ${index ? 'mt-5 border-t pt-5' : ''}`}
                  key={group[0][0]}
                >
                  {group.map(([label, value]) => (
                    <ProfileField
                      key={label}
                      label={label}
                      value={value}
                      active={editing === label}
                      profile={profile}
                      onEdit={
                        user.role === 'ADMIN' && editable[label]
                          ? () => {
                              profile.clearFeedback();
                              action.clearFeedback();
                              setEditing(label);
                            }
                          : null
                      }
                      onCancel={() => setEditing('')}
                    />
                  ))}
                </div>
              ))}
            </dl>
            {user.role !== 'ADMIN' && (
              <p className="mt-6 text-sm text-muted">
                Para atualizar seus dados, procure o administrador.
              </p>
            )}
          </section>
          <form
            onSubmit={async (event) => {
              event.preventDefault();
              profile.clearFeedback();
              await action.submit(
                '/me/password',
                Object.fromEntries(new FormData(event.currentTarget)),
                'Senha alterada.',
              );
            }}
          >
            <section className="panel p-5 sm:p-6">
              <h2 className="flex items-center gap-3 text-xl font-bold">
                <LockKeyhole className="text-muted" size={20} /> Segurança
              </h2>
              <p className="mb-5 mt-1 text-muted">
                Para trocar a senha, informe sua senha atual e confirme a nova.
              </p>
              <div className="grid gap-5 md:grid-cols-3">
                <PasswordField
                  label="Senha atual"
                  name="currentPassword"
                  placeholder="Informe a senha atual"
                  autoComplete="current-password"
                  required
                />
                <PasswordField
                  label="Nova senha"
                  name="password"
                  placeholder="Crie uma nova senha"
                  autoComplete="new-password"
                  minLength={12}
                  required
                />
                <PasswordField
                  label="Confirmar nova senha"
                  name="confirmation"
                  placeholder="Repita a nova senha"
                  autoComplete="new-password"
                  minLength={12}
                  required
                />
              </div>
              <div className="panel mt-5 flex gap-3 p-4">
                <Info size={19} className="mt-0.5 shrink-0 text-muted" />
                <div>
                  <strong>Use uma senha que só você conheça</strong>
                  <p className="mt-1 text-sm text-muted">
                    Não use seu nome ou matrícula e não compartilhe sua senha.
                  </p>
                </div>
              </div>
            </section>
            <div className="dialog-actions">
              <button
                className="btn-secondary"
                type="button"
                disabled={action.pending}
                onClick={() => navigate(user.role === 'ADMIN' ? '/dashboard' : '/patio')}
              >
                Cancelar
              </button>
              <button className="btn-primary" disabled={action.pending}>
                Salvar alterações
              </button>
            </div>
          </form>
        </>
      )}
    </ResourcePage>
  );
}
