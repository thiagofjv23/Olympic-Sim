# Mercado de transferências e contratos (schema v6)

O mercado usa compras definitivas; **empréstimos não existem**. Jogador e clubes da
IA podem abordar agentes livres, atletas anunciados e atletas sob contrato que não
estejam anunciados.

## Duas janelas por temporada

`CampaignState.marketWindow` persiste a primeira e a segunda janela. O jogador pode
negociar e então encerrar cada uma na aba Mercado. Ao avançar a temporada diretamente,
as janelas ainda abertas são processadas automaticamente. Um atleta concluído entra em
`transferredAthleteIds` e não pode se transferir novamente na mesma temporada.

## Fluxo de uma compra

1. O comprador envia taxa, salário e duração do contrato.
2. Se houver vendedor, ele aceita, recusa ou contrapõe a taxa.
3. Após o aceite do vendedor, o atleta aceita, recusa ou contrapõe salário/duração.
4. Só depois dos dois aceites a operação é concluída atomicamente.

As negociações ficam em `transferOffers`; transferências concluídas ficam, sem
sobrescrita, em `transferHistory`. Uma falha de saldo nunca movimenta atleta ou dinheiro.

## Avaliação do vendedor

`TransferEvaluation` parte do valor percebido e aplica parâmetros de configuração para:

- atleta anunciado ou não anunciado;
- importância relativa no elenco;
- escassez na modalidade;
- temporadas restantes do contrato;
- preço pedido no anúncio.

Atletas não anunciados usam um multiplicador maior. Abaixo do piso configurado a oferta
é recusada; próxima ao limiar gera contraproposta. Todas as constantes ficam em
`src/config/balance/market.ts`.

## Informação visível e oculta

`perceivedMarketValue` usa aptidões, potencial estimado, experiência, constância e idade.
A IA e a interface não usam potencial real nem traço Estrela para decidir propostas.
`marketValue` continua sendo uma medida interna de balanceamento e não deve ser usada
pelos casos de uso de negociação.

## IA

Em cada janela, um clube da IA avalia necessidade por modalidade, qualidade, potencial
estimado, revenda, idade, custo e risco financeiro. O alvo pode estar livre, anunciado ou
sob contrato não anunciado. Propostas por atletas do jogador ficam em `PLAYER_REVIEW` e
nunca são aceitas automaticamente.

## Contratos

- Atletas e treinadores do jogador exigem renovação explícita.
- Sem renovação antes do fim, o vínculo expira e a pessoa fica livre.
- Treinadores empregados podem ser abordados; a contratação paga compensação baseada
  no salário e nas temporadas restantes ao clube atual.
- Clubes da IA continuam decidindo suas próprias renovações pela configuração.
- Os contratos iniciais do clube escolhido cobrem quatro temporadas, dando ao jogador
  um ciclo olímpico completo antes das primeiras expirações.

## Finanças e persistência

Compras debitam taxa e bônus do comprador, creditam a taxa ao vendedor e registram os
dois lados nos respectivos extratos. Todos os clubes têm `ClubLedger` desde a criação ou
migração do save. O schema v5 é migrado para v6 sem alterar a reserva existente; o saldo
de abertura é inferido a partir da reserva e das transações preservadas.

## Interface

A aba Mercado oferece busca global, identificação de anunciado/não anunciado, contrato
restante, campos de taxa/salário/duração, negociações ativas, contrapropostas e propostas
recebidas. A aba de treinadores permite abordar profissionais empregados, e o elenco
permite renovação explícita de atletas.
