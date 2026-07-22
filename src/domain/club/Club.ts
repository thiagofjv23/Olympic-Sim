/**
 * Clube esportivo (ver glossário: Clube → Club).
 *
 * O clube do jogador e os clubes da IA compartilham esta mesma entidade; a
 * diferença é apenas a relação com o Save.
 */
export interface Club {
  id: string;
  name: string;
  countryId: string;
  regionId?: string;
  /** Prestígio do clube (0–100). */
  prestige: number;
  /** Reserva financeira disponível. */
  financialReserve: number;
  /** Atletas atualmente vinculados ao clube. */
  athleteIds: string[];
}
