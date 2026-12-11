# Homologação do RotaSertão

**Data de referência:** 10 de dezembro de 2026. Demonstração acadêmica com dados fictícios, sem operação real do terminal.

- [Interface na Vercel](https://rotasertao.vercel.app/login) e [prontidão da API no Render](https://rotasertao-api.onrender.com/api/ready).
- [Repositório no GitHub](https://github.com/Jamille-mp/RotaSertao), commit inicial de homologação `75a7a91` e [validação desse commit](https://github.com/Jamille-mp/RotaSertao/actions/runs/48463147293).
- O banco PostgreSQL está em um projeto Supabase dedicado. A API aplica as migrações ao iniciar. O banco local não foi importado.

## Cenários verificados

| Cenário                 | Evidência                                                                                                                                                                                               |
| ----------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Disponibilidade         | Login e recuperação abriram por URL direta. A API retornou HTTP 200 em `/api/ready`; o preflight aceitou a origem da Vercel. A abertura da página de recuperação não comprova entrega de e-mail.        |
| Identidade e acesso     | Login de administrador e fiscal no ambiente publicado. O fiscal do plantão abriu a escala; fora do plantão, a operação foi bloqueada.                                                                   |
| Cadastros e escala      | Três rotas saindo de Arcoverde: Buíque, Tupanatinga e Sertânia. Seis motoristas, veículos e contas de fiscal fictícios por rota; rodízio de segunda a sábado. Filas publicadas em Buíque e Tupanatinga. |
| Pátio                   | Em Tupanatinga, as seis entradas apareceram na mesma ordem da escala. Uma viagem fictícia teve embarque, saída e retorno registrados, sem etapa de cobrança por partida.                                |
| Caixa da associação     | Em dezembro de 2026, a usuária confirmou a conferência de um recebimento fictício de R$ 50, uma despesa fictícia de R$ 20 e saldo de R$ 30. Não houve movimentação bancária.                            |
| Integração automatizada | A CI validou migrações, testes e build. Os testes cobrem contribuição duplicada, vencimento após o dia 10 e consumo único do token de recuperação com envio simulado.                                   |

## Limites e pendências

- Validar a entrega real de e-mail com um remetente SMTP verificado e uma conta de teste que receba mensagens.
- Confirmar no ambiente publicado o bloqueio de novo embarque por contribuição vencida e a preservação do retorno. Não manipular o relógio do ambiente público para produzir evidência.
- Confirmar a troca de qualquer credencial exposta durante a preparação. Não incluir senhas, chaves, documentos pessoais nem a conexão do banco nas evidências.
- Horários, mensalidade e rodízio são escolhas do cenário demonstrado. Não afirmam que o terminal opera com a mesma regra. Validação em campo e autorização para dados reais ficam fora desta homologação.

## Evidências para o relatório

1. Escala do dia com as seis posições, sem dados pessoais.
2. Histórico do Pátio com saída e retorno da viagem fictícia.
3. Caixa da associação com o mês e o saldo, sem qualquer comprovante real.
4. Mensagem do fiscal fora do plantão e execução bem-sucedida do GitHub Actions.

Para a apresentação, siga o [roteiro de demonstração](DEMONSTRACAO.md). Para reproduzir a infraestrutura, consulte o [guia de publicação](DEPLOY.md).
