// Fotos do mesmo ângulo e custo de cada quadro, para comparar antes e depois de mexer no visual
// Uso: npm run portal, e depois node ferramentas/medida/fotos.mjs pasta/de/saida [pasta do portal montado, ex.: dist/portal]
// Sem placa de vídeo, os milissegundos servem só para comparar uma versão com a outra, na mesma máquina
import {createServer} from 'node:http';
import {mkdirSync, readFileSync, writeFileSync} from 'node:fs';
import path from 'node:path';
import {chromium} from '@playwright/test';
import {LIBERADO} from '../../testes/apoio.js';

const [sai, raiz = 'dist/portal', so = ''] = process.argv.slice(2);
if (!sai) throw Error('Diga a pasta de saída');
mkdirSync(sai, {recursive: true});
const tipos = {html: 'text/html', js: 'text/javascript', wav: 'audio/wav', jpg: 'image/jpeg', png: 'image/png'},
  srv = createServer((q, r) => {
    try {
      const f = path.join(raiz, decodeURIComponent(new URL(q.url, 'http://x').pathname));
      r.writeHead(200, {'content-type': tipos[f.split('.').pop()] || 'application/octet-stream'}).end(readFileSync(f));
    } catch (e) {
      r.writeHead(404).end();
    }
  }).listen(8777);
const nav = await chromium.launch({args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader']}),
  c = await nav.newContext({viewport: {width: 960, height: 540}});
await c.route(u => u.hostname !== '127.0.0.1', r => r.abort());
await c.addInitScript(g => {
  window.arenaStop = 1;
  let a = 7;
  window.semear = n => (a = n);
  Math.random = () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  Element.prototype.requestPointerLock = () => Promise.reject(new DOMException('foto', 'NotAllowedError'));
  localStorage.setItem('arena-carreira', g);
  localStorage.setItem('visor-teclas', '1');
}, LIBERADO.replace('4000', '9000'));
const p = await c.newPage(), erros = [];
p.on('pageerror', e => erros.push(e.message));
await p.goto('http://127.0.0.1:8777/index.html?lang=en', {waitUntil: 'domcontentloaded'});
await p.waitForFunction(() => window.arenaOk && arena.ai.every(b => b.g.weapon === arena.TIPO[b.tipo].arma), null, {timeout: 120000});
// Passa o tempo sem desenhar: todo o movimento acontece, e a foto sai rápido mesmo sem placa de vídeo
await p.evaluate(() => { window.passa = (n, f) => { const R = arena.R, r = R.render; R.render = () => {}; try { for (let i = 0; i < n; i++) { if (f) f(i); arena.draw(1 / 60); } } finally { R.render = r; } }; });
await p.click('#vb');
await p.click('#go');
await p.waitForFunction(() => arena.E.run && document.getElementById('start').hidden, null, {timeout: 120000});
await p.waitForFunction(() => arena.ARM.every(a => arena.fp.W[a.id] && arena.fp.W[a.id].ok), null, {timeout: 60000}).catch(() => {});
// Monta a cena: local, arma, inimigos em posição fixa. Os inimigos não andam nem atiram
const arma = o => p.evaluate(async o => {
  const A = arena, P = A.P, E = A.E;
  if (!A.lugar || A.lugar.nome !== o.local) { await A.vai(o.local); A.setMode('sala'); }
  semear(11);
  A.C.revidam = false;
  P.hp = 100; P.dead = 0; P.rel = 0; E.firing = false; E.aimOn = !!o.mira; E.mv = {x: 0, y: 0};
  A.ai.forEach(b => { b.off = true; b.g.visible = false; b.wait = 1e9; });
  A.pick(o.arma ?? 2); A.mags.forEach((m, i) => (A.mags[i] = A.ARM[i].m));
  await new Promise(r => setTimeout(r, 60)); // a troca de arma termina no próximo instante
  P.p.set(A.lugar.h.ini[0], 1.62, A.lugar.h.ini[1]); P.yaw = A.lugar.h.ini[2]; P.pitch = -0.03;
  passa(60, i => { P.cool = 0; if (i < 2) A.step(1 / 60); });
}, o);
const foto = async n => { await p.evaluate(() => { arena.hud(1 / 60); document.getElementById('msg').style.opacity = 0; }); const t = await p.evaluate(() => { arena.draw(1e-4); return arena.R.domElement.toDataURL('image/png'); }); writeFileSync(path.join(sai, n + '.png'), Buffer.from(t.split(',')[1], 'base64')); };
const quer = n => !so || so.split(',').some(q => n.startsWith(q));
const N = ['pistola', 'smg', 'rifle', 'escopeta', 'precisao', 'lancador'], medidas = {};
if (quer('arma')) for (let i = 0; i < 6; i++) { await arma({local: 'galpao', arma: i}); await foto('arma-' + N[i]); await arma({local: 'galpao', arma: i, mira: true}); await foto('arma-' + N[i] + '-mira'); }
if (quer('recarga')) for (const i of [2, 0, 1, 4]) { await arma({local: 'galpao', arma: i}); await p.evaluate(() => { arena.mags[arena.cur] = 1; arena.reload(); }); for (let k = 1; k <= 5; k++) { await p.evaluate(() => { const n = Math.round(arena.P.relT / 6 * 60); passa(n, () => arena.step(1 / 60)); }); await foto(`recarga-${N[i]}-${k}`); } }
if (quer('tiro')) for (const l of ['galpao', 'rua', 'garagem']) { await arma({local: l}); await p.evaluate(() => { arena.P.trig = true; arena.shoot(); }); await p.evaluate(() => arena.draw(1 / 120)); await foto('tiro-' + l); await p.evaluate(() => { passa(6, () => arena.step(1 / 60)); }); await foto('tiro-' + l + '-depois'); }
// Marca, poeira, lasca e fagulha em cada material: procura um alvo de cada um, chega a 2 metros e atira três vezes
if (quer('impacto')) for (const [l, m] of [['galpao', 'metal'], ['galpao', 'madeira'], ['galpao', 'tijolo'], ['garagem', 'concreto'], ['rua', 'agua']]) {
  await arma({local: l});
  const ok = await p.evaluate(m => {
    const A = arena, P = A.P, L = A.lugar, f = L.feito, d0 = P.yaw;
    if (!f) return false;
    let u = null; L.feito = (p, n) => (u = {m: f(p, n), p: p.clone(), n: n.clone()}).m;
    const tiro = () => { u = null; P.cool = 0; P.trig = true; A.mags[A.cur] = 9; A.draw(1e-4); A.shoot(); return u; }, R = A.R.render; let achou = null;
    A.R.render = () => {};
    for (const pt of m === 'agua' ? [-0.5] : [0, -0.1, 0.1, -0.2]) for (let k = 0; k < 90 && !achou; k++) { P.yaw = d0 + ((k + 1) >> 1) * 0.07 * (k % 2 ? 1 : -1); P.pitch = pt; const q = tiro(); if (q && q.m === m && (m === 'agua' || Math.abs(q.n.y) < 0.5)) achou = q; }
    if (achou && m !== 'agua') { const v = achou.p.clone().addScaledVector(achou.n, 2); P.p.x = v.x; P.p.z = v.z; P.yaw = Math.atan2(achou.n.x, achou.n.z); P.pitch = Math.atan2(achou.p.y - 1.62, 2); }
    passa(420, () => A.step(1 / 60)); // some o que sobrou da procura
    for (let i = 0; i < 3; i++) { tiro(); passa(4, () => A.step(1 / 60)); P.yaw += 0.04; }
    A.R.render = R; L.feito = f; return !!achou;
  }, m);
  if (ok) await foto('impacto-' + m);
}
// Inimigos parados na frente, a 4, 6 e 9 metros
const inimigos = (l, o = {}) => p.evaluate(o => { const A = arena, P = A.P, f = [-Math.sin(P.yaw), -Math.cos(P.yaw)], d = [f[1] * -1, f[0]]; A.ai.filter(b => ['assalto', 'atirador', 'granadeiro'].includes(b.tipo)).forEach((b, i) => { Object.assign(b, {off: false, dead: 0, born: 0, fora: false}); b.g.visible = true; b.g.fade(1); const m = [4, 6.5, 9][i], q = [-1.1, 1.2, -0.2][i]; b.p.set(P.p.x + f[0] * m + d[0] * q, 0, P.p.z + f[1] * m + d[1] * q); b.g.position.copy(b.p); b.yaw = b.g.rotation.y = P.yaw + Math.PI + (o.gira || 0); const c = A.lugar.light(b.p.x, b.p.z), l = Math.max(0.01, c[0] * 0.3 + c[1] * 0.59 + c[2] * 0.11); b.g.light(Math.max(0.34, Math.min(1.7, 0.2 + Math.pow(l * A.lugar.h.exp, 0.7) * 1.6)) * (A.CORES && o.local !== 'rua' ? 1.12 : 1)); for (let k = 0; k < 40; k++) b.g.step(1 / 60, o.anda || 0, {aim: 0, low: 0, ergue: 0}); }); }, o);
if (quer('inimigos')) for (const l of ['galpao', 'rua', 'garagem']) { await arma({local: l}); await foto('vazio-' + l); await arma({local: l}); await inimigos(l, {local: l}); await foto('inimigos-' + l); }
// Custo: ordens de desenho, triângulos e milissegundos, com três inimigos em cena
if (quer('custo')) for (const l of ['galpao', 'rua', 'garagem']) { await arma({local: l}); await inimigos(l); medidas[l] = await p.evaluate(() => { const A = arena, g = A.R.getContext(), px = new Uint8Array(4), I = A.R.info; const mede = f => { const t = []; for (let i = 0; i < 25; i++) { const a = performance.now(); f(); t.push(performance.now() - a); } t.sort((a, b) => a - b); return +t[12].toFixed(2); }; I.autoReset = false; I.reset(); A.draw(1 / 60); const chamadas = I.render.calls, tri = I.render.triangles; I.autoReset = true; return {chamadas, tri, texturas: I.memory.textures, programas: I.programs.length, desenhoMs: mede(() => { A.draw(1 / 60); g.readPixels(0, 0, 1, 1, g.RGBA, g.UNSIGNED_BYTE, px); }), passoMs: mede(() => { for (let k = 0; k < 10; k++) A.step(1 / 60); }) / 10}; }); }
if (Object.keys(medidas).length) { console.log(JSON.stringify(medidas, null, 1)); writeFileSync(path.join(sai, 'custo.json'), JSON.stringify(medidas, null, 1)); }
if (erros.length) console.log('ERROS', erros.slice(0, 5));
await nav.close();
srv.close();
