import {
  rivalryKey,
  type EncounterContext,
  type EncounterStage,
  type Rivalry,
} from '@/domain/rivalry/Rivalry';
import type { RivalryConfig } from '@/config/balance/history';
import type { IdFactory } from '@/shared/ids/IdFactory';

/**
 * Acumula a pontuação de rivalidade entre pares de atletas e ativa a rivalidade ao
 * ultrapassar o limiar (ver visão, seção 14).
 */
export class RivalryTracker {
  private readonly rivalries = new Map<string, Rivalry>();

  constructor(
    private readonly config: RivalryConfig,
    private readonly ids: IdFactory,
  ) {}

  /** Reconstrói o rastreador a partir de rivalidades persistidas. */
  static fromRivalries(
    rivalries: readonly Rivalry[],
    config: RivalryConfig,
    ids: IdFactory,
  ): RivalryTracker {
    const tracker = new RivalryTracker(config, ids);
    for (const rivalry of rivalries) {
      const [a, b] = rivalryKey(rivalry.athleteAId, rivalry.athleteBId);
      tracker.rivalries.set(`${a}|${b}`, { ...rivalry });
    }
    return tracker;
  }

  /** Registra um encontro entre dois atletas, atualizando a rivalidade. */
  record(athleteA: string, athleteB: string, context: EncounterContext): Rivalry {
    const [a, b] = rivalryKey(athleteA, athleteB);
    const key = `${a}|${b}`;

    const rivalry =
      this.rivalries.get(key) ??
      ({
        id: this.ids.next('rivalry'),
        athleteAId: a,
        athleteBId: b,
        rivalryScore: 0,
        encounters: 0,
        isActive: false,
      } satisfies Rivalry);

    let points = this.stagePoints(context.stage);
    if (context.minimalDifference) points += this.config.pointsMinimalDifference;
    if (
      context.winnerId &&
      rivalry.lastWinnerId &&
      context.winnerId !== rivalry.lastWinnerId
    ) {
      points += this.config.pointsAlternatingWinner;
    }

    rivalry.rivalryScore += points;
    rivalry.encounters += 1;
    if (context.winnerId) rivalry.lastWinnerId = context.winnerId;
    if (rivalry.rivalryScore >= this.config.activationThreshold) rivalry.isActive = true;

    this.rivalries.set(key, rivalry);
    return rivalry;
  }

  get(athleteA: string, athleteB: string): Rivalry | undefined {
    const [a, b] = rivalryKey(athleteA, athleteB);
    return this.rivalries.get(`${a}|${b}`);
  }

  activeRivalries(): Rivalry[] {
    return [...this.rivalries.values()].filter((rivalry) => rivalry.isActive);
  }

  all(): Rivalry[] {
    return [...this.rivalries.values()];
  }

  private stagePoints(stage: EncounterStage): number {
    switch (stage) {
      case 'MAJOR_FINAL':
        return this.config.pointsMajorFinal;
      case 'FINAL':
        return this.config.pointsFinal;
      case 'SEMIFINAL':
        return this.config.pointsSemifinal;
      default:
        return this.config.pointsCommon;
    }
  }
}
