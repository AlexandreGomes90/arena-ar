// Sons gravados, reserva sintética e marcas de tiro
import {test, expect, LIBERADO} from './apoio.js';
import {statSync} from 'node:fs';

const comeca = async p => { await p.locator('#go').click(); await expect(p.locator('#hud')).toBeVisible({timeout: 60000}); }; // sem placa de vídeo, abrir leva mais de 20 s; quem mede a abertura é o portal.spec.js
const pronto = p => p.waitForFunction(() => window.arena.som.gravados.estado === 'pronto');

test('O arquivo de sons cabe em 1,5 MB e só baixa depois do primeiro toque', async ({jogo}) => {
  expect(statSync(new URL('../sons/sons.wav', import.meta.url)).size).toBeLessThan(1.5e6);
  const p = await jogo(); expect(await p.evaluate(() => window.arena.som.gravados.estado)).toBe('espera');
  await comeca(p); await pronto(p);
});
test('Todas as gravações tocam, variam, abafam com a distância e respeitam o lado', async ({jogo}) => {
  const p = await jogo(); await comeca(p); await pronto(p); await p.evaluate(() => { window.arenaStop = 1; });
  const r = await p.evaluate(async () => {
    const {toca, gravados: g} = window.arena.som, {FAIXAS} = await import(document.querySelector('link[href*="jogo/sons.js"]').href), dur = g.buffer.duration, out = {mudos: [], fora: []};
    const x = g.buffer.getChannelData(0), sr = g.buffer.sampleRate;
    for (const [n, v] of Object.entries(FAIXAS)) for (const [a, d] of v) { if (a + d > dur + .01) out.fora.push(n); let m = 0; for (let i = a * sr | 0; i < (a + d) * sr; i++) m = Math.max(m, Math.abs(x[i])); if (m < .3) out.mudos.push(n); }
    out.nomes = Object.keys(FAIXAS).filter(n => { g.vozes = 0; return !toca(n); });
    const tomadas = new Set(), tons = new Set(); let repete = 0, ant = -1; for (let i = 0; i < 12; i++) { g.vozes = 0; toca('rifle'); if (g.ultimo.i === ant) repete++; ant = g.ultimo.i; tomadas.add(ant); tons.add(g.ultimo.tom.toFixed(4)); }
    out.tomadas = tomadas.size; out.tons = tons.size; out.repete = repete;
    g.vozes = 0; toca('rifle', {dist: 1, pan: -.8}); const perto = {...g.ultimo}; toca('rifle', {dist: 9, pan: .8}); const longe = {...g.ultimo};
    return {...out, perto, longe};
  });
  expect(r.nomes, 'sem som').toEqual([]); expect(r.mudos).toEqual([]); expect(r.fora).toEqual([]);
  expect(r.tomadas).toBeGreaterThan(2); expect(r.tons).toBeGreaterThan(8); expect(r.repete).toBe(0);
  expect(r.longe.vol).toBeLessThan(r.perto.vol * .6); expect(r.longe.corte).toBeLessThan(r.perto.corte * .6); expect(r.perto.pan).toBeLessThan(0); expect(r.longe.pan).toBeGreaterThan(0);
});
test('Tiro, cápsula, recarga, passos, acerto e explosão usam as gravações', async ({jogo}) => {
  const p = await jogo({guardado: {'arena-carreira': LIBERADO}}); await comeca(p); await pronto(p); await p.evaluate(() => { window.arenaStop = 1; });
  const r = await p.evaluate(async () => {
    const A = window.arena, g = A.som.gravados, P = A.P; g.tocados = {}; g.vozes = 0;
    const mira = (b, y) => { const d = {x: b.p.x - P.p.x, y: y - P.p.y, z: b.p.z - P.p.z}; P.yaw = Math.atan2(-d.x, -d.z); P.pitch = Math.atan2(d.y, Math.hypot(d.x, d.z)); A.cam.position.copy(P.p); A.cam.rotation.set(P.pitch, P.yaw, 0); A.cam.updateMatrixWorld(); };
    for (let i = 0; i < 1800; i++) { P.hp = 100; g.vozes = 0; A.step(1 / 40); }
    const passos = g.tocados.passo || 0, inimigo = g.tocados.rifle || g.tocados.smg || 0;
    const b = A.bots.find(b => !b.off && !b.dead), tiro = y => { g.vozes = 0; b.p.set(P.p.x, 0, P.p.z - 1.6); b.g.position.copy(b.p); A.B.length = 0; b.hp = b.max = 1e4; P.cool = P.rel = 0; P.trig = true; mira(b, y); A.pick(0); P.cool = 0; A.mags[0] = 9; A.shoot(); };
    tiro(1.1); const corpo = g.tocados.corpo || 0; tiro(1.68); const cabeca = g.tocados.cabeca || 0;
    g.vozes = 0; A.boom(P.p.clone().setY(.3), 0, 1, 'ex');
    P.cool = P.rel = 0; A.mags[0] = 1; P.trig = true; A.shoot(); await new Promise(q => setTimeout(q, 1100));
    return {passos, inimigo, corpo, cabeca, t: g.tocados};
  });
  expect(r.passos).toBeGreaterThan(1); expect(r.inimigo).toBeGreaterThan(0); expect(r.corpo).toBeGreaterThan(0); expect(r.cabeca).toBeGreaterThan(0);
  for (const n of ['pistola', 'capsula', 'explosao', 'tirarp', 'porp']) expect(r.t[n], n).toBeGreaterThan(0);
});
test('Arquivo de sons estragado: o jogo segue com os sintéticos', async ({jogo}) => {
  const p = await jogo(); await p.route('**/sons/sons.wav*', r => r.fulfill({body: 'nada', contentType: 'audio/wav'}));
  await comeca(p); await p.waitForFunction(() => window.arena.som.gravados.estado === 'falhou');
  expect(await p.evaluate(() => { const A = window.arena; A.P.cool = 0; A.P.trig = true; const n = A.mags[2]; A.pick(2); A.P.cool = 0; A.shoot(); return [A.som.toca('rifle'), n - A.mags[2]]; })).toEqual([false, 1]);
});
test('Marca de tiro na câmera: no chão e na parede lida, some em 6 segundos; em parede lisa não aparece', async ({jogo}) => {
  const p = await jogo({guardado: {'arena-carreira': LIBERADO}, parado: true});
  await p.evaluate(() => { const pontos = []; let id = 0; for (let x = -3; x <= 3; x += .1) for (let y = .3; y < 2; y += .2) pontos.push({id: ++id, position: {x, y, z: -4}}); window.lugarFalso = {pontos}; });
  await p.locator('#ar').click(); await expect(p.locator('#calok')).toBeVisible();
  const r = await p.evaluate(() => {
    const A = window.arena, F = window.xrFalso, P = A.P; for (let i = 0; i < 24; i++) { F.olhar(i / 24 * Math.PI * 2, 0, 0); F.quadro(); } P.p.set(0, 1.4, 0); document.getElementById('calok').click();
    const tiro = (yaw, pitch) => { A.furos.forEach(m => m.visible = false); for (const b of A.bots) { b.off = true; b.dead = 1; } A.cam.position.set(0, 1.4, 0); A.cam.rotation.set(pitch, yaw, 0); A.cam.updateMatrixWorld(); P.cool = P.rel = 0; P.trig = true; A.mags[A.cur] = 9; A.shoot(); const m = A.furos.find(m => m.visible); return m ? m.position.toArray().map(v => +v.toFixed(1)) : null; };
    const parede = tiro(0, 0), lisa = tiro(Math.PI, 0), chao = tiro(Math.PI, -.7); let s = 0; while (A.furos.some(m => m.visible) && s < 20) { A.draw(.05); s += .05; }
    return {parede, lisa, chao, s};
  });
  expect(r.lisa).toBeNull(); expect(r.parede[2]).toBeLessThan(-3.6); expect(r.parede[2]).toBeGreaterThan(-4.3); expect(r.chao[1]).toBeCloseTo(0, 0); expect(r.s).toBeGreaterThan(5.5); expect(r.s).toBeLessThan(6.5);
});
test('Marca de tiro não flutua acima da mesa nem erra a parede do canto', async ({jogo}) => {
  const p = await jogo({guardado: {'arena-carreira': LIBERADO}, parado: true});
  await p.evaluate(() => { window.semear(3); const L = [], R = Math.random, seg = (x0, z0, x1, z1, h, n) => { for (let i = Math.hypot(x1 - x0, z1 - z0) * n; i-- > 0;) { const t = R(); L.push({id: L.length + 1, position: {x: x0 + (x1 - x0) * t, y: .1 + (h - .1) * R(), z: z0 + (z1 - z0) * t}}); } };
    seg(-2, -3, 2, -3, 2.4, 90); seg(-2, 3, 2, 3, 2.4, 90); seg(-2, -3, -2, 3, 2.4, 90); seg(2, -3, 2, 3, 2.4, 90); seg(-.6, -1.5, .6, -1.5, .7, 120); window.lugarFalso = {pontos: L}; });
  await p.locator('#ar').click(); await expect(p.locator('#calok')).toBeVisible();
  const r = await p.evaluate(() => { const A = window.arena, F = window.xrFalso, P = A.P; for (let i = 0; i < 48; i++) { F.olhar(i / 48 * Math.PI * 2, 0, 0); F.quadro(); } P.p.set(0, 1.4, 0); document.getElementById('calok').click(); let marcas = 0, pior = 0, mesa = null;
    for (let i = 0; i < 72; i++) { const yaw = i / 72 * Math.PI * 2; for (const b of A.bots) { b.off = true; b.dead = 1; } A.furos.forEach(m => m.visible = false); A.cam.position.set(0, 1.4, 0); A.cam.rotation.set(0, yaw, 0); A.cam.updateMatrixWorld(); P.cool = P.rel = 0; P.trig = true; A.mags[A.cur] = 9; A.shoot(); const m = A.furos.find(m => m.visible); if (!m) continue; marcas++; const {x, z} = m.position; pior = Math.max(pior, Math.min(Math.abs(Math.abs(x) - 2), Math.abs(Math.abs(z) - 3))); if (!i) mesa = z; }
    return {marcas, pior, mesa}; });
  console.log('marcas', JSON.stringify(r)); expect(r.mesa).toBeLessThan(-2.7); expect(r.pior, 'distância da marca até a parede').toBeLessThan(.3); expect(r.marcas).toBeGreaterThan(40);
});
