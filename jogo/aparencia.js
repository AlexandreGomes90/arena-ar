// Aparência dos inimigos em um lugar só: modelo, cores, armadura, arma na mão e como reagem ao tiro.
// Para trocar o modelo, mude CORPO. O arquivo novo, em m2/, precisa dos mesmos ossos: é neles que o tiro confere a parte do corpo.
// Vida, velocidade, dano e tamanho são regra e ficam em TIPO, no ajustes.js. O portal tem a sua versão, em portal/aparencia.js
export const CORPO = 'soldado';
// cor: farda, colete, capacete e cabeça. luz: óculos e luzes. pecas: armadura, em m2/. tinta: cor das placas da dupla de elite
export const VISUAL = {
  assalto: {arma: 'AR_3', cor: [0x8a9070, 0x5c6150, 0x5c6150, 0x8a8f7a], luz: 0xff6a30},
  invasor: {arma: 'SMG_2', cor: [0xc4a878, 0x7d6a4a, 0x8a7550, 0xb09a74], luz: 0x2fd0d8},
  atirador: {arma: 'Sniper_1', cor: [0x6d7885, 0x3a4048, 0x3a4048, 0x6d7885], luz: 0xffc02e},
  granadeiro: {pecas: 'granadeiro', arma: 'SMG_2', cor: [0x6b5a44, 0xa8481c, 0x3b342c, 0x54483a], luz: 0xff5a10},
  chefe: {pecas: 'tita', arma: 'AR_3', cor: [0x8d8478, 0x5a4a44, 0x7a2f28, 0x6a625c], luz: 0xff2a2a},
  martelo: {pecas: 'elite', tinta: 0x3f7fd0, arma: 'AR_3', luz: 0x4aa8ff},
  raio: {pecas: 'elite', tinta: 0xe0a21c, arma: 'SMG_2', luz: 0xffc21c},
};
export const REACAO = {
  mascara: null, // cor da máscara que cobre nariz e boca; null deixa o rosto como vem no modelo
  faisca: [5, 0xff7a4a], // quantas e de que cor, onde o tiro pega
  frente: 0, // quanto o efeito nasce na frente do ponto, em metros: a armadura cobre o corpo
  branca: false, // faísca sem a borda laranja
  poeira: null, // cor da poeira que sai do equipamento
  som: {corpo: 'corpo', cabeca: 'cabeca'},
  some: [1.6, 2.3], // caído: começa a sumir e some, em segundos depois da queda
};
