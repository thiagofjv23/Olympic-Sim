# IA, mercado e balanceamento (Fase 8)

Adiciona a inteligência dos clubes, o mercado de transferências e as simulações
massivas que a visão pede (seção 26) para calibrar o balanceamento.

## Valor de mercado e IA de contratação

- `src/domain/market/MarketValue.ts` — `marketValue` combina aptidão (superlinear),
  potencial ainda não atingido e traço Estrela, com queda pela idade.
- `src/domain/market/ClubAI.ts` — `evaluateInterest` implementa a fórmula da visão
  (seção 17): `necessidade + potencial + qualidade + revenda + prestígio − custo −
  idade − risco financeiro`.
- `src/application/services/TransferMarketService.ts` — os clubes contratam agentes
  livres pelo maior interesse dentro do orçamento, gerando contratos.

## Campanha

`src/application/services/RunCampaignService.ts` encadeia, por temporada: os
Mundiais de cada prova (com história/recordes), os Jogos Olímpicos a cada quatro
temporadas e o avanço de temporada (progressão, aposentadorias, finanças). Coleta
métricas e é reprodutível por seed.

## Análise de balanceamento

`src/domain/analysis/BalanceAnalyzer.ts` roda muitas campanhas e agrega:

- idade média dos campeões;
- recordes quebrados por campanha;
- aposentadorias por campanha;
- concentração de medalhas do país mais medalhista;
- talentos geracionais;
- reserva média dos clubes.

### Rodar

```bash
npm run analyze -- [campanhas] [temporadas]
npm run analyze -- 50 40
```

O script (`scripts/analyze-balance.ts`) roda sem interface, via `vite-node`.

Exemplo (10 campanhas × 12 temporadas) — valores típicos: idade média dos campeões
~23 anos (auge), concentração de medalhas do país líder < 40% (sem dominância
total), reserva média dos clubes positiva (economia sustentável). Esses indicadores
guiam o ajuste dos parâmetros de `config/balance/`.

## Verificado por teste

- `marketValue`/`evaluateInterest`: ordenação por aptidão, idade, potencial, custo
  e necessidade.
- Mercado: contrata agentes livres, respeita orçamento e não muta o mundo original.
- Campanha: gera recordes, campeões, medalhas e aposentadorias; reprodutível.
- `BalanceAnalyzer`: agrega indicadores em faixas plausíveis.
