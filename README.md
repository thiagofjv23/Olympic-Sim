# Olympic-Sim

*Sports management game* de longo prazo, single-player e offline-first. O jogador
administra um clube olímpico — contrata atletas e treinadores, planeja calendários
competitivos, desenvolve talentos, equilibra finanças e busca classificações
olímpicas e recordes históricos.

A experiência central é acompanhar trajetórias: encontrar um atleta jovem numa
competição regional, desenvolvê-lo ao longo de temporadas e vê-lo quebrar recordes
e conquistar medalhas.

## Status

MVP jogável (Fases 0–9): simulação, mundo, competições, persistência, gestão,
história, ciclo olímpico, IA/mercado e interface mobile. Veja a documentação para o
detalhe de cada sistema.

## Stack

TypeScript · Vue 3 · Pinia · Vue Router · Vite · Dexie/IndexedDB · Vitest ·
Playwright · PWA

## Requisitos

- Node.js 22+
- npm 10+

## Como rodar

```bash
npm install       # instala as dependências
npm run dev       # servidor de desenvolvimento (Vite)
npm run build     # typecheck + build de produção
npm run preview   # serve o build de produção
```

## Como testar

```bash
npm run test        # testes unitários e de simulação (Vitest)
npm run test:watch  # Vitest em modo watch
npm run typecheck   # verificação de tipos (vue-tsc)
npm run lint        # ESLint
npm run e2e         # testes end-to-end (Playwright)
npm run analyze     # simulação massiva de balanceamento (sem interface)
```

## Arquitetura

Camadas: **Presentation → Application → Domain → Repositories → IndexedDB/servidor**.
A interface nunca acessa o banco diretamente. Regras e fórmulas ficam no domínio ou
em configuração. Toda aleatoriedade passa pelo `SeededRandomGenerator` (resultados
reproduzíveis a partir de uma seed).

Estrutura de pastas em `src/` (domain, application, infrastructure, presentation,
config, shared). Ver detalhes na documentação.

## Documentação

- [`docs/index.md`](docs/index.md) — Índice da documentação.
- [`docs/vision/game-vision.md`](docs/vision/game-vision.md) — Visão completa do projeto.
- [`docs/vision/glossary.md`](docs/vision/glossary.md) — Glossário oficial de termos.
- [`AI_DEVELOPMENT_RULES.md`](AI_DEVELOPMENT_RULES.md) — Regras de desenvolvimento.
