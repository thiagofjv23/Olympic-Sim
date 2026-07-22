import type { Athlete, CompetitionGender } from '@/domain/athlete/Athlete';
import type { Country, CountrySportProfile } from '@/domain/country/Country';
import type { RandomGenerator } from '@/domain/simulation/RandomGenerator';
import type { AthleteGenerationConfig } from '@/config/balance/athleteGeneration';
import type { IdFactory } from '@/shared/ids/IdFactory';
import { clamp } from '@/shared/math/clamp';

/** Pedido de geração de uma coorte de atletas. */
export interface CohortRequest {
  country: Country;
  sportId: string;
  gender: CompetitionGender;
  /** Faixa etária dos atletas gerados (inclusiva). */
  ageRange: { min: number; max: number };
}

/** Nível de talento de um atleta, derivado da cauda amostrada. */
export type TalentTier = 'REGULAR' | 'ELITE' | 'GENERATIONAL';

/**
 * Gerador de atletas (ver glossário: Gerador de atletas → AthleteGenerator).
 *
 * Combina a significância do país (população em escala logarítmica, popularidade e
 * infraestrutura do esporte) para definir o volume, e a tradição/investimento para
 * definir a qualidade média. A distribuição usa uma normal para a maioria e caudas
 * para talentos de elite e geracionais.
 */
export class AthleteGenerator {
  constructor(
    private readonly config: AthleteGenerationConfig,
    private readonly ids: IdFactory,
  ) {}

  /** Volume de atletas a gerar para um país/esporte. */
  generationVolume(profile: CountrySportProfile, population: number): number {
    const populationSignificance =
      Math.log10(Math.max(population, 10)) / this.config.populationLogDivisor;
    const raw =
      populationSignificance *
      (profile.sportPopularity / 100) *
      (profile.nationalSportInfrastructure / 100) *
      this.config.globalVolumeFactor;
    return Math.max(Math.round(raw), this.config.minVolumePerCohort);
  }

  /** Qualidade média (0–100) esperada para o país no esporte. */
  averageQuality(country: Country, profile: CountrySportProfile): number {
    const quality =
      this.config.worldBaseQuality +
      (profile.sportTradition - 50) * 0.18 +
      (country.sportsInvestment - 50) * 0.1 +
      (profile.nationalSportInfrastructure - 50) * 0.1 +
      (country.prestige - 50) * 0.05;
    return clamp(quality, 10, 90);
  }

  /** Gera uma coorte completa de atletas para o pedido informado. */
  generateCohort(request: CohortRequest, rng: RandomGenerator): Athlete[] {
    const profile = request.country.sportProfiles.find((p) => p.sportId === request.sportId);
    if (!profile) {
      return [];
    }
    const volume = this.generationVolume(profile, request.country.population);
    const average = this.averageQuality(request.country, profile);

    const athletes: Athlete[] = [];
    for (let i = 0; i < volume; i++) {
      athletes.push(this.generateAthlete(request, average, rng));
    }
    return athletes;
  }

  private generateAthlete(
    request: CohortRequest,
    averageQuality: number,
    rng: RandomGenerator,
  ): Athlete {
    const { tier, truePotential } = this.samplePotential(averageQuality, rng);
    const age = rng.nextInt(request.ageRange.min, request.ageRange.max);

    // Atletas jovens ainda estão longe do potencial; a fração cresce com a idade.
    const maturityFraction = clamp(0.45 + (age - request.ageRange.min) * 0.05, 0.4, 0.85);
    const currentLevel = truePotential * maturityFraction;

    const starFactor = this.sampleStarFactor(tier, rng);
    const id = this.ids.next('athlete');

    return {
      id,
      name: `Atleta ${request.country.id} ${id.split('-')[1]}`,
      countryId: request.country.id,
      sportId: request.sportId,
      gender: request.gender,
      age,
      attributes: {
        experience: clamp(rng.normal(20 + (age - request.ageRange.min) * 4, 8), 0, 100),
        morale: clamp(rng.normal(60, 12), 0, 100),
        consistency: clamp(rng.normal(55, 15), 0, 100),
        condition: clamp(rng.normal(75, 10), 0, 100),
      },
      abilities: {
        primary: this.ability(currentLevel, rng),
        secondary: this.ability(currentLevel, rng),
        tertiary: this.ability(currentLevel, rng),
        quaternary: this.ability(currentLevel, rng),
      },
      // Potencial estimado é uma leitura imperfeita do potencial real.
      estimatedPotential: clamp(truePotential + rng.normal(0, 6), 1, 100),
      hidden: {
        truePotential,
        maturation: this.sampleMaturation(rng),
        longevity: clamp(rng.normal(50, 15), 0, 100),
        ambition: clamp(rng.normal(50, 18), 0, 100),
        starFactor,
      },
    };
  }

  private samplePotential(
    averageQuality: number,
    rng: RandomGenerator,
  ): { tier: TalentTier; truePotential: number } {
    const roll = rng.next();
    if (roll < this.config.generationalChance) {
      return {
        tier: 'GENERATIONAL',
        truePotential: clamp(averageQuality + this.config.generationalBonus + rng.normal(0, 4), 1, 100),
      };
    }
    if (roll < this.config.generationalChance + this.config.eliteChance) {
      return {
        tier: 'ELITE',
        truePotential: clamp(averageQuality + this.config.eliteBonus + rng.normal(0, 5), 1, 100),
      };
    }
    return {
      tier: 'REGULAR',
      truePotential: clamp(rng.normal(averageQuality, this.config.qualitySpread), 1, 100),
    };
  }

  private sampleStarFactor(tier: TalentTier, rng: RandomGenerator): number {
    if (tier === 'GENERATIONAL') {
      return clamp(rng.nextInt(60, 100), 0, 100);
    }
    if (tier === 'ELITE') {
      // A maioria dos atletas de elite não possui o traço Estrela.
      return rng.next() < 0.15 ? clamp(rng.nextInt(40, 70), 0, 100) : 0;
    }
    return 0;
  }

  private sampleMaturation(rng: RandomGenerator): Athlete['hidden']['maturation'] {
    const roll = rng.next();
    if (roll < 0.25) return 'EARLY';
    if (roll < 0.75) return 'NORMAL';
    return 'LATE';
  }

  private ability(currentLevel: number, rng: RandomGenerator): number {
    return clamp(currentLevel + rng.normal(0, 5), 1, 100);
  }
}
