import { describe, expect, it } from 'vitest';
import { GenerateWorldService } from '@/application/services/GenerateWorldService';
import { mvpWorldConfig } from '@/config/world/mvpWorldConfig';
import { MVP_COUNTRIES } from '@/config/countries/mvpCountries';

describe('GenerateWorldService', () => {
  it('gera o Mundo do MVP de forma reprodutível', () => {
    const service = new GenerateWorldService();
    const a = service.execute(mvpWorldConfig(42));
    const b = service.execute(mvpWorldConfig(42));
    expect(a).toEqual(b);
  });

  it('seeds diferentes produzem mundos diferentes', () => {
    const service = new GenerateWorldService();
    const a = service.execute(mvpWorldConfig(1));
    const b = service.execute(mvpWorldConfig(2));
    expect(a.athletes[0]).not.toEqual(b.athletes[0]);
  });

  it('cria os países, continentes e clubes esperados', () => {
    const service = new GenerateWorldService();
    const world = service.execute(mvpWorldConfig(10));
    expect(world.countries).toHaveLength(MVP_COUNTRIES.length);
    expect(world.continents).toHaveLength(4);
    expect(world.clubs).toHaveLength(MVP_COUNTRIES.length * 3);
  });

  it('vincula todo atleta a um clube do seu próprio país', () => {
    const service = new GenerateWorldService();
    const world = service.execute(mvpWorldConfig(5));
    const clubById = new Map(world.clubs.map((club) => [club.id, club]));

    expect(world.athletes.length).toBeGreaterThan(0);
    for (const athlete of world.athletes) {
      expect(athlete.clubId).toBeDefined();
      const club = clubById.get(athlete.clubId!);
      expect(club).toBeDefined();
      expect(club!.countryId).toBe(athlete.countryId);
      expect(club!.athleteIds).toContain(athlete.id);
    }
  });

  it('reflete a especialização nacional na quantidade de atletas', () => {
    const service = new GenerateWorldService();
    const world = service.execute(mvpWorldConfig(3));

    const countBySport = (countryId: string, sportId: string): number =>
      world.athletes.filter((a) => a.countryId === countryId && a.sportId === sportId).length;

    // Quênia: atletismo forte (pop. 85), natação fraca (pop. 25).
    expect(countBySport('KEN', 'athletics')).toBeGreaterThan(countBySport('KEN', 'swimming'));
    // Coreia do Sul: taekwondo e tiro com arco dominam sobre a natação.
    expect(countBySport('KOR', 'taekwondo')).toBeGreaterThan(countBySport('KOR', 'swimming'));
  });
});
