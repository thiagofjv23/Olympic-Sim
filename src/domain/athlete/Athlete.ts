/**
 * Modelo de Atleta (ver glossário: Atleta, Atributo universal, Atributo esportivo).
 *
 * O gênero é uma característica da entidade, nunca um valor numérico.
 */

export type CompetitionGender = 'MALE' | 'FEMALE';

/** Curva de maturação: define quando e com que velocidade o atleta se desenvolve. */
export type MaturationCurve = 'EARLY' | 'NORMAL' | 'LATE';

/**
 * Atributos universais visíveis ao jogador, na escala 0–100.
 *
 * A Idade fica fora desta estrutura por ser medida em anos, não em 0–100.
 */
export interface UniversalAttributes {
  /** Vivência competitiva; reduz erros em competições importantes. */
  experience: number;
  /** Estado emocional atual; modifica desempenho e desenvolvimento. */
  morale: number;
  /** Constância: quanto menor, maior a variação aleatória dos resultados. */
  consistency: number;
  /** Estado físico momentâneo. */
  condition: number;
}

/**
 * Aptidão esportiva em posições genéricas.
 *
 * Cada Prova mapeia nomes específicos (velocidade, força, técnica, ...) para estas
 * quatro posições através dos seus pesos de atributo. Escala 0–100.
 */
export interface SportAbilities {
  primary: number;
  secondary: number;
  tertiary: number;
  quaternary: number;
}

/** Atributos ocultos ao jogador (ver glossário: Potencial real, Estrela, ...). */
export interface HiddenAttributes {
  /** Limite aproximado de desenvolvimento. */
  truePotential: number;
  maturation: MaturationCurve;
  /** Tendência de manter desempenho por mais tempo. */
  longevity: number;
  /** Influencia objetivos, contratos e decisões de carreira. */
  ambition: number;
  /**
   * Traço Estrela (0–100): raríssimo e alto apenas em fenômenos. Protege contra
   * pressão e azar e permite atuações excepcionais. Não substitui a técnica.
   */
  starFactor: number;
}

export interface Athlete {
  id: string;
  name: string;
  countryId: string;
  clubId?: string;
  /** Esporte de especialidade do atleta (ver glossário: Especialidade). */
  sportId: string;
  gender: CompetitionGender;
  age: number;
  attributes: UniversalAttributes;
  abilities: SportAbilities;
  /** Avaliação imperfeita do Potencial real, exibida ao jogador. */
  estimatedPotential: number;
  hidden: HiddenAttributes;
}
