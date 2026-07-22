/**
 * Esportes do MVP (configuração).
 *
 * Conjunto reduzido escolhido para exercitar os quatro motores de simulação.
 */
export interface SportConfig {
  id: string;
  name: string;
}

export const MVP_SPORTS: readonly SportConfig[] = [
  { id: 'athletics', name: 'Atletismo' },
  { id: 'swimming', name: 'Natação' },
  { id: 'taekwondo', name: 'Taekwondo' },
  { id: 'archery', name: 'Tiro com Arco' },
];
