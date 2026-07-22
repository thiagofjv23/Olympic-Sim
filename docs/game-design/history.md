# História: recordes, rivalidades e Hall da Fama (Fase 6)

Conecta a emoção central da visão — acompanhar trajetórias, quebrar recordes e
construir legados — sobre as competições da Fase 3 e o loop de temporadas da Fase 5.

## Recordes

`src/domain/records/` — `RecordBook` confronta cada Performance mensurável (corridas
e marcas) com os recordes ativos em cinco escopos: **PERSONAL, CLUB, COUNTRY,
CONTINENT, WORLD**. A direção da prova (`higherIsBetterFor`) decide se maior ou
menor é melhor.

Um recorde **nunca é sobrescrito**: o anterior recebe `isActive = false` e o novo
aponta para ele via `previousRecordId`, preservando a progressão histórica
(`history(...)`).

## Rivalidades

`src/domain/rivalry/` — `RivalryTracker` acumula `rivalryScore` entre pares de
atletas a partir de encontros (com pontos por fase, diferença mínima e alternância
de vencedores). Ao cruzar o limiar, a rivalidade fica ativa. A chave do par é
estável (ordenada), independente da ordem dos atletas.

## Legado e Hall da Fama

`src/domain/history/` — `legacyScore` combina medalhas olímpicas, títulos e recordes
(mundiais e nacionais), temporadas ativas e rivalidades, pelos pesos configurados.
Ao se aposentar, um atleta cujo legado atinge o limiar é induzido ao Hall da Fama.

## Integração

`RegisterCompetitionHistoryService` ingere um `CompetitionResult` e atualiza, de uma
vez: recordes quebrados, conquistas (títulos por nível, medalhas olímpicas, recordes
mundiais/nacionais) e a rivalidade do pódio.

## Verificado por teste

- Recordes: primeira marca estabelece todos os escopos; marca pior não quebra;
  marca melhor quebra e preserva o histórico; direção respeitada.
- Rivalidade: acumulação, limiar de ativação, chave estável, alternância.
- Legado/Hall da Fama: fórmula por pesos, elegibilidade e indução.
- **Integração multi-temporada**: ao longo de vários Mundiais, o recorde mundial de
  100 m é batido mais de uma vez conforme os atletas se desenvolvem, e os campeões
  acumulam títulos mundiais (`tests/simulation/history-integration.test.ts`).

O app mostra o recorde mundial de 100 m evoluindo a cada temporada avançada.
