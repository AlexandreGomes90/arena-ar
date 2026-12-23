// Recarga ativa, itens de campo e granadeiro
import {test, expect, LIBERADO} from './apoio.js';
const entra = async (jogo, sel = 1, nivel = 1) => { const p = await jogo({guardado: {'arena-carreira': LIBERADO}, parado: true}); await p.locator('#go').click(); await expect(p.locator('#hud')).toBeVisible();
  await p.evaluate(async ([sel, nivel]) => { const A = window.arena, c = A.car; c.S.nivel = nivel; c.sel = sel; await A.vai(c.local()); A.setMode('sala'); c.start(); A.pick(2); window.anda = s => { for (let i = 0; i < Math.round(s * 40); i++) { A.cam.parent.updateMatrixWorld(true); A.step(1 / 40); } }; }, [sel, nivel]); return p; };

test('Recarga ativa: na faixa termina na hora, fora atrasa 0,6 s, sem toque nada muda', async ({jogo}) => {
  const p = await entra(jogo);
  const r = await p.evaluate(() => { const A = window.arena, P = A.P, o = {}; const nova = () => { P.rel = 0; A.mags[2] = 3; A.reload(); }, ate = () => { let t = 0; while (P.rel && t < 9) { anda(1 / 40); P.hp = 100; t += 1 / 40; } return +t.toFixed(2); };
    nova(); o.normal = ate(); o.pente = A.mags[2];
    nova(); anda(P.relZ[0] + .1); A.reload(); o.certo = [P.rel, A.mags[2]];
    nova(); anda(.3); A.reload(); o.errado = +(.3 + ate()).toFixed(2); 
    nova(); anda(.1); A.reload(); o.duplo = +(.1 + ate()).toFixed(2); // dois toques seguidos não punem
    nova(); anda(.3); A.reload(); anda(P.relZ[0] - .2); A.reload(); o.umaSo = P.rel > 0; // só uma tentativa
    o.faixas = [0, 1, 2].map(n => { A.car.S.nivel = n; nova(); return +(P.relZ[1] - P.relZ[0]).toFixed(2); }); A.car.S.nivel = 1; return o; });
  console.log(JSON.stringify(r)); expect(r.pente).toBe(25); expect(r.certo).toEqual([0, 25]); expect(r.normal).toBeCloseTo(1.8, 1); expect(r.errado).toBeCloseTo(2.4, 1); expect(r.duplo).toBeCloseTo(1.8, 1); expect(r.umaSo).toBe(true); expect(r.faixas).toEqual([.36, .28, .22]);
});
test('Recarga ativa no botão: acerto conta ao encostar, e segurar fora da faixa ainda abre a roda de armas', async ({jogo}) => {
  const p = await entra(jogo), b = await p.locator('#wep').boundingBox(), x = b.x + 30, y = b.y + 25;
  await p.evaluate(() => { const A = window.arena; A.mags[2] = 3; A.reload(); anda(A.P.relZ[0] + .1); A.hud(0); }); await expect(p.locator('#rec')).toBeVisible(); await expect(p.locator('#wep')).toHaveClass(/agora/); await p.screenshot({path: '/tmp/rec.png'});
  await p.mouse.move(x, y); await p.mouse.down(); expect(await p.evaluate(() => [window.arena.P.rel, window.arena.mags[2]])).toEqual([0, 25]); await p.mouse.up(); expect(await p.evaluate(() => window.arena.P.rel)).toBe(0);
  await p.evaluate(() => { const A = window.arena; A.mags[2] = 3; A.reload(); anda(.3); }); await p.mouse.down(); await expect(p.locator('#arms')).toBeVisible(); expect(await p.evaluate(() => window.arena.P.relF)).toBe(0); await p.mouse.up();
});
