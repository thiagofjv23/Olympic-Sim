/**
 * Data do calendário interno do Mundo (ver glossário: Data do jogo → GameDate).
 *
 * Nunca deve ser confundida com uma `Date` real do dispositivo. O calendário do
 * jogo usa meses de comprimento fixo (sem anos bissextos) para manter o avanço de
 * datas simples e determinístico.
 */
export interface GameDate {
  year: number;
  /** 1–12 */
  month: number;
  /** 1–comprimento do mês */
  day: number;
}

/** Comprimento fixo de cada mês do calendário do jogo. */
export const MONTH_LENGTHS: readonly number[] = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];

/** Total de dias em um ano do jogo. */
export const DAYS_PER_YEAR = MONTH_LENGTHS.reduce((sum, days) => sum + days, 0);

export function createGameDate(year: number, month: number, day: number): GameDate {
  if (month < 1 || month > 12) {
    throw new RangeError(`GameDate: mês inválido (${month}).`);
  }
  if (day < 1 || day > MONTH_LENGTHS[month - 1]) {
    throw new RangeError(`GameDate: dia inválido (${day}) para o mês ${month}.`);
  }
  return { year, month, day };
}

/** Dia ordinal desde o início do ano 0 (base para comparação e aritmética). */
export function toOrdinal(date: GameDate): number {
  let daysInPriorMonths = 0;
  for (let m = 0; m < date.month - 1; m++) {
    daysInPriorMonths += MONTH_LENGTHS[m];
  }
  return date.year * DAYS_PER_YEAR + daysInPriorMonths + (date.day - 1);
}

/** Negativo se `a` < `b`, zero se iguais, positivo se `a` > `b`. */
export function compareGameDate(a: GameDate, b: GameDate): number {
  return toOrdinal(a) - toOrdinal(b);
}

/** `date` está dentro do intervalo fechado [start, end] (limites inclusivos). */
export function isDateWithin(date: GameDate, start: GameDate, end: GameDate): boolean {
  return compareGameDate(date, start) >= 0 && compareGameDate(date, end) <= 0;
}

/** Nova data resultante de somar `days` dias (pode ser negativo). */
export function addDays(date: GameDate, days: number): GameDate {
  let remaining = toOrdinal(date) + days;
  if (remaining < 0) {
    throw new RangeError('GameDate: data anterior ao ano 0.');
  }
  const year = Math.floor(remaining / DAYS_PER_YEAR);
  remaining -= year * DAYS_PER_YEAR;
  let month = 1;
  while (remaining >= MONTH_LENGTHS[month - 1]) {
    remaining -= MONTH_LENGTHS[month - 1];
    month++;
  }
  return { year, month, day: remaining + 1 };
}
