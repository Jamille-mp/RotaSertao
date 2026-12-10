# RotaSertão

Sistema web de gestão operacional, escala dinâmica e arrecadação para associações de transporte complementar do interior de Pernambuco.

## Escopo

- Cadastro e conformidade de associados e veículos.
- Sorteio auditável da escala diária, sem duplicidades.
- Operação do pátio por estados: aguardando, embarque, trânsito e concluído.
- Rodízio semanal automático, com acesso ao Pátio restrito à rota e ao dia do fiscal.
- Caixa mensal da associação e painel operacional, separados e restritos à administração.
- Termos de uso e aviso de privacidade com ciência versionada.
- Interface responsiva a partir de 360 px.

## Stack

- Frontend: React 18, Vite, Tailwind CSS 3.4 e Axios.
- Backend: Node.js 20, Express, Prisma e API REST.
- Banco: PostgreSQL 16.
- Infraestrutura alvo: Vercel (web), Render (API) e Supabase (PostgreSQL).

## Início rápido

1. Copie `.env.example` para `.env` e ajuste as chaves.
2. Execute `docker compose up -d`.
3. Execute `npm install`.
4. Execute `npm run db:generate` e `npm run db:migrate`.
5. Execute `npm run db:seed`.
6. Execute `npm run dev`.

Web: `http://localhost:5173`  
API: `http://localhost:3333/api`  
Saúde da API: `http://localhost:3333/api/health`

## Credenciais de demonstração

- Administrador: `admin@rotasertao.local`
- Fiscal: `fiscal@rotasertao.local`

Para novas contas, use a senha local definida em `DEMO_ACCOUNT_PASSWORD`. Consulte
[docs/SETUP.md](docs/SETUP.md). Nunca reutilize essas contas em homologação ou produção.

## Publicação

Siga o [guia de deploy](docs/DEPLOY.md) para Vercel, Render e Supabase. Revise [Privacidade e segurança](docs/PRIVACIDADE.md) antes de cadastrar dados reais.
