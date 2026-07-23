import { describe, expect, it } from 'vitest';
import { AdvanceCampaignSeasonService } from '@/application/campaign/AdvanceCampaignSeasonService';
import { ClubManagementService } from '@/application/campaign/ClubManagementService';
import {
  createCampaign,
  generateCampaignWorld,
  selectableClubs,
} from '@/application/campaign/createCampaign';
import { coachOf, primaryEventOf } from '@/domain/campaign/athleteDirectives';
import type { CampaignState } from '@/domain/campaign/CampaignState';
import { averageAbility } from '@/domain/market/MarketValue';
import { DEFAULT_FACILITIES } from '@/config/balance/facilities';
import { eventsOf } from '@/config/events/mvpEvents';

const mgmt = new ClubManagementService();
const advancer = new AdvanceCampaignSeasonService();

/** Clube do atleta globalmente mais forte (garante que inscreve competidores). */
function strongestClubId(seed: number): string {
  const world = generateCampaignWorld(seed);
  return [...world.athletes].sort((a, b) => averageAbility(b) - averageAbility(a))[0].clubId!;
}

function playerClub(state: CampaignState) {
  return state.world.clubs.find((c) => c.id === state.playerClubId)!;
}
function freeCoachId(state: CampaignState): string {
  return state.world.coaches.find((c) => !c.clubId)!.id;
}

describe('gestão do clube — nova campanha', () => {
  it('permite escolher o clube controlado (não usa clubs[0] automaticamente)', () => {
    const world = generateCampaignWorld(7);
    const clubs = selectableClubs(world);
    expect(clubs.length).toBe(world.clubs.length);

    const chosen = clubs[3];
    const state = createCampaign(7, 'x', chosen.clubId);
    expect(state.playerClubId).toBe(chosen.clubId);
    expect(state.playerClubId).not.toBe(world.clubs[0].id);

    // O resumo traz o que o jogador vê antes de confirmar.
    expect(chosen.prestige).toBeGreaterThan(0);
    expect(chosen.budget).toBeGreaterThan(0);
    expect(chosen.rosterSize).toBeGreaterThan(0);
    expect(chosen.facilities.training).toBeGreaterThan(0);
    expect(chosen.coachName).toBeTruthy();
  });
});

describe('gestão do clube — treinadores', () => {
  it('contrata um agente livre com bônus de assinatura, registrando no extrato', () => {
    const state = createCampaign(7);
    const free = state.world.coaches.find((c) => !c.clubId)!;
    const before = playerClub(state).financialReserve;

    // A prévia mostra os valores que seriam aceitos (sem revelar a fórmula).
    const preview = mgmt.previewCoachHire(state, free.id);
    expect(preview.expectedSalary).toBeGreaterThan(0);
    expect(preview.signingBonus).toBeGreaterThan(0);

    const next = mgmt.hireCoach(state, free.id);
    expect(next.world.coaches.find((c) => c.id === free.id)!.clubId).toBe(next.playerClubId);
    const contract = next.world.contracts.find(
      (c) => c.party === 'STAFF' && c.personId === free.id && c.clubId === next.playerClubId,
    );
    expect(contract).toBeDefined();
    expect(contract!.salary).toBe(preview.expectedSalary);

    // Debita apenas o bônus de assinatura e registra a transação no extrato.
    expect(playerClub(next).financialReserve).toBe(before - preview.signingBonus);
    const ledger = next.financialHistory.find((l) => l.clubId === next.playerClubId)!;
    expect(
      ledger.transactions.some((t) => t.category === 'SIGNING_BONUS' && t.amount === -preview.signingBonus),
    ).toBe(true);
  });

  it('recusa contratar sem reserva suficiente', () => {
    let state = createCampaign(7);
    state = {
      ...state,
      world: {
        ...state.world,
        clubs: state.world.clubs.map((c) =>
          c.id === state.playerClubId ? { ...c, financialReserve: 0 } : c,
        ),
      },
    };
    expect(() => mgmt.hireCoach(state, freeCoachId(state))).toThrow();
  });

  it('demite um treinador, devolvendo-o ao mercado e limpando designações', () => {
    let state = createCampaign(7);
    const freeId = freeCoachId(state);
    state = mgmt.hireCoach(state, freeId);
    const athlete = state.world.athletes.find((a) => a.clubId === state.playerClubId)!;
    state = mgmt.assignCoach(state, athlete.id, freeId);
    expect(coachOf(state.athleteDirectives, athlete.id)).toBe(freeId);

    state = mgmt.fireCoach(state, freeId);
    expect(state.world.coaches.find((c) => c.id === freeId)!.clubId).toBeUndefined();
    expect(state.world.contracts.some((c) => c.party === 'STAFF' && c.personId === freeId)).toBe(false);
    expect(coachOf(state.athleteDirectives, athlete.id)).toBeUndefined();
  });

  it('renova o contrato de um treinador do clube', () => {
    let state = createCampaign(7);
    const freeId = freeCoachId(state);
    state = mgmt.hireCoach(state, freeId);
    state = {
      ...state,
      world: {
        ...state.world,
        contracts: state.world.contracts.map((c) =>
          c.party === 'STAFF' && c.personId === freeId ? { ...c, seasonsRemaining: 1 } : c,
        ),
      },
    };
    state = mgmt.renewCoach(state, freeId);
    const contract = state.world.contracts.find((c) => c.party === 'STAFF' && c.personId === freeId)!;
    expect(contract.seasonsRemaining).toBeGreaterThan(1);
  });

  it('designa um treinador a todos os atletas de uma modalidade (grupo)', () => {
    let state = createCampaign(7);
    const freeId = freeCoachId(state);
    state = mgmt.hireCoach(state, freeId);
    const someAthlete = state.world.athletes.find((a) => a.clubId === state.playerClubId)!;
    const sportId = someAthlete.sportId;

    state = mgmt.assignCoachToSport(state, freeId, sportId);
    const group = state.world.athletes.filter(
      (a) => a.clubId === state.playerClubId && a.sportId === sportId,
    );
    expect(group.length).toBeGreaterThan(0);
    for (const a of group) expect(coachOf(state.athleteDirectives, a.id)).toBe(freeId);
  });

  it('o treinador designado é aplicado à progressão (sobrepõe o do clube)', () => {
    const seed = 11;
    const base = createCampaign(seed, 'x', strongestClubId(seed));
    const young = base.world.athletes
      .filter(
        (a) =>
          a.clubId === base.playerClubId &&
          a.age >= 18 &&
          a.age <= 21 &&
          a.hidden.truePotential > averageAbility(a),
      )
      .sort((a, b) => a.age - b.age)[0];
    expect(young).toBeDefined();

    const freeId = freeCoachId(base);
    // A: sem diretriz → treinador do clube.
    const a = advancer.execute(base).world.athletes.find((x) => x.id === young.id)!;
    // B: treinador designado (contratado) → deve alterar a progressão do atleta.
    let bState = mgmt.hireCoach(base, freeId);
    bState = mgmt.assignCoach(bState, young.id, freeId);
    const b = advancer.execute(bState).world.athletes.find((x) => x.id === young.id)!;

    expect(b.abilities.primary).not.toBe(a.abilities.primary);
  });
});

describe('gestão do clube — atletas', () => {
  it('define a prova principal e valida contra o esporte do atleta', () => {
    const state = createCampaign(7);
    const athlete = state.world.athletes.find((a) => a.clubId === state.playerClubId)!;
    const event = eventsOf(athlete.sportId, athlete.gender)[0];

    const next = mgmt.setPrimaryEvent(state, athlete.id, event.id);
    expect(primaryEventOf(next.athleteDirectives, athlete.id)).toBe(event.id);
    expect(() => mgmt.setPrimaryEvent(state, athlete.id, 'evento-invalido')).toThrow();
  });

  it('descansar não rende experiência; competir sim', () => {
    const seed = 7;
    const pick = (s: CampaignState) =>
      s.world.athletes.find(
        (a) => a.clubId === s.playerClubId && a.attributes.experience < 90 && a.age <= 24,
      )!;

    const restBase = createCampaign(seed);
    const restAthlete = pick(restBase);
    const restState = mgmt.setParticipation(restBase, restAthlete.id, 'REST');
    const restAfter = advancer.execute(restState).world.athletes.find((x) => x.id === restAthlete.id)!;
    expect(restAfter.attributes.experience).toBe(restAthlete.attributes.experience);

    const competeBase = createCampaign(seed);
    const competeAthlete = pick(competeBase);
    const competeState = mgmt.setParticipation(competeBase, competeAthlete.id, 'COMPETE');
    const competeAfter = advancer.execute(competeState).world.athletes.find((x) => x.id === competeAthlete.id)!;
    expect(competeAfter.attributes.experience).toBeGreaterThan(competeAthlete.attributes.experience);
  });

  it('descansar retira o atleta das provas da temporada', () => {
    const seed = 7;
    const world = generateCampaignWorld(seed);
    const star = [...world.athletes].sort((a, b) => averageAbility(b) - averageAbility(a))[0];
    const base = createCampaign(seed, 'x', star.clubId);

    const seasonAppears = (state: CampaignState): boolean => {
      const editions = new Set(
        state.competitions.filter((c) => c.seasonNumber === 0).map((c) => c.editionId),
      );
      return state.results
        .filter((r) => editions.has(r.editionId))
        .some((r) => r.standings.some((s) => s.athleteId === star.id));
    };

    expect(seasonAppears(advancer.execute(base))).toBe(true);
    const rested = advancer.execute(mgmt.setParticipation(base, star.id, 'REST'));
    expect(seasonAppears(rested)).toBe(false);
  });
});

/** Fixa os níveis das instalações do clube do jogador (remove a variação da seed). */
function withFacilities(state: CampaignState, levels: { training: number; recovery: number; recruitment: number }): CampaignState {
  return {
    ...state,
    world: {
      ...state.world,
      clubs: state.world.clubs.map((c) =>
        c.id === state.playerClubId ? { ...c, facilities: { ...levels } } : c,
      ),
    },
  };
}

describe('gestão do clube — instalações', () => {
  it('inicia melhoria: paga o custo, registra no extrato, não é instantânea e conclui após a duração', () => {
    const state = withFacilities(createCampaign(7), { training: 50, recovery: 50, recruitment: 50 });
    const club = playerClub(state);
    const rule = DEFAULT_FACILITIES.training;
    const before = club.financialReserve;
    const target = Math.min(club.facilities.training + rule.levelStep, rule.maxLevel);
    const cost = Math.round(target * rule.costPerTargetLevel);

    const started = mgmt.startFacilityUpgrade(state, 'training');
    expect(playerClub(started).financialReserve).toBe(before - cost);
    expect(
      started.facilityUpgrades.some(
        (u) => u.facility === 'training' && u.targetLevel === target && u.seasonsRemaining === rule.durationSeasons,
      ),
    ).toBe(true);
    const ledger = started.financialHistory.find((l) => l.clubId === started.playerClubId)!;
    expect(ledger.transactions.some((t) => t.category === 'FACILITY_UPGRADE' && t.amount === -cost)).toBe(true);
    // Não aplica instantaneamente.
    expect(playerClub(started).facilities.training).toBe(club.facilities.training);

    // Conclui após avançar (duração 1 temporada).
    const advanced = advancer.execute(started);
    expect(playerClub(advanced).facilities.training).toBe(target);
    expect(advanced.facilityUpgrades.some((u) => u.facility === 'training')).toBe(false);
  });

  it('impede duas melhorias simultâneas na mesma instalação e respeita o limite', () => {
    let state = withFacilities(createCampaign(7), {
      training: 50,
      recovery: DEFAULT_FACILITIES.recovery.maxLevel,
      recruitment: 50,
    });
    state = mgmt.startFacilityUpgrade(state, 'training');
    expect(() => mgmt.startFacilityUpgrade(state, 'training')).toThrow();
    // Limite: a recuperação está no máximo → não pode melhorar.
    expect(() => mgmt.startFacilityUpgrade(state, 'recovery')).toThrow();
  });
});

describe('gestão do clube — finanças', () => {
  it('o extrato reflete as regras da simulação: saldo bate com a soma das transações e traz as categorias', () => {
    const seed = 9;
    const base = createCampaign(seed, 'x', strongestClubId(seed));
    const before = playerClub(base).financialReserve;

    const next = advancer.execute(base);
    const ledger = next.financialHistory.find((l) => l.clubId === next.playerClubId)!;
    const sum = ledger.transactions.reduce((s, t) => s + t.amount, 0);

    // Consistência: reserva final = reserva inicial + soma do extrato (mesma regra).
    expect(playerClub(next).financialReserve).toBeCloseTo(before + sum, 4);

    const categories = new Set(ledger.transactions.map((t) => t.category));
    expect(categories.has('SPONSORSHIP')).toBe(true);
    expect(categories.has('PAYROLL')).toBe(true);
    expect(categories.has('MAINTENANCE')).toBe(true);
    // O clube do atleta mais forte inscreve competidores → inscrição e viagem.
    expect(categories.has('ENTRY_FEES')).toBe(true);
    expect(categories.has('TRAVEL')).toBe(true);
  });
});
