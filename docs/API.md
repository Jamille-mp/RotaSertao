# Contratos da API

Prefixo `/api`. Rotas privadas usam `Authorization: Bearer <token>`. Respostas JSON seguem `{ data, message, error }` quando aplicável. `GET /health` e `GET /ready` verificam processo e banco, respectivamente.

| Acesso | Operações |
| --- | --- |
| Público | `GET /privacy`, `POST /auth/login`, `POST /auth/forgot-password`, `POST /auth/reset-password` |
| Sessão individual | `GET /me`, `POST /me/terms` com `version` atual e `accepted: true`, `POST /auth/logout` |
| Conta com ciência registrada | `POST /me/password` |
| Administrador | `PATCH /me` com nome ou e-mail e senha atual; `/registry`, `/staff`, `/scales`, `/dashboard` e `/association` |
| Fiscal do dia | `/scales` e `/patio` da própria rota; não altera cadastros, destinos nem dados financeiros |

- `GET /registry` retorna `{ drivers, routes }`; criação e edição de cadastro exigem uma rota ativa. `GET /staff` retorna os motoristas da rota, respectivas contas e dia do rodízio, independentemente da fila.
- `POST /staff/fiscals` cria uma conta vinculada ao motorista. `PATCH /staff/fiscals/:id` altera nome, e-mail e `dutyWeekday` (`1` a `6` ou `null`), e aceita `swapDuty: true` para trocar dias na mesma rota. A matrícula não entra no corpo de edição.
- `GET /scales` lista rotas, motoristas cadastrados, veículos e escalas de hoje no escopo do usuário. `POST /scales/queue` prepara fila manual; `POST /scales/draw` usa sorteio opcional; `POST /scales/:id/publish` registra o fiscal do dia pelo rodízio. `POST /scales/:id/entries` recebe `vehicleIds` e acrescenta motoristas aptos ao fim da fila de hoje, sem duplicatas nem reordenação. A autorização consulta o cadastro vigente, não o nome histórico da publicação.
- `POST /patio/:id/advance` recebe `queuePosition`, `status` (`BOARDING`, `IN_TRANSIT` ou `COMPLETED`). `POST /patio/:id/requeue` volta ao fim da fila de hoje e `PATCH /patio/:id/planned-time` ajusta o horário previsto (`HH:mm` ou `null`). `GET /patio/:id/trips` retorna as últimas viagens da entrada autorizada. Um novo fiscal da mesma rota pode finalizar viagens que ficaram em andamento.
- `GET /association?month=AAAA-MM` consulta contribuições e despesas. `POST /association/policy` ativa a regra mensal, `/association/contributions` confirma recebimento e `/association/expenses` registra despesas. Não há recebimentos por partida nem endpoints `/shifts` na aplicação atual.
