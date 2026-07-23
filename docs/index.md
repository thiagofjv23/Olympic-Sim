# Documentação — Olympics Sim V2

Ponto de entrada da documentação do projeto. Um *sports management game* de longo
prazo, single-player e offline-first, focado em administrar um clube olímpico:
formar atletas, planejar calendários, equilibrar finanças e acompanhar
trajetórias que terminam em recordes e medalhas.

## Estrutura

- [`vision/game-vision.md`](vision/game-vision.md) — Visão do projeto: princípios,
  escopo do MVP, modelo de atleta, fórmulas de simulação, competições, recordes,
  economia, arquitetura recomendada e ordem de desenvolvimento.
- [`vision/glossary.md`](vision/glossary.md) — Glossário oficial: termos e
  nomenclatura usados em documentação, código, banco de dados e interface.
- [`game-design/simulation.md`](game-design/simulation.md) — Núcleo de simulação
  (Fase 1): fórmula de desempenho e motores de corrida, marca e duelo.
- [`game-design/world-generation.md`](game-design/world-generation.md) — Mundo
  mínimo (Fase 2): países, clubes e geração de atletas.
- [`game-design/competitions.md`](game-design/competitions.md) — Competições e
  rankings (Fase 3): templates, formatos, inscrições, resultados e pontuação.
- [`technical/persistence.md`](technical/persistence.md) — Persistência e saves
  (Fase 4): Dexie/IndexedDB, repositórios, exportação/importação e migrações.
- [`game-design/progression.md`](game-design/progression.md) — Gestão (Fase 5):
  progressão por idade, treinadores, aposentadoria e finanças do clube.
- [`game-design/transfer-market.md`](game-design/transfer-market.md) — Mercado:
  compras definitivas, propostas, contratos, duas janelas e IA de clubes.
- [`game-design/history.md`](game-design/history.md) — História (Fase 6): recordes,
  rivalidades, legado e Hall da Fama.
- [`game-design/olympics.md`](game-design/olympics.md) — Ciclo olímpico (Fase 7):
  classificação, Jogos Olímpicos e quadro de medalhas.
- [`balancing/analysis.md`](balancing/analysis.md) — IA, mercado e balanceamento
  (Fase 8): valor de mercado, IA de clubes, campanhas e simulações massivas.
- [`technical/interface.md`](technical/interface.md) — Interface final (Fase 9):
  estado Pinia, navegação mobile de cinco abas e telas dedicadas.
- [`implementation/campaign-integration-plan.md`](implementation/campaign-integration-plan.md)
  — Plano canônico de integração da campanha: `CampaignState` serializável, fluxo de
  temporada, ciclo olímpico, persistência/migração e matriz de integração.

## Estrutura planejada

A visão descreve uma organização mais ampla da documentação, a ser criada
conforme o projeto avança:

```
docs/
├── index.md
├── vision/
│   ├── game-vision.md        (feito)
│   ├── design-pillars.md
│   └── glossary.md           (feito)
├── game-design/              (athletes, competitions, simulation, records, ...)
├── technical/                (architecture, database, save-system, ...)
├── decisions/                (ADRs)
└── balancing/                (athlete-generation, simulation-ranges, economy)
```

## Referências rápidas

- **MVP**: 6 países, 4 modalidades (atletismo, natação, taekwondo, tiro com arco),
  8–12 provas, um ciclo olímpico de 4 temporadas.
- **Stack recomendada**: TypeScript, Vue 3, Pinia, Vite, Dexie/IndexedDB,
  Vitest + Playwright, PWA.
- **Arquitetura**: Domain → Application → Infrastructure → Presentation, com
  padrão Repository (a interface nunca acessa o banco diretamente).
