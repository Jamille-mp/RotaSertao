# Configuração do ambiente

## Requisitos

- Node.js 22 LTS.
- npm 10 ou superior.
- Docker Desktop com Docker Compose.
- Git 2.40 ou superior.
- 4 GB de RAM livres recomendados.

## Instalação

Para criar contas fictícias, defina `DEMO_ACCOUNT_PASSWORD` em `apps/api/.env`, com pelo menos
12 caracteres e uma senha exclusiva para uso local. O seed não redefine as senhas de contas
existentes. Não configure essa variável em homologação ou produção.

```powershell
Copy-Item .env.example .env
Copy-Item apps/api/.env.example apps/api/.env
Copy-Item apps/web/.env.example apps/web/.env
docker compose up -d
npm install
npm run db:generate
npm run db:migrate
npm run db:seed
npm run dev
```

O frontend abre em `http://localhost:5173` e a API em `http://localhost:3333/api`.

## Comandos principais

| Comando              | Finalidade                              |
| -------------------- | --------------------------------------- |
| `npm run dev`        | Inicia API e frontend.                  |
| `npm run build`      | Gera a versão de produção.              |
| `npm test`           | Executa os testes automatizados.        |
| `npm run lint`       | Verifica padrões de código.             |
| `npm run format`     | Formata os arquivos.                    |
| `npm run db:migrate` | Cria ou aplica uma migração local.      |
| `npm run db:seed`    | Carrega contas e dados de demonstração. |
| `npm run db:studio`  | Abre o Prisma Studio.                   |

## Solução de problemas

- Porta 5432 ocupada: altere `POSTGRES_PORT` no `.env`.
- Banco indisponível: verifique `docker compose ps` e `docker compose logs postgres`.
- Prisma desatualizado: execute `npm run db:generate`.
- Login recusado: confirme que a migração e o seed foram executados.
