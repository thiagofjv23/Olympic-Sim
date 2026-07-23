import { defineStore } from 'pinia';
import { computed, shallowRef } from 'vue';
import { AdvanceCampaignSeasonService } from '@/application/campaign/AdvanceCampaignSeasonService';
import { CampaignTransferMarketService } from '@/application/campaign/CampaignTransferMarketService';
import {
  TransferNegotiationService,
  type TransferPreview,
} from '@/application/campaign/TransferNegotiationService';
import {
  ClubManagementService,
  type SigningPreview,
} from '@/application/campaign/ClubManagementService';
import {
  createCampaign,
  generateCampaignWorld,
  selectableClubs,
  type SelectableClub,
} from '@/application/campaign/createCampaign';
import type { SaveManager } from '@/application/services/SaveManager';
import type {
  AthleteParticipation,
  CampaignState,
  FinancialCategory,
  FinancialTransaction,
  TransferListing,
} from '@/domain/campaign/CampaignState';
import { directiveFor } from '@/domain/campaign/athleteDirectives';
import type { Athlete } from '@/domain/athlete/Athlete';
import { perceivedMarketValue } from '@/domain/market/MarketValue';
import { filterAthletes, type MarketFilters } from '@/domain/market/MarketFilter';
import type { Offer } from '@/domain/market/OfferEvaluation';
import { DEFAULT_MARKET } from '@/config/balance/market';
import {
  diffSnapshots,
  type AthleteSeasonSnapshot,
  type SnapshotDelta,
} from '@/domain/campaign/AthleteSeasonSnapshot';
import type { Coach } from '@/domain/coach/Coach';
import type { Contract } from '@/domain/contract/Contract';
import type { GameSaveMetadata } from '@/domain/save/GameSave';
import { buildMedalTable } from '@/domain/olympics/MedalTable';
import {
  isAtMaxLevel,
  nextTargetLevel,
  upgradeCost,
} from '@/domain/club/facilityUpgrade';
import { DEFAULT_FACILITIES, type FacilityKind } from '@/config/balance/facilities';
import { OLYMPIC_TEMPLATE_BASE } from '@/config/olympics/olympicConfig';

const DEFAULT_SEED = 42;

/** Informação de uma instalação e sua próxima melhoria (para a interface). */
export interface FacilityUpgradeInfo {
  facility: FacilityKind;
  current: number;
  targetLevel: number;
  cost: number;
  durationSeasons: number;
  maxLevel: number;
  atMax: boolean;
  inProgress: boolean;
}

/** Uma colocação do atleta em uma competição (para a aba de resultados/evolução). */
export interface AthleteResult {
  editionId: string;
  eventId: string;
  seasonNumber: number;
  position: number;
  value?: number;
}

/**
 * Estado central da campanha. Guarda um único `CampaignState` serializável e expõe
 * ações; nenhuma tela executa regra de jogo nem toca no Dexie. A persistência é
 * injetada pelo composition root (`configurePersistence`).
 */
export const useGameStore = defineStore('game', () => {
  const advanceSeasonService = new AdvanceCampaignSeasonService();
  const campaignMarket = new CampaignTransferMarketService();
  const transferNegotiation = new TransferNegotiationService();
  const management = new ClubManagementService();
  const state = shallowRef<CampaignState>(createCampaign(DEFAULT_SEED));
  let saveManager: SaveManager | null = null;

  function configurePersistence(manager: SaveManager): void {
    saveManager = manager;
  }

  // --- estado derivado (somente leitura) ---
  const campaign = computed(() => state.value);
  const world = computed(() => state.value.world);
  const seed = computed(() => state.value.seed);
  const playerClubId = computed(() => state.value.playerClubId);
  const seasonsPlayed = computed(() => state.value.season.seasonNumber);
  const currentYear = computed(() => state.value.world.currentDate.year);
  const olympicCycleYear = computed(() => state.value.olympicCycleYear);

  const playerClub = computed(() =>
    state.value.world.clubs.find((c) => c.id === state.value.playerClubId),
  );

  /** Elenco do clube do jogador, do maior para o menor potencial estimado. */
  const roster = computed(() =>
    state.value.world.athletes
      .filter((a) => a.clubId === state.value.playerClubId)
      .sort((a, b) => b.estimatedPotential - a.estimatedPotential),
  );

  /** Treinadores contratados pelo clube do jogador. */
  const playerCoaches = computed(() =>
    state.value.world.coaches.filter((c) => c.clubId === state.value.playerClubId),
  );

  /** Treinadores agentes livres disponíveis para contratação. */
  const availableCoaches = computed(() =>
    state.value.world.coaches.filter((c) => !c.clubId),
  );

  /** Índice da última temporada disputada (ou -1 se nenhuma). */
  const lastSeasonPlayed = computed(() => state.value.season.seasonNumber - 1);

  const lastRetirements = computed(
    () => state.value.retiredAthletes.filter((r) => r.retiredAt.year === currentYear.value - 1).length,
  );

  /** Resultados da última temporada disputada (qualquer prova; sem prova fixa). */
  const latestResults = computed(() => {
    if (lastSeasonPlayed.value < 0) return [];
    const editions = new Set(
      state.value.competitions
        .filter((c) => c.seasonNumber === lastSeasonPlayed.value)
        .map((c) => c.editionId),
    );
    return state.value.results.filter((r) => editions.has(r.editionId));
  });

  /** Recordes mundiais atualmente ativos. */
  const activeWorldRecords = computed(() =>
    state.value.records.filter((r) => r.scopeType === 'WORLD' && r.isActive),
  );

  /** Quadro de medalhas dos Jogos Olímpicos mais recentes. */
  const medalTable = computed(() => {
    const olympicEditions = state.value.competitions.filter(
      (c) => c.templateId === OLYMPIC_TEMPLATE_BASE.id,
    );
    if (olympicEditions.length === 0) return [];
    const lastOlympicSeason = Math.max(...olympicEditions.map((c) => c.seasonNumber));
    const editions = new Set(
      olympicEditions.filter((c) => c.seasonNumber === lastOlympicSeason).map((c) => c.editionId),
    );
    return buildMedalTable(state.value.results.filter((r) => editions.has(r.editionId)));
  });

  /** Extrato financeiro do clube do jogador. */
  const playerLedger = computed<FinancialTransaction[]>(
    () => state.value.financialHistory.find((l) => l.clubId === state.value.playerClubId)?.transactions ?? [],
  );

  /** Totais por categoria, separando receitas de despesas. */
  const financialSummary = computed(() => {
    const revenues = new Map<FinancialCategory, number>();
    const expenses = new Map<FinancialCategory, number>();
    for (const tx of playerLedger.value) {
      const bucket = tx.amount >= 0 ? revenues : expenses;
      bucket.set(tx.category, (bucket.get(tx.category) ?? 0) + Math.abs(tx.amount));
    }
    const totalRevenue = [...revenues.values()].reduce((s, v) => s + v, 0);
    const totalExpense = [...expenses.values()].reduce((s, v) => s + v, 0);
    return { revenues, expenses, totalRevenue, totalExpense, net: totalRevenue - totalExpense };
  });

  // --- consultas por atleta (para a interface) ---

  function directive(athleteId: string) {
    return directiveFor(state.value.athleteDirectives, athleteId);
  }

  function athleteContract(athleteId: string): Contract | undefined {
    return state.value.world.contracts.find(
      (c) => c.party === 'ATHLETE' && c.personId === athleteId,
    );
  }

  function coachById(coachId: string | undefined): Coach | undefined {
    if (!coachId) return undefined;
    return state.value.world.coaches.find((c) => c.id === coachId);
  }

  /** Colocações do atleta ao longo da campanha (contrato/resultados/evolução). */
  function athleteResults(athleteId: string): AthleteResult[] {
    const seasonByEdition = new Map(
      state.value.competitions.map((c) => [c.editionId, c.seasonNumber]),
    );
    const results: AthleteResult[] = [];
    for (const result of state.value.results) {
      const standing = result.standings.find((s) => s.athleteId === athleteId);
      if (!standing) continue;
      results.push({
        editionId: result.editionId,
        eventId: result.eventId,
        seasonNumber: seasonByEdition.get(result.editionId) ?? -1,
        position: standing.position,
        value: standing.value,
      });
    }
    return results.sort((a, b) => a.seasonNumber - b.seasonNumber);
  }

  /** Retratos anuais de um atleta (evolução), da temporada mais antiga à mais recente. */
  function athleteSnapshots(athleteId: string): AthleteSeasonSnapshot[] {
    return state.value.athleteSnapshots
      .filter((s) => s.athleteId === athleteId)
      .sort((a, b) => a.season - b.season);
  }

  /** Evolução entre temporadas consecutivas de um atleta (derivada dos retratos). */
  function athleteEvolution(athleteId: string): SnapshotDelta[] {
    const snaps = athleteSnapshots(athleteId);
    const deltas: SnapshotDelta[] = [];
    for (let i = 1; i < snaps.length; i++) deltas.push(diffSnapshots(snaps[i - 1], snaps[i]));
    return deltas;
  }

  /** Informação de melhoria de cada instalação do clube do jogador. */
  const facilityUpgradeInfos = computed<FacilityUpgradeInfo[]>(() => {
    const club = playerClub.value;
    if (!club) return [];
    return (Object.keys(DEFAULT_FACILITIES) as FacilityKind[]).map((facility) => {
      const rule = DEFAULT_FACILITIES[facility];
      const current = club.facilities[facility];
      const targetLevel = nextTargetLevel(current, rule);
      return {
        facility,
        current,
        targetLevel,
        cost: upgradeCost(targetLevel, rule),
        durationSeasons: rule.durationSeasons,
        maxLevel: rule.maxLevel,
        atMax: isAtMaxLevel(current, rule),
        inProgress: state.value.facilityUpgrades.some(
          (u) => u.clubId === club.id && u.facility === facility,
        ),
      };
    });
  });

  // --- mercado (consultas) ---

  /** Valor de mercado estimado de um atleta (número; não expõe atributos ocultos). */
  function athleteMarketValue(athlete: Athlete): number {
    return perceivedMarketValue(athlete, DEFAULT_MARKET);
  }

  /** Agentes livres (atletas sem clube) disponíveis para contratação. */
  const freeAgents = computed(() => state.value.world.athletes.filter((a) => !a.clubId));

  /** Anúncios de transferência de outros clubes (compráveis pelo jogador). */
  const marketListings = computed(() =>
    state.value.transferListings
      .filter((l) => l.clubId !== state.value.playerClubId)
      .map((l) => ({
        listing: l,
        athlete: state.value.world.athletes.find((a) => a.id === l.athleteId),
        sellerName: state.value.world.clubs.find((c) => c.id === l.clubId)?.name ?? l.clubId,
      }))
      .filter((row): row is { listing: TransferListing; athlete: Athlete; sellerName: string } => !!row.athlete),
  );

  /** Anúncios do próprio clube do jogador. */
  const ownListings = computed(() =>
    state.value.transferListings.filter((l) => l.clubId === state.value.playerClubId),
  );

  /** Todos os atletas abordáveis, inclusive os sob contrato e não anunciados. */
  const approachableAthletes = computed(() =>
    state.value.world.athletes.filter((athlete) => athlete.clubId !== state.value.playerClubId),
  );

  const activeTransferOffers = computed(() =>
    state.value.transferOffers.filter(
      (offer) => offer.status !== 'COMPLETED' && offer.status !== 'REJECTED' && offer.status !== 'WITHDRAWN',
    ),
  );

  const incomingTransferOffers = computed(() =>
    activeTransferOffers.value.filter(
      (offer) => offer.sellerClubId === state.value.playerClubId && offer.status === 'PLAYER_REVIEW',
    ),
  );

  function filterApproachableAthletes(filters: MarketFilters): Athlete[] {
    return filterAthletes(approachableAthletes.value, filters, athleteMarketValue);
  }

  function filterFreeAgents(filters: MarketFilters): Athlete[] {
    return filterAthletes(freeAgents.value, filters, athleteMarketValue);
  }

  function isListed(athleteId: string): boolean {
    return state.value.transferListings.some((l) => l.athleteId === athleteId);
  }

  function previewAthleteSigning(athleteId: string): SigningPreview {
    return management.previewAthleteSigning(state.value, athleteId);
  }
  function previewAthleteRenewal(athleteId: string): SigningPreview {
    return management.previewAthleteRenewal(state.value, athleteId);
  }
  function previewTransferOffer(athleteId: string): TransferPreview {
    return transferNegotiation.preview(state.value, athleteId);
  }
  function previewCoachHire(coachId: string): SigningPreview {
    return management.previewCoachHire(state.value, coachId);
  }
  function previewCoachRenewal(coachId: string): SigningPreview {
    return management.previewCoachRenewal(state.value, coachId);
  }
  function previewCoachApproach(coachId: string): SigningPreview {
    return management.previewCoachApproach(state.value, coachId);
  }

  // --- ações: nova campanha ---

  /** Lista os clubes selecionáveis de um mundo gerado por `nextSeed` (sem iniciar). */
  function previewClubs(nextSeed: number): SelectableClub[] {
    return selectableClubs(generateCampaignWorld(nextSeed));
  }

  /** Inicia uma nova campanha; o clube controlado é escolhido pelo jogador. */
  function newGame(nextSeed: number, clubId?: string): void {
    state.value = createCampaign(nextSeed, `Campanha #${nextSeed}`, clubId);
  }

  function advanceSeason(): void {
    state.value = advanceSeasonService.execute(state.value);
  }

  /** Encerra a janela atual, executa a rodada da IA e abre a próxima. */
  function advanceMarketWindow(): void {
    state.value = campaignMarket.runActiveWindow(state.value);
  }

  // --- ações: gestão do clube (delegam ao serviço; erros propagam à interface) ---

  function setPrimaryEvent(athleteId: string, eventId: string | undefined): void {
    state.value = management.setPrimaryEvent(state.value, athleteId, eventId);
  }
  function assignCoach(athleteId: string, coachId: string | undefined): void {
    state.value = management.assignCoach(state.value, athleteId, coachId);
  }
  function assignCoachToSport(coachId: string, sportId: string): void {
    state.value = management.assignCoachToSport(state.value, coachId, sportId);
  }
  function setParticipation(athleteId: string, participation: AthleteParticipation): void {
    state.value = management.setParticipation(state.value, athleteId, participation);
  }
  function hireCoach(coachId: string): void {
    state.value = management.hireCoach(state.value, coachId);
  }
  function fireCoach(coachId: string): void {
    state.value = management.fireCoach(state.value, coachId);
  }
  function renewCoach(coachId: string): void {
    state.value = management.renewCoach(state.value, coachId);
  }
  function approachCoach(coachId: string, offer?: Offer): void {
    state.value = management.approachCoach(state.value, coachId, offer);
  }
  function renewAthlete(athleteId: string, offer?: Offer): void {
    state.value = management.renewAthlete(state.value, athleteId, offer);
  }
  function startFacilityUpgrade(facility: FacilityKind): void {
    state.value = management.startFacilityUpgrade(state.value, facility);
  }

  // --- ações: mercado ---

  function signFreeAgent(athleteId: string, offer?: Offer): void {
    state.value = management.signFreeAgent(state.value, athleteId, offer);
  }
  function buyListedAthlete(athleteId: string, offer?: Offer): void {
    state.value = management.buyListedAthlete(state.value, athleteId, offer);
  }
  function listAthleteForTransfer(athleteId: string, askingFee?: number): void {
    state.value = management.listAthleteForTransfer(state.value, athleteId, askingFee);
  }
  function unlistAthlete(athleteId: string): void {
    state.value = management.unlistAthlete(state.value, athleteId);
  }
  function releaseAthlete(athleteId: string): void {
    state.value = management.releaseAthlete(state.value, athleteId);
  }
  function submitTransferOffer(athleteId: string, offeredFee: number, offer?: Offer): void {
    state.value = transferNegotiation.submitPlayerOffer(state.value, athleteId, offeredFee, offer);
  }
  function acceptTransferCounter(offerId: string): void {
    state.value = transferNegotiation.acceptCounter(state.value, offerId);
  }
  function withdrawTransferOffer(offerId: string): void {
    state.value = transferNegotiation.withdrawOffer(state.value, offerId);
  }
  function respondToIncomingTransfer(
    offerId: string,
    response: 'ACCEPT' | 'REJECT' | 'COUNTER',
    counterFee?: number,
  ): void {
    state.value = transferNegotiation.respondToIncomingOffer(state.value, offerId, response, counterFee);
  }

  // --- ações: persistência ---

  async function saveCampaign(name?: string): Promise<void> {
    if (!saveManager) throw new Error('Persistência não configurada.');
    const save = saveManager.createSave(name ?? state.value.name, state.value);
    await saveManager.persist(save);
  }

  async function listSaves(): Promise<GameSaveMetadata[]> {
    return saveManager ? saveManager.list() : [];
  }

  /** Carrega um save inteiro. Não zera temporadas, história, rankings nem RNGs. */
  async function loadCampaign(id: string): Promise<boolean> {
    if (!saveManager) return false;
    const save = await saveManager.load(id);
    if (!save) return false;
    state.value = save.campaign;
    return true;
  }

  async function deleteSave(id: string): Promise<void> {
    if (saveManager) await saveManager.remove(id);
  }

  return {
    campaign,
    world,
    seed,
    playerClubId,
    playerClub,
    seasonsPlayed,
    currentYear,
    olympicCycleYear,
    roster,
    playerCoaches,
    availableCoaches,
    lastRetirements,
    latestResults,
    activeWorldRecords,
    medalTable,
    playerLedger,
    financialSummary,
    facilityUpgradeInfos,
    directive,
    athleteContract,
    coachById,
    athleteResults,
    athleteSnapshots,
    athleteEvolution,
    athleteMarketValue,
    freeAgents,
    marketListings,
    ownListings,
    approachableAthletes,
    activeTransferOffers,
    incomingTransferOffers,
    filterFreeAgents,
    filterApproachableAthletes,
    isListed,
    previewAthleteSigning,
    previewAthleteRenewal,
    previewTransferOffer,
    previewCoachHire,
    previewCoachRenewal,
    previewCoachApproach,
    configurePersistence,
    previewClubs,
    newGame,
    advanceSeason,
    advanceMarketWindow,
    setPrimaryEvent,
    assignCoach,
    assignCoachToSport,
    setParticipation,
    hireCoach,
    fireCoach,
    renewCoach,
    approachCoach,
    renewAthlete,
    startFacilityUpgrade,
    signFreeAgent,
    buyListedAthlete,
    listAthleteForTransfer,
    unlistAthlete,
    releaseAthlete,
    submitTransferOffer,
    acceptTransferCounter,
    withdrawTransferOffer,
    respondToIncomingTransfer,
    saveCampaign,
    listSaves,
    loadCampaign,
    deleteSave,
  };
});
