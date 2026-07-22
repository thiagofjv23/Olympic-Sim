# Simulação (Fase 1)

Documenta o núcleo de simulação isolada: como um atleta produz um resultado em uma
Prova. Toda aleatoriedade passa pelo `SeededRandomGenerator`, portanto os resultados
são reproduzíveis a partir de uma seed.

## Fluxo

```
Athlete + SportEvent + SimulationContext + RandomGenerator
        │
        ▼
computeFinalPerformance()  →  desempenho final (valor abstrato)
        │
        ▼
Motor (RaceEngine | MarkEngine | DuelEngine)  →  tempo | marca | placar
```

## Desempenho final

`src/domain/simulation/formulas/performance.ts`

```
forçaTécnica   = Σ (aptidão_i × peso_i)            // pesos somam 1 → escala 0–100
modMoral       = 0,97 + moral / 1666               // 0→0,97  50→1,00  100→1,03
modCondição    = 0,90 + condição / 1000            // 0→0,90  100→1,00
resistPressão  = constância×0,65 + experiência×0,35 + contribuição da Estrela
modPressão     = 1 − importância × (1 − resistPressão/100) × 0,05
amplitudeSorte = 0,08 × (1 − constância/125)
fatorSorte     = normal(0, amplitudeSorte)         // Estrela amortece a sorte negativa
bônusEstrela   = (estrela/100) × importância × 2

desempenhoFinal = forçaTécnica × modMoral × modCondição × modPressão
                  × (1 + fatorSorte) + bônusEstrela
```

Os parâmetros ficam em `PERFORMANCE_TUNING` (sem números mágicos espalhados) e
poderão migrar para configuração externa.

### Constância × Estrela

- **Constância** controla a amplitude do Fator de sorte: quanto maior, menor a
  variação aleatória (resultados mais previsíveis).
- **Estrela** (`starFactor`) é rara: protege parcialmente contra a sorte negativa,
  aumenta a Resistência à pressão e adiciona um pequeno bônus em finais. Não
  substitui a técnica.

## Motores

| Motor | Prova | Produz | Regra |
|-------|-------|--------|-------|
| `RaceEngine` | corridas | tempo (s) | `tempo = tempoRef − desempenho × fator + reação`; menor vence |
| `MarkEngine` | saltos/arremessos | marca (m, ...) | melhor de N tentativas, cada uma com nova sorte |
| `DuelEngine` | combate | placar | por round, maior desempenho pontua; desempate por total |

## Garantias verificadas por teste

- **Reprodutibilidade**: mesma seed → mesmo resultado.
- **Favorito × zebra**: o mais forte vence a maioria das vezes, mas não sempre.
- **Constância**: menor constância → maior desvio-padrão dos resultados.
- **Estrela**: para qualquer sorteio, o atleta-estrela nunca fica pior, e em média
  rende mais.

Ver `tests/simulation/`.
