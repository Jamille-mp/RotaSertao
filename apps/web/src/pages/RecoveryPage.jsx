import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, CircleCheck, Mail } from 'lucide-react';
import { AuthLayout } from '../components/AuthLayout.jsx';
import { PasswordField } from '../components/PasswordField.jsx';
import { api, clearSession } from '../lib/api.js';

export function RecoveryPage({ reset = false }) {
  const [result, setResult] = useState(null);
  const [pending, setPending] = useState(false);
  const token = reset ? new URLSearchParams(window.location.hash.slice(1)).get('token') : null;
  const validLink = !reset || /^[a-f0-9]{64}$/.test(token ?? '');

  async function submit(event) {
    event.preventDefault();
    const fields = new FormData(event.currentTarget);
    if (reset && fields.get('password') !== fields.get('confirmation')) {
      setResult({ error: 'As senhas não coincidem.' });
      return;
    }
    setPending(true);
    setResult(null);
    try {
      const { data } = await api.post(
        reset ? '/auth/reset-password' : '/auth/forgot-password',
        reset ? { token, password: fields.get('password') } : { email: fields.get('email') },
      );
      if (reset) {
        clearSession();
        window.history.replaceState(null, '', window.location.pathname);
      }
      setResult({ message: reset ? 'Senha redefinida. Entre com a nova senha.' : data.message });
    } catch (error) {
      setResult({
        error: error.response?.data?.message ?? 'Não foi possível concluir. Tente novamente.',
      });
    } finally {
      setPending(false);
    }
  }

  if (result?.message)
    return (
      <AuthLayout>
        <span className={`dialog-icon mb-8 ${reset ? 'notice-green' : ''}`}>
          {reset ? <CircleCheck size={22} /> : <Mail size={22} />}
        </span>
        <h1 className="auth-title">{reset ? 'Senha atualizada' : 'Confira seu e-mail'}</h1>
        <p className="mt-3 text-muted" role="status">
          {reset ? 'Use sua nova senha para entrar no RotaSertão.' : result.message}
        </p>
        {!reset && (
          <p className="notice mt-7 text-muted">
            Verifique também a pasta de spam ou lixo eletrônico.
          </p>
        )}
        <Link className="btn-primary mt-7 w-full" to="/login">
          <ArrowRight size={16} />
          {reset ? 'Ir para o login' : 'Voltar ao login'}
        </Link>
        {!reset && (
          <div className="mt-5 text-center">
            <button className="auth-link" onClick={() => setResult(null)}>
              Tentar outro e-mail
            </button>
          </div>
        )}
      </AuthLayout>
    );

  return (
    <AuthLayout>
      <h1 className="auth-title">{reset ? 'Crie uma nova senha' : 'Esqueceu sua senha?'}</h1>
      <p className="mt-3 text-muted">
        {reset
          ? 'Use uma senha longa e exclusiva. Não compartilhe com outras pessoas.'
          : 'Informe o e-mail cadastrado para receber as instruções de recuperação.'}
      </p>
      {result?.error && (
        <p role="alert" className="notice notice-red mt-5">
          {result.error}
        </p>
      )}
      {!validLink && (
        <p className="notice notice-red mt-5" role="alert">
          Link inválido.{' '}
          <Link className="underline" to="/recuperar-acesso">
            Solicitar novo link
          </Link>
        </p>
      )}
      {validLink && (
        <form className="mt-8 space-y-5" onSubmit={submit}>
          {reset ? (
            <>
              <PasswordField
                label="Nova senha"
                name="password"
                placeholder="Digite sua nova senha"
                autoComplete="new-password"
                minLength={12}
                maxLength={72}
                required
              />
              <PasswordField
                label="Confirmar nova senha"
                name="confirmation"
                placeholder="Digite novamente sua nova senha"
                autoComplete="new-password"
                minLength={12}
                maxLength={72}
                required
              />
            </>
          ) : (
            <label className="block">
              <span className="label">E-mail cadastrado</span>
              <input
                className="field"
                type="email"
                name="email"
                placeholder="seuemail@exemplo.com"
                autoComplete="email"
                maxLength={254}
                required
              />
            </label>
          )}
          <button className="btn-primary w-full" disabled={pending}>
            <ArrowRight size={16} />
            {pending ? 'Aguarde…' : reset ? 'Salvar nova senha' : 'Enviar instruções'}
          </button>
        </form>
      )}
      <div className="mt-5 text-center">
        <Link className="auth-link" to="/login">
          Voltar ao login
        </Link>
      </div>
      {!reset && (
        <p className="notice mt-7 text-muted">
          Não tem acesso ao e-mail? Procure o administrador do terminal.
        </p>
      )}
    </AuthLayout>
  );
}
