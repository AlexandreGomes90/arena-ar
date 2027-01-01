// Mede a dificuldade: joga cada missão muitas vezes com um jogador mediano (acerta perto de 35% dos tiros)
// Uso: node ferramentas/equilibrio/simula.mjs [partidas=200] [missões=0,1,2,3,4,5] [níveis=0,1,2] [ajuste.js]
// Versão do portal: npm run portal, e depois PAGINA=/dist/portal/index.html na frente do comando
// Sobrevivência: use s no lugar das missões. Mostra quanto dura cada partida e até que onda ela vai: node ferramentas/equilibrio/simula.mjs 90 s 0
// ajuste.js é opcional: código que roda na página antes das partidas, para testar números sem mexer no jogo
import {spawn} from 'node:child_process';
import fs from 'node:fs';
import {chromium} from '@playwright/test';
import {prepara, abre, LIBERADO} from '../../testes/apoio.js';

const [N = 200, ms = '0,1,2', ns = '0,1,2', ajuste] = process.argv.slice(2),
  MOUSE = !!process.env.MOUSE, GIRO = MOUSE ? 9 : 3.5, REAGE = MOUSE ? 0.3 : 0.45,
  ERRO = +(process.env.ERRO || (MOUSE ? 0.42 : process.env.PAGINA ? 0.56 : 0.63)), ABAS = +(process.env.ABAS || 2), INICIO = +(process.env.INICIO || 0); // INICIO: outra faixa de sorteios, para conferir com partidas novas
// Jogador mediano: demora a reagir, gira em velocidade de mão, erra a pontaria, anda de lado de vez em quando e não usa granada.
// Tenta a recarga ativa em 60% das recargas, com erro de tempo; reage a 70% das granadas; busca 60% dos itens, quando dá
// No portal, com toque, erra 11% menos: é o que se supõe da ajuda de mira (freio perto do alvo). Também sai andando de 70% das granadas jogadas por cima do abrigo
// MOUSE=1: quem joga no computador vira mais rápido, reage antes e erra menos. É suposição, não medida de gente
function lote({missao, nivel, de, ate, erro, giro, reage, lugar}) {
  const A = window.arena, P = A.P, c = A.car, G = () => Math.sqrt(-2 * Math.log(1 - Math.random())) * Math.cos(6.2832 * Math.random());
  const dentro = (o, d, b) => { let a = 0, z = 1; const O = [o.x, o.y, o.z], D = [d.x, d.y, d.z]; for (let i = 0; i < 3; i++) { if (Math.abs(D[i]) < 1e-9) { if (O[i] < b[i] || O[i] > b[i + 3]) return false; continue; } let p = (b[i] - O[i]) / D[i], q = (b[i + 3] - O[i]) / D[i]; if (p > q) [p, q] = [q, p]; a = Math.max(a, p); z = Math.min(z, q); } return a < z; };
  return (async () => {
    const sv = missao === 's'; c.sobrevive = sv; c.oferece = null; // sem cartão: a melhoria sai no sorteio
    if (sv) A.C.local = lugar || ['galpao', 'rua', 'garagem'][(de / 10) % 3]; else c.sel = missao;
    c.S.nivel = nivel; await A.vai(c.local()); const sai = [];
    for (let s = de; s < ate; s++) {
      window.semear(s * 7919 + (sv ? 777 : missao * 101) + nivel * 13 + 1); c.S.partidas = []; A.setMode('sala'); c.start(); A.pick(2);
      let dor = 0, rt = null, itv = null, quer = false, t = 0, alvo = null, visto = 0, e = [0, 0], et = 0, mv = 0, mt = 0; const dt = 1 / 40;
      for (; t < (sv ? 1800 : 420) && !c.fim; t += dt) {
        if ((mt -= dt) <= 0) { mt = .8 + Math.random() * 1.6; mv = Math.random() < .5 ? 0 : Math.random() < .5 ? 1 : -1; } A.mover(mv, 0);
        if (P.rel && P.relT && !P.relF) { if (rt === null) rt = Math.random() < .6 ? (P.relZ[0] + P.relZ[1]) / 2 + G() * .13 : 99; if (P.relT - P.rel >= rt) A.reload(); } else if (!P.rel) rt = null;
        const it = A.itens && A.itens.item; if (it !== itv) { itv = it; quer = Math.random() < .6 || (A.paiol.n !== null && it && it.k === 'municao'); }
        if (!P.dead) {
          let m = null, md = 1e9;
          const gb = A.things.find(o => o.k === 'gb'); if (gb && gb.vai === undefined) gb.vai = Math.random() < .7;
          for (const b of A.bots) { if (b.off || b.dead || b.fora || b.born > 0) continue; const v = {x: b.p.x - P.p.x, y: 1.05 - P.p.y, z: b.p.z - P.p.z}, livre = !A.B.some(q => dentro(P.p, v, q)), n = Math.hypot(v.x, v.z) + (livre ? 0 : 30) + (b.escudo ? 20 : 0) - (b === alvo ? 1.5 : 0) - (b.arr > 0 ? 6 : 0); if (n < md) { md = n; m = {b, v, livre}; } }
          const cima = gb && gb.ate && gb.ate.y < .3; if (cima && gb.vai && gb.t > .3 && !gb.foge) { gb.foge = 1; mv = Math.random() < .5 ? 1 : -1; mt = 1.6; }
          if (gb && gb.vai && !cima && gb.t > .45) m = {b: gb, v: {x: gb.p.x - P.p.x, y: gb.p.y - P.p.y, z: gb.p.z - P.p.z}, livre: true, ja: 1};
          else if (it && quer && it.t > .6 && (!m || !m.livre || P.hp < 45 || it.mira > .2)) m = {b: it, v: {x: it.p.x - P.p.x, y: .8 - P.p.y, z: it.p.z - P.p.z}, livre: true, item: 1};
          if (m) {
            if (m.b !== alvo) { alvo = m.b; visto = 0; } visto = m.livre ? (m.ja ? 9 : visto + dt) : 0;
            if ((et -= dt) <= 0) { et = .22; e = [G() * erro, G() * erro]; if (m.item) e = [e[0] * .2, e[1] * .2]; }
            const h = Math.hypot(m.v.x, m.v.z), qy = Math.atan2(-m.v.x, -m.v.z) + Math.atan2(e[0], h), qp = Math.atan2(m.v.y + e[1], h);
            let d = (qy - P.yaw) % 6.28319; if (d > Math.PI) d -= 6.28319; if (d < -Math.PI) d += 6.28319;
            P.yaw += Math.max(-giro * dt, Math.min(giro * dt, d)); P.pitch += Math.max(-giro * 0.57 * dt, Math.min(giro * 0.57 * dt, qp - P.pitch));
            A.cam.position.copy(P.p); A.cam.rotation.set(P.pitch, P.yaw, 0); A.cam.updateMatrixWorld();
            if (!m.item && visto > reage && Math.abs(d) < .12) { P.trig = true; A.shoot(); }
          } else alvo = null;
        }
        A.cam.parent.updateMatrixWorld(true); const h0 = P.hp; A.step(dt); if (P.hp < h0) dor += h0 - P.hp;
      }
      if (sv) { sai.push({s: Math.round(t), onda: c.resultado && c.fim ? c.resultado.onda : 99, pontos: c.resultado ? c.resultado.pontos : 0, k: P.kills, local: A.C.local}); A.mover(0, 0); c.stop(); continue; }
      const p = c.S.partidas.at(-1); sai.push({ok: !!(p && p.ok), s: Math.round(t), p: p ? p.p : 0, q: P.deaths, k: P.kills, dor: Math.round(dor), e: p ? p.e : 0, b: A.paiol.n === null ? 0 : A.mags[2] + A.paiol.n, v: Math.round(A.ponto.hp)}); A.mover(0, 0); c.stop();
    }
    return sai;
  })();
}
const srv = spawn('node', ['testes/servidor.js'], {stdio: 'ignore'}); await new Promise(r => setTimeout(r, 1500));
const nav = await chromium.launch({args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader']}), erros = [];
const abas = [];
for (let i = 0; i < ABAS; i++) {
  const x = await nav.newContext({baseURL: 'http://127.0.0.1:8765', viewport: {width: 320, height: 160}}); await prepara(x, erros, {guardado: {'arena-carreira': LIBERADO}, parado: true});
  const p = await x.newPage(); p.on('pageerror', e => erros.push(e.message)); await abre(p, process.env.PAGINA || '/'); await p.waitForFunction(() => window.arena.ai.every(b => b.g.weapon === window.arena.TIPO[b.tipo].arma));
  await p.evaluate(m => { if (window.arena.E.semCamera) window.arena.E.entrada = m; }, MOUSE ? 'mouse' : 'toque');
  if (ajuste) await p.evaluate(fs.readFileSync(ajuste, 'utf8')); abas.push(p);
}
const fila = [], R = {}, L = 10; for (const m of ms.split(',')) for (const n of ns.split(',')) { R[m + n] = []; for (let i = 0; i < N; i += L) fila.push({missao: m === 's' ? m : +m, nivel: +n, de: INICIO + i, ate: INICIO + Math.min(+N, i + L), erro: ERRO, giro: GIRO, reage: REAGE, lugar: process.env.LUGAR}); }
await Promise.all(abas.map(async p => { for (let f; (f = fila.shift()); ) R['' + f.missao + f.nivel].push(...await p.evaluate(lote, f)); }));
const med = (l, k) => (l.length ? l.map(x => x[k]).sort((a, b) => a - b)[l.length >> 1] : '-');
if (ms === 's') {
  const l = R[ms + ns], q = (a, k, f) => a.map(x => x[k]).sort((x, y) => x - y)[Math.floor(a.length * f)], mm = s => (s / 60).toFixed(1);
  for (const [n, a] of [['todos', l], ...['galpao', 'rua', 'garagem'].map(n => [n, l.filter(x => x.local === n)])]) if (a.length) console.log(`${n}: ${a.length} partidas | minutos: 10% ${mm(q(a, 's', .1))}, 25% ${mm(q(a, 's', .25))}, mediana ${mm(q(a, 's', .5))}, 75% ${mm(q(a, 's', .75))}, 90% ${mm(q(a, 's', .9))} | onda mediana ${q(a, 'onda', .5)} (${q(a, 'onda', .1)} a ${q(a, 'onda', .9)}) | pontos ${q(a, 'pontos', .5)}`);
} else console.log('missão, nível | vitória | duração mediana | pontaria mediana | partidas');
if (ms !== 's') for (const m of ms.split(',')) for (const n of ns.split(',')) { const l = R[m + n]; console.log(['Primeiro contato', 'Cerco', 'Titã', 'Munição contada', 'Proteja o ponto', 'Dupla de elite'][m] + ', ' + ['Recruta', 'Soldado', 'Veterano'][n] + ` | ${Math.round(l.filter(x => x.ok).length / l.length * 100)}% | ${med(l, 's')} s | ${med(l, 'p')}% | ${l.length} | estrelas ${[0, 1, 2, 3].map(e => l.filter(x => x.e === e).length).join('/')} | abates ${med(l, 'k')} | ponto ${med(l, 'v')} | dano sofrido ${med(l, 'dor')} | vitória em ${med(l.filter(x => x.ok), 's')} s`); }
if (erros.length) console.log('ERROS', erros.slice(0, 5)); await nav.close(); srv.kill();
