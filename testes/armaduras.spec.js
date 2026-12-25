// Titã e granadeiro têm armadura própria: leve, presa ao corpo, e sem mudar onde o tiro acerta
import {test, expect, LIBERADO} from './apoio.js';
import {readFileSync} from 'node:fs';
const raiz = new URL('..', import.meta.url);

for (const nome of ['tita', 'granadeiro']) test(`${nome}: até 4 mil triângulos, 300 KB e 2 materiais`, () => {
  const b = readFileSync(new URL(`m2/${nome}.glb`, raiz)), j = JSON.parse(b.subarray(20, 20 + b.readUInt32LE(12)));
  let tri = 0;
  for (const m of j.meshes) for (const p of m.primitives) tri += j.accessors[p.indices].count / 3;
  expect(tri).toBeGreaterThan(1000);
  expect(tri).toBeLessThanOrEqual(4000);
  expect(b.length).toBeLessThanOrEqual(300 * 1024);
  expect(j.materials.map(m => m.name).sort()).toEqual(['luz', 'pecas']);
});
test('A armadura acompanha o corpo em pé, agachado, correndo e caído, e não muda onde o tiro acerta', async ({jogo}) => {
  const p = await jogo({guardado: {'arena-carreira': LIBERADO}, parado: true});
  await p.locator('#go').click();
  await expect(p.locator('#hud')).toBeVisible({timeout: 60000});
  const r = await p.evaluate(() => {
    const A = arena, V3 = A.cam.position.constructor, o = {};
    // Caixa da armadura e pontos do corpo, no espaço do mundo
    const mede = b => {
      b.g.updateMatrixWorld(true);
      const v = new V3(), min = new V3(9, 9, 9), max = new V3(-9, -9, -9);
      let n = 0;
      b.g.traverse(q => {
        if (q.name !== 'peca') return;
        n++;
        q.skeleton.update();
        for (let i = 0; i < q.geometry.attributes.position.count; i += 3) { q.getVertexPosition(i, v).applyMatrix4(q.matrixWorld); min.min(v); max.max(v); }
      });
      const c = b.g.corpo().map(([k, de, ate, raio]) => [k, ...[...de.toArray(), ...ate.toArray(), raio].map(x => +x.toFixed(3))]);
      return {n, min: min.toArray(), max: max.toArray(), corpo: c, cabeca: b.g.corpo().find(q => q[0] === 'cabeca')[2].toArray()};
    };
    const poses = {pe: [0, {}, 0], agachado: [0, {low: 1.8}, 0], correndo: [2.4, {}, 0], caido: [0, {dead: 1}, 1.2]};
    for (const tipo of ['chefe', 'granadeiro', 'assalto']) {
      const b = A.bots.find(b => b.tipo === tipo);
      for (const k in poses) {
        const [vel, op, tomba] = poses[k];
        b.g.position.set(0, 0, 0); b.g.rotation.set(tomba, Math.PI, 0); b.g.scale.setScalar(1);
        for (let i = 0; i < 60; i++) b.g.step(1 / 30, vel, op);
        o[tipo + ' ' + k] = mede(b);
      }
    }
    return o;
  });
  for (const tipo of ['chefe', 'granadeiro']) for (const k of ['pe', 'agachado', 'correndo', 'caido']) {
    const m = r[`${tipo} ${k}`], onde = `${tipo} ${k}: ${JSON.stringify([m.min, m.max])}`;
    expect(m.n, 'duas malhas por inimigo').toBe(2);
    expect(m.min[1], onde + ' entra no chão').toBeGreaterThan(-0.12);
    // A cabeça fica dentro do capacete: a peça não se soltou do corpo
    for (const e of [0, 1, 2]) { expect(m.cabeca[e], onde).toBeGreaterThan(m.min[e]); expect(m.cabeca[e], onde).toBeLessThan(m.max[e]); }
    expect(m.max[0] - m.min[0], onde).toBeLessThan(1.4);
  }
  // Mesmo corpo do inimigo comum, sem armadura
  expect(r['granadeiro pe'].corpo.length).toBe(r['assalto pe'].corpo.length);
  r['granadeiro pe'].corpo.forEach((q, i) => expect(q.at(-1)).toBeCloseTo(r['assalto pe'].corpo[i].at(-1), 2));
  expect(r['assalto pe'].n).toBe(0);
});
