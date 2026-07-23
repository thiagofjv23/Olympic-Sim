import type { Athlete } from '@/domain/athlete/Athlete';
import type { AthleteSeasonSnapshot } from '@/domain/campaign/AthleteSeasonSnapshot';
import type { CompetitionResult } from '@/domain/competition/CompetitionEdition';
import type { AthleteAchievements } from '@/domain/history/Legacy';
import type { HallOfFameEntry } from '@/domain/history/HallOfFame';
import type { QualifiedAthlete } from '@/domain/olympics/OlympicQualification';
import type { Ranking } from '@/domain/ranking/Ranking';
import type { RecordEntry } from '@/domain/records/RecordEntry';
import type { Rivalry } from '@/domain/rivalry/Rivalry';
import { SeededRandomGenerator, type RngSnapshot } from '@/domain/simulation/RandomGenerator';
import type { World } from '@/domain/world/World';
import { createGameDate, type GameDate } from '@/shared/dates/GameDate';
import type { IdFactoryState } from '@/shared/ids/IdFactory';

/** Versão do schema do CampaignState (ver `docs/implementation/campaign-integration-plan.md`). */
export const CAMPAIGN_SCHEMA_VERSION = 6;

export type SeasonPhase = 'PRE_SEASON' | 'IN_SEASON' | 'POST_SEASON';

export interface SeasonState {
  /** Ano-calendário do jogo (espelha `world.currentDate.year`). */
  year: number;
  /** Temporadas completas jogadas desde o início da campanha. */
  seasonNumber: number;
  phase: SeasonPhase;
}

/** Estado serializável de todos os PRNGs nomeados da campanha. */
export interface RngStates {
  /** Simulação de provas e Jogos. */
  competition: RngSnapshot;
  /** Progressão, aposentadoria e finanças. */
  season: RngSnapshot;
  /** Decisões da IA, mercado e renovação/rescisão de contratos. */
  ai: RngSnapshot;
  /** Geração da classe anual de jovens. */
  generation: RngSnapshot;
}

export type RetirementReason = 'AGE' | 'DECLINE' | 'CHOICE';

/** Atleta aposentado: snapshot no momento da aposentadoria (ver glossário: RetiredAthlete). */
export interface RetiredAthlete {
  athlete: Athlete;
  reason: RetirementReason;
  retiredAt: GameDate;
  legacyScore: number;
}

export type FinancialCategory =
  | 'SPONSORSHIP'
  | 'PAYROLL'
  | 'MAINTENANCE'
  | 'ENTRY_FEES'
  | 'TRAVEL'
  | 'PRIZE_MONEY'
  | 'TRANSFER'
  | 'FACILITY_UPGRADE'
  | 'COACH_FEE'
  | 'SIGNING_BONUS'
  | 'RELEASE_PENALTY';

export interface FinancialTransaction {
  seasonNumber: number;
  category: FinancialCategory;
  /** Positivo = receita, negativo = despesa. */
  amount: number;
  date: GameDate;
  /** Referência à negociação/contrato que originou o lançamento, quando houver. */
  referenceId?: string;
  /** Texto curto e persistente para auditoria do extrato. */
  description?: string;
}

export interface ClubLedger {
  clubId: string;
  /** Reserva no momento em que o extrato passou a ser acompanhado. */
  openingBalance?: number;
  transactions: FinancialTransaction[];
}

/** Metadados de uma edição de competição disputada na campanha. */
export interface CompetitionEditionRecord {
  editionId: string;
  templateId: string;
  eventId: string;
  seasonNumber: number;
  date: GameDate;
}

/**
 * Melhor marca classificatória de um atleta em uma prova, **acumulada na janela do
 * ciclo olímpico** (não apenas na temporada). `seasonNumber`/`achievedAt` marcam
 * quando a melhor marca foi obtida.
 */
export interface SeasonBestMark {
  athleteId: string;
  eventId: string;
  seasonNumber: number;
  achievedAt: GameDate;
  value: number;
  higherIsBetter: boolean;
}

/** Janela classificatória de um ciclo olímpico (anos 2 a 4 do ciclo). */
export interface OlympicCycleWindow {
  cycleIndex: number;
  /** Ano-calendário do início da pontuação (ano 2 do ciclo). */
  startYear: number;
  /** Ano-calendário dos Jogos (ano 4 do ciclo). */
  endYear: number;
  startDate: GameDate;
  endDate: GameDate;
}

/** Classificação de uma prova para os Jogos Olímpicos (persistida). */
export interface EventQualification {
  eventId: string;
  /** Índice classificatório (marca mínima) e sua direção. */
  standard: number;
  higherIsBetter: boolean;
  /** Limite de atletas por país. */
  maxAthletesPerCountry: number;
  /** Classificados, cada um com seu método (índice/ranking/continental/universalidade). */
  qualified: QualifiedAthlete[];
  /** Concorrentes diretos: próximos atletas fora da zona de classificação. */
  directCompetitors: string[];
  updatedAt: GameDate;
}

/** Estado da classificação olímpica do ciclo corrente. */
export interface OlympicQualificationState {
  cycleIndex: number;
  window: OlympicCycleWindow;
  /** Ranking olímpico do ciclo (por prova, apenas resultados da janela). */
  ranking: Ranking[];
  /** Classificação encerrada (antes dos Jogos). */
  closed: boolean;
  perEvent: EventQualification[];
}

/** Índice do ciclo olímpico (0-based) para um número de temporada 0-based. */
export function cycleIndexFor(seasonNumber: number): number {
  return Math.floor(seasonNumber / 4);
}

/** Constrói a janela classificatória (anos 2–4) de um ciclo. */
export function buildCycleWindow(cycleIndex: number): OlympicCycleWindow {
  const startYear = cycleIndex * 4 + 2;
  const endYear = cycleIndex * 4 + 4;
  return {
    cycleIndex,
    startYear,
    endYear,
    startDate: createGameDate(startYear, 1, 1),
    endDate: createGameDate(endYear, 12, 31),
  };
}

/** Estado de classificação olímpica vazio para o início de um ciclo. */
export function emptyOlympicQualification(cycleIndex: number): OlympicQualificationState {
  return {
    cycleIndex,
    window: buildCycleWindow(cycleIndex),
    ranking: [],
    closed: false,
    perEvent: [],
  };
}

/** Participação do atleta na próxima temporada: competir ou descansar. */
export type AthleteParticipation = 'COMPETE' | 'REST';

/**
 * Diretrizes do jogador para um atleta do seu clube (ver glossário: Diretriz do
 * atleta → AthleteDirective). Persistem entre temporadas e dirigem a simulação:
 * prova principal, treinador designado e se o atleta compete ou descansa.
 */
export interface AthleteDirective {
  athleteId: string;
  /** Prova principal escolhida; ausente = todas as provas do esporte do atleta. */
  primaryEventId?: string;
  /** Treinador designado; ausente = sem treinador dedicado (desenvolvimento reduzido). */
  coachId?: string;
  participation: AthleteParticipation;
}

/**
 * Melhoria de instalação em andamento (ver glossário: Melhoria de instalação →
 * FacilityUpgrade). Só eleva o nível quando `seasonsRemaining` chega a zero.
 */
export interface FacilityUpgrade {
  id: string;
  clubId: string;
  facility: 'training' | 'recovery' | 'recruitment';
  /** Nível-alvo ao concluir. */
  targetLevel: number;
  /** Temporadas restantes até concluir (duração). */
  seasonsRemaining: number;
  /** Custo já pago no início da melhoria. */
  cost: number;
}

/**
 * Atleta anunciado para transferência pelo seu clube (ver glossário: Anúncio de
 * transferência → TransferListing). Um clube comprador paga a `askingFee` ao clube
 * vendedor e negocia salário/duração com o atleta.
 */
export interface TransferListing {
  athleteId: string;
  clubId: string;
  /** Taxa pedida pelo clube vendedor. */
  askingFee: number;
}

/** Janela anual de transferências. Não existem empréstimos: toda operação é definitiva. */
export type MarketWindow = 'FIRST' | 'SECOND';

export interface MarketWindowState {
  seasonNumber: number;
  /** Janela em que o jogador pode negociar; `CLOSED` após as duas rodadas. */
  activeWindow: MarketWindow | 'CLOSED';
  completedWindows: MarketWindow[];
}

export type TransferOfferStatus =
  | 'CLUB_COUNTERED'
  | 'CONTRACT_COUNTERED'
  | 'PLAYER_REVIEW'
  | 'COMPLETED'
  | 'REJECTED'
  | 'WITHDRAWN';

/**
 * Negociação persistente de compra definitiva. Primeiro o clube vendedor decide
 * sobre a taxa; só depois o atleta decide salário e duração do novo contrato.
 */
export interface TransferOffer {
  id: string;
  athleteId: string;
  buyerClubId: string;
  sellerClubId?: string;
  offeredFee: number;
  contractSalary: number;
  contractSeasons: number;
  status: TransferOfferStatus;
  counterFee?: number;
  counterSalary?: number;
  counterSeasons?: number;
  negotiationRound: number;
  marketWindow: MarketWindow;
  createdAt: GameDate;
  resolvedAt?: GameDate;
  rejectionReason?: string;
}

/** Registro imutável de uma transferência concluída. */
export interface TransferRecord {
  id: string;
  offerId: string;
  athleteId: string;
  fromClubId?: string;
  toClubId: string;
  fee: number;
  salary: number;
  contractSeasons: number;
  seasonNumber: number;
  marketWindow: MarketWindow;
  completedAt: GameDate;
}

/** Registro de renovação ou encerramento de vínculo esportivo. */
export interface ContractRecord {
  id: string;
  personId: string;
  party: 'ATHLETE' | 'STAFF';
  clubId: string;
  action: 'SIGNED' | 'RENEWED' | 'EXPIRED' | 'RELEASED';
  salary?: number;
  seasons?: number;
  seasonNumber: number;
  date: GameDate;
}

/** Evento agendado do calendário (populado quando o loop for dirigido por calendário). */
export interface CalendarEvent {
  id: string;
  date: GameDate;
  templateId: string;
  eventId: string;
  processed: boolean;
}

/** Decisão pendente do jogador. */
export interface PlayerDecision {
  id: string;
  type: string;
  /** Id da entidade envolvida (atleta, treinador...), quando aplicável. */
  subjectId?: string;
  deadline: GameDate;
  resolved: boolean;
}

/** Notificação para o jogador (populada na etapa de notificações). */
export interface NotificationEntry {
  id: string;
  date: GameDate;
  kind: string;
  message: string;
  read: boolean;
}

/**
 * Estado completo e serializável de uma campanha (ver documento canônico).
 *
 * Nada aqui pode ser instância de classe, `Map` ou `Set`: os serviços de runtime
 * (`RecordBook`, `RivalryTracker`, `HallOfFame`, PRNGs) são reconstruídos a partir
 * destes dados planos e escritos de volta. A interface e o save só tocam este objeto.
 */
export interface CampaignState {
  schemaVersion: number;
  campaignId: string;
  name: string;
  seed: number;

  world: World;
  playerClubId: string;

  season: SeasonState;
  olympicCycleYear: number; // 1..4

  competitions: CompetitionEditionRecord[];
  results: CompetitionResult[];
  rankings: Ranking[];
  qualificationMarks: SeasonBestMark[];
  olympicQualification: OlympicQualificationState;

  records: RecordEntry[];
  rivalries: Rivalry[];
  achievements: AthleteAchievements[];
  hallOfFame: HallOfFameEntry[];
  retiredAthletes: RetiredAthlete[];

  /** Retrato anual (visível) de cada atleta ao fim de cada temporada, para a evolução. */
  athleteSnapshots: AthleteSeasonSnapshot[];

  financialHistory: ClubLedger[];

  /** Diretrizes do jogador por atleta do seu clube (prova, treinador, competir/descansar). */
  athleteDirectives: AthleteDirective[];
  /** Melhorias de instalação em andamento. */
  facilityUpgrades: FacilityUpgrade[];
  /** Atletas anunciados para transferência (pelo jogador ou pela IA). */
  transferListings: TransferListing[];
  /** Duas janelas negociáveis por temporada. */
  marketWindow: MarketWindowState;
  /** Ofertas e contrapropostas, inclusive as aguardando decisão do jogador. */
  transferOffers: TransferOffer[];
  /** Histórico de compras definitivas concluídas. */
  transferHistory: TransferRecord[];
  /** Histórico auditável de vínculos. */
  contractHistory: ContractRecord[];
  /** Impede que um atleta seja transferido mais de uma vez na mesma temporada. */
  transferredAthleteIds: string[];

  calendar: CalendarEvent[];
  pendingDecisions: PlayerDecision[];
  notifications: NotificationEntry[];

  rng: RngStates;
  idCounters: IdFactoryState;
}

/** Posição do ano no ciclo olímpico (1..4) para um número de temporada 0-based. */
export function olympicCycleYearFor(seasonNumber: number): number {
  return (seasonNumber % 4) + 1;
}

/** Snapshot inicial de um PRNG, derivado da seed e de um sal por stream. */
function initialRng(seed: number, salt: number): RngSnapshot {
  return new SeededRandomGenerator((seed ^ salt) >>> 0).snapshot();
}

/**
 * Infere os contadores de `IdFactory` a partir dos ids já presentes no Mundo, para
 * que a geração posterior (jovens, contratos) continue a sequência sem colidir com
 * os ids criados na geração inicial.
 */
export function inferIdCounters(world: World): IdFactoryState {
  const counters: Record<string, number> = {};
  const track = (id: string): void => {
    const dash = id.lastIndexOf('-');
    if (dash < 0) return;
    const prefix = id.slice(0, dash);
    const value = Number(id.slice(dash + 1));
    if (Number.isFinite(value)) counters[prefix] = Math.max(counters[prefix] ?? 0, value);
  };
  world.athletes.forEach((a) => track(a.id));
  world.clubs.forEach((c) => track(c.id));
  world.coaches.forEach((c) => track(c.id));
  world.contracts.forEach((c) => track(c.id));
  return counters;
}

/**
 * Envolve um Mundo já existente num `CampaignState` novo, com históricos vazios e
 * PRNGs determinísticos derivados da seed. Função pura (não gera Mundo).
 *
 * Usada tanto na criação de campanha quanto na migração de saves antigos.
 */
export function wrapWorldIntoCampaign(
  world: World,
  playerClubId: string,
  seed: number,
  name: string,
): CampaignState {
  const seasonNumber = Math.max(0, world.currentDate.year - 1);
  return {
    schemaVersion: CAMPAIGN_SCHEMA_VERSION,
    campaignId: `campaign-${seed}`,
    name,
    seed,
    world,
    playerClubId,
    season: { year: world.currentDate.year, seasonNumber, phase: 'PRE_SEASON' },
    olympicCycleYear: olympicCycleYearFor(seasonNumber),
    competitions: [],
    results: [],
    rankings: [],
    qualificationMarks: [],
    olympicQualification: emptyOlympicQualification(cycleIndexFor(seasonNumber)),
    records: [],
    rivalries: [],
    achievements: [],
    hallOfFame: [],
    retiredAthletes: [],
    athleteSnapshots: [],
    financialHistory: world.clubs.map((club) => ({
      clubId: club.id,
      openingBalance: club.financialReserve,
      transactions: [],
    })),
    athleteDirectives: [],
    facilityUpgrades: [],
    transferListings: [],
    marketWindow: { seasonNumber, activeWindow: 'FIRST', completedWindows: [] },
    transferOffers: [],
    transferHistory: [],
    contractHistory: [],
    transferredAthleteIds: [],
    calendar: [],
    pendingDecisions: [],
    notifications: [],
    rng: {
      competition: initialRng(seed, 0x0f0f0f0f),
      season: initialRng(seed, 0x1e1e1e1e),
      ai: initialRng(seed, 0x2d2d2d2d),
      generation: initialRng(seed, 0x3c3c3c3c),
    },
    idCounters: inferIdCounters(world),
  };
}
