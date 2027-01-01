// Acha os números de portal/dificuldade.js que deixam cada missão na faixa de vitória, só com dano, acerto e reação. Nunca com vida
// Uso: [MOUSE=1] PAGINA=/dist/sim/index.html node ferramentas/equilibrio/afina.mjs [rodadas=5] [partidas=60] [missões] [inicio.json]
// Recruta: 75 a 100%. Soldado: perto de 56%. Veterano: perto de 31%
import {execFileSync} from 'node:child_process';
import {existsSync, readFileSync, writeFileSync} from 'node:fs';
const [R = 5, N = 60, ms = '0,1,2,3,4,5', ini] = process.argv.slice(2), M = process.env.MOUSE ? 'APERTO' : 'TOQUE', ID = ['c1m1', 'c1m2', 'c1m3', 'c2m1', 'c2m2', 'c2m3'], NV = ['Recruta', 'Soldado', 'Veterano'], ALVO = [88, 56, 31], arq = `/tmp/afina-${M}.json`;
// f é a força: o dano sobe com ela; acerto e reação ajudam um pouco, para a luta não virar um tiro só
const faz = f => [+(1 / Math.min(1.7, Math.max(0.8, f ** 0.45))).toFixed(3), +Math.min(1.6, Math.max(0.85, f ** 0.4)).toFixed(3), +(f ** 0.8).toFixed(3)];
const F = ini && existsSync(ini) ? JSON.parse(readFileSync(ini)) : {}, H = {};
for (const m of ms.split(',')) for (let n = 0; n < 3; n++) F[m + n] ??= process.env.MOUSE ? 1.6 : 1;
for (let r = 0; r < +R; r++) {
  const t = {}; for (const m of ms.split(',')) t[ID[m]] = [0, 1, 2].map(n => faz(F[m + n])); writeFileSync('/tmp/ajuste-' + M + '.js', `Object.assign(arena.${M}, ${JSON.stringify(t)})`);
  const o = execFileSync('node', ['ferramentas/equilibrio/simula.mjs', N, ms, '0,1,2', '/tmp/ajuste-' + M + '.js'], {env: {...process.env, INICIO: 0}, encoding: 'utf8', maxBuffer: 1e7}), l = o.split('\n').filter(x => / \| \d+% \|/.test(x)); let k = 0;
  for (const m of ms.split(',')) for (let n = 0; n < 3; n++) { const v = +l[k++].match(/\| (\d+)% \|/)[1], c = m + n; (H[c] ||= []).push([F[c], v]); if (n === 0 && v >= 80) continue; if (Math.abs(v - ALVO[n]) <= 5) continue; const lg = x => Math.log((Math.min(98, Math.max(2, x)) / 100) / (1 - Math.min(98, Math.max(2, x)) / 100)); F[c] = +Math.max(0.3, Math.min(8, F[c] * Math.exp(Math.max(-0.6, Math.min(0.6, (lg(v) - lg(ALVO[n])) * 0.22))))).toFixed(3); }
  console.log('rodada', r + 1, JSON.stringify(Object.fromEntries(Object.entries(H).map(([c, h]) => [c, h.at(-1)])))); writeFileSync(arq, JSON.stringify(F)); writeFileSync(arq.replace('.json', '-tabela.json'), JSON.stringify(t));
}
