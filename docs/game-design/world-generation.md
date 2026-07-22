# Mundo mínimo e geração de atletas (Fase 2)

Documenta a criação do Mundo: continentes, países, clubes e atletas, tudo
reprodutível a partir de uma seed.

## Fluxo

```
GenerateWorldConfig (seed + configs)
        │  GenerateWorldService
        ▼
para cada País:
  cria N clubes
  para cada Esporte × Gênero:
    AthleteGenerator.generateCohort()  →  atletas
  distribui atletas entre os clubes do País (round-robin)
        ▼
World { continents, countries, clubs, athletes, currentDate }
```

## Geração de atletas

`src/domain/athlete/AthleteGenerator.ts` · balanceamento em
`src/config/balance/athleteGeneration.ts`.

### Volume

```
significânciaPopulacional = log10(população) / populationLogDivisor
volume = round(
  significânciaPopulacional
  × (popularidade/100)
  × (infraestrutura/100)
  × globalVolumeFactor
)   // piso: minVolumePerCohort
```

A população entra em escala logarítmica para que países muito populosos não
dominem por completo (item 16.2 da visão).

### Qualidade média

```
averageQuality = worldBaseQuality
  + (tradição      − 50) × 0,18
  + (investimento  − 50) × 0,10
  + (infraestrutura − 50) × 0,10
  + (prestígio     − 50) × 0,05
```

### Distribuição de talentos

- ~95%: normal(`averageQuality`, `qualitySpread`);
- ~4,5%: elite (`+eliteBonus`);
- ~0,5%: geracional (`+generationalBonus`), única faixa com traço Estrela alto.

Atletas jovens começam com aptidão atual abaixo do potencial real; a fração
aproxima-se do potencial conforme a idade.

## Especialização nacional

Os perfis esportivos por país (`src/config/countries/mvpCountries.ts`) fazem cada
país gerar mais atletas — e de maior qualidade — nos esportes em que é tradicional.
Ex.: o Quênia produz muito mais atletas de atletismo que de natação; a Coreia do
Sul domina taekwondo e tiro com arco.

## Garantias verificadas por teste

- **Reprodutibilidade**: mesma seed → mesmo Mundo (`tests/simulation/generate-world.test.ts`).
- **Escala populacional** logarítmica e **qualidade** correlacionada a tradição/investimento.
- **Cauda de talentos**: existem atletas bem acima da média.
- **Integridade**: todo atleta é vinculado a um clube do próprio país.
