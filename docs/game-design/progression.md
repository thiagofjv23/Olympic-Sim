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
  (`youthDevelopment` antes do auge, `eliteDevelopment` depois) e a **especialidade**:
  fora do esporte do treinador o desenvolvimento rende menos (`OFF_SPECIALTY_PENALTY`).
  O treinador considerado é o **designado** ao atleta (diretriz), com fallback para o
  do clube; sem treinador o fator é reduzido.
- **fatorInfraestrutura** vem do centro de treinamento do clube.
- **maturação** (EARLY/NORMAL/LATE) multiplica o ganho.

A aptidão nunca ultrapassa o potencial real; a experiência acumula a cada temporada
disputada — quem **descansa** não ganha experiência.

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

Para o **clube do jogador**, o avanço também computa inscrições, viagens e premiações das
competições disputadas (`src/domain/economy/ClubCompetitionFinances.ts`) e as lança no
**extrato** (`ClubLedger`/`FinancialTransaction`). Melhorias de instalação e contratação de
treinador debitam a reserva e registram a transação no mesmo instante. Invariante: a reserva
final do clube é sempre a reserva inicial mais a soma do extrato — o valor exibido deriva da
mesma regra usada na simulação.

## Loop de temporada

`AdvanceSeasonService` produz um **novo** Mundo (sem mutar o original) e um
relatório: envelhece e desenvolve/declina cada atleta, processa aposentadorias
(removendo atleta, vínculo com o clube e contrato), atualiza a reserva de cada
clube pelo saldo e avança o calendário em um ano.

## Instalações: treino, recuperação e recrutamento

Cada instalação (0–100) é melhorável pelo jogador com **custo, duração e limite**
(`src/config/balance/facilities.ts`, regras puras em `src/domain/club/facilityUpgrade.ts`);
a melhoria só sobe de nível ao concluir (nunca instantânea/gratuita) e a manutenção cresce
com o nível.

- **Treino** (`facilities.training`): acelera a progressão (fatorInfraestrutura).
- **Recuperação** (`facilities.recovery`): recupera a **condição** dos atletas que
  **descansam** (`restConditionRecoveryPerLevel`). A prevenção de fadiga/lesões plena
  entra quando esses sistemas existirem.
- **Recrutamento** (`facilities.recruitment`): distribui a classe anual de jovens entre os
  clubes do país (clubes com melhor recrutamento captam mais).

## Histórico de evolução

Ao fim de cada temporada, um **retrato anual** (`AthleteSeasonSnapshot`, em
`src/domain/campaign/AthleteSeasonSnapshot.ts`) guarda o estado **visível** de cada
atleta já progredido/declinado (aptidões, atributos visíveis, idade, clube, treinador,
potencial estimado, diretriz). Fica em `CampaignState.athleteSnapshots`, é serializado no
save e nunca inclui atributos ocultos. A evolução entre temporadas é derivada por
`diffSnapshots` — não altera as fórmulas de progressão.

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
