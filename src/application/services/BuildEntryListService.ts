import type { Athlete } from '@/domain/athlete/Athlete';
import type { CompetitionEntry } from '@/domain/competition/CompetitionEdition';
import type { CompetitionTemplate } from '@/domain/competition/CompetitionTemplate';
import type { SportEvent } from '@/domain/competition/SportEvent';
import { technicalStrength } from '@/domain/simulation/formulas/performance';

/**
 * Monta a lista de inscritos de uma prova por mérito.
 *
 * Seleciona os atletas do esporte/gênero da prova ordenados por Força técnica,
 * respeitando o limite por país e o número máximo de participantes do template.
 */
export class BuildEntryListService {
  execute(
    athletes: Athlete[],
    event: SportEvent,
    template: CompetitionTemplate,
  ): CompetitionEntry[] {
    const ranked = athletes
      .filter((a) => a.sportId === event.sportId && a.gender === event.gender)
      .sort(
        (a, b) =>
          technicalStrength(b.abilities, event.weights) -
          technicalStrength(a.abilities, event.weights),
      );

    const perCountry = new Map<string, number>();
    const entries: CompetitionEntry[] = [];

    for (const athlete of ranked) {
      if (entries.length >= template.maxParticipants) break;

      if (template.maxAthletesPerCountry > 0) {
        const used = perCountry.get(athlete.countryId) ?? 0;
        if (used >= template.maxAthletesPerCountry) continue;
        perCountry.set(athlete.countryId, used + 1);
      }

      entries.push({ athleteId: athlete.id, countryId: athlete.countryId });
    }

    return entries;
  }
}
