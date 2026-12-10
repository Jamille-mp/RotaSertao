import { Link, Navigate, useNavigate } from 'react-router-dom';
import { api, clearSession, sessionToken } from '../lib/api.js';
import { useAction, useResource } from '../hooks/useOperationsApi.js';
import { PrivacyContent } from './PrivacyContent.jsx';

export function SessionLayout({ Shell }) {
  return sessionToken() ? <Session Shell={Shell} /> : <Navigate to="/login" replace />;
}

function Session({ Shell }) {
  const resource = useResource('/me');
  if (!sessionToken()) return <Navigate to="/login" replace />;
  if (resource.error)
    return (
      <main className="space-y-4 p-6">
        <p role="alert">{resource.error}</p>
        <button className="btn-secondary" onClick={() => resource.reload()}>
          Tentar novamente
        </button>
        <Link className="btn-secondary" to="/login">
          Voltar ao login
        </Link>
      </main>
    );
  if (!resource.data)
    return (
      <p className="p-6" role="status">
        Verificando sessão…
      </p>
    );
  if (!resource.data.privacy.accepted)
    return <TermsGate policy={resource.data.privacy} reload={resource.reload} />;
  return <Shell user={resource.data} refreshProfile={resource.reload} />;
}

function TermsGate({ policy, reload }) {
  const action = useAction(reload);
  const navigate = useNavigate();
  return (
    <main className="mx-auto max-w-3xl space-y-5 p-5 sm:p-8">
      <PrivacyContent policy={policy} />
      <form
        className="border-t pt-5"
        onSubmit={(event) => {
          event.preventDefault();
          void action.submit(
            '/me/terms',
            { version: policy.version, accepted: true },
            'Leitura registrada.',
          );
        }}
      >
        <label className="flex items-start gap-3">
          <input type="checkbox" className="mt-1" required /> Li os termos de uso e tomei ciência do
          aviso de privacidade.
        </label>
        {action.feedback?.failed && (
          <p className="notice notice-red mt-4" role="alert">
            {action.feedback.text}
          </p>
        )}
        <div className="dialog-actions">
          <button
            type="button"
            className="btn-secondary"
            onClick={async () => {
              try {
                await api.post('/auth/logout');
              } finally {
                clearSession();
                navigate('/login', { replace: true });
              }
            }}
          >
            Sair
          </button>
          <button className="btn-primary" disabled={action.pending}>
            Continuar
          </button>
        </div>
      </form>
    </main>
  );
}

export function RolePage({ user, role, children }) {
  return [role].flat().includes(user.role) ? (
    children
  ) : (
    <Navigate to={user.role === 'ADMIN' ? '/dashboard' : '/patio'} replace />
  );
}
