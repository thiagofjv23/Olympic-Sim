# Gestão: progressão, treinadores e finanças (Fase 5)

Fecha o loop de "desenvolver um atleta ao longo de temporadas": envelhecimento,
desenvolvimento até o potencial, declínio, aposentadoria e finanças do clube.

## Curva de idade

`src/domain/progression/AgeCurve.ts` (config em `DEFAULT_AGE_CURVE`).

- `growthFactor(age)` (0–1): alto na juventude, decrescente até o auge, zero depois.
- `declineFraction(age)` (0+): zero antes do declínio, crescente a cada ano.

## Progressão

`src/domain/progression/AthleteProgression.ts`

Por temporada, para cada aptidão:

```
antes do auge:   ganho = developmentRate × (potencial − atual) × growthFactor(idade)
                         × fatorTreinador × fatorInfraestrutura × fatorMoral × maturação
no declínio:     perda = atual × declineFraction(idade)
```

- **fatorTreinador** combina a qualidade técnica com a vertente relevante
  (`youthDevelopment` antes do auge, `eliteDevelopment` depois); sem treinador o
  fator é reduzido.
- **fatorInfraestrutura** vem do centro de treinamento do clube.
- **maturação** (EARLY/NORMAL/LATE) multiplica o ganho.

A aptidão nunca ultrapassa o potencial real; a experiência acumula a cada temporada.

## Aposentadoria

`src/domain/progression/Retirement.ts` — a chance é zero antes do declínio e cresce
com os anos de declínio; a longevidade adia e a baixa moral antecipa. Há uma idade
forçada. A decisão usa o gerador com seed.

## Finanças

`src/domain/economy/ClubFinances.ts` (config em `DEFAULT_ECONOMY`).

```
patrocínio   = baseClubSponsor + prestígio × sponsorPerPrestige
folha        = Σ salários dos contratos do clube
manutenção   = níveis das instalações × maintenancePerFacilityLevel
saldo        = patrocínio − folha − manutenção
```

## Loop de temporada

`AdvanceSeasonService` produz um **novo** Mundo (sem mutar o original) e um
relatório: envelhece e desenvolve/declina cada atleta, processa aposentadorias
(removendo atleta, vínculo com o clube e contrato), atualiza a reserva de cada
clube pelo saldo e avança o calendário em um ano.

## Instalações: recrutamento e recuperação

- **Recrutamento** (`facilities.recruitment`): tem função real — distribui a classe
  anual de jovens entre os clubes do país (clubes com melhor recrutamento captam mais).
- **Recuperação** (`facilities.recovery`): **explicitamente fora do MVP**. Como não há
  fadiga nem lesões modeladas, esta instalação ainda não produz efeito; entrará quando
  esses sistemas existirem.

## Novidades no Mundo

`GenerateWorldService` agora cria também instalações por clube, um treinador por
clube (especialidade = esporte mais tradicional do país) e contratos de atleta e de
comissão técnica. O `World` ganhou `coaches` e `contracts`.

## Garantias verificadas por teste

- Jovens evoluem em direção ao potencial (nunca além); veteranos declinam.
- Treinador/infraestrutura melhores aceleram o desenvolvimento.
- Aposentadoria cresce com a idade; contratos de aposentados são removidos.
- Reserva do clube = reserva anterior + saldo da temporada.
- `AdvanceSeasonService` é reprodutível e não muta o Mundo original.
