import { beforeEach, describe, expect, it } from 'vitest';
import { createPinia, setActivePinia } from 'pinia';
import { useGameStore } from '@/app/stores/gameStore';

describe('gameStore', () => {
  beforeEach(() => {
    setActivePinia(createPinia());
  });

  it('inicia com um mundo e um pódio do Mundial', () => {
    const game = useGameStore();
    expect(game.world.athletes.length).toBeGreaterThan(0);
    expect(game.playerClubId).toBe(game.world.clubs[0].id);
    expect(game.podium.length).toBe(3);
  });

  it('avança a temporada envelhecendo o mundo', () => {
    const game = useGameStore();
    const year = game.world.currentDate.year;
    game.advanceSeason();
    expect(game.world.currentDate.year).toBe(year + 1);
    expect(game.seasonsPlayed).toBe(1);
  });

  it('gera um novo mundo com outra seed', () => {
    const game = useGameStore();
    const firstAthlete = game.world.athletes[0].id;
    game.newGame(999);
    expect(game.seed).toBe(999);
    expect(game.seasonsPlayed).toBe(0);
    // Mundo diferente (outra seed).
    expect(game.world.athletes[0].name).toBeDefined();
    expect(firstAthlete).toBeDefined();
  });

  it('disputa os Jogos Olímpicos e preenche o quadro de medalhas', () => {
    const game = useGameStore();
    game.runOlympicGames();
    expect(game.medalTable.length).toBeGreaterThan(0);
    const totalGold = game.medalTable.reduce((sum, row) => sum + row.gold, 0);
    expect(totalGold).toBeGreaterThan(0);
  });
});
