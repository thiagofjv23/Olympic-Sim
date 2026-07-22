/**
 * Contrato de um atleta ou membro da comissão técnica com um clube (ver glossário:
 * Contrato → Contract; AthleteContract / StaffContract).
 */
export type ContractParty = 'ATHLETE' | 'STAFF';

export interface Contract {
  id: string;
  party: ContractParty;
  /** Id do atleta ou do treinador. */
  personId: string;
  clubId: string;
  /** Salário por temporada. */
  salary: number;
  /** Temporadas restantes até o fim do contrato. */
  seasonsRemaining: number;
}
