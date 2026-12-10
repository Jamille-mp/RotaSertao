# Demonstração do RotaSertão

Apresente o aplicativo como controle **interno** do Receptivo de Lotações de Arcoverde. Use dados fictícios, em ambiente separado. Os nomes dos destinos vieram da lista pública da Prefeitura, mas o sistema não afirma autorização, horários ou tarifas vigentes para nenhum veículo ou operador.

## Roteiro

1. Como administrador, confira o rodízio em **Equipe e fiscais**. Entre com o fiscal do dia e prepare ou publique a fila em **Escala do dia**. Compare todos os cadastrados com quem já está na fila e inclua os presentes aptos que ficaram de fora.
2. Entre com a conta do fiscal do dia. No **Pátio**, informe um horário previsto pelo ícone de relógio e compare com o horário confirmado na saída.
3. Inicie o embarque e registre a saída sem abrir o caixa. Registre o retorno. O veículo não volta sozinho: use **Adicionar ao fim da fila** para demonstrar a decisão explícita.
4. Abra o histórico do veículo. Mostre horário previsto, saída e retorno. Confira na **Visão geral** que a partida foi contada sem gerar uma taxa.
5. Demonstre contribuições mensais e despesas no **Caixa da associação**, usando dados fictícios. Não há registro de cobrança por saída.

O seed local oferece três rotas: Buíque, Tupanatinga e Sertânia, todas sem cobrança por saída. O administrador escolhe uma rota no cadastro de cada motorista; a escala só aceita motoristas daquela rota. Cadastros antigos sem rota ficam fora da escala até serem revisados. A seleção manual mantém a ordem informada pelo operador; não presume rodízio, fila por chegada, saída por lotação nem horário oficial.

## Rodízio e caixa da associação

O seed local mantém seis motoristas por rota, de segunda a sábado. O rodízio atribui o Pátio automaticamente à conta do dia; no domingo não há fiscal no rodízio. O fiscal do dia registra toda movimentação da sua rota, com autoria e horário. O fiscal seguinte pode finalizar viagens em andamento; a administração acompanha os indicadores sem acesso ao Pátio.

O **Caixa da associação** é exclusivo da administração. Registra a contribuição mensal de R$ 50 por motorista, com vencimento no dia 10, e despesas de fardamento, manutenção e outras despesas. A partir da primeira competência ativada, o atraso impede novo embarque, mas não impede registrar o retorno. Uma pendência não trava o embarque dos outros motoristas. Não é bilheteria, meio de pagamento nem taxa por saída. O cenário é configurado no seed local; em homologação, valide com a administração antes de ativar a regra.

Confira a rota e o dia da conta local em **Meu perfil**. Os acessos criados pelo seed são exclusivos da demonstração local; não os reutilize em homologação ou produção.

## Referências para o relatório

ARCOVERDE (Município). Lei nº 2.266, de 4 de setembro de 2012. Institui o Serviço de Transporte Alternativo de Passageiros do Município de Arcoverde e dá outras providências. Arcoverde, PE, 2012. Disponível em: https://www.arcoverde.pe.leg.br/docs/legislacao/LEI_2266.pdf. Acesso em: 8 dez. 2026.

ARCOVERDE (Município). Lei nº 2.563, de 4 de dezembro de 2019. Suprime termos dos artigos 4º, 11 e § 2º do art. 14 da Lei nº 2.266/2012. Arcoverde, PE, 2019. Disponível em: https://www.arcoverde.pe.leg.br/docs/legislacao/LEI_2563.pdf. Acesso em: 8 dez. 2026.

ARCOVERDE (Município). Serviços ao turista: transporte intermunicipal e rodoviária. Arcoverde, PE: Prefeitura Municipal, [s.d.]. Disponível em: https://arcoverde.pe.gov.br/pag/turismo/servicos-ao-turista. Acesso em: 8 dez. 2026.

PERNAMBUCO. Decreto nº 48.052, de 4 de outubro de 2019. Dispõe sobre o serviço de Transporte Complementar Intermunicipal de Passageiros do Estado de Pernambuco. Recife, 2019. Disponível em: https://legis.alepe.pe.gov.br/texto.aspx?id=47550&tipo=. Acesso em: 8 dez. 2026.
