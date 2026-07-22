import type { Continent, Country } from '@/domain/country/Country';

/**
 * Continentes e países do MVP (configuração).
 *
 * Seis países em quatro continentes, com perfis esportivos diferentes para produzir
 * especializações nacionais reconhecíveis (ver visão, seção "Especialização nacional").
 * Os ids são estáveis para facilitar leitura e referências.
 */

export const MVP_CONTINENTS: readonly Continent[] = [
  { id: 'america', name: 'América' },
  { id: 'europe', name: 'Europa' },
  { id: 'asia', name: 'Ásia' },
  { id: 'africa', name: 'África' },
];

export const MVP_COUNTRIES: readonly Country[] = [
  {
    id: 'BRA',
    name: 'Brasil',
    continentId: 'america',
    population: 215_000_000,
    wealth: 55,
    sportsInvestment: 55,
    prestige: 60,
    sportProfiles: [
      { sportId: 'athletics', sportPopularity: 70, sportTradition: 60, nationalSportInfrastructure: 60, competitiveness: 62 },
      { sportId: 'swimming', sportPopularity: 65, sportTradition: 65, nationalSportInfrastructure: 62, competitiveness: 66 },
      { sportId: 'taekwondo', sportPopularity: 45, sportTradition: 50, nationalSportInfrastructure: 50, competitiveness: 52 },
      { sportId: 'archery', sportPopularity: 30, sportTradition: 35, nationalSportInfrastructure: 40, competitiveness: 38 },
    ],
  },
  {
    id: 'USA',
    name: 'Estados Unidos',
    continentId: 'america',
    population: 335_000_000,
    wealth: 85,
    sportsInvestment: 85,
    prestige: 88,
    sportProfiles: [
      { sportId: 'athletics', sportPopularity: 80, sportTradition: 88, nationalSportInfrastructure: 88, competitiveness: 90 },
      { sportId: 'swimming', sportPopularity: 82, sportTradition: 90, nationalSportInfrastructure: 90, competitiveness: 92 },
      { sportId: 'taekwondo', sportPopularity: 40, sportTradition: 45, nationalSportInfrastructure: 65, competitiveness: 55 },
      { sportId: 'archery', sportPopularity: 45, sportTradition: 55, nationalSportInfrastructure: 70, competitiveness: 62 },
    ],
  },
  {
    id: 'GER',
    name: 'Alemanha',
    continentId: 'europe',
    population: 84_000_000,
    wealth: 80,
    sportsInvestment: 78,
    prestige: 80,
    sportProfiles: [
      { sportId: 'athletics', sportPopularity: 68, sportTradition: 78, nationalSportInfrastructure: 82, competitiveness: 78 },
      { sportId: 'swimming', sportPopularity: 66, sportTradition: 74, nationalSportInfrastructure: 80, competitiveness: 74 },
      { sportId: 'taekwondo', sportPopularity: 42, sportTradition: 50, nationalSportInfrastructure: 68, competitiveness: 56 },
      { sportId: 'archery', sportPopularity: 48, sportTradition: 60, nationalSportInfrastructure: 72, competitiveness: 64 },
    ],
  },
  {
    id: 'KOR',
    name: 'Coreia do Sul',
    continentId: 'asia',
    population: 52_000_000,
    wealth: 75,
    sportsInvestment: 72,
    prestige: 74,
    sportProfiles: [
      { sportId: 'athletics', sportPopularity: 50, sportTradition: 52, nationalSportInfrastructure: 68, competitiveness: 58 },
      { sportId: 'swimming', sportPopularity: 55, sportTradition: 58, nationalSportInfrastructure: 70, competitiveness: 62 },
      { sportId: 'taekwondo', sportPopularity: 90, sportTradition: 95, nationalSportInfrastructure: 88, competitiveness: 94 },
      { sportId: 'archery', sportPopularity: 85, sportTradition: 95, nationalSportInfrastructure: 90, competitiveness: 95 },
    ],
  },
  {
    id: 'JPN',
    name: 'Japão',
    continentId: 'asia',
    population: 124_000_000,
    wealth: 82,
    sportsInvestment: 76,
    prestige: 79,
    sportProfiles: [
      { sportId: 'athletics', sportPopularity: 62, sportTradition: 66, nationalSportInfrastructure: 80, competitiveness: 70 },
      { sportId: 'swimming', sportPopularity: 70, sportTradition: 78, nationalSportInfrastructure: 84, competitiveness: 80 },
      { sportId: 'taekwondo', sportPopularity: 48, sportTradition: 55, nationalSportInfrastructure: 72, competitiveness: 60 },
      { sportId: 'archery', sportPopularity: 55, sportTradition: 70, nationalSportInfrastructure: 76, competitiveness: 68 },
    ],
  },
  {
    id: 'KEN',
    name: 'Quênia',
    continentId: 'africa',
    population: 55_000_000,
    wealth: 30,
    sportsInvestment: 40,
    prestige: 55,
    sportProfiles: [
      { sportId: 'athletics', sportPopularity: 85, sportTradition: 92, nationalSportInfrastructure: 55, competitiveness: 88 },
      { sportId: 'swimming', sportPopularity: 25, sportTradition: 25, nationalSportInfrastructure: 30, competitiveness: 28 },
      { sportId: 'taekwondo', sportPopularity: 30, sportTradition: 32, nationalSportInfrastructure: 35, competitiveness: 34 },
      { sportId: 'archery', sportPopularity: 20, sportTradition: 22, nationalSportInfrastructure: 28, competitiveness: 25 },
    ],
  },
];
