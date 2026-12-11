# Publicação do RotaSertão

Arquitetura do DEI: **Vercel (React) → Render (API) → Supabase (PostgreSQL)**. O Docker Compose serve somente para desenvolvimento local. Não publique arquivos `.env`, credenciais de teste, dumps locais ou registros com CPF/CNH.

## Antes de publicar

- Em uma cópia limpa com a versão de Node da `.nvmrc`, siga a ordem da CI: `npm ci`, `npm run db:generate`, `npm run db:deploy -w @rotasertao/api`, `npm run lint`, `npm test` e `npm run build`. Para o teste de integração, use um banco PostgreSQL descartável e informe `DATABASE_URL` e `ROTASERTAO_TEST_DATABASE_URL` apontando para o mesmo esquema com prefixo `rotasertao_integration`. Nunca aponte essa sequência de testes para produção.
- Confira que a migração `20261208233000_route_duty` está no commit publicado. Ela adiciona os vínculos de motorista e designação por dia; não designa fiscais automaticamente nem altera as escalas existentes.
- Passe primeiro por homologação. A aprovação local não substitui o teste de conexão Render → Supabase, CORS, navegação direta da Vercel e entrega de e-mail real. Não promova uma versão com CI vermelha.

## 1. Repositório independente

- A homologação usa o [repositório público exclusivo do RotaSertão](https://github.com/Jamille-mp/RotaSertao). Confira `git remote -v` antes de publicar; não use o remoto do DecisionLog.
- Trabalhe a partir de `origin/main` e revise os arquivos e o histórico antes do push. Não use `--all` nem `--mirror`: o histórico anterior fica local. Autorize o acesso dos serviços somente ao repositório do RotaSertão.
- Consulte o [registro da homologação](HOMOLOGACAO.md) para o commit de referência e as verificações.

## 2. Banco Supabase

- Crie um projeto Supabase exclusivo. Em **Connect**, selecione **Session pooler**, porta **5432**, e copie a URI PostgreSQL para `DATABASE_URL` no Render. Use `sslmode=require`; a senha precisa estar codificada como componente de URL. Não use a chave pública da API Supabase no lugar da URI PostgreSQL.
- Utilize um banco ou projeto separado para homologação. Não importe o banco local. Use `prisma migrate deploy` para aplicar o histórico de migrações; não execute `migrate dev`, `db push` nem o seed de desenvolvimento no banco publicado.
- Preserve o banco entre deploys. Antes de atualização de produção, faça backup e verifique como restaurá-lo no plano escolhido.

## 3. API Render

- A homologação foi criada manualmente em **New → Web Service → Public Git Repository**, usando a URL do repositório, a branch `main`, Node, plano gratuito e diretório raiz vazio. O `render.yaml` é a configuração equivalente para quem usar um Blueprint; ele não gerencia o serviço manual já criado.
- Use `NODE_ENV=production`, Node 22 e `/api/ready` como **Health Check Path**.

**Build Command**

```sh
npm ci --include=dev && npm run db:generate && npm run build -w @rotasertao/api
```

**Start Command**

```sh
npm run db:deploy -w @rotasertao/api && npm run start -w @rotasertao/api
```

- Defina `DATABASE_URL` e `WEB_URL` (origem HTTPS da Vercel, sem barra final e sem caminho). Configure também `PRIVACY_CONTROLLER` e `PRIVACY_CONTACT` com os dados reais de privacidade. Consulte o [checklist de privacidade](PRIVACIDADE.md).
- Deixe o Render gerar `JWT_SECRET`. A primeira inicialização aplica as migrações antes de iniciar a API. Em serviço pago, mova a migração para **Pre-Deploy Command** e deixe o Start Command apenas iniciar a aplicação; não execute ambos.
- Em produção, configure `SMTP_HOST`, `SMTP_PORT`, `SMTP_FROM`, `SMTP_USER` e `SMTP_PASSWORD` com um remetente verificado. No plano gratuito, portas SMTP 25, 465 e 587 são bloqueadas; use um provedor que ofereça 2525 com STARTTLS ou um plano que permita a porta desejada. Valide a entrega da mensagem antes de apresentar a recuperação de senha.
- Confirme `https://<servico>.onrender.com/api/ready` com HTTP 200. `/api/health` verifica apenas o processo.

## 4. Frontend Vercel

- Importe o mesmo repositório, com **Root Directory** na raiz, Node.js 22 e as opções do `vercel.json`.
- Defina `VITE_API_URL=https://<servico>.onrender.com/api` no ambiente correto e faça um novo deploy se alterar o valor. Variáveis `VITE_*` são públicas; não coloque segredos nelas. Para API fora do domínio do Render, ajuste também `connect-src` no `vercel.json`.
- Abra diretamente `/login` e `/recuperar-acesso` e atualize a página. O fallback da SPA deve funcionar em ambas. Confirme login com a origem exata em `WEB_URL`.

## 5. Contas e aceite

- Depois de migrar o banco, execute `npm run account:provision -w @rotasertao/api` em sessão temporária com `DATABASE_URL`, `ACCOUNT_NAME`, `ACCOUNT_EMAIL`, `ACCOUNT_REGISTRATION`, `ACCOUNT_PASSWORD` e `ACCOUNT_ROLE=ADMIN`. Crie contas de fiscais na interface, vinculadas a motoristas já cadastrados. Use senhas exclusivas e feche a sessão após provisionar.
- Para o recorte inicial, provisione Arcoverde → Buíque, Arcoverde → Tupanatinga e Arcoverde → Sertânia com `npm run route:provision -w @rotasertao/api`, informando `DATABASE_URL`, `ROUTE_ORIGIN` e `ROUTE_DESTINATION`. Omita `ROUTE_FEE`: não foi confirmada uma cobrança por partida nessas rotas. O comando não sobrescreve rotas existentes. Revise e atribua um vínculo de rota por motorista antes de publicar a primeira escala após a migração `20261209000000_driver_route`.
- Cadastre em homologação apenas dados fictícios. Confira login nos dois perfis, aceite da versão atual, matrícula imutável, cadastros, escala, embarque, saída, retorno, logout e recuperação por e-mail. Não execute o seed local.
- Confirme que o fiscal só acessa a escala e o Pátio no seu dia e na rota vinculada. Ele prepara, publica e acrescenta motoristas aptos sem mudar a ordem já registrada, sem acesso a cadastros ou caixa. A administração observa todas as escalas e presta apoio, sem operar o Pátio.
- A migração `20261209220000_association_and_weekly_duty` cria o rodízio e o livro financeiro. Antes de ativar mensalidades em **Caixa da associação**, valide a regra com a associação e defina a primeira competência. Em homologação, teste contribuição duplicada, despesa, vencimento e bloqueio de novo embarque sem bloquear retorno. Não use pagamentos fictícios como registros reais.
- Registre URL, commit publicado, migrações, resultados e evidências sem dados pessoais. Não libere produção até concluir o checklist.
- Para reversão, retorne o frontend e a API a uma versão compatível com o banco atual. Não reverta migrações nem restaure backup automaticamente; avalie perda de dados e compatibilidade primeiro.

Referências: [Vercel: configuração](https://vercel.com/docs/project-configuration/vercel-json), [Render: Web Services](https://render.com/docs/web-services), [Render: Blueprint](https://render.com/docs/blueprint-spec), [Render: SMTP](https://render.com/articles/can-i-send-email-over-smtp-from-render), [Supabase: Prisma](https://supabase.com/docs/guides/database/prisma).
