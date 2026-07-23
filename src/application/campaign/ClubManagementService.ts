import type {
  AthleteParticipation,
  CampaignState,
  ClubLedger,
  FacilityUpgrade,
  FinancialCategory,
  FinancialTransaction,
  TransferListing,
} from '@/domain/campaign/CampaignState';
import { upsertDirective } from '@/domain/campaign/athleteDirectives';
import type { Athlete } from '@/domain/athlete/Athlete';
import type { Club } from '@/domain/club/Club';
import type { Coach } from '@/domain/coach/Coach';
import type { Contract } from '@/domain/contract/Contract';
import { isAtMaxLevel, nextTargetLevel, upgradeCost } from '@/domain/club/facilityUpgrade';
import { perceivedMarketValue } from '@/domain/market/MarketValue';
import {
  athleteSigningBonus,
  coachSigningBonus,
  firingPenalty,
  suggestedTransferFee,
} from '@/domain/market/ContractEconomics';
import {
  athleteExpectedSalary,
  coachExpectedSalary,
  evaluateAthleteOffer,
  evaluateCoachOffer,
  type Offer,
  type OfferResponse,
} from '@/domain/market/OfferEvaluation';
import { IdFactory } from '@/shared/ids/IdFactory';
import { DEFAULT_ECONOMY, type EconomyConfig } from '@/config/economy/economy';
import { DEFAULT_FACILITIES, type FacilitiesConfig, type FacilityKind } from '@/config/balance/facilities';
import { DEFAULT_MARKET, type MarketConfig } from '@/config/balance/market';
import { DEFAULT_NEGOTIATION, type NegotiationConfig } from '@/config/balance/negotiation';
import { eventsOf } from '@/config/events/mvpEvents';

/** Duração padrão (temporadas) de um contrato oferecido sem negociação explícita. */
const DEFAULT_CONTRACT_SEASONS = 3;

/** Necessidade do clube por atleta a mais numa modalidade cai 20 por atleta já presente. */
const NEED_PER_ATHLETE = 20;

/** Prévia mostrada ao jogador: valores que seriam aceitos (nunca a fórmula/ocultos). */
export interface SigningPreview {
  /** Salário que o atleta/treinador aceitaria por temporada. */
  expectedSalary: number;
  /** Bônus de assinatura devido ao fechar (contratação/renovação). */
  signingBonus: number;
  /** Taxa de transferência ao clube vendedor (0 para agente livre). */
  transferFee: number;
  minSeasons: number;
  maxSeasons: number;
}

/**
 * Casos de uso de gestão e **mercado** do clube do jogador (ver visão, seções 11 e 17).
 * Cada ação valida a escolha, transforma o `CampaignState` de forma imutável e — quando
 * há custo — debita a reserva do clube **e** registra a transação no extrato, usando as
 * mesmas regras de economia da simulação (fonte única). As decisões de atletas e
 * treinadores usam `OfferEvaluation` (aceitar/recusar/contrapor) sem expor a fórmula.
 *
 * Erros de validação/recusa são lançados como `Error` para a interface tratar.
 */
export class ClubManagementService {
  constructor(
    private readonly economy: EconomyConfig = DEFAULT_ECONOMY,
    private readonly facilities: FacilitiesConfig = DEFAULT_FACILITIES,
    private readonly negotiation: NegotiationConfig = DEFAULT_NEGOTIATION,
    private readonly market: MarketConfig = DEFAULT_MARKET,
  ) {}

  // --- Atletas (diretrizes) ---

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

  assignCoach(state: CampaignState, athleteId: string, coachId: string | undefined): CampaignState {
    this.requirePlayerAthlete(state, athleteId);
    if (coachId !== undefined) this.requirePlayerCoach(state, coachId);
    return {
      ...state,
      athleteDirectives: upsertDirective(state.athleteDirectives, athleteId, { coachId }),
    };
  }

  assignCoachToSport(state: CampaignState, coachId: string, sportId: string): CampaignState {
    this.requirePlayerCoach(state, coachId);
    const targets = state.world.athletes.filter(
      (a) => a.clubId === state.playerClubId && a.sportId === sportId,
    );
    let directives = state.athleteDirectives;
    for (const athlete of targets) directives = upsertDirective(directives, athlete.id, { coachId });
    return { ...state, athleteDirectives: directives };
  }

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

  // --- Mercado de atletas ---

  /** Prévia da contratação de um atleta do mercado (agente livre ou anunciado). */
  previewAthleteSigning(state: CampaignState, athleteId: string): SigningPreview {
    const athlete = this.requireAthlete(state, athleteId);
    if (athlete.clubId === state.playerClubId) throw new Error('O atleta já é do clube.');
    const salary = athleteExpectedSalary(athlete, this.athleteContext(state, athlete), this.economy, this.negotiation);
    const listing = state.transferListings.find((l) => l.athleteId === athleteId);
    return {
      expectedSalary: salary,
      signingBonus: athleteSigningBonus(salary, this.economy),
      transferFee: listing ? listing.askingFee : 0,
      minSeasons: this.negotiation.minSeasons,
      maxSeasons: this.negotiation.maxSeasons,
    };
  }

  /** Contrata um agente livre (sem taxa de transferência), negociando a proposta. */
  signFreeAgent(state: CampaignState, athleteId: string, offer?: Offer): CampaignState {
    const athlete = this.requireAthlete(state, athleteId);
    if (athlete.clubId) throw new Error('O atleta não é agente livre.');

    const finalOffer = this.offerOrDefault(offer, athleteExpectedSalary(athlete, this.athleteContext(state, athlete), this.economy, this.negotiation));
    this.requireAccept(evaluateAthleteOffer(athlete, finalOffer, this.athleteContext(state, athlete), this.economy, this.negotiation), athlete.name);

    const bonus = athleteSigningBonus(finalOffer.salary, this.economy);
    this.requireReserve(state, bonus);
    const next = this.attachAthlete(state, athleteId, state.playerClubId, finalOffer);
    return this.chargeClub(next, 'SIGNING_BONUS', bonus);
  }

  /** Prévia da renovação de contrato de um atleta do clube. */
  previewAthleteRenewal(state: CampaignState, athleteId: string): SigningPreview {
    const athlete = this.requirePlayerAthlete(state, athleteId);
    const salary = athleteExpectedSalary(
      athlete,
      this.athleteContext(state, athlete),
      this.economy,
      this.negotiation,
    );
    return {
      expectedSalary: salary,
      signingBonus: athleteSigningBonus(salary, this.economy),
      transferFee: 0,
      minSeasons: this.negotiation.minSeasons,
      maxSeasons: this.negotiation.maxSeasons,
    };
  }

  /** Renova um atleta; sem decisão explícita, o vínculo pode expirar no fim da temporada. */
  renewAthlete(state: CampaignState, athleteId: string, offer?: Offer): CampaignState {
    const athlete = this.requirePlayerAthlete(state, athleteId);
    const finalOffer = this.offerOrDefault(
      offer,
      athleteExpectedSalary(athlete, this.athleteContext(state, athlete), this.economy, this.negotiation),
    );
    this.requireAccept(
      evaluateAthleteOffer(athlete, finalOffer, this.athleteContext(state, athlete), this.economy, this.negotiation),
      athlete.name,
    );
    let found = false;
    const contracts = state.world.contracts.map((contract) => {
      if (contract.party === 'ATHLETE' && contract.personId === athleteId) {
        found = true;
        return { ...contract, salary: finalOffer.salary, seasonsRemaining: finalOffer.seasons };
      }
      return contract;
    });
    if (!found) throw new Error('Contrato do atleta não encontrado.');
    const bonus = athleteSigningBonus(finalOffer.salary, this.economy);
    this.requireReserve(state, bonus);
    const ids = new IdFactory(state.idCounters);
    const contractRecordId = ids.next('contract-record');
    const withContract: CampaignState = {
      ...state,
      idCounters: ids.snapshot(),
      world: { ...state.world, contracts },
      contractHistory: [
        ...state.contractHistory,
        {
          id: contractRecordId,
          personId: athleteId,
          party: 'ATHLETE',
          clubId: state.playerClubId,
          action: 'RENEWED',
          salary: finalOffer.salary,
          seasons: finalOffer.seasons,
          seasonNumber: state.season.seasonNumber,
          date: state.world.currentDate,
        },
      ],
    };
    return this.chargeClub(withContract, 'SIGNING_BONUS', bonus);
  }

  /** Anuncia um atleta do clube para transferência (taxa sugerida pelo valor de mercado). */
  listAthleteForTransfer(state: CampaignState, athleteId: string, askingFee?: number): CampaignState {
    const athlete = this.requirePlayerAthlete(state, athleteId);
    const fee = askingFee ?? suggestedTransferFee(perceivedMarketValue(athlete, this.market), this.economy);
    if (fee < 0) throw new Error('A taxa de transferência não pode ser negativa.');
    const listing: TransferListing = { athleteId, clubId: state.playerClubId, askingFee: Math.round(fee) };
    const transferListings = [
      ...state.transferListings.filter((l) => l.athleteId !== athleteId),
      listing,
    ];
    return { ...state, transferListings };
  }

  /** Retira o anúncio de transferência de um atleta do clube. */
  unlistAthlete(state: CampaignState, athleteId: string): CampaignState {
    this.requirePlayerAthlete(state, athleteId);
    return {
      ...state,
      transferListings: state.transferListings.filter((l) => l.athleteId !== athleteId),
    };
  }

  /** Libera um atleta do clube: encerra o contrato e o devolve ao mercado (sem taxa). */
  releaseAthlete(state: CampaignState, athleteId: string): CampaignState {
    this.requirePlayerAthlete(state, athleteId);
    return this.detachAthlete(state, athleteId);
  }

  /** Compra um atleta anunciado por outro clube: paga a taxa e negocia com o atleta. */
  buyListedAthlete(state: CampaignState, athleteId: string, offer?: Offer): CampaignState {
    const listing = state.transferListings.find((l) => l.athleteId === athleteId);
    if (!listing) throw new Error('Atleta não está anunciado para transferência.');
    if (listing.clubId === state.playerClubId) throw new Error('O atleta já é do clube.');
    const athlete = this.requireAthlete(state, athleteId);

    const finalOffer = this.offerOrDefault(offer, athleteExpectedSalary(athlete, this.athleteContext(state, athlete), this.economy, this.negotiation));
    this.requireAccept(evaluateAthleteOffer(athlete, finalOffer, this.athleteContext(state, athlete), this.economy, this.negotiation), athlete.name);

    const bonus = athleteSigningBonus(finalOffer.salary, this.economy);
    this.requireReserve(state, listing.askingFee + bonus);

    // Taxa de transferência: sai do clube do jogador, entra no clube vendedor.
    let next = this.chargeClub(state, 'TRANSFER', listing.askingFee);
    next = this.adjustClubReserve(next, listing.clubId, listing.askingFee);
    // Move o atleta (remove do vendedor, adiciona ao clube do jogador, novo contrato).
    next = this.attachAthlete(next, athleteId, state.playerClubId, finalOffer);
    next = { ...next, transferListings: next.transferListings.filter((l) => l.athleteId !== athleteId) };
    return this.chargeClub(next, 'SIGNING_BONUS', bonus);
  }

  // --- Treinadores (contratos) ---

  /** Prévia da contratação de um treinador do mercado (valores que seriam aceitos). */
  previewCoachHire(state: CampaignState, coachId: string): SigningPreview {
    const coach = this.requireCoach(state, coachId);
    if (coach.clubId) throw new Error('O treinador já está empregado.');
    const salary = coachExpectedSalary(coach, this.coachContext(state, coach), this.economy, this.negotiation);
    return {
      expectedSalary: salary,
      signingBonus: coachSigningBonus(salary, this.economy),
      transferFee: 0,
      minSeasons: this.negotiation.minSeasons,
      maxSeasons: this.negotiation.maxSeasons,
    };
  }

  /** Prévia para abordar um treinador empregado, incluindo a compensação contratual. */
  previewCoachApproach(state: CampaignState, coachId: string): SigningPreview {
    const coach = this.requireCoach(state, coachId);
    if (coach.clubId === state.playerClubId) throw new Error('O treinador já pertence ao clube.');
    const salary = coachExpectedSalary(coach, this.coachContext(state, coach), this.economy, this.negotiation);
    const contract = state.world.contracts.find(
      (candidate) => candidate.party === 'STAFF' && candidate.personId === coachId,
    );
    const transferFee = contract
      ? firingPenalty(contract.salary, contract.seasonsRemaining, this.economy.firingRescissionPct)
      : 0;
    return {
      expectedSalary: salary,
      signingBonus: coachSigningBonus(salary, this.economy),
      transferFee,
      minSeasons: this.negotiation.minSeasons,
      maxSeasons: this.negotiation.maxSeasons,
    };
  }

  /** Contrata um treinador empregado, pagando compensação ao clube atual. */
  approachCoach(state: CampaignState, coachId: string, offer?: Offer): CampaignState {
    const coach = this.requireCoach(state, coachId);
    if (!coach.clubId) return this.hireCoach(state, coachId, offer);
    if (coach.clubId === state.playerClubId) throw new Error('O treinador já pertence ao clube.');
    const sellerClubId = coach.clubId;
    const preview = this.previewCoachApproach(state, coachId);
    const finalOffer = this.offerOrDefault(offer, preview.expectedSalary);
    this.requireAccept(
      evaluateCoachOffer(coach, finalOffer, this.coachContext(state, coach), this.economy, this.negotiation),
      coach.name,
    );
    const total = preview.transferFee + coachSigningBonus(finalOffer.salary, this.economy);
    this.requireReserve(state, total);
    const ids = new IdFactory(state.idCounters);
    const contracts: Contract[] = [
      ...state.world.contracts.filter(
        (candidate) => !(candidate.party === 'STAFF' && candidate.personId === coachId),
      ),
      {
        id: ids.next('contract'),
        party: 'STAFF',
        personId: coachId,
        clubId: state.playerClubId,
        salary: finalOffer.salary,
        seasonsRemaining: finalOffer.seasons,
      },
    ];
    const contractRecordId = ids.next('contract-record');
    let next: CampaignState = {
      ...state,
      idCounters: ids.snapshot(),
      world: {
        ...state.world,
        coaches: state.world.coaches.map((candidate) =>
          candidate.id === coachId ? { ...candidate, clubId: state.playerClubId } : candidate,
        ),
        contracts,
      },
      contractHistory: [
        ...state.contractHistory,
        {
          id: contractRecordId,
          personId: coachId,
          party: 'STAFF',
          clubId: state.playerClubId,
          action: 'SIGNED',
          salary: finalOffer.salary,
          seasons: finalOffer.seasons,
          seasonNumber: state.season.seasonNumber,
          date: state.world.currentDate,
        },
      ],
    };
    if (preview.transferFee > 0) {
      next = this.chargeClub(next, 'COACH_FEE', preview.transferFee);
      next = this.creditClub(next, sellerClubId, 'COACH_FEE', preview.transferFee, `Compensação por ${coach.name}`);
    }
    return this.chargeClub(next, 'SIGNING_BONUS', coachSigningBonus(finalOffer.salary, this.economy));
  }

  /** Contrata um treinador agente livre com bônus de assinatura, negociando a proposta. */
  hireCoach(state: CampaignState, coachId: string, offer?: Offer): CampaignState {
    const coach = this.requireCoach(state, coachId);
    if (coach.clubId) throw new Error('O treinador já está empregado.');

    const finalOffer = this.offerOrDefault(offer, coachExpectedSalary(coach, this.coachContext(state, coach), this.economy, this.negotiation));
    this.requireAccept(evaluateCoachOffer(coach, finalOffer, this.coachContext(state, coach), this.economy, this.negotiation), coach.name);

    const bonus = coachSigningBonus(finalOffer.salary, this.economy);
    this.requireReserve(state, bonus);

    const ids = new IdFactory(state.idCounters);
    const contract: Contract = {
      id: ids.next('contract'),
      party: 'STAFF',
      personId: coach.id,
      clubId: state.playerClubId,
      salary: finalOffer.salary,
      seasonsRemaining: finalOffer.seasons,
    };
    const contractRecordId = ids.next('contract-record');
    const coaches = state.world.coaches.map((c) =>
      c.id === coachId ? { ...c, clubId: state.playerClubId } : c,
    );
    const withCoach: CampaignState = {
      ...state,
      idCounters: ids.snapshot(),
      world: { ...state.world, coaches, contracts: [...state.world.contracts, contract] },
      contractHistory: [
        ...state.contractHistory,
        {
          id: contractRecordId,
          personId: coach.id,
          party: 'STAFF',
          clubId: state.playerClubId,
          action: 'SIGNED',
          salary: finalOffer.salary,
          seasons: finalOffer.seasons,
          seasonNumber: state.season.seasonNumber,
          date: state.world.currentDate,
        },
      ],
    };
    return this.chargeClub(withCoach, 'SIGNING_BONUS', bonus);
  }

  /** Prévia da renovação de um treinador do clube (salário/bônus que seriam aceitos). */
  previewCoachRenewal(state: CampaignState, coachId: string): SigningPreview {
    const coach = this.requirePlayerCoach(state, coachId);
    const salary = coachExpectedSalary(coach, this.coachContext(state, coach), this.economy, this.negotiation);
    return {
      expectedSalary: salary,
      signingBonus: coachSigningBonus(salary, this.economy),
      transferFee: 0,
      minSeasons: this.negotiation.minSeasons,
      maxSeasons: this.negotiation.maxSeasons,
    };
  }

  /**
   * Renova o contrato de um treinador do clube negociando salário e duração. Não há
   * taxa arbitrária de renovação: o custo real é o novo contrato (salário) e o
   * eventual bônus de assinatura.
   */
  renewCoach(state: CampaignState, coachId: string, offer?: Offer): CampaignState {
    const coach = this.requirePlayerCoach(state, coachId);
    const finalOffer = this.offerOrDefault(offer, coachExpectedSalary(coach, this.coachContext(state, coach), this.economy, this.negotiation));
    this.requireAccept(evaluateCoachOffer(coach, finalOffer, this.coachContext(state, coach), this.economy, this.negotiation), coach.name);

    let found = false;
    const contracts = state.world.contracts.map((c) => {
      if (c.party === 'STAFF' && c.personId === coachId) {
        found = true;
        return { ...c, salary: finalOffer.salary, seasonsRemaining: finalOffer.seasons };
      }
      return c;
    });
    if (!found) throw new Error('Contrato do treinador não encontrado.');

    const bonus = coachSigningBonus(finalOffer.salary, this.economy);
    this.requireReserve(state, bonus);
    const ids = new IdFactory(state.idCounters);
    const contractRecordId = ids.next('contract-record');
    const withContract: CampaignState = {
      ...state,
      idCounters: ids.snapshot(),
      world: { ...state.world, contracts },
      contractHistory: [
        ...state.contractHistory,
        {
          id: contractRecordId,
          personId: coachId,
          party: 'STAFF',
          clubId: state.playerClubId,
          action: 'RENEWED',
          salary: finalOffer.salary,
          seasons: finalOffer.seasons,
          seasonNumber: state.season.seasonNumber,
          date: state.world.currentDate,
        },
      ],
    };
    return this.chargeClub(withContract, 'SIGNING_BONUS', bonus);
  }

  /**
   * Demite um treinador do clube. Durante o contrato, gera multa de rescisão
   * (salário × temporadas restantes × percentual); após o término (0 temporada
   * restante), não há multa.
   */
  fireCoach(state: CampaignState, coachId: string): CampaignState {
    this.requirePlayerCoach(state, coachId);
    const contract = state.world.contracts.find((c) => c.party === 'STAFF' && c.personId === coachId);
    const penalty = contract
      ? firingPenalty(contract.salary, contract.seasonsRemaining, this.economy.firingRescissionPct)
      : 0;
    if (penalty > 0) this.requireReserve(state, penalty);

    const coaches = state.world.coaches.map((c) =>
      c.id === coachId ? { ...c, clubId: undefined } : c,
    );
    const contracts = state.world.contracts.filter(
      (c) => !(c.party === 'STAFF' && c.personId === coachId),
    );
    const athleteDirectives = state.athleteDirectives.map((d) =>
      d.coachId === coachId ? stripCoach(d) : d,
    );
    const ids = new IdFactory(state.idCounters);
    const contractRecordId = ids.next('contract-record');
    const released: CampaignState = {
      ...state,
      idCounters: ids.snapshot(),
      athleteDirectives,
      world: { ...state.world, coaches, contracts },
      contractHistory: [
        ...state.contractHistory,
        {
          id: contractRecordId,
          personId: coachId,
          party: 'STAFF',
          clubId: state.playerClubId,
          action: 'RELEASED',
          seasonNumber: state.season.seasonNumber,
          date: state.world.currentDate,
        },
      ],
    };
    return penalty > 0 ? this.chargeClub(released, 'RELEASE_PENALTY', penalty) : released;
  }

  // --- Instalações ---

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

  // --- Contextos de negociação ---

  private athleteContext(state: CampaignState, athlete: Athlete) {
    const club = state.world.clubs.find((c) => c.id === state.playerClubId);
    const current =
      athlete.clubId ? state.world.clubs.find((c) => c.id === athlete.clubId) : undefined;
    const inSport = state.world.athletes.filter(
      (a) => a.clubId === state.playerClubId && a.sportId === athlete.sportId,
    ).length;
    return {
      hiringClubPrestige: club?.prestige ?? 50,
      currentClubPrestige: current?.prestige,
      needInSport: Math.max(0, 100 - inSport * NEED_PER_ATHLETE),
    };
  }

  private coachContext(state: CampaignState, coach: Coach) {
    const club = state.world.clubs.find((c) => c.id === state.playerClubId);
    const current = coach.clubId ? state.world.clubs.find((c) => c.id === coach.clubId) : undefined;
    return { hiringClubPrestige: club?.prestige ?? 50, currentClubPrestige: current?.prestige };
  }

  private offerOrDefault(offer: Offer | undefined, expectedSalary: number): Offer {
    return offer ?? { salary: expectedSalary, seasons: DEFAULT_CONTRACT_SEASONS };
  }

  private requireAccept(response: OfferResponse, subject: string): void {
    if (response.outcome === 'ACCEPT') return;
    if (response.outcome === 'COUNTER') {
      throw new Error(
        `${subject} faria contraproposta: ${response.counterSalary}/temp por ${response.counterSeasons ?? '—'} temporada(s).`,
      );
    }
    throw new Error(`${subject} recusou a proposta (aceitaria a partir de ~${response.expectedSalary}/temp).`);
  }

  // --- Movimentação de atletas (consistência de clubes e contratos) ---

  /** Vincula um atleta ao clube: define clube, elenco e (re)cria o contrato. */
  private attachAthlete(state: CampaignState, athleteId: string, clubId: string, offer: Offer): CampaignState {
    const ids = new IdFactory(state.idCounters);
    const athletes = state.world.athletes.map((a) =>
      a.id === athleteId ? { ...a, clubId } : a,
    );
    const clubs = state.world.clubs.map((c) => {
      if (c.id === clubId) return { ...c, athleteIds: [...new Set([...c.athleteIds, athleteId])] };
      return { ...c, athleteIds: c.athleteIds.filter((id) => id !== athleteId) };
    });
    const contracts: Contract[] = [
      ...state.world.contracts.filter((c) => !(c.party === 'ATHLETE' && c.personId === athleteId)),
      {
        id: ids.next('contract'),
        party: 'ATHLETE',
        personId: athleteId,
        clubId,
        salary: offer.salary,
        seasonsRemaining: offer.seasons,
      },
    ];
    return { ...state, idCounters: ids.snapshot(), world: { ...state.world, athletes, clubs, contracts } };
  }

  /** Desvincula um atleta: agente livre, sem contrato, fora do elenco e das diretrizes. */
  private detachAthlete(state: CampaignState, athleteId: string): CampaignState {
    const athletes = state.world.athletes.map((a) =>
      a.id === athleteId ? { ...a, clubId: undefined } : a,
    );
    const clubs = state.world.clubs.map((c) => ({
      ...c,
      athleteIds: c.athleteIds.filter((id) => id !== athleteId),
    }));
    const contracts = state.world.contracts.filter(
      (c) => !(c.party === 'ATHLETE' && c.personId === athleteId),
    );
    return {
      ...state,
      world: { ...state.world, athletes, clubs, contracts },
      athleteDirectives: state.athleteDirectives.filter((d) => d.athleteId !== athleteId),
      transferListings: state.transferListings.filter((l) => l.athleteId !== athleteId),
    };
  }

  // --- Auxiliares de validação/economia ---

  private playerClub(state: CampaignState): Club {
    const club = state.world.clubs.find((c) => c.id === state.playerClubId);
    if (!club) throw new Error('Clube do jogador inexistente.');
    return club;
  }

  private requireAthlete(state: CampaignState, athleteId: string): Athlete {
    const athlete = state.world.athletes.find((a) => a.id === athleteId);
    if (!athlete) throw new Error('Atleta inexistente.');
    return athlete;
  }

  private requirePlayerAthlete(state: CampaignState, athleteId: string): Athlete {
    const athlete = this.requireAthlete(state, athleteId);
    if (athlete.clubId !== state.playerClubId) throw new Error('Atleta não pertence ao clube do jogador.');
    return athlete;
  }

  private requireCoach(state: CampaignState, coachId: string): Coach {
    const coach = state.world.coaches.find((c) => c.id === coachId);
    if (!coach) throw new Error('Treinador inexistente.');
    return coach;
  }

  private requirePlayerCoach(state: CampaignState, coachId: string): Coach {
    const coach = this.requireCoach(state, coachId);
    if (coach.clubId !== state.playerClubId) throw new Error('Treinador não pertence ao clube do jogador.');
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
      amount: -amount,
      date: state.world.currentDate,
    };
    return {
      ...state,
      world: { ...state.world, clubs },
      financialHistory: appendTransaction(state.financialHistory, state.playerClubId, transaction),
    };
  }

  /** Ajusta a reserva de um clube qualquer (ex.: crédito da taxa ao clube vendedor). */
  private adjustClubReserve(state: CampaignState, clubId: string, delta: number): CampaignState {
    const clubs = state.world.clubs.map((c) =>
      c.id === clubId ? { ...c, financialReserve: c.financialReserve + delta } : c,
    );
    return { ...state, world: { ...state.world, clubs } };
  }

  /** Credita um clube e registra a origem no extrato desse mesmo clube. */
  private creditClub(
    state: CampaignState,
    clubId: string,
    category: FinancialCategory,
    amount: number,
    description: string,
  ): CampaignState {
    const next = this.adjustClubReserve(state, clubId, amount);
    return {
      ...next,
      financialHistory: appendTransaction(next.financialHistory, clubId, {
        seasonNumber: state.season.seasonNumber,
        category,
        amount,
        date: state.world.currentDate,
        description,
      }),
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
