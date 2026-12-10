import {
  Building2,
  BusFront,
  ChartNoAxesCombined,
  ChevronDown,
  ListOrdered,
  LogOut,
  Settings,
  Truck,
  UsersRound,
  Wallet,
} from 'lucide-react';
import { useRef, useState } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { api, clearSession } from '../lib/api.js';
import { Brand } from './Brand.jsx';
import { Dialog } from './Dialog.jsx';

const adminLinks = [
  ['/dashboard', 'Visão geral', 'Gestão', ChartNoAxesCombined],
  ['/escala', 'Escala do dia', 'Escala', ListOrdered],
  ['/cadastros', 'Motoristas e veículos', 'Frota', Truck],
  ['/equipe', 'Equipe e fiscais', 'Equipe', UsersRound],
  ['/caixa-associacao', 'Caixa da associação', 'Caixa', Wallet],
];
const fiscalLinks = [
  ['/patio', 'Pátio', 'Pátio', BusFront],
  ['/escala', 'Escala do dia', 'Escala', ListOrdered],
];
const today = new Intl.DateTimeFormat('pt-BR', { dateStyle: 'long', timeZone: 'America/Recife' });

export function AppShell({ user, refreshProfile }) {
  const navigate = useNavigate();
  const menu = useRef(null);
  const [confirm, setConfirm] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');
  const admin = user.role === 'ADMIN';
  const links = admin ? adminLinks : fiscalLinks;
  const role = admin ? 'Administração' : 'Fiscal da rota';
  const initials = user.name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0])
    .join('')
    .toUpperCase();

  async function logout() {
    setPending(true);
    setError('');
    try {
      await api.post('/auth/logout');
    } catch (failure) {
      if (failure.response?.status !== 401) {
        setError('Não foi possível encerrar a sessão. Tente novamente.');
        setPending(false);
        return;
      }
    }
    clearSession();
    navigate('/login', { replace: true });
  }
  return (
    <div className="terminal-shell">
      <a
        href="#conteudo"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-md focus:bg-surface focus:px-4 focus:py-2"
      >
        Ir para o conteúdo
      </a>
      <aside className="terminal-sidebar">
        <div className="sidebar-logo">
          <Brand />
        </div>
        <nav className="space-y-2 px-4 pb-5" aria-label="Navegação principal">
          <p className="text-xs font-semibold uppercase text-muted">
            {admin ? 'Gestão' : 'Operação'}
          </p>
          {links.map(([path, label, , Icon]) => (
            <NavLink
              key={path}
              to={path}
              className={({ isActive }) => 'side-link' + (isActive ? ' side-current' : '')}
            >
              <Icon size={19} />
              {label}
            </NavLink>
          ))}
        </nav>
        <div className="sidebar-context">
          <strong>{role}</strong>
          <p className="mt-2 text-xs text-muted">{today.format(new Date())}</p>
        </div>
      </aside>
      <div className="min-w-0">
        <header className="terminal-header">
          <div className="lg:hidden">
            <Brand compact />
          </div>
          <div className="hidden min-w-0 items-center gap-4 lg:flex">
            <Building2 className="text-accent" size={19} />
            <strong>Receptivo de Lotações</strong>
            <time className="border-l pl-4 text-sm text-muted">{today.format(new Date())}</time>
          </div>
          <details
            className="profile-menu ml-auto"
            ref={menu}
            onKeyDown={(event) => {
              if (event.key === 'Escape') {
                menu.current.open = false;
                menu.current.querySelector('summary').focus();
              }
            }}
          >
            <summary className="flex cursor-pointer items-center gap-2.5 rounded-lg border bg-surface p-2">
              <span className="profile-avatar">{initials}</span>
              <span className="min-w-0 text-left">
                <strong className="block truncate text-[13px]">{user.name}</strong>
                <span className="block truncate text-xs text-muted">{role}</span>
              </span>
              <ChevronDown className="shrink-0 text-muted" size={16} />
            </summary>
            <div className="profile-dropdown">
              <p className="border-b p-3 text-sm text-muted">Matrícula {user.registration}</p>
              <NavLink
                className="profile-option mt-2 bg-workspace"
                to="/perfil"
                onClick={() => {
                  menu.current.open = false;
                }}
              >
                <Settings size={18} />
                Meu perfil e configurações
              </NavLink>
              <button
                className="profile-option mt-2 text-danger"
                onClick={() => {
                  menu.current.open = false;
                  setConfirm(true);
                }}
              >
                <LogOut size={18} /> Sair do sistema
              </button>
            </div>
          </details>
        </header>
        <main className="terminal-main" id="conteudo" tabIndex={-1}>
          <Outlet context={{ ...user, refreshProfile }} />
        </main>
      </div>
      <nav className="mobile-nav" aria-label="Navegação móvel">
        {[...links, ['/perfil', 'Perfil', 'Perfil', Settings]].map(([path, , short, Icon]) => (
          <NavLink
            key={path}
            to={path}
            className={({ isActive }) => (isActive ? 'mobile-current' : '')}
          >
            <Icon size={18} />
            {short}
          </NavLink>
        ))}
      </nav>
      {confirm && (
        <Dialog
          title="Sair do sistema?"
          icon={LogOut}
          onClose={() => setConfirm(false)}
          pending={pending}
        >
          <p className="text-muted">Os registros confirmados permanecem salvos.</p>
          {error && (
            <p className="notice notice-red mt-4" role="alert">
              {error}
            </p>
          )}
          <div className="dialog-actions">
            <button className="btn-secondary" disabled={pending} onClick={() => setConfirm(false)}>
              Cancelar
            </button>
            <button className="btn-primary btn-danger" disabled={pending} onClick={logout}>
              Sair
            </button>
          </div>
        </Dialog>
      )}
    </div>
  );
}
