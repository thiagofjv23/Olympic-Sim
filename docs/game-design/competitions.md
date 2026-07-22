# Competições e rankings (Fase 3)

Documenta como as competições são configuradas, simuladas e transformadas em
rankings, reutilizando os motores da simulação (Fase 1) sobre o mundo (Fase 2).

## Entidades

- **CompetitionTemplate** — configuração reutilizável: nível, formato, prestígio,
  taxa de inscrição, limite de participantes e por país, e tabela de pontos.
- **CompetitionEdition** — instância em uma temporada; no MVP, cobre uma Prova.
- **CompetitionEntry** — inscrição de um atleta.
- **CompetitionResult** — colocações finais (`CompetitionStanding[]`) e, em chaves,
  os confrontos (`BracketMatchup[]`).
- **Ranking / RankingEntry** — pontos acumulados por prova e escopo.

## Formatos (Fase 3)

| Formato | Motor | Uso |
|---------|-------|-----|
| `DIRECT_FINAL` | corrida / marca | todos disputam de uma vez; a ordem do motor vira as colocações |
| `KNOCKOUT` | duelo | chave eliminatória; colocação pela fase de eliminação |

O `KnockoutFormat` recebe os atletas ordenados por Força técnica; cabeças de chave
mais fortes recebem os byes quando o número de inscritos não é potência de dois.

## Fluxo

```
mundo (atletas)
   │  BuildEntryListService (seleção por mérito, limite por país)
   ▼
CompetitionEdition (entries)
   │  SimulateCompetitionService  ──►  DirectFinalFormat | KnockoutFormat
   ▼
CompetitionResult (standings)
   │  RankingService (acumula pontos por colocação)
   ▼
Ranking (world / national)
```

A importância usada na simulação (pressão) vem de `competitionPrestige / 100`, então
um Mundial pressiona mais que um campeonato nacional, e vale o dobro de pontos.

## Configuração do MVP

- **Provas** (`src/config/events/mvpEvents.ts`): 9 provas × 2 gêneros, cobrindo os
  três motores (100 m, 400 m, salto, arremesso, 100/200 m livre, dois pesos de
  taekwondo, tiro com arco).
- **Templates** (`src/config/competitions/mvpCompetitions.ts`): campeonato
  nacional, mundial (final direta) e mundial de combate (mata-mata), com a tabela
  de pontos da visão (12-9-7-5-4-3-2-1).

## Garantias verificadas por teste

- Final direta gera colocações 1..N ordenadas pela marca.
- Mata-mata produz um único campeão e classifica todos os inscritos.
- Seleção de inscritos respeita `maxParticipants` e `maxAthletesPerCountry`.
- Rankings acumulam pontos entre edições e ignoram outras provas/países.
- Simulação de competição reprodutível por seed.
