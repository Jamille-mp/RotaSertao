# Privacidade e segurança

O aceite registra a ciência sobre a versão e a data. Ele não substitui a escolha, pela organização controladora, da base legal adequada para cada finalidade. Não utilize dados reais em demonstração.

| Dados | Finalidade | Acesso no sistema |
| --- | --- | --- |
| Nome, matrícula, e-mail e verificadores de autenticação | Identificação, acesso e recuperação | Conta própria; administração gerencia fiscais. Senhas ficam somente como hash. |
| Nome, CPF, CNH, validade e dados da vistoria | Registro de motorista e controle documental | Cadastro completo pela administração. O fiscal vê nome, veículo, estado e informação operacional de pendência, sem CPF ou número de CNH. |
| Posições, horários e viagens | Operar e supervisionar a rota | Fiscal do dia na própria rota e indicadores agregados na administração. |
| Contribuições e despesas | Prestação de contas da associação | Administração. O fiscal só vê se há impedimento de embarque. |
| Eventos de auditoria e aceite versionado | Rastreabilidade e registro da ciência | Registro interno, sem CPF, CNH ou senhas nas mensagens de auditoria dos fluxos novos. |

## Controles técnicos

- A API reaplica a autorização: perfil, dia local, rota e versão dos termos. A matrícula não pode ser alterada pela API nem por atualizações comuns no banco.
- Respostas da API usam `Cache-Control: no-store`. A web guarda o token na sessão da aba em vez do armazenamento persistente. A autenticação usa hash de senha, sessões revogáveis, limitação de tentativas e links de recuperação expirantes. O token ainda é acessível a JavaScript da mesma origem; não adicione scripts de terceiros sem revisão.
- O deploy padrão declara CSP contra scripts externos e enquadramento. Se mudar a hospedagem da API, revise `connect-src`, CORS e HTTPS juntos. Logs HTTP de produção não incluem IP, URL, conta ou parâmetros.
- As tabelas de cobranças por viagem anteriores permanecem apenas para conservação de histórico. Nenhuma rota nova configura cobrança por saída.

## Antes de receber dados reais

1. Identifique o controlador, o canal efetivamente atendido e os operadores contratados. Configure `PRIVACY_CONTROLLER` e `PRIVACY_CONTACT` no Render e revise o aviso exibido.
2. Formalize finalidade, base legal, retenção e descarte por categoria, incluindo cadastros desativados, dados financeiros, trilhas e backups. Não apague registros financeiros ou de auditoria por uma regra geral sem verificar as obrigações de guarda.
3. Defina procedimento para identificação segura do titular, solicitações de acesso, correção e eliminação, resposta a incidentes, revogação de acesso, backups e teste de restauração. Documente quem responde e quando. Valide necessidade de CPF e CNH com a operação antes de coletar.
4. Use instâncias separadas e dados fictícios na homologação. Confirme HTTPS, CSP/CORS, expiração, e-mail, permissões com contas reais de teste, restauração e procedimentos do controlador. A implementação técnica não certifica conformidade legal.

Fontes: [Lei nº 13.709/2018, arts. 6, 9, 18 e 46](https://www.planalto.gov.br/ccivil_03/_ato2015-2018/2018/lei/l13709compilado.htm) e [Guia de segurança da informação da ANPD](https://www.gov.br/anpd/pt-br/centrais-de-conteudo/materiais-educativos-e-publicacoes/guia-orientativo-sobre-seguranca-da-informacao-para-agentes-de-tratamento-de-pequeno-porte).
