import type { Athlete, CompetitionGender } from '@/domain/athlete/Athlete';

/**
 * Filtros do mercado de atletas (ver visão, seção 17). Todos os critérios são
 * opcionais e combinados por E lógico. O `valor` usa o valor de mercado (um número
 * derivado) e o `potencial estimado` é o visível — nenhum atributo oculto é exposto.
 */
export interface MarketFilters {
  sportId?: string;
  gender?: CompetitionGender;
  countryId?: string;
  minAge?: number;
  maxAge?: number;
  minValue?: number;
  maxValue?: number;
  minEstimatedPotential?: number;
}

/** Aplica os filtros a uma lista de atletas; `valueOf` fornece o valor de mercado. */
export function filterAthletes(
  athletes: readonly Athlete[],
  filters: MarketFilters,
  valueOf: (athlete: Athlete) => number,
): Athlete[] {
  return athletes.filter((a) => {
    if (filters.sportId && a.sportId !== filters.sportId) return false;
    if (filters.gender && a.gender !== filters.gender) return false;
    if (filters.countryId && a.countryId !== filters.countryId) return false;
    if (filters.minAge !== undefined && a.age < filters.minAge) return false;
    if (filters.maxAge !== undefined && a.age > filters.maxAge) return false;
    if (filters.minEstimatedPotential !== undefined && a.estimatedPotential < filters.minEstimatedPotential) {
      return false;
    }
    if (filters.minValue !== undefined || filters.maxValue !== undefined) {
      const value = valueOf(a);
      if (filters.minValue !== undefined && value < filters.minValue) return false;
      if (filters.maxValue !== undefined && value > filters.maxValue) return false;
    }
    return true;
  });
}
