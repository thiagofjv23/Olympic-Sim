Glossário Oficial — Olympics Sim V2
1. Objetivo
Este documento define os termos oficiais usados no projeto Olympics Sim V2.

O glossário deve ser utilizado como referência para:

documentação;

código-fonte;

banco de dados;

interface;

testes;

arquivos de configuração;

solicitações feitas à IA desenvolvedora.

O objetivo é impedir que conceitos iguais recebam nomes diferentes ou que termos semelhantes sejam utilizados para representar entidades distintas.

Sempre que um novo conceito relevante for criado, este documento deverá ser atualizado.

2. Regras de nomenclatura
2.1. Idioma
A documentação e a interface principal do jogo podem ser escritas em português.

Os nomes usados no código devem ser escritos em inglês.

Exemplo:

Português	Código
Atleta	Athlete
Clube	Club
Competição	Competition
Recorde	Record
Temporada	Season
2.2. Singular e plural
Entidades e tipos devem usar nomes no singular.

Athlete
Club
Competition
RecordEntry
Coleções, tabelas e listas devem usar nomes no plural.

athletes
clubs
competitions
records
2.3. Identificadores
Todo identificador persistente deve terminar com Id.

athleteId
clubId
countryId
competitionId
O campo id pode ser usado dentro da própria entidade.

interface Athlete {
  id: string;
  clubId: string;
  countryId: string;
}
2.4. Datas do jogo
Datas pertencentes ao universo simulado devem utilizar o tipo:

GameDate
Datas reais do sistema, como criação do arquivo ou última atualização, devem utilizar:

Date
Nunca misturar uma data do calendário do jogo com uma data real do dispositivo.

3. Conceitos gerais
Jogo
A aplicação completa utilizada pelo jogador.

Inclui todos os sistemas de gestão, simulação, competições, finanças, progressão, recordes, rankings e histórico.

Nome recomendado no código:

Game
O termo não deve ser usado para representar uma partida esportiva.

Mundo
O universo esportivo existente dentro de uma campanha.

Um Mundo contém:

países;

regiões;

clubes;

atletas;

treinadores;

competições;

rankings;

recordes;

rivalidades;

histórico;

economia;

calendário.

Nome recomendado no código:

World
Save
Conjunto persistido de dados que permite continuar uma campanha.

Um Save contém:

Mundo;

clube controlado pelo jogador;

data atual;

configurações;

seed;

versão do banco;

metadados da campanha.

Nome recomendado no código:

GameSave
Evitar usar diferentes nomes, como SaveGame, SaveData e SavedGame, para representar o mesmo conceito.

Campanha
Trajetória completa do jogador dentro de um Save.

A Campanha começa na criação do Mundo e termina quando o jogador decide encerrá-la ou excluir o Save.

Nome recomendado no código:

Campaign
Em muitos casos, Campanha será um conceito de interface e não precisará existir como entidade separada do Save.

Jogador
Pessoa real que utiliza o jogo.

Nome recomendado no código:

Player
O Jogador controla um Clube.

Não confundir com atleta ou competidor.

Clube controlado
Clube administrado diretamente pelo Jogador.

Nome recomendado no código:

playerClub
Não criar uma entidade diferente para o clube do jogador. Ele deve continuar sendo uma entidade Club, diferenciada apenas por sua relação com o Save.

Clube da IA
Clube administrado pelo sistema.

Nome recomendado no código:

aiControlledClub
O Clube da IA deve utilizar as mesmas regras econômicas, esportivas e contratuais aplicadas ao clube do jogador, salvo exceções documentadas.

Seed
Valor utilizado para iniciar um gerador de números pseudoaleatórios.

Uma mesma Seed, aplicada ao mesmo estado e às mesmas regras, deve produzir os mesmos resultados.

Nome recomendado no código:

seed
PRNG
Gerador de números pseudoaleatórios baseado em Seed.

Sigla de:

Pseudo-Random Number Generator
Nome recomendado no código:

SeededRandomGenerator
Toda aleatoriedade relevante do jogo deve passar por esse sistema.

Configuração
Dado estático ou parâmetro ajustável que altera regras ou balanceamento sem modificar diretamente o código.

Exemplos:

pesos de atributos;

valores de premiação;

curvas de idade;

custos de viagem;

popularidade esportiva;

regras de classificação.

Nome recomendado no código:

Config
Regra de negócio
Condição ou comportamento que determina como o universo do jogo funciona.

Exemplos:

um atleta não pode competir em duas provas simultâneas;

um recorde só é atualizado por um resultado válido;

um clube não pode contratar sem recursos suficientes.

As regras de negócio devem permanecer na camada de domínio.

Estado do jogo
Conjunto de informações atuais do Mundo em determinado momento.

Inclui:

data;

finanças;

contratos;

rankings;

atletas;

competições;

inscrições;

recordes.

Nome recomendado no código:

GameState
O termo não deve ser usado como sinônimo de Save.

4. Tempo e calendário
Data do jogo
Data existente no calendário interno do Mundo.

Nome recomendado no código:

GameDate
Pode ser representada por:

interface GameDate {
  year: number;
  month: number;
  day: number;
}
Dia de jogo
Unidade mínima de avanço do calendário.

Nome recomendado no código:

GameDay
Um Dia de jogo pode conter:

treinamentos;

viagens;

competições;

pagamentos;

recuperação;

eventos administrativos.

Semana de jogo
Conjunto de sete Dias de jogo.

Nome recomendado no código:

GameWeek
Pode ser usada para processamento de salários, treinamento e recuperação.

Temporada
Período esportivo equivalente a um ano dentro do jogo.

Uma Temporada contém:

calendário competitivo;

progressão de atletas;

rankings;

campeonatos;

movimentações financeiras;

encerramento anual.

Nome recomendado no código:

Season
Ciclo olímpico
Período de quatro Temporadas que termina com os Jogos Olímpicos.

Nome recomendado no código:

OlympicCycle
Um ciclo deve conter:

início do período classificatório;

competições qualificatórias;

rankings olímpicos;

encerramento da classificação;

Jogos Olímpicos.

Ano olímpico
Quarta Temporada de um Ciclo olímpico.

Nome recomendado no código:

OlympicYear
Não é uma entidade obrigatória. Pode ser uma classificação calculada a partir do ciclo.

Calendário
Estrutura que organiza eventos por Data do jogo.

Nome recomendado no código:

GameCalendar
Evento de calendário
Ocorrência registrada em uma data ou intervalo de datas.

Exemplos:

competição;

viagem;

pagamento;

período de inscrição;

encerramento de temporada.

Nome recomendado no código:

CalendarEvent
Avanço de data
Operação que move o calendário do jogo para uma data futura e processa os eventos existentes no período.

Nome recomendado no código:

AdvanceGameDate
5. Estrutura geográfica
País
Entidade geográfica e esportiva que representa uma nação no Mundo.

Um País possui:

população;

riqueza;

investimento esportivo;

tradição;

popularidade por esporte;

clubes;

atletas;

recordes;

rankings;

delegação olímpica.

Nome recomendado no código:

Country
Região
Divisão interna de um País.

Pode representar:

estado;

província;

departamento;

comunidade;

distrito esportivo.

Nome recomendado no código:

Region
Continente
Agrupamento de Países utilizado em competições, rankings e recordes continentais.

Nome recomendado no código:

Continent
Localidade
Cidade ou local específico associado a um atleta, clube ou competição.

Nome recomendado no código:

Location
Nacionalidade
País esportivamente representado por um atleta.

Nome recomendado no código:

nationalityCountryId
Não confundir com local de nascimento.

País de nascimento
País no qual o atleta nasceu.

Nome recomendado no código:

birthCountryId
No MVP, poderá ser igual à Nacionalidade, mas os conceitos devem permanecer separados.

Federação
Entidade que administra um esporte em determinado território.

Exemplos:

federação nacional;

confederação continental;

federação mundial.

Nome recomendado no código:

Federation
Pode ser apenas uma entidade conceitual no MVP.

6. Estrutura esportiva
Esporte
Grande disciplina esportiva.

Exemplos:

atletismo;

natação;

taekwondo;

tiro com arco.

Nome recomendado no código:

Sport
Modalidade
Subdivisão de um Esporte que agrupa provas semelhantes.

Exemplos no atletismo:

corridas de velocidade;

corridas de fundo;

saltos;

arremessos.

Nome recomendado no código:

Discipline
Para evitar ambiguidade no código, recomenda-se usar Discipline em vez de Modality.

Prova
Evento esportivo específico no qual atletas competem.

Exemplos:

100 metros masculino;

salto em distância feminino;

100 metros livre feminino;

taekwondo até 68 kg masculino.

Nome recomendado no código:

Event
Quando houver risco de confusão com eventos do sistema, usar:

SportEvent
Categoria
Divisão de participação dentro de uma Prova.

Pode ser determinada por:

gênero;

peso;

idade;

classe funcional;

nível competitivo.

Nome recomendado no código:

Category
Categoria de peso
Faixa de peso permitida para participação.

Nome recomendado no código:

WeightCategory
Gênero competitivo
Divisão usada para organizar provas masculinas, femininas ou outras categorias previstas pelo universo do jogo.

Nome recomendado no código:

CompetitionGender
Não deve ser representado por número.

Especialidade
Prova ou grupo de provas nas quais um atleta apresenta maior adequação.

Nome recomendado no código:

Specialty
Prova principal
Prova priorizada na carreira e no treinamento de um atleta.

Nome recomendado no código:

primaryEventId
Prova secundária
Prova adicional compatível com as características de um atleta.

Nome recomendado no código:

secondaryEventIds
Formato esportivo
Família de regras usada para calcular uma disputa.

Exemplos:

corrida;

marca;

duelo;

partida;

pontuação acumulada.

Nome recomendado no código:

SimulationFormat
7. Participantes
Pessoa
Entidade-base para indivíduos existentes no Mundo.

Pode conter dados comuns, como:

nome;

data de nascimento;

país;

gênero;

status.

Nome recomendado no código:

Person
Não é obrigatório usar herança entre pessoas. Composição pode ser preferível.

Atleta
Pessoa que treina e participa de competições esportivas.

Um Atleta possui:

atributos;

idade;

experiência;

moral;

constância;

condição;

potencial;

contrato;

histórico;

resultados;

recordes;

ranking.

Nome recomendado no código:

Athlete
Treinador
Profissional responsável por influenciar o desenvolvimento dos atletas.

Nome recomendado no código:

Coach
Staff
Profissional contratado pelo Clube que não atua como atleta.

Nome recomendado no código:

StaffMember
O termo pode incluir:

treinador;

fisioterapeuta;

olheiro;

diretor;

analista.

No MVP, Treinador poderá ser o único tipo de Staff implementado.

Olheiro
Profissional responsável por descobrir e avaliar atletas.

Nome recomendado no código:

Scout
Atleta jovem
Atleta abaixo de uma idade definida pelas regras do esporte ou da competição.

Nome recomendado no código:

YouthAthlete
A classificação deve ser calculada, e não armazenada permanentemente.

Atleta veterano
Atleta experiente ou próximo do final de sua carreira.

Nome recomendado no código:

VeteranAthlete
Deve ser uma classificação calculada.

Atleta livre
Atleta sem contrato ativo com um Clube.

Nome recomendado no código:

FreeAgentAthlete
Atleta geracional
Atleta extremamente raro, com capacidade muito acima da média histórica.

Nome recomendado no código:

GenerationalTalent
Esse status não precisa ser exibido diretamente ao jogador.

Delegação
Conjunto de atletas e membros de staff que representam um País ou Clube em uma competição.

Nome recomendado no código:

Delegation
8. Atributos dos atletas
Atributo
Valor numérico que representa uma capacidade do atleta.

Nome recomendado no código:

Attribute
Atributo universal
Atributo existente em todos os atletas, independentemente do esporte.

Exemplos:

experiência;

moral;

constância;

condição.

Nome recomendado no código:

UniversalAttribute
Atributo esportivo
Atributo específico usado em determinada Prova ou Esporte.

Exemplos:

velocidade;

força;

técnica;

precisão;

resistência.

Nome recomendado no código:

SportAttribute
Idade
Quantidade de anos completos desde o nascimento do atleta na Data do jogo.

Nome recomendado no código:

age
A Idade deve ser calculada a partir da data de nascimento.

Experiência
Atributo que representa vivência competitiva e capacidade de lidar com situações esportivas conhecidas.

Nome recomendado no código:

experience
A Experiência pode reduzir efeitos negativos de pressão e erros.

Moral
Estado emocional atual do atleta.

Nome recomendado no código:

morale
A Moral pode ser influenciada por:

resultados;

salário;

patrocínio;

rivalidades;

falta de competições;

relacionamento com treinador;

classificação olímpica.

Constância
Capacidade de produzir resultados próximos de seu desempenho esperado.

Nome recomendado no código:

consistency
Atletas com baixa Constância apresentam maior variação aleatória.

Atletas com alta Constância apresentam resultados mais previsíveis.

Condição
Estado físico momentâneo do atleta.

Nome recomendado no código:

condition
Não confundir com Aptidão técnica ou Potencial.

Aptidão
Capacidade atual do atleta em determinado atributo ou prova.

Nome recomendado no código:

ability
Potencial real
Limite aproximado de desenvolvimento que um atleta pode alcançar.

Nome recomendado no código:

truePotential
Deve permanecer oculto ao jogador.

Potencial estimado
Avaliação imperfeita do Potencial real.

Nome recomendado no código:

estimatedPotential
Pode variar de acordo com a qualidade do treinador ou olheiro.

Curva de maturação
Modelo que define a velocidade e o momento de desenvolvimento de um atleta.

Exemplos:

precoce;

normal;

tardia.

Nome recomendado no código:

MaturationCurve
Auge
Período da carreira em que o atleta possui maior capacidade de desempenho.

Nome recomendado no código:

PeakPeriod
Declínio
Redução gradual das capacidades do atleta após o auge.

Nome recomendado no código:

Decline
Longevidade
Tendência de um atleta manter desempenho por mais tempo.

Nome recomendado no código:

longevity
Ambição
Característica que influencia objetivos, satisfação, contratos e decisões de carreira.

Nome recomendado no código:

ambition
Estrela
Traço extremamente raro associado à capacidade de produzir desempenhos excepcionais e resistir a grandes ocasiões.

Nome recomendado no código:

starFactor
A Estrela não deve substituir técnica, experiência ou constância.

Resistência à pressão
Capacidade de manter o desempenho em competições importantes.

Nome recomendado no código:

pressureResistance
Pode ser calculada a partir de Experiência, Constância e Estrela.

Tendência a lesão
Probabilidade relativa de sofrer lesões.

Nome recomendado no código:

injuryProneness
Sistema opcional para versões posteriores ao MVP.

9. Desenvolvimento e treinamento
Treinamento
Processo automático que modifica as capacidades dos atletas ao longo do tempo.

Nome recomendado no código:

Training
Sessão de treinamento
Unidade individual de atividade de treino.

Nome recomendado no código:

TrainingSession
Não precisa ser simulada individualmente no MVP.

Ciclo de treinamento
Período usado para calcular evolução, desgaste e recuperação.

Nome recomendado no código:

TrainingCycle
Pode corresponder a uma semana do jogo.

Ganho de atributo
Aumento de um atributo como resultado de treinamento e desenvolvimento.

Nome recomendado no código:

AttributeGain
Taxa de desenvolvimento
Velocidade com que um atleta se aproxima de seu Potencial real.

Nome recomendado no código:

developmentRate
Carga competitiva
Quantidade e intensidade de competições disputadas em determinado período.

Nome recomendado no código:

competitionLoad
Fadiga
Efeito temporário provocado por treino, viagem ou competição.

Nome recomendado no código:

fatigue
Caso seja implementada, deve ser diferente de Condição.

Recuperação
Processo de redução de fadiga e restauração da condição física.

Nome recomendado no código:

Recovery
Qualidade do treinador
Capacidade geral de um Treinador desenvolver atletas.

Nome recomendado no código:

coachingQuality
Especialidade do treinador
Esporte, modalidade ou perfil de atleta no qual o Treinador possui maior eficiência.

Nome recomendado no código:

coachSpecialty
Capacidade de atletas
Número máximo de atletas que um Treinador consegue acompanhar com eficiência.

Nome recomendado no código:

athleteCapacity
Sobrecarga do treinador
Penalidade aplicada quando o número de atletas sob responsabilidade do Treinador supera sua capacidade.

Nome recomendado no código:

coachOverload
10. Clubes
Clube
Organização esportiva que contrata, desenvolve e inscreve atletas em competições.

Nome recomendado no código:

Club
Elenco
Conjunto de atletas contratados por um Clube.

Nome recomendado no código:

Roster
Staff do clube
Conjunto de profissionais contratados pelo Clube.

Nome recomendado no código:

ClubStaff
Prestígio do clube
Reputação esportiva acumulada pelo Clube.

Nome recomendado no código:

clubPrestige
Pode influenciar:

contratações;

patrocínios;

interesse de atletas;

convites;

salários.

Reputação
Percepção geral de uma entidade dentro do Mundo.

Nome recomendado no código:

Reputation
Prestígio e Reputação não devem ser utilizados como sinônimos sem definição explícita.

Recomendação:

Prestígio: valor histórico e esportivo;

Reputação: percepção atual.

Instalação
Estrutura física do Clube que fornece bônus ou capacidade operacional.

Nome recomendado no código:

Facility
Nível de instalação
Grau de desenvolvimento de uma Instalação.

Nome recomendado no código:

facilityLevel
Centro de treinamento
Instalação que melhora o desenvolvimento dos atletas.

Nome recomendado no código:

TrainingCenter
Centro de recuperação
Instalação que melhora condição, recuperação e prevenção de lesões.

Nome recomendado no código:

RecoveryCenter
Centro de recrutamento
Instalação que melhora descoberta e avaliação de atletas.

Nome recomendado no código:

RecruitmentCenter
Melhoria de instalação
Investimento do jogador que eleva o nível de uma Instalação. Nunca é instantânea nem
gratuita: tem custo (pago ao iniciar), nível-alvo limitado pelo máximo da instalação e
duração em temporadas — a instalação só sobe de nível quando a melhoria conclui.

Nome recomendado no código:

FacilityUpgrade
Diretriz do atleta
Escolhas do jogador para um atleta do seu clube, persistidas entre temporadas e que
dirigem a simulação: prova principal, treinador designado e se o atleta compete ou
descansa (descansar não rende experiência e recupera condição pela instalação de
recuperação).

Nome recomendado no código:

AthleteDirective
Identidade do clube
Conjunto de características históricas e estratégicas do Clube.

Pode incluir:

esportes prioritários;

perfil de contratação;

região;

tradição;

cores;

filosofia.

Nome recomendado no código:

ClubIdentity
Perfil de clube
Modelo usado pela IA para orientar decisões de um Clube.

Exemplos:

formador;

comprador;

vendedor;

regional;

especialista;

multiesportivo.

Nome recomendado no código:

ClubProfile
11. Contratos e mercado
Contrato
Acordo entre Clube e atleta ou membro do staff.

Nome recomendado no código:

Contract
Contrato de atleta
Contrato entre um Clube e um Atleta.

Nome recomendado no código:

AthleteContract
Contrato de staff
Contrato entre um Clube e um membro do Staff.

Nome recomendado no código:

StaffContract
Salário
Pagamento periódico definido em contrato.

Nome recomendado no código:

salary
Duração do contrato
Período entre início e término de um contrato.

Nome recomendado no código:

contractDuration
Renovação
Criação de um novo período contratual para alguém que já pertence ao Clube.

Nome recomendado no código:

ContractRenewal
Rescisão
Encerramento antecipado de um contrato.

Nome recomendado no código:

ContractTermination
Multa rescisória
Valor necessário para encerrar ou adquirir um contrato em determinadas condições.

Nome recomendado no código:

releaseClause
Mercado
Sistema no qual clubes contratam, vendem ou dispensam atletas e staff.

Nome recomendado no código:

Market
Transferência
Movimentação contratual de um atleta entre clubes.

Nome recomendado no código:

Transfer
Taxa de transferência
Valor pago ao Clube de origem pela contratação de um atleta.

Nome recomendado no código:

transferFee
Proposta
Oferta de salário e duração feita por um Clube a um atleta ou treinador. A resposta é
aceitar, recusar ou contrapor, ponderando ambição/reputação, salário, prestígio,
oportunidade esportiva, duração e clube atual. A fórmula e os atributos ocultos nunca são
exibidos; a interface só mostra o salário que seria aceito (`expectedSalary`).

Nome recomendado no código:

Offer
Valor de mercado
Estimativa financeira de um atleta ou profissional.

Nome recomendado no código:

marketValue
Anúncio de transferência
Atleta disponibilizado para transferência pelo seu clube, com uma taxa pedida. Um clube
comprador paga a taxa ao vendedor e negocia salário/duração com o atleta.

Nome recomendado no código:

TransferListing
Multa de rescisão
Valor devido ao demitir um contratado **durante** o contrato: salário × temporadas
restantes × percentual de rescisão. Ao fim do contrato (0 temporada restante) não há multa.

Nome recomendado no código:

firingPenalty
Bônus de assinatura
Valor pago ao fechar (contratação ou renovação), múltiplo do salário. Entra no extrato.

Nome recomendado no código:

signingBonus
Agente livre
Pessoa sem contrato que pode negociar diretamente com clubes.

Nome recomendado no código:

FreeAgent
12. Competições
Competição
Evento organizado que reúne participantes para disputar uma ou mais Provas.

Nome recomendado no código:

Competition
Template de competição
Configuração reutilizável que define as regras gerais de uma Competição.

Nome recomendado no código:

CompetitionTemplate
Exemplos de informações contidas:

nível;

frequência;

formato;

fases;

premiações;

regras de classificação;

limite de participantes.

Edição de competição
Instância de uma Competição realizada em uma temporada específica.

Nome recomendado no código:

CompetitionEdition
Exemplo:

Campeonato Mundial de 2032;

Jogos Olímpicos de 2036.

Nível competitivo
Classificação hierárquica de uma Competição.

Nome recomendado no código:

CompetitionLevel
Valores sugeridos:

LOCAL
REGIONAL
NATIONAL
CONTINENTAL
WORLD
OLYMPIC
Prestígio da competição
Importância histórica e esportiva de uma Competição.

Nome recomendado no código:

competitionPrestige
Formato de competição
Estrutura usada para organizar participantes e determinar vencedores.

Nome recomendado no código:

CompetitionFormat
Fase
Parte de uma Competição.

Exemplos:

classificatória;

grupos;

oitavas de final;

quartas de final;

semifinal;

final.

Nome recomendado no código:

CompetitionStage
Rodada
Conjunto de disputas pertencentes a uma mesma etapa.

Nome recomendado no código:

Round
Bateria
Grupo de atletas que disputa uma corrida classificatória ao mesmo tempo.

Nome recomendado no código:

Heat
Série
Grupo ou subdivisão classificatória de uma prova.

Nome recomendado no código:

Series
Usar somente quando o esporte exigir um conceito diferente de Bateria.

Chave
Estrutura de confrontos eliminatórios.

Nome recomendado no código:

Bracket
Confronto
Disputa direta entre dois ou mais participantes dentro de uma fase.

Nome recomendado no código:

Matchup
Partida
Disputa esportiva que produz um placar ou vencedor.

Nome recomendado no código:

Match
Etapa
Competição individual pertencente a um circuito ou liga.

Nome recomendado no código:

TourEvent
Evitar usar Stage para Etapa de circuito, pois Stage será reservado para Fase.

Circuito
Conjunto de competições relacionadas que atribuem pontos ao longo da temporada.

Nome recomendado no código:

Circuit
Liga
Competição persistente baseada em pontos acumulados ou confrontos recorrentes.

Nome recomendado no código:

League
Mata-mata
Formato eliminatório no qual participantes são removidos após derrotas.

Nome recomendado no código:

Knockout
Repescagem
Sistema que permite a participantes derrotados retornar à disputa por determinadas posições ou medalhas.

Nome recomendado no código:

Repechage
Final direta
Formato no qual todos os participantes válidos disputam diretamente a decisão.

Nome recomendado no código:

DirectFinal
Inscrição
Registro de um atleta, clube ou delegação em uma Competição ou Prova.

Nome recomendado no código:

CompetitionEntry
Prazo de inscrição
Intervalo no qual participantes podem ser inscritos.

Nome recomendado no código:

RegistrationPeriod
Taxa de inscrição
Valor pago para participar de uma Competição.

Nome recomendado no código:

entryFee
Critério de entrada
Regra necessária para que um participante possa disputar uma Competição.

Nome recomendado no código:

EntryRequirement
Convite
Autorização especial para participar de uma Competição sem cumprir o método comum de classificação.

Nome recomendado no código:

Invitation
Cabeça de chave
Participante posicionado em uma chave de acordo com ranking ou desempenho anterior.

Nome recomendado no código:

SeededParticipant
Não confundir com Seed aleatória.

13. Simulação
Simulação
Processo matemático usado para gerar o resultado de uma disputa.

Nome recomendado no código:

Simulation
Motor de simulação
Componente responsável por executar as regras de um tipo de disputa.

Nome recomendado no código:

SimulationEngine
Motor de corrida
Motor que produz resultados medidos por tempo.

Nome recomendado no código:

RaceEngine
Motor de marca
Motor que produz resultados medidos por distância, altura, peso ou pontos.

Nome recomendado no código:

MarkEngine
Motor de duelo
Motor que produz resultados em confrontos diretos divididos em ações ou períodos.

Nome recomendado no código:

DuelEngine
Motor de partida
Motor que produz resultados por placar em esportes de partida.

Nome recomendado no código:

MatchEngine
Força técnica
Valor calculado a partir dos atributos esportivos relevantes para uma Prova.

Nome recomendado no código:

technicalStrength
Desempenho esperado
Valor médio que um atleta deveria produzir antes das variações da disputa.

Nome recomendado no código:

expectedPerformance
Desempenho final
Valor utilizado para converter a atuação simulada em um resultado esportivo.

Nome recomendado no código:

finalPerformance
Modificador
Valor que aumenta ou reduz outro valor durante um cálculo.

Nome recomendado no código:

Modifier
Peso de atributo
Importância relativa de um atributo dentro da fórmula de uma Prova.

Nome recomendado no código:

attributeWeight
Aleatoriedade
Variação não determinística controlada pelo PRNG.

Nome recomendado no código:

randomness
Fator de sorte
Variação aleatória aplicada ao desempenho de um atleta em uma disputa.

Nome recomendado no código:

luckFactor
A amplitude do Fator de sorte deve ser influenciada pela Constância.

Distribuição normal
Distribuição estatística na qual valores próximos da média são mais frequentes e valores extremos são raros.

Nome recomendado no código:

NormalDistribution
Pressão competitiva
Influência da importância da competição sobre o desempenho do atleta.

Nome recomendado no código:

competitivePressure
Importância da competição
Valor que representa quanto uma disputa influencia pressão, experiência, moral e legado.

Nome recomendado no código:

competitionImportance
Resultado válido
Resultado que cumpre todas as condições necessárias para rankings, recordes ou classificação.

Nome recomendado no código:

ValidResult
Resultado inválido
Resultado que não pode ser usado para determinados sistemas.

Exemplos:

desclassificação;

abandono;

irregularidade;

condição ambiental inválida;

erro de inscrição.

Nome recomendado no código:

InvalidResult
Desclassificação
Remoção de um participante por violação de regra.

Nome recomendado no código:

Disqualification
Abandono
Encerramento da participação antes da conclusão da disputa.

Nome recomendado no código:

DidNotFinish
Sigla permitida na interface:

DNF
Não iniciou
Participante inscrito que não começou a disputa.

Nome recomendado no código:

DidNotStart
Sigla permitida:

DNS
14. Resultados e performances
Performance
Atuação individual de um atleta em uma tentativa, corrida, combate ou partida.

Nome recomendado no código:

Performance
Uma Performance contém o valor esportivo produzido.

Resultado
Posição ou consequência oficial produzida por uma disputa.

Nome recomendado no código:

Result
Exemplo:

Performance: 9,91 segundos;

Resultado: primeiro lugar e medalha de ouro.

Valor da performance
Medida numérica oficial produzida pelo atleta.

Nome recomendado no código:

performanceValue
Unidade
Forma de medida de uma Performance.

Exemplos:

segundos;

metros;

pontos;

quilogramas.

Nome recomendado no código:

PerformanceUnit
Colocação
Posição final de um participante.

Nome recomendado no código:

placement
Classificação de fase
Resultado que permite ao participante avançar para a próxima Fase.

Nome recomendado no código:

StageQualification
Tentativa
Uma das oportunidades de execução dentro de uma prova de marca ou precisão.

Nome recomendado no código:

Attempt
Melhor marca
Maior ou menor valor válido de um conjunto de Performances, dependendo da Prova.

Nome recomendado no código:

BestMark
Resultado pessoal
Performance pertencente ao histórico individual de um atleta.

Nome recomendado no código:

PersonalPerformance
Melhor marca pessoal
Melhor Performance válida da carreira de um atleta em uma Prova.

Nome recomendado no código:

PersonalBest
Sigla permitida:

PB
Melhor marca da temporada
Melhor Performance válida de um atleta na temporada atual.

Nome recomendado no código:

SeasonBest
Sigla permitida:

SB
Resultado oficial
Resultado confirmado e imutável após o encerramento da disputa.

Nome recomendado no código:

OfficialResult
Resultado provisório
Resultado ainda sujeito a processamento ou validação.

Nome recomendado no código:

ProvisionalResult
15. Rankings e classificação
Ranking
Lista ordenada de participantes baseada em pontos, marcas ou resultados.

Nome recomendado no código:

Ranking
Entrada de ranking
Registro de um participante dentro de um Ranking.

Nome recomendado no código:

RankingEntry
Posição no ranking
Colocação atual de um participante.

Nome recomendado no código:

rankingPosition
Pontos de ranking
Pontuação acumulada para posicionamento em um Ranking.

Nome recomendado no código:

rankingPoints
Período de ranking
Intervalo de resultados considerados.

Nome recomendado no código:

RankingPeriod
Ranking mundial
Ranking que reúne participantes de todos os países.

Nome recomendado no código:

WorldRanking
Ranking nacional
Ranking restrito a participantes de um País.

Nome recomendado no código:

NationalRanking
Classificação
Processo pelo qual um participante conquista o direito de disputar uma competição.

Nome recomendado no código:

Qualification
Classificado
Participante que garantiu formalmente uma vaga.

Nome recomendado no código:

QualifiedParticipant
Elegível
Participante que cumpre os requisitos básicos, mas ainda não garantiu vaga.

Nome recomendado no código:

EligibleParticipant
Índice classificatório
Performance mínima ou máxima necessária para uma vaga.

Nome recomendado no código:

QualificationStandard
Vaga
Direito de participação disponível em uma competição.

Nome recomendado no código:

QualificationSlot
Vaga nominal
Vaga pertencente a um atleta específico.

Nome recomendado no código:

AthleteQuotaSlot
Vaga nacional
Vaga pertencente a um País, que poderá selecionar um representante.

Nome recomendado no código:

CountryQuotaSlot
Limite por país
Quantidade máxima de atletas que um País pode inscrever em uma Prova.

Nome recomendado no código:

maxAthletesPerCountry
Campanha classificatória
Conjunto de competições e regras que determina os classificados para um evento.

Nome recomendado no código:

QualificationCampaign
Situação classificatória
Estado atual de um participante em relação a uma vaga.

Nome recomendado no código:

QualificationStatus
Valores sugeridos:

NOT_ELIGIBLE
ELIGIBLE
IN_QUALIFICATION_ZONE
QUALIFIED
RESERVE
ELIMINATED
Zona de classificação
Faixa de posições que atualmente receberia vaga.

Nome recomendado no código:

QualificationZone
Reserva
Participante que poderá assumir uma vaga caso outro seja removido.

Nome recomendado no código:

ReserveParticipant
Universalidade
Mecanismo que oferece vagas a países com baixa representação esportiva.

Nome recomendado no código:

UniversalitySlot
16. Jogos Olímpicos
Jogos Olímpicos
Principal competição multiesportiva do Mundo, realizada ao final de cada Ciclo olímpico.

Nome recomendado no código:

OlympicGames
Edição olímpica
Instância dos Jogos Olímpicos realizada em um ano específico.

Nome recomendado no código:

OlympicEdition
Programa olímpico
Conjunto de Esportes e Provas presentes em uma Edição olímpica.

Nome recomendado no código:

OlympicProgram
Delegação olímpica
Conjunto de atletas que representa um País nos Jogos Olímpicos.

Nome recomendado no código:

OlympicDelegation
Classificação olímpica
Processo de definição dos participantes dos Jogos Olímpicos.

Nome recomendado no código:

OlympicQualification
Ranking olímpico
Ranking utilizado total ou parcialmente para distribuir vagas olímpicas.

Nome recomendado no código:

OlympicRanking
Índice olímpico
Performance exigida para classificação olímpica.

Nome recomendado no código:

OlympicStandard
Medalha olímpica
Premiação recebida por colocação nos Jogos Olímpicos.

Nome recomendado no código:

OlympicMedal
Recorde olímpico
Melhor Performance válida registrada na história dos Jogos Olímpicos.

Nome recomendado no código:

OlympicRecord
17. Recordes
Recorde
Melhor Performance válida registrada dentro de um escopo específico.

Nome recomendado no código:

RecordEntry
Recomenda-se evitar usar apenas Record, pois esse termo pode conflitar com estruturas genéricas da linguagem.

Escopo de recorde
Entidade ou território ao qual um Recorde pertence.

Nome recomendado no código:

RecordScope
Valores sugeridos:

PERSONAL
CLUB
REGION
COUNTRY
CONTINENT
WORLD
COMPETITION
OLYMPIC
Recorde pessoal
Melhor Performance da carreira de um atleta.

Nome recomendado no código:

PersonalRecord
No contexto esportivo, pode ser equivalente a Melhor marca pessoal.

Escolher apenas um termo na interface de cada idioma.

Recorde do clube
Melhor Performance obtida por um atleta enquanto representava determinado Clube.

Nome recomendado no código:

ClubRecord
Recorde regional
Melhor Performance associada a uma Região.

Nome recomendado no código:

RegionalRecord
Recorde nacional
Melhor Performance associada a um País.

Nome recomendado no código:

NationalRecord
Recorde continental
Melhor Performance associada a um Continente.

Nome recomendado no código:

ContinentalRecord
Recorde mundial
Melhor Performance válida registrada em todo o Mundo.

Nome recomendado no código:

WorldRecord
Recorde da competição
Melhor Performance válida registrada na história de uma Competição.

Nome recomendado no código:

CompetitionRecord
Detentor do recorde
Atleta que possui um Recorde ativo.

Nome recomendado no código:

recordHolderAthleteId
Recorde ativo
Recorde atualmente válido como melhor marca de seu escopo.

Nome recomendado no código:

activeRecord
Recorde superado
Recorde histórico que deixou de ser a melhor marca ativa.

Nome recomendado no código:

supersededRecord
Quebra de recorde
Evento no qual uma Performance válida supera um Recorde ativo.

Nome recomendado no código:

RecordBreak
Igualação de recorde
Evento no qual uma Performance iguala exatamente o valor de um Recorde ativo.

Nome recomendado no código:

RecordTie
Histórico de recorde
Sequência cronológica de recordes ativos e superados dentro de um mesmo escopo.

Nome recomendado no código:

RecordHistory
Progressão do recorde
Evolução dos valores de um Recorde ao longo do tempo.

Nome recomendado no código:

RecordProgression
18. Rivalidades
Rivalidade
Relação competitiva especial formada entre dois atletas após encontros relevantes.

Nome recomendado no código:

Rivalry
Pontuação de rivalidade
Valor acumulado que representa a intensidade da relação competitiva.

Nome recomendado no código:

rivalryScore
Encontro
Ocorrência na qual dois atletas participam da mesma disputa ou confronto.

Nome recomendado no código:

RivalryEncounter
Encontro relevante
Encontro que contribui para a criação ou progressão de uma Rivalidade.

Exemplos:

final;

semifinal;

resultado apertado;

quebra de recorde;

disputa por vaga olímpica.

Nome recomendado no código:

SignificantEncounter
Rival principal
Adversário com maior pontuação de Rivalidade em relação a um atleta.

Nome recomendado no código:

primaryRivalId
Bônus de rivalidade
Pequeno modificador de motivação aplicado quando rivais se encontram.

Nome recomendado no código:

rivalryMotivationBonus
Domínio da rivalidade
Situação na qual um atleta possui vantagem significativa no histórico de confrontos.

Nome recomendado no código:

rivalryDominance
Histórico de confrontos
Registro de resultados entre dois rivais.

Nome recomendado no código:

HeadToHeadHistory
19. Progressão de carreira
Carreira
Período completo entre a geração de um atleta e sua aposentadoria.

Nome recomendado no código:

Career
Início de carreira
Momento em que o atleta passa a existir como competidor ativo.

Nome recomendado no código:

careerStartDate
Fase da carreira
Classificação do momento atual da carreira.

Nome recomendado no código:

CareerStage
Valores sugeridos:

PROSPECT
DEVELOPING
PRIME
VETERAN
DECLINING
RETIRED
Prospecto
Atleta jovem ou pouco desenvolvido com possibilidade de evolução relevante.

Nome recomendado no código:

Prospect
Evolução
Mudança positiva ou negativa dos atributos ao longo do tempo.

Nome recomendado no código:

Progression
Regressão
Redução de atributos por idade, falta de treino ou outros fatores.

Nome recomendado no código:

Regression
Aposentadoria
Encerramento da carreira esportiva de um atleta.

Nome recomendado no código:

Retirement
Atleta aposentado
Atleta que encerrou sua participação competitiva.

Nome recomendado no código:

RetiredAthlete
O registro do atleta não deve ser removido do banco.

Retrato anual do atleta
Registro serializável do estado **visível** de um atleta ao fim de uma temporada
(idade, clube, treinador, aptidões, atributos visíveis, potencial estimado, diretriz
de participação e se o atleta se aposentou naquela temporada — `retiredThisSeason`),
usado para mostrar a evolução ao longo da carreira. Grava-se exatamente um por atleta
processado na temporada — **inclusive quem se aposenta**, que recebe o retrato final
antes de sair do elenco ativo; o aposentado conserva todos os anteriores e não recebe
retratos posteriores. Nunca contém atributos ocultos, e a diferença entre temporadas é
derivada dos próprios retratos (nunca armazenada em duplicidade).

Nome recomendado no código:

AthleteSeasonSnapshot

Motivo da aposentadoria
Fator principal registrado para o encerramento da carreira.

Nome recomendado no código:

RetirementReason
Legado
Valor histórico acumulado por uma pessoa ou entidade.

Nome recomendado no código:

legacyScore
Pode considerar:

medalhas;

títulos;

recordes;

longevidade;

rivalidades;

feitos olímpicos.

20. Hall da Fama
Hall da Fama
Registro permanente de atletas ou profissionais com legado relevante.

Nome recomendado no código:

HallOfFame
Entrada no Hall da Fama
Registro da inclusão de uma pessoa em um Hall da Fama.

Nome recomendado no código:

HallOfFameEntry
Hall da Fama do clube
Hall da Fama específico de um Clube.

Nome recomendado no código:

ClubHallOfFame
Hall da Fama nacional
Hall da Fama associado a um País.

Nome recomendado no código:

NationalHallOfFame
Hall da Fama mundial
Hall da Fama de maior prestígio do Mundo.

Nome recomendado no código:

WorldHallOfFame
Critério de elegibilidade
Condição mínima para ingresso em um Hall da Fama.

Nome recomendado no código:

HallOfFameEligibility
Indução
Ato formal de entrada no Hall da Fama.

Nome recomendado no código:

Induction
21. Finanças
Finanças do clube
Sistema que controla receitas, despesas, saldo e obrigações de um Clube.

Nome recomendado no código:

ClubFinances
Saldo
Quantidade atual de dinheiro disponível.

Nome recomendado no código:

balance
Receita
Entrada de dinheiro.

Nome recomendado no código:

Revenue
Despesa
Saída de dinheiro.

Nome recomendado no código:

Expense
Transação financeira
Registro individual de uma movimentação de dinheiro.

Nome recomendado no código:

FinancialTransaction
Categoria financeira
Classificação de uma Transação financeira. Receitas: patrocínio (SPONSORSHIP),
premiações (PRIZE_MONEY). Despesas: salários (PAYROLL), manutenção (MAINTENANCE),
inscrições (ENTRY_FEES), viagens (TRAVEL), transferências (TRANSFER), melhorias de
instalação (FACILITY_UPGRADE), contratação de treinador (COACH_FEE), bônus de assinatura
(SIGNING_BONUS) e multa de rescisão (RELEASE_PENALTY). Todo valor exibido deriva das mesmas
regras de economia usadas na simulação.

Nome recomendado no código:

FinancialCategory
Manutenção
Despesa periódica associada à operação do Clube e de suas instalações.

Nome recomendado no código:

MaintenanceCost
Folha salarial
Soma dos salários pagos pelo Clube em um período.

Nome recomendado no código:

Payroll
Custo de viagem
Despesa gerada pelo deslocamento para uma Competição.

Nome recomendado no código:

TravelCost
Premiação
Valor financeiro recebido por desempenho em competição.

Nome recomendado no código:

PrizeMoney
Bônus estatal
Pagamento recebido pelo Clube em razão de resultados ou classificações internacionais de seus atletas.

Nome recomendado no código:

StateBonus
Patrocínio
Acordo financeiro entre uma marca e um Clube ou atleta.

Nome recomendado no código:

Sponsorship
Patrocínio do clube
Patrocínio cujo beneficiário principal é o Clube.

Nome recomendado no código:

ClubSponsorship
Patrocínio individual
Patrocínio associado a um atleta.

Nome recomendado no código:

AthleteSponsorship
Valor do patrocínio
Pagamento associado a um contrato de patrocínio.

Nome recomendado no código:

sponsorshipValue
Orçamento
Planejamento de receitas e despesas de um período.

Nome recomendado no código:

Budget
Reserva financeira
Valor que um Clube procura manter para evitar insolvência.

Nome recomendado no código:

financialReserve
Insolvência
Situação na qual um Clube não consegue cumprir suas obrigações financeiras.

Nome recomendado no código:

Insolvency
Falência
Estado extremo de incapacidade financeira.

Nome recomendado no código:

Bankruptcy
O uso desse sistema deve ser definido cuidadosamente para não encerrar campanhas de forma injusta.

22. Geração de atletas
Geração de atletas
Processo que cria novos atletas para o Mundo.

Nome recomendado no código:

AthleteGeneration
Gerador de atletas
Serviço responsável por criar atletas com base nas configurações do Mundo.

Nome recomendado no código:

AthleteGenerator
Coorte
Grupo de atletas gerados em um mesmo período.

Nome recomendado no código:

AthleteCohort
Base de talentos
Conjunto potencial de novos atletas disponíveis em determinado País, Região ou Esporte.

Nome recomendado no código:

TalentPool
Volume de geração
Quantidade de atletas criada para determinado território e esporte.

Nome recomendado no código:

generationVolume
Qualidade média
Valor central esperado dos atributos de um grupo gerado.

Nome recomendado no código:

averageQuality
Distribuição de talentos
Modelo estatístico usado para definir a frequência de atletas comuns, fortes, excepcionais e geracionais.

Nome recomendado no código:

TalentDistribution
Percentil
Posição relativa de um valor dentro de uma distribuição.

Nome recomendado no código:

percentile
Talento regional
Atleta competitivo principalmente em nível Regional.

Nome recomendado no código:

RegionalLevelTalent
Talento nacional
Atleta competitivo em nível Nacional.

Nome recomendado no código:

NationalLevelTalent
Talento continental
Atleta competitivo em nível Continental.

Nome recomendado no código:

ContinentalLevelTalent
Talento mundial
Atleta competitivo em nível Mundial.

Nome recomendado no código:

WorldLevelTalent
Popularidade esportiva
Grau de interesse e participação de um Esporte em determinado País.

Nome recomendado no código:

sportPopularity
Tradição esportiva
Força histórica de um País em determinado Esporte.

Nome recomendado no código:

sportTradition
Infraestrutura esportiva nacional
Qualidade geral dos recursos disponíveis para determinada modalidade em um País.

Nome recomendado no código:

nationalSportInfrastructure
Investimento esportivo
Quantidade de recursos destinados ao desenvolvimento esportivo.

Nome recomendado no código:

sportsInvestment
Perfil esportivo nacional
Conjunto de características de um País para um Esporte específico.

Nome recomendado no código:

CountrySportProfile
Significância do país
Peso relativo de um País na geração de volume e qualidade de atletas.

Nome recomendado no código:

countrySignificance
Deve considerar mais do que população.

23. Inteligência artificial
IA
Sistema que controla entidades não administradas pelo jogador.

Nome recomendado no código:

AI
IA de clube
Sistema que toma decisões por um Clube da IA.

Nome recomendado no código:

ClubAI
Perfil estratégico
Conjunto de prioridades usado pela IA para tomar decisões.

Nome recomendado no código:

StrategicProfile
Necessidade do elenco
Deficiência ou oportunidade identificada pela IA no conjunto de atletas.

Nome recomendado no código:

RosterNeed
Avaliação de contratação
Pontuação usada pela IA para decidir se deve contratar alguém.

Nome recomendado no código:

RecruitmentEvaluation
Avaliação de inscrição
Pontuação usada pela IA para decidir em quais competições inscrever um atleta.

Nome recomendado no código:

EntryEvaluation
Prioridade competitiva
Importância atribuída pela IA a uma competição.

Nome recomendado no código:

CompetitionPriority
Comportamento da IA
Conjunto de decisões e regras que determinam como a IA atua.

Nome recomendado no código:

AIBehavior
Tomada de decisão
Processo de escolha entre ações disponíveis.

Nome recomendado no código:

DecisionMaking
24. História e estatísticas
Histórico
Conjunto de fatos passados armazenados no Save.

Nome recomendado no código:

History
Evento histórico
Ocorrência relevante preservada permanentemente.

Exemplos:

medalha olímpica;

recorde mundial;

aposentadoria;

rivalidade histórica;

título importante.

Nome recomendado no código:

HistoricalEvent
Conquista
Feito relevante alcançado por atleta, Clube ou País.

Nome recomendado no código:

Achievement
Título
Vitória oficial em uma Competição.

Nome recomendado no código:

Title
Medalha
Premiação esportiva por colocação.

Nome recomendado no código:

Medal
Valores sugeridos:

GOLD
SILVER
BRONZE
Troféu
Representação de uma conquista coletiva ou institucional.

Nome recomendado no código:

Trophy
Estatística
Valor agregado calculado a partir de dados do jogo.

Nome recomendado no código:

Statistic
Estatística de carreira
Valor acumulado durante a carreira de um atleta.

Nome recomendado no código:

CareerStatistic
Estatística da temporada
Valor calculado dentro de uma Temporada.

Nome recomendado no código:

SeasonStatistic
Quadro de medalhas
Tabela que organiza medalhas por País, Clube ou outra entidade.

Nome recomendado no código:

MedalTable
Arquivo histórico
Conjunto de dados antigos mantidos para consulta, mas não necessários para processamento diário.

Nome recomendado no código:

HistoricalArchive
Compactação histórica
Processo de resumir dados antigos pouco relevantes para reduzir armazenamento.

Nome recomendado no código:

HistoricalCompaction
Resultados importantes nunca devem ser eliminados por compactação.

25. Persistência e banco de dados
Persistência
Processo de armazenar dados para uso futuro.

Nome recomendado no código:

Persistence
Banco de dados
Sistema responsável pelo armazenamento estruturado do Save.

Nome recomendado no código:

Database
IndexedDB
Banco de dados local utilizado inicialmente pelo projeto no navegador.

Nome recomendado no código:

IndexedDB
Dexie
Biblioteca utilizada como camada de acesso ao IndexedDB.

Nome recomendado no código:

Dexie
Tabela
Coleção persistida de entidades do mesmo tipo.

Nome recomendado no código:

Table
Registro
Item individual armazenado em uma tabela.

Nome recomendado no código:

DatabaseEntry
Evitar usar Record para esse conceito.

Repositório
Interface que abstrai operações de leitura e gravação de uma entidade.

Nome recomendado no código:

Repository
Exemplo:

AthleteRepository
Migração
Transformação controlada do banco entre versões de schema.

Nome recomendado no código:

Migration
Schema
Definição da estrutura do banco de dados.

Nome recomendado no código:

DatabaseSchema
Versão do schema
Número que identifica a estrutura atual do banco.

Nome recomendado no código:

schemaVersion
Exportação
Processo de gerar um arquivo contendo um Save.

Nome recomendado no código:

SaveExport
Importação
Processo de carregar um Save a partir de um arquivo.

Nome recomendado no código:

SaveImport
Backup
Cópia de segurança de um Save.

Nome recomendado no código:

Backup
Checksum
Valor usado para verificar integridade dos dados.

Nome recomendado no código:

checksum
Transação de banco
Grupo de operações que deve ser concluído integralmente ou revertido.

Nome recomendado no código:

DatabaseTransaction
26. Arquitetura
Domínio
Camada que contém entidades, regras e cálculos centrais do jogo.

Nome recomendado:

domain
Não deve depender da interface ou do banco.

Aplicação
Camada que coordena casos de uso e operações do jogo.

Nome recomendado:

application
Infraestrutura
Camada que implementa banco, exportação, logs, aleatoriedade e integrações.

Nome recomendado:

infrastructure
Apresentação
Camada responsável pela interface exibida ao jogador.

Nome recomendado:

presentation
Entidade
Objeto com identidade própria e ciclo de vida.

Exemplos:

Atleta;

Clube;

Competição;

Contrato.

Nome recomendado no código:

Entity
Objeto de valor
Objeto definido por seus valores, sem identidade própria.

Exemplos:

Data do jogo;

valor monetário;

resultado em segundos;

faixa de peso.

Nome recomendado no código:

ValueObject
Serviço de domínio
Componente que executa uma regra de negócio que não pertence naturalmente a uma única entidade.

Nome recomendado no código:

DomainService
Serviço de aplicação
Componente que coordena um caso de uso.

Nome recomendado no código:

ApplicationService
Caso de uso
Operação completa iniciada pelo jogador ou pelo sistema.

Exemplos:

contratar atleta;

avançar data;

simular competição;

fechar temporada.

Nome recomendado no código:

UseCase
Comando
Solicitação para alterar o Estado do jogo.

Nome recomendado no código:

Command
Consulta
Solicitação que lê dados sem alterar o Estado do jogo.

Nome recomendado no código:

Query
Evento de domínio
Registro de que algo relevante ocorreu dentro das regras do jogo.

Exemplos:

atleta contratado;

recorde quebrado;

competição encerrada;

atleta aposentado.

Nome recomendado no código:

DomainEvent
27. Interface
Tela
Página completa da interface dedicada a uma função principal.

Nome recomendado no código:

Page
Componente
Elemento reutilizável da interface.

Nome recomendado no código:

Component
Dashboard
Tela inicial que resume o estado atual do Clube e da campanha.

Nome recomendado no código:

DashboardPage
Card
Componente visual que agrupa informações relacionadas.

Nome recomendado no código:

Card
Alerta
Informação que exige atenção do jogador.

Nome recomendado no código:

Alert
Notificação
Mensagem informativa sobre um acontecimento.

Nome recomendado no código:

Notification
Decisão pendente
Ação que precisa ser tomada pelo jogador antes de determinado prazo.

Nome recomendado no código:

PendingDecision
Filtro
Controle que restringe os itens exibidos.

Nome recomendado no código:

Filter
Ordenação
Regra que define a sequência dos itens exibidos.

Nome recomendado no código:

Sort
Navegação inferior
Menu principal localizado na parte inferior da interface mobile.

Nome recomendado no código:

BottomNavigation
PWA
Aplicação web progressiva que pode ser instalada no dispositivo e funcionar com recursos offline.

Nome completo:

Progressive Web App
Responsividade
Capacidade da interface de adaptar seu layout a diferentes tamanhos de tela.

Nome recomendado no código:

ResponsiveLayout
28. Testes e balanceamento
Teste unitário
Teste de uma regra ou componente isolado.

Nome recomendado:

UnitTest
Teste de integração
Teste da interação entre múltiplos componentes.

Nome recomendado:

IntegrationTest
Teste ponta a ponta
Teste que simula uma sequência completa de uso da aplicação.

Nome recomendado:

EndToEndTest
Sigla permitida:

E2E
Teste estatístico
Teste que executa muitas simulações para avaliar distribuições e probabilidades.

Nome recomendado:

StatisticalTest
Simulação massiva
Execução automatizada de grandes quantidades de temporadas ou Mundos.

Nome recomendado no código:

MassSimulation
Balanceamento
Processo de ajustar valores e regras para produzir uma experiência justa e plausível.

Nome recomendado no código:

Balancing
Parâmetro de balanceamento
Valor configurável usado para ajustar o comportamento do jogo.

Nome recomendado no código:

BalanceParameter
Número mágico
Valor numérico escrito diretamente no código sem nome ou explicação.

Números mágicos devem ser evitados.

Exemplo inadequado:

performance * 0.873
Exemplo adequado:

performance * raceConfig.performanceConversionFactor
Cenário de teste
Conjunto específico de dados e condições usado para validar um comportamento.

Nome recomendado:

TestScenario
Critério de aceite
Condição objetiva que deve ser atendida para uma tarefa ser considerada concluída.

Nome recomendado:

AcceptanceCriterion
Regressão de software
Erro introduzido em uma funcionalidade que anteriormente funcionava.

Nome recomendado:

SoftwareRegression
Não confundir com Regressão de atributos de atleta.

29. Documentação
Documento de visão
Documento que explica o conceito, público, objetivos e princípios do jogo.

Nome recomendado:

game-vision.md
Documento de design
Documento que descreve regras e comportamento de um sistema.

Nome recomendado:

game-design
Documento técnico
Documento que descreve arquitetura, banco, integrações ou implementação.

Nome recomendado:

technical
ADR
Registro de uma decisão arquitetural importante.

Nome completo:

Architecture Decision Record
Exemplo:

ADR-001-typescript.md
Changelog
Registro cronológico das alterações do projeto.

Nome recomendado:

CHANGELOG.md
README
Documento inicial com instruções de instalação, execução e organização.

Nome recomendado:

README.md
Fonte de verdade
Documento, arquivo ou sistema oficial que define determinado dado ou regra.

Nome recomendado:

Source of Truth
Cada conceito deve possuir apenas uma Fonte de verdade principal.

30. Termos que não devem ser usados como sinônimos
Esporte, Modalidade e Prova
Esporte: atletismo;

Modalidade: corridas de velocidade;

Prova: 100 metros masculino.

Competição e Prova
Competição: Campeonato Mundial;

Prova: 100 metros masculino;

uma Competição pode conter várias Provas.

Competição e Edição
Competição: Jogos Olímpicos;

Edição: Jogos Olímpicos de 2036.

Performance e Resultado
Performance: 8,20 metros;

Resultado: medalha de ouro.

Classificação e Colocação
Classificação: conquista de vaga para uma competição;

Colocação: posição final em uma disputa.

Condição e Moral
Condição: estado físico;

Moral: estado emocional.

Constância e Experiência
Constância: amplitude da variação de desempenho;

Experiência: vivência competitiva.

Constância e Estrela
Constância: estabilidade;

Estrela: capacidade rara de produzir momentos extraordinários.

Potencial real e Potencial estimado
Potencial real: limite oculto;

Potencial estimado: avaliação imperfeita apresentada ao jogador.

Ranking e Classificação
Ranking: lista ordenada;

Classificação: obtenção de uma vaga.

Um Ranking pode ser utilizado como método de Classificação.

Prestígio e Reputação
Prestígio: valor histórico;

Reputação: percepção atual.

Recorde e Melhor marca pessoal
Recorde: melhor valor dentro de um escopo;

Melhor marca pessoal: melhor valor da carreira de um atleta.

Save e Estado do jogo
Save: conjunto persistido;

Estado do jogo: situação atual das entidades.

Fase e Etapa
Fase: parte interna de uma Competição;

Etapa: evento pertencente a um Circuito.

Seed aleatória e Cabeça de chave
Seed: valor do gerador pseudoaleatório;

Cabeça de chave: participante posicionado em uma chave.

No código, nunca usar seed isoladamente para representar Cabeça de chave.

31. Abreviações permitidas
Abreviação	Significado
IA	Inteligência artificial
AI	Artificial Intelligence
PB	Personal Best
SB	Season Best
WR	World Record
OR	Olympic Record
NR	National Record
CR	Competition Record ou Continental Record, conforme contexto
DNF	Did Not Finish
DNS	Did Not Start
DSQ	Disqualified
PWA	Progressive Web App
PRNG	Pseudo-Random Number Generator
ADR	Architecture Decision Record
MVP	Minimum Viable Product
E2E	End-to-End
UI	User Interface
UX	User Experience
A abreviação CR é ambígua. Sempre que possível, usar:

CTR para Continental Record;

CMR para Competition Record.

32. Convenções oficiais iniciais
As seguintes convenções ficam definidas como padrão do projeto:

Esporte → Sport
Modalidade → Discipline
Prova → SportEvent
Competição → Competition
Edição → CompetitionEdition
Fase → CompetitionStage
Etapa de circuito → TourEvent
Atleta → Athlete
Treinador → Coach
Clube → Club
País → Country
Temporada → Season
Ciclo olímpico → OlympicCycle
Performance → Performance
Resultado → Result
Recorde → RecordEntry
Ranking → Ranking
Classificação → Qualification
Save → GameSave
Mundo → World
Data do jogo → GameDate
33. Regra de manutenção
Antes de criar uma nova entidade, atributo, sistema ou termo técnico, a equipe ou a IA desenvolvedora deverá verificar:

se o conceito já existe neste glossário;

se outro termo já representa a mesma ideia;

se o nome escolhido é consistente com o código;

se existe risco de ambiguidade;

se a documentação relacionada precisa ser atualizada.

Toda alteração relevante neste documento deve ser registrada no Changelog do projeto.

34. Estado de campanha
Estado de campanha
Agregado único e serializável que representa uma campanha inteira: Mundo, clube do
jogador, temporada, ciclo olímpico, competições, resultados, rankings, recordes,
rivalidades, conquistas, Hall da Fama, aposentados, histórico financeiro, decisões
pendentes, notificações, estado dos PRNGs e versão de schema.

Nome recomendado no código:

CampaignState

Snapshot de PRNG
Estado serializável de um gerador pseudoaleatório (estado interno + amostra normal
em cache), que permite salvar e restaurar a sequência exatamente.

Nome recomendado no código:

RngSnapshot

Estados de PRNG
Conjunto de snapshots dos PRNGs nomeados de uma campanha (competição, temporada, IA).

Nome recomendado no código:

RngStates

Estado da temporada
Ano-calendário, número de temporadas jogadas e fase atual da temporada.

Nome recomendado no código:

SeasonState

Passo de temporada
Serviço que avança a campanha em uma temporada (fluxo anual completo), coordenando os
serviços existentes sem duplicar fórmulas e reconstruindo os serviços de runtime a
partir do CampaignState.

Nome recomendado no código:

AdvanceCampaignSeasonService

Classe anual de jovens
Conjunto de atletas jovens gerado a cada temporada e distribuído aos clubes conforme a
infraestrutura de recrutamento.

Nome recomendado no código:

YouthClass

Agente livre
Pessoa sem contrato, disponível para contratação no mercado (contrato expirado sem
renovação).

Nome recomendado no código:

FreeAgent

Janela classificatória
Período do ciclo olímpico (anos 2 a 4) em que rankings e marcas contam para a
classificação. Fora dela, os resultados não pontuam para os Jogos. A validade de uma
marca é verificada explicitamente pela sua data (`achievedAt`) contra as datas
configuradas da janela, com limites inclusivos (abertura e encerramento válidos); uma
marca melhor obtida fora da janela não substitui uma marca válida obtida dentro dela.

Nome recomendado no código:

OlympicCycleWindow

Ranking olímpico
Ranking por prova construído apenas com os resultados da janela do ciclo (distinto do
ranking mundial cumulativo).

Concorrentes diretos
Atletas imediatamente fora da zona de classificação de uma prova, competindo pelas
últimas vagas.

Nome recomendado no código:

directCompetitors

## Mercado de transferências

Janela de transferências
Um dos dois períodos anuais em que clubes podem negociar compras definitivas.

Nome recomendado no código: `MarketWindow`

Proposta de transferência
Negociação persistente que reúne a taxa oferecida ao vendedor e os termos do futuro
contrato do atleta.

Nome recomendado no código: `TransferOffer`

Contraproposta
Resposta que altera a taxa de transferência (`CLUB_COUNTERED`) ou salário e duração
(`CONTRACT_COUNTERED`).

Registro de transferência
Fato histórico imutável criado após os aceites do vendedor e do atleta.

Nome recomendado no código: `TransferRecord`

Valor percebido de mercado
Estimativa baseada apenas em informações observáveis e usada por jogador e IA. Não
confundir com a medida interna de balanceamento `marketValue`.

Nome recomendado no código: `perceivedMarketValue`

Atleta anunciado
Atleta cujo clube declarou intenção de venda e preço pedido. Um atleta não anunciado
também pode ser abordado, por um limiar maior.

Nome recomendado no código: `TransferListing`

Compensação de treinador
Valor pago ao clube atual para contratar um treinador antes do término do vínculo.

Empréstimo
Operação fora do escopo: o jogo oferece somente compras definitivas.
