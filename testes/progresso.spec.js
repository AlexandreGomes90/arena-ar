// Progresso salvo no aparelho
import {test, expect, LIBERADO, abre} from './apoio.js';

test('O progresso continua depois de recarregar', async ({jogo}) => {
  const p = await jogo();
  const antes = await p.evaluate(async () => { window.arenaStop = 1; const A = window.arena; await A.vai('galpao'); A.setMode('sala'); A.car.start(); for (let i = 0; i < 8; i++) A.car.kill({tipo: 'assalto', n: 'Lince'}, false); const s = A.car.S; return {xp: s.xp, est: {c1m1: [2, 0, 0]}, n: s.partidas.length}; });
  expect(antes.xp).toBeGreaterThan(0); expect(antes.n).toBe(1);
  await p.reload(); await abre(p);
  expect(await p.evaluate(() => { const s = window.arena.car.S; return {xp: s.xp, est: s.est, n: s.partidas.length}; })).toEqual(antes);
  await expect(p.locator('.mi').nth(1)).toBeEnabled();
});
const RUINS = {
  'texto quebrado': '{"xp":12', 'lista': '[]', 'nulo': 'null', 'número': '7', 'campos nulos': '{"xp":50,"est":null,"dias":null,"partidas":null,"nivel":null}',
  'campos trocados': '{"xp":50,"est":7,"dias":"x","partidas":{"a":1},"nivel":"2"}', 'nível que não existe': '{"xp":50,"est":{},"nivel":9,"dias":[],"partidas":[]}',
  'estrelas ruins': '{"xp":50,"est":{"c1m1":"abc","c1m2":[99,-4,null]},"nivel":1,"dias":[1,null],"partidas":[null,3]}', 'experiência absurda': '{"xp":-1e308,"est":{},"nivel":0,"dias":[],"partidas":[]}'
};
for (const [nome, valor] of Object.entries(RUINS)) test(`Dado corrompido não trava: ${nome}`, async ({jogo}) => {
  const p = await jogo({guardado: {'arena-carreira': valor, 'arena-ajustes': '{"exDano":"x","local":"lugar-que-nao-existe","altura":-900,"lente":1e9}'}});
  await expect(p.locator('.mi')).toHaveCount(3); await expect(p.locator('.mi').first()).toBeEnabled();
  const r = await p.evaluate(async () => { window.arenaStop = 1; const A = window.arena; await A.vai(A.car.local()); A.setMode('sala'); A.car.start(); for (let i = 0; i < 200; i++) A.step(1 / 40); for (let i = 0; i < 8; i++) A.car.kill({tipo: 'assalto', n: 'Lince'}, false); A.car.stop(); /* sem isso, a tela de resultado abre 1,5 s depois e cobre os botões */ return {xp: A.car.S.xp, resumo: A.car.resumo(), altura: A.C.altura, lente: A.C.lente}; });
  expect(r.xp).toBeGreaterThan(0); expect(r.resumo).not.toMatch(/undefined|NaN|null/);
  expect(r.altura).toBeGreaterThanOrEqual(.8); expect(r.lente).toBeLessThanOrEqual(95);
  await p.locator('#vb').click(); await p.locator('#go').click(); await expect(p.locator('#hud')).toBeVisible();
});
