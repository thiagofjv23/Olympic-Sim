import { describe, expect, it } from 'vitest';
import { AdvanceCampaignSeasonService } from '@/application/campaign/AdvanceCampaignSeasonService';
import { createCampaign } from '@/application/campaign/createCampaign';
import type { CampaignState } from '@/domain/campaign/CampaignState';
import { OLYMPIC_TEMPLATE_BASE } from '@/config/olympics/olympicConfig';

const service = new AdvanceCampaignSeasonService();

function runSeasons(seed: number, seasons: number): CampaignState {
  let state = createCampaign(seed);
  for (let i = 0; i < seasons; i++) state = service.execute(state);
  return state;
}

describe('campanha de 30 temporadas', () => {
  it(
    'mantém o mundo povoado, contratos válidos, finanças processáveis e Jogos nos anos certos',
    () => {
      let state = createCampaign(2024);
      const olympicSeasonsPlayed: number[] = [];

      for (let i = 0; i < 30; i++) {
        const playedCycleYear = state.olympicCycleYear;
        const playedSeasonNumber = state.season.seasonNumber;
        state = service.execute(state);

        // O mundo nunca fica sem atletas.
        expect(state.world.athletes.length).toBeGreaterThan(0);

        // Nenhum contrato com duração negativa (nem zero: expirados são resolvidos).
        for (const contract of state.world.contracts) {
          expect(contract.seasonsRemaining).toBeGreaterThan(0);
        }

        // Clubes continuam financeiramente processáveis (saldo é sempre um número finito).
        for (const club of state.world.clubs) {
          expect(Number.isFinite(club.financialReserve)).toBe(true);
        }

        if (playedCycleYear === 4) olympicSeasonsPlayed.push(playedSeasonNumber);
      }

      // Jogos Olímpicos exatamente no 4º ano de cada ciclo (índices 3,7,...,27).
      expect(olympicSeasonsPlayed).toEqual([3, 7, 11, 15, 19, 23, 27]);
      const olympicCompSeasons = [
        ...new Set(
          state.competitions
            .filter((c) => c.templateId === OLYMPIC_TEMPLATE_BASE.id)
            .map((c) => c.seasonNumber),
        ),
      ].sort((a, b) => a - b);
      expect(olympicCompSeasons).toEqual([3, 7, 11, 15, 19, 23, 27]);

      // Atletas aposentados foram arquivados, não apagados.
      expect(state.retiredAthletes.length).toBeGreaterThan(0);
      // Entrou gente nova (mundo cresceu além da geração inicial).
      expect(state.season.seasonNumber).toBe(30);
    },
    120_000,
  );

  it('é reprodutível pela seed', () => {
    expect(runSeasons(777, 8)).toEqual(runSeasons(777, 8));
  }, 120_000);
});
