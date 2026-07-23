import type { AthleteDirective, AthleteParticipation } from '@/domain/campaign/CampaignState';

/**
 * Consulta pura das diretrizes do jogador por atleta. Usada tanto pelo fluxo de
 * avanço (para dirigir a simulação) quanto pela interface (para exibir escolhas).
 */

export function directiveFor(
  directives: readonly AthleteDirective[],
  athleteId: string,
): AthleteDirective | undefined {
  return directives.find((d) => d.athleteId === athleteId);
}

/** Participação do atleta (padrão: competir). */
export function participationOf(
  directives: readonly AthleteDirective[],
  athleteId: string,
): AthleteParticipation {
  return directiveFor(directives, athleteId)?.participation ?? 'COMPETE';
}

/** Prova principal escolhida (ausente = todas as provas do esporte do atleta). */
export function primaryEventOf(
  directives: readonly AthleteDirective[],
  athleteId: string,
): string | undefined {
  return directiveFor(directives, athleteId)?.primaryEventId;
}

/** Treinador designado ao atleta (ausente = nenhum). */
export function coachOf(
  directives: readonly AthleteDirective[],
  athleteId: string,
): string | undefined {
  return directiveFor(directives, athleteId)?.coachId;
}

/**
 * Insere ou atualiza a diretriz de um atleta aplicando `patch`, preservando os
 * demais campos. Retorna um novo array (não muta o original).
 */
export function upsertDirective(
  directives: readonly AthleteDirective[],
  athleteId: string,
  patch: Partial<Omit<AthleteDirective, 'athleteId'>>,
): AthleteDirective[] {
  const existing = directiveFor(directives, athleteId);
  const primaryEventId =
    'primaryEventId' in patch ? patch.primaryEventId : existing?.primaryEventId;
  const coachId = 'coachId' in patch ? patch.coachId : existing?.coachId;
  const participation = patch.participation ?? existing?.participation ?? 'COMPETE';

  // Omite chaves ausentes (undefined) para que o JSON faça round-trip idêntico.
  const merged: AthleteDirective = {
    athleteId,
    participation,
    ...(primaryEventId !== undefined ? { primaryEventId } : {}),
    ...(coachId !== undefined ? { coachId } : {}),
  };
  const others = directives.filter((d) => d.athleteId !== athleteId);
  return [...others, merged];
}
