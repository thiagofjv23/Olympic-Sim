import { describe, expect, it } from 'vitest';
import { AdvanceCampaignSeasonService } from '@/application/campaign/AdvanceCampaignSeasonService';
import { createCampaign } from '@/application/campaign/createCampaign';
import type { CampaignState } from '@/domain/campaign/CampaignState';
import type { QualificationMethod } from '@/domain/olympics/OlympicQualification';
import { OLYMPIC_TEMPLATE_BASE } from '@/config/olympics/olympicConfig';

const service = new AdvanceCampaignSeasonService();

function advance(state: CampaignState, seasons: number): CampaignState {
  let current = state;
  for (let i = 0; i < seasons; i++) current = service.execute(current);
  return current;
}

describe('ciclo olímpico completo', () => {
  it('classifica por todos os métodos, respeita o limite por país e encerra antes dos Jogos', () => {
    // Um ciclo completo = 4 temporadas (anos 1..4 do ciclo).
    const state = advance(createCampaign(2024), 4);
    const q = state.olympicQualification;

    // 7. Classificação encerrada antes dos Jogos; janela do ciclo 0 termina no ano 4.
    expect(q.closed).toBe(true);
    expect(q.window.cycleIndex).toBe(0);
    expect(q.window.startYear).toBe(2);
    expect(q.window.endYear).toBe(4);
    expect(q.ranking.length).toBeGreaterThan(0); // ranking olímpico do ciclo persistido

    // Todos os métodos de classificação aparecem.
    const methods = new Set<QualificationMethod>(
      q.perEvent.flatMap((e) => e.qualified.map((x) => x.method)),
    );
    for (const method of ['STANDARD', 'RANKING', 'CONTINENTAL', 'UNIVERSALITY'] as const) {
      expect(methods).toContain(method);
    }

    // Dados ricos persistidos por prova: índice, limite, classificados e concorrentes.
    for (const event of q.perEvent) {
      expect(event.maxAthletesPerCountry).toBeGreaterThan(0);
      expect(Array.isArray(event.directCompetitors)).toBe(true);

      // Limite por país respeitado.
      const perCountry = new Map<string, number>();
      for (const x of event.qualified) {
        perCountry.set(x.countryId, (perCountry.get(x.countryId) ?? 0) + 1);
      }
      for (const count of perCountry.values()) {
        expect(count).toBeLessThanOrEqual(event.maxAthletesPerCountry);
      }
    }
  });

  it('apenas atletas classificados disputam os Jogos, e há um único Jogos no ciclo', () => {
    const state = advance(createCampaign(2024), 4);
    const q = state.olympicQualification;

    const olympicComps = state.competitions.filter((c) => c.templateId === OLYMPIC_TEMPLATE_BASE.id);
    const olympicEditionIds = new Set(olympicComps.map((c) => c.editionId));
    const olympicResults = state.results.filter((r) => olympicEditionIds.has(r.editionId));
    expect(olympicResults.length).toBeGreaterThan(0);

    const qualifiedByEvent = new Map(
      q.perEvent.map((e) => [e.eventId, new Set(e.qualified.map((x) => x.athleteId))]),
    );
    for (const result of olympicResults) {
      const qualified = qualifiedByEvent.get(result.eventId)!;
      for (const standing of result.standings) {
        expect(qualified.has(standing.athleteId)).toBe(true);
      }
    }

    // Um único Jogos por ciclo, na 4ª temporada (índice 3).
    const olympicSeasons = [...new Set(olympicComps.map((c) => c.seasonNumber))];
    expect(olympicSeasons).toEqual([3]);
  });

  it('duelos classificam sem índice (método STANDARD não se aplica)', () => {
    const state = advance(createCampaign(2024), 4);
    const duel = state.olympicQualification.perEvent.find((e) => e.eventId.startsWith('taekwondo'));
    expect(duel).toBeDefined();
    expect(duel!.qualified.some((q) => q.method === 'STANDARD')).toBe(false);
    expect(duel!.qualified.length).toBeGreaterThan(0); // classifica por ranking/continental/universalidade
  });

  it('inicia um novo ciclo após os Jogos, com reset da classificação e das marcas', () => {
    const afterGames = advance(createCampaign(2024), 4); // fim do ciclo 0
    expect(afterGames.olympicQualification.closed).toBe(true);

    // Processa o ano 1 do novo ciclo (reset da classificação e das marcas).
    const nextCycle = service.execute(afterGames);
    expect(nextCycle.season.seasonNumber).toBe(5);
    expect(nextCycle.olympicQualification.closed).toBe(false);
    expect(nextCycle.olympicQualification.cycleIndex).toBe(1);
    expect(nextCycle.olympicQualification.perEvent).toHaveLength(0);
    expect(nextCycle.qualificationMarks).toHaveLength(0);
    expect(nextCycle.olympicQualification.window.endYear).toBe(8);
  });

  it('não há Jogos fora do ano 4 (nenhum Jogos nas 3 primeiras temporadas)', () => {
    const state = advance(createCampaign(2024), 3); // anos 1..3
    const olympic = state.competitions.filter((c) => c.templateId === OLYMPIC_TEMPLATE_BASE.id);
    expect(olympic).toHaveLength(0);
  });

  it('gera notificações de classificação para o clube do jogador', () => {
    // Seed determinística em que o clube inicial exercita os três tipos, inclusive o
    // limite do país (a progressão sensível à especialidade do treinador desloca quem
    // classifica; 2025 mantém entrada na zona, confirmação e limite do país).
    const state = advance(createCampaign(2025), 4);
    const kinds = new Set(state.notifications.map((n) => n.kind));
    expect(kinds).toContain('QUALIFICATION_ZONE_IN');
    expect(kinds).toContain('QUALIFICATION_CONFIRMED');
    expect(kinds).toContain('COUNTRY_LIMIT');
  });
});
