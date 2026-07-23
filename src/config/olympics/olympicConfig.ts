import type { CompetitionTemplate } from '@/domain/competition/CompetitionTemplate';
import {
  higherIsBetterFor,
  producesMeasurableResult,
  type SportEvent,
} from '@/domain/competition/SportEvent';
import type { OlympicCycleWindow } from '@/domain/campaign/CampaignState';
import type { OlympicQualificationConfig } from '@/domain/olympics/OlympicQualification';
import { DEFAULT_POINTS_TABLE } from '@/config/competitions/mvpCompetitions';

/** Vagas padrão de uma prova olímpica. */
export const DEFAULT_OLYMPIC_SLOTS = {
  standardSlots: 6,
  rankingSlots: 8,
  continentalSlots: 4,
  universalitySlots: 2,
  maxAthletesPerCountry: 3,
} as const;

/**
 * Índice classificatório de uma prova, derivado da conversão do motor: uma marca
 * correspondente a um desempenho forte (≈ 80).
 */
function standardFor(event: SportEvent): number {
  if (event.engine === 'RACE' && event.race) {
    return event.race.referenceTime - 80 * event.race.conversionFactor + event.race.reactionPenalty;
  }
  if (event.engine === 'MARK' && event.mark) {
    return event.mark.referenceMark + 78 * event.mark.conversionFactor;
  }
  return 0;
}

export function olympicQualificationFor(
  event: SportEvent,
  window?: OlympicCycleWindow,
): OlympicQualificationConfig {
  const measurable = producesMeasurableResult(event);
  return {
    eventId: event.id,
    ...DEFAULT_OLYMPIC_SLOTS,
    // Duelos não têm índice: todas as vagas vêm de ranking/continental/universalidade.
    standardSlots: measurable ? DEFAULT_OLYMPIC_SLOTS.standardSlots : 0,
    qualificationStandard: standardFor(event),
    higherIsBetter: higherIsBetterFor(event),
    qualificationStartDate: window?.startDate,
    qualificationEndDate: window?.endDate,
  };
}

/** Template base dos Jogos Olímpicos (nível OLYMPIC, prestígio máximo). */
export const OLYMPIC_TEMPLATE_BASE: Omit<CompetitionTemplate, 'format'> = {
  id: 'olympic-games',
  nameKey: 'competition.olympicGames',
  level: 'OLYMPIC',
  competitionPrestige: 100,
  entryFee: 0,
  maxParticipants: 32,
  maxAthletesPerCountry: 3,
  pointsTable: DEFAULT_POINTS_TABLE.map((rule) => ({ ...rule, points: rule.points * 3 })),
};
