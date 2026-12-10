# Arquitetura

O RotaSertão é um monólito modular: frontend React/Vite, API Express e PostgreSQL via Prisma. O deploy previsto é Vercel → Render → Supabase. O Docker Compose é usado no desenvolvimento.

O backend separa autenticação e conta, cadastro, escalas, Pátio, painel e associação. O middleware registra a ciência dos termos; cada módulo aplica suas permissões. O Pátio verifica vínculo de rota e dia do rodízio no servidor. Alterações operacionais e financeiras são auditadas na mesma transação.

`apps/api/prisma/schema.prisma` e `apps/api/prisma/migrations` são as fontes da estrutura do banco. Tabelas antigas de cobrança por partida não são apagadas pela migração de retirada do recurso. O Caixa da associação usa registros independentes por competência.

Os controles de tratamento e as verificações de publicação estão em [Privacidade](PRIVACIDADE.md) e [Deploy](DEPLOY.md).
