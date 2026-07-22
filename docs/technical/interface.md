# Interface final (Fase 9)

Transforma a demo numa aplicação mobile-first navegável, com estado central em Pinia
e telas dedicadas.

## Estado central (Pinia)

`src/app/stores/gameStore.ts` encapsula a campanha em curso e os serviços de
aplicação. Nenhuma tela executa a lógica do jogo diretamente — todas consomem a
store e chamam suas ações (`advanceSeason`, `runWorldChampionship`,
`runOlympicGames`, `newGame`, `loadWorld`). O `World` fica em `shallowRef` (grande e
imutável por temporada); os agregados de história vivem fora do estado reativo.

## Navegação mobile

`AppLayout` combina uma `<RouterView>` com a `BottomNav` de cinco abas (máximo
recomendado): **Início · Clube · Provas · Mundo · Menu**. As páginas são carregadas
sob demanda (code-splitting por rota).

## Telas

- **Início** (`DashboardPage`) — resumo da temporada, avançar temporada, recorde
  mundial e pódio do Mundial de 100 m.
- **Clube** (`ClubPage`) — elenco do clube do jogador em cards expansíveis, com
  barras de atributo (`AbilityBar`) e destaque de talentos geracionais.
- **Provas** (`CompetitionsPage`) — dispara Mundial e Jogos Olímpicos; mostra pódio
  e quadro de medalhas.
- **Mundo** (`WorldPage`) — maiores talentos e atletas por país.
- **Menu** (`MenuPage`) — nova campanha por seed e **salvar/carregar** via o sistema
  de persistência da Fase 4 (Dexie/IndexedDB).

## Princípios de UI (visão, seção 23)

Cards expansíveis em vez de tabelas horizontais, atributos em barras simples, ações
principais ao alcance do polegar (navegação inferior), tema escuro com neutros que
funcionam em ambos os modos.

## Verificação

- Testes de componente/store (Vitest): a store gera mundo, avança temporada, roda
  Jogos e preenche o quadro de medalhas; a dashboard renderiza.
- E2E (Playwright): a app inicializa, navega entre as abas e avança a temporada num
  navegador real.

> Nota: os testes E2E usam o Chromium do ambiente via a variável
> `PLAYWRIGHT_CHROMIUM_PATH` (aponta para o executável). Em máquinas com o Playwright
> padrão, basta `npx playwright install` e rodar `npm run e2e` sem a variável.
