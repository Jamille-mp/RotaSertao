import { ArrowRight } from 'lucide-react';
import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AuthLayout } from '../components/AuthLayout.jsx';
import { PasswordField } from '../components/PasswordField.jsx';
import { api, storeSession } from '../lib/api.js';

export function LoginPage() {
  const navigate = useNavigate();
  const [form, setForm] = useState({ identifier: '', password: '' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const submit = async (event) => {
    event.preventDefault();
    setError('');
    setLoading(true);
    try {
      const { data } = await api.post('/auth/login', form);
      storeSession(data.data.token);
      navigate(data.data.user.role === 'ADMIN' ? '/dashboard' : '/patio');
    } catch (requestError) {
      setError(
        requestError.response?.data?.message ??
          'Não foi possível acessar. Verifique se a API está ativa.',
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthLayout>
      <h1 className="auth-title">Acesse sua conta</h1>
      <p className="mt-3 text-muted">Entre para acompanhar seu trabalho no terminal.</p>
      <form className="mt-8 space-y-5" onSubmit={submit}>
        <label className="block">
          <span className="label">E-mail ou matrícula</span>
          <input
            className="field"
            autoComplete="username"
            value={form.identifier}
            required
            placeholder="Informe seu e-mail ou matrícula"
            onChange={(event) => setForm({ ...form, identifier: event.target.value })}
          />
        </label>
        <div>
          <PasswordField
            label="Senha"
            autoComplete="current-password"
            placeholder="Digite sua senha"
            value={form.password}
            required
            onChange={(event) => setForm({ ...form, password: event.target.value })}
          />
          <Link className="auth-link mt-2" to="/recuperar-acesso">
            Esqueci minha senha
          </Link>
        </div>
        {error && (
          <p role="alert" className="notice notice-red">
            {error}
          </p>
        )}
        <button className="btn-primary w-full" disabled={loading}>
          <ArrowRight size={16} />
          {loading ? 'Entrando…' : 'Entrar'}
        </button>
      </form>
      <div className="notice mt-7">
        <strong>Precisa de acesso ao sistema?</strong>
        <p className="mt-2 text-muted">
          Solicite sua conta ao administrador do terminal. Se não receber o e-mail de recuperação,
          procure a equipe responsável.
        </p>
      </div>
    </AuthLayout>
  );
}
