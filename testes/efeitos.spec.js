// Efeitos: a fumaça esconde quem está atrás e recebe a luz do lugar; o tiro acende a parede e apaga logo
import {test, expect, LIBERADO} from './apoio.js';
const pronto = async (jogo, local) => {
  const p = await jogo({guardado: {'arena-carreira': LIBERADO}, parado: true, semente: 3});
  await p.waitForFunction(() => arena.ai.every(b => b.g.weapon) && !arena.falta(), null, {timeout: 60000});
  await p.locator('#go').click();
  await expect(p.locator('#hud')).toBeVisible({timeout: 60000});
  await p.evaluate(async local => {
    await arena.vai(local); arena.setMode('sala'); arena.car.sel = 0; arena.car.start(); arena.step(1 / 40);
    // Média de um quadrado de 40 pontos no meio da tela, lida logo depois do desenho
    window.meio = (dx = 0) => { const g = arena.R.getContext(), w = 40, o = new Uint8Array(w * w * 4); g.readPixels((g.drawingBufferWidth - w) / 2 + dx, (g.drawingBufferHeight - w) / 2, w, w, g.RGBA, g.UNSIGNED_BYTE, o); let s = 0; for (let i = 0; i < o.length; i += 4) s += (o[i] + o[i + 1] + o[i + 2]) / 3; return s / (w * w); };
    window.some = () => { for (const b of arena.bots) { b.fora = true; if (b.g) b.g.visible = false; } };
  }, local);
  return p;
};
for (const local of ['galpao', 'rua', 'garagem']) test(`Fumaça em ${local}: nada passa por ela, e ela não brilha no escuro`, async ({jogo}) => {
  const p = await pronto(jogo, local);
  const r = await p.evaluate(async () => {
    const A = arena, v = document.querySelector('script[type=module]').src.match(/v=(\d+)/)[1], {smoke} = await import('/jogo/granadas.js?v=' + v), V = A.P.p.constructor, T = A.scene.background.constructor;
    A.P.yaw = 0; A.P.pitch = 0; some(); smoke(new V(A.P.p.x, 0, A.P.p.z - 3)); for (let i = 0; i < 80; i++) A.step(1 / 40); some();
    const s = A.smokes[0], claro = Math.max(...s.g.children.map(c => Math.max(c.material.color.r, c.material.color.g, c.material.color.b)));
    // Só a fumaça, em uma cena vazia, sobre fundo branco e depois preto: a diferença é o quanto se vê através dela. No meio e perto da borda que segura tiro
    const sc = new A.scene.constructor(), pai = s.g.parent; sc.add(s.g); A.R.setPixelRatio(1); A.cam.rotation.set(0, 0, 0);
    const ve = f => { sc.background = new T(f); A.R.render(sc, A.cam); return meio(); }, mede = dx => { A.cam.position.set(s.p.x + dx, s.p.y, s.p.z + 3); A.cam.parent === A.scene && A.cam.updateMatrixWorld(true); return (ve(0xffffff) - ve(0)) / 255; };
    const passa = mede(0), borda = mede(s.r * 0.6); s.g.visible = false; const vazio = mede(0); s.g.visible = true; pai.add(s.g);
    return {passa, borda, vazio, claro, luz: A.lugar.light(s.p.x, s.p.z), chao: A.lugar.g.children[0].children.filter(o => ['sinais', 'neon'].includes(o.grupo)).map(o => o.renderOrder), folha: s.g.children[0].renderOrder};
  });
  console.log(local, JSON.stringify(r));
  expect(r.vazio, 'sem fumaça, vê tudo').toBeGreaterThan(0.9);
  expect(Math.max(r.passa, r.borda)).toBeLessThan(0.03);
  expect(r.claro).toBeLessThan(0.7);
  for (const n of r.chao) expect(n).toBeLessThan(r.folha);
});
test('Clarão do tiro: acende a parede e apaga em menos de meio segundo', async ({jogo}) => {
  const p = await pronto(jogo, 'garagem');
  const r = await p.evaluate(async () => {
    const A = arena, v = document.querySelector('script[type=module]').src.match(/v=(\d+)/)[1], {clarao, stepClarao} = await import('/cenario.js?v=' + v);
    some(); A.P.yaw = Math.PI / 2; A.draw(1 / 40); const q = A.P.p.clone(); q.x -= 1;
    const luz = () => { A.R.render(A.scene, A.cam); return meio(-200); };
    stepClarao(9); const antes = luz(); clarao(0, q, 9); const aceso = luz(); for (let i = 0; i < 16; i++) stepClarao(1 / 40); return {antes, aceso, depois: luz()};
  });
  console.log('clarao', JSON.stringify(r));
  expect(r.aceso).toBeGreaterThan(r.antes + 4);
  expect(Math.abs(r.depois - r.antes)).toBeLessThan(1);
});
test('Com menos movimento pedido no aparelho, a parede não pisca', async ({browser, erros}) => {
  const {prepara, abre} = await import('./apoio.js'), c = await browser.newContext({reducedMotion: 'reduce'}); await prepara(c, erros, {parado: true}); const p = await c.newPage(); await abre(p);
  const w = await p.evaluate(async () => { const v = document.querySelector('script[type=module]').src.match(/v=(\d+)/)[1], m = await import('/cenario.js?v=' + v); m.clarao(0, {x: 0, y: 1, z: 0}, 9); return m.forcaClarao(0); });
  expect(w).toBe(0); await c.close();
});
