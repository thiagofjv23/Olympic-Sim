import { describe, expect, it } from 'vitest';
import { GenerateWorldService } from '@/application/services/GenerateWorldService';
import {
  OlympicGamesService,
  type OlympicEventProgram,
} from '@/application/services/OlympicGamesService';
import type { CompetitionResult } from '@/domain/competition/CompetitionEdition';
import { buildMedalTable } from '@/domain/olympics/MedalTable';
import {
  OlympicQualificationService,
  type QualificationCandidate,
} from '@/domain/olympics/OlympicQualification';
import { RecordBook } from '@/domain/records/RecordBook';
import { RivalryTracker } from '@/domain/rivalry/RivalryTracker';
import type { AthleteAchievements } from '@/domain/history/Legacy';
import type { HistoryState } from '@/application/services/RegisterCompetitionHistoryService';
import { SeededRandomGenerator } from '@/domain/simulation/RandomGenerator';
import { technicalStrength } from '@/domain/simulation/formulas/performance';
import { olympicQualificationFor } from '@/config/olympics/olympicConfig';
import { DEFAULT_RIVALRY } from '@/config/balance/history';
import { eventById, MVP_EVENTS } from '@/config/events/mvpEvents';
import { mvpWorldConfig } from '@/config/world/mvpWorldConfig';
import { IdFactory } from '@/shared/ids/IdFactory';

describe('buildMedalTable', () => {
  it('conta ouro/prata/bronze e ordena por ouro', () => {
    const results: CompetitionResult[] = [
      {
        editionId: 'e1',
        eventId: '100m-male',
        standings: [
          { position: 1, athleteId: 'a', countryId: 'USA' },
          { position: 2, athleteId: 'b', countryId: 'BRA' },
          { position: 3, athleteId: 'c', countryId: 'GER' },
        ],
      },
      {
        editionId: 'e2',
        eventId: '400m-male',
        standings: [
          { position: 1, athleteId: 'd', countryId: 'BRA' },
          { position: 2, athleteId: 'e', countryId: 'USA' },
          { position: 3, athleteId: 'f', countryId: 'USA' },
        ],
      },
    ];
    const table = buildMedalTable(results);
    expect(table[0]).toMatchObject({ gold: 1 });
    expect(table.find((r) => r.countryId === 'USA')).toMatchObject({ gold: 1, silver: 1, bronze: 1 });
  });
});

describe('Jogos Olímpicos — integração', () => {
  it('classifica, disputa o programa e produz medalhas e história', () => {
    const world = new GenerateWorldService().execute(mvpWorldConfig(42));
    const continentByCountry = new Map(world.countries.map((c) => [c.id, c.continentId]));
    const athletesById = new Map(world.athletes.map((a) => [a.id, a]));

    const qualification = new OlympicQualificationService();

    // Monta o programa: para cada prova, classifica os atletas do esporte/gênero.
    const program: OlympicEventProgram[] = MVP_EVENTS.map((event) => {
      const config = olympicQualificationFor(event);
      const contenders = world.athletes.filter(
        (a) => a.sportId === event.sportId && a.gender === event.gender,
      );
      const ranked = [...contenders].sort(
        (a, b) =>
          technicalStrength(b.abilities, event.weights) -
          technicalStrength(a.abilities, event.weights),
      );
      const candidates: QualificationCandidate[] = ranked.map((a, index) => ({
        athleteId: a.id,
        countryId: a.countryId,
        continentId: continentByCountry.get(a.countryId) ?? 'none',
        rankingPosition: index + 1,
      }));
      return { event, qualified: qualification.qualify(config, candidates) };
    });

    const ids = new IdFactory();
    const history: HistoryState = {
      records: new RecordBook(ids),
      rivalries: new RivalryTracker(DEFAULT_RIVALRY, ids),
      achievements: new Map<string, AthleteAchievements>(),
    };

    const outcome = new OlympicGamesService().execute(
      program,
      athletesById,
      new SeededRandomGenerator(7),
      { season: 4, achievedAt: world.currentDate, history, continentByCountry },
    );

    // Cada prova do programa gerou um resultado.
    expect(outcome.results.length).toBe(program.filter((p) => p.qualified.length >= 2).length);
    // Há medalhas distribuídas.
    const totalGold = outcome.medalTable.reduce((sum, row) => sum + row.gold, 0);
    expect(totalGold).toBe(outcome.results.length);
    // Campeões olímpicos ganharam medalha de ouro (via história).
    const medalists = [...history.achievements.values()].filter((a) => a.olympicMedals > 0);
    expect(medalists.length).toBeGreaterThan(0);
  });

  it('respeita o limite por país na classificação', () => {
    const world = new GenerateWorldService().execute(mvpWorldConfig(3));
    const continentByCountry = new Map(world.countries.map((c) => [c.id, c.continentId]));
    const event = eventById('taekwondo-lightweight-male')!;
    const config = olympicQualificationFor(event);

    const contenders = world.athletes
      .filter((a) => a.sportId === event.sportId && a.gender === event.gender)
      .map((a, index) => ({
        athleteId: a.id,
        countryId: a.countryId,
        continentId: continentByCountry.get(a.countryId) ?? 'none',
        rankingPosition: index + 1,
      }));
    const qualified = new OlympicQualificationService().qualify(config, contenders);

    const perCountry = new Map<string, number>();
    for (const q of qualified) {
      perCountry.set(q.countryId, (perCountry.get(q.countryId) ?? 0) + 1);
    }
    for (const count of perCountry.values()) {
      expect(count).toBeLessThanOrEqual(config.maxAthletesPerCountry);
    }
  });
});
