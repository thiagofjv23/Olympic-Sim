import type { Athlete } from '@/domain/athlete/Athlete';
import type { BracketMatchup, CompetitionStanding } from '@/domain/competition/CompetitionEdition';
import type { SportEvent } from '@/domain/competition/SportEvent';
import { DuelEngine } from '@/domain/simulation/engines/DuelEngine';
import type { RandomGenerator } from '@/domain/simulation/RandomGenerator';
import type { SimulationContext } from '@/domain/simulation/formulas/performance';

/**
 * Formato eliminatório (mata-mata) sobre o Motor de duelo.
 *
 * Os atletas devem chegar pré-ordenados por força (melhor cabeça de chave
 * primeiro). Cabeças de chave mais fortes recebem os byes quando o número de
 * participantes não é potência de dois. As colocações finais são atribuídas pela
 * fase em que cada atleta foi eliminado.
 */
export class KnockoutFormat {
  private readonly duelEngine = new DuelEngine();

  run(
    event: SportEvent,
    seededAthletes: Athlete[],
    context: SimulationContext,
    rng: RandomGenerator,
  ): { standings: CompetitionStanding[]; bracket: BracketMatchup[] } {
    const positions = new Map<string, number>();
    const bracket: BracketMatchup[] = [];

    if (seededAthletes.length === 0) {
      return { standings: [], bracket };
    }

    const seedIndex = new Map(seededAthletes.map((a, i) => [a.id, i]));
    let current: (Athlete | null)[] = padToPowerOfTwo(seededAthletes);
    let round = 1;

    while (current.length > 1) {
      const size = current.length;
      const winners: Athlete[] = [];

      for (let i = 0; i < size / 2; i++) {
        const a = current[i];
        const b = current[size - 1 - i];

        if (a && b) {
          const duel = this.duelEngine.simulate(event, a, b, context, rng);
          const winnerId = duel.winnerId ?? a.id; // desempate: melhor cabeça de chave avança
          const winner = winnerId === a.id ? a : b;
          const loser = winnerId === a.id ? b : a;
          positions.set(loser.id, size / 2 + 1);
          bracket.push({ round, athleteAId: a.id, athleteBId: b.id, winnerId });
          winners.push(winner);
        } else if (a) {
          winners.push(a); // bye
        } else if (b) {
          winners.push(b);
        }
      }

      current = winners;
      round++;
    }

    const champion = current[0];
    if (champion) {
      positions.set(champion.id, 1);
    }

    const standings = seededAthletes
      .map<CompetitionStanding>((athlete) => ({
        position: positions.get(athlete.id) ?? seededAthletes.length,
        athleteId: athlete.id,
        countryId: athlete.countryId,
      }))
      .sort(
        (x, y) =>
          x.position - y.position ||
          (seedIndex.get(x.athleteId) ?? 0) - (seedIndex.get(y.athleteId) ?? 0),
      );

    return { standings, bracket };
  }
}

/** Preenche a chave até a próxima potência de dois com byes (`null`) ao final. */
function padToPowerOfTwo(athletes: Athlete[]): (Athlete | null)[] {
  let size = 1;
  while (size < athletes.length) {
    size *= 2;
  }
  const slots: (Athlete | null)[] = [...athletes];
  while (slots.length < size) {
    slots.push(null);
  }
  return slots;
}
