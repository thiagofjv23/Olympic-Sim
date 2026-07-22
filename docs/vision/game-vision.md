Visão do projeto
O conceito funciona muito bem como um sports management game de longo prazo, com foco menos em controlar diretamente os atletas e mais em:

formar e administrar um clube;

contratar atletas e treinadores;

planejar calendários competitivos;

desenvolver talentos;

equilibrar finanças;

construir prestígio;

conquistar classificações olímpicas;

quebrar recordes históricos.

A principal experiência emocional deve ser acompanhar trajetórias:

“Encontrei este atleta aos 16 anos em uma competição regional, desenvolvi sua carreira, ele quebrou o recorde nacional e, oito temporadas depois, conquistou uma medalha olímpica.”

Esse deve ser o centro do jogo. Todos os sistemas precisam ajudar a produzir essas histórias.

O Maxithlon é uma boa referência conceitual porque combina gestão do clube, desenvolvimento de atletas, mercado, finanças e competições, mas o seu projeto precisará de uma arquitetura mais generalista para suportar muitas modalidades. 

1. Princípios fundamentais
1.1. Simples para jogar, estruturado internamente
O jogador não deve administrar dezenas de atributos ou decidir exercícios individuais. A profundidade virá da combinação entre:

modalidades diferentes;

calendário;

contratação;

evolução;

especialização de treinadores;

infraestrutura;

finanças;

rivalidades;

recordes;

decisões de inscrição.

1.2. Simulação rápida
Uma temporada poderá conter milhares de competições e dezenas de milhares de atletas controlados pela IA.

Por isso:

não simular cada segundo de uma prova;

não criar física real;

não processar animações para eventos da IA;

calcular somente o resultado matemático;

gerar narrativa visual depois do resultado.

1.3. Dados separados das regras
Países, modalidades, competições, atributos e parâmetros de balanceamento não devem ficar escritos diretamente no código.

Eles devem existir em arquivos de configuração, por exemplo:

sports.json
countries.json
competition-templates.json
economy.json
simulation-balance.json
names.json
Assim será possível ajustar o jogo sem modificar o motor.

1.4. Resultado reproduzível
Cada competição deve possuir uma seed de aleatoriedade.

Isso permite:

reproduzir bugs;

testar balanceamento;

evitar que recarregar a página altere o resultado;

guardar apenas os resultados importantes;

simular novamente eventos secundários quando necessário.

2. Escopo recomendado para o MVP
Não comece com todos os esportes olímpicos.

O primeiro MVP deveria ter aproximadamente:

6 países;

4 modalidades;

8 a 12 provas;

competições regionais, nacionais, continentais e mundiais;

um ciclo olímpico completo de quatro temporadas;

atletas, treinadores, infraestrutura e finanças;

recordes;

classificação olímpica;

IA básica de clubes.

Modalidades recomendadas
Atletismo
100 metros;

400 metros;

salto em distância;

arremesso de peso.

Natação
100 metros livre;

200 metros livre.

Taekwondo
duas categorias de peso.

Tiro com arco
individual.

Esse conjunto permite testar:

provas por tempo;

provas por distância;

confrontos eliminatórios;

fases classificatórias;

categorias de peso;

torneios com chaves.

Depois que esses formatos funcionarem, boa parte dos outros esportes poderá reutilizar os mesmos motores.

3. Estrutura temporal
Sugiro que cada temporada represente um ano esportivo.

Ciclo de quatro anos
Ano 1
campeonatos regionais;

nacionais;

continental secundário;

mundial secundário.

Ano 2
circuito continental;

campeonatos mundiais;

início da pontuação olímpica.

Ano 3
mundiais;

classificatórios;

rankings olímpicos;

maior disputa por vagas.

Ano 4
últimas competições classificatórias;

jogos continentais;

Jogos Olímpicos;

encerramento do ciclo;

aposentadorias e Hall da Fama.

Não é necessário copiar exatamente os calendários do mundo real. O universo pode ter regras próprias, inspiradas no esporte real, mas consistentes e compreensíveis.

4. Modelo de atleta
4.1. Atributos universais visíveis
Todos os atletas possuem:

Atributo	Escala	Função
Idade	anos	Progressão, auge e aposentadoria
Experiência	0–100	Reduz erros em competições importantes
Moral	0–100	Modifica desempenho e desenvolvimento
Constância	0–100	Controla a amplitude da variação aleatória
Condição	0–100	Representa estado físico momentâneo
Potencial estimado	estrelas/faixa	Informação imprecisa para o jogador
O gênero deve ser uma característica da entidade, não um atributo numérico.

4.2. Atributos ocultos
Atributo	Função
Potencial real	Limite de desenvolvimento
Curva de maturação	Precoce, normal ou tardia
Longevidade	Influencia declínio e aposentadoria
Ambição	Influencia propostas, moral e transferência
Tendência a lesão	Pode entrar depois do MVP
Estrela	Traço raríssimo para desempenhos excepcionais
O potencial visto pelo jogador deve ser uma estimativa produzida pelo treinador ou olheiro, nunca uma informação perfeitamente precisa.

4.3. Constância e “estrela”
Para representar o exemplo de Usain Bolt, recomendo dois conceitos relacionados, mas diferentes.

Constância
Todos possuem. Controla quanto a aleatoriedade pode prejudicar ou beneficiar o atleta.

Constância 30: resultados muito variáveis;

Constância 60: comportamento normal;

Constância 90: raramente apresenta desempenho muito abaixo do esperado.

Traço Estrela
Muito raro e preferencialmente oculto.

Ele não simplesmente aumenta o atributo técnico. Pode:

reduzir resultados extremamente ruins;

melhorar atuação em finais;

aumentar chance de resultado excepcional;

proteger parcialmente contra pressão.

A Constância representa estabilidade. A Estrela representa a rara capacidade de produzir momentos históricos.

5. Atributos por modalidade
Cada prova deve usar no máximo quatro atributos técnicos.

5.1. Atletismo
Corridas curtas
velocidade;

explosão;

técnica;

resistência específica.

Corridas médias e longas
resistência;

ritmo;

técnica;

velocidade final.

Saltos
explosão;

velocidade;

técnica;

coordenação.

Arremessos
força;

explosão;

técnica;

coordenação.

5.2. Natação
potência;

técnica;

resistência;

viradas e largadas.

5.3. Taekwondo
técnica;

velocidade;

potência;

defesa.

5.4. Tiro com arco
precisão;

técnica;

controle;

concentração.

Os nomes dos atributos podem ser específicos por esporte, mas internamente todos podem ocupar posições genéricas:

interface SportAttributes {
  primary: number;
  secondary: number;
  tertiary: number;
  quaternary?: number;
}
Entretanto, no banco, prefiro guardar os nomes explícitos ou um mapa, para facilitar leitura e manutenção.

6. Fórmula-base de desempenho
A simulação deve ser dividida em camadas.

6.1. Força técnica
Exemplo para 100 metros:

força_técnica =
  velocidade × 0,40 +
  explosão × 0,30 +
  técnica × 0,20 +
  resistência_específica × 0,10
Os pesos pertencem à configuração da prova.

6.2. Modificadores
modificador_moral = 0,97 + moral / 1666
modificador_condição = 0,90 + condição / 1000
modificador_experiência = função da importância da competição
Uma versão mais legível:

moral 0   → 0,97
moral 50  → 1,00
moral 100 → 1,03
condição 0   → 0,90
condição 50  → 0,95
condição 100 → 1,00
A moral deve influenciar, mas nunca substituir a qualidade técnica.

6.3. Aleatoriedade controlada pela Constância
amplitude_base = 0,08
amplitude_real = amplitude_base × (1 - constância / 125)
Exemplos:

Constância	Variação aproximada
20	±6,7%
50	±4,8%
80	±2,9%
100	±1,6%
Depois:

fator_sorte = número_aleatório(-amplitude_real, +amplitude_real)
Mas o ideal não é utilizar uma distribuição uniforme. Use uma distribuição aproximadamente normal, fazendo com que resultados próximos da média sejam comuns e extremos sejam raros.

fator_sorte = normal(0, desvio)
6.4. Pressão
pressão =
  importância_da_competição
  × sensibilidade_do_atleta
  × redução_por_experiência
No MVP, a sensibilidade pode ser derivada da Constância:

resistência_pressão =
  constância × 0,65 +
  experiência × 0,35
6.5. Desempenho final
performance =
  força_técnica
  × modificador_moral
  × modificador_condição
  × modificador_pressão
  × (1 + fator_sorte)
  + bônus_estrela
6.6. Conversão para resultado
O motor primeiro calcula uma pontuação abstrata e depois converte para:

tempo;

distância;

altura;

pontos;

placar;

probabilidade de ação em confronto.

Exemplo:

tempo_100m =
  tempo_referência
  - performance × fator_conversão
  + penalidade_reação
Isso é melhor do que tentar transformar diretamente cada atributo em segundos.

7. Modalidades de confronto
Não use uma única fórmula para todos os esportes. Crie famílias de simulação.

Motor A — Resultado direto
Para:

corridas;

natação;

ciclismo contra o relógio.

Produz um tempo.

Motor B — Marca
Para:

saltos;

arremessos;

levantamento de peso;

tiro esportivo.

Produz distância, altura, peso ou pontos.

Pode ter várias tentativas:

resultado_final = melhor(tentativa_1 ... tentativa_n)
Cada tentativa reutiliza a mesma capacidade-base com pequena variação.

Motor C — Duelo por ações
Para:

taekwondo;

judô;

esgrima;

boxe.

Não é necessário simular golpes graficamente.

Divida o confronto em segmentos:

para cada round:
  calcular iniciativa
  calcular ataque
  calcular defesa
  calcular chance de pontuação
  atualizar placar
Motor D — Partida por placar
Para:

esportes coletivos;

tênis;

badminton;

vôlei.

Deve entrar somente após o núcleo individual estar pronto.

8. Competições
8.1. Hierarquia
Local
Regional
Nacional
Continental
Mundial
Olímpica
Cada competição possui:

prestígio;

nível técnico esperado;

premiação;

taxa de inscrição;

custo médio de viagem;

requisitos;

impacto na experiência;

impacto no ranking;

capacidade de participantes;

regras de classificação.

8.2. Templates de competição
Em vez de programar cada campeonato manualmente:

interface CompetitionTemplate {
  id: string;
  nameKey: string;
  level: CompetitionLevel;
  format: CompetitionFormat;
  frequency: number;
  prestige: number;
  qualificationRules: QualificationRule[];
  prizeRules: PrizeRule[];
  recordScopes: RecordScope[];
}
A temporada cria instâncias a partir desses templates.

8.3. Formatos reutilizáveis
final direta;

eliminatórias + final;

eliminatórias + semifinais + final;

grupos + mata-mata;

mata-mata simples;

mata-mata com repescagem;

liga de pontos corridos;

circuito por pontuação;

melhor de várias tentativas.

8.4. Ligas persistentes
Exemplo de pontuação:

Colocação	Pontos
1º	12
2º	9
3º	7
4º	5
5º	4
6º	3
7º	2
8º	1
Pode haver pontos adicionais por:

recorde;

vitória em etapa;

classificação para final;

atleta jovem;

resultado acima do índice técnico.

9. Classificação olímpica
O sistema precisa ser compreensível.

Sugestão híbrida:

vagas por ranking mundial;

vagas por índices mínimos;

limite de atletas por país;

vagas continentais;

convites de universalidade para países menores.

Cada prova terá:

interface OlympicQualificationConfig {
  rankingSlots: number;
  standardSlots: number;
  continentalSlots: number;
  maxAthletesPerCountry: number;
  qualificationStartDate: GameDate;
  qualificationEndDate: GameDate;
}
O jogador deve ter uma tela específica mostrando:

atletas atualmente classificados;

posição no ranking;

índice necessário;

competições restantes;

concorrentes diretos;

limite de vagas do país.

10. Sistema de recordes
Esse deve ser um dos sistemas centrais do jogo.

10.1. Escopos de recorde
Cada resultado pode ser comparado com:

recorde pessoal;

recorde do clube;

recorde da cidade ou região;

recorde nacional;

recorde continental;

recorde mundial;

recorde da competição;

recorde olímpico;

melhor marca da temporada;

recorde por faixa etária, opcionalmente.

10.2. Entidade de recorde
interface RecordEntry {
  id: string;
  eventId: string;
  scopeType:
    | "PERSONAL"
    | "CLUB"
    | "REGION"
    | "COUNTRY"
    | "CONTINENT"
    | "WORLD"
    | "COMPETITION"
    | "OLYMPIC";

  scopeId?: string;
  holderAthleteId: string;
  clubIdAtTheTime: string;
  countryIdAtTheTime: string;
  performanceId: string;
  value: number;
  unit: string;
  achievedAt: GameDate;
  competitionEditionId: string;
  previousRecordId?: string;
  isActive: boolean;
}
10.3. Histórico
Nunca substitua simplesmente o recorde anterior.

O antigo deve continuar armazenado com:

isActive = false
Assim será possível apresentar:

linha histórica do recorde;

maior duração;

atleta que mais vezes quebrou o mesmo recorde;

evolução do recorde mundial;

recordes quebrados pelo clube.

10.4. Resultado imutável
O resultado de uma competição deve ser imutável depois de confirmado.

O recorde deve apontar para o resultado original, evitando inconsistências.

11. Treinamento e treinadores
O jogador não seleciona treinos diários.

11.1. Treinadores
Cada treinador possui:

especialidade;

qualidade técnica;

desenvolvimento de jovens;

desenvolvimento de atletas de elite;

gestão de carga;

motivação;

reputação;

salário;

potencial profissional.

11.2. Estrutura do clube
centro de treinamento;

equipamentos;

departamento médico;

alojamento;

análise esportiva;

recuperação.

No MVP, podem ser reduzidos a três instalações:

treinamento;

recuperação;

recrutamento.

11.3. Evolução
ganho_base =
  distância_para_o_potencial
  × fator_idade
  × qualidade_treinador
  × infraestrutura
  × moral
  × curva_de_maturação
Exemplo conceitual:

ganho =
  taxa_base
  × (potencial - atributo_atual)
  × fator_treinador
  × fator_estrutura
  × fator_idade
  × fator_moral
Quanto mais próximo do potencial, menor o ganho.

11.4. Distribuição automática
O treinador distribui o desenvolvimento entre os atributos relevantes para as provas do atleta.

O jogador decide apenas:

qual treinador contratar;

quais atletas ficam sob sua responsabilidade;

qual prova é a especialidade principal do atleta;

se o atleta compete ou descansa.

12. Idade, auge e declínio
Cada modalidade pode ter uma curva diferente.

interface AgeCurve {
  developmentStart: number;
  rapidGrowthStart: number;
  peakStart: number;
  peakEnd: number;
  declineStart: number;
  declineRate: number;
}
Exemplo genérico:

Idade	Situação
14–17	desenvolvimento inicial
18–21	crescimento acelerado
22–27	aproximação do auge
28–31	auge ou estabilidade
32+	declínio gradual
Modalidades técnicas podem possuir auge mais tardio.

Aposentadoria
A chance deve considerar:

idade;

queda de atributos;

moral;

salário;

prestígio;

histórico de lesões;

ausência de clube;

personalidade;

conquistas alcançadas.

A aposentadoria não deve ser automática em uma idade fixa.

13. Hall da Fama
Categorias
Hall da Fama do clube;

Hall da Fama nacional;

Hall da Fama continental;

Hall da Fama mundial.

Pontuação de legado
legado =
  medalhas_olímpicas × peso
  + títulos_mundiais
  + recordes_mundiais
  + recordes_nacionais
  + anos_no_clube
  + títulos_nacionais
  + rivalidades_históricas
O Hall da Fama do clube pode permitir entrada manual pelo jogador, desde que o atleta cumpra requisitos mínimos.

14. Rivalidades
Formação
Uma pontuação de rivalidade é acumulada quando dois atletas:

disputam uma final;

terminam em posições próximas;

alternam vitórias;

quebram recordes um do outro;

disputam vaga olímpica;

representam clubes ou países rivais.

+1 encontro comum
+3 semifinal
+5 final
+4 diferença mínima
+5 alternância de vencedor
+8 final olímpica ou mundial
Ao ultrapassar um limite, a rivalidade é criada.

Efeito
O bônus deve ser pequeno:

+1% a +3% de motivação;

moral adicional em caso de vitória;

moral negativa temporária em derrotas consecutivas;

maior destaque na interface.

A rivalidade deve gerar principalmente narrativa, não desequilibrar a simulação.

15. Sistema financeiro
Receitas
premiações;

patrocínio do clube;

patrocínio individual;

venda de atletas;

bônus estatal;

bilheteria futura;

merchandising futuro.

Despesas
salários;

manutenção;

viagens;

inscrições;

contratações;

melhorias;

bônus contratuais.

Controle econômico
Crie um orçamento econômico central:

interface EconomyConfig {
  baseClubSponsor: number;
  athleteSalaryMultiplier: number;
  staffSalaryMultiplier: number;
  travelCostByDistance: Record<string, number>;
  competitionEntryFees: Record<string, number>;
  prizePools: Record<string, number>;
  stateQualificationBonus: Record<string, number>;
}
Patrocínio individual
O patrocínio pertence ao atleta, mas pode ter duas parcelas:

uma aumenta moral ou renda pessoal abstrata;

outra paga uma porcentagem ao clube.

Não recomendo criar conta bancária individual do atleta no MVP.

Evitar inflação
A economia deve possuir “sumidouros” permanentes:

salários;

viagens;

instalações;

inscrições;

taxas de transferência;

renovação de contratos.

Os clubes da IA também precisam obedecer às mesmas regras financeiras básicas.

16. Geração de atletas
Este é um dos sistemas mais importantes.

16.1. Componentes de um país
interface Country {
  id: string;
  populationFactor: number;
  wealthFactor: number;
  sportsInvestment: number;
  talentDevelopment: number;
  prestige: number;
  sportProfiles: CountrySportProfile[];
}
interface CountrySportProfile {
  sportId: string;
  popularity: number;
  tradition: number;
  infrastructure: number;
  competitiveness: number;
}
16.2. Quantidade de atletas gerados
volume =
  população_normalizada
  × popularidade_do_esporte
  × infraestrutura
  × fator_global_de_geração
A população não deve ser linear. Caso contrário, os países mais populosos dominarão tudo.

Use raiz quadrada ou logaritmo:

fator_população = log10(população) / constante
16.3. Qualidade média
média_nacional =
  base_mundial
  + tradição
  + investimento
  + infraestrutura
  + prestígio_da_modalidade
16.4. Distribuição
Use uma distribuição normal truncada para a maioria dos atletas e uma distribuição de cauda para talentos excepcionais.

Exemplo:

95%: distribuição normal do país
4,5%: talentos de elite
0,5%: talentos geracionais
Os percentuais precisam ser calibrados durante testes.

16.5. Relação regional, nacional, continental e mundial
Esses níveis não precisam ser geradores diferentes. Eles podem emergir da distribuição.

Por exemplo:

atleta regional: percentil 40–70 do país;

atleta nacional: percentil 70–92;

atleta continental: percentil 92–98;

atleta mundial: percentil 98–99,8;

fenômeno: acima do percentil 99,8.

Assim a média regional naturalmente fica abaixo da nacional, continental e mundial.

16.6. Especialização nacional
Um país pode ser:

muito forte em velocidade;

mediano em provas de fundo;

fraco em esportes aquáticos;

tradicional em modalidades de combate.

Isso deve alterar:

volume de atletas;

média;

chance de talentos raros;

qualidade dos treinadores;

prestígio dos campeonatos nacionais.

17. IA dos clubes
A IA não precisa “pensar” como uma pessoa. Pode usar pontuações.

Avaliação de contratação
interesse =
  necessidade_na_modalidade
  + potencial_estimado
  + qualidade_atual
  + valor_de_revenda
  + prestígio_nacional
  - custo
  - idade
  - risco_financeiro
Perfis de clube
formador;

comprador;

especialista em uma modalidade;

multiesportivo;

clube rico;

clube regional;

vendedor de talentos;

focado em resultados imediatos.

Decisões
A IA deve:

manter reserva financeira;

preencher lacunas do elenco;

inscrever atletas em competições adequadas;

evitar viagens inviáveis;

vender atletas quando necessário;

contratar treinadores compatíveis;

buscar recordes e classificações.

18. Arquitetura técnica recomendada
Embora seja possível usar somente HTML, JavaScript e CSS, recomendo:

TypeScript;

Vue 3;

Pinia para estado de interface;

Vite;

Dexie;

IndexedDB;

Vitest;

Playwright;

PWA.

Vite é uma ferramenta moderna para desenvolvimento e build de aplicações web. 

Por que TypeScript
O projeto terá dezenas de entidades relacionadas. JavaScript puro permitirá erros como:

athlete.country
athlete.countryId
athlete.nationalityId
serem usados ao mesmo tempo sem aviso.

TypeScript ajuda a IA desenvolvedora e você a manterem os contratos consistentes.

Por que Vue
Para este projeto:

templates próximos de HTML;

componentes relativamente fáceis de entender;

bom suporte mobile;

menor complexidade inicial;

organização clara de telas e componentes.

React também funcionaria, mas não oferece uma vantagem essencial para este caso.

Banco local
Não use localStorage.

IndexedDB foi criado para armazenar volumes significativos de dados estruturados e permite índices e consultas mais adequadas do que Web Storage. 

Dexie fornece uma camada mais simples e tipada sobre IndexedDB, incluindo tabelas, consultas, transações e versionamento de schema. 

Evolução futura
Fase 1:
Vue → Repository → Dexie → IndexedDB

Fase 2:
Vue → Repository → API → PostgreSQL
                  ↘ cache IndexedDB

Fase 3:
App mobile com Capacitor ou PWA instalada
A interface nunca deve acessar Dexie diretamente.

Ela deve chamar repositórios:

interface AthleteRepository {
  findById(id: string): Promise<Athlete | undefined>;
  findByClub(clubId: string): Promise<Athlete[]>;
  save(athlete: Athlete): Promise<void>;
}
Assim, no futuro, DexieAthleteRepository pode ser substituído por ApiAthleteRepository.

19. Arquitetura de camadas
Interface
    ↓
Application Services
    ↓
Domain
    ↓
Repositories
    ↓
IndexedDB ou servidor
Domain
Contém regras puras:

simulação;

progressão;

finanças;

classificação;

recordes;

rivalidades.

Não conhece Vue, HTML ou banco.

Application
Coordena casos de uso:

avançar dia;

inscrever atleta;

contratar treinador;

simular competição;

fechar temporada.

Infrastructure
Dexie;

importação/exportação;

gerador aleatório;

logs;

futuro cliente de API.

Presentation
páginas;

componentes;

navegação;

gráficos;

traduções.

20. Estrutura de diretórios
olympics-sim/
├── docs/
│   ├── index.md
│   ├── vision/
│   │   ├── game-vision.md
│   │   ├── design-pillars.md
│   │   └── glossary.md
│   ├── game-design/
│   │   ├── athletes.md
│   │   ├── competitions.md
│   │   ├── simulation.md
│   │   ├── progression.md
│   │   ├── records.md
│   │   ├── rivalries.md
│   │   ├── economy.md
│   │   └── ai-clubs.md
│   ├── technical/
│   │   ├── architecture.md
│   │   ├── database.md
│   │   ├── save-system.md
│   │   ├── random-seeds.md
│   │   └── migrations.md
│   ├── decisions/
│   │   ├── ADR-001-typescript.md
│   │   ├── ADR-002-indexeddb.md
│   │   └── ADR-003-repository-pattern.md
│   └── balancing/
│       ├── athlete-generation.md
│       ├── simulation-ranges.md
│       └── economy.md
│
├── public/
│   ├── icons/
│   ├── images/
│   └── manifest/
│
├── src/
│   ├── app/
│   │   ├── router/
│   │   ├── stores/
│   │   └── bootstrap/
│   │
│   ├── domain/
│   │   ├── athlete/
│   │   │   ├── Athlete.ts
│   │   │   ├── AthleteProgression.ts
│   │   │   └── AthleteGenerator.ts
│   │   ├── club/
│   │   ├── coach/
│   │   ├── competition/
│   │   ├── country/
│   │   ├── economy/
│   │   ├── olympics/
│   │   ├── records/
│   │   ├── rivalry/
│   │   ├── simulation/
│   │   │   ├── SimulationEngine.ts
│   │   │   ├── RandomGenerator.ts
│   │   │   ├── engines/
│   │   │   │   ├── RaceEngine.ts
│   │   │   │   ├── MarkEngine.ts
│   │   │   │   └── DuelEngine.ts
│   │   │   └── formulas/
│   │   └── season/
│   │
│   ├── application/
│   │   ├── commands/
│   │   ├── queries/
│   │   └── services/
│   │       ├── AdvanceGameDateService.ts
│   │       ├── SimulateCompetitionService.ts
│   │       ├── CloseSeasonService.ts
│   │       └── GenerateWorldService.ts
│   │
│   ├── infrastructure/
│   │   ├── database/
│   │   │   ├── GameDatabase.ts
│   │   │   ├── migrations/
│   │   │   └── repositories/
│   │   ├── persistence/
│   │   ├── random/
│   │   ├── export/
│   │   └── logging/
│   │
│   ├── presentation/
│   │   ├── components/
│   │   ├── layouts/
│   │   ├── pages/
│   │   │   ├── dashboard/
│   │   │   ├── athletes/
│   │   │   ├── competitions/
│   │   │   ├── records/
│   │   │   ├── finances/
│   │   │   └── rankings/
│   │   ├── composables/
│   │   └── formatters/
│   │
│   ├── config/
│   │   ├── sports/
│   │   ├── countries/
│   │   ├── competitions/
│   │   ├── economy/
│   │   └── balance/
│   │
│   ├── shared/
│   │   ├── types/
│   │   ├── errors/
│   │   ├── math/
│   │   ├── dates/
│   │   └── ids/
│   │
│   └── main.ts
│
├── tests/
│   ├── unit/
│   ├── simulation/
│   ├── balancing/
│   ├── integration/
│   └── e2e/
│
├── scripts/
│   ├── generate-world.ts
│   ├── simulate-seasons.ts
│   ├── validate-config.ts
│   └── analyze-balance.ts
│
├── package.json
├── tsconfig.json
├── vite.config.ts
└── README.md
21. Entidades principais do banco
Mundo e calendário
game_saves

worlds

game_calendar

seasons

countries

regions

Pessoas
athletes

athlete_attributes

athlete_history

coaches

staff

contracts

Clubes
clubs

club_finances

club_transactions

club_facilities

club_reputation

Competições
competition_templates

competition_editions

competition_stages

competition_entries

competition_results

performances

Rankings e classificação
rankings

ranking_entries

qualification_campaigns

qualification_status

História
records

record_history

rivalries

awards

hall_of_fame_entries

Configuração
Os dados estáticos podem continuar como JSON versionado, em vez de serem duplicados no banco.

22. Estratégia de armazenamento
Não guarde detalhes desnecessários de toda competição.

Permanentes
medalhistas;

finais nacionais ou superiores;

recordes;

resultados do clube;

resultados importantes de rivais;

rankings de fim de temporada;

Jogos Olímpicos e mundiais.

Resumidos
classificatórias menores da IA;

competições locais antigas;

resultados sem impacto histórico.

Depois de algumas temporadas, um processo de compactação pode transformar resultados secundários em resumos estatísticos.

Também deve existir:

exportação manual do save;

importação;

cópias de segurança;

checksum;

versão do schema;

migrações.

23. Interface mobile
Navegação inferior
No máximo cinco entradas:

Início | Clube | Competições | Mundo | Menu
Dashboard
Mostrar:

próxima competição;

alertas;

atletas em destaque;

saldo;

classificações olímpicas;

recordes recentes;

decisões pendentes.

Princípios
nenhuma tabela horizontal enorme;

cards expansíveis;

filtros em painel inferior;

ações principais acessíveis com o polegar;

atributos exibidos em barras simples;

informações avançadas em telas secundárias;

carregamento em blocos;

listas virtualizadas para muitos atletas.

PWA
Uma PWA permitirá instalação no celular, funcionamento offline e uma transição natural entre site e experiência semelhante a aplicativo. O ecossistema Vite possui ferramentas específicas para adicionar manifest e service worker ao projeto. 

24. Documentação obrigatória
README principal
Deve responder:

o que é o projeto;

como instalar;

como rodar;

como testar;

como gerar um mundo;

onde ficam as regras;

como criar uma modalidade.

Glossário
Definir termos como:

modalidade;

esporte;

prova;

competição;

edição;

fase;

performance;

resultado;

recorde;

ranking;

índice olímpico.

Isso evita que você e a IA usem nomes diferentes para a mesma coisa.

ADRs
Architecture Decision Records registram decisões:

ADR-001: Utilizar TypeScript
ADR-002: IndexedDB com Dexie
ADR-003: Separar domínio da interface
ADR-004: Simulação com seed
ADR-005: Um ano por temporada
Cada ADR informa:

contexto;

decisão;

alternativas;

consequências.

Changelog
Toda alteração relevante deve ser registrada.

25. Regras para desenvolvimento com IA
Crie um arquivo AI_DEVELOPMENT_RULES.md:

1. Não criar uma nova entidade sem atualizar o glossário.
2. Não acessar o banco diretamente a partir de componentes.
3. Toda fórmula deve ficar no domínio ou em configuração.
4. Toda alteração de schema exige migration.
5. Todo novo sistema exige testes unitários.
6. Não usar números mágicos.
7. Não duplicar regras em telas diferentes.
8. Não alterar contratos públicos sem documentar.
9. Sempre executar testes e validação de tipos.
10. Cada tarefa deve modificar um escopo pequeno.
11. Não implementar funcionalidades fora da tarefa.
12. Todos os resultados aleatórios devem utilizar o gerador com seed.
Também recomendo que cada solicitação para a IA siga este formato:

Objetivo:
Arquivos permitidos:
Arquivos proibidos:
Regras de negócio:
Critérios de aceite:
Testes necessários:
Documentação a atualizar:
Nunca peça:

“Implemente todo o sistema de competições.”

Peça:

“Implemente a entidade CompetitionTemplate e seus testes, sem criar interface e sem alterar o banco.”

26. Testes de balanceamento
Além de testes tradicionais, o projeto precisará de simulações massivas.

Exemplo:

Gerar 50 mundos
Simular 40 temporadas em cada mundo
Analisar:
- distribuição de recordes;
- domínio por país;
- idade média dos campeões;
- frequência de surpresas;
- falências;
- inflação salarial;
- talentos geracionais;
- medalhas por continente.
Indicadores úteis:

percentual de favoritos que vencem;

diferença média entre primeiro e segundo;

recordes mundiais por ciclo;

atletas olímpicos por país;

longevidade média;

saldo médio dos clubes;

concentração de medalhas;

evolução média anual por idade.

Esses testes devem rodar sem interface, através de scripts.

27. Ordem de desenvolvimento
Fase 0 — Fundação
visão;

glossário;

arquitetura;

TypeScript;

Vite;

testes;

lint;

regras para IA.

Fase 1 — Simulação isolada
atleta;

atributos;

seed;

distribuição normal;

corrida;

marca;

duelo;

testes estatísticos.

Nenhuma interface complexa ainda.

Fase 2 — Mundo mínimo
países;

clubes;

geração de atletas;

calendário;

temporadas.

Fase 3 — Competições
templates;

inscrições;

fases;

resultados;

rankings.

Fase 4 — Persistência
Dexie;

repositórios;

saves;

migrations;

exportação e importação.

Fase 5 — Gestão
treinadores;

progressão;

infraestrutura;

contratos;

finanças.

Fase 6 — História
recordes;

rivalidades;

Hall da Fama;

aposentadoria;

histórico.

Fase 7 — Ciclo olímpico
índices;

rankings;

limites por país;

classificatórios;

Jogos Olímpicos.

Fase 8 — IA e balanceamento
mercado;

inscrições;

contratação;

finanças;

simulações longas.

Fase 9 — Interface final
dashboard;

navegação mobile;

notificações;

relatórios;

PWA.

28. Decisões iniciais recomendadas
A base oficial do projeto deveria considerar:

Nome temporário: Olympics Sim V2
Plataforma inicial: navegador mobile
Modelo: single-player offline-first
Temporada: um ano
Ciclo principal: quatro temporadas
Banco inicial: IndexedDB com Dexie
Linguagem: TypeScript
Interface: Vue 3
Build: Vite
Testes: Vitest + Playwright
Aleatoriedade: PRNG com seed
Arquitetura: Domain + Application + Infrastructure + Presentation
MVP: quatro modalidades e seis países







