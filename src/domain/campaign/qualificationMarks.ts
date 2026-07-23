import type { OlympicCycleWindow, SeasonBestMark } from '@/domain/campaign/CampaignState';
import { isBetterMark } from '@/domain/records/RecordEntry';
import { isDateWithin } from '@/shared/dates/GameDate';

/** Uma marca conta para a classificação se foi obtida dentro da janela do ciclo. */
export function isMarkWithinWindow(mark: SeasonBestMark, window: OlympicCycleWindow): boolean {
  return isDateWithin(mark.achievedAt, window.startDate, window.endDate);
}

/**
 * Acumula a melhor marca **válida** (dentro da janela) por atleta/prova.
 *
 * Marcas fora da janela são descartadas — uma marca melhor obtida fora da janela
 * nunca substitui uma marca válida obtida dentro dela (a janela é a fonte única).
 */
export function accumulateWindowMarks(
  existing: readonly SeasonBestMark[],
  incoming: readonly SeasonBestMark[],
  window: OlympicCycleWindow,
): SeasonBestMark[] {
  const best = new Map<string, SeasonBestMark>();
  for (const mark of [...existing, ...incoming]) {
    if (!isMarkWithinWindow(mark, window)) continue;
    const key = `${mark.athleteId}:${mark.eventId}`;
    const current = best.get(key);
    if (!current || isBetterMark(mark.value, current.value, mark.higherIsBetter)) {
      best.set(key, mark);
    }
  }
  return [...best.values()];
}
