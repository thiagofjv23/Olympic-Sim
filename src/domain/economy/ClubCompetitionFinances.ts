import type { CompetitionTemplate } from '@/domain/competition/CompetitionTemplate';
import type { EconomyConfig } from '@/config/economy/economy';

/**
 * Regras puras das finanças de competição de um clube. São a **fonte única** dos
 * valores de inscrição, viagem e premiação: tanto o efeito na reserva do clube
 * quanto as linhas exibidas no extrato derivam destas funções.
 */

/** Custo de inscrição de um número de atletas do clube em uma edição. */
export function entryFeeFor(entriesCount: number, template: CompetitionTemplate): number {
  return entriesCount * template.entryFee;
}

/** Custo de viagem de um número de inscrições do clube em uma edição. */
export function travelCostFor(entriesCount: number, economy: EconomyConfig): number {
  return entriesCount * economy.travelCostPerEntry;
}

/**
 * Premiação de um atleta por sua colocação, escalada pelo prestígio da competição.
 * Apenas o pódio (posições 1..3) premia; demais posições rendem zero.
 */
export function prizeMoneyFor(
  position: number,
  template: CompetitionTemplate,
  economy: EconomyConfig,
): number {
  const base = economy.prizeBaseByPosition[position];
  if (!base) return 0;
  return Math.round(base * (template.competitionPrestige / 100));
}
