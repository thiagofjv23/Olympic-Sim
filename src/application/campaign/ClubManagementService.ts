import type {
  AthleteParticipation,
  CampaignState,
  ClubLedger,
  FacilityUpgrade,
  FinancialCategory,
  FinancialTransaction,
} from '@/domain/campaign/CampaignState';
import { upsertDirective } from '@/domain/campaign/athleteDirectives';
import type { Club } from '@/domain/club/Club';
import type { Coach } from '@/domain/coach/Coach';
import type { Contract } from '@/domain/contract/Contract';
import {
  isAtMaxLevel,
  nextTargetLevel,
  upgradeCost,
} from '@/domain/club/facilityUpgrade';
import { IdFactory } from '@/shared/ids/IdFactory';
import { DEFAULT_ECONOMY, type EconomyConfig } from '@/config/economy/economy';
import { DEFAULT_FACILITIES, type FacilitiesConfig, type FacilityKind } from '@/config/balance/facilities';
import { eventsOf } from '@/config/events/mvpEvents';

/** Temporadas concedidas a uma renovação de contrato de treinador. */
const COACH_RENEWAL_SEASONS = 3;

/**
 * Casos de uso de gestão do clube do jogador (ver visão, seção 11). Cada ação
 * valida a escolha, transforma o `CampaignState` de forma imutável e — quando há
 * custo — debita a reserva do clube **e** registra a transação no extrato, usando
 * as mesmas regras de economia da simulação (fonte única).
 *
 * Erros de validação são lançados como `Error` para a interface tratar; nenhuma
 * regra de jogo vive na camada de apresentação.
 */
export class ClubManagementService {
  constructor(
    private readonly economy: EconomyConfig = DEFAULT_ECONOMY,
    private readonly facilities: FacilitiesConfig = DEFAULT_FACILITIES,
  ) {}

  // --- Atletas ---

  /** Define (ou limpa) a prova principal de um atleta do clube. */
  setPrimaryEvent(state: CampaignState, athleteId: string, eventId: string | undefined): CampaignState {
    const athlete = this.requirePlayerAthlete(state, athleteId);
    if (eventId !== undefined) {
      const valid = eventsOf(athlete.sportId, athlete.gender).some((e) => e.id === eventId);
      if (!valid) throw new Error('A prova não pertence ao esporte/gênero do atleta.');
    }
    return {
      ...state,
      athleteDirectives: upsertDirective(state.athleteDirectives, athleteId, { primaryEventId: eventId }),
    };
  }

  /** Designa (ou remove) o treinador de um atleta do clube. */
  assignCoach(state: CampaignState, athleteId: string, coachId: string | undefined): CampaignState {
    this.requirePlayerAthlete(state, athleteId);
    if (coachId !== undefined) this.requirePlayerCoach(state, coachId);
    return {
      ...state,
      athleteDirectives: upsertDirective(state.athleteDirectives, athleteId, { coachId }),
    };
  }

  /** Designa um treinador do clube a todos os atletas de uma modalidade (grupo). */
  assignCoachToSport(state: CampaignState, coachId: string, sportId: string): CampaignState {
    this.requirePlayerCoach(state, coachId);
    const targets = state.world.athletes.filter(
      (a) => a.clubId === state.playerClubId && a.sportId === sportId,
    );
    let directives = state.athleteDirectives;
    for (const athlete of targets) {
      directives = upsertDirective(directives, athlete.id, { coachId });
    }
    return { ...state, athleteDirectives: directives };
  }

  /** Escolhe se o atleta compete ou descansa na próxima temporada. */
  setParticipation(
    state: CampaignState,
    athleteId: string,
    participation: AthleteParticipation,
  ): CampaignState {
    this.requirePlayerAthlete(state, athleteId);
    return {
      ...state,
      athleteDirectives: upsertDirective(state.athleteDirectives, athleteId, { participation }),
    };
  }

  // --- Treinadores ---

  /** Contrata um treinador agente livre (com luvas), vinculando-o ao clube. */
  hireCoach(state: CampaignState, coachId: string): CampaignState {
    const coach = state.world.coaches.find((c) => c.id === coachId);
    if (!coach) throw new Error('Treinador inexistente.');
    if (coach.clubId) throw new Error('O treinador já está empregado.');

    const salary = this.coachSalary(coach);
    const fee = Math.round(salary * this.economy.coachHiringSalaryMultiple);
    this.requireReserve(state, fee);

    const ids = new IdFactory(state.idCounters);
    const contract: Contract = {
      id: ids.next('contract'),
      party: 'STAFF',
      personId: coach.id,
      clubId: state.playerClubId,
      salary,
      seasonsRemaining: COACH_RENEWAL_SEASONS,
    };
    const coaches = state.world.coaches.map((c) =>
      c.id === coachId ? { ...c, clubId: state.playerClubId } : c,
    );
    const withCoach: CampaignState = {
      ...state,
      idCounters: ids.snapshot(),
      world: { ...state.world, coaches, contracts: [...state.world.contracts, contract] },
    };
    return this.chargeClub(withCoach, 'COACH_FEE', fee);
  }

  /** Demite um treinador do clube: encerra o contrato e o devolve ao mercado. */
  fireCoach(state: CampaignState, coachId: string): CampaignState {
    this.requirePlayerCoach(state, coachId);
    const coaches = state.world.coaches.map((c) =>
      c.id === coachId ? { ...c, clubId: undefined } : c,
    );
    const contracts = state.world.contracts.filter(
      (c) => !(c.party === 'STAFF' && c.personId === coachId),
    );
    // Desvincula o treinador dos atletas a quem estava designado.
    const athleteDirectives = state.athleteDirectives.map((d) =>
      d.coachId === coachId ? stripCoach(d) : d,
    );
    return {
      ...state,
      athleteDirectives,
      world: { ...state.world, coaches, contracts },
    };
  }

  /** Renova o contrato de um treinador do clube. */
  renewCoach(state: CampaignState, coachId: string): CampaignState {
    this.requirePlayerCoach(state, coachId);
    let found = false;
    const contracts = state.world.contracts.map((c) => {
      if (c.party === 'STAFF' && c.personId === coachId) {
        found = true;
        return { ...c, seasonsRemaining: Math.max(c.seasonsRemaining, COACH_RENEWAL_SEASONS) };
      }
      return c;
    });
    if (!found) throw new Error('Contrato do treinador não encontrado.');
    return { ...state, world: { ...state.world, contracts } };
  }

  // --- Instalações ---

  /** Inicia a melhoria de uma instalação (custo pago agora; conclui após a duração). */
  startFacilityUpgrade(state: CampaignState, facility: FacilityKind): CampaignState {
    const club = this.playerClub(state);
    const rule = this.facilities[facility];
    const inProgress = state.facilityUpgrades.some(
      (u) => u.clubId === club.id && u.facility === facility,
    );
    if (inProgress) throw new Error('Já há uma melhoria em andamento nesta instalação.');
    if (isAtMaxLevel(club.facilities[facility], rule)) {
      throw new Error('A instalação já está no nível máximo.');
    }

    const targetLevel = nextTargetLevel(club.facilities[facility], rule);
    const cost = upgradeCost(targetLevel, rule);
    this.requireReserve(state, cost);

    const ids = new IdFactory(state.idCounters);
    const upgrade: FacilityUpgrade = {
      id: ids.next('upgrade'),
      clubId: club.id,
      facility,
      targetLevel,
      seasonsRemaining: rule.durationSeasons,
      cost,
    };
    const withUpgrade: CampaignState = {
      ...state,
      idCounters: ids.snapshot(),
      facilityUpgrades: [...state.facilityUpgrades, upgrade],
    };
    return this.chargeClub(withUpgrade, 'FACILITY_UPGRADE', cost);
  }

  // --- Auxiliares ---

  private coachSalary(coach: Coach): number {
    return Math.round(coach.coachingQuality * this.economy.coachSalaryPerQuality);
  }

  private playerClub(state: CampaignState): Club {
    const club = state.world.clubs.find((c) => c.id === state.playerClubId);
    if (!club) throw new Error('Clube do jogador inexistente.');
    return club;
  }

  private requirePlayerAthlete(state: CampaignState, athleteId: string) {
    const athlete = state.world.athletes.find((a) => a.id === athleteId);
    if (!athlete || athlete.clubId !== state.playerClubId) {
      throw new Error('Atleta não pertence ao clube do jogador.');
    }
    return athlete;
  }

  private requirePlayerCoach(state: CampaignState, coachId: string): Coach {
    const coach = state.world.coaches.find((c) => c.id === coachId);
    if (!coach || coach.clubId !== state.playerClubId) {
      throw new Error('Treinador não pertence ao clube do jogador.');
    }
    return coach;
  }

  private requireReserve(state: CampaignState, amount: number): void {
    if (this.playerClub(state).financialReserve < amount) {
      throw new Error('Reserva financeira insuficiente.');
    }
  }

  /** Debita a reserva do clube do jogador e registra a despesa no extrato. */
  private chargeClub(state: CampaignState, category: FinancialCategory, amount: number): CampaignState {
    const clubs = state.world.clubs.map((c) =>
      c.id === state.playerClubId ? { ...c, financialReserve: c.financialReserve - amount } : c,
    );
    const transaction: FinancialTransaction = {
      seasonNumber: state.season.seasonNumber,
      category,
      amount: -amount, // despesa
      date: state.world.currentDate,
    };
    return {
      ...state,
      world: { ...state.world, clubs },
      financialHistory: appendTransaction(state.financialHistory, state.playerClubId, transaction),
    };
  }
}

/** Retorna uma cópia da diretriz sem o campo `coachId`. */
function stripCoach(directive: CampaignState['athleteDirectives'][number]) {
  const { coachId: _coachId, ...rest } = directive;
  void _coachId;
  return rest;
}

/** Acrescenta uma transação ao extrato de um clube (imutável). */
function appendTransaction(
  history: ClubLedger[],
  clubId: string,
  transaction: FinancialTransaction,
): ClubLedger[] {
  const existing = history.find((l) => l.clubId === clubId);
  if (!existing) return [...history, { clubId, transactions: [transaction] }];
  return history.map((l) =>
    l.clubId === clubId ? { ...l, transactions: [...l.transactions, transaction] } : l,
  );
}
