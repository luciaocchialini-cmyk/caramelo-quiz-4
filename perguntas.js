/* CARAMELO QUIZ 4: Bairro do Caramelo. Da pergunta 10 em diante, muito mais difícil.

   q = enunciado | a = as 4 respostas | c = posição da certa (0 a 3; -1 = não é um botão) | z = zoeira de cada errada
   arte = nomes de desenhos.js, separados por espaço | '#gato' como resposta vira desenho | seg = segundos para responder
   tipo = brincadeira especial. Todas são novas: janelas, mapa, pipa, conta, anagrama, diferencas, elevador,
     fios4, setas, luzes, cacapalavra, tesouro, senha, percurso, jarras, palitos, travessia, rota (jogo.js)
   painel = quadro com linhas de textos e desenhos | pista = letra que a pessoa ganha ao acertar (a 50 usa todas) */
const EDICAO = { numero: 4, id: 'caramelo-quiz-4', cor: '#d98c3b' };

/* A cada 10 perguntas, uma rua nova */
const RUAS = ['Rua da Padaria', 'Rua das Pipas', 'Praça do Sino', 'Beco do Dom Bigode', 'Rua do Caramelo'];

const PERGUNTAS = [
  { q: 'Junte o desenho com a palavra. O que deu?', painel: [['#sol', '+', 'DADO']], a: ['Soldado', 'Solado', 'Dado quente', 'Saldado'], c: 0, z: ['', 'Isso é a parte de baixo do sapato.', 'Isso é um dado que ficou na janela.', 'Saldado é quem pagou a padaria.'] },
  { q: 'O gato Dom Bigode está rindo de você! Pegue ele 5 vezes. NÃO cutuque a Dona Cida.', a: ['', '', '', ''], c: -1, tipo: 'janelas', alvo: 5, z: ['Você cutucou a Dona Cida! O chinelo já está no ar.', '', '', ''] },
  { q: 'Conta de padaria. Quanto dá a última linha?', painel: [['#pao', '+', '#pao', '=', '10'], ['#pao', '+', '#ovo', '=', '8'], ['#ovo', '+', '#ovo', '=', '?']], a: ['8', '3', '6', '5'], c: 2, z: ['Copiou da linha de cima!', 'Isso é um ovo só.', '', 'Isso é o pão.'] },
  { q: 'O vento bagunçou a placa! Toque em duas letras para trocar. Quem faz o pão?', a: ['', '', '', ''], c: -1, tipo: 'anagrama', palavra: 'PADEIRO', inicio: 'RIDEPAO', z: ['', '', '', ''] },
  { q: 'Olhe o ônibus e faça a conta!', q2: 'Quantos passageiros HUMANOS ficaram?', a: ['6', '7', '4', '5'], c: 3, tipo: 'conta', ms: 1900, arte: 'onibus', linhas: ['O ônibus saiu com 3 passageiros.', 'Subiram 4.', 'Desceram 2.', 'Subiu 1 caramelo.'], z: ['Caramelo não é humano. É melhor!', 'Esqueceu quem desceu.', 'Alguém ficou preso na catraca?', ''] },
  { q: 'Enigma do varal: quanto mais eu seco, mais molhada eu fico. Quem sou eu?', a: ['A chuva', 'A toalha', 'A esponja', 'O Dom Bigode no banho'], c: 1, arte: 'interrogacao', z: ['A chuva não seca ninguém!', '', 'Ela molha, não seca.', 'Ele fica é furioso.'] },
  { q: 'Leve o caramelo até a padaria. Fuja do BANHO!', a: ['Cima', 'Baixo', 'Esquerda', 'Direita'], c: -1, tipo: 'mapa', mapa: ['C.#..', '#...B', '.B#..', '...#.', '#B..P'], z: ['SPLASH! Banho com xampu de lavanda.', '', '', ''] },
  { q: 'Dom Bigode mexeu na vitrine! Ache as 3 diferenças no quadro de BAIXO.', a: ['', '', '', ''], c: -1, tipo: 'diferencas', n: 3, z: ['Isso já estava aí!', '', '', ''] },
  { q: 'Elevador maluco: ele só sobe 5 ou desce 3. Pare no andar 4!', a: ['', '', '', ''], c: -1, tipo: 'elevador', ops: [5, -3], alvo: 4, max: 8, z: ['O elevador cansou e parou entre dois andares.', '', '', ''] },
  { q: 'Olhe o calendário do Seu Zé. Que letra vem agora?', painel: [['D', 'S', 'T', 'Q', 'Q', 'S', '?']], a: ['D', 'Q', 'S', 'X'], c: 2, pista: 'G', z: ['O domingo já foi!', 'Já teve dois.', '', 'Que dia começa com X? Xábado?'] },
  { q: 'As linhas enroscaram! Quem está segurando a pipa VERMELHA?', a: ['Criança 1', 'Criança 2', 'Criança 3', 'Criança 4'], c: 2, tipo: 'fios4', perm: [2, 0, 3, 1], seg: 35, z: ['Essa segura outra pipa.', 'Puxou a linha errada!', '', 'Siga com o dedo!'] },
  { q: 'Siga as setas a partir do caramelo. Aonde ele chega?', a: ['#pao', '#lixeira', '#bola', '#onibus'], c: 1, tipo: 'setas', grade: ['>>v<1', '2^>v<', '^<<<v', '3>^>4'], seg: 35, z: ['Esse caminho não leva ao pão.', '', 'A bola está em outra rua.', 'Perdeu o ônibus!'] },
  { q: 'Mensagem secreta! Use a legenda e descubra a palavra.', painel: [['#sol', '= A', '#pipa', '= T'], ['#ovo', '= G', '#bola', '= O'], ['#ovo', '#sol', '#pipa', '#bola']], a: ['GOTA', 'PATO', 'GATO', 'TOGA'], c: 2, seg: 35, z: ['As letras são essas, mas a ordem não!', 'Não tem P na legenda!', '', 'Quase! Leia da esquerda para a direita.'] },
  { q: 'Segure a pipa no ar por 8 segundos. Longe dos fios!', a: ['', '', '', ''], c: -1, tipo: 'pipa', dura: 8, z: ['A pipa caiu no quintal do Dom Bigode.', 'Encostou no fio! Pipa, só bem longe da rede elétrica.', '', ''] },
  { q: 'Tenho ruas sem carros, rios sem água e cidades sem gente. Quem sou eu?', a: ['Um deserto', 'Um sonho', 'Um domingo', 'Um mapa'], c: 3, seg: 18, arte: 'interrogacao', z: ['Deserto não tem rua.', 'Acorda!', 'Quase! Mas domingo tem churrasco.', ''] },
  { q: 'Acenda TODAS as janelas do prédio! Cada toque muda também as vizinhas.', a: ['', '', '', ''], c: -1, tipo: 'luzes', toques: [0, 4, 5], z: ['', '', '', ''] },
  { q: 'Código das placas. Quanto vale a última? Não é conta!', painel: [['6', '=', '1'], ['8', '=', '2'], ['17', '=', '0'], ['689', '=', '?']], a: ['23', '3', '4', '17'], c: 2, seg: 40, z: ['Eu avisei que não é conta!', 'Olhe bem para as bolinhas do 8.', '', 'Isso é uma placa, não a resposta.'] },
  { q: 'Ache a palavra PIPA. Toque na primeira e na última letra.', a: ['', '', '', ''], c: -1, tipo: 'cacapalavra', palavra: 'PIPA', z: ['Essa letra não faz parte dela!', '', '', ''] },
  { q: 'Do caramelo: 3 para a direita, 2 para baixo, 1 para a esquerda. Cave ali!', a: ['', '', '', ''], c: -1, tipo: 'tesouro', ini: [0, 1], fim: [2, 3], z: ['Só achou minhoca. O osso estava em outro lugar.', '', '', ''] },
  { q: 'Na balança: quantos pães pesam o mesmo que UMA galinha?', painel: [['#galinha', '=', '#tijolo', '#tijolo', '#tijolo'], ['#tijolo', '=', '#pao', '#pao'], ['#galinha', '=', '?', '#pao']], a: ['5', '3', '8', '6'], c: 3, seg: 30, pista: 'O', z: ['Você somou. Pense de novo!', 'Isso são os tijolos.', 'Comeu pão demais.', ''] },
  { q: 'Senha do portão da praça: as horas de um dia MAIS os dias de uma semana.', a: ['', '', '', ''], c: -1, tipo: 'senha', senha: '31', z: ['BEEP! Senha errada. O sino tocou.', '', '', ''] },
  { q: 'Quem está voando na praça?', painel: [['BEIJA', '+', '#flor']], a: ['Borboleta', 'Joaninha', 'Beija-flor', 'Flor voadora'], c: 2, seg: 14, z: ['Bonita, mas não.', 'Ela veio andando.', '', 'O vento está forte, mas nem tanto.'] },
  { q: 'Passeio completo! Pise em TODOS os quadrados da praça, sem repetir nenhum.', a: ['', '', '', ''], c: -1, tipo: 'percurso', grade: ['S...', '....', '...#', '....'], z: ['', '', '', ''] },
  { q: 'Cada linha e cada coluna tem os 4 desenhos, sem repetir. O que falta no “?”', painel: [['#sol', '#pipa', '#gato', '#bola'], ['#gato', '#bola', '#sol', '#pipa'], ['#pipa', '#sol', '#bola', '#gato'], ['#bola', '#gato', '?', '#sol']], a: ['#sol', '#gato', '#pipa', '#bola'], c: 2, seg: 35, z: ['Já tem sol nessa linha!', 'Já tem gato nessa linha! E ele quer estar em todas.', '', 'Já tem bola nessa linha!'] },
  { q: 'O caramelo precisa de 4 litros de água EXATOS. Use os dois baldes!', a: ['', '', '', ''], c: -1, tipo: 'jarras', jarras: [5, 3], alvo: 4, z: ['', '', '', ''] },
  { q: 'Tem pescoço, mas não tem cabeça. O que é?', a: ['A garrafa', 'A girafa', 'A galinha', 'O poste'], c: 0, seg: 12, arte: 'interrogacao', z: ['', 'Ela tem cabeça. Lá em cima!', 'Tem cabeça, sim. Usa pouco.', 'Você bateu a SUA cabeça nele.'] },
  { q: 'A conta está errada! Tire só UM palito para ela ficar certa.', a: ['', '', '', ''], c: -1, tipo: 'palitos', conta: '8+3=9', z: ['Piorou! Agora nem o Seu Zé entende.', '', '', ''] },
  { q: 'Leve todos para o outro lado. Sozinhos, o gato pega a galinha e a galinha come o pão!', a: ['', '', '', ''], c: -1, tipo: 'travessia', z: ['O gato pegou a galinha! Voou pena para todo lado.', 'A galinha comeu o pão inteiro!', '', ''] },
  { q: 'O pintor pendurou a placa do avesso. Obedeça!', painel: [['TOQUE EM QUEM BOTA OVO']], avesso: true, a: ['#gato', '#cachorro', '#caracol', '#galinha'], c: 3, seg: 20, z: ['Gato não bota ovo. Só bota defeito.', 'Eu?! Nunca botei nem a mesa!', 'Bota, mas quem está pedindo é o Seu Zé da padaria!', ''] },
  { q: 'O número das casas segue uma regra. Qual é a próxima?', painel: [['2', '3', '5', '9', '17', '?']], a: ['25', '34', '33', '31'], c: 2, seg: 35, pista: 'A', z: ['Somou 8 de novo. Cresce mais!', 'Dobrou 17, mas faltou um detalhe.', '', 'Quase lá!'] },
  { q: 'O beco é um labirinto de setas! Aonde o caramelo chega?', a: ['#pao', '#lixeira', '#bola', '#linguica'], c: 3, tipo: 'setas', grade: ['>v>>v1', '^v^<v<', 'v<^2v^', '>>^<>v', '3^<4<<'], seg: 35, z: ['Volte e siga de novo!', 'Dom Bigode ri de você, em cima da lixeira.', 'Olhe bem cada seta!', ''] },
  { q: 'No beco, A vale 1, B vale 2, C vale 3… Quanto vale CAFE?', painel: [['C', 'A', 'F', 'E'], ['?']], a: ['15', '14', '18', '4'], c: 0, seg: 35, z: ['', 'Contou nos dedos e faltou um.', 'Colocou açúcar demais.', 'Isso é o número de letras!'] },
  { q: 'Só UM deles diz a verdade. Quem escondeu a bola?', painel: [['#padeiro', '“Foi a Dona Cida.”'], ['#vovo', '“Não fui eu.”'], ['#carteiro', '“Não fui eu.”']], a: ['Seu Zé', 'Dona Cida', 'O carteiro', 'O vento'], c: 2, seg: 50, z: ['Então DOIS diriam a verdade.', 'Então o Seu Zé e o carteiro diriam a verdade. São dois!', '', 'O vento não deu entrevista.'] },
  { q: 'Dom Bigode mexeu em tudo de novo! Ache 5 diferenças no quadro de BAIXO.', a: ['', '', '', ''], c: -1, tipo: 'diferencas', n: 5, seg: 40, z: ['Isso já estava aí! O gato riu.', '', '', ''] },
  { q: 'Bilhete do gato! Troque cada letra pela que vem ANTES no alfabeto.', painel: [['N', 'J', 'B', 'V']], a: ['MIAU', 'NADA', 'OKCW', 'LUAR'], c: 0, seg: 40, z: ['', 'Não é NADA. É alguma coisa!', 'Você foi para a frente. Era para TRÁS!', 'Bonito, mas errado.'] },
  { q: 'Monte a rota INTEIRA e toque em VAI!', a: ['Cima', 'Baixo', 'Esquerda', 'Direita'], c: -1, tipo: 'rota', max: 10, mapa: ['C.B..', '#...#', '..#..', 'B.#.B', '#...P'], z: ['A rota deu errado! O caramelo se perdeu.', 'SPLASH! A rota passava no banho.', '', ''] },
  { q: 'Dona Cida mandou um código pelo telefone de teclas: 726. O que ela quer?', painel: [['2 ABC', '3 DEF', '4 GHI'], ['5 JKL', '6 MNO', '7 PQRS'], ['8 TUV', '9 WXYZ']], a: ['GOL', 'OVO', 'PAO', 'MEL'], c: 2, seg: 40, z: ['Esse seria 4 - 6 - 5.', 'Esse seria 6 - 8 - 6.', '', 'Esse seria 6 - 3 - 5.'] },
  { q: 'Conta de gato. Cuidado com a última linha!', painel: [['#gato', '+', '#gato', '+', '#gato', '=', '12'], ['#gato', 'x', '#bola', '=', '20'], ['#bola', '+', '#gato', 'x', '2', '=', '?']], a: ['18', '14', '40', '13'], c: 3, seg: 40, z: ['A multiplicação vem PRIMEIRO!', 'Conte os gatos de novo.', 'Multiplicou tudo? Calma!', ''] },
  { q: 'Rasgaram o cartaz do zagueiro! Troque as letras e descubra o nome dele.', a: ['', '', '', ''], c: -1, tipo: 'anagrama', palavra: 'RODRIGO', inicio: 'GRIOODR', seg: 45, z: ['', '', '', ''] },
  { q: 'O elevador piorou! Sobe 7 ou desce 4. Pare no andar 1!', a: ['', '', '', ''], c: -1, tipo: 'elevador', ops: [7, -4], alvo: 1, max: 12, pista: 'M', z: ['O elevador desistiu de você.', '', '', ''] },
  { q: 'Que nó! Quem está segurando a pipa AZUL?', a: ['Criança 1', 'Criança 2', 'Criança 3', 'Criança 4'], c: 1, tipo: 'fios4', perm: [3, 1, 0, 2], pede: 1, no: true, seg: 30, z: ['Essa segura outra pipa.', '', 'Puxou a linha errada!', 'Siga com o dedo!'] },
  { q: 'O que anda com os pés na cabeça?', a: ['O Dom Bigode', 'O piolho', 'O chapéu', 'O acrobata'], c: 1, seg: 12, arte: 'interrogacao', z: ['Ele anda com a cabeça na linguiça.', '', 'Chapéu não tem pé.', 'Só no fim de semana.'] },
  { q: 'Descubra a senha de 3 números do cofre do Dom Bigode!', painel: [['682', '1 certo, no lugar certo'], ['614', '1 certo, no lugar errado'], ['206', '2 certos, no lugar errado'], ['738', 'nenhum certo'], ['780', '1 certo, no lugar errado']], a: ['', '', '', ''], c: -1, tipo: 'senha', senha: '042', z: ['BEEP! O alarme é um miado bem alto.', '', '', ''] },
  { q: 'Apagão na rua! Acenda todas as janelas de novo.', a: ['', '', '', ''], c: -1, tipo: 'luzes', toques: [0, 2, 4, 7], z: ['', '', '', ''] },
  { q: 'Passeio difícil: pise em todos os quadrados, sem repetir. Tem casa no caminho!', a: ['', '', '', ''], c: -1, tipo: 'percurso', grade: ['S...#', '.....', '.#..#', '.....', '.....'], z: ['', '', '', ''] },
  { q: 'Qual é o segredo? Quanto vale o DEZ?', painel: [['UM', '=', '2'], ['SETE', '=', '4'], ['CINCO', '=', '5'], ['DEZ', '=', '?']], a: ['10', '6', '3', '1'], c: 2, seg: 30, z: ['Então UM não valeria 2!', 'Conte de novo. Conte o quê?', '', 'Olhe para a PALAVRA.'] },
  { q: 'Agora 6 litros EXATOS, com estes baldes. Boa sorte!', a: ['', '', '', ''], c: -1, tipo: 'jarras', jarras: [7, 4], alvo: 6, z: ['', '', '', ''] },
  { q: 'Bússola na pata! Do caramelo: 2 ao SUL, 3 ao LESTE, 3 ao NORTE, 1 ao OESTE. Cave ali!', a: ['', '', '', ''], c: -1, tipo: 'tesouro', ini: [2, 0], fim: [1, 2], bussola: true, z: ['Só achou um chinelo da Dona Cida.', '', '', ''] },
  { q: 'Último conserto! Tire só UM palito.', a: ['', '', '', ''], c: -1, tipo: 'palitos', conta: '9+1=6', seg: 45, pista: 'I', z: ['Caiu tudo! E era a penúltima…', '', '', ''] },
  { q: 'Suas 5 pistas formam a senha do bairro. Quem ajuda você é um…', a: ['', '', '', ''], c: -1, tipo: 'anagrama', palavra: 'AMIGO', inicio: 'GOAMI', seg: 60, z: ['', '', '', ''] },
];

/* Título de quem erra ou termina, pelo número de acertos */
const TITULOS = [[0, 'Cachorro Perdido'], [5, 'Filhote'], [10, 'Vizinho Novo'], [20, 'Dono da Calçada'], [30, 'Fiscal da Rua'], [40, 'Rei da Vizinhança'], [50, 'Prefeito do Bairro']];

const ELOGIOS = ['Au! Boa, vizinho!', 'O bairro aplaudiu!', 'Até o carteiro gostou.', 'Ganhou um pão quentinho!', 'A Dona Cida sorriu!', 'Dom Bigode não gostou.', 'Rabo abanando!', 'Essa foi de raça.'];
