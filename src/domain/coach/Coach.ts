/**
 * Treinador (ver glossário: Treinador → Coach).
 *
 * O salário fica no contrato (StaffContract), não na entidade.
 */
export interface Coach {
  id: string;
  name: string;
  clubId?: string;
  /** Esporte de especialidade. */
  sportId: string;
  /** Qualidade técnica geral (0–100). */
  coachingQuality: number;
  /** Capacidade de desenvolver jovens (0–100). */
  youthDevelopment: number;
  /** Capacidade de desenvolver atletas de elite (0–100). */
  eliteDevelopment: number;
  /** Capacidade de motivar (0–100). */
  motivation: number;
  /** Reputação profissional (0–100). */
  reputation: number;
}
