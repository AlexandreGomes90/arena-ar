// Números do jogo: armas, granadas, inimigos e valores do painel
import {P, E} from './estado.js?v=23';

export const DEF = {
  exDano: 60,
  exRaio: 2,
  exPavio: 2.5,
  fuRaio: 1.5,
  fuDur: 8,
  flDur: 1.5,
  flRaio: 4,
  miDano: 50,
  miRaio: 1,
  miArma: 2,
  deDur: 6,
  deRaio: 8,
  alcance: 12,
  leitura: false,
  medidor: false,
  altura: 1.4,
  lente: 64,
  andar: 1.2,
  infinito: true,
  local: 'galpao',
  revidam: true,
  escuro: matchMedia('(prefers-reduced-motion:reduce)').matches,
};
export const FORM = [
  [
    'Explosiva',
    ['exDano', 'Dano no centro', 10, 100, 5, ''],
    ['exRaio', 'Raio', 0.5, 5, 0.1, ' m'],
    ['exPavio', 'Pavio', 0.5, 5, 0.1, ' s'],
  ],
  ['Fumaça', ['fuRaio', 'Raio', 0.5, 3, 0.1, ' m'], ['fuDur', 'Duração', 2, 20, 0.5, ' s']],
  ['Flashbang', ['flDur', 'Cegueira máxima', 0.5, 4, 0.1, ' s'], ['flRaio', 'Alcance', 1, 8, 0.5, ' m']],
  [
    'Mina',
    ['miDano', 'Dano', 10, 100, 5, ''],
    ['miRaio', 'Raio do gatilho', 0.4, 2.5, 0.1, ' m'],
    ['miArma', 'Tempo para armar', 0.5, 5, 0.1, ' s'],
  ],
  ['Decoy', ['deDur', 'Duração', 2, 15, 0.5, ' s'], ['deRaio', 'Alcance do som', 2, 12, 0.5, ' m']],
  [
    'Câmera',
    ['leitura', 'Mostrar até onde os inimigos podem ir'],
    ['altura', 'Altura do celular até o chão', 0.8, 1.9, 0.05, ' m'],
    ['lente', 'Abertura da lente, só sem rastreio', 45, 95, 1, '°'],
  ],
  [
    'Geral',
    ['alcance', 'Alcance máximo do arremesso', 4, 16, 0.5, ' m'],
    ['andar', 'Velocidade ao andar', 0.5, 3, 0.1, ' m/s'],
    ['infinito', 'Equipamento infinito'],
    ['revidam', 'Adversários atiram de volta'],
    ['escuro', 'Flash escuro em vez de branco'],
    ['medidor', 'Mostrar desempenho na tela'],
  ],
];
export const C = {...DEF};
try {
  const s = JSON.parse(localStorage.getItem('arena-ajustes') || '{}');
  for (const k in DEF) if (typeof s[k] === typeof DEF[k]) C[k] = s[k];
  for (const [, ...r] of FORM)
    for (const [k, , a, b] of r) if (a !== undefined) C[k] = Math.max(a, Math.min(b, C[k]));
  if (!['galpao', 'rua', 'garagem'].includes(C.local)) C.local = DEF.local;
} catch (e) {}
export const G = [
  // id, nome, por vida, cor, ícone
  ['ex', 'Explosiva', 2, 0xff5a3c, '<path d="M13 7h6v4h-6zM19 7l6 3-1 3"/><circle cx="16" cy="19" r="8"/>'],
  ['fu', 'Fumaça', 1, 0xb9d3d0, '<path d="M8 23a5 5 0 0 1 0-10 7 7 0 0 1 13-2 6 6 0 0 1 3 12z"/>'],
  [
    'fl',
    'Flash',
    1,
    0xffffff,
    '<circle cx="16" cy="16" r="5"/><path d="M16 4v4M16 24v4M4 16h4M24 16h4M8 8l3 3M21 21l3 3M24 8l-3 3M11 21l-3 3"/>',
  ],
  ['mi', 'Mina', 1, 0xffc23d, '<path d="M5 23h22l-4-8H9zM16 15V9"/><circle cx="16" cy="7" r="2"/>'],
  [
    'de',
    'Decoy',
    1,
    0x57e0c8,
    '<circle cx="16" cy="9" r="4"/><path d="M8 27c0-8 3-11 8-11s8 3 8 11" stroke-dasharray="3 3"/>',
  ],
];
// Armas: modelo, dano, intervalo, pente, recarga, abertura, projéteis, automática
export const ARM = [
  {id: 'Pistol_2', n: 'Pistola', d: 22, c: 0.2, m: 15, r: 1.2, s: 0.008, p: 1, vs: 0.2, x: -0.1},
  {id: 'SMG_2', n: 'SMG', d: 11, c: 0.08, m: 32, r: 1.6, s: 0.03, p: 1, a: 1, vs: 0.17, x: -0.1},
  {id: 'AR_3', n: 'Rifle', d: 20, c: 0.12, m: 25, r: 1.8, s: 0.014, p: 1, a: 1, vs: 0.2, x: -0.1},
  {id: 'AR_1', n: 'Escopeta', d: 11, c: 0.85, m: 6, r: 2.2, s: 0.075, p: 8, vs: 0.18, x: -0.1},
  {id: 'Sniper_1', n: 'Precisão', d: 85, c: 1.3, m: 5, r: 2.4, s: 0, p: 1, vs: 0.17, x: -0.1},
  {id: 'Grenade_1', n: 'Lança-granadas', d: 0, c: 1, m: 3, r: 2.6, s: 0, p: 1, gl: 1, vs: 0.18, x: 0},
];
// Quanto vale o tiro em cada parte do corpo dos inimigos. Cabeça: um tiro de rifle ou pistola, dois de SMG
export const PARTE = {cabeca: 4.5, tronco: 1.35, braco: 0.75, perna: 0.75};
export const S = {};
G.forEach(g => (S[g[0]] = {uso: 0, efeito: 0, abate: 0}));
export const DUO = ['ex', 'fu', 'fl', 'de'],
  kinds = () => (E.duel ? DUO : G.map(g => g[0]));
export const mags = ARM.map(a => a.m);
// Munição contada: quantas balas há fora do pente. null é sem limite
export const paiol = {n: null};
export const enche = i => {
  if (paiol.n === null) return (mags[i] = ARM[i].m);
  const k = Math.min(ARM[i].m - mags[i], paiol.n);
  mags[i] += k;
  paiol.n -= k;
};
// Armas à escolha. No um contra um não há lançador: a granada já tem botão próprio, e ele deixava o rival sem ter como responder
export const armas = () => ARM.map((a, i) => String(i)).filter(i => !(E.duel && ARM[i].gl));
export const refill = () => G.forEach(g => (P.stock[g[0]] = g[2]));
refill();
// Tipos de inimigo: cada um pede uma resposta diferente do jogador
export const TIPO = {
  assalto: {
    n: 'Lince',
    arma: 'AR_3',
    cor: [0x8a9070, 0x5c6150, 0x5c6150, 0x8a8f7a],
    luz: 0xff6a30,
    hp: 75,
    v: 1.15,
    zona: [0.2, 0.8],
    faixa: [2.8, 5],
    tiros: 3,
    dano: 8,
    pausa: [1.3, 2.2],
  },
  invasor: {
    n: 'Areia',
    arma: 'SMG_2',
    cor: [0xc4a878, 0x7d6a4a, 0x8a7550, 0xb09a74],
    luz: 0x2fd0d8,
    hp: 55,
    v: 2,
    zona: [0, 0.45],
    faixa: [2.1, 3.4],
    tiros: 5,
    dano: 5,
    pausa: [1, 1.7],
  },
  atirador: {
    n: 'Corvo',
    arma: 'Sniper_1',
    cor: [0x6d7885, 0x3a4048, 0x3a4048, 0x6d7885],
    luz: 0xffc02e,
    hp: 60,
    v: 0.9,
    zona: [0.55, 1],
    faixa: [4, 8],
    tiros: 1,
    dano: 32,
    pausa: [2.4, 3.4],
  },
  // Não atira com arma: avisa, arremessa e dá tempo de responder
  granadeiro: {
    n: 'Brasa',
    pecas: 'granadeiro',
    arma: 'SMG_2',
    cor: [0x6b5a44, 0xa8481c, 0x3b342c, 0x54483a],
    luz: 0xff5a10,
    hp: 65,
    v: 1,
    zona: [0.6, 1],
    faixa: [4, 7],
    tiros: 0,
    dano: 0,
    pausa: [2.6, 3.8],
  },
  chefe: {
    n: 'Titã',
    pecas: 'tita',
    arma: 'AR_3',
    cor: [0x8d8478, 0x5a4a44, 0x7a2f28, 0x6a625c],
    luz: 0xff2a2a,
    hp: 480,
    v: 0.95,
    zona: [0.15, 0.6],
    faixa: [2.8, 5],
    tiros: 8,
    dano: 6,
    pausa: [1.5, 2.3],
    k: 1.05,
    forte: 1,
  },
  // Dupla de elite: usam o corpo e a arma do tipo em base, com armadura própria. Um ataca enquanto o outro se protege
  martelo: {
    n: 'Martelo',
    base: 'assalto',
    pecas: 'elite',
    tinta: 0x3f7fd0,
    arma: 'AR_3',
    luz: 0x4aa8ff,
    hp: 600,
    v: 1.05,
    zona: [0.3, 0.8],
    faixa: [3, 5.5],
    tiros: 6,
    dano: 6,
    pausa: [1.2, 1.9],
    forte: 1,
  },
  raio: {
    n: 'Raio',
    base: 'invasor',
    pecas: 'elite',
    tinta: 0xe0a21c,
    arma: 'SMG_2',
    luz: 0xffc21c,
    hp: 520,
    v: 1.7,
    zona: [0.1, 0.5],
    faixa: [2.4, 4],
    tiros: 8,
    dano: 4.5,
    pausa: [1, 1.6],
    forte: 1,
  },
};
export const RAIO = {ex: 'exRaio', fu: 'fuRaio', fl: 'flRaio', mi: 'miRaio', de: 'deRaio'};
// Um contra um: um toque lança. Com o rival reconhecido, a granada vai nele; senão, vai para onde a mira aponta
export const GWAIT = {ex: 5, fl: 6, fu: 12, de: 8};
export const DUEL0 = {hit: 0.3, dano: 1, react: 1.1, hp: 1, vel: 1, tat: 0.35};
