// Titã e granadeiro têm armadura própria: leve, presa ao corpo, e sem mudar onde o tiro acerta
import {test, expect, LIBERADO} from './apoio.js';
import {readFileSync} from 'node:fs';
const raiz = new URL('..', import.meta.url);

for (const nome of ['tita', 'granadeiro', 'elite']) test(`${nome}: até 4 mil triângulos, 300 KB e 2 materiais`, () => {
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
        if (q.name !== 'peca' || !q.visible) return;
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
  expect(r['assalto pe'].n).toBe(0);
  // O mesmo inimigo, na mesma pose, com e sem armadura: cada parte do corpo fica no mesmo lugar (a respiração começa sorteada: até 3 cm) e com o mesmo tamanho
  const pares = await p.evaluate(async () => {
    const {kit} = await import('/jogo/modelos.js?v=24'), {M} = await import('/jogo/carga.js?v=24'), o = [];
    for (const tipo of ['chefe', 'granadeiro']) for (const [vel, op, tomba] of [[0, {}, 0], [0, {low: 1.8}, 0], [2.4, {}, 0], [0, {dead: 1}, 1.2]]) {
      const t = arena.TIPO[tipo], par = [];
      for (const pecas of [M[t.pecas], null]) {
        const g = kit({cor: t.cor, luz: t.luz, k: t.k || 1, pecas});
        await g.arm(t.arma);
        g.rotation.set(tomba, Math.PI, 0);
        window.semear(5); // a queda é sorteada: a mesma para os dois
        for (let i = 0; i < 60; i++) g.step(1 / 30, vel, op);
        par.push(g.corpo().map(([k, de, ate, raio]) => [k, ...[...de.toArray(), ...ate.toArray(), raio].map(x => +x.toFixed(3))]));
      }
      o.push(par);
    }
    return o;
  });
  expect(pares).toHaveLength(8);
  for (const [com, sem] of pares) { expect(com.length).toBeGreaterThan(5); expect(com.map(q => q[0])).toEqual(sem.map(q => q[0]));
    com.forEach((q, i) => { expect(q.at(-1), 'raio').toBe(sem[i].at(-1)); q.slice(1).forEach((x, e) => expect(Math.abs(x - sem[i][e + 1]), JSON.stringify([q, sem[i]])).toBeLessThan(0.03)); }); }
});
test('Ao nascer e ao morrer, corpo, armadura e luzes somem juntos', async ({jogo}) => {
  const p = await jogo({guardado: {'arena-carreira': LIBERADO}, parado: true});
  await p.locator('#go').click();
  await expect(p.locator('#hud')).toBeVisible({timeout: 60000});
  const r = await p.evaluate(async () => {
    const A = arena, {R, scene} = await import('/jogo/cena.js?v=24'), gl = R.getContext(), o = {};
    A.B.length = 0;
    A.bots.forEach(b => { b.g.visible = false; b.off = true; });
    scene.children.forEach(q => { let luz = false; q.traverse(l => (luz = luz || l.isLight)); if (!luz) q.visible = false; });
    scene.background = null; scene.fog = null; R.setClearColor(0x000000, 1); R.shadowMap.autoUpdate = false;
    const cam = A.cam; cam.position.set(0, 1.2, 3); cam.rotation.set(0, 0, 0); cam.updateMatrixWorld(true);
    // Soma do brilho da tela: com v = 0 nada pode sobrar, e no meio tem de haver menos do que inteiro
    const brilho = () => { R.setRenderTarget(null); R.clear(); R.render(scene, cam); const w = gl.drawingBufferWidth, h = gl.drawingBufferHeight, b = new Uint8Array(w * h * 4); gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, b); let s = 0; for (let i = 0; i < b.length; i += 4) s += b[i] + b[i + 1] + b[i + 2]; return s; };
    for (const tipo of ['chefe', 'granadeiro', 'assalto']) {
      const g = A.bots.find(b => b.tipo === tipo).g;
      g.position.set(0, 0, 0); g.rotation.set(0, Math.PI, 0); g.scale.setScalar(1); g.step(1 / 30, 0, {}); g.visible = true;
      // A arma na mão não some aos poucos: ela sai junto com o inimigo, no fim
      g.traverse(q => { if (q.isMesh && !q.isSkinnedMesh && q.name !== 'peca' && ![].concat(q.material).some(m => m === g.lens)) q.visible = false; if (q.isSprite) q.visible = false; });
      const vazio = (g.visible = false, brilho()); g.visible = true;
      o[tipo] = [1, 0.4, 0, 1].map(v => { g.fade(v); return brilho() - vazio; });
      g.visible = false;
    }
    return o;
  });
  console.log(JSON.stringify(r));
  for (const k in r) {
    const [inteiro, meio, nada, volta] = r[k];
    expect(inteiro, k).toBeGreaterThan(10000);
    expect(meio, k).toBeLessThan(inteiro * 0.8);
    expect(nada, k + ' sobrou na tela').toBeLessThan(inteiro * 0.01);
    expect(Math.abs(volta - inteiro), k).toBeLessThan(inteiro * 0.02);
  }
});
test('Se a armadura não baixar, o jogo abre e o inimigo vem com o corpo comum', async ({jogo, erros}) => {
  const p = await jogo({guardado: {'arena-carreira': LIBERADO}, parado: true});
  await p.route(/m2\/(tita|granadeiro)\.glb/, r => r.fulfill({status: 404, body: ''}));
  await p.reload();
  await p.waitForFunction(() => window.arenaOk, null, {timeout: 60000});
  await p.locator('#go').click();
  await expect(p.locator('#hud')).toBeVisible({timeout: 60000});
  const n = await p.evaluate(() => { let n = 0; arena.bots.forEach(b => b.g.traverse(q => (n += q.name === 'peca' && q.visible))); return n; });
  // A dupla de elite também some: sobra só a armadura que baixou, e ela só aparece na missão dela
  expect(n).toBe(0);
  // Só o aviso dos dois arquivos que faltaram
  expect(erros.length).toBeGreaterThan(0);
  expect(erros.filter(e => !/404/.test(e))).toEqual([]);
  erros.length = 0;
});
