import { beforeEach, describe, expect, it } from 'vitest';
import { createPinia, setActivePinia } from 'pinia';
import { useGameStore } from '@/app/stores/gameStore';

describe('gameStore', () => {
  beforeEach(() => {
    setActivePinia(createPinia());
  });

  it('inicia com uma campanha e um mundo', () => {
    const game = useGameStore();
    expect(game.world.athletes.length).toBeGreaterThan(0);
    expect(game.playerClubId).toBe(game.world.clubs[0].id);
    expect(game.seasonsPlayed).toBe(0);
  });

  it('não simula nada automaticamente ao iniciar (sem Mundial fixo)', () => {
    const game = useGameStore();
    expect(game.latestResults).toHaveLength(0);
    expect(game.activeWorldRecords).toHaveLength(0);
    expect(game.medalTable).toHaveLength(0);
  });

  it('avança a temporada envelhecendo o mundo e produzindo resultados', () => {
    const game = useGameStore();
    const year = game.world.currentDate.year;
    game.advanceSeason();
    expect(game.world.currentDate.year).toBe(year + 1);
    expect(game.seasonsPlayed).toBe(1);
    expect(game.latestResults.length).toBeGreaterThan(0);
  });

  it('gera um novo mundo com outra seed', () => {
    const game = useGameStore();
    game.newGame(999);
    expect(game.seed).toBe(999);
    expect(game.seasonsPlayed).toBe(0);
    expect(game.world.athletes.length).toBeGreaterThan(0);
  });

  it('disputa os Jogos Olímpicos ao completar o 4º ano do ciclo', () => {
    const game = useGameStore();
    for (let i = 0; i < 4; i++) game.advanceSeason();
    expect(game.medalTable.length).toBeGreaterThan(0);
    const totalGold = game.medalTable.reduce((sum, row) => sum + row.gold, 0);
    expect(totalGold).toBeGreaterThan(0);
  });
});
