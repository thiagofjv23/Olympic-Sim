import type { EconomyConfig } from '@/config/economy/economy';

/**
 * Regras puras de custo de contrato. **Fonte única** dos valores de multa de
 * rescisão, bônus de assinatura e taxa de transferência — tanto o efeito na reserva
 * quanto o que é exibido ao jogador derivam destas funções.
 */

/**
 * Multa de rescisão por demissão **durante** o contrato:
 *   multa = salário × temporadas restantes × percentual de rescisão.
 * Com zero temporada restante (contrato encerrado), a multa é zero.
 */
export function firingPenalty(
  salary: number,
  seasonsRemaining: number,
  rescissionPct: number,
): number {
  return Math.round(salary * Math.max(0, seasonsRemaining) * rescissionPct);
}

/** Bônus de assinatura de um treinador (contratação/renovação), múltiplo do salário. */
export function coachSigningBonus(salary: number, economy: EconomyConfig): number {
  return Math.round(salary * economy.coachHiringSalaryMultiple);
}

/** Bônus de assinatura de um atleta contratado do mercado, múltiplo do salário. */
export function athleteSigningBonus(salary: number, economy: EconomyConfig): number {
  return Math.round(salary * economy.athleteSigningBonusMultiple);
}

/** Taxa de transferência sugerida a partir do valor de mercado do atleta. */
export function suggestedTransferFee(marketValue: number, economy: EconomyConfig): number {
  return Math.round(marketValue * economy.transferFeeMarketFraction);
}
