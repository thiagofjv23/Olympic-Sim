# Ciclo olímpico (Fase 7)

Culmina o ciclo de quatro temporadas: classificação, Jogos Olímpicos e quadro de
medalhas, reutilizando os motores e o sistema de história.

## Classificação olímpica

`src/domain/olympics/OlympicQualification.ts` (config em
`src/config/olympics/olympicConfig.ts`).

`OlympicQualificationService.qualify` seleciona os atletas de uma prova em quatro
fases, sempre respeitando o limite por país; cada atleta é classificado uma única
vez, pelo primeiro método aplicável:

1. **Índice** (`STANDARD`) — cumpriu a marca mínima (`meetsStandard`, com direção).
2. **Ranking** (`RANKING`) — melhores no ranking mundial da prova.
3. **Continental** (`CONTINENTAL`) — garante representação de continentes ainda de fora.
4. **Universalidade** (`UNIVERSALITY`) — convida países ainda sem classificados.

Provas de duelo não têm índice; suas vagas vêm de ranking/continental/universalidade.

## Jogos Olímpicos

`src/application/services/OlympicGamesService.ts`

Roda cada prova do programa com seus classificados, escolhendo o formato pelo motor
(final direta para corridas/marcas, mata-mata para duelos), com um template de nível
`OLYMPIC` (prestígio máximo, pontos triplicados). Agrega o **quadro de medalhas**
(`buildMedalTable`) e, quando um estado histórico é fornecido, registra medalhas e
recordes (nível OLYMPIC ⇒ medalhas olímpicas e títulos mundiais).

## Verificado por teste

- `meetsStandard` respeita a direção da prova.
- Classificação nas quatro fases, com limite por país e sem duplicar atletas.
- Quadro de medalhas conta e ordena ouro/prata/bronze.
- **Integração**: a partir do mundo gerado, classifica todo o programa, disputa os
  Jogos, distribui uma medalha de ouro por prova e credita medalhas olímpicas aos
  medalhistas via história.

## Ciclo real de 4 temporadas (integrado à campanha)

No fluxo de campanha (`AdvanceCampaignSeasonService`), a classificação é um **ciclo**:

- **Janela** anos 2–4 do ciclo; **ranking olímpico** e **melhores marcas** contam
  apenas o que acontece na janela (acumulados), e resetam a cada novo ciclo. A janela
  é validada **explicitamente** pela data da marca (`achievedAt`) contra as datas
  configuradas (limites inclusivos: abertura e encerramento são válidos): uma marca
  melhor obtida **fora** da janela nunca substitui uma marca válida obtida dentro dela,
  e o índice só é cumprido por marca dentro da janela.
- A classificação é **encerrada antes** dos Jogos (ano 4); os Jogos usam **apenas** os
  classificados; um único Jogos por ciclo.
- Persistido em `CampaignState.olympicQualification`: janela, ranking, por prova o
  índice, o limite por país, os classificados+método e os concorrentes diretos.
- Notificações: índice atingido, entrada/saída da zona, limite do país, classificação
  confirmada e medalha olímpica.

Os Jogos **não** podem ser disputados manualmente fora do calendário — só ocorrem no
ano 4, dentro do avanço de temporada.
