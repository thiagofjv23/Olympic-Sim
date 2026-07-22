/**
 * Instalações do clube (ver glossário: Instalação → Facility; facilityLevel).
 *
 * No MVP reduzidas a três, cada uma em escala 0–100.
 */
export interface ClubFacilities {
  /** Centro de treinamento: acelera a progressão. */
  training: number;
  /** Centro de recuperação: reduz fadiga e lesões. */
  recovery: number;
  /** Centro de recrutamento: melhora a captação de talentos. */
  recruitment: number;
}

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
  facilities: ClubFacilities;
  /** Atletas atualmente vinculados ao clube. */
  athleteIds: string[];
}
