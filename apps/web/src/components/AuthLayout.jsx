import { ListOrdered, LockKeyhole, ShieldCheck, Wallet } from 'lucide-react';
import { Brand } from './Brand.jsx';
import { Link } from 'react-router-dom';

export function AuthLayout({ children }) {
  return (
    <main className="auth-layout">
      <section className="auth-intro">
        <Brand inverse />
        <div className="auth-copy">
          <p className="text-[#e4c7b6]">Receptivo de Lotações de Arcoverde</p>
          <p className="auth-statement">
            A rotina do terminal,
            <br />
            em ordem.
          </p>
          <p className="text-lg text-[#c1cbc4]">
            Da organização da fila à conferência do caixa. Um só lugar para cuidar de cada partida.
          </p>
          <ul className="auth-benefits">
            <li>
              <ListOrdered size={20} />
              Uma fila justa e transparente
            </li>
            <li>
              <Wallet size={20} />
              Fiscal da rota conforme o rodízio
            </li>
            <li>
              <ShieldCheck size={20} />
              Documentação em dia para seguir
            </li>
          </ul>
        </div>
        <footer className="flex justify-between gap-4 text-xs text-[#b3beb6]">
          <span>Arcoverde · Pernambuco</span>
          <span>Acesso interno</span>
        </footer>
      </section>
      <section className="auth-main">
        <div className="auth-mobile-brand">
          <Brand />
        </div>
        <div className="flex items-center justify-between gap-3">
          <p className="auth-restricted">
            <LockKeyhole size={16} className="shrink-0" />
            Área restrita à equipe do receptivo
          </p>
        </div>
        <div className="auth-content">{children}</div>
        <footer className="text-xs text-muted">
          <Link className="underline" to="/privacidade">
            Termos e privacidade
          </Link>
        </footer>
      </section>
    </main>
  );
}
