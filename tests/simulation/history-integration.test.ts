import { describe, expect, it } from 'vitest';
import { AdvanceSeasonService, type SeasonConfig } from '@/application/services/AdvanceSeasonService';
import { BuildEntryListService } from '@/application/services/BuildEntryListService';
import { GenerateWorldService } from '@/application/services/GenerateWorldService';
import {
  RegisterCompetitionHistoryService,
  type HistoryState,
} from '@/application/services/RegisterCompetitionHistoryService';
import { SimulateCompetitionService } from '@/application/services/SimulateCompetitionService';
import type { AthleteAchievements } from '@/domain/history/Legacy';
import { RecordBook } from '@/domain/records/RecordBook';
import { RivalryTracker } from '@/domain/rivalry/RivalryTracker';
import { SeededRandomGenerator } from '@/domain/simulation/RandomGenerator';
import { DEFAULT_RETIREMENT } from '@/domain/progression/Retirement';
import { competitionTemplateById } from '@/config/competitions/mvpCompetitions';
import { DEFAULT_AGE_CURVE, DEFAULT_PROGRESSION } from '@/config/balance/progression';
import { DEFAULT_ECONOMY } from '@/config/economy/economy';
import { DEFAULT_RIVALRY } from '@/config/balance/history';
import { eventById } from '@/config/events/mvpEvents';
import { mvpWorldConfig } from '@/config/world/mvpWorldConfig';
import { IdFactory } from '@/shared/ids/IdFactory';

const seasonConfig: SeasonConfig = {
  ageCurve: DEFAULT_AGE_CURVE,
  progression: DEFAULT_PROGRESSION,
  retirement: DEFAULT_RETIREMENT,
  economy: DEFAULT_ECONOMY,
};

describe('história ao longo de várias temporadas', () => {
  it('o recorde mundial evolui conforme os atletas se desenvolvem', () => {
    let world = new GenerateWorldService().execute(mvpWorldConfig(42));
    const event = eventById('100m-male')!;
    const template = competitionTemplateById('world-championship')!; // nível WORLD

    const ids = new IdFactory();
    const state: HistoryState = {
      records: new RecordBook(ids),
      rivalries: new RivalryTracker(DEFAULT_RIVALRY, ids),
      achievements: new Map<string, AthleteAchievements>(),
    };
    const continentByCountry = new Map(world.countries.map((c) => [c.id, c.continentId]));

    const entryService = new BuildEntryListService();
    const simulate = new SimulateCompetitionService();
    const history = new RegisterCompetitionHistoryService();
    const advance = new AdvanceSeasonService();
    const simRng = new SeededRandomGenerator(100);
    const seasonRng = new SeededRandomGenerator(200);

    for (let season = 0; season < 6; season++) {
      const entries = entryService.execute(world.athletes, event, template);
      const byId = new Map(world.athletes.map((a) => [a.id, a]));
      const result = simulate.execute(
        { id: `ed-${season}`, templateId: template.id, eventId: event.id, season, entries },
        template,
        event,
        byId,
        simRng,
      );
      history.execute(
        result,
        {
          event,
          level: template.level,
          editionId: `ed-${season}`,
          achievedAt: world.currentDate,
          athletesById: byId,
          continentByCountry,
        },
        state,
      );
      world = advance.execute(world, seasonConfig, seasonRng).world;
    }

    const worldRecord = state.records.getActive('WORLD', 'world', '100m-male');
    expect(worldRecord).toBeDefined();
    // O recorde mundial foi batido mais de uma vez (progressão histórica).
    expect(state.records.history('WORLD', 'world', '100m-male').length).toBeGreaterThan(1);
    // O campeão de um Mundial soma título mundial.
    const champions = [...state.achievements.values()].filter((a) => a.worldTitles > 0);
    expect(champions.length).toBeGreaterThan(0);
  });
});
