/**
 * Script de análise de balanceamento (visão, seção 26).
 *
 * Roda muitas campanhas sem interface e imprime indicadores agregados.
 *
 * Uso:
 *   npm run analyze -- [campanhas] [temporadas]
 *   npm run analyze -- 50 40
 */
import { BalanceAnalyzer } from '@/domain/analysis/BalanceAnalyzer';

const campaigns = Number(process.argv[2] ?? 20);
const seasons = Number(process.argv[3] ?? 20);

console.log(`Analisando ${campaigns} campanhas de ${seasons} temporadas...\n`);
const start = Date.now();
const report = new BalanceAnalyzer().run(campaigns, seasons);
const elapsed = ((Date.now() - start) / 1000).toFixed(1);

const pct = (v: number) => `${(v * 100).toFixed(1)}%`;
const num = (v: number) => v.toFixed(1);

console.log(`Campanhas:                        ${report.campaigns}`);
console.log(`Temporadas por campanha:          ${report.seasonsPerCampaign}`);
console.log(`Idade média dos campeões:         ${num(report.avgWorldChampionAge)} anos`);
console.log(`Recordes quebrados por campanha:  ${num(report.avgRecordBreaksPerCampaign)}`);
console.log(`Aposentadorias por campanha:      ${num(report.avgRetirementsPerCampaign)}`);
console.log(`Concentração de medalhas (topo):  ${pct(report.medalConcentrationTopCountry)}`);
console.log(`Talentos geracionais (final):     ${num(report.avgGenerationalTalents)}`);
console.log(`Reserva média dos clubes (final): ${num(report.avgFinalClubReserve)}`);
console.log(`\nConcluído em ${elapsed}s.`);
