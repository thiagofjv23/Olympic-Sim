import { isBetterMark } from '@/domain/records/RecordEntry';
import { isDateWithin, type GameDate } from '@/shared/dates/GameDate';

/**
 * Classificação olímpica (ver glossário: OlympicQualification, QualificationSlot,
 * UniversalitySlot).
 */
export type QualificationMethod = 'STANDARD' | 'RANKING' | 'CONTINENTAL' | 'UNIVERSALITY';

/** Candidato à classificação, com sua melhor marca e posição no ranking. */
export interface QualificationCandidate {
  athleteId: string;
  countryId: string;
  continentId: string;
  /** Melhor marca na prova; ausente quando a prova não produz marca (duelos). */
  bestMark?: number;
  /** Data em que a melhor marca foi obtida (validada contra a janela classificatória). */
  bestMarkDate?: GameDate;
  /** Posição no ranking mundial da prova (1 = melhor). */
  rankingPosition: number;
}

export interface QualifiedAthlete {
  athleteId: string;
  countryId: string;
  method: QualificationMethod;
}

export interface OlympicQualificationConfig {
  eventId: string;
  /** Vagas por índice mínimo cumprido. */
  standardSlots: number;
  /** Vagas por ranking mundial. */
  rankingSlots: number;
  /** Vagas continentais (garantem representação de continentes). */
  continentalSlots: number;
  /** Convites de universalidade (países ainda sem classificados). */
  universalitySlots: number;
  /** Máximo de atletas por país (0 = sem limite). */
  maxAthletesPerCountry: number;
  /** Índice mínimo; a direção segue `higherIsBetter`. */
  qualificationStandard: number;
  higherIsBetter: boolean;
  /** Início da janela classificatória (marcas fora dela não contam). */
  qualificationStartDate?: GameDate;
  /** Fim da janela classificatória (data dos Jogos). */
  qualificationEndDate?: GameDate;
}

/** Uma marca cumpre o índice classificatório? */
export function meetsStandard(
  mark: number | undefined,
  standard: number,
  higherIsBetter: boolean,
): boolean {
  if (mark === undefined) return false;
  return mark === standard || isBetterMark(mark, standard, higherIsBetter);
}

/**
 * A marca do índice só é válida se foi obtida dentro da janela classificatória
 * (limites inclusivos). Quando a config não define janela, mantém o comportamento
 * anterior (sempre válida).
 */
export function markWithinQualificationWindow(
  markDate: GameDate | undefined,
  config: Pick<OlympicQualificationConfig, 'qualificationStartDate' | 'qualificationEndDate'>,
): boolean {
  if (!config.qualificationStartDate || !config.qualificationEndDate) return true;
  if (!markDate) return false;
  return isDateWithin(markDate, config.qualificationStartDate, config.qualificationEndDate);
}

/**
 * Determina os atletas classificados para uma prova olímpica, em quatro fases —
 * índice, ranking, continental e universalidade — sempre respeitando o limite por
 * país. Cada atleta é classificado uma única vez, pelo primeiro método aplicável.
 */
export class OlympicQualificationService {
  qualify(
    config: OlympicQualificationConfig,
    candidates: QualificationCandidate[],
  ): QualifiedAthlete[] {
    const qualified: QualifiedAthlete[] = [];
    const qualifiedIds = new Set<string>();
    const countryCount = new Map<string, number>();
    const representedCountries = new Set<string>();
    const representedContinents = new Set<string>();

    const byStrength = [...candidates].sort((a, b) => a.rankingPosition - b.rankingPosition);

    const canAdd = (countryId: string): boolean =>
      config.maxAthletesPerCountry === 0 ||
      (countryCount.get(countryId) ?? 0) < config.maxAthletesPerCountry;

    const add = (candidate: QualificationCandidate, method: QualificationMethod): void => {
      qualified.push({ athleteId: candidate.athleteId, countryId: candidate.countryId, method });
      qualifiedIds.add(candidate.athleteId);
      countryCount.set(candidate.countryId, (countryCount.get(candidate.countryId) ?? 0) + 1);
      representedCountries.add(candidate.countryId);
      representedContinents.add(candidate.continentId);
    };

    // 1. Índice mínimo — a marca só conta se cumpre o índice E foi obtida dentro da
    // janela classificatória configurada (validação explícita contra as datas).
    let standardUsed = 0;
    for (const candidate of byStrength) {
      if (standardUsed >= config.standardSlots) break;
      if (qualifiedIds.has(candidate.athleteId)) continue;
      if (!meetsStandard(candidate.bestMark, config.qualificationStandard, config.higherIsBetter)) continue;
      if (!markWithinQualificationWindow(candidate.bestMarkDate, config)) continue;
      if (!canAdd(candidate.countryId)) continue;
      add(candidate, 'STANDARD');
      standardUsed++;
    }

    // 2. Ranking mundial.
    let rankingUsed = 0;
    for (const candidate of byStrength) {
      if (rankingUsed >= config.rankingSlots) break;
      if (qualifiedIds.has(candidate.athleteId) || !canAdd(candidate.countryId)) continue;
      add(candidate, 'RANKING');
      rankingUsed++;
    }

    // 3. Vagas continentais (continentes ainda sem representação).
    let continentalUsed = 0;
    for (const candidate of byStrength) {
      if (continentalUsed >= config.continentalSlots) break;
      if (qualifiedIds.has(candidate.athleteId) || !canAdd(candidate.countryId)) continue;
      if (representedContinents.has(candidate.continentId)) continue;
      add(candidate, 'CONTINENTAL');
      continentalUsed++;
    }

    // 4. Universalidade (países ainda sem classificados).
    let universalityUsed = 0;
    for (const candidate of byStrength) {
      if (universalityUsed >= config.universalitySlots) break;
      if (qualifiedIds.has(candidate.athleteId)) continue;
      if (representedCountries.has(candidate.countryId)) continue;
      add(candidate, 'UNIVERSALITY');
      universalityUsed++;
    }

    return qualified;
  }
}
