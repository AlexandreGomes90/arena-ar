// Estado do jogo. O que muda durante a partida e é escrito por mais de um arquivo fica em E
import {V} from './base.js?v=24';

export const E = {
  nade: null,
  gk: 'ex',
  mode: 'sala',
  cal: null,
  cur: 2,
  prev2: 0,
  duel: false,
  run: false,
  time: 0,
  aim: null,
  firing: false,
  mv: {x: 0, y: 0},
  WP: [
    [-4, -3.4],
    [0, -3.2],
    [4, -3.4],
    [4, -0.6],
    [1.8, -1],
    [-0.5, -1],
    [-4.2, 0.6],
    [-3.6, 3.4],
    [-0.4, 3],
    [1.8, 2.4],
    [4.2, 3.6],
    [2, 0.2],
  ],
  shk: 0,
  extra: 0,
  frameN: 0,
  lzT: 0,
  aimOn: false,
  zoom: 1,
  walkE: 0,
  fresh: true,
  stream: null,
  lugar: null,
  foe: null,
  car: null,
  turma: null,
  abrindo: false, // portal: trocando de local entre duas missões, com a tela de carregamento por cima
  escolha: false, // portal: cartão de melhoria aberto entre duas ondas
  entrada: 'toque', // portal: 'mouse' ou 'toque', o último que mexeu
  mouse: false, // portal: o mouse já ficou preso na tela uma vez
  semCamera: false, // versão do portal: só os locais prontos
};
// Ligações: funções de arquivos carregados depois, que os de antes também chamam. Evitam importação em círculo
export const liga = {};
// Melhorias da sobrevivência. Fora dela, tudo no valor neutro
const NEUTRO = {dano: 1, cadencia: 1, recarga: 1, critico: 1, andar: 1, cura: 0, colete: 0, granadas: 0, chance: 0};
E.mod = {...NEUTRO, zera: () => void Object.assign(E.mod, NEUTRO)};
export const smokes = [];
export const P = {
  p: V(0, 1.6, 3.6),
  yaw: 0,
  pitch: -0.08,
  hp: 100,
  rel: 0,
  cool: 0,
  dead: 0,
  blind: 0,
  blindMax: 1,
  last: 0,
  kills: 0,
  deaths: 0,
  stock: {},
  gcool: 0,
};
export const things = [],
  fx = [],
  bots = [];
export const xr = {on: false, pts: new Map(), st: ''};
