// Modo câmera com rastreio falso: varanda aberta, parede lisa e porta de vidro com uma sala atrás
import {test, expect, LIBERADO} from './apoio.js';

// Frente da varanda em z = -2. Parede branca lisa não gera ponto; só as molduras dos lados geram (a de cima costuma ficar fora da imagem).
// Atrás do vidro há uma sala, que a câmera enxerga. Dos outros lados, jardim a 6 m.
function monta(largura, soChao = false) {
  const pontos = []; let id = 0; const pt = (x, y, z) => pontos.push({id: ++id, position: {x, y, z}});
  for (const x of [-largura / 2, largura / 2]) for (let y = .1; y <= 2.1; y += .15) { pt(x, y, -2); pt(x + .04, y, -2); }
  if (!soChao) { for (let x = -3; x <= 3; x += .2) for (const y of [.4, .9, 1.4, 1.9]) pt(x, y, -5); for (let x = -.8; x <= .8; x += .2) for (const y of [.3, .5, .8]) pt(x, y, -3.6); }
  for (let x = -3; x <= 3; x += .3) for (let z = -7; z < -2.1; z += .3) pt(x, 0, z); // chão da sala, visto pelo vidro
  for (let g = 95; g <= 265; g += 2) for (const y of [.4, 1, 1.6]) { const r = g * Math.PI / 180; pt(Math.sin(r) * 6, y, -Math.cos(r) * 6); }
  for (let x = -5; x <= 5; x += .5) for (let z = -1.5; z <= 5; z += .5) pt(x, 0, z);
  window.lugarFalso = {pontos, paredes: [[-9, -2.02, -largura / 2, -2.02], [largura / 2, -2.02, 9, -2.02]]};
}
async function entra(p, largura, soChao) {
  await p.evaluate(`window.arenaStop = 1; window.monta = ${monta}`); await p.evaluate(([l, s]) => window.monta(l, s), [largura, !!soChao]);
  await p.locator('#ar').click();
  await expect(p.locator('#calok')).toBeVisible();
}
// 25 segundos simulados: a pessoa gira devagar, anda um pouco e o jogo relê o lugar como no celular
function joga(semente) {
  const A = window.arena, F = window.xrFalso, giro = Math.PI * 2; window.semear(semente); A.car.sel = 1;
  F.status = 'NORMAL';
  for (let i = 0; i < 24; i++) { F.olhar(i / 24 * giro, 0, 0); F.quadro(); }
  A.P.p.set(0, 1.4, 0); document.getElementById('calok').click();
  const r = {nasceram: 0, vistos: 0, parede: 0, perto: 0, pior: 9, menor: 9, onde: null};
  for (let i = 0; i < 25 * 40; i++) {
    const t = i / 40; A.P.hp = 100;
    F.olhar(t / 12 * giro, Math.sin(t / 4) * .6, Math.sin(t / 5) * .5); F.quadro();
    A.P.p.copy(A.cam.position); if (i % 36 === 0) A.readEnv(true);
    A.cam.parent.updateMatrixWorld(true), A.step(1 / 40);
    for (const b of A.bots) { if (b.off || b.dead || !b.g.visible) continue; r.vistos++; r.pior = Math.min(r.pior, b.p.z);
      if (b.p.z < -1.75) { r.parede++; r.onde = r.onde || [+t.toFixed(1), +b.p.x.toFixed(2), +b.p.z.toFixed(2)]; }
      const d = Math.hypot(b.p.x - A.P.p.x, b.p.z - A.P.p.z); r.menor = Math.min(r.menor, d); if (d < 1.85) r.perto++; }
    // Tira os inimigos de cena a cada 2 segundos, para muitos nascerem na mesma partida
    if (i % 80 === 79) for (const b of A.bots) if (!b.off) { b.off = true; b.dead = 1; b.g.visible = false; r.nasceram++; }
    if (A.car.fim) { A.car.stop(); A.startXRgame(); }
  }
  A.car.stop(); return r;
}
for (const soChao of [false, true]) for (const largura of [1.2, 2, 2.4, 2.8]) test(`Varanda com porta de vidro de ${largura} m${soChao ? ', sala vazia atrás' : ''}: ninguém passa do vidro nem da parede`, async ({jogo}) => {
  const p = await jogo({guardado: {'arena-carreira': LIBERADO}}); await entra(p, largura, soChao);
  for (const semente of [1, 2, 3, 4, 5, 6]) {
    const r = await p.evaluate(joga, semente); console.log(largura, semente, JSON.stringify(r));
    expect.soft(r.parede, `na parede ou no vidro, semente ${semente}, ${JSON.stringify(r)}`).toBe(0);
    expect.soft(r.perto, 'colado no jogador').toBe(0);
    expect.soft(r.vistos, 'inimigos aparecem no lado aberto').toBeGreaterThan(300);
    expect.soft(r.nasceram).toBeGreaterThan(8);
    await p.evaluate(() => document.getElementById('redo').click()); // lê o ambiente de novo
  }
});
test('Só parede lisa em volta: ninguém aparece e o jogo avisa', async ({jogo}) => {
  const p = await jogo(); await entra(p, 2);
  const r = await p.evaluate(() => { const A = window.arena; window.lugarFalso = {pontos: []}; A.xr.pts.clear(); A.campo.reset(); document.getElementById('calok').click(); let v = 0; for (let i = 0; i < 400; i++) { A.cam.parent.updateMatrixWorld(true), A.step(1 / 40); if (A.bots.some(b => !b.off)) v++; } return {v, msg: document.getElementById('msg').textContent}; });
  expect(r.v).toBe(0); expect(r.msg).toContain('Gire devagar e mostre o chão');
});
test('Rastreio perdido: ninguém nasce e o jogo volta quando ele volta', async ({jogo}) => {
  const p = await jogo(); await entra(p, 2);
  const r = await p.evaluate(() => { const A = window.arena, F = window.xrFalso; for (let i = 0; i < 24; i++) { F.olhar(i / 24 * Math.PI * 2, 0, 0); F.quadro(); } A.P.p.set(0, 1.4, 0); document.getElementById('calok').click();
    const vis = s => { let v = 0; for (let i = 0; i < s * 40; i++) { A.P.hp = 100; A.cam.parent.updateMatrixWorld(true), A.step(1 / 40); if (A.bots.some(b => b.g.visible && !b.off && !b.dead)) v++; } return v; };
    F.status = 'LIMITED'; F.quadro(); const fraco = vis(5); F.status = 'NORMAL'; F.quadro(); return {fraco, normal: vis(8)}; });
  expect(r.fraco).toBe(0); expect(r.normal).toBeGreaterThan(40);
});
test('Varanda com pilares a cada 3,5 m: o jogo continua com inimigos', async ({jogo}) => {
  const p = await jogo({guardado: {'arena-carreira': LIBERADO}}); await entra(p, 2);
  await p.evaluate(() => { const L = window.lugarFalso.pontos; for (const x of [-5.25, -1.75, 1.75, 5.25]) for (let y = .1; y < 2.4; y += .1) for (const e of [0, .15, .3]) L.push({id: L.length + 1, position: {x: x + e, y, z: 1.8}}); });
  for (const semente of [1, 2, 3]) { const r = await p.evaluate(joga, semente); console.log('pilares', semente, JSON.stringify(r)); expect.soft(r.vistos).toBeGreaterThan(300); expect.soft(r.parede).toBe(0); await p.evaluate(() => document.getElementById('redo').click()); }
});
// Cômodo comum: a proteção contra vidro não pode deixar o jogo sem inimigos
function comodo({w, d, mov, p, vidro}) {
  window.semear(99); const pontos = [], R = Math.random, g = () => (R() + R() + R() - 1.5) * .05;
  const seg = (x0, z0, x1, z1, h, dens) => { for (let i = Math.round(Math.hypot(x1 - x0, z1 - z0) * dens); i--;) { const t = R(); pontos.push({id: pontos.length + 1, position: {x: x0 + (x1 - x0) * t + g() - p[0], y: .1 + (h - .1) * R(), z: z0 + (z1 - z0) * t + g() - p[1]}}); } };
  const caixa = (x, z, a, b, h, dens) => { seg(x, z, x + a, z, h, dens); seg(x + a, z, x + a, z + b, h, dens); seg(x, z + b, x + a, z + b, h, dens); seg(x, z, x, z + b, h, dens); };
  caixa(0, 0, w, d, 2.5, 20); for (const m of mov) caixa(...m, 30);
  // Porta de vidro de 1 m na parede do fundo (lisa), com outra sala atrás
  const paredes = []; if (vidro) { for (let i = pontos.length; i--;) if (Math.abs(pontos[i].position.z + p[1]) < .16) pontos.splice(i, 1); const X = x => x - p[0], Z = -p[1]; paredes.push([X(-2), Z - .02, X(1), Z - .02], [X(2), Z - .02, X(w + 2), Z - .02]);
    for (const x of [1, 2]) for (let y = .1; y < 2.1; y += .1) for (const e of [0, .04]) pontos.push({id: 1e5 + pontos.length, position: {x: X(x + e), y, z: Z}}); for (let x = -1; x < w + 1; x += .1) for (const y of [.4, .9, 1.4, 1.9]) pontos.push({id: 2e5 + pontos.length, position: {x: X(x), y, z: Z - 3}}); }
  window.lugarFalso = {pontos, paredes};
}
// Joga 25 segundos no cômodo e mede onde os inimigos nascem e lutam
function mede() {
  const A = window.arena, F = window.xrFalso, r = {tipo: '', segundos: 0, perto: 99, longe: 0, juntos: 0, nasceu: []}; A.car.sel = 1; window.semear(7);
  for (let i = 0; i < 24; i++) { F.olhar(i / 24 * Math.PI * 2, 0, 0); F.quadro(); } A.P.p.set(0, 1.4, 0); document.getElementById('calok').click(); r.tipo = A.campo.perfil.tipo; r.alcance = A.campo.perfil.alcance;
  const antes = new Set();
  for (let i = 0; i < 1600; i++) { const t = i / 40; A.P.hp = 100; F.olhar(t / 12 * Math.PI * 2, Math.sin(t / 4) * .2, Math.sin(t / 5) * .2); F.quadro(); A.P.p.copy(A.cam.position); if (i % 36 === 0) A.readEnv(true); A.cam.parent.updateMatrixWorld(true), A.step(1 / 40);
    const v = A.bots.filter(b => !b.off && !b.dead && b.g.visible); if (v.length) r.segundos += 1 / 40; r.juntos = Math.max(r.juntos, v.length);
    for (const b of v) { const d = Math.hypot(b.p.x - A.P.p.x, b.p.z - A.P.p.z); r.perto = Math.min(r.perto, d); r.longe = Math.max(r.longe, d); r.fundo = Math.min(r.fundo ?? 9, b.p.z); if (!antes.has(b)) { antes.add(b); r.nasceu.push(+d.toFixed(1)); } }
    if (i % 100 === 99) for (const b of A.bots) if (!b.off) { b.off = true; b.dead = 1; b.g.visible = false; antes.delete(b); }
    if (A.car.fim) { A.car.stop(); A.startXRgame(); } }
  A.car.stop(); return r;
}
const COMODOS = [
  ['quarto 3x3', {w: 3, d: 3, mov: [], p: [1, 1]}, 'pequeno'], ['varanda fechada 2x6', {w: 2, d: 6, mov: [], p: [1, 2]}, /pequeno|médio/],
  ['centro da sala 4x5 com sofá e rack', {w: 4, d: 5, mov: [[.8, 4.1, 2.2, .9, .8], [1, 0, 1.8, .4, .6]], p: [2, 2.3]}, 'pequeno'], ['sala 5x6', {w: 5, d: 6, mov: [], p: [2, 2]}, 'médio'],
  ['quarto 3x4 com porta de vidro', {w: 3, d: 4, mov: [], p: [1.2, 1.4], vidro: true}, /pequeno|médio/], ['sala 5x6 com porta de vidro', {w: 5, d: 6, mov: [], p: [2.5, 2], vidro: true}, /pequeno|médio/],
  ['quintal 12x15', {w: 12, d: 15, mov: [], p: [6, 7]}, 'aberto'], ['campo 25x25', {w: 25, d: 25, mov: [], p: [12, 12]}, 'aberto']];
for (const [nome, c, tipo] of COMODOS) test(`Ambiente: ${nome}`, async ({jogo}) => {
  const p = await jogo({guardado: {'arena-carreira': LIBERADO}}); await entra(p, 2); await p.evaluate(comodo, c); await p.evaluate(() => document.getElementById('redo').click());
  const r = await p.evaluate(mede); console.log(nome, JSON.stringify(r));
  expect(r.tipo).toMatch(tipo); expect(r.segundos, 'segundos com inimigo em 40').toBeGreaterThan(nome === 'quarto 3x3' ? 12 : 20); if (c.vidro) expect(r.fundo, 'atrás do vidro').toBeGreaterThan(-c.p[1] + .1); expect(r.perto, 'ninguém colado').toBeGreaterThan(1.35);
  if (tipo === 'pequeno') expect(r.juntos).toBe(1);
  if (tipo === 'aberto') { expect(Math.min(...r.nasceu), 'alguém perto').toBeLessThan(4.5); expect(Math.max(...r.nasceu), 'alguém longe').toBeGreaterThan(6); }
});
test('Corredor de 1,2 m: a tela avisa que não cabe inimigo', async ({jogo}) => {
  const p = await jogo(); await entra(p, 2); await p.evaluate(comodo, {w: 1.2, d: 1.8, mov: [], p: [.6, .9]}); await p.evaluate(() => document.getElementById('redo').click());
  await p.waitForTimeout(400); // o jogo lê a luz da imagem no máximo a cada 0,3 s
  await p.evaluate(() => { const F = window.xrFalso; window.arenaStop = 0; for (let i = 0; i < 24; i++) { F.olhar(i / 24 * Math.PI * 2, 0, 0); F.quadro(); } window.arena.readEnv(true); });
  await expect(p.locator('#calp')).toContainText('Lugar apertado');
});
test('Gramado aberto, só com o chão visível: reconhece área aberta', async ({jogo}) => {
  const p = await jogo({guardado: {'arena-carreira': LIBERADO}}); await entra(p, 2);
  await p.evaluate(() => { window.semear(5); const pontos = []; for (let i = 0; i < 700; i++) { const a = Math.random() * Math.PI * 2, d = 1 + Math.random() * 11; pontos.push({id: i + 1, position: {x: Math.sin(a) * d, y: (Math.random() - .5) * .1, z: Math.cos(a) * d}}); } window.lugarFalso = {pontos}; });
  await p.evaluate(() => document.getElementById('redo').click());
  const r = await p.evaluate(mede); console.log('gramado', JSON.stringify(r));
  expect(r.tipo).toBe('aberto'); expect(Math.max(...r.nasceu)).toBeGreaterThan(6); expect(Math.min(...r.nasceu)).toBeLessThan(5);
});
test('Inimigo não pisca quando a mão treme', async ({jogo}) => {
  const p = await jogo({guardado: {'arena-carreira': LIBERADO}}); await entra(p, 2); await p.evaluate(comodo, COMODOS[2][1]);
  for (const semente of [1, 2, 3, 4]) {
    await p.evaluate(() => document.getElementById('redo').click());
    const r = await p.evaluate(semente => { window.semear(semente); const A = window.arena, F = window.xrFalso; A.car.sel = 0; for (let i = 0; i < 24; i++) { F.olhar(i / 24 * Math.PI * 2, 0, 0); F.quadro(); } A.P.p.set(0, 1.4, 0); document.getElementById('calok').click();
      let some = 0, fora = 0; const via = new Map(); for (let i = 0; i < 2400; i++) { const t = i / 40; A.P.hp = 100; F.olhar(t / 12 * Math.PI * 2, Math.sin(t * 1.7) * .1, Math.cos(t * 1.3) * .1); F.quadro(); A.P.p.copy(A.cam.position); if (i % 36 === 0) A.readEnv(true); A.cam.parent.updateMatrixWorld(true), A.step(1 / 40); for (const b of A.bots) { const v = !b.off && !b.dead && b.g.visible; if (!b.off && !b.dead && !v) { fora++; if (via.get(b)) some++; } via.set(b, v); } }
      A.car.stop(); return {some, segundosFora: fora / 40}; }, semente);
    console.log('piscadas', semente, JSON.stringify(r)); expect.soft(r.some, 'sumiços em 60 segundos').toBeLessThanOrEqual(2); expect.soft(r.segundosFora).toBeLessThan(3);
  }
});
test('Chefe em quarto pequeno: luta sozinho, sem dois no mesmo canto', async ({jogo}) => {
  const p = await jogo({guardado: {'arena-carreira': LIBERADO}}); await entra(p, 2); await p.evaluate(comodo, COMODOS[0][1]); await p.evaluate(() => document.getElementById('redo').click());
  const r = await p.evaluate(() => { const A = window.arena, F = window.xrFalso; A.car.sel = 2; for (let i = 0; i < 24; i++) { F.olhar(i / 24 * Math.PI * 2, 0, 0); F.quadro(); } A.P.p.set(0, 1.4, 0); document.getElementById('calok').click(); let max = 0, chefe = false;
    for (let i = 0; i < 1200; i++) { A.P.hp = 100; if (i % 36 === 0) A.readEnv(true); A.cam.parent.updateMatrixWorld(true), A.step(1 / 40); const c = A.bots.find(b => b.tipo === 'chefe'); if (!c.off) { chefe = true; if (i > 300) c.hp = Math.min(c.hp, c.max * .5); if (i > 600) c.hp = Math.min(c.hp, c.max * .3); } max = Math.max(max, A.bots.filter(b => !b.off && !b.dead).length); }
    A.car.stop(); return {max, chefe}; });
  expect(r).toEqual({max: 1, chefe: true});
});
test('Itens de campo na câmera: só em espaço livre lido, nunca além da parede ou do vidro', async ({jogo}) => {
  const p = await jogo({guardado: {'arena-carreira': LIBERADO}}); await entra(p, 2);
  const r = await p.evaluate(() => { const A = window.arena, F = window.xrFalso; window.semear(5); A.car.sel = 1; F.status = 'NORMAL'; for (let i = 0; i < 24; i++) { F.olhar(i / 24 * Math.PI * 2, 0, 0); F.quadro(); } A.P.p.set(0, 1.4, 0); document.getElementById('calok').click();
    const o = {n: 0, parede: 0, perto: 9, longe: 0}; let ant = null; for (let i = 0; i < 4800; i++) { const t = i / 40; A.P.hp = 100; F.olhar(t / 9 * Math.PI * 2, Math.sin(t / 4) * .4, Math.sin(t / 5) * .3); F.quadro(); A.P.p.copy(A.cam.position); if (i % 36 === 0) A.readEnv(true); A.cam.parent.updateMatrixWorld(true); A.itens.prox = Math.min(A.itens.prox, .2); if (A.itens.item && A.itens.item !== ant) { ant = A.itens.item; o.n++; const d = Math.hypot(ant.p.x - A.P.p.x, ant.p.z - A.P.p.z); o.perto = Math.min(o.perto, d); o.longe = Math.max(o.longe, d); if (ant.p.z < -1.75) o.parede++; ant.t = 11; } A.step(1 / 40); if (A.car.fim) { A.car.stop(); A.startXRgame(); } } A.car.stop(); return o; });
  console.log('itens na câmera', JSON.stringify(r)); expect(r.n).toBeGreaterThan(20); expect(r.parede).toBe(0); expect(r.perto).toBeGreaterThan(1.1); expect(r.longe).toBeLessThan(3.1);
});
