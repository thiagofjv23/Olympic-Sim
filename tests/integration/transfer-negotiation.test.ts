import { describe, expect, it } from 'vitest';
import { AdvanceCampaignSeasonService } from '@/application/campaign/AdvanceCampaignSeasonService';
import { CampaignTransferMarketService } from '@/application/campaign/CampaignTransferMarketService';
import { ClubManagementService } from '@/application/campaign/ClubManagementService';
import { TransferNegotiationService } from '@/application/campaign/TransferNegotiationService';
import { createCampaign } from '@/application/campaign/createCampaign';
import { sellerMinimumFee } from '@/domain/market/TransferEvaluation';
import { DEFAULT_MARKET } from '@/config/balance/market';

describe('negociação de transferências', () => {
  const negotiations = new TransferNegotiationService();

  it('exige mais por atleta não anunciado e considera o contrato vigente', () => {
    const state = createCampaign(71);
    const athlete = state.world.athletes.find((candidate) => candidate.clubId !== state.playerClubId)!;
    const contract = state.world.contracts.find(
      (candidate) => candidate.party === 'ATHLETE' && candidate.personId === athlete.id,
    );
    const squad = state.world.athletes.filter(
      (candidate) => candidate.clubId === athlete.clubId && candidate.sportId === athlete.sportId,
    );
    const listed = sellerMinimumFee(
      athlete,
      { listed: true, contract, squadMatesInSport: squad },
      DEFAULT_MARKET,
    );
    const unlisted = sellerMinimumFee(
      athlete,
      { listed: false, contract, squadMatesInSport: squad },
      DEFAULT_MARKET,
    );
    const withoutContract = sellerMinimumFee(
      athlete,
      { listed: false, squadMatesInSport: squad },
      DEFAULT_MARKET,
    );
    expect(unlisted).toBeGreaterThan(listed);
    expect(unlisted).toBeGreaterThan(withoutContract);
  });

  it('permite contraproposta e conclui compra de atleta não anunciado atomicamente', () => {
    const state = createCampaign(72);
    const target = state.world.athletes.find((candidate) => candidate.clubId !== state.playerClubId)!;
    const preview = negotiations.preview(state, target.id);
    const contract = state.world.contracts.find(
      (candidate) => candidate.party === 'ATHLETE' && candidate.personId === target.id,
    );
    const minimumFee = sellerMinimumFee(
      target,
      {
        listed: false,
        contract,
        squadMatesInSport: state.world.athletes.filter(
          (candidate) => candidate.clubId === target.clubId && candidate.sportId === target.sportId,
        ),
      },
      DEFAULT_MARKET,
    );
    const buyerBefore = state.world.clubs.find((club) => club.id === state.playerClubId)!.financialReserve;
    const sellerBefore = state.world.clubs.find((club) => club.id === target.clubId)!.financialReserve;

    const countered = negotiations.submitPlayerOffer(
      state,
      target.id,
      Math.round(minimumFee * 0.9),
      { salary: preview.expectedSalary, seasons: 3 },
    );
    const offer = countered.transferOffers.at(-1)!;
    expect(offer.status).toBe('CLUB_COUNTERED');
    expect(offer.counterFee).toBe(minimumFee);

    const completed = negotiations.acceptCounter(countered, offer.id);
    const finalOffer = completed.transferOffers.find((candidate) => candidate.id === offer.id)!;
    expect(finalOffer.status).toBe('COMPLETED');
    expect(completed.world.athletes.find((candidate) => candidate.id === target.id)!.clubId)
      .toBe(state.playerClubId);
    expect(completed.transferredAthleteIds).toContain(target.id);
    expect(completed.transferHistory.at(-1)?.offerId).toBe(offer.id);
    expect(completed.world.clubs.find((club) => club.id === target.clubId)!.financialReserve)
      .toBe(sellerBefore + minimumFee);
    expect(completed.world.clubs.find((club) => club.id === state.playerClubId)!.financialReserve)
      .toBeLessThan(buyerBefore - minimumFee + 1);
    expect(completed.financialHistory.find((ledger) => ledger.clubId === target.clubId)?.transactions)
      .toContainEqual(expect.objectContaining({ category: 'TRANSFER', amount: minimumFee }));
  });

  it('recusa oferta muito baixa sem alterar atleta, contrato ou reservas', () => {
    const state = createCampaign(73);
    const target = state.world.athletes.find((candidate) => candidate.clubId !== state.playerClubId)!;
    const preview = negotiations.preview(state, target.id);
    const rejected = negotiations.submitPlayerOffer(
      state,
      target.id,
      Math.round(preview.suggestedFee * 0.4),
      { salary: preview.expectedSalary, seasons: 3 },
    );
    expect(rejected.transferOffers.at(-1)?.status).toBe('REJECTED');
    expect(rejected.world).toEqual(state.world);
    expect(rejected.financialHistory).toEqual(state.financialHistory);
  });

  it('entrega ao jogador a decisão sobre propostas da IA por seu elenco', () => {
    let state = createCampaign(74);
    const athlete = state.world.athletes.find((candidate) => candidate.clubId === state.playerClubId)!;
    const buyer = state.world.clubs.find((club) => club.id !== state.playerClubId)!;
    state = {
      ...state,
      world: {
        ...state.world,
        clubs: state.world.clubs.map((club) =>
          club.id === buyer.id ? { ...club, financialReserve: 10_000_000 } : club,
        ),
      },
    };
    const preview = negotiations.preview(state, athlete.id, buyer.id);
    const offered = negotiations.submitOffer(
      state,
      buyer.id,
      athlete.id,
      preview.suggestedFee,
      { salary: preview.expectedSalary, seasons: 3 },
    );
    const offer = offered.transferOffers.at(-1)!;
    expect(offer.status).toBe('PLAYER_REVIEW');
    expect(offered.world.athletes.find((candidate) => candidate.id === athlete.id)?.clubId)
      .toBe(state.playerClubId);

    const accepted = negotiations.respondToIncomingOffer(offered, offer.id, 'ACCEPT');
    expect(accepted.transferOffers.find((candidate) => candidate.id === offer.id)?.status).toBe('COMPLETED');
    expect(accepted.world.athletes.find((candidate) => candidate.id === athlete.id)?.clubId).toBe(buyer.id);
  });

  it('processa duas janelas e reabre a primeira na temporada seguinte', () => {
    const market = new CampaignTransferMarketService();
    const advance = new AdvanceCampaignSeasonService();
    const first = createCampaign(75);
    const second = market.runActiveWindow(first);
    expect(second.marketWindow.activeWindow).toBe('SECOND');
    expect(second.marketWindow.completedWindows).toEqual(['FIRST']);
    const closed = market.runActiveWindow(second);
    expect(closed.marketWindow.activeWindow).toBe('CLOSED');
    expect(closed.marketWindow.completedWindows).toEqual(['FIRST', 'SECOND']);
    const nextSeason = advance.execute(closed);
    expect(nextSeason.marketWindow).toEqual({
      seasonNumber: 1,
      activeWindow: 'FIRST',
      completedWindows: [],
    });
    expect(nextSeason.transferredAthleteIds).toEqual([]);
  });
});

describe('expiração explícita de contratos do jogador', () => {
  it('não renova automaticamente o treinador do jogador', () => {
    const advance = new AdvanceCampaignSeasonService();
    const state = createCampaign(76);
    const coach = state.world.coaches.find((candidate) => candidate.clubId === state.playerClubId)!;
    const expiring = {
      ...state,
      world: {
        ...state.world,
        contracts: state.world.contracts.map((contract) =>
          contract.party === 'STAFF' && contract.personId === coach.id
            ? { ...contract, seasonsRemaining: 1 }
            : contract,
        ),
      },
    };
    const next = advance.execute(expiring);
    expect(next.world.coaches.find((candidate) => candidate.id === coach.id)?.clubId).toBeUndefined();
    expect(next.world.contracts.some(
      (contract) => contract.party === 'STAFF' && contract.personId === coach.id,
    )).toBe(false);
    expect(next.contractHistory).toContainEqual(expect.objectContaining({
      personId: coach.id,
      party: 'STAFF',
      action: 'EXPIRED',
    }));
  });

  it('uma renovação explícita preserva o vínculo', () => {
    const management = new ClubManagementService();
    const advance = new AdvanceCampaignSeasonService();
    const state = createCampaign(77);
    const coach = state.world.coaches.find((candidate) => candidate.clubId === state.playerClubId)!;
    const renewed = management.renewCoach(state, coach.id);
    expect(renewed.contractHistory).toContainEqual(expect.objectContaining({
      personId: coach.id,
      action: 'RENEWED',
    }));
    const next = advance.execute(renewed);
    expect(next.world.coaches.find((candidate) => candidate.id === coach.id)?.clubId).toBe(state.playerClubId);
  });
});
