// Modo câmera com rastreio falso: varanda aberta, parede lisa e porta de vidro com uma sala atrás
import {test, expect, LIBERADO} from './apoio.js';

// Frente da varanda em z = -2. Parede branca lisa não gera ponto; só as molduras dos lados geram (a de cima costuma ficar fora da imagem).
// Atrás do vidro há uma sala, que a câmera enxerga. Dos outros lados, jardim a 6 m.
function monta(largura) {
  const pontos = []; let id = 0; const pt = (x, y, z) => pontos.push({id: ++id, position: {x, y, z}});
  for (const x of [-largura / 2, largura / 2]) for (let y = .1; y <= 2.1; y += .15) { pt(x, y, -2); pt(x + .04, y, -2); }
  for (let x = -3; x <= 3; x += .2) for (const y of [.4, .9, 1.4, 1.9]) pt(x, y, -5);
  for (let x = -.8; x <= .8; x += .2) for (const y of [.3, .5, .8]) pt(x, y, -3.6);
  for (let g = 95; g <= 265; g += 2) for (const y of [.4, 1, 1.6]) { const r = g * Math.PI / 180; pt(Math.sin(r) * 6, y, -Math.cos(r) * 6); }
  for (let x = -5; x <= 5; x += .5) for (let z = -1.5; z <= 5; z += .5) pt(x, 0, z);
  window.lugarFalso = {pontos};
}
async function entra(p, largura) {
  await p.evaluate(() => { window.arenaStop = 1; }); await p.evaluate(monta, largura);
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
    A.step(1 / 40);
    for (const b of A.bots) { if (b.off || b.dead || !b.g.visible) continue; r.vistos++; r.pior = Math.min(r.pior, b.p.z);
      if (b.p.z < -1.75) { r.parede++; r.onde = r.onde || [+t.toFixed(1), +b.p.x.toFixed(2), +b.p.z.toFixed(2)]; }
      const d = Math.hypot(b.p.x - A.P.p.x, b.p.z - A.P.p.z); r.menor = Math.min(r.menor, d); if (d < 1.85) r.perto++; }
    // Tira os inimigos de cena a cada 2 segundos, para muitos nascerem na mesma partida
    if (i % 80 === 79) for (const b of A.bots) if (!b.off) { b.off = true; b.dead = 1; b.g.visible = false; r.nasceram++; }
    if (A.car.fim) { A.car.stop(); A.startXRgame(); }
  }
  A.car.stop(); return r;
}
for (const largura of [1.2, 2, 2.4, 2.8]) test(`Varanda com porta de vidro de ${largura} m: ninguém passa do vidro nem da parede`, async ({jogo}) => {
  const p = await jogo({guardado: {'arena-carreira': LIBERADO}}); await entra(p, largura);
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
  const r = await p.evaluate(() => { const A = window.arena; window.lugarFalso = {pontos: []}; A.xr.pts.clear(); A.campo.reset(); document.getElementById('calok').click(); let v = 0; for (let i = 0; i < 400; i++) { A.step(1 / 40); if (A.bots.some(b => !b.off)) v++; } return {v, msg: document.getElementById('msg').textContent}; });
  expect(r.v).toBe(0); expect(r.msg).toContain('Sem espaço livre');
});
test('Rastreio perdido: ninguém nasce e o jogo volta quando ele volta', async ({jogo}) => {
  const p = await jogo(); await entra(p, 2);
  const r = await p.evaluate(() => { const A = window.arena, F = window.xrFalso; for (let i = 0; i < 24; i++) { F.olhar(i / 24 * Math.PI * 2, 0, 0); F.quadro(); } A.P.p.set(0, 1.4, 0); document.getElementById('calok').click();
    const vis = s => { let v = 0; for (let i = 0; i < s * 40; i++) { A.P.hp = 100; A.step(1 / 40); if (A.bots.some(b => b.g.visible && !b.off && !b.dead)) v++; } return v; };
    F.status = 'LIMITED'; F.quadro(); const fraco = vis(5); F.status = 'NORMAL'; F.quadro(); return {fraco, normal: vis(8)}; });
  expect(r.fraco).toBe(0); expect(r.normal).toBeGreaterThan(40);
});
test('Varanda com pilares a cada 3,5 m: o jogo continua com inimigos', async ({jogo}) => {
  const p = await jogo({guardado: {'arena-carreira': LIBERADO}}); await entra(p, 2);
  await p.evaluate(() => { const L = window.lugarFalso.pontos; for (const x of [-5.25, -1.75, 1.75, 5.25]) for (let y = .1; y < 2.4; y += .1) for (const e of [0, .15, .3]) L.push({id: L.length + 1, position: {x: x + e, y, z: 1.8}}); });
  for (const semente of [1, 2, 3]) { const r = await p.evaluate(joga, semente); console.log('pilares', semente, JSON.stringify(r)); expect.soft(r.vistos).toBeGreaterThan(300); expect.soft(r.parede).toBe(0); await p.evaluate(() => document.getElementById('redo').click()); }
});
// Cômodo comum: a proteção contra vidro não pode deixar o jogo sem inimigos
function comodo({w, d, mov, p}) {
  window.semear(99); const pontos = [], R = Math.random, g = () => (R() + R() + R() - 1.5) * .05;
  const seg = (x0, z0, x1, z1, h, dens) => { for (let i = Math.round(Math.hypot(x1 - x0, z1 - z0) * dens); i--;) { const t = R(); pontos.push({id: pontos.length + 1, position: {x: x0 + (x1 - x0) * t + g() - p[0], y: .1 + (h - .1) * R(), z: z0 + (z1 - z0) * t + g() - p[1]}}); } };
  const caixa = (x, z, a, b, h, dens) => { seg(x, z, x + a, z, h, dens); seg(x + a, z, x + a, z + b, h, dens); seg(x, z + b, x + a, z + b, h, dens); seg(x, z, x, z + b, h, dens); };
  caixa(0, 0, w, d, 2.5, 20); for (const m of mov) caixa(...m, 30); window.lugarFalso = {pontos};
}
for (const [nome, c] of Object.entries({'sala 3x5 vazia': {w: 3, d: 5, mov: [], p: [1.5, 1]}, 'canto da sala 4x5 com sofá e rack': {w: 4, d: 5, mov: [[.8, 4.1, 2.2, .9, .8], [1, 0, 1.8, .4, .6]], p: [.9, 3.2]}, 'garagem 6x6': {w: 6, d: 6, mov: [], p: [3, 3]}}))
  test(`Há inimigos em ${nome}`, async ({jogo}) => {
    const p = await jogo({guardado: {'arena-carreira': LIBERADO}}); await entra(p, 2); await p.evaluate(comodo, c); await p.evaluate(() => document.getElementById('redo').click());
    const s = await p.evaluate(() => { const A = window.arena, F = window.xrFalso; for (let i = 0; i < 24; i++) { F.olhar(i / 24 * Math.PI * 2, 0, 0); F.quadro(); } A.P.p.set(0, 1.4, 0); document.getElementById('calok').click(); let v = 0; for (let i = 0; i < 1000; i++) { const t = i / 40; A.P.hp = 100; F.olhar(t / 12 * Math.PI * 2, Math.sin(t / 4) * .3, Math.sin(t / 5) * .3); F.quadro(); A.P.p.copy(A.cam.position); if (i % 36 === 0) A.readEnv(true); A.step(1 / 40); if (A.bots.some(b => !b.off && !b.dead && b.g.visible)) v++; } return v / 40; });
    console.log(nome, 'segundos com inimigo em 25:', s); expect(s).toBeGreaterThan(12);
  });
