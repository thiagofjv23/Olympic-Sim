import type { Athlete } from '@/domain/athlete/Athlete';
import type { TransferListing } from '@/domain/campaign/CampaignState';
import type { Coach } from '@/domain/coach/Coach';
import type { Contract } from '@/domain/contract/Contract';
import type { World } from '@/domain/world/World';
import { evaluateInterest } from '@/domain/market/ClubAI';
import { athleteSigningBonus, coachSigningBonus, suggestedTransferFee } from '@/domain/market/ContractEconomics';
import { averageAbility, perceivedMarketValue } from '@/domain/market/MarketValue';
import type { ClubAIConfig, MarketConfig } from '@/config/balance/market';
import type { EconomyConfig } from '@/config/economy/economy';
import type { IdFactory } from '@/shared/ids/IdFactory';

/** Duração de um contrato criado pela IA (temporadas). */
const AI_CONTRACT_SEASONS = 3;

export interface TransferMarketConfig {
  market: MarketConfig;
  ai: ClubAIConfig;
  economy: EconomyConfig;
}

export interface Signing {
  athleteId: string;
  clubId: string;
  salary: number;
  signingBonus: number;
}

export interface CoachHire {
  coachId: string;
  clubId: string;
  salary: number;
  signingBonus: number;
}

/**
 * Mercado de transferências: os clubes da IA contratam agentes livres (atletas sem
 * clube) segundo o interesse avaliado, dentro do orçamento.
 *
 * Produz um novo Mundo (sem mutar o original) e a lista de contratações.
 */
export class TransferMarketService {
  runFreeAgentRound(
    world: World,
    config: TransferMarketConfig,
    ids: IdFactory,
    playerClubId?: string,
  ): { world: World; signings: Signing[] } {
    const athletes = world.athletes.map((a) => ({ ...a }));
    const clubs = world.clubs.map((club) => ({ ...club, athleteIds: [...club.athleteIds] }));
    const contracts: Contract[] = [...world.contracts];

    const sportCountByClub = this.countBySport(athletes);
    const countryPrestige = new Map(world.countries.map((c) => [c.id, c.prestige]));

    const freeAgents = athletes
      .filter((a) => !a.clubId)
      .sort((a, b) => perceivedMarketValue(b, config.market) - perceivedMarketValue(a, config.market));

    const signings: Signing[] = [];
    for (const athlete of freeAgents) {
      const salary = Math.round(averageAbility(athlete) * config.economy.athleteSalaryPerAbility);
      const bonus = athleteSigningBonus(salary, config.economy);

      let bestClub: (typeof clubs)[number] | undefined;
      let bestInterest = 0;
      for (const club of clubs) {
        if (club.id === playerClubId) continue;
        if (club.financialReserve < salary + bonus) continue;
        const inSport = sportCountByClub.get(`${club.id}:${athlete.sportId}`) ?? 0;
        const interest = evaluateInterest(
          athlete,
          {
            needInSport: Math.max(0, 100 - inSport * 20),
            cost: salary,
            clubReserve: club.financialReserve,
            nationalPrestige: countryPrestige.get(athlete.countryId) ?? 50,
          },
          config.ai,
        );
        if (interest > bestInterest) {
          bestInterest = interest;
          bestClub = club;
        }
      }

      if (!bestClub) continue;
      athlete.clubId = bestClub.id;
      bestClub.financialReserve -= bonus;
      bestClub.athleteIds.push(athlete.id);
      sportCountByClub.set(
        `${bestClub.id}:${athlete.sportId}`,
        (sportCountByClub.get(`${bestClub.id}:${athlete.sportId}`) ?? 0) + 1,
      );
      contracts.push({
        id: ids.next('contract'),
        party: 'ATHLETE',
        personId: athlete.id,
        clubId: bestClub.id,
        salary,
        seasonsRemaining: 3,
      });
      signings.push({ athleteId: athlete.id, clubId: bestClub.id, salary, signingBonus: bonus });
    }

    return { world: { ...world, athletes, clubs, contracts }, signings };
  }

  /**
   * Libera o excedente de atletas por modalidade dos clubes da IA (mantém os melhores,
   * dispensa os mais fracos acima do limite) — ajuda a equilibrar elenco e finanças.
   * O clube do jogador nunca é afetado. Produz um novo Mundo e os liberados.
   */
  releaseSurplusAthletes(
    world: World,
    config: TransferMarketConfig,
    playerClubId: string,
  ): { world: World; released: string[] } {
    const bySportClub = new Map<string, Athlete[]>();
    for (const athlete of world.athletes) {
      if (!athlete.clubId || athlete.clubId === playerClubId) continue;
      const key = `${athlete.clubId}:${athlete.sportId}`;
      (bySportClub.get(key) ?? bySportClub.set(key, []).get(key)!).push(athlete);
    }

    const released = new Set<string>();
    for (const group of bySportClub.values()) {
      if (group.length <= config.ai.maxAthletesPerSport) continue;
      // Mantém os melhores por aptidão; dispensa o excedente.
      const ordered = [...group].sort((a, b) => averageAbility(b) - averageAbility(a));
      for (const athlete of ordered.slice(config.ai.maxAthletesPerSport)) released.add(athlete.id);
    }
    if (released.size === 0) return { world, released: [] };

    const athletes = world.athletes.map((a) => (released.has(a.id) ? { ...a, clubId: undefined } : a));
    const clubs = world.clubs.map((club) => ({
      ...club,
      athleteIds: club.athleteIds.filter((id) => !released.has(id)),
    }));
    const contracts = world.contracts.filter(
      (c) => !(c.party === 'ATHLETE' && released.has(c.personId)),
    );
    return { world: { ...world, athletes, clubs, contracts }, released: [...released] };
  }

  /**
   * Preenche vagas de treinador: clubes sem treinador contratam o melhor agente livre
   * compatível (preferindo a especialidade dominante do clube) que couber no orçamento,
   * pagando o bônus de assinatura. Usa as mesmas regras econômicas do jogador.
   */
  fillCoachVacancies(
    world: World,
    config: TransferMarketConfig,
    ids: IdFactory,
    playerClubId?: string,
  ): { world: World; hires: CoachHire[] } {
    const coaches = world.coaches.map((c) => ({ ...c }));
    const clubs = world.clubs.map((club) => ({ ...club }));
    const contracts: Contract[] = [...world.contracts];

    const employedClubs = new Set(coaches.filter((c) => c.clubId).map((c) => c.clubId!));
    const freeCoaches = coaches.filter((c) => !c.clubId);
    const dominantSport = this.dominantSportByClub(world.athletes);
    const hires: CoachHire[] = [];

    for (const club of clubs) {
      // O clube do jogador nunca recebe uma contratação automática: vaga e contrato
      // expirado são decisões explícitas na interface.
      if (club.id === playerClubId) continue;
      if (employedClubs.has(club.id)) continue;
      const coach = this.pickCompatibleCoach(freeCoaches, dominantSport.get(club.id));
      if (!coach) continue;
      const salary = Math.round(coach.coachingQuality * config.economy.coachSalaryPerQuality);
      const bonus = coachSigningBonus(salary, config.economy);
      if (club.financialReserve < bonus) continue;

      coach.clubId = club.id;
      club.financialReserve -= bonus;
      freeCoaches.splice(freeCoaches.indexOf(coach), 1);
      contracts.push({
        id: ids.next('contract'),
        party: 'STAFF',
        personId: coach.id,
        clubId: club.id,
        salary,
        seasonsRemaining: AI_CONTRACT_SEASONS,
      });
      hires.push({ coachId: coach.id, clubId: club.id, salary, signingBonus: bonus });
    }

    return { world: { ...world, coaches, clubs, contracts }, hires };
  }

  /**
   * Constrói os anúncios de transferência do mercado: preserva os anúncios do clube do
   * jogador (para atletas ainda no elenco) e publica, por clube da IA, um atleta
   * disponível (o segundo melhor da sua modalidade dominante), com taxa sugerida pelo
   * valor de mercado. Assim o jogador sempre tem atletas reais para negociar.
   */
  buildAiTransferListings(
    world: World,
    config: TransferMarketConfig,
    playerClubId: string,
    playerListings: readonly TransferListing[],
  ): TransferListing[] {
    const athletesAtClub = (clubId: string) => world.athletes.filter((a) => a.clubId === clubId);
    const keptPlayer = playerListings.filter(
      (l) => l.clubId === playerClubId && world.athletes.some((a) => a.id === l.athleteId && a.clubId === playerClubId),
    );
    const listed = new Set(keptPlayer.map((l) => l.athleteId));

    const aiListings: TransferListing[] = [];
    for (const club of world.clubs) {
      if (club.id === playerClubId) continue;
      const bySport = new Map<string, Athlete[]>();
      for (const a of athletesAtClub(club.id)) {
        (bySport.get(a.sportId) ?? bySport.set(a.sportId, []).get(a.sportId)!).push(a);
      }
      // Modalidade com mais atletas: anuncia o 2º melhor (excedente negociável).
      const largest = [...bySport.values()].sort((a, b) => b.length - a.length)[0];
      if (!largest || largest.length < 2) continue;
      const candidate = [...largest].sort((a, b) => averageAbility(b) - averageAbility(a))[1];
      if (listed.has(candidate.id)) continue;
      listed.add(candidate.id);
      aiListings.push({
        athleteId: candidate.id,
        clubId: club.id,
        askingFee: suggestedTransferFee(perceivedMarketValue(candidate, config.market), config.economy),
      });
    }
    return [...keptPlayer, ...aiListings];
  }

  /** Escolhe o melhor treinador livre, preferindo a especialidade do clube. */
  private pickCompatibleCoach(free: Coach[], preferredSport: string | undefined): Coach | undefined {
    const byQuality = (a: Coach, b: Coach) => b.coachingQuality - a.coachingQuality;
    if (preferredSport) {
      const matching = free.filter((c) => c.sportId === preferredSport).sort(byQuality);
      if (matching.length > 0) return matching[0];
    }
    return [...free].sort(byQuality)[0];
  }

  private dominantSportByClub(athletes: Athlete[]): Map<string, string> {
    const counts = new Map<string, Map<string, number>>();
    for (const athlete of athletes) {
      if (!athlete.clubId) continue;
      const sports = counts.get(athlete.clubId) ?? counts.set(athlete.clubId, new Map()).get(athlete.clubId)!;
      sports.set(athlete.sportId, (sports.get(athlete.sportId) ?? 0) + 1);
    }
    const dominant = new Map<string, string>();
    for (const [clubId, sports] of counts) {
      const best = [...sports.entries()].sort((a, b) => b[1] - a[1])[0];
      if (best) dominant.set(clubId, best[0]);
    }
    return dominant;
  }

  private countBySport(athletes: Athlete[]): Map<string, number> {
    const counts = new Map<string, number>();
    for (const athlete of athletes) {
      if (!athlete.clubId) continue;
      const key = `${athlete.clubId}:${athlete.sportId}`;
      counts.set(key, (counts.get(key) ?? 0) + 1);
    }
    return counts;
  }
}
