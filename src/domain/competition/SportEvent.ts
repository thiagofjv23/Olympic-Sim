import type { CompetitionGender } from '@/domain/athlete/Athlete';

/** Tipo de motor que executa a disputa de uma Prova. */
export type SimulationEngineKind = 'RACE' | 'MARK' | 'DUEL';

/**
 * Pesos de atributo de uma Prova. Devem somar 1 para que a Força técnica
 * permaneça na mesma escala das aptidões (0–100).
 */
export interface AttributeWeights {
  primary: number;
  secondary: number;
  tertiary: number;
  quaternary: number;
}

/** Conversão de Desempenho final em tempo (Motor de corrida). */
export interface RaceConversion {
  /** Tempo, em segundos, correspondente a desempenho zero. */
  referenceTime: number;
  /** Quantos segundos cada ponto de desempenho subtrai do tempo. */
  conversionFactor: number;
  /** Penalidade média de reação/largada, em segundos. */
  reactionPenalty: number;
}

/** Conversão de Desempenho final em marca (Motor de marca). */
export interface MarkConversion {
  /** Marca correspondente a desempenho zero, na unidade da Prova. */
  referenceMark: number;
  /** Quanto cada ponto de desempenho adiciona à marca. */
  conversionFactor: number;
  /** Número de tentativas; a melhor marca válida é o resultado. */
  attempts: number;
  /** Se `true`, maior é melhor (distância/altura); se `false`, menor é melhor. */
  higherIsBetter: boolean;
}

/** Configuração do Motor de duelo. */
export interface DuelConfig {
  /** Número de períodos/rounds do confronto. */
  rounds: number;
}

/**
 * Prova esportiva específica (ver glossário: Prova → Event / SportEvent).
 *
 * Reúne os pesos de atributo e os parâmetros de conversão do motor apropriado.
 */
export interface SportEvent {
  id: string;
  sportId: string;
  disciplineId: string;
  gender: CompetitionGender;
  engine: SimulationEngineKind;
  weights: AttributeWeights;
  /** Unidade do resultado (ex.: "s", "m"). */
  unit: string;
  race?: RaceConversion;
  mark?: MarkConversion;
  duel?: DuelConfig;
}

/** Se a prova produz uma marca mensurável comparável a recordes (corrida ou marca). */
export function producesMeasurableResult(event: SportEvent): boolean {
  return event.engine === 'RACE' || event.engine === 'MARK';
}

/** Direção da prova: `true` quando maior é melhor (marcas), `false` para tempos. */
export function higherIsBetterFor(event: SportEvent): boolean {
  if (event.engine === 'MARK' && event.mark) return event.mark.higherIsBetter;
  return false; // corridas: menor tempo é melhor
}
