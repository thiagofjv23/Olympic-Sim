<script setup lang="ts">
import { computed, reactive, ref } from 'vue';
import { useGameStore } from '@/app/stores/gameStore';
import AbilityBar from '@/presentation/components/AbilityBar.vue';
import type { MarketFilters } from '@/domain/market/MarketFilter';
import type { FacilityKind } from '@/config/balance/facilities';
import { eventsOf } from '@/config/events/mvpEvents';
import { MVP_SPORTS } from '@/config/sports/mvpSports';
import {
  categoryLabel,
  countryName,
  eventLabel,
  facilityLabel,
  formatCurrency,
  sportName,
} from '@/presentation/formatters/labels';

type Tab = 'roster' | 'coaches' | 'facilities' | 'finances' | 'market';

const game = useGameStore();
const tab = ref<Tab>('roster');
const expandedId = ref<string | null>(null);
const error = ref('');

const tabs: { id: Tab; label: string }[] = [
  { id: 'roster', label: 'Elenco' },
  { id: 'coaches', label: 'Treinadores' },
  { id: 'facilities', label: 'Instalações' },
  { id: 'market', label: 'Mercado' },
  { id: 'finances', label: 'Finanças' },
];

/** Executa uma ação de gestão, exibindo a mensagem de erro de validação, se houver. */
function run(action: () => void): void {
  try {
    error.value = '';
    action();
  } catch (e) {
    error.value = e instanceof Error ? e.message : 'Ação inválida.';
  }
}

function toggle(id: string): void {
  expandedId.value = expandedId.value === id ? null : id;
}

// --- Elenco ---
const club = computed(() => game.playerClub);

function eventsForAthlete(athleteId: string) {
  const athlete = game.roster.find((a) => a.id === athleteId);
  return athlete ? eventsOf(athlete.sportId, athlete.gender) : [];
}

function primaryEventValue(athleteId: string): string {
  return game.directive(athleteId)?.primaryEventId ?? '';
}
function onPrimaryEvent(athleteId: string, value: string): void {
  run(() => game.setPrimaryEvent(athleteId, value || undefined));
}

function coachValue(athleteId: string): string {
  return game.directive(athleteId)?.coachId ?? '';
}
function onAssignCoach(athleteId: string, value: string): void {
  run(() => game.assignCoach(athleteId, value || undefined));
}

function participation(athleteId: string): string {
  return game.directive(athleteId)?.participation ?? 'COMPETE';
}
function setParticipation(athleteId: string, value: 'COMPETE' | 'REST'): void {
  run(() => game.setParticipation(athleteId, value));
}

/** Variação da aptidão primária de uma temporada para a anterior (derivada dos retratos). */
function primaryTrend(athleteId: string, season: number): number | null {
  const deltas = game.athleteEvolution(athleteId);
  const delta = deltas.find((d) => d.toSeason === season);
  return delta ? delta.abilities.primary : null;
}

// --- Instalações ---
function upgrade(facility: FacilityKind): void {
  run(() => game.startFacilityUpgrade(facility));
}

// --- Mercado ---
const sports = MVP_SPORTS;
const filters = reactive<{ sportId: string; countryId: string; maxAge: string; minEstimatedPotential: string }>(
  { sportId: '', countryId: '', maxAge: '', minEstimatedPotential: '' },
);

const marketFilters = computed<MarketFilters>(() => ({
  sportId: filters.sportId || undefined,
  countryId: filters.countryId || undefined,
  maxAge: filters.maxAge ? Number(filters.maxAge) : undefined,
  minEstimatedPotential: filters.minEstimatedPotential ? Number(filters.minEstimatedPotential) : undefined,
}));

const filteredFreeAgents = computed(() => game.filterFreeAgents(marketFilters.value).slice(0, 30));
const filteredContractedAthletes = computed(() =>
  game.filterApproachableAthletes(marketFilters.value).filter((athlete) => !!athlete.clubId).slice(0, 30),
);
const employedCoaches = computed(() =>
  game.world.coaches.filter((coach) => coach.clubId && coach.clubId !== game.playerClubId).slice(0, 24),
);
const offerFees = reactive<Record<string, number | undefined>>({});
const offerSalaries = reactive<Record<string, number | undefined>>({});
const offerSeasons = reactive<Record<string, number | undefined>>({});
const incomingCounters = reactive<Record<string, number | undefined>>({});

/** Países presentes no mundo (para o filtro), sem repetição. */
const countries = computed(() => [...new Set(game.world.athletes.map((a) => a.countryId))].sort());

function acceptableSalary(athleteId: string): number {
  return game.previewAthleteSigning(athleteId).expectedSalary;
}

function signAthlete(athleteId: string): void {
  proposeForAthlete(athleteId);
}
function buyAthlete(athleteId: string): void {
  proposeForAthlete(athleteId);
}
function proposeForAthlete(athleteId: string): void {
  const preview = game.previewTransferOffer(athleteId);
  run(() => game.submitTransferOffer(
    athleteId,
    offerFees[athleteId] ?? preview.suggestedFee,
    {
      salary: offerSalaries[athleteId] ?? preview.expectedSalary,
      seasons: offerSeasons[athleteId] ?? 3,
    },
  ));
}
function offerAthleteName(athleteId: string): string {
  return game.world.athletes.find((athlete) => athlete.id === athleteId)?.name ?? athleteId;
}
function offerClubName(clubId: string | undefined): string {
  return game.world.clubs.find((club) => club.id === clubId)?.name ?? 'Agente livre';
}
function renewAthlete(athleteId: string): void {
  run(() => game.renewAthlete(athleteId));
}
function listAthlete(athleteId: string): void {
  run(() => game.listAthleteForTransfer(athleteId));
}
function unlistAthlete(athleteId: string): void {
  run(() => game.unlistAthlete(athleteId));
}
function releaseAthlete(athleteId: string): void {
  run(() => game.releaseAthlete(athleteId));
}

function coachHireSalary(coachId: string): number {
  return game.previewCoachHire(coachId).expectedSalary;
}
</script>

<template>
  <section>
    <h1>{{ club?.name ?? 'Clube' }}</h1>
    <p
      v-if="club"
      class="subtitle"
    >
      Prestígio {{ Math.round(club.prestige) }} · reserva
      {{ formatCurrency(club.financialReserve) }} · {{ game.roster.length }} atletas
    </p>

    <nav class="tabs">
      <button
        v-for="t in tabs"
        :key="t.id"
        type="button"
        class="tab"
        :class="{ active: tab === t.id }"
        @click="tab = t.id"
      >
        {{ t.label }}
      </button>
    </nav>

    <p
      v-if="error"
      class="error"
    >
      {{ error }}
    </p>

    <!-- ELENCO -->
    <ul
      v-if="tab === 'roster'"
      class="roster"
    >
      <li
        v-for="athlete in game.roster"
        :key="athlete.id"
        class="athlete"
      >
        <div
          class="head"
          @click="toggle(athlete.id)"
        >
          <span class="name">{{ athlete.name }}</span>
          <span class="meta">{{ sportName(athlete.sportId) }} · {{ athlete.age }}a</span>
        </div>
        <div class="pot">
          Potencial estimado: {{ Math.round(athlete.estimatedPotential) }} ·
          {{ participation(athlete.id) === 'REST' ? 'descansando' : 'competindo' }}
        </div>

        <div
          v-if="expandedId === athlete.id"
          class="details"
        >
          <AbilityBar
            label="Primário"
            :value="athlete.abilities.primary"
          />
          <AbilityBar
            label="Secundário"
            :value="athlete.abilities.secondary"
          />
          <AbilityBar
            label="Terciário"
            :value="athlete.abilities.tertiary"
          />
          <AbilityBar
            label="Quaternário"
            :value="athlete.abilities.quaternary"
          />
          <div class="attrs">
            <span>Moral {{ Math.round(athlete.attributes.morale) }}</span>
            <span>Constância {{ Math.round(athlete.attributes.consistency) }}</span>
            <span>Experiência {{ Math.round(athlete.attributes.experience) }}</span>
            <span>Condição {{ Math.round(athlete.attributes.condition) }}</span>
          </div>

          <label class="field">
            <span>Prova principal</span>
            <select
              :value="primaryEventValue(athlete.id)"
              @change="onPrimaryEvent(athlete.id, ($event.target as HTMLSelectElement).value)"
            >
              <option value="">
                Todas as provas do esporte
              </option>
              <option
                v-for="ev in eventsForAthlete(athlete.id)"
                :key="ev.id"
                :value="ev.id"
              >
                {{ eventLabel(ev.id) }}
              </option>
            </select>
          </label>

          <label class="field">
            <span>Treinador</span>
            <select
              :value="coachValue(athlete.id)"
              @change="onAssignCoach(athlete.id, ($event.target as HTMLSelectElement).value)"
            >
              <option value="">
                Sem treinador
              </option>
              <option
                v-for="coach in game.playerCoaches"
                :key="coach.id"
                :value="coach.id"
              >
                {{ coach.name }} ({{ sportName(coach.sportId) }})
              </option>
            </select>
          </label>

          <div class="field">
            <span>Participação</span>
            <div class="toggle">
              <button
                type="button"
                :class="{ on: participation(athlete.id) === 'COMPETE' }"
                @click="setParticipation(athlete.id, 'COMPETE')"
              >
                Competir
              </button>
              <button
                type="button"
                :class="{ on: participation(athlete.id) === 'REST' }"
                @click="setParticipation(athlete.id, 'REST')"
              >
                Descansar
              </button>
            </div>
          </div>

          <div class="contract">
            <span>Contrato:
              {{ game.athleteContract(athlete.id)
                ? `${formatCurrency(game.athleteContract(athlete.id)!.salary)}/temp · ${game.athleteContract(athlete.id)!.seasonsRemaining} temp.`
                : 'sem contrato' }}
            </span>
          </div>

          <div class="coach-actions">
            <button
              type="button"
              class="btn small"
              @click="renewAthlete(athlete.id)"
            >
              Renovar contrato
            </button>
            <button
              v-if="!game.isListed(athlete.id)"
              type="button"
              class="btn small"
              @click="listAthlete(athlete.id)"
            >
              Listar p/ transferência
            </button>
            <button
              v-else
              type="button"
              class="btn small"
              @click="unlistAthlete(athlete.id)"
            >
              Retirar do mercado
            </button>
            <button
              type="button"
              class="btn small danger"
              @click="releaseAthlete(athlete.id)"
            >
              Liberar
            </button>
          </div>

          <div
            v-if="game.athleteResults(athlete.id).length"
            class="results"
          >
            <span class="results-title">Resultados</span>
            <div
              v-for="r in game.athleteResults(athlete.id).slice(-6)"
              :key="r.editionId"
              class="result-row"
            >
              <span>T{{ r.seasonNumber + 1 }}</span>
              <span>{{ eventLabel(r.eventId) }}</span>
              <span>{{ r.position }}º{{ r.value !== undefined ? ` · ${r.value.toFixed(2)}` : '' }}</span>
            </div>
          </div>

          <div
            v-if="game.athleteSnapshots(athlete.id).length"
            class="results"
          >
            <span class="results-title">Evolução por temporada</span>
            <div class="evo-head evo-row">
              <span>Temp.</span>
              <span>Idade</span>
              <span>Aptidões (P/S/T/Q)</span>
              <span>Pot.</span>
            </div>
            <div
              v-for="snap in game.athleteSnapshots(athlete.id).slice(-6)"
              :key="snap.season"
              class="evo-row"
            >
              <span>T{{ snap.season + 1 }}</span>
              <span>{{ snap.age }}a</span>
              <span>
                {{ Math.round(snap.abilities.primary) }}/{{ Math.round(snap.abilities.secondary) }}/{{ Math.round(snap.abilities.tertiary) }}/{{ Math.round(snap.abilities.quaternary) }}
                <span
                  v-if="primaryTrend(athlete.id, snap.season) !== null"
                  :class="primaryTrend(athlete.id, snap.season)! >= 0 ? 'pos' : 'neg'"
                >
                  ({{ primaryTrend(athlete.id, snap.season)! >= 0 ? '+' : '' }}{{ primaryTrend(athlete.id, snap.season)!.toFixed(1) }})
                </span>
              </span>
              <span>{{ Math.round(snap.estimatedPotential) }}</span>
            </div>
          </div>
        </div>
      </li>
    </ul>

    <!-- TREINADORES -->
    <div
      v-else-if="tab === 'coaches'"
      class="coaches"
    >
      <h2>Comissão do clube</h2>
      <p
        v-if="!game.playerCoaches.length"
        class="empty"
      >
        Nenhum treinador contratado.
      </p>
      <div
        v-for="coach in game.playerCoaches"
        :key="coach.id"
        class="coach"
      >
        <div class="coach-head">
          <span class="name">{{ coach.name }}</span>
          <span class="meta">{{ sportName(coach.sportId) }}</span>
        </div>
        <div class="coach-meta">
          <span>Qualidade {{ Math.round(coach.coachingQuality) }}</span>
          <span>Jovens {{ Math.round(coach.youthDevelopment) }}</span>
          <span>Elite {{ Math.round(coach.eliteDevelopment) }}</span>
          <span>Motivação {{ Math.round(coach.motivation) }}</span>
        </div>
        <div class="coach-actions">
          <button
            type="button"
            class="btn small"
            @click="run(() => game.assignCoachToSport(coach.id, coach.sportId))"
          >
            Designar {{ sportName(coach.sportId) }}
          </button>
          <button
            type="button"
            class="btn small"
            @click="run(() => game.renewCoach(coach.id))"
          >
            Renovar
          </button>
          <button
            type="button"
            class="btn small danger"
            @click="run(() => game.fireCoach(coach.id))"
          >
            Demitir
          </button>
        </div>
      </div>

      <h2>Mercado de treinadores</h2>
      <p
        v-if="!game.availableCoaches.length"
        class="empty"
      >
        Nenhum treinador disponível.
      </p>
      <div
        v-for="coach in game.availableCoaches"
        :key="coach.id"
        class="coach"
      >
        <div class="coach-head">
          <span class="name">{{ coach.name }}</span>
          <span class="meta">{{ sportName(coach.sportId) }}</span>
        </div>
        <div class="coach-meta">
          <span>Qualidade {{ Math.round(coach.coachingQuality) }}</span>
          <span>Jovens {{ Math.round(coach.youthDevelopment) }}</span>
          <span>Elite {{ Math.round(coach.eliteDevelopment) }}</span>
          <span>Reputação {{ Math.round(coach.reputation) }}</span>
        </div>
        <div class="coach-actions">
          <button
            type="button"
            class="btn small primary"
            @click="run(() => game.hireCoach(coach.id))"
          >
            Contratar (~{{ formatCurrency(coachHireSalary(coach.id)) }}/temp)
          </button>
        </div>
      </div>

      <h2>Treinadores empregados</h2>
      <div
        v-for="coach in employedCoaches"
        :key="coach.id"
        class="coach"
      >
        <div class="coach-head">
          <span class="name">{{ coach.name }}</span>
          <span class="meta">{{ sportName(coach.sportId) }} · {{ offerClubName(coach.clubId) }}</span>
        </div>
        <div class="coach-meta">
          <span>Qualidade {{ Math.round(coach.coachingQuality) }}</span>
          <span>Reputação {{ Math.round(coach.reputation) }}</span>
          <span>Compensação {{ formatCurrency(game.previewCoachApproach(coach.id).transferFee) }}</span>
        </div>
        <button
          type="button"
          class="btn small primary"
          @click="run(() => game.approachCoach(coach.id))"
        >
          Fazer proposta
        </button>
      </div>
    </div>

    <!-- MERCADO -->
    <div
      v-else-if="tab === 'market'"
      class="market"
    >
      <div class="market-window">
        <strong>
          {{ game.campaign.marketWindow.activeWindow === 'FIRST' ? '1ª janela' : game.campaign.marketWindow.activeWindow === 'SECOND' ? '2ª janela' : 'Mercado fechado' }}
        </strong>
        <span> · temporada {{ game.seasonsPlayed + 1 }}</span>
        <button
          v-if="game.campaign.marketWindow.activeWindow !== 'CLOSED'"
          type="button"
          class="btn small"
          @click="run(() => game.advanceMarketWindow())"
        >
          Encerrar janela e processar IA
        </button>
      </div>

      <h2>Propostas recebidas</h2>
      <p
        v-if="!game.incomingTransferOffers.length"
        class="empty"
      >
        Nenhuma proposta recebida.
      </p>
      <div
        v-for="offer in game.incomingTransferOffers"
        :key="offer.id"
        class="coach"
      >
        <div class="coach-head">
          <span class="name">{{ offerAthleteName(offer.athleteId) }}</span>
          <span class="meta">{{ offerClubName(offer.buyerClubId) }}</span>
        </div>
        <div class="coach-meta">
          <span>Taxa {{ formatCurrency(offer.offeredFee) }}</span>
          <span>Contrato proposto: {{ formatCurrency(offer.contractSalary) }} · {{ offer.contractSeasons }} temp.</span>
        </div>
        <div class="offer-form">
          <input
            v-model.number="incomingCounters[offer.id]"
            type="number"
            :placeholder="`Contraproposta acima de ${formatCurrency(offer.offeredFee)}`"
          >
          <button
            type="button"
            class="btn small primary"
            @click="run(() => game.respondToIncomingTransfer(offer.id, 'ACCEPT'))"
          >
            Aceitar
          </button>
          <button
            type="button"
            class="btn small"
            @click="run(() => game.respondToIncomingTransfer(offer.id, 'COUNTER', incomingCounters[offer.id]))"
          >
            Contrapor
          </button>
          <button
            type="button"
            class="btn small danger"
            @click="run(() => game.respondToIncomingTransfer(offer.id, 'REJECT'))"
          >
            Recusar
          </button>
        </div>
      </div>

      <h2>Negociações ativas</h2>
      <p
        v-if="!game.activeTransferOffers.filter((offer) => offer.buyerClubId === game.playerClubId).length"
        class="empty"
      >
        Nenhuma negociação ativa.
      </p>
      <div
        v-for="offer in game.activeTransferOffers.filter((candidate) => candidate.buyerClubId === game.playerClubId)"
        :key="offer.id"
        class="coach"
      >
        <div class="coach-head">
          <span class="name">{{ offerAthleteName(offer.athleteId) }}</span>
          <span class="meta">{{ offer.status === 'CLUB_COUNTERED' ? 'Contraproposta do clube' : 'Contraproposta contratual' }}</span>
        </div>
        <div class="coach-meta">
          <span v-if="offer.counterFee !== undefined">Taxa pedida {{ formatCurrency(offer.counterFee) }}</span>
          <span v-if="offer.counterSalary !== undefined">Salário pedido {{ formatCurrency(offer.counterSalary) }} · {{ offer.counterSeasons }} temp.</span>
          <span>Rodada {{ offer.negotiationRound }}/3</span>
        </div>
        <div class="coach-actions">
          <button
            type="button"
            class="btn small primary"
            @click="run(() => game.acceptTransferCounter(offer.id))"
          >
            Aceitar contraproposta
          </button>
          <button
            type="button"
            class="btn small danger"
            @click="run(() => game.withdrawTransferOffer(offer.id))"
          >
            Desistir
          </button>
        </div>
      </div>

      <div class="filters">
        <select v-model="filters.sportId">
          <option value="">
            Todas as modalidades
          </option>
          <option
            v-for="s in sports"
            :key="s.id"
            :value="s.id"
          >
            {{ s.name }}
          </option>
        </select>
        <select v-model="filters.countryId">
          <option value="">
            Todos os países
          </option>
          <option
            v-for="c in countries"
            :key="c"
            :value="c"
          >
            {{ countryName(c) }}
          </option>
        </select>
        <input
          v-model="filters.maxAge"
          type="number"
          placeholder="Idade máx."
        >
        <input
          v-model="filters.minEstimatedPotential"
          type="number"
          placeholder="Pot. mín."
        >
      </div>

      <h2>Busca global — atletas sob contrato</h2>
      <p class="empty">
        Atletas não anunciados podem ser abordados, mas seus clubes exigem propostas próximas da avaliação total.
      </p>
      <div
        v-for="athlete in filteredContractedAthletes"
        :key="athlete.id"
        class="coach"
      >
        <div class="coach-head">
          <span class="name">{{ athlete.name }}</span>
          <span class="meta">{{ sportName(athlete.sportId) }} · {{ athlete.age }}a</span>
        </div>
        <div class="coach-meta">
          <span>{{ offerClubName(athlete.clubId) }}</span>
          <span>{{ game.isListed(athlete.id) ? 'Anunciado' : 'Não anunciado' }}</span>
          <span>Valor percebido {{ formatCurrency(game.athleteMarketValue(athlete)) }}</span>
          <span>Contrato: {{ game.previewTransferOffer(athlete.id).contractSeasonsRemaining }} temp.</span>
        </div>
        <div class="offer-form">
          <input
            v-model.number="offerFees[athlete.id]"
            type="number"
            :placeholder="`Taxa sugerida ${formatCurrency(game.previewTransferOffer(athlete.id).suggestedFee)}`"
          >
          <input
            v-model.number="offerSalaries[athlete.id]"
            type="number"
            :placeholder="`Salário sugerido ${formatCurrency(game.previewTransferOffer(athlete.id).expectedSalary)}`"
          >
          <input
            v-model.number="offerSeasons[athlete.id]"
            type="number"
            min="1"
            max="5"
            placeholder="3 temp."
          >
          <button
            type="button"
            class="btn small primary"
            :disabled="game.campaign.marketWindow.activeWindow === 'CLOSED'"
            @click="proposeForAthlete(athlete.id)"
          >
            Fazer proposta
          </button>
        </div>
      </div>

      <h2>Anúncios de transferência</h2>
      <p
        v-if="!game.marketListings.length"
        class="empty"
      >
        Nenhum atleta anunciado.
      </p>
      <div
        v-for="row in game.marketListings.slice(0, 30)"
        :key="row.listing.athleteId"
        class="coach"
      >
        <div class="coach-head">
          <span class="name">{{ row.athlete.name }}</span>
          <span class="meta">{{ sportName(row.athlete.sportId) }} · {{ row.athlete.age }}a</span>
        </div>
        <div class="coach-meta">
          <span>{{ countryName(row.athlete.countryId) }}</span>
          <span>Pot. {{ Math.round(row.athlete.estimatedPotential) }}</span>
          <span>Valor {{ formatCurrency(game.athleteMarketValue(row.athlete)) }}</span>
          <span>{{ row.sellerName }}</span>
        </div>
        <div class="coach-actions">
          <button
            type="button"
            class="btn small primary"
            @click="buyAthlete(row.listing.athleteId)"
          >
            Comprar — taxa {{ formatCurrency(row.listing.askingFee) }} · ~{{ formatCurrency(acceptableSalary(row.listing.athleteId)) }}/temp
          </button>
        </div>
      </div>

      <h2>Agentes livres</h2>
      <p
        v-if="!filteredFreeAgents.length"
        class="empty"
      >
        Nenhum agente livre no momento.
      </p>
      <div
        v-for="a in filteredFreeAgents"
        :key="a.id"
        class="coach"
      >
        <div class="coach-head">
          <span class="name">{{ a.name }}</span>
          <span class="meta">{{ sportName(a.sportId) }} · {{ a.age }}a</span>
        </div>
        <div class="coach-meta">
          <span>{{ countryName(a.countryId) }}</span>
          <span>Pot. {{ Math.round(a.estimatedPotential) }}</span>
          <span>Valor {{ formatCurrency(game.athleteMarketValue(a)) }}</span>
        </div>
        <div class="coach-actions">
          <button
            type="button"
            class="btn small primary"
            @click="signAthlete(a.id)"
          >
            Contratar (~{{ formatCurrency(acceptableSalary(a.id)) }}/temp)
          </button>
        </div>
      </div>
    </div>

    <!-- INSTALAÇÕES -->
    <div
      v-else-if="tab === 'facilities'"
      class="facilities"
    >
      <div
        v-for="info in game.facilityUpgradeInfos"
        :key="info.facility"
        class="facility"
      >
        <div class="facility-head">
          <span class="name">{{ facilityLabel(info.facility) }}</span>
          <span class="level">Nível {{ Math.round(info.current) }}/{{ info.maxLevel }}</span>
        </div>
        <AbilityBar
          label="Nível"
          :value="info.current"
        />
        <div class="facility-info">
          <template v-if="info.inProgress">
            Melhoria em andamento (conclui em {{ info.durationSeasons }} temp.).
          </template>
          <template v-else-if="info.atMax">
            Nível máximo atingido.
          </template>
          <template v-else>
            Próximo nível {{ info.targetLevel }} · custo {{ formatCurrency(info.cost) }} ·
            {{ info.durationSeasons }} temp.
          </template>
        </div>
        <button
          type="button"
          class="btn small primary"
          :disabled="info.atMax || info.inProgress"
          @click="upgrade(info.facility)"
        >
          Melhorar
        </button>
      </div>
    </div>

    <!-- FINANÇAS -->
    <div
      v-else
      class="finances"
    >
      <div class="fin-totals">
        <div class="fin-stat">
          <span>Receitas</span>
          <strong class="pos">{{ formatCurrency(game.financialSummary.totalRevenue) }}</strong>
        </div>
        <div class="fin-stat">
          <span>Despesas</span>
          <strong class="neg">{{ formatCurrency(game.financialSummary.totalExpense) }}</strong>
        </div>
        <div class="fin-stat">
          <span>Saldo</span>
          <strong>{{ formatCurrency(game.financialSummary.net) }}</strong>
        </div>
      </div>

      <h2>Receitas</h2>
      <p
        v-if="!game.financialSummary.revenues.size"
        class="empty"
      >
        Nenhuma receita registrada.
      </p>
      <div
        v-for="[category, amount] in game.financialSummary.revenues"
        :key="category"
        class="fin-row"
      >
        <span>{{ categoryLabel(category) }}</span>
        <span class="pos">+{{ formatCurrency(amount) }}</span>
      </div>

      <h2>Despesas</h2>
      <p
        v-if="!game.financialSummary.expenses.size"
        class="empty"
      >
        Nenhuma despesa registrada.
      </p>
      <div
        v-for="[category, amount] in game.financialSummary.expenses"
        :key="category"
        class="fin-row"
      >
        <span>{{ categoryLabel(category) }}</span>
        <span class="neg">−{{ formatCurrency(amount) }}</span>
      </div>
    </div>
  </section>
</template>

<style scoped>
.subtitle {
  opacity: 0.7;
  margin-top: 0.25rem;
  font-size: 0.85rem;
}

.tabs {
  display: flex;
  gap: 0.25rem;
  margin: 1rem 0;
  border-bottom: 1px solid rgba(128, 128, 128, 0.25);
}

.tab {
  flex: 1;
  background: none;
  border: none;
  color: inherit;
  opacity: 0.6;
  padding: 0.5rem 0.25rem;
  cursor: pointer;
  font-size: 0.85rem;
  border-bottom: 2px solid transparent;
}

.tab.active {
  opacity: 1;
  color: #5aa0ff;
  border-bottom-color: #5aa0ff;
}

.error {
  color: #e0607a;
  font-size: 0.85rem;
  margin: 0.5rem 0;
}

.roster {
  list-style: none;
  padding: 0;
  margin: 0;
}

.athlete {
  background: rgba(128, 128, 128, 0.1);
  border-radius: 10px;
  padding: 0.75rem;
  margin-bottom: 0.5rem;
}

.head {
  display: flex;
  justify-content: space-between;
  gap: 0.5rem;
  cursor: pointer;
}

.name {
  font-weight: 600;
}

.meta {
  opacity: 0.7;
  font-size: 0.85rem;
  white-space: nowrap;
}

.pot {
  font-size: 0.8rem;
  opacity: 0.7;
  margin-top: 0.25rem;
}

.details {
  margin-top: 0.6rem;
  display: grid;
  gap: 0.5rem;
}

.attrs {
  display: flex;
  flex-wrap: wrap;
  gap: 0.75rem;
  font-size: 0.8rem;
  opacity: 0.8;
}

.field {
  display: grid;
  gap: 0.25rem;
  font-size: 0.8rem;
  opacity: 0.9;
}

.field select {
  padding: 0.4rem;
  border-radius: 8px;
  border: 1px solid rgba(128, 128, 128, 0.4);
  background: transparent;
  color: inherit;
}

.toggle {
  display: flex;
  gap: 0.4rem;
}

.toggle button {
  flex: 1;
  padding: 0.4rem;
  border-radius: 8px;
  border: 1px solid rgba(128, 128, 128, 0.35);
  background: transparent;
  color: inherit;
  cursor: pointer;
}

.toggle button.on {
  border-color: #2e6be6;
  background: rgba(46, 107, 230, 0.15);
}

.contract {
  font-size: 0.8rem;
  opacity: 0.85;
}

.results {
  display: grid;
  gap: 0.2rem;
  font-size: 0.75rem;
  opacity: 0.85;
}

.results-title {
  font-weight: 600;
  opacity: 0.7;
}

.result-row {
  display: grid;
  grid-template-columns: 2rem 1fr auto;
  gap: 0.5rem;
}

.evo-row {
  display: grid;
  grid-template-columns: 2.5rem 2.5rem 1fr 2rem;
  gap: 0.4rem;
}

.evo-head {
  font-weight: 600;
  opacity: 0.6;
}

.coaches h2,
.finances h2,
.market h2 {
  font-size: 1rem;
  margin: 1rem 0 0.5rem;
}

.filters {
  display: flex;
  flex-wrap: wrap;
  gap: 0.4rem;
  margin-bottom: 0.5rem;
}

.market-window {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 0.4rem;
  padding: 0.65rem;
  border-radius: 10px;
  background: rgba(46, 107, 230, 0.12);
}

.market-window button {
  margin-left: auto;
}

.offer-form {
  display: flex;
  flex-wrap: wrap;
  gap: 0.35rem;
  margin-top: 0.5rem;
}

.offer-form input {
  flex: 1;
  min-width: 8rem;
  padding: 0.4rem;
  border-radius: 8px;
  border: 1px solid rgba(128, 128, 128, 0.4);
  background: transparent;
  color: inherit;
}

.filters select,
.filters input {
  flex: 1;
  min-width: 6rem;
  padding: 0.4rem;
  border-radius: 8px;
  border: 1px solid rgba(128, 128, 128, 0.4);
  background: transparent;
  color: inherit;
}

.coach {
  background: rgba(128, 128, 128, 0.1);
  border-radius: 10px;
  padding: 0.7rem;
  margin-bottom: 0.5rem;
  display: grid;
  gap: 0.35rem;
}

.coach-head {
  display: flex;
  justify-content: space-between;
}

.coach-meta {
  display: flex;
  flex-wrap: wrap;
  gap: 0.6rem;
  font-size: 0.78rem;
  opacity: 0.85;
}

.coach-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 0.4rem;
}

.btn {
  border: 1px solid rgba(128, 128, 128, 0.35);
  background: transparent;
  color: inherit;
  border-radius: 8px;
  padding: 0.5rem 0.9rem;
  cursor: pointer;
}

.btn.small {
  padding: 0.35rem 0.7rem;
  font-size: 0.8rem;
}

.btn.primary {
  border-color: transparent;
  background: #2e6be6;
  color: #fff;
}

.btn.danger {
  border-color: #e0607a;
  color: #e0607a;
}

.btn:disabled {
  opacity: 0.45;
  cursor: not-allowed;
}

.facility {
  background: rgba(128, 128, 128, 0.1);
  border-radius: 10px;
  padding: 0.75rem;
  margin-bottom: 0.5rem;
  display: grid;
  gap: 0.4rem;
}

.facility-head {
  display: flex;
  justify-content: space-between;
}

.facility-info {
  font-size: 0.8rem;
  opacity: 0.8;
}

.fin-totals {
  display: flex;
  gap: 0.5rem;
  margin-bottom: 0.5rem;
}

.fin-stat {
  flex: 1;
  background: rgba(128, 128, 128, 0.1);
  border-radius: 10px;
  padding: 0.6rem;
  font-size: 0.75rem;
  opacity: 0.9;
  display: grid;
  gap: 0.2rem;
}

.fin-stat strong {
  font-size: 1.05rem;
}

.fin-row {
  display: flex;
  justify-content: space-between;
  padding: 0.3rem 0;
  border-bottom: 1px solid rgba(128, 128, 128, 0.15);
  font-size: 0.85rem;
}

.pos {
  color: #4caf7d;
}

.neg {
  color: #e0607a;
}

.empty {
  opacity: 0.6;
  font-size: 0.85rem;
}
</style>
