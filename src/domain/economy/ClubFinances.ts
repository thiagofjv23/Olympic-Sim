import type { Club } from '@/domain/club/Club';
import type { Contract } from '@/domain/contract/Contract';
import type { EconomyConfig } from '@/config/economy/economy';

/** Receita de patrocínio de uma temporada, crescente com o prestígio. */
export function seasonSponsorship(club: Club, config: EconomyConfig): number {
  return config.baseClubSponsor + club.prestige * config.sponsorPerPrestige;
}

/** Custo de manutenção das instalações em uma temporada. */
export function seasonMaintenance(club: Club, config: EconomyConfig): number {
  const totalLevels =
    club.facilities.training + club.facilities.recovery + club.facilities.recruitment;
  return totalLevels * config.maintenancePerFacilityLevel;
}

/** Folha salarial de um clube: soma dos salários dos contratos do clube. */
export function seasonPayroll(clubId: string, contracts: Contract[]): number {
  return contracts
    .filter((contract) => contract.clubId === clubId)
    .reduce((sum, contract) => sum + contract.salary, 0);
}

/** Resultado financeiro de uma temporada para um clube. */
export interface SeasonFinances {
  sponsorship: number;
  payroll: number;
  maintenance: number;
  /** Saldo do período (receitas − despesas). */
  net: number;
}

export function computeSeasonFinances(
  club: Club,
  contracts: Contract[],
  config: EconomyConfig,
): SeasonFinances {
  const sponsorship = seasonSponsorship(club, config);
  const payroll = seasonPayroll(club.id, contracts);
  const maintenance = seasonMaintenance(club, config);
  return { sponsorship, payroll, maintenance, net: sponsorship - payroll - maintenance };
}
