import type { Athlete } from '@/domain/athlete/Athlete';
import type { Club } from '@/domain/club/Club';
import type { Coach } from '@/domain/coach/Coach';
import type { Contract } from '@/domain/contract/Contract';
import type { World } from '@/domain/world/World';
import { computeSeasonFinances } from '@/domain/economy/ClubFinances';
import type { AgeCurve } from '@/domain/progression/AgeCurve';
import {
  coachFactorFor,
  facilityFactorFor,
  progressAthlete,
} from '@/domain/progression/AthleteProgression';
import { decidesToRetire, type RetirementConfig } from '@/domain/progression/Retirement';
import type { RandomGenerator } from '@/domain/simulation/RandomGenerator';
import type { EconomyConfig } from '@/config/economy/economy';
import type { ProgressionConfig } from '@/config/balance/progression';
import { addDays, DAYS_PER_YEAR } from '@/shared/dates/GameDate';
import { clamp } from '@/shared/math/clamp';

export interface SeasonConfig {
  ageCurve: AgeCurve;
  progression: ProgressionConfig;
  retirement: RetirementConfig;
  economy: EconomyConfig;
}

/**
 * Contexto opcional dirigido pelas diretrizes do jogador. Sem contexto, o serviço
 * mantém o comportamento padrão (treinador do clube; todos competem).
 */
export interface SeasonProgressionContext {
  /** Treinador designado a um atleta (sobrepõe o treinador do clube). */
  coachForAthlete?(athlete: Athlete): Coach | undefined;
  /** O atleta está descansando nesta temporada (não compete)? */
  isResting?(athleteId: string): boolean;
}

export interface ClubSeasonFinances {
  clubId: string;
  sponsorship: number;
  payroll: number;
  maintenance: number;
  net: number;
  balanceAfter: number;
}

export interface SeasonReport {
  year: number;
  retiredAthleteIds: string[];
  /** Snapshots (já envelhecidos) dos atletas aposentados nesta temporada. */
  retiredAthletes: Athlete[];
  clubFinances: ClubSeasonFinances[];
}

/**
 * Avança o Mundo em uma temporada: envelhece e desenvolve (ou declina) os atletas,
 * processa aposentadorias e atualiza as finanças dos clubes.
 *
 * Produz um novo Mundo (sem mutar o original) e um relatório da temporada.
 */
export class AdvanceSeasonService {
  execute(
    world: World,
    config: SeasonConfig,
    rng: RandomGenerator,
    context: SeasonProgressionContext = {},
  ): { world: World; report: SeasonReport } {
    const coachByClub = this.indexCoachesByClub(world.coaches);
    const clubById = new Map(world.clubs.map((club) => [club.id, club]));

    const survivors: Athlete[] = [];
    const retiredAthleteIds: string[] = [];
    const retiredAthletes: Athlete[] = [];

    for (const athlete of world.athletes) {
      const aged: Athlete = { ...athlete, age: athlete.age + 1 };
      const club = aged.clubId ? clubById.get(aged.clubId) : undefined;
      const coach =
        context.coachForAthlete?.(aged) ?? (aged.clubId ? coachByClub.get(aged.clubId) : undefined);
      const resting = context.isResting?.(athlete.id) ?? false;

      let progressed = progressAthlete(
        aged,
        config.ageCurve,
        {
          coachFactor: coachFactorFor(coach, aged, config.ageCurve),
          facilityFactor: facilityFactorFor(club?.facilities.training ?? 50),
          competed: !resting,
        },
        config.progression,
      );

      // Efeito da instalação de Recuperação: quem descansa recupera condição.
      if (resting && club) {
        const gap = 100 - progressed.attributes.condition;
        const recovered =
          gap * club.facilities.recovery * config.progression.restConditionRecoveryPerLevel;
        progressed = {
          ...progressed,
          attributes: {
            ...progressed.attributes,
            condition: clamp(progressed.attributes.condition + recovered, 0, 100),
          },
        };
      }

      if (decidesToRetire(progressed, config.ageCurve, config.retirement, rng)) {
        retiredAthleteIds.push(progressed.id);
        retiredAthletes.push(progressed);
      } else {
        survivors.push(progressed);
      }
    }

    const retiredSet = new Set(retiredAthleteIds);
    const contracts = world.contracts.filter(
      (contract) => !(contract.party === 'ATHLETE' && retiredSet.has(contract.personId)),
    );

    const { clubs, clubFinances } = this.updateFinances(world.clubs, retiredSet, contracts, config.economy);

    const newWorld: World = {
      ...world,
      currentDate: addDays(world.currentDate, DAYS_PER_YEAR),
      clubs,
      athletes: survivors,
      contracts,
    };

    return {
      world: newWorld,
      report: {
        year: world.currentDate.year,
        retiredAthleteIds,
        retiredAthletes,
        clubFinances,
      },
    };
  }

  private indexCoachesByClub(coaches: Coach[]): Map<string, Coach> {
    const map = new Map<string, Coach>();
    for (const coach of coaches) {
      if (coach.clubId && !map.has(coach.clubId)) {
        map.set(coach.clubId, coach);
      }
    }
    return map;
  }

  private updateFinances(
    clubs: Club[],
    retiredSet: Set<string>,
    contracts: Contract[],
    economy: EconomyConfig,
  ): { clubs: Club[]; clubFinances: ClubSeasonFinances[] } {
    const clubFinances: ClubSeasonFinances[] = [];
    const updatedClubs = clubs.map((club) => {
      const finances = computeSeasonFinances(club, contracts, economy);
      const balanceAfter = club.financialReserve + finances.net;
      clubFinances.push({
        clubId: club.id,
        sponsorship: finances.sponsorship,
        payroll: finances.payroll,
        maintenance: finances.maintenance,
        net: finances.net,
        balanceAfter,
      });
      return {
        ...club,
        financialReserve: balanceAfter,
        athleteIds: club.athleteIds.filter((id) => !retiredSet.has(id)),
      };
    });
    return { clubs: updatedClubs, clubFinances };
  }
}
