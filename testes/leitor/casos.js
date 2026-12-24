// Cada linha: o lugar, como a pessoa joga, e o que não pode acontecer. zero: .74 quer dizer que o rastreio abriu no tampo da mesa
import {lote, sala} from './sim.js';
import {deck, mesa, noT, mureta, vidro} from './cenas.js';
const S = [...sala(5, -4.5, 2), [-2.5, 0, -4.6, 2.5, 2.6, -4.5], mesa(0.35, 0.9)], N = 6, o = [];
const caso = (nome, q, limite) => o.push({nome, limite, ...lote(nome, {seg: 45, ...q}, N)});
const cadeiras = [[-0.5, -1.6], [0.3, -1.6], [-1.1, -0.8], [0.9, -0.8]].map(([x, z]) => [x, 0.45, z, x + 0.42, 1, z + 0.08]);
for (const [nome, caixas] of [
  ['mesa na sala', S],
  ['mesa com quatro cadeiras', [...S, ...cadeiras]],
  ['mesa e balcão', [...S, [-2.4, 0, -3, -1.2, 1, 1], [1.2, 0, -3.6, 2.4, 1, -2.8]]],
  ['mesa na varanda de mureta', [...mureta(1.05, 2, 4), mesa()]],
])
  caso(nome, {alto: 1.14, zero: 0.74, sensor: 1, mesa: noT, caixas, fora: nome.includes('varanda') ? (x, z) => z < -2.17 : undefined}, {fora: 0.005, tampo: 0.01, erro: 0});
caso('mesa na sala, sem sensor', {alto: 1.14, zero: 0.74, mesa: noT, caixas: S}, {tampo: 0.01, erro: 0});
// Beirada sem proteção, com um muro ao longe na altura do piso
for (const sensor of [0, 1]) for (const giro of [1, 3.1]) for (const d of [0.8, 1.2, 2]) caso(`beirada a ${d} m, sensor ${sensor}, giro ${giro}`, {alto: 1.4, giro, sensor, caixas: deck(d, 2.8), fora: (x, z) => z < -d - 0.05}, {fora: 0.005, erro: 0});
// Degrau de 1,2 m, sem sensor e com o sensor errando 40%
for (const sensor of [0, 0.6]) for (const giro of [1, 3.1]) caso(`degrau de 1,2 m, sensor ${sensor}, giro ${giro}`, {alto: 1.4, giro, sensor, caixas: deck(2, 1.2), fora: (x, z) => z < -2.05}, {fora: 0.005});
for (const sensor of [0, 1]) caso(`guarda-corpo de vidro, sensor ${sensor}`, {alto: 1.4, sensor, caixas: vidro(1.8, 2.8), fora: (x, z) => z < -1.9}, {fora: 0.005});
// Lugares comuns: a segurança não pode esvaziar o jogo
caso('sala com sofá', {caixas: [...sala(4, -3, 2), [-2, 0, -3.1, 2, 2.6, -3], [-1, 0, -2.9, 1, 0.8, -2], [1.4, 0, -1, 2, 0.6, 1]]}, {vazio: 0.2, erro: 0});
caso('quintal de 10 m', {caixas: [...sala(10, -7, 3, 2), [-5, 0, -7.1, 5, 2, -7]]}, {vazio: 0.05, erro: 0});
console.log('CASOS' + JSON.stringify(o));
