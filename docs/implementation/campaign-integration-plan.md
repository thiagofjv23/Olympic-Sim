# Plano canônico de integração da campanha

> Documento de planejamento. **Não** descreve código já pronto — descreve o alvo da
> integração e o estado real atual. Nenhuma fase é declarada "concluída" aqui só
> porque existe uma classe ou um teste unitário (ver `AI_DEVELOPMENT_RULES.md` e a
> definição de "Concluído" abaixo).

> **Status — etapas 1 (fundação do CampaignState) e 2 (fluxo anual): implementadas.**
> Ver §13 (fundação) e §14 (fluxo anual) para o que foi integrado e o que permanece
> pendente (interface de decisões/notificações e calendário persistido explícito).

## 0. Definição de "Concluído"

Um sistema só é considerado concluído quando:

1. está integrado ao estado da campanha (`CampaignState`);
2. é chamado pelo fluxo real do jogo (temporada / ciclo), não por um botão avulso;
3. é persistido no save quando aplicável;
4. é acessível ao jogador **ou** executado pela IA;
5. é coberto por **testes de integração** (não apenas unitários);
6. está documentado.

Enquanto qualquer item faltar, o sistema é "existe, mas não integrado".

## 1. Estado real atual (honesto)

O que **já existe** como código de domínio/aplicação e o que **ainda não está
integrado** ao fluxo de campanha nem persistido:

| Sistema | Classe/Serviço existente | Integrado ao fluxo? | Persistido? |
|---|---|---|---|
| Geração de mundo | `GenerateWorldService` | Sim (na criação) | Sim (via `World`) |
| Motores de simulação | `RaceEngine`/`MarkEngine`/`DuelEngine` | Sim (usados) | N/A |
| Competições/edições | `SimulateCompetitionService`, `BuildEntryListService` | **Parcial** — só um Mundial de 100 m fixo na store | **Não** |
| Rankings | `RankingService` | **Não** — nunca chamado no fluxo | **Não** |
| Progressão/aposentadoria/finanças | `AdvanceSeasonService` | **Parcial** — avança temporada, mas descarta o relatório | Reserva do clube sim; resto não |
| Recordes | `RecordBook` | **Parcial** — atualizado em runtime | **Não** (perdido ao carregar) |
| Rivalidades | `RivalryTracker` | **Parcial** — atualizado em runtime | **Não** |
| Conquistas/legado | `Legacy`, `AthleteAchievements` | **Parcial** — só via `RegisterCompetitionHistoryService` | **Não** |
| Hall da Fama | `HallOfFame` | **Não** — nunca instanciado no fluxo | **Não** |
| Ciclo olímpico/classificação | `OlympicQualificationService`, `OlympicGamesService` | **Parcial** — botão avulso, sem ciclo de 4 anos | **Não** |
| IA de clubes/mercado | `evaluateInterest`, `TransferMarketService` | **Não** — nunca chamado no fluxo | **Não** |
| Persistência/save | `SaveManager`, `DexieSaveRepository` | Sim, mas salva **apenas o `World`** | Parcial |
| Calendário | — | **Inexistente** | — |
| Decisões pendentes | — | **Inexistente** | — |
| Notificações | — | **Inexistente** | — |
| Estado dos RNGs | `SeededRandomGenerator` | Recriado a partir da seed ao carregar | **Não** (progressão do RNG é perdida) |

### Defeitos conhecidos a corrigir durante a integração

- **Rule 8 violada hoje**: `gameStore` fixa `'100m-male'` e o template
  `'world-championship'` em `runWorldChampionship`. A integração deve substituir isso
  por um calendário dirigido por dados (nenhuma prova/competição hardcoded na store).
- **Rule 7 em risco hoje**: `ClubPage.vue` e `WorldPage.vue` exibem um selo ⭐
  derivado de `hidden.starFactor >= 60`. Isso vaza um atributo oculto. Deve ser
  removido ou substituído por sinal não-oculto (ex.: reputação/percepção do olheiro).
- **História e RNG não persistidos**: ao carregar um save, `resetRuntime()` recria a
  história vazia e os RNGs a partir da seed — recordes, rivalidades e conquistas são
  perdidos e a sequência aleatória reinicia. A integração precisa torná-los parte do
  `CampaignState` serializável.
- `GameSave` embute só `World`; será substituído/estendido por `CampaignState`.

## 2. `CampaignState` (contrato serializável alvo)

Objetivo: um único agregado **serializável** (JSON puro, sem instâncias de classe,
sem `Map`/`Set` diretos) que representa a campanha inteira. Os serviços de runtime
(`RecordBook`, `RivalryTracker`, `HallOfFame`, PRNGs) passam a ter
`fromState()`/`toState()` sobre estruturas planas — a interface e o save nunca tocam
as instâncias diretamente.

> Nomes seguem o glossário (`World`, `GameCalendar`, `Season`, `OlympicCycle`,
> `RankingEntry`, `RecordEntry`, `Rivalry`, `HallOfFameEntry`, `GameDate`, etc.).

```ts
interface CampaignState {
  // Identidade e versionamento
  schemaVersion: number;            // versão do schema do CampaignState
  campaignId: string;
  name: string;
  seed: number;                     // seed principal da campanha

  // Universo e controle
  world: World;                     // países, clubes, atletas, treinadores, contratos
  playerClubId: string;             // clube controlado pelo jogador

  // Tempo
  calendar: GameCalendar;           // eventos por GameDate (ver §4)
  season: SeasonState;              // temporada atual (ver abaixo)
  olympicCycleYear: OlympicCycleYear; // 1..4

  // Competição
  competitions: CompetitionEditionRecord[]; // edições disputadas nesta campanha
  results: CompetitionResultArchive;        // resultados históricos (ver §7 compactação)
  rankings: Ranking[];                       // rankings por prova/escopo
  qualificationMarks: SeasonBestMark[];      // melhores marcas classificatórias
  olympicQualification: OlympicQualificationState; // vagas e classificados por prova

  // História e legado
  records: RecordEntry[];           // recordes ativos e superados (histórico completo)
  rivalries: Rivalry[];             // rivalidades acumuladas
  achievements: AthleteAchievementsEntry[]; // conquistas por atleta (array serializável)
  hallOfFame: HallOfFameEntry[];    // induzidos
  retiredAthletes: RetiredAthlete[];// atletas aposentados (snapshot + motivo)

  // Economia
  financialHistory: ClubFinancialLedger; // transações por clube e temporada

  // Interação
  pendingDecisions: PlayerDecision[]; // decisões que aguardam o jogador
  notifications: NotificationEntry[]; // caixa de notificações

  // Aleatoriedade
  rng: RngStates;                   // estado serializável de todos os RNGs
}

type OlympicCycleYear = 1 | 2 | 3 | 4;

interface SeasonState {
  year: number;                     // ano-calendário do jogo (World.currentDate.year)
  seasonNumber: number;             // temporadas jogadas desde o início da campanha
  phase: SeasonPhase;               // PRE_SEASON | IN_SEASON | POST_SEASON
  processedEventIds: string[];      // eventos de calendário já processados
}

// Um snapshot serializável de um PRNG (SeededRandomGenerator expõe state 32 bits).
interface RngSnapshot { state: number }

interface RngStates {
  generation: RngSnapshot;   // geração de mundo/coortes
  season: RngSnapshot;       // progressão, aposentadoria, finanças
  competition: RngSnapshot;  // simulação de provas e Jogos
  ai: RngSnapshot;           // decisões da IA e mercado
  // novos streams devem ser nomeados e cobertos por migração
}

interface CompetitionEditionRecord {
  editionId: string;
  templateId: string;
  eventId: string;
  seasonNumber: number;
  date: GameDate;
  resultRef: string;         // aponta para CompetitionResult no arquivo de resultados
}

interface SeasonBestMark {
  athleteId: string;
  eventId: string;
  seasonNumber: number;
  value: number;             // melhor marca válida da temporada (índice olímpico)
  higherIsBetter: boolean;
}

interface OlympicQualificationState {
  cycleId: string;
  perEvent: Array<{
    eventId: string;
    slots: OlympicQualificationConfig;      // vagas configuradas
    qualified: QualifiedAthlete[];          // classificados atuais
    updatedAt: GameDate;
  }>;
}

interface AthleteAchievementsEntry extends AthleteAchievements {} // achievements como array

interface RetiredAthlete {
  athlete: Athlete;          // snapshot no momento da aposentadoria
  reason: RetirementReason;
  retiredAt: GameDate;
  legacyScore: number;
}

interface ClubFinancialLedger {
  perClub: Array<{
    clubId: string;
    transactions: FinancialTransaction[]; // por temporada, categorizadas
  }>;
}

interface FinancialTransaction {
  seasonNumber: number;
  category: 'SPONSORSHIP' | 'PAYROLL' | 'MAINTENANCE' | 'PRIZE_MONEY' | 'TRANSFER';
  amount: number;            // positivo = receita, negativo = despesa
  date: GameDate;
}

type PlayerDecisionType =
  | 'COMPETITION_ENTRY'      // inscrever atletas em uma edição
  | 'CONTRACT_RENEWAL'
  | 'COACH_HIRING'
  | 'FACILITY_UPGRADE'
  | 'REST_OR_COMPETE';

interface PlayerDecision {
  id: string;
  type: PlayerDecisionType;
  deadline: GameDate;
  payload: Record<string, unknown>; // específico por tipo
  resolved: boolean;
}

interface NotificationEntry {
  id: string;
  date: GameDate;
  kind: 'RECORD' | 'MEDAL' | 'RETIREMENT' | 'FINANCE' | 'QUALIFICATION' | 'RIVALRY' | 'DECISION';
  message: string;           // texto pronto para a UI (sem regras de negócio)
  read: boolean;
}
```

### Regras invioláveis do contrato

- **Serializável de verdade**: nada de `Map`/`Set`/instâncias no `CampaignState`.
  `RecordBook`/`RivalryTracker`/`HallOfFame` mantêm `toState()/fromState()` sobre os
  arrays acima. (`SeededRandomGenerator` ganha `getState()/setState()`.)
- **Sem atributos ocultos na UI**: `hidden.truePotential` e `hidden.starFactor`
  existem no `World`/`Athlete`, mas nenhuma tela nem notificação pode expô-los.
- **Sem competição hardcoded**: toda prova/edição vem do `calendar`/config, nunca de
  literais na store.

## 3. Fluxo completo de uma temporada

Dirigido pelo `calendar`. `AdvanceSeasonService` deixa de "pular o ano inteiro" e
passa a processar eventos até a próxima decisão pendente.

```
PRE_SEASON
  1. Gerar/rolar o calendário competitivo da temporada a partir dos
     CompetitionTemplate (regionais → nacionais → continentais → mundiais →
     [ano 4] Jogos Olímpicos). Nenhuma prova hardcoded.
  2. Emitir decisões pendentes do jogador (inscrições, descanso/competir,
     renovações, contratações). IA resolve as suas.

IN_SEASON  (para cada CalendarEvent em ordem de GameDate)
  3. Montar inscritos:
       - clube do jogador: conforme PlayerDecision (ou padrão por mérito);
       - IA: BuildEntryListService + regras da IA.
  4. Simular a edição (SimulateCompetitionService) usando o rng "competition".
  5. Registrar história (RegisterCompetitionHistoryService):
       - recordes (RecordBook) → records[];
       - conquistas (títulos/medalhas/recordes) → achievements[];
       - rivalidades do pódio → rivalries[].
  6. Atualizar rankings (RankingService) → rankings[].
  7. Atualizar melhores marcas classificatórias → qualificationMarks[].
  8. Gerar notificações (recordes, títulos) e arquivar o resultado.

POST_SEASON
  9. Progressão e declínio de todos os atletas (AthleteProgression) — rng "season".
 10. Aposentadorias (Retirement) → retiredAthletes[]; avaliar Hall da Fama
     (HallOfFame) → hallOfFame[]; gerar notificações.
 11. Finanças da temporada (ClubFinances) → financialHistory[]; atualizar reservas.
 12. Mercado de transferências / decisões da IA (TransferMarketService) — rng "ai".
 13. Avançar o calendário em um ano; incrementar seasonNumber e olympicCycleYear
     (1→2→3→4→1); persistir o CampaignState.
```

Cada passo lê/escreve apenas o `CampaignState` e usa o RNG nomeado apropriado
(seed reprodutível, rule 6).

## 4. O que acontece em cada ano do ciclo olímpico

Baseado na visão (seção 3). O `olympicCycleYear` (1..4) seleciona o calendário:

- **Ano 1** — campeonatos regionais, nacionais, um continental e um mundial
  secundários. Sem pontuação olímpica.
- **Ano 2** — circuito continental, campeonatos mundiais; **início da pontuação
  olímpica** (rankings passam a alimentar `olympicQualification`).
- **Ano 3** — mundiais, classificatórios e rankings olímpicos; maior disputa por
  índices (`qualificationMarks`) e vagas.
- **Ano 4** — últimas classificatórias, jogos continentais e, ao final, os **Jogos
  Olímpicos** (`OlympicGamesService`), quadro de medalhas, encerramento do ciclo,
  aposentadorias e induções ao Hall da Fama. Depois, `olympicCycleYear` volta a 1.

A classificação olímpica (`OlympicQualificationService`) consome `rankings` +
`qualificationMarks` + continentes, produzindo `olympicQualification.qualified`.

## 5. Decisões do jogador

Materializadas como `PlayerDecision` com prazo (`deadline`) e bloqueiam o avanço:

- inscrever quais atletas em quais edições (`COMPETITION_ENTRY`);
- decidir se um atleta **compete ou descansa** (`REST_OR_COMPETE`);
- renovar/rescindir contratos (`CONTRACT_RENEWAL`);
- contratar treinador (`COACH_HIRING`);
- melhorar instalações (`FACILITY_UPGRADE`);
- definir a prova principal/especialidade de um atleta (via world, fora do loop).

O jogador **não** microgerencia treinos diários (visão, seção 1.1).

## 6. Decisões da IA

Executadas pelos serviços, com rng "ai", nunca pela Presentation:

- montar inscrições dos clubes da IA (`BuildEntryListService` + perfil do clube);
- contratar/vender no mercado (`TransferMarketService`, `evaluateInterest`);
- renovar contratos e contratar treinadores;
- manter reserva financeira e evitar viagens inviáveis;
- distribuir o desenvolvimento entre atletas (treinador do clube).

Os clubes da IA usam as **mesmas** regras econômicas e esportivas do clube do jogador.

## 7. Dados que precisam ser persistidos

Tudo em `CampaignState` é persistido. Estratégia de armazenamento (visão, seção 22):

- **Permanentes**: recordes e seu histórico, medalhistas, finais nacionais+,
  rankings de fim de temporada, Jogos Olímpicos/mundiais, rivalidades, Hall da Fama,
  aposentados, ledger financeiro, estado dos RNGs, versão de schema.
- **Compactáveis**: classificatórias menores e resultados sem impacto histórico —
  após N temporadas, `CompetitionResultArchive` os reduz a resumos estatísticos
  (medalhistas + marca vencedora), preservando os `resultRef` relevantes.
- **Reprodutível vs. armazenado**: o `World` inicial é reprodutível pela seed, mas
  como evolui a cada temporada, é persistido por completo.

Persistência continua via `SaveRepository`/`DexieSaveRepository` (a UI nunca toca o
Dexie — rule 5). `SaveManager` passa a serializar `CampaignState` (não só `World`).

## 8. Migração de saves antigos

- Esquema atual (`CURRENT_SCHEMA_VERSION = 1`): `GameSave` embute apenas `World`.
- Novo esquema (`schemaVersion = 2`): payload passa a ser `CampaignState`.
- **Migração v1 → v2** (registrada em `SAVE_MIGRATIONS[2]`): envolve o `World` antigo
  num `CampaignState` novo com padrões seguros:
  - `playerClubId` = o já existente no save;
  - `season` derivada de `world.currentDate`; `olympicCycleYear` = `((year-1) % 4)+1`;
  - coleções históricas (`records`, `rivalries`, `achievements`, `hallOfFame`,
    `retiredAthletes`, `rankings`, `qualificationMarks`, `financialHistory`) = vazias;
  - `calendar` = regenerado para a temporada corrente;
  - `rng` = reinicializado a partir da `seed` (a progressão do RNG do save v1 é
    irrecuperável — documentar como perda aceitável na migração).
- O `SaveManager` valida checksum e recusa versões futuras (já implementado); a
  migração deve ter teste de integração dedicado (v1 → v2 carrega e joga).

## 9. Integração dos serviços existentes

| Serviço existente | Como passa a ser chamado no fluxo |
|---|---|
| `GenerateWorldService` | Só na criação da campanha (`newGame`). |
| `SimulateCompetitionService` | Por cada `CalendarEvent`, dirigido pelo calendário. |
| `BuildEntryListService` | Inscrições da IA e default do jogador. |
| `RegisterCompetitionHistoryService` | Após cada edição: records/achievements/rivalries. |
| `RankingService` | Após cada edição/fim de temporada → `rankings`. |
| `AdvanceSeasonService` | Orquestra POST_SEASON; passa a **gravar** o `SeasonReport` em `retiredAthletes`/`financialHistory`/notificações. |
| `OlympicQualificationService` | Anos 2–4: recalcula `olympicQualification` a partir de rankings + marcas. |
| `OlympicGamesService` | Apenas no ano 4, via calendário (não por botão). |
| `TransferMarketService` / `evaluateInterest` | POST_SEASON, decisões da IA. |
| `SaveManager` / `SaveRepository` | Serializa/restaura `CampaignState`. |
| `RunCampaignService` | Reaproveitado como base do orquestrador de temporada e das simulações de balanceamento. |

Mudanças estruturais necessárias (não gameplay): `SeededRandomGenerator` expõe
`getState/setState`; `RecordBook`/`RivalryTracker`/`HallOfFame` ganham
`toState/fromState`; `RegisterCompetitionHistoryService` opera sobre arrays do
`CampaignState`.

## 10. Critérios objetivos de "jogável" por sistema

Cada sistema só é "jogável" quando **todos** os itens abaixo são verdadeiros e há um
teste de integração que os cobre.

- **Campanha/temporada**: avançar uma temporada processa o calendário inteiro,
  atualiza `CampaignState`, e um save→load reproduz o mesmo estado (RNG incluso).
- **Competições**: nenhuma prova hardcoded; toda edição vem do calendário; resultados
  arquivados e ligados a `competitions[]`.
- **Rankings**: após a temporada, `rankings` reflete os pontos das edições e é lido
  por uma tela.
- **Progressão/aposentadoria**: atletas evoluem/declinam; aposentados vão para
  `retiredAthletes`; elegíveis entram no `hallOfFame`.
- **Recordes/rivalidades/conquistas**: sobrevivem a save→load (não são recriados
  vazios) e aparecem em tela.
- **Ciclo olímpico**: `olympicCycleYear` cicla 1→4; no ano 4 os Jogos são disputados
  pelo calendário com classificados de `olympicQualification`; quadro de medalhas
  persistido.
- **Finanças**: `financialHistory` acumula transações categorizadas; reserva do
  clube = saldo inicial + transações.
- **IA/mercado**: clubes da IA inscrevem e negociam sozinhos, com rng "ai".
- **Persistência**: `CampaignState` inteiro persiste; migração v1→v2 tem teste.
- **Decisões/notificações**: decisões pendentes bloqueiam o avanço; notificações são
  geradas por eventos e marcáveis como lidas.
- **Sem vazamento**: nenhum teste/tela referencia `truePotential`/`starFactor`.

## 11. Matriz Sistema → Serviço → CampaignState → Store → Tela → Testes

Status: **[I]** integrado · **[P]** parcial · **[N]** não integrado (estado alvo desta
iniciativa; hoje quase tudo é P/N — ver §1).

| Sistema | Serviço | Campo(s) em CampaignState | Ação/estado na Store | Tela | Testes de integração | Status |
|---|---|---|---|---|---|---|
| Mundo | `GenerateWorldService` | `world`, `seed`, `playerClubId` | `newGame` | Mundo/Clube | criação reprodutível por seed | [I] |
| Calendário | (novo `SeasonCalendarService`) | `calendar`, `season` | `advanceSeason` | Início/Provas | temporada processa todos os eventos | [N] |
| Simulação de provas | `SimulateCompetitionService` | `competitions`, `results` | via calendário | Provas | edições vêm do calendário, não hardcoded | [P] |
| Inscrições | `BuildEntryListService` | `pendingDecisions` (jogador), edições (IA) | resolver decisão | Provas | limite por país/mérito respeitado | [P] |
| Rankings | `RankingService` | `rankings` | derivado | Rankings | pontos acumulados por edição | [N] |
| Marcas classificatórias | (novo, sobre resultados) | `qualificationMarks` | derivado | Rankings/Olímpico | melhor marca da temporada por atleta | [N] |
| Progressão/aposentadoria | `AdvanceSeasonService`, `AthleteProgression`, `Retirement` | `retiredAthletes`, `world.athletes` | `advanceSeason` | Clube | jovem evolui, veterano declina, aposenta | [P] |
| Finanças | `ClubFinances` | `financialHistory`, `world.clubs` | `advanceSeason` | Clube/Finanças | ledger = saldo por transações | [N] |
| Recordes | `RecordBook` (+`toState`) | `records` | derivado | Recordes | sobrevive a save→load | [P] |
| Rivalidades | `RivalryTracker` (+`toState`) | `rivalries` | derivado | Mundo/Atleta | acumula e ativa; persiste | [P] |
| Conquistas/legado | `Legacy`, `RegisterCompetitionHistoryService` | `achievements` | derivado | Atleta | títulos/medalhas contados | [P] |
| Hall da Fama | `HallOfFame` | `hallOfFame` | `advanceSeason` | História | induz elegíveis na aposentadoria | [N] |
| Classificação olímpica | `OlympicQualificationService` | `olympicQualification` | anos 2–4 | Olímpico | vagas por índice/ranking/continente/universalidade | [P] |
| Jogos Olímpicos | `OlympicGamesService` | `competitions`, `results` | ano 4 via calendário | Olímpico | medalhas persistidas, sem botão avulso | [P] |
| IA/mercado | `TransferMarketService`, `evaluateInterest` | `world`, `financialHistory` | `advanceSeason` | (efeitos) | IA inscreve e negocia sozinha | [N] |
| Decisões do jogador | (novo `DecisionService`) | `pendingDecisions` | resolver decisão | Início/Menu | decisão bloqueia avanço até resolver | [N] |
| Notificações | (novo `NotificationService`) | `notifications` | ler/marcar | Início | evento gera notificação; marcável | [N] |
| RNG | `SeededRandomGenerator` (+`get/setState`) | `rng` | interno | — | save→load reproduz a mesma sequência | [N] |
| Persistência | `SaveManager`, `DexieSaveRepository` | (todo o estado) | salvar/carregar | Menu | `CampaignState` persiste; v1→v2 migra | [P] |

## 12. Fora do escopo desta etapa

As próximas etapas (a serem solicitadas individualmente, escopo pequeno por vez —
rule 10/11) devem seguir esta matriz, dirigindo o loop pelo calendário e adicionando
decisões, notificações e mercado da IA.

## 13. Addendum — etapa 1 implementada (fundação do CampaignState)

O que **esta etapa** entregou (integrado, no fluxo, persistido e coberto por testes
de integração):

- **`CampaignState`** (`src/domain/campaign/CampaignState.ts`): agregado único e
  serializável (sem `Map`/`Set`/instâncias). Substitui o estado fragmentado da store.
- **Snapshot/restauração de PRNG**: `SeededRandomGenerator.snapshot()/fromSnapshot()`
  (inclui o `spareNormal` do Box-Muller) e `IdFactory` serializável.
- **História serializável**: `RecordBook`/`RivalryTracker`/`HallOfFame` ganham
  reconstrução a partir de arrays (`fromEntries`/`fromRivalries`), com cópia defensiva
  para não vazar mutações entre estados.
- **`RunSeasonService`**: passo de temporada dirigido por configuração (todas as
  provas do MVP + Jogos Olímpicos no ano 4 do ciclo), reconstruindo tudo do
  `CampaignState` e escrevendo de volta — records, rivalidades, conquistas, rankings,
  aposentadorias, Hall da Fama e finanças passam a ser persistidos.
- **`GameSave` persiste a campanha inteira** (schema v2); migração **v1→v2** registrada.
- **Composition root** (`main.ts`) monta `SaveManager`/`DexieSaveRepository`/
  `GameDatabase` e injeta na store; a `MenuPage` só chama ações da store.
- **Carregar não zera nada**: `loadCampaign` apenas substitui o estado — sem reset de
  temporadas, história, rankings ou RNGs, e sem simular um Mundial automático.

Defeitos do §1 **corrigidos** nesta etapa:

- store não hardcoda mais 100 m / competição específica (loop dirigido por config);
- interface não expõe mais `hidden.starFactor`/`hidden.truePotential`;
- história e RNG passam a ser persistidos (não recriados vazios no load).

Ainda **não** implementado (permanece [N]): calendário persistido dirigindo o loop,
`qualificationMarks`/`olympicQualification` no estado, decisões pendentes do jogador,
notificações, e mercado/inscrições da IA. Esses campos existem no `CampaignState`
como coleções vazias, prontos para as próximas etapas.

Teste de aceite: `tests/integration/campaign-persistence.test.ts` — 8 temporadas
diretas equivalem a 4 + salvar/carregar + 4 (inclusive resultados e RNG); e
`saveSerialization.test.ts` cobre a migração v1→v2.

## 14. Addendum — etapa 2 implementada (fluxo anual completo)

`AdvanceCampaignSeasonService` (`src/application/campaign/`) coordena o fluxo anual,
reusando os serviços existentes (não duplica fórmulas). É o único ponto que a store
chama para avançar; substituiu o antigo `RunSeasonService`.

Ordem por temporada:

1. **Decisões pendentes** — auto-resolvidas nesta etapa (a escolha via interface
   fica para outra etapa; os dados existem em `pendingDecisions`).
2-3. **Competições + história** — Mundiais de todas as provas (config), recordes,
   conquistas e rivalidades.
4. **Rankings** acumulados (`RankingService`).
5. **Classificação olímpica** — atualizada na janela do ciclo (anos 2–4) a partir de
   rankings + melhores marcas (`qualificationMarks`), gravada em `olympicQualification`.
6. **Jogos Olímpicos** no ano 4, disputados com os **classificados** (não mais por
   ordenação ad-hoc).
7-8. **Progressão/declínio** e depois **contratos**: `seasonsRemaining` decrementa;
   expirados são **renovados** ou a pessoa vira **agente livre** (nenhum contrato
   fica com duração ≤ 0).
9-10. **Janela de mercado** — clubes da IA contratam agentes livres
   (`TransferMarketService`).
11. **Finanças** — ledger por clube (`financialHistory`).
12. **Aposentadorias** — atletas **arquivados** em `retiredAthletes` (não apagados) e
   avaliados para o Hall da Fama.
13. **Nova classe de jovens** — gerada anualmente e distribuída aos clubes pela
   **infraestrutura de recrutamento** (`facilities.recruitment`).
14. **Data/temporada/ano do ciclo** atualizados.
15. **Notificações** (recordes, aposentadorias) e **decisões** para a temporada
   seguinte geradas.

Determinismo: quatro PRNGs nomeados (`competition`, `season`, `ai`, `generation`),
restaurados e salvos por snapshot; uma única `IdFactory` por temporada (contadores do
Mundo inferidos de `inferIdCounters`, para os jovens continuarem a sequência de ids).

**Recuperação (facility) fora do MVP**: não há fadiga/lesão modelada, então a
instalação de recuperação não tem efeito por ora (decisão explícita). O recrutamento,
sim, tem função real (distribuição de jovens).

Ainda pendente: interface para o jogador **ver/escolher** decisões e notificações; um
`calendar` persistido explícito dirigindo o loop (hoje o programa de provas vem da
config); e a unificação do harness de balanceamento (`RunCampaignService`) com este
fluxo.

Teste de aceite: `tests/integration/campaign-30-seasons.test.ts` — 30 temporadas com
mundo sempre povoado, sem contratos negativos, clubes processáveis, Jogos exatamente
nos anos 4/8/…/28 (índices 3,7,…,27) e reprodutível pela seed.

## 15. Addendum — etapa 3 implementada (ciclo olímpico real de 4 temporadas)

O sistema olímpico passou a funcionar como um **ciclo de 4 temporadas**, persistido em
`CampaignState.olympicQualification` (`OlympicQualificationState`):

- **Janela classificatória** (`window`): anos 2–4 do ciclo, com datas (`OlympicCycleWindow`).
- **Ranking olímpico do ciclo** (`ranking`): construído **apenas** com resultados da
  janela (não o ranking mundial cumulativo).
- **Melhores marcas** (`qualificationMarks`): **acumuladas ao longo da janela** (melhor
  por atleta/prova), com `achievedAt`.
- Por prova (`EventQualification`): **índice** (`standard`), **limite por país**
  (`maxAthletesPerCountry`), **classificados** (`qualified`) com o **método**
  (STANDARD/RANKING/CONTINENTAL/UNIVERSALITY), e **concorrentes diretos**
  (`directCompetitors`).
- **Encerramento** (`closed`): a classificação é fechada **antes** dos Jogos (ano 4).
- **Novo ciclo**: no ano 1 seguinte, marcas e classificação são **resetadas**.

`OlympicQualificationService` recebe rankings reais (do ciclo), melhores marcas da
janela, continentes/países e as **datas da janela** (via config) — os candidatos não
são ordenados por `technicalStrength`. Duelos classificam **sem índice** (0 vagas de
índice). Os Jogos só ocorrem no ano 4, disputados **apenas** pelos classificados; não
há como disputá-los manualmente (a store não expõe execução avulsa).

Notificações geradas (para o clube do jogador): índice atingido, entrada/saída da zona,
limite do país, classificação confirmada e medalha olímpica.

Teste de aceite: `tests/integration/olympic-cycle.test.ts` — ciclo completo com todos
os métodos de classificação, limite por país, apenas classificados nos Jogos, um único
Jogos por ciclo, reset no novo ciclo e notificações.

Pendente: interface para o jogador **ver** classificação/notificações.

## 16. Addendum — etapa 4 (harness unificado e janela classificatória explícita)

### 16.1. `RunCampaignService` unificado ao fluxo canônico

`RunCampaignService` deixou de ter lógica olímpica própria (não existe mais a ordenação
antiga baseada só em `technicalStrength` por país nem qualquer duplicação de classificação,
disputa dos Jogos, limite por país, notificações ou abertura de ciclo). O harness agora
**apenas repete o avanço canônico** `AdvanceCampaignSeasonService.execute` por N temporadas
e deriva as métricas de balanceamento do **estado final** (`recordBreaks = records.length`,
`retirements = retiredAthletes.length`, medalhas via `buildMedalTable` dos resultados
olímpicos, idade dos campeões mundiais capturada por temporada). Classificação, limite por
país, disputa dos Jogos, notificações e novo ciclo passam pelos **mesmos serviços** do fluxo
normal.

Consequência: para a **mesma seed e mesmo estado inicial**, o harness e o fluxo normal
produzem `CampaignState` **idêntico** — mesmos classificados, resultados, medalhas,
notificações e estado final. `BalanceAnalyzer` consome a nova API `{ seed, seasons }` →
`{ campaign, stats }`.

Teste de aceite: `tests/simulation/campaign-balance.test.ts` — *"o harness produz estado
idêntico ao fluxo normal (4 avanços)"* compara, por igualdade profunda, 4 avanços pelo
fluxo normal contra 4 temporadas pelo harness (`olympicQualification`, `results`,
`notifications` e o `CampaignState` inteiro).

### 16.2. Validação explícita da janela classificatória

A classificação passou a validar **explicitamente** `SeasonBestMark.achievedAt` contra as
datas configuradas da janela olímpica (as datas da config são a **fonte única** da janela),
em vez de confiar apenas no fato de as marcas serem acumuladas durante a janela. Há dupla
garantia:

- `accumulateWindowMarks` (`src/domain/campaign/qualificationMarks.ts`) descarta marcas
  fora da janela ao acumular — uma marca **melhor obtida fora da janela nunca substitui**
  uma marca válida obtida dentro dela.
- `OlympicQualificationService.qualify` valida `bestMarkDate` via
  `markWithinQualificationWindow(markDate, config)` na fase de **índice**: marca sem data,
  antes da abertura ou depois do encerramento não cumpre o índice.

Limites (inclusivos): marca **exatamente na abertura** → válida; **exatamente no
encerramento** → válida; **anterior à abertura** → inválida; **posterior ao encerramento**
→ inválida. Sem janela na config, mantém-se o comportamento anterior (sempre válida),
preservando os testes existentes.

Testes de aceite: `tests/simulation/qualification-marks.test.ts` (limites da janela e
não-substituição por marca melhor fora dela) e `tests/simulation/olympic-qualification.test.ts`
(`markWithinQualificationWindow` nos quatro limites + `qualify` classificando só quando a
marca está dentro da janela).

## 17. Addendum — etapa 5 (primeiro loop jogável de administração do clube)

Esta etapa tornou o clube **jogável de fato**: escolha do clube, gestão de treinadores,
diretrizes de atletas, melhorias de instalação e um extrato financeiro completo — tudo
integrado ao `CampaignState` (schema **v3**), executado pelo fluxo real de avanço,
persistido no save e acessível pela interface (`ClubPage` em abas + `MenuPage`).

### 17.1. Nova campanha — escolha do clube

`createCampaign(seed, name, clubId?)` recebe o clube controlado; a interface **exige**
escolha explícita (`selectableClubs(world)` mostra país, prestígio, orçamento, instalações,
treinador e tamanho do elenco). Não se seleciona `clubs[0]` automaticamente. O Mundo da
campanha passa a incluir um **mercado inicial de treinadores agentes livres**
(`generateCampaignWorld`, PRNG dedicado que não perturba a geração determinística do Mundo).

### 17.2. Treinadores

`ClubManagementService` implementa contratar (com luvas = múltiplo do salário anual),
demitir (devolve ao mercado e limpa designações), renovar e **designar** treinadores a
atletas individuais ou a uma modalidade inteira. A progressão passou a usar o **treinador
designado** por atleta (sobrepondo o do clube) e a **especialidade**: fora do esporte do
treinador o desenvolvimento rende menos (`OFF_SPECIALTY_PENALTY` em `coachFactorFor`).

### 17.3. Atletas (diretrizes)

Por atleta do clube: **prova principal** (só disputa essa prova; validada contra o
esporte/gênero), **treinador designado** e **competir/descansar**. Descansar exclui o
atleta das competições da temporada, não rende experiência e recupera condição pela
instalação de recuperação. A interface exibe contrato, salário, resultados e evolução;
**nunca** `hidden.truePotential` nem `hidden.starFactor`.

### 17.4. Instalações

Melhoria com **custo** (pago ao iniciar, debitado da reserva e lançado no extrato),
**nível-alvo** limitado pelo máximo, e **duração** — a instalação só sobe de nível quando a
melhoria conclui (nunca instantânea/gratuita). Efeitos documentados: treino → progressão;
recuperação → recuperação de condição de quem descansa; recrutamento → peso na captação de
jovens (`docs/game-design`, config em `src/config/balance/facilities.ts`).

### 17.5. Finanças

Extrato por clube (`ClubLedger`/`FinancialTransaction`) com receitas e despesas separadas
por categoria: patrocínio, salários, manutenção, inscrições, viagens, premiações,
transferências, melhorias e contratação de treinador. **Todo valor deriva das mesmas
regras da simulação** — inscrições/viagens/premiações vêm de `ClubCompetitionFinances`, e a
reserva final do clube é sempre igual à reserva inicial mais a soma do extrato (invariante
verificado em teste).

Fonte única e consistência: as ações do jogador que gastam dinheiro **debitam a reserva e
registram a transação juntas** (`ClubManagementService.chargeClub`); o avanço acrescenta ao
extrato do clube do jogador as linhas de competição derivadas dos mesmos valores usados no
saldo.

Testes de aceite: `tests/integration/club-management.test.ts` (uma ação do jogador por
teste: escolha do clube, contratar/demitir/renovar/designar treinador, treinador aplicado à
progressão, prova principal, competir/descansar, melhoria de instalação com custo/duração/
limite, e consistência + categorias do extrato) e `tests/simulation/club-management-rules.test.ts`
(especialidade do treinador, regras de melhoria e finanças de competição).

## 18. Addendum — complemento da etapa 6 (histórico de evolução por temporada)

Para a campanha mostrar como cada atleta se desenvolveu ou declinou, o `CampaignState`
(schema **v4**) passou a guardar `athleteSnapshots: AthleteSeasonSnapshot[]` — um retrato
**visível** por atleta ao fim de cada temporada, com o estado **após a progressão/declínio**
daquela temporada (idade, clube, treinador responsável, esporte, prova principal, aptidões,
atributos visíveis, potencial estimado, diretriz de participação e a data do jogo).

Regras atendidas: exatamente um retrato por atleta a cada encerramento de temporada; os
retratos de atletas aposentados são **preservados** (nunca apagados); fazem parte do
`CampaignState`, são serializados no save e restaurados no load; a migração v3→v4 acrescenta
o campo vazio. O DTO **não** contém atributos ocultos (`truePotential`, `starFactor`,
maturação, longevidade, ambição) — por construção, `buildAthleteSnapshot` só copia campos
visíveis. A diferença entre temporadas é calculada por `diffSnapshots` a partir dos próprios
retratos (nada duplicado). As fórmulas de progressão **não** mudaram.

Integração: `AdvanceCampaignSeasonService` cria os retratos ao fim do avanço, a partir do
Mundo final (atletas já progredidos, com o clube de fim de temporada) e do treinador
efetivo de cada atleta (mesma resolução da progressão: treinador designado, senão o do
clube). A interface expõe, no perfil do atleta (`ClubPage`), uma **seção de evolução por
temporada** simples (sem gráfico — respeitando a etapa 9), com aptidões por temporada e a
variação da aptidão primária derivada dos retratos (`gameStore.athleteEvolution`).

Testes de aceite: `tests/integration/athlete-snapshots.test.ts` — um snapshot ao avançar
uma temporada; cinco por atleta sobrevivente após cinco temporadas; aposentadoria não apaga
os retratos; save/load preserva todos; a mesma seed produz retratos equivalentes; e o DTO
não expõe atributo oculto (além de conferir treinador designado e diretriz de descanso no
retrato).

### 18.1. Correção — retrato final de quem se aposenta

O retrato deixou de faltar na temporada da aposentadoria. Agora **todo atleta processado**
na temporada recebe exatamente um retrato — os sobreviventes (a partir do Mundo final) e
também os aposentados daquela temporada (a partir de `report.retiredAthletes`, que é o
estado **já progredido/declinado** antes de sair do elenco ativo), com o treinador e a
diretriz efetivos da temporada. O DTO ganhou `retiredThisSeason: boolean` — `false` para
sobreviventes, `true` apenas no retrato final do aposentado. O aposentado conserva todos os
retratos anteriores e **não** recebe novos nas temporadas seguintes. As fórmulas e
probabilidades de aposentadoria **não** mudaram. A migração atual (v3→v4) continua válida.

Testes de aceite (mesmo arquivo, bloco "retratos anuais na aposentadoria (etapa 6.1)"): o
aposentado recebe o retrato da temporada final; ele contém os atributos pós-progressão/
declínio; `retiredThisSeason` é `true` só no último; não há retratos posteriores à
aposentadoria; save/load preserva o retrato final; e cada atleta tem no máximo um retrato
por temporada.

## 19. Addendum — etapa 7 (mercado integrado + contratos de treinador)

O mercado passou a ser executado pelo **fluxo anual** e ficou **acessível ao jogador**
(schema **v5**: `transferListings`).

### 19.1. Avaliação de propostas (fonte única, sem revelar ocultos)

`OfferEvaluation` (domínio) decide propostas de atletas e treinadores — **aceitar, recusar
ou contrapor** — ponderando ambição/reputação, salário, prestígio, oportunidade esportiva,
duração e clube atual. Nunca expõe a fórmula nem atributos ocultos: a interface só recebe o
`expectedSalary` (o valor que seria aceito). `ContractEconomics` centraliza multa de
rescisão, bônus de assinatura e taxa de transferência; `MarketFilter` filtra por modalidade,
idade, país, valor e potencial estimado.

### 19.2. Mercado do jogador (`ClubManagementService`)

Contratar agente livre e comprar atleta anunciado (paga a taxa ao vendedor) negociam a
proposta e cobram bônus de assinatura; listar/retirar/liberar atletas do próprio clube;
prévias (`previewAthleteSigning`, `previewCoachHire`, `previewCoachRenewal`) mostram os
valores aceitáveis. Contratos de treinador: **contratar** com bônus, **renovar** negociando
salário e duração (sem taxa arbitrária — o custo é o novo contrato e o eventual bônus) e
**demitir** com multa de rescisão **durante** o contrato (nenhuma ao fim dele). Tudo entra
no extrato; clubes/contratos permanecem consistentes.

### 19.3. IA no fluxo anual (`TransferMarketService`, chamado por `AdvanceCampaignSeasonService`)

A cada temporada, com as mesmas regras econômicas: renova contratos (treinador do clube do
jogador sempre; IA por probabilidade, senão abre vaga), libera o excedente por modalidade,
contrata agentes livres dentro do orçamento (evitando risco financeiro), preenche vagas de
treinador com um compatível e publica anúncios de transferência para o jogador negociar. O
mundo inicial produz agentes livres e transferências reais.

### 19.4. Interface

`ClubPage` ganhou a aba **Mercado** (agentes livres e anúncios com filtros; botões mostram o
salário/taxa que seriam aceitos) e ações de **listar/retirar/liberar** no elenco; o mercado
de treinadores mostra o salário aceitável.

Testes de aceite: `tests/integration/market.test.ts` — dez temporadas com movimentações de
IA e consistência de clubes/contratos; anúncios reais publicados; renovação aceita, recusa,
contraproposta, demissão antecipada (multa) e fim natural (sem multa) de treinador; contratar
agente livre, comprar anunciado (taxa ao vendedor), listar/retirar e liberar. E
`tests/simulation/offer-evaluation.test.ts` — aceitar/contrapor/recusar, efeitos de ambição e
prestígio, não exposição de ocultos, regras de multa/bônus/taxa e filtros.

## 20. Mercado ampliado e contratos explícitos (schema v6)

Este item substitui as limitações do addendum 19 sem remover compatibilidade com as ações
anteriores. A especificação detalhada está em `docs/game-design/transfer-market.md`.

- Jogador e IA podem propor por agentes livres, anunciados e não anunciados.
- A negociação separa aceite da taxa pelo vendedor e aceite do contrato pelo atleta.
- Não anunciados têm limiar maior, modificado por importância, escassez e contrato vigente.
- Há duas janelas persistentes por temporada; avanço anual processa as restantes.
- Propostas da IA por atletas do jogador aguardam decisão explícita.
- Transferências são atômicas, definitivas e bloqueadas para repetição na mesma temporada.
- O treinador do jogador não é mais renovado nem substituído automaticamente; atletas do
  jogador seguem a mesma regra de renovação explícita.
- Treinadores empregados podem ser abordados mediante compensação contratual.
- Todos os clubes têm extrato e os dois lados de taxas/compensações são lançados.
- O valor percebido usado por interface e IA não consulta potencial real ou Estrela.

Testes de aceite: `tests/integration/transfer-negotiation.test.ts` cobre preço de não
anunciado e duração contratual, contraproposta, atomicidade, recusa sem efeitos, proposta
recebida da IA, duas janelas, expiração e renovação explícita de treinador. A suíte completa
mantém os testes de mercado, campanha longa, persistência e ciclo olímpico.
