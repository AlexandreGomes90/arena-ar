// O tiro vale pela parte do corpo que ele atinge, e os inimigos ficam mais espertos conforme a patente
import {test, expect, LIBERADO} from './apoio.js';

async function entra(jogo) {
  const p = await jogo({guardado: {'arena-carreira': LIBERADO}, parado: true});
  await p.locator('#go').click();
  await expect(p.locator('#hud')).toBeVisible({timeout: 60000});
  return p;
}
test('Cabeça derruba com um ou dois tiros; tronco pede mais, e perna pede mais ainda', async ({jogo}) => {
  const p = await entra(jogo);
  const r = await p.evaluate(() => {
    const A = arena, V3 = A.cam.position.constructor, o = {};
    A.B.length = 0;
    A.car.S.nivel = 0;
    A.car.nv = {...A.car.nivel, hp: 0.9, tat: 0.1};
    const tiros = (arma, parte, low) => {
      A.bots.forEach(b => { b.off = true; b.dead = 1; });
      const b = A.bots.find(b => b.tipo === 'assalto');
      A.P.p.set(0, 1.5, 0);
      A.wake(b, [0, -4]);
      b.born = 0;
      b.p.set(0, 0, -4);
      b.g.position.set(0, 0, -4);
      b.g.rotation.y = Math.PI;
      for (let i = 0; i < 30; i++) b.g.step(1 / 30, 0, {low});
      let n = 0; // só conta tiro que pegou: a SMG espalha
      for (let i = 0; i < 60; i++) {
        const hp = b.hp;
        const [, de, ate] = b.g.corpo().find(q => q[0] === parte), alvo = new V3().addVectors(de, ate).multiplyScalar(0.5);
        A.cam.position.copy(A.P.p);
        A.cam.lookAt(alvo);
        A.cam.updateMatrixWorld(true);
        A.pick(arma);
        A.mags[arma] = 5;
        A.P.trig = true;
        A.P.cool = 0;
        A.P.rel = 0;
        A.shoot();
        if (b.hp < hp) n++;
        if (b.dead) return n;
      }
      return 99;
    };
    window.semear(3);
    for (const [n, i] of [['pistola', 0], ['smg', 1], ['rifle', 2]]) o[n] = ['cabeca', 'tronco', 'perna'].map(q => tiros(i, q, 0));
    o.agachado = tiros(2, 'cabeca', 1.8);
    return o;
  });
  console.log('tiros até cair: cabeça, tronco, perna', JSON.stringify(r));
  expect(r.rifle[0]).toBe(1);
  expect(r.pistola[0]).toBe(1);
  expect(r.smg[0], 'dois na cabeça bastam; a SMG espalha, e um deles pode pegar no corpo').toBeLessThanOrEqual(3);
  expect(r.agachado, 'agachado, a cabeça desce e o tiro acompanha').toBe(1);
  for (const n of ['pistola', 'smg', 'rifle']) {
    expect(r[n][1], n + ' no tronco').toBeGreaterThan(r[n][0]);
    expect(r[n][2], n + ' na perna').toBeGreaterThan(r[n][1]);
  }
  expect(r.rifle[1]).toBeLessThanOrEqual(3);
  expect(r.rifle[2]).toBeLessThanOrEqual(6);
});
test('Patente alta: ferido, o inimigo se esconde; no começo da carreira, quase nunca', async ({jogo}) => {
  test.setTimeout(120000);
  const p = await entra(jogo);
  const r = await p.evaluate(() => {
    const A = arena, V3 = A.cam.position.constructor;
    const mede = tat => {
      let esconde = 0, casos = 0;
      for (let s = 0; s < 40; s++) {
        window.semear(s * 31 + 7);
        A.car.stop();
        A.car.sel = 0;
        A.car.start();
        A.car.nv.tat = tat;
        let b = null;
        for (let i = 0; i < 400 && !(b && b.born <= 0); i++) {
          A.P.hp = 100;
          A.step(1 / 30);
          b = A.bots.find(q => !q.off && !q.dead);
        }
        if (!b) continue;
        casos++;
        b.hp = b.max = 9999;
        A.hurtBot(b, 10, 'tiro', 0, false, 'tronco');
        A.step(1 / 30);
        if (b.esc > 0) esconde++;
        for (const q of A.bots) { q.off = true; q.dead = 1; }
      }
      return esconde / casos;
    };
    return {recruta: mede(0.1), general: mede(1)};
  });
  console.log('esconde ao ser ferido', JSON.stringify(r));
  expect(r.recruta).toBeLessThan(0.45);
  expect(r.general).toBeGreaterThan(0.7);
});
