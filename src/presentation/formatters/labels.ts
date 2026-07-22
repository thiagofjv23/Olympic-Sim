import type { FinancialCategory } from '@/domain/campaign/CampaignState';
import type { FacilityKind } from '@/config/balance/facilities';
import { MVP_COUNTRIES } from '@/config/countries/mvpCountries';
import { eventById } from '@/config/events/mvpEvents';
import { MVP_SPORTS } from '@/config/sports/mvpSports';

/** Formatação de rótulos e valores para a interface (sem regras de jogo). */

export function formatCurrency(value: number): string {
  return Math.round(value).toLocaleString('pt-BR');
}

export function countryName(countryId: string): string {
  return MVP_COUNTRIES.find((c) => c.id === countryId)?.name ?? countryId;
}

export function sportName(sportId: string): string {
  return MVP_SPORTS.find((s) => s.id === sportId)?.name ?? sportId;
}

export function eventLabel(eventId: string): string {
  const event = eventById(eventId);
  if (!event) return eventId;
  const gender = event.gender === 'MALE' ? 'M' : 'F';
  return `${sportName(event.sportId)} · ${event.disciplineId} (${gender})`;
}

const FACILITY_LABELS: Record<FacilityKind, string> = {
  training: 'Treinamento',
  recovery: 'Recuperação',
  recruitment: 'Recrutamento',
};

export function facilityLabel(facility: FacilityKind): string {
  return FACILITY_LABELS[facility];
}

const CATEGORY_LABELS: Record<FinancialCategory, string> = {
  SPONSORSHIP: 'Patrocínio',
  PAYROLL: 'Salários',
  MAINTENANCE: 'Manutenção',
  ENTRY_FEES: 'Inscrições',
  TRAVEL: 'Viagens',
  PRIZE_MONEY: 'Premiações',
  TRANSFER: 'Transferências',
  FACILITY_UPGRADE: 'Melhorias',
  COACH_FEE: 'Contratação de treinador',
  SIGNING_BONUS: 'Bônus de assinatura',
  RELEASE_PENALTY: 'Multa de rescisão',
};

export function categoryLabel(category: FinancialCategory): string {
  return CATEGORY_LABELS[category];
}
