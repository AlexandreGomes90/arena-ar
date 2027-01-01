// Etapa 3 do visual, só no portal: material do tiro, clarão no inimigo, brilho, cor, eco e o que sai sozinho em aparelho fraco
import {test, expect, montado, joga, TUDO} from './portal-apoio.js';
montado();
const entra = async (portal, tela = {}) => {
  const p = await portal.abre({guardado: {'arena-carreira': TUDO, 'visor-teclas': '1'}, parado: true, tela: {viewport: {width: 480, height: 270}, ...tela}});
  await p.locator('#vb').click();
  await joga(p);
  await p.evaluate(() => {
    const A = arena;
    A.C.revidam = false;
    A.ai.forEach(b => { b.off = true; b.wait = 1e9; b.g.visible = false; });
    window.local = async n => { await A.vai(n); A.setMode('sala'); const i = A.lugar.h.ini; A.P.p.set(i[0], 1.62, i[1]); A.P.yaw = i[2]; A.P.pitch = 0; A.P.rel = 0; A.draw(1e-4); };
    window.atira = () => { A.P.cool = 0; A.P.trig = true; A.mags[A.cur] = 9; A.shoot(); };
    window.tela = () => { A.draw(1e-4); const g = A.R.getContext(), w = g.drawingBufferWidth, h = g.drawingBufferHeight, a = new Uint8Array(w * h * 4); g.readPixels(0, 0, w, h, g.RGBA, g.UNSIGNED_BYTE, a); return a; };
  });
  return p;
};

test('Tiro: cada superfície responde com o próprio material, e poça não ganha furo', async ({portal}) => {
  const p = await entra(portal);
  const r = await p.evaluate(async () => {
    const o = {};
    for (const n of ['galpao', 'rua', 'garagem']) {
      await local(n);
      const f = arena.lugar.feito, V = arena.P.p.clone(), vistos = {};
      const tempos = [];
      arena.lugar.feito = (a, b) => { const t = performance.now(), m = f(a, b); tempos.push(performance.now() - t); vistos[m] = (vistos[m] || 0) + 1; return m; };
      for (let k = 0; k < 60; k++) { arena.P.yaw += 0.105; arena.P.pitch = k % 3 ? -0.05 : -0.5; arena.cam.rotation.set(arena.P.pitch, arena.P.yaw, 0); arena.cam.updateMatrixWorld(); atira(); arena.step(1 / 20); }
      arena.lugar.feito = f;
      o[n] = {vistos, tempo: +tempos.sort((a, b) => a - b)[tempos.length >> 1].toFixed(2)};
    }
    return o;
  });
  console.log(JSON.stringify(r));
  for (const m of ['metal', 'madeira', 'tijolo', 'concreto']) expect(r.galpao.vistos[m], m).toBeGreaterThan(0);
  expect(r.rua.vistos.agua).toBeGreaterThan(0);
  expect(r.garagem.vistos.agua).toBeUndefined();
  for (const n in r) expect(r[n].tempo, 'a busca não pode travar o tiro').toBeLessThan(1);
});

test('Clarão: clareia o inimigo de perto e ele volta à cor exata; quem pede menos movimento não vê piscar nem tremor', async ({portal}) => {
  const conta = p => p.evaluate(async () => {
    await local('garagem');
    const A = arena, b = A.ai[0], cores = () => { const c = []; b.g.traverse(o => o.isSkinnedMesh && o.material.color && c.push(o.material.color.r)); return c; };
    b.off = false; b.g.visible = true; b.p.set(A.P.p.x - Math.sin(A.P.yaw) * 2.5, 0, A.P.p.z - Math.cos(A.P.yaw) * 2.5); b.g.light(0.6, null);
    A.draw(1e-4); const antes = cores();
    A.E.shk = 0; atira(); const treme = A.E.shk;
    A.draw(1e-4); const no = cores(), brilho = A.brilho.tem;
    for (let i = 0; i < 40; i++) A.draw(1 / 60);
    return {ganho: Math.max(...no.map((v, i) => v / antes[i])), volta: Math.max(...cores().map((v, i) => Math.abs(v - antes[i]))), treme, brilho, depois: A.brilho.tem, shk: A.E.shk};
  });
  const a = await conta(await entra(portal)), b = await conta(await entra(portal, {reducedMotion: 'reduce'}));
  console.log(JSON.stringify([a, b]));
  expect(a.ganho).toBeGreaterThan(1.2);
  expect(a.ganho).toBeLessThan(1.95);
  expect(a.volta).toBe(0);
  expect(a.treme).toBeGreaterThan(0.1);
  expect(a.shk).toBe(0);
  expect(a.brilho).toBe(true);
  expect(a.depois).toBe(false);
  expect([b.ganho, b.treme, b.brilho]).toEqual([1, 0, false]);
});

test('Brilho: só em volta do neon, nunca na tela toda, e a cena volta como estava', async ({portal}) => {
  const p = await entra(portal);
  const r = await p.evaluate(async () => {
    const A = arena, o = {};
    await local('rua');
    A.lugar.step = () => {}; // a chuva muda de um quadro para outro
    const com = tela(); o.neon = A.brilho.tem;
    A.extra.brilho = false; const sem = tela(); o.sem = A.brilho.tem; A.extra.brilho = true;
    let mudou = 0, soma = 0, menos = 0;
    for (let i = 0; i < com.length; i += 4) { const d = com[i] + com[i + 1] + com[i + 2] - sem[i] - sem[i + 1] - sem[i + 2]; if (d > 24) mudou++; if (d < -6) menos++; soma += d; }
    o.parte = mudou / (com.length / 4); o.menos = menos; o.media = soma / (com.length * 0.75);
    o.estado = [A.cam.layers.mask, A.fp.cam.layers.mask, A.scene.overrideMaterial, !!A.scene.background, A.R.autoClear, A.R.getRenderTarget()];
    // Olhando para o chão, sem letreiro na tela: nem gasta com isso
    A.P.pitch = -1.2; A.draw(1e-4); o.chao = A.brilho.tem;
    await local('galpao'); o.galpao = A.brilho.tem;
    return o;
  });
  console.log(JSON.stringify(r));
  expect(r.neon).toBe(true);
  expect(r.sem).toBe(false);
  expect(r.parte).toBeGreaterThan(0.002);
  expect(r.parte).toBeLessThan(0.15);
  expect(r.menos).toBe(0);
  expect(r.media).toBeLessThan(6);
  expect(r.estado).toEqual([1, 1, null, true, true, null]);
  expect([r.chao, r.galpao]).toEqual([false, false]);
});

test('Aparelho fraco: os extras saem um por vez, antes de cortar o resto; aparelho bom fica com tudo', async ({portal}) => {
  const p = await entra(portal);
  const r = await p.evaluate(() => {
    const A = arena, l = [], roda = (dt, s) => { for (let t = 0; t < s; t += dt) A.ritmo.step(dt); l.push([A.extra.nitidez, A.extra.brilho, A.detalhe.on, A.ritmo.nv, +A.R.getPixelRatio().toFixed(2)]); };
    roda(1 / 60, 6); roda(0.022, 1.6); roda(0.022, 1.6); roda(0.022, 6); roda(0.034, 1.8);
    return l;
  });
  console.log(JSON.stringify(r));
  expect(r).toEqual([[true, true, true, 0, 1.4], [false, true, true, 0, 1], [false, false, true, 0, 1], [false, false, true, 0, 1], [false, false, false, 0, 1]]);
});

test('Som: cada local tem o seu eco, e ele acompanha o local da partida', async ({portal}) => {
  const p = await entra(portal);
  const r = await p.evaluate(async () => {
    const o = {};
    for (const n of ['galpao', 'rua', 'garagem']) {
      const [a] = arena.som.resposta(n, 24000), e = (i, j) => { let s = 0; for (let k = Math.round(i * 24000); k < Math.min(a.length, j * 24000); k++) s += a[k] * a[k]; return s; };
      let agudo = 0, tudo = 0; for (let i = 4800; i < 9600; i++) { agudo += (a[i] - a[i - 1]) ** 2; tudo += a[i] ** 2; }
      await local(n); 
      o[n] = {cauda: e(0.3, 1.5) / e(0, 1.5), agudo: agudo / tudo};
    }
    o.ligado = arena.som.espaco();
    return o;
  });
  console.log(JSON.stringify(r));
  expect(r.ligado).toBe(await p.evaluate(() => arena.C.local));
  expect(r.rua.cauda).toBeLessThan(r.garagem.cauda);
  expect(r.garagem.cauda).toBeLessThan(r.galpao.cauda);
  expect(r.garagem.agudo).toBeLessThan(r.galpao.agudo * 0.7);
});
