import { describe, expect, it } from 'vitest';
import { BuildEntryListService } from '@/application/services/BuildEntryListService';
import { GenerateWorldService } from '@/application/services/GenerateWorldService';
import { SimulateCompetitionService } from '@/application/services/SimulateCompetitionService';
import type { Athlete } from '@/domain/athlete/Athlete';
import type { CompetitionEdition } from '@/domain/competition/CompetitionEdition';
import { SeededRandomGenerator } from '@/domain/simulation/RandomGenerator';
import { competitionTemplateById } from '@/config/competitions/mvpCompetitions';
import { eventById } from '@/config/events/mvpEvents';
import { mvpWorldConfig } from '@/config/world/mvpWorldConfig';

function world() {
  return new GenerateWorldService().execute(mvpWorldConfig(42));
}

function athletesById(athletes: Athlete[]): Map<string, Athlete> {
  return new Map(athletes.map((a) => [a.id, a]));
}

describe('BuildEntryListService', () => {
  it('seleciona no máximo maxParticipants respeitando o limite por país', () => {
    const w = world();
    const event = eventById('100m-male')!;
    const template = competitionTemplateById('world-championship')!; // max 8, 3 por país
    const entries = new BuildEntryListService().execute(w.athletes, event, template);

    expect(entries.length).toBeLessThanOrEqual(template.maxParticipants);
    const perCountry = new Map<string, number>();
    for (const entry of entries) {
      perCountry.set(entry.countryId, (perCountry.get(entry.countryId) ?? 0) + 1);
    }
    for (const count of perCountry.values()) {
      expect(count).toBeLessThanOrEqual(template.maxAthletesPerCountry);
    }
  });

  it('só inscreve atletas do esporte e gênero da prova', () => {
    const w = world();
    const event = eventById('taekwondo-lightweight-female')!;
    const template = competitionTemplateById('world-combat-championship')!;
    const entries = new BuildEntryListService().execute(w.athletes, event, template);
    const byId = athletesById(w.athletes);

    expect(entries.length).toBeGreaterThan(0);
    for (const entry of entries) {
      const athlete = byId.get(entry.athleteId)!;
      expect(athlete.sportId).toBe('taekwondo');
      expect(athlete.gender).toBe('FEMALE');
    }
  });
});

describe('SimulateCompetitionService — final direta', () => {
  it('produz colocações 1..N ordenadas por tempo (corrida)', () => {
    const w = world();
    const event = eventById('100m-male')!;
    const template = competitionTemplateById('national-championship')!;
    const entries = new BuildEntryListService().execute(w.athletes, event, template);
    const edition: CompetitionEdition = {
      id: 'ed-1',
      templateId: template.id,
      eventId: event.id,
      season: 1,
      entries,
    };

    const result = new SimulateCompetitionService().execute(
      edition,
      template,
      event,
      athletesById(w.athletes),
      new SeededRandomGenerator(1),
    );

    expect(result.standings).toHaveLength(entries.length);
    expect(result.standings.map((s) => s.position)).toEqual(
      entries.map((_, i) => i + 1),
    );
    for (let i = 1; i < result.standings.length; i++) {
      expect(result.standings[i].value!).toBeGreaterThanOrEqual(result.standings[i - 1].value!);
    }
  });
});

describe('SimulateCompetitionService — mata-mata', () => {
  const w = world();
  const event = eventById('taekwondo-lightweight-male')!;
  const template = competitionTemplateById('world-combat-championship')!;
  const entries = new BuildEntryListService().execute(w.athletes, event, template);
  const edition: CompetitionEdition = {
    id: 'ed-ko',
    templateId: template.id,
    eventId: event.id,
    season: 1,
    entries,
  };

  it('define um único campeão e classifica todos os inscritos', () => {
    const result = new SimulateCompetitionService().execute(
      edition,
      template,
      event,
      athletesById(w.athletes),
      new SeededRandomGenerator(3),
    );

    expect(result.standings).toHaveLength(entries.length);
    expect(result.standings.filter((s) => s.position === 1)).toHaveLength(1);
    expect(result.bracket!.length).toBeGreaterThan(0);
    const ids = new Set(result.standings.map((s) => s.athleteId));
    expect(ids.size).toBe(entries.length);
  });

  it('é reprodutível para a mesma seed', () => {
    const service = new SimulateCompetitionService();
    const a = service.execute(edition, template, event, athletesById(w.athletes), new SeededRandomGenerator(9));
    const b = service.execute(edition, template, event, athletesById(w.athletes), new SeededRandomGenerator(9));
    expect(a).toEqual(b);
  });
});
