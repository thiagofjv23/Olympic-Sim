import type { Athlete } from '@/domain/athlete/Athlete';
import type {
  CampaignState,
  ClubLedger,
  FinancialCategory,
  FinancialTransaction,
  MarketWindow,
  TransferOffer,
} from '@/domain/campaign/CampaignState';
import type { Contract } from '@/domain/contract/Contract';
import { athleteSigningBonus } from '@/domain/market/ContractEconomics';
import {
  athleteExpectedSalary,
  evaluateAthleteOffer,
  type Offer,
} from '@/domain/market/OfferEvaluation';
import { evaluateSellerOffer } from '@/domain/market/TransferEvaluation';
import { perceivedMarketValue } from '@/domain/market/MarketValue';
import { IdFactory } from '@/shared/ids/IdFactory';
import { DEFAULT_ECONOMY, type EconomyConfig } from '@/config/economy/economy';
import { DEFAULT_MARKET, type MarketConfig } from '@/config/balance/market';
import { DEFAULT_NEGOTIATION, type NegotiationConfig } from '@/config/balance/negotiation';

const DEFAULT_CONTRACT_SEASONS = 3;
const NEED_PER_ATHLETE = 20;

export interface TransferPreview {
  athleteId: string;
  sellerClubId?: string;
  listed: boolean;
  perceivedValue: number;
  suggestedFee: number;
  expectedSalary: number;
  contractSeasonsRemaining: number;
  minSeasons: number;
  maxSeasons: number;
}

/**
 * Negocia compras definitivas de atletas. A taxa ao vendedor e o novo contrato do
 * atleta são decisões separadas; só uma dupla aceitação movimenta dinheiro/elenco.
 */
export class TransferNegotiationService {
  constructor(
    private readonly economy: EconomyConfig = DEFAULT_ECONOMY,
    private readonly market: MarketConfig = DEFAULT_MARKET,
    private readonly negotiation: NegotiationConfig = DEFAULT_NEGOTIATION,
  ) {}

  preview(state: CampaignState, athleteId: string, buyerClubId = state.playerClubId): TransferPreview {
    const athlete = this.requireAthlete(state, athleteId);
    if (athlete.clubId === buyerClubId) throw new Error('O atleta já pertence ao clube comprador.');
    const listing = state.transferListings.find((entry) => entry.athleteId === athleteId);
    const contract = this.athleteContract(state, athleteId);
    const expectedSalary = athleteExpectedSalary(
      athlete,
      this.athleteContext(state, athlete, buyerClubId),
      this.economy,
      this.negotiation,
    );
    const perceivedValue = perceivedMarketValue(athlete, this.market);
    const remainingContractFactor = 1 + Math.min(
      this.market.maxContractPremiumSeasons,
      Math.max(0, contract?.seasonsRemaining ?? 0),
    ) * this.market.contractSeasonPremium;
    // É uma referência observável, não o limiar exato do vendedor. Importância e
    // escassez continuam privadas e podem produzir contraproposta.
    const suggestedFee = !athlete.clubId
      ? 0
      : listing
        ? listing.askingFee
        : Math.round(perceivedValue * this.market.unlistedAcceptanceFactor * remainingContractFactor);
    return {
      athleteId,
      sellerClubId: athlete.clubId,
      listed: !!listing,
      perceivedValue,
      suggestedFee,
      expectedSalary,
      contractSeasonsRemaining: contract?.seasonsRemaining ?? 0,
      minSeasons: this.negotiation.minSeasons,
      maxSeasons: this.negotiation.maxSeasons,
    };
  }

  /** Envia uma proposta pelo clube do jogador para qualquer atleta que não seja seu. */
  submitPlayerOffer(
    state: CampaignState,
    athleteId: string,
    offeredFee: number,
    contractOffer?: Offer,
  ): CampaignState {
    return this.submitOffer(state, state.playerClubId, athleteId, offeredFee, contractOffer);
  }

  /** Entrada usada pela IA, sujeita às mesmas avaliações e custos do jogador. */
  submitOffer(
    state: CampaignState,
    buyerClubId: string,
    athleteId: string,
    offeredFee: number,
    contractOffer?: Offer,
  ): CampaignState {
    this.requireOpenWindow(state);
    const athlete = this.requireAthlete(state, athleteId);
    if (athlete.clubId === buyerClubId) throw new Error('O atleta já pertence ao clube comprador.');
    if (state.transferredAthleteIds.includes(athleteId)) {
      throw new Error('O atleta já foi transferido nesta temporada.');
    }
    if (!Number.isFinite(offeredFee) || offeredFee < 0) throw new Error('Taxa de transferência inválida.');
    const preview = this.preview(state, athleteId, buyerClubId);
    const salaryOffer = contractOffer ?? {
      salary: preview.expectedSalary,
      seasons: DEFAULT_CONTRACT_SEASONS,
    };
    this.validateContractOffer(salaryOffer);

    const ids = new IdFactory(state.idCounters);
    const marketWindow = state.marketWindow.activeWindow as MarketWindow;
    const offer: TransferOffer = {
      id: ids.next('transfer-offer'),
      athleteId,
      buyerClubId,
      sellerClubId: athlete.clubId,
      offeredFee: Math.round(offeredFee),
      contractSalary: Math.round(salaryOffer.salary),
      contractSeasons: salaryOffer.seasons,
      status: athlete.clubId === state.playerClubId && buyerClubId !== state.playerClubId
        ? 'PLAYER_REVIEW'
        : 'REJECTED',
      negotiationRound: 1,
      marketWindow,
      createdAt: state.world.currentDate,
    };
    const next: CampaignState = {
      ...state,
      idCounters: ids.snapshot(),
      transferOffers: [...state.transferOffers, offer],
    };
    if (offer.status === 'PLAYER_REVIEW') return next;
    return this.resolveSeller(next, offer.id);
  }

  /** Aceita a contraproposta do clube ou do atleta. */
  acceptCounter(state: CampaignState, offerId: string): CampaignState {
    const offer = this.requireOffer(state, offerId);
    if (offer.status === 'CLUB_COUNTERED' && offer.counterFee !== undefined) {
      const next = this.patchOffer(state, offerId, {
        offeredFee: offer.counterFee,
        counterFee: undefined,
        negotiationRound: offer.negotiationRound + 1,
      });
      return this.resolveSeller(next, offerId);
    }
    if (offer.status === 'CONTRACT_COUNTERED' && offer.counterSalary !== undefined) {
      const next = this.patchOffer(state, offerId, {
        contractSalary: offer.counterSalary,
        contractSeasons: offer.counterSeasons ?? offer.contractSeasons,
        counterSalary: undefined,
        counterSeasons: undefined,
        negotiationRound: offer.negotiationRound + 1,
      });
      return this.completeTransfer(next, offerId);
    }
    throw new Error('A oferta não possui contraproposta pendente.');
  }

  /** Clube do jogador decide uma proposta recebida da IA por atleta do seu elenco. */
  respondToIncomingOffer(
    state: CampaignState,
    offerId: string,
    response: 'ACCEPT' | 'REJECT' | 'COUNTER',
    counterFee?: number,
  ): CampaignState {
    const offer = this.requireOffer(state, offerId);
    if (offer.status !== 'PLAYER_REVIEW' || offer.sellerClubId !== state.playerClubId) {
      throw new Error('A proposta não aguarda decisão do clube do jogador.');
    }
    if (response === 'REJECT') return this.reject(state, offerId, 'Proposta recusada pelo clube vendedor.');
    if (response === 'COUNTER') {
      if (counterFee === undefined || counterFee <= offer.offeredFee) {
        throw new Error('A contraproposta deve superar a taxa oferecida.');
      }
      return this.patchOffer(state, offerId, {
        status: 'CLUB_COUNTERED',
        counterFee: Math.round(counterFee),
        negotiationRound: offer.negotiationRound + 1,
      });
    }
    return this.resolveAthleteContract(state, offerId);
  }

  withdrawOffer(state: CampaignState, offerId: string): CampaignState {
    const offer = this.requireOffer(state, offerId);
    if (offer.status === 'COMPLETED' || offer.status === 'REJECTED') {
      throw new Error('A negociação já foi encerrada.');
    }
    return this.patchOffer(state, offerId, {
      status: 'WITHDRAWN',
      resolvedAt: state.world.currentDate,
    });
  }

  private resolveSeller(state: CampaignState, offerId: string): CampaignState {
    const offer = this.requireOffer(state, offerId);
    const athlete = this.requireAthlete(state, offer.athleteId);
    if (!athlete.clubId) return this.resolveAthleteContract(state, offerId);
    const listing = state.transferListings.find((entry) => entry.athleteId === athlete.id);
    const evaluation = evaluateSellerOffer(
      athlete,
      offer.offeredFee,
      {
        listed: !!listing,
        askingFee: listing?.askingFee,
        contract: this.athleteContract(state, athlete.id),
        squadMatesInSport: state.world.athletes.filter(
          (candidate) => candidate.clubId === athlete.clubId && candidate.sportId === athlete.sportId,
        ),
      },
      this.market,
    );
    if (evaluation.outcome === 'REJECT') {
      return this.reject(state, offerId, 'Taxa muito abaixo da avaliação do clube vendedor.');
    }
    if (evaluation.outcome === 'COUNTER') {
      return this.patchOffer(state, offerId, {
        status: 'CLUB_COUNTERED',
        counterFee: evaluation.counterFee,
      });
    }
    return this.resolveAthleteContract(state, offerId);
  }

  private resolveAthleteContract(state: CampaignState, offerId: string): CampaignState {
    const offer = this.requireOffer(state, offerId);
    const athlete = this.requireAthlete(state, offer.athleteId);
    const response = evaluateAthleteOffer(
      athlete,
      { salary: offer.contractSalary, seasons: offer.contractSeasons },
      this.athleteContext(state, athlete, offer.buyerClubId),
      this.economy,
      this.negotiation,
    );
    if (response.outcome === 'REJECT') {
      return this.reject(state, offerId, 'O atleta recusou os termos do contrato.');
    }
    if (response.outcome === 'COUNTER') {
      return this.patchOffer(state, offerId, {
        status: 'CONTRACT_COUNTERED',
        counterSalary: response.counterSalary,
        counterSeasons: response.counterSeasons,
      });
    }
    return this.completeTransfer(state, offerId);
  }

  private completeTransfer(state: CampaignState, offerId: string): CampaignState {
    const offer = this.requireOffer(state, offerId);
    const athlete = this.requireAthlete(state, offer.athleteId);
    const fee = athlete.clubId ? offer.offeredFee : 0;
    const bonus = athleteSigningBonus(offer.contractSalary, this.economy);
    const buyer = state.world.clubs.find((club) => club.id === offer.buyerClubId);
    if (!buyer) throw new Error('Clube comprador inexistente.');
    if (buyer.financialReserve < fee + bonus) {
      return this.reject(state, offerId, 'Reserva financeira insuficiente para taxa e bônus.');
    }

    const ids = new IdFactory(state.idCounters);
    const formerClubId = athlete.clubId;
    const clubs = state.world.clubs.map((club) => {
      if (club.id === offer.buyerClubId) {
        return {
          ...club,
          financialReserve: club.financialReserve - fee - bonus,
          athleteIds: [...new Set([...club.athleteIds, athlete.id])],
        };
      }
      if (club.id === formerClubId) {
        return {
          ...club,
          financialReserve: club.financialReserve + fee,
          athleteIds: club.athleteIds.filter((id) => id !== athlete.id),
        };
      }
      return club;
    });
    const athletes = state.world.athletes.map((candidate) =>
      candidate.id === athlete.id ? { ...candidate, clubId: offer.buyerClubId } : candidate,
    );
    const contract: Contract = {
      id: ids.next('contract'),
      party: 'ATHLETE',
      personId: athlete.id,
      clubId: offer.buyerClubId,
      salary: offer.contractSalary,
      seasonsRemaining: offer.contractSeasons,
    };
    const contracts = [
      ...state.world.contracts.filter(
        (candidate) => !(candidate.party === 'ATHLETE' && candidate.personId === athlete.id),
      ),
      contract,
    ];
    let financialHistory = state.financialHistory;
    if (fee > 0) {
      financialHistory = appendTransaction(financialHistory, offer.buyerClubId, {
        seasonNumber: state.season.seasonNumber,
        category: 'TRANSFER',
        amount: -fee,
        date: state.world.currentDate,
        referenceId: offer.id,
        description: `Compra definitiva de ${athlete.name}`,
      });
      if (formerClubId) {
        financialHistory = appendTransaction(financialHistory, formerClubId, {
          seasonNumber: state.season.seasonNumber,
          category: 'TRANSFER',
          amount: fee,
          date: state.world.currentDate,
          referenceId: offer.id,
          description: `Venda definitiva de ${athlete.name}`,
        });
      }
    }
    financialHistory = appendTransaction(financialHistory, offer.buyerClubId, {
      seasonNumber: state.season.seasonNumber,
      category: 'SIGNING_BONUS',
      amount: -bonus,
      date: state.world.currentDate,
      referenceId: offer.id,
      description: `Bônus de assinatura de ${athlete.name}`,
    });

    const completedOffer = { ...offer, status: 'COMPLETED' as const, resolvedAt: state.world.currentDate };
    const transferRecordId = ids.next('transfer-record');
    const contractRecordId = ids.next('contract-record');
    return {
      ...state,
      idCounters: ids.snapshot(),
      world: { ...state.world, clubs, athletes, contracts },
      financialHistory,
      transferListings: state.transferListings.filter((entry) => entry.athleteId !== athlete.id),
      transferOffers: state.transferOffers.map((candidate) =>
        candidate.id === offer.id ? completedOffer : candidate,
      ),
      transferHistory: [
        ...state.transferHistory,
        {
          id: transferRecordId,
          offerId: offer.id,
          athleteId: athlete.id,
          fromClubId: formerClubId,
          toClubId: offer.buyerClubId,
          fee,
          salary: offer.contractSalary,
          contractSeasons: offer.contractSeasons,
          seasonNumber: state.season.seasonNumber,
          marketWindow: offer.marketWindow,
          completedAt: state.world.currentDate,
        },
      ],
      contractHistory: [
        ...state.contractHistory,
        {
          id: contractRecordId,
          personId: athlete.id,
          party: 'ATHLETE',
          clubId: offer.buyerClubId,
          action: 'SIGNED',
          salary: offer.contractSalary,
          seasons: offer.contractSeasons,
          seasonNumber: state.season.seasonNumber,
          date: state.world.currentDate,
        },
      ],
      transferredAthleteIds: [...new Set([...state.transferredAthleteIds, athlete.id])],
      athleteDirectives:
        formerClubId === state.playerClubId
          ? state.athleteDirectives.filter((directive) => directive.athleteId !== athlete.id)
          : state.athleteDirectives,
    };
  }

  private athleteContext(state: CampaignState, athlete: Athlete, buyerClubId: string) {
    const buyer = state.world.clubs.find((club) => club.id === buyerClubId);
    const current = athlete.clubId
      ? state.world.clubs.find((club) => club.id === athlete.clubId)
      : undefined;
    const inSport = state.world.athletes.filter(
      (candidate) => candidate.clubId === buyerClubId && candidate.sportId === athlete.sportId,
    ).length;
    return {
      hiringClubPrestige: buyer?.prestige ?? 50,
      currentClubPrestige: current?.prestige,
      needInSport: Math.max(0, 100 - inSport * NEED_PER_ATHLETE),
    };
  }

  private requireOpenWindow(state: CampaignState): void {
    if (state.marketWindow.activeWindow === 'CLOSED') {
      throw new Error('O mercado está fechado até a próxima temporada.');
    }
  }

  private requireAthlete(state: CampaignState, athleteId: string): Athlete {
    const athlete = state.world.athletes.find((candidate) => candidate.id === athleteId);
    if (!athlete) throw new Error('Atleta inexistente.');
    return athlete;
  }

  private athleteContract(state: CampaignState, athleteId: string): Contract | undefined {
    return state.world.contracts.find(
      (contract) => contract.party === 'ATHLETE' && contract.personId === athleteId,
    );
  }

  private requireOffer(state: CampaignState, offerId: string): TransferOffer {
    const offer = state.transferOffers.find((candidate) => candidate.id === offerId);
    if (!offer) throw new Error('Negociação inexistente.');
    return offer;
  }

  private patchOffer(
    state: CampaignState,
    offerId: string,
    patch: Partial<TransferOffer>,
  ): CampaignState {
    return {
      ...state,
      transferOffers: state.transferOffers.map((offer) =>
        offer.id === offerId ? { ...offer, ...patch } : offer,
      ),
    };
  }

  private reject(state: CampaignState, offerId: string, rejectionReason: string): CampaignState {
    return this.patchOffer(state, offerId, {
      status: 'REJECTED',
      rejectionReason,
      resolvedAt: state.world.currentDate,
    });
  }

  private validateContractOffer(offer: Offer): void {
    if (!Number.isFinite(offer.salary) || offer.salary < 0) throw new Error('Salário inválido.');
    if (!Number.isInteger(offer.seasons) || offer.seasons < 1) throw new Error('Duração contratual inválida.');
  }
}

function appendTransaction(
  history: ClubLedger[],
  clubId: string,
  transaction: FinancialTransaction,
): ClubLedger[] {
  const existing = history.find((ledger) => ledger.clubId === clubId);
  if (!existing) return [...history, { clubId, transactions: [transaction] }];
  return history.map((ledger) =>
    ledger.clubId === clubId
      ? { ...ledger, transactions: [...ledger.transactions, transaction] }
      : ledger,
  );
}

/** Categoria exportada apenas para manter o vínculo do módulo com o ledger canônico. */
export type TransferFinancialCategory = Extract<FinancialCategory, 'TRANSFER' | 'SIGNING_BONUS'>;
