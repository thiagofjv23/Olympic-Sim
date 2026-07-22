import { describe, expect, it } from 'vitest';
import type { Athlete } from '@/domain/athlete/Athlete';
import { evaluateInterest } from '@/domain/market/ClubAI';
import { marketValue } from '@/domain/market/MarketValue';
import { DEFAULT_CLUB_AI, DEFAULT_MARKET } from '@/config/balance/market';
import { makeAthlete } from './fixtures';

function athlete(overrides: {
  ability?: number;
  potential?: number;
  age?: number;
  star?: number;
} = {}): Athlete {
  const ability = overrides.ability ?? 60;
  const base = makeAthlete('m');
  return {
    ...base,
    age: overrides.age ?? 22,
    abilities: { primary: ability, secondary: ability, tertiary: ability, quaternary: ability },
    estimatedPotential: overrides.potential ?? 70,
    hidden: {
      ...base.hidden,
      truePotential: overrides.potential ?? 70,
      starFactor: overrides.star ?? 0,
    },
  };
}

describe('marketValue', () => {
  it('cresce com a aptidão', () => {
    expect(marketValue(athlete({ ability: 85 }), DEFAULT_MARKET)).toBeGreaterThan(
      marketValue(athlete({ ability: 50 }), DEFAULT_MARKET),
    );
  });

  it('valoriza mais o jovem com potencial que o veterano equivalente', () => {
    const young = athlete({ ability: 70, potential: 92, age: 19 });
    const veteran = athlete({ ability: 70, potential: 70, age: 34 });
    expect(marketValue(young, DEFAULT_MARKET)).toBeGreaterThan(marketValue(veteran, DEFAULT_MARKET));
  });

  it('o traço Estrela aumenta o valor', () => {
    expect(marketValue(athlete({ star: 90 }), DEFAULT_MARKET)).toBeGreaterThan(
      marketValue(athlete({ star: 0 }), DEFAULT_MARKET),
    );
  });
});

describe('evaluateInterest', () => {
  const ctx = { needInSport: 60, cost: 20_000, clubReserve: 200_000, nationalPrestige: 60 };

  it('prefere jovem promissor a veterano em declínio', () => {
    const young = evaluateInterest(athlete({ ability: 65, potential: 90, age: 19 }), ctx, DEFAULT_CLUB_AI);
    const old = evaluateInterest(athlete({ ability: 65, potential: 65, age: 35 }), ctx, DEFAULT_CLUB_AI);
    expect(young).toBeGreaterThan(old);
  });

  it('cai quando o custo compromete a reserva', () => {
    const cheap = evaluateInterest(athlete(), { ...ctx, cost: 10_000 }, DEFAULT_CLUB_AI);
    const expensive = evaluateInterest(athlete(), { ...ctx, cost: 180_000 }, DEFAULT_CLUB_AI);
    expect(cheap).toBeGreaterThan(expensive);
  });

  it('aumenta com a necessidade do clube na modalidade', () => {
    const low = evaluateInterest(athlete(), { ...ctx, needInSport: 10 }, DEFAULT_CLUB_AI);
    const high = evaluateInterest(athlete(), { ...ctx, needInSport: 90 }, DEFAULT_CLUB_AI);
    expect(high).toBeGreaterThan(low);
  });
});
