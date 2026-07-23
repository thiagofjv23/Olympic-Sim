import { GenerateWorldService } from '@/application/services/GenerateWorldService';
import { wrapWorldIntoCampaign, type CampaignState } from '@/domain/campaign/CampaignState';
import type { Coach } from '@/domain/coach/Coach';
import type { World } from '@/domain/world/World';
import { SeededRandomGenerator } from '@/domain/simulation/RandomGenerator';
import { clamp } from '@/shared/math/clamp';
import { FREE_AGENT_COACH_POOL, INITIAL_PLAYER_CONTRACT_SEASONS } from '@/config/balance/campaign';
import { MVP_SPORTS } from '@/config/sports/mvpSports';
import { mvpWorldConfig } from '@/config/world/mvpWorldConfig';

/** Sal do PRNG do mercado inicial de treinadores (separado da geração do Mundo). */
const FREE_AGENT_SALT = 0x5f5f5f5f;

/**
 * Gera treinadores agentes livres (sem clube) para o mercado inicial. Usa um PRNG
 * dedicado, derivado da seed, para **não** perturbar a sequência determinística da
 * geração do Mundo. Cada treinador tem uma especialidade esportiva.
 */
function generateFreeAgentCoaches(seed: number, count: number): Coach[] {
  const rng = new SeededRandomGenerator((seed ^ FREE_AGENT_SALT) >>> 0);
  const coaches: Coach[] = [];
  for (let i = 0; i < count; i++) {
    const sport = MVP_SPORTS[rng.nextInt(0, MVP_SPORTS.length - 1)];
    const quality = clamp(rng.normal(55, 15), 20, 95);
    coaches.push({
      id: `coach-free-${i + 1}`,
      name: `Treinador Livre ${i + 1}`,
      clubId: undefined,
      sportId: sport.id,
      coachingQuality: quality,
      youthDevelopment: clamp(quality + rng.normal(0, 12), 10, 100),
      eliteDevelopment: clamp(quality + rng.normal(0, 12), 10, 100),
      motivation: clamp(quality + rng.normal(0, 15), 10, 100),
      reputation: clamp(quality + rng.normal(0, 12), 10, 100),
    });
  }
  return coaches;
}

/** Gera o Mundo de uma campanha (com o mercado inicial de treinadores livres). */
export function generateCampaignWorld(seed: number): World {
  const world = new GenerateWorldService().execute(mvpWorldConfig(seed));
  return {
    ...world,
    coaches: [...world.coaches, ...generateFreeAgentCoaches(seed, FREE_AGENT_COACH_POOL)],
  };
}

/** Resumo de um clube selecionável na criação de campanha (visível ao jogador). */
export interface SelectableClub {
  clubId: string;
  name: string;
  countryId: string;
  prestige: number;
  budget: number;
  facilities: { training: number; recovery: number; recruitment: number };
  coachName?: string;
  rosterSize: number;
}

/** Lista os clubes que o jogador pode assumir, com o que ele deve ver antes de confirmar. */
export function selectableClubs(world: World): SelectableClub[] {
  return world.clubs.map((club) => {
    const coach = world.coaches.find((c) => c.clubId === club.id);
    return {
      clubId: club.id,
      name: club.name,
      countryId: club.countryId,
      prestige: club.prestige,
      budget: club.financialReserve,
      facilities: { ...club.facilities },
      coachName: coach?.name,
      rosterSize: world.athletes.filter((a) => a.clubId === club.id).length,
    };
  });
}

/**
 * Cria uma nova campanha a partir de uma seed. O Mundo é gerado uma única vez; os
 * PRNGs nomeados recebem estados iniciais determinísticos derivados da seed.
 *
 * O clube controlado é escolhido pelo jogador (`clubId`); quando omitido, usa-se o
 * primeiro clube apenas como marcador inicial (a interface exige escolha explícita).
 */
export function createCampaign(
  seed: number,
  name = `Campanha #${seed}`,
  clubId?: string,
): CampaignState {
  const world = generateCampaignWorld(seed);
  const playerClubId = clubId ?? world.clubs[0]?.id ?? '';
  const worldWithStableInitialContracts: World = {
    ...world,
    contracts: world.contracts.map((contract) =>
      contract.clubId === playerClubId
        ? { ...contract, seasonsRemaining: Math.max(contract.seasonsRemaining, INITIAL_PLAYER_CONTRACT_SEASONS) }
        : contract,
    ),
  };
  return wrapWorldIntoCampaign(worldWithStableInitialContracts, playerClubId, seed, name);
}
