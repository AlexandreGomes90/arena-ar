// Leitura do lugar com erro, como na câmera de verdade: quintal de 8 x 7 m com mesa, gente passando e pontos no lugar errado
import {test, expect, LIBERADO} from './apoio.js';
import {readFileSync} from 'node:fs';
const modulo = async f => import('data:text/javascript,' + encodeURIComponent(readFileSync(new URL('../' + f, import.meta.url), 'utf8')));
const {createField} = await modulo('campo.js'), N = await modulo('nuvem.js');
let a; const R = () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
function sim(novo, ruido, sem, seg = 150) { a = sem; const pontos = []; for (let i = 0; i < 1500; i++) { const l = i % 4, u = R(); pontos.push(l === 0 ? [-4 + 8 * u, R() * 2, -3.5] : l === 1 ? [-4 + 8 * u, R() * 2, 3.5] : l === 2 ? [-4, R() * 2, -3.5 + 7 * u] : [4, R() * 2, -3.5 + 7 * u]); } for (let i = 0; i < 1200; i++) pontos.push([-4 + 8 * R(), (R() - .5) * .06, -3.5 + 7 * R()]); for (let i = 0; i < 150; i++) pontos.push([2 + R() * 1.6, R() * .75, 1 + R()]);
 const m = new Map(), f = createField(), o = []; let id = 1e6, prox = .9, ruins = [], desde = 0, sem0 = 0, ms = 0, nm = 0, atras = 0, lug = 0;
 for (let q = 0; q < seg * 30; q++) { const t = q / 30, yaw = t / 7 * 6.283, x = Math.sin(t / 9) * .8, z = Math.cos(t / 11) * .6, l = [];
  for (let i = 0; i < 60; i++) { const k = R() * pontos.length | 0, p = pontos[k], dx = p[0] - x, dz = p[2] - z; if (Math.cos(Math.atan2(dx, -dz) - yaw) < .8) continue; if (R() < ruido) { const e = .15 + R() * .9; ruins.push({id: ++id, ate: t + R() * 1.5, position: {x: x + dx * e, y: 1.4 + (p[1] - 1.4) * e, z: z + dz * e}}); } else l.push({id: k, position: {x: p[0], y: p[1], z: p[2]}}); }
  // pessoa passando pela frente, de 20 a 26 s
  if (t > 20 && t < 26) for (let i = 0; i < 6; i++) l.push({id: ++id, position: {x: -2 + (t - 20) * .7 + R() * .4, y: R() * 1.7, z: -1.6 + R() * .3}});
  ruins = ruins.filter(r => r.ate > t); l.push(...ruins); N.ve(m, l, 1, 0, t);
  if (t >= prox) { prox += .9; const t0 = performance.now(), olho = {x, y: 1.4, z}; f.update(novo ? N.limpa(m, olho, desde) : [...m.values()], x, z); if (novo) { sem0 = f.perfil.limite ? 0 : sem0 + .9; if (sem0 > 2.5) { N.esquece(m, olho, t - 4); sem0 = 0; } } desde = t; ms += performance.now() - t0; nm++; o.push([t, f.perfil.limite, m.size]); for (const [lx, lz] of f.places()) { lug++; if (Math.abs(lx) > 3.9 || Math.abs(lz) > 3.4) atras++; } } }
 const z = []; for (let s = 0; s < seg; s += 30) { const l = o.filter(q => q[0] >= s && q[0] < s + 30); z.push(Math.round(l.filter(q => q[1]).length / l.length * 100) + '%'); } return {tempo: o.filter(q => q[1]).length / o.length, fim: o.filter(q => q[0] > seg - 40 && q[1]).length / o.filter(q => q[0] > seg - 40).length, atras: atras / Math.max(1, lug)}; z.join(' ') + ` | além da parede ${(atras / Math.max(1, lug) * 100).toFixed(1)}% | ${m.size} pontos | ${(ms / nm).toFixed(1)} ms`; }

// Com 6% de erro, cerca de um quinto do tempo sem espaço é o preço de nunca abrir passagem por cima de mureta (ver beira.spec.js)
test('O espaço livre não some com o tempo, e ninguém vai parar além da parede', () => {
  for (const [erro, minimo] of [[0, 1], [.02, .97], [.06, .79]]) for (const semente of [7, 21, 99]) { const r = sim(true, erro, semente); console.log('leitura', erro, semente, JSON.stringify(r)); expect(r.fim, `erro ${erro}`).toBeGreaterThanOrEqual(minimo - .02); expect(r.atras).toBeLessThan(.01); }
});
test('Chão: acha o chão deslocado, e não inventa chão no meio da parede', () => {
  a = 5; const nuvem = (chao, n) => { const m = new Map(); for (let i = 0; i < 500; i++) m.set(i, {x: 0, y: .1 + R() * 2.3, z: 0}); for (let i = 0; i < n; i++) m.set(1000 + i, {x: 0, y: chao + (R() - .5) * .06, z: 0}); return m; };
  expect(N.chaoLido(nuvem(0, 0))).toBeNull(); for (const c of [-.3, -.1, 0, .2]) expect(N.chaoLido(nuvem(c, 300)), `chão em ${c}`).toBeCloseTo(c, 1); expect(N.chaoLido(new Map())).toBeNull();
});
const lugar = () => { window.arenaStop = 1; const pontos = []; let id = 0; const pt = (x, y, z) => pontos.push({id: ++id, position: {x, y, z}}); const k = window.escala || 1; for (let g = 0; g < 360; g += 2) for (const y of [.4, .7, 1, 1.3, 1.6]) { const r = g * Math.PI / 180; pt(Math.sin(r) * 5 * k, y * k, -Math.cos(r) * 5 * k); } for (let x = -5; x <= 5; x += .4) for (let z = -5; z <= 5; z += .4) pt(x * k, 0, z * k); window.lugarFalso = {pontos, paredes: []}; };
test('Altura: quem abre a câmera com o celular baixo e joga com ele erguido vê o inimigo do tamanho certo', async ({jogo}) => {
  const p = await jogo({guardado: {'arena-carreira': LIBERADO}}); await p.evaluate(() => { window.escala = 1.4; }); await p.evaluate(lugar); await p.locator('#ar').click(); await expect(p.locator('#calok')).toBeVisible();
  const r = await p.evaluate(() => { const A = arena, F = xrFalso; semear(3); // a câmera abriu a 1 m do chão, que o rastreio chamou de 1,4; em pé, o celular fica a 1,45 m
    F.alto = 1.4; for (let i = 0; i < 10; i++) { F.olhar(i / 24 * 6.28, 0, 0); F.quadro(); } F.alto = 2.03; for (let i = 0; i < 120; i++) { F.olhar(i / 24 * 6.28, 0, 0); F.quadro(); if (i % 25 === 0) A.readEnv(true); }
    document.getElementById('calok').click(); F.olhar(0, 0, 0); F.quadro(); A.P.p.copy(A.cam.position); const parede = [...A.xr.pts.values()].filter(p => p.y > .3).map(p => Math.hypot(p.x, p.z)).sort((a, b) => a - b); const alcance = A.campo.perfil.alcance;
    const o = {k: A.regua.k, olho: A.cam.position.y, parede: parede[parede.length >> 1], alcance}; let b = null; for (let i = 0; i < 400 && !(b && b.born <= 0); i++) { A.P.hp = 100; F.quadro(); A.P.p.copy(A.cam.position); A.step(1 / 40); b = A.bots.find(b => !b.off && !b.dead); } const c = new A.cam.position.constructor(); let topo = 0; b.g.updateMatrixWorld(true); b.g.traverse(q => { if (q.isBone) { q.getWorldPosition(c); topo = Math.max(topo, c.y); } }); o.topo = topo; return o; });
  console.log('altura', JSON.stringify(r)); expect(r.olho).toBeGreaterThan(1.3); expect(r.olho).toBeLessThan(1.5); expect(r.parede).toBeGreaterThan(4.4); expect(r.parede).toBeLessThan(5.4); expect(r.topo, 'a cabeça fica acima dos olhos de quem joga').toBeGreaterThan(r.olho + .2);
});
test('Cerco sem espaço para inimigo: o relógio espera, e não dá vitória de graça', async ({jogo}) => {
  const p = await jogo({guardado: {'arena-carreira': LIBERADO}, parado: true}); await p.locator('#go').click(); await expect(p.locator('#hud')).toBeVisible({timeout: 60000});
  const r = await p.evaluate(async () => { const A = arena, c = A.car; c.sel = 1; await A.vai(c.local()); A.setMode('sala'); c.start(); A.xr.on = true; A.campo.perfil = {...A.campo.perfil, limite: 0, lido: true}; const h0 = c.hud(); for (let i = 0; i < 40 * 30; i++) c.step(1 / 40, 0); const h1 = c.hud(); for (let i = 0; i < 40 * 40; i++) c.step(1 / 40, 0); const h2 = c.hud(); A.xr.on = false; return [h0, h1, h2]; });
  expect(r[1]).toBe(r[0]); expect(r[2]).toBe('1:20');
});
