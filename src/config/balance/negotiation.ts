/**
 * Parâmetros de negociação de contratos (configuração). Controlam o **salário
 * mínimo aceitável** por um atleta ou treinador e as margens de contraproposta.
 *
 * A fórmula completa e os atributos ocultos nunca são exibidos ao jogador; a
 * interface mostra apenas o salário que seria aceito (`expectedSalary`).
 */
export interface NegotiationConfig {
  /** Prêmio salarial máximo pela ambição/reputação (fração; ex.: 0,4 = até +40%). */
  ambitionSalaryPremium: number;
  /** Sensibilidade ao prestígio relativo entre clube contratante e atual. */
  prestigeSalaryWeight: number;
  /** Desconto salarial máximo por boa oportunidade esportiva (necessidade no esporte). */
  opportunityDiscount: number;
  /** Prêmio salarial exigido por um contrato muito curto (1 temporada). */
  shortContractPremium: number;
  /** Margem abaixo do esperado dentro da qual a resposta é contraproposta (não recusa). */
  counterMarginPct: number;
  /** Duração mínima aceitável de contrato (temporadas). */
  minSeasons: number;
  /** Duração máxima aceitável de contrato (temporadas). */
  maxSeasons: number;
}

export const DEFAULT_NEGOTIATION: NegotiationConfig = {
  ambitionSalaryPremium: 0.4,
  prestigeSalaryWeight: 0.3,
  opportunityDiscount: 0.15,
  shortContractPremium: 0.1,
  counterMarginPct: 0.15,
  minSeasons: 1,
  maxSeasons: 5,
};
