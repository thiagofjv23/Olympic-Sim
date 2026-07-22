import { GenerateWorldService } from '@/application/services/GenerateWorldService';
import { wrapWorldIntoCampaign, type CampaignState } from '@/domain/campaign/CampaignState';
import { mvpWorldConfig } from '@/config/world/mvpWorldConfig';

/**
 * Cria uma nova campanha a partir de uma seed. O Mundo é gerado uma única vez; os
 * PRNGs nomeados recebem estados iniciais determinísticos derivados da seed.
 */
export function createCampaign(seed: number, name = `Campanha #${seed}`): CampaignState {
  const world = new GenerateWorldService().execute(mvpWorldConfig(seed));
  return wrapWorldIntoCampaign(world, world.clubs[0]?.id ?? '', seed, name);
}
