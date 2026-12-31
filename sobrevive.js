// Modo sobrevivência: ondas cada vez mais difíceis, melhorias entre elas e recorde guardado neste aparelho.
// Só números e contas. Quem conduz a partida é carreira.js, e o cartão de escolha fica em portal/melhorias.js
import {TX} from './jogo/textos.js?v=24';

export const SV = {id: 'sv', tipo: 'ondas', n: TX.sobrevive.nome, d: TX.sobrevive.meta, max: 4};
export const PONTOS = {acerto: 10, critico: 25, queda: 50, onda: 100}; // onda: vezes o número dela
const mix = (a, b, t) => a + (b - a) * t,
  // Onde há menos abrigo, cada tiro tira menos: sem isso, a partida na rua durava metade da do galpão
  LUGAR = {galpao: 0.95, rua: 0.41, garagem: 0.65},
  CHEIA = 14; // onda em que os inimigos chegam ao máximo de reação, pontaria e esperteza. Daí em diante só o dano cresce
// Números dos inimigos em cada onda. Nunca com mais vida
export function onda(n, lugar) {
  const t = Math.min(1, (n - 1) / (CHEIA - 1));
  return {
    hit: mix(0.26, 0.54, t),
    dano: mix(0.46, 1.08, t) * (LUGAR[lugar] || 1) * (1 + 0.09 * Math.max(0, n - CHEIA)),
    react: mix(1.7, 0.65, t),
    hp: 1,
    vel: mix(0.85, 1.18, t),
    xp: 1,
    faixa: mix(0.36, 0.24, t),
    itens: 24,
    aviso: mix(1.6, 1, t),
    voo: mix(1.8, 1.25, t),
    gran: mix(25, 45, t),
    chefe: 0.6, // vida do Titã e da dupla aqui, em relação à missão deles
    tat: mix(0.05, 0.9, t),
    folga: mix(1.5, 0.7, t),
    max: n < 3 ? 2 : n < 7 ? 3 : 4,
  };
}
// Quem entra em cada onda, na ordem. A cada 5, o Titã; a cada 10, Martelo e Raio
export function fila(n) {
  const l = n % 10 === 0 ? ['martelo', 'raio'] : n % 5 === 0 ? ['chefe'] : [],
    base = ['assalto', ...(n > 1 ? ['invasor'] : []), ...(n > 2 ? ['atirador'] : []), ...(n > 3 ? ['granadeiro'] : [])],
    total = Math.min(14, 4 + n) - l.length * 3;
  for (let i = 0; i < total; i++) l.push(base[(i + n) % base.length]);
  return l;
}
// Melhorias. max: quantas vezes a mesma pode sair na partida. Tiro e curativo nunca acabam: em partida muito longa, sempre há duas. Os números entram em E.mod, no jogo/estado.js
export const MELHORIAS = [
  {k: 'dano', max: Infinity, usa: m => (m.dano *= 1.15)},
  {k: 'cadencia', max: 4, usa: m => (m.cadencia *= 0.88)},
  {k: 'recarga', max: 3, usa: m => (m.recarga *= 0.75)},
  {k: 'critico', max: 3, usa: m => (m.critico *= 1.3)},
  {k: 'andar', max: 2, usa: m => (m.andar *= 1.15)},
  {k: 'cura', max: 3, usa: m => (m.cura += 5)},
  {k: 'colete', max: 1, usa: m => (m.colete = 1)},
  {k: 'granadas', max: 1, usa: m => (m.granadas = 1)},
  {k: 'chance', max: 1, usa: m => (m.chance = 1)},
  {k: 'vida', max: Infinity, quando: hp => hp < 70, usa: (m, P) => (P.hp = 100)},
];
// Duas diferentes, entre as que ainda cabem
export function sorteia(tem, hp) {
  const cabe = q => (tem[q.k] || 0) < q.max;
  let l = MELHORIAS.filter(q => cabe(q) && (!q.quando || q.quando(hp)));
  if (l.length < 2) l = MELHORIAS.filter(cabe);
  const a = l.splice(Math.floor(Math.random() * l.length), 1);
  return [...a, ...l.splice(Math.floor(Math.random() * l.length), 1)];
}
// Recorde por local
const KEY = 'visor-sobrevive',
  num = v => (typeof v === 'number' && isFinite(v) && v >= 0 ? Math.min(1e9, Math.round(v)) : 0);
let mem = {};
try {
  mem = JSON.parse(localStorage.getItem(KEY)) || {};
} catch (e) {}
export const recorde = l => {
  const q = (mem && typeof mem === 'object' && mem[l]) || {};
  return {pontos: num(q.pontos), onda: num(q.onda)};
};
// Devolve se bateu o recorde
export function anota(l, pontos, n) {
  const r = recorde(l),
    novo = pontos > r.pontos;
  mem = {...(mem && typeof mem === 'object' ? mem : {}), [l]: {pontos: Math.max(pontos, r.pontos), onda: Math.max(n, r.onda)}};
  try {
    localStorage.setItem(KEY, JSON.stringify(mem));
  } catch (e) {}
  return novo;
}
