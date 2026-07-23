import type { Athlete, CompetitionGender } from '@/domain/athlete/Athlete';
import type { AthleteParticipation } from '@/domain/campaign/CampaignState';
import type { GameDate } from '@/shared/dates/GameDate';

/**
 * Retrato anual do estado **visível** de um atleta ao fim de uma temporada, para a
 * campanha mostrar como cada atleta se desenvolveu ou declinou (ver glossário:
 * Retrato anual do atleta → AthleteSeasonSnapshot).
 *
 * É um DTO voltado à interface: contém apenas o que o jogador pode conhecer. Nunca
 * inclui atributos ocultos (`truePotential`, `starFactor`, maturação, longevidade,
 * ambição).
 */
export interface AthleteSeasonSnapshot {
  athleteId: string;
  /** Número da temporada encerrada (0-based). */
  season: number;
  /** Ano-calendário ao fim da temporada. */
  year: number;
  age: number;
  gender: CompetitionGender;
  clubId?: string;
  /** Treinador responsável pelo desenvolvimento nessa temporada, quando houver. */
  coachId?: string;
  sportId: string;
  /** Prova principal escolhida (quando o jogador definiu uma). */
  primaryEventId?: string;
  abilities: {
    primary: number;
    secondary: number;
    tertiary: number;
    quaternary: number;
  };
  visibleAttributes: {
    experience: number;
    morale: number;
    consistency: number;
    condition: number;
  };
  estimatedPotential: number;
  directive: AthleteParticipation;
  /** O atleta se aposentou nesta temporada (último retrato da carreira)? */
  retiredThisSeason: boolean;
  createdAtGameDate: GameDate;
}

/** Contexto da temporada encerrada, resolvido a partir do estado da campanha. */
export interface SnapshotContext {
  season: number;
  year: number;
  createdAtGameDate: GameDate;
  coachId?: string;
  primaryEventId?: string;
  directive: AthleteParticipation;
  retiredThisSeason: boolean;
}

/**
 * Constrói o retrato anual a partir de um atleta **já progredido** e do contexto da
 * temporada. Copia apenas campos visíveis — os ocultos ficam de fora por construção.
 */
export function buildAthleteSnapshot(
  athlete: Athlete,
  context: SnapshotContext,
): AthleteSeasonSnapshot {
  return {
    athleteId: athlete.id,
    season: context.season,
    year: context.year,
    age: athlete.age,
    gender: athlete.gender,
    ...(athlete.clubId !== undefined ? { clubId: athlete.clubId } : {}),
    ...(context.coachId !== undefined ? { coachId: context.coachId } : {}),
    sportId: athlete.sportId,
    ...(context.primaryEventId !== undefined ? { primaryEventId: context.primaryEventId } : {}),
    abilities: {
      primary: athlete.abilities.primary,
      secondary: athlete.abilities.secondary,
      tertiary: athlete.abilities.tertiary,
      quaternary: athlete.abilities.quaternary,
    },
    visibleAttributes: {
      experience: athlete.attributes.experience,
      morale: athlete.attributes.morale,
      consistency: athlete.attributes.consistency,
      condition: athlete.attributes.condition,
    },
    estimatedPotential: athlete.estimatedPotential,
    directive: context.directive,
    retiredThisSeason: context.retiredThisSeason,
    createdAtGameDate: context.createdAtGameDate,
  };
}

/** Diferença entre dois retratos (`later − earlier`), calculada sob demanda. */
export interface SnapshotDelta {
  fromSeason: number;
  toSeason: number;
  abilities: { primary: number; secondary: number; tertiary: number; quaternary: number };
  visibleAttributes: {
    experience: number;
    morale: number;
    consistency: number;
    condition: number;
  };
  estimatedPotential: number;
}

/**
 * Calcula a evolução entre dois retratos a partir dos próprios snapshots (regra: a
 * diferença é derivada, nunca armazenada em duplicidade).
 */
export function diffSnapshots(
  earlier: AthleteSeasonSnapshot,
  later: AthleteSeasonSnapshot,
): SnapshotDelta {
  return {
    fromSeason: earlier.season,
    toSeason: later.season,
    abilities: {
      primary: later.abilities.primary - earlier.abilities.primary,
      secondary: later.abilities.secondary - earlier.abilities.secondary,
      tertiary: later.abilities.tertiary - earlier.abilities.tertiary,
      quaternary: later.abilities.quaternary - earlier.abilities.quaternary,
    },
    visibleAttributes: {
      experience: later.visibleAttributes.experience - earlier.visibleAttributes.experience,
      morale: later.visibleAttributes.morale - earlier.visibleAttributes.morale,
      consistency: later.visibleAttributes.consistency - earlier.visibleAttributes.consistency,
      condition: later.visibleAttributes.condition - earlier.visibleAttributes.condition,
    },
    estimatedPotential: later.estimatedPotential - earlier.estimatedPotential,
  };
}
